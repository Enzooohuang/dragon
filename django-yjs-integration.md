# Django + PostgreSQL + Yjs Integration Guide

## Database Schema Design

### 1. Document Model
```python
# models.py
from django.db import models
from django.contrib.auth.models import User
import json

class Document(models.Model):
    id = models.CharField(max_length=255, primary_key=True)  # e.g., 'file-research-paper-2024'
    title = models.CharField(max_length=255)
    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='owned_documents')
    collaborators = models.ManyToManyField(User, blank=True, related_name='shared_documents')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_public = models.BooleanField(default=False)
    
    class Meta:
        db_table = 'documents'

class DocumentState(models.Model):
    """Stores the Yjs document state as binary data"""
    document = models.OneToOneField(Document, on_delete=models.CASCADE, related_name='yjs_state')
    state_vector = models.BinaryField()  # Yjs state vector (binary)
    update_data = models.BinaryField()   # Yjs update data (binary)
    last_sync = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'document_states'

class BlockInfoSnapshot(models.Model):
    """Human-readable snapshot of blocks for search/backup"""
    document = models.ForeignKey(Document, on_delete=models.CASCADE, related_name='snapshots')
    blocks_json = models.JSONField()  # Serialized BlockInfo array
    version = models.IntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'block_snapshots'
        ordering = ['-created_at']
```

### 2. Django Views/API
```python
# views.py
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.http import HttpResponse
import base64

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_document_state(request, document_id):
    """Get Yjs document state for initialization"""
    try:
        document = Document.objects.get(id=document_id)
        
        # Check permissions
        if not (document.owner == request.user or 
                request.user in document.collaborators.all() or 
                document.is_public):
            return Response({'error': 'Permission denied'}, status=403)
        
        # Get Yjs state
        try:
            state = document.yjs_state
            return Response({
                'document_id': document_id,
                'state_vector': base64.b64encode(state.state_vector).decode(),
                'update_data': base64.b64encode(state.update_data).decode(),
                'last_sync': state.last_sync.isoformat()
            })
        except DocumentState.DoesNotExist:
            # New document - return empty state
            return Response({
                'document_id': document_id,
                'state_vector': None,
                'update_data': None,
                'last_sync': None
            })
            
    except Document.DoesNotExist:
        return Response({'error': 'Document not found'}, status=404)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def save_document_state(request, document_id):
    """Save Yjs document state from WebSocket server"""
    try:
        document = Document.objects.get(id=document_id)
        
        # Decode binary data
        state_vector = base64.b64decode(request.data['state_vector'])
        update_data = base64.b64decode(request.data['update_data'])
        
        # Save or update state
        state, created = DocumentState.objects.get_or_create(
            document=document,
            defaults={
                'state_vector': state_vector,
                'update_data': update_data
            }
        )
        
        if not created:
            state.state_vector = state_vector
            state.update_data = update_data
            state.save()
        
        return Response({'success': True})
        
    except Exception as e:
        return Response({'error': str(e)}, status=400)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def save_blocks_snapshot(request, document_id):
    """Save human-readable BlockInfo snapshot"""
    try:
        document = Document.objects.get(id=document_id)
        blocks_data = request.data['blocks']
        
        # Create snapshot
        snapshot = BlockInfoSnapshot.objects.create(
            document=document,
            blocks_json=blocks_data,
            version=BlockInfoSnapshot.objects.filter(document=document).count() + 1
        )
        
        return Response({'snapshot_id': snapshot.id})
        
    except Exception as e:
        return Response({'error': str(e)}, status=400)
```

### 3. WebSocket Server Integration

**Option A: Django Channels Consumer**
```python
# consumers.py
import json
import asyncio
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from .models import Document, DocumentState
import base64

class YjsConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.document_id = self.scope['url_route']['kwargs']['document_id']
        self.room_group_name = f'yjs_{self.document_id}'
        
        # Check permissions
        user = self.scope["user"]
        if not await self.has_document_access(user, self.document_id):
            await self.close()
            return
        
        # Join room group
        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )
        
        await self.accept()
        
        # Send initial document state
        await self.send_initial_state()
    
    async def disconnect(self, close_code):
        # Leave room group
        await self.channel_layer.group_discard(
            self.room_group_name,
            self.channel_name
        )
    
    async def receive(self, text_data):
        # Handle Yjs sync messages
        data = json.loads(text_data)
        
        if data['type'] == 'sync':
            # Broadcast to other clients
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    'type': 'yjs_message',
                    'message': data,
                    'sender': self.channel_name
                }
            )
            
            # Optionally save state to database
            if data.get('save_state'):
                await self.save_document_state(data)
    
    async def yjs_message(self, event):
        # Don't send message back to sender
        if event['sender'] != self.channel_name:
            await self.send(text_data=json.dumps(event['message']))
    
    @database_sync_to_async
    def has_document_access(self, user, document_id):
        try:
            document = Document.objects.get(id=document_id)
            return (document.owner == user or 
                   user in document.collaborators.all() or 
                   document.is_public)
        except Document.DoesNotExist:
            return False
    
    @database_sync_to_async
    def save_document_state(self, data):
        # Save Yjs state to database
        # Implementation depends on Yjs message format
        pass
```

**Option B: Simple Node.js WebSocket Server**
```javascript
// yjs-server.js
const Y = require('yjs')
const { WebsocketProvider } = require('y-websocket')
const { setupWSConnection } = require('y-websocket/bin/utils')
const WebSocket = require('ws')
const http = require('http')

const server = http.createServer()
const wss = new WebSocket.Server({ server })

wss.on('connection', (ws, req) => {
  const docName = req.url.slice(1) // Remove leading '/'
  
  // Verify document access via Django API
  verifyDocumentAccess(docName, req.headers.authorization)
    .then(hasAccess => {
      if (hasAccess) {
        setupWSConnection(ws, req, { docName })
      } else {
        ws.close()
      }
    })
})

async function verifyDocumentAccess(docName, authHeader) {
  // Call your Django API to verify permissions
  const response = await fetch(`http://localhost:8000/api/documents/${docName}/verify-access/`, {
    headers: { 'Authorization': authHeader }
  })
  return response.ok
}

server.listen(1234, () => {
  console.log('Yjs WebSocket server running on port 1234')
})
```

### 4. Frontend Integration

Update your Yjs hook to load initial state from Django:

```typescript
// hooks/useYjsDocument.ts - Updated version
export function useYjsDocument(options: UseYjsDocumentOptions): UseYjsDocumentReturn {
  // ... existing code ...

  // Load initial state from Django
  useEffect(() => {
    if (!autoConnect || !documentId) return;

    const loadInitialState = async () => {
      try {
        // Get initial document state from Django
        const response = await fetch(`/api/documents/${documentId}/state/`, {
          credentials: 'include'
        });
        
        if (response.ok) {
          const data = await response.json();
          
          if (data.state_vector && data.update_data) {
            // Apply initial state to Yjs document
            const stateVector = new Uint8Array(atob(data.state_vector).split('').map(c => c.charCodeAt(0)));
            const updateData = new Uint8Array(atob(data.update_data).split('').map(c => c.charCodeAt(0)));
            
            Y.applyUpdate(yjsManagerRef.current.ydoc, updateData);
          }
        }
        
        // Initialize Yjs manager after loading state
        initializeYjsManager();
        
      } catch (error) {
        console.error('Failed to load initial document state:', error);
        initializeYjsManager(); // Initialize anyway
      }
    };

    loadInitialState();
  }, [documentId, autoConnect]);

  // Periodically save state to Django
  useEffect(() => {
    if (!yjsManagerRef.current) return;

    const saveInterval = setInterval(async () => {
      const ydoc = yjsManagerRef.current.ydoc;
      const stateVector = Y.encodeStateVector(ydoc);
      const update = Y.encodeStateAsUpdate(ydoc);

      try {
        await fetch(`/api/documents/${documentId}/state/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            state_vector: btoa(String.fromCharCode(...stateVector)),
            update_data: btoa(String.fromCharCode(...update))
          })
        });
      } catch (error) {
        console.error('Failed to save document state:', error);
      }
    }, 30000); // Save every 30 seconds

    return () => clearInterval(saveInterval);
  }, [documentId]);

  // ... rest of existing code ...
}
```

## Deployment Considerations

### 1. Database Migrations
```python
# migrations/0001_initial.py
from django.db import migrations, models

class Migration(migrations.Migration):
    operations = [
        migrations.CreateModel(
            name='Document',
            fields=[
                ('id', models.CharField(max_length=255, primary_key=True)),
                ('title', models.CharField(max_length=255)),
                # ... other fields
            ],
        ),
        migrations.CreateModel(
            name='DocumentState',
            fields=[
                ('document', models.OneToOneField('Document', on_delete=models.CASCADE)),
                ('state_vector', models.BinaryField()),
                ('update_data', models.BinaryField()),
                # ... other fields
            ],
        ),
    ]
```

### 2. URLs Configuration
```python
# urls.py
from django.urls import path
from . import views

urlpatterns = [
    path('api/documents/<str:document_id>/state/', views.get_document_state, name='document_state'),
    path('api/documents/<str:document_id>/state/', views.save_document_state, name='save_document_state'),
    path('api/documents/<str:document_id>/snapshot/', views.save_blocks_snapshot, name='save_snapshot'),
]

# routing.py (for WebSocket)
from django.urls import re_path
from . import consumers

websocket_urlpatterns = [
    re_path(r'ws/yjs/(?P<document_id>\w+)/$', consumers.YjsConsumer.as_asgi()),
]
```

This architecture provides:
- ✅ **Persistent storage** of Yjs documents in PostgreSQL
- ✅ **Permission-based access** control
- ✅ **Real-time collaboration** via WebSocket
- ✅ **Human-readable snapshots** for search/backup
- ✅ **Integration** with your existing Django API