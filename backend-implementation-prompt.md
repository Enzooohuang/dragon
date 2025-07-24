# Django Backend Implementation Prompt

## Overview
Implement a Django backend that supports a file management system with hash-based source content storage and real-time collaborative editing using Yjs. The system separates **source content** (immutable, from PDF processing) and **target content** (collaborative editing).

## Requirements

### 1. Database Schema (Django Models)

```python
# models.py
class SourceContent(models.Model):
    """Stores immutable source content with hash-based deduplication"""
    hash_id = models.CharField(max_length=64, primary_key=True)  # SHA-256 hash
    blocks_json = models.JSONField()  # Array of BlockInfo objects (from your existing processing)
    original_filename = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)
    
    @classmethod
    def create_from_blocks(cls, blocks, filename):
        """Create source content with auto-generated hash for deduplication"""
        import hashlib
        import json
        
        # Generate hash from blocks for deduplication
        content_str = json.dumps(blocks, sort_keys=True)
        hash_id = hashlib.sha256(content_str.encode()).hexdigest()[:16]
        
        # Get or create - if same blocks exist, reuse
        source_content, created = cls.objects.get_or_create(
            hash_id=hash_id,
            defaults={
                'blocks_json': blocks,
                'original_filename': filename,
            }
        )
        return source_content

class Document(models.Model):
    """User's document with source reference and collaborative target"""
    id = models.CharField(max_length=255, primary_key=True)  # e.g., 'doc-user123-1642...'
    title = models.CharField(max_length=255)
    source_hash = models.ForeignKey(SourceContent, on_delete=models.SET_NULL, null=True, blank=True)
    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='owned_documents')
    collaborators = models.ManyToManyField(User, blank=True, related_name='shared_documents')
    is_public = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    @property
    def yjs_document_id(self):
        """Generate consistent Yjs document ID for collaboration"""
        return f"target-{self.id}"

class DocumentState(models.Model):
    """Yjs collaborative state for target editor - stores binary Yjs data"""
    document = models.OneToOneField(Document, on_delete=models.CASCADE, related_name='yjs_state')
    state_vector = models.BinaryField()  # Yjs state vector for synchronization
    update_data = models.BinaryField()   # Yjs document updates (CRDT data)
    last_sync = models.DateTimeField(auto_now=True)
```

### 2. API Endpoints (Django Views)

#### BlockInfo Storage (After Your Existing PDF Processing)
```python
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def store_processed_blocks(request):
    """
    Store BlockInfo array after your existing PDF processing is complete
    
    Expected:
    {
        'blocks': [...],  # Array of BlockInfo objects (already processed by your system)
        'filename': 'document.pdf',
        'title': 'Document Title'  # Optional, defaults to filename without extension
    }
    
    Response:
    {
        'document_id': 'doc-123-1642...',
        'source_hash': '1a2b3c4d...',
        'yjs_document_id': 'target-doc-123-1642...',
        'title': 'Document Title'
    }
    """
    # Implementation:
    # 1. Take the BlockInfo array from your existing PDF processing
    # 2. Create SourceContent with hash-based deduplication
    # 3. Create Document linked to SourceContent
    # 4. Return document info for frontend
    
    blocks_data = request.data.get('blocks', [])
    filename = request.data.get('filename', 'untitled.pdf')
    title = request.data.get('title', filename.replace('.pdf', ''))
    
    # Create source content with hash
    source_content = SourceContent.create_from_blocks(
        blocks=blocks_data,
        filename=filename
    )
    
    # Create document
    document_id = f"doc-{request.user.id}-{int(time.time())}"
    document = Document.objects.create(
        id=document_id,
        title=title,
        source_hash=source_content,
        owner=request.user
    )
    
    return Response({
        'document_id': document.id,
        'source_hash': source_content.hash_id,
        'yjs_document_id': document.yjs_document_id,
        'title': document.title
    })
```

#### Document Management
```python
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_user_documents(request):
    """
    Get user's document list for dashboard
    
    Response:
    [
        {
            'id': 'doc-123-1642...',
            'title': 'Research Paper',
            'has_source': true,
            'source_filename': 'paper.pdf',
            'updated_at': '2024-01-15T10:30:00Z',
            'is_owner': true
        }
    ]
    """

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_document_info(request, document_id):
    """
    Get document information for workspace loading
    
    Response:
    {
        'document_id': 'doc-123-1642...',
        'title': 'Research Paper',
        'yjs_document_id': 'target-doc-123-1642...',
        'source_content': {
            'hash_id': '1a2b3c4d...',
            'blocks': [...],  # Original BlockInfo array from your PDF processing
            'filename': 'paper.pdf'
        },
        'created_at': '2024-01-15T10:30:00Z',
        'updated_at': '2024-01-15T10:30:00Z'
    }
    """

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_new_document(request):
    """
    Create new blank document
    
    Expected:
    {'title': 'Document Title'}
    
    Response:
    {
        'document_id': 'doc-123-1642...',
        'yjs_document_id': 'target-doc-123-1642...',
        'title': 'Document Title'
    }
    """
```

#### Yjs State Management
```python
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_document_state(request, document_id):
    """
    Get Yjs document state for initialization
    
    Response:
    {
        'document_id': 'doc-123-1642...',
        'state_vector': 'base64_encoded_binary_data',  # or null if new
        'update_data': 'base64_encoded_binary_data',   # or null if new
        'last_sync': '2024-01-15T10:30:00Z'
    }
    """

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def save_document_state(request, document_id):
    """
    Save Yjs document state (called by WebSocket server or periodic frontend saves)
    
    Expected:
    {
        'state_vector': 'base64_encoded_binary_data',
        'update_data': 'base64_encoded_binary_data'
    }
    
    Response:
    {'success': true}
    """
```

### 3. Django Channels WebSocket Consumer

```python
# consumers.py
import json
import asyncio
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async

class YjsConsumer(AsyncWebsocketConsumer):
    """
    WebSocket consumer for Yjs real-time collaboration
    
    URL: ws://127.0.0.1:8000/ws/yjs/<document_id>/
    """
    
    async def connect(self):
        """
        Handle WebSocket connection
        1. Extract document_id from URL
        2. Verify user has access to document
        3. Join collaborative room
        4. Send initial document state
        """
        
    async def disconnect(self, close_code):
        """Clean up on disconnect"""
        
    async def receive(self, text_data):
        """
        Handle Yjs sync messages
        1. Parse Yjs protocol messages
        2. Broadcast to other clients in room
        3. Optionally persist state to database
        """
        
    @database_sync_to_async
    def has_document_access(self, user, document_id):
        """Check if user can access document"""
        
    @database_sync_to_async  
    def save_document_state(self, document_id, state_data):
        """Persist Yjs state to database"""
```

### 4. URL Configuration

```python
# urls.py (HTTP endpoints)
urlpatterns = [
    path('api/documents/', views.get_user_documents, name='user_documents'),
    path('api/documents/create/', views.create_new_document, name='create_document'),
    path('api/documents/<str:document_id>/', views.get_document_info, name='document_info'),
    path('api/documents/<str:document_id>/state/', views.get_document_state, name='document_state'),
    path('api/store-blocks/', views.store_processed_blocks, name='store_blocks'),  # After your PDF processing
]

# routing.py (WebSocket routing)
from django.urls import re_path
from . import consumers

websocket_urlpatterns = [
    re_path(r'ws/yjs/(?P<document_id>[\w-]+)/$', consumers.YjsConsumer.as_asgi()),
]
```

### 5. Settings Configuration

```python
# settings.py
INSTALLED_APPS = [
    'channels',
    'channels_redis',
    # ... your apps
]

ASGI_APPLICATION = 'your_project.asgi.application'

CHANNEL_LAYERS = {
    'default': {
        'BACKEND': 'channels_redis.core.RedisChannelLayer',
        'CONFIG': {
            "hosts": [('127.0.0.1', 6379)],
        },
    },
}

# ASGI.py
from channels.routing import ProtocolTypeRouter, URLRouter
from channels.auth import AuthMiddlewareStack
from django.core.asgi import get_asgi_application

application = ProtocolTypeRouter({
    "http": get_asgi_application(),
    "websocket": AuthMiddlewareStack(
        URLRouter([
            # Include your WebSocket URLs
        ])
    ),
})
```

## Key Implementation Details

### Integration with Your Existing PDF Processing
**Your existing workflow:**
1. User uploads PDF
2. Your system processes PDF → Markdown → BlockInfo array
3. **NEW**: Send BlockInfo array to `POST /api/store-blocks/`
4. Backend stores with hash-based deduplication
5. Returns document ID for workspace

**Frontend Integration:**
Update your PDF upload to call the storage endpoint after processing:
```javascript
// After your existing PDF processing creates blockInfoArray
const response = await fetch('/api/store-blocks/', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  credentials: 'include',
  body: JSON.stringify({
    blocks: blockInfoArray,  // Your processed BlockInfo array
    filename: file.name,
    title: file.name.replace('.pdf', '')
  })
});

const docInfo = await response.json();
navigate('/workspace', { state: { documentId: docInfo.document_id } });
```

### Hash-Based Deduplication
```python
# Same PDF processed multiple times = same hash = reused storage
content_str = json.dumps(blocks_data, sort_keys=True)
hash_id = hashlib.sha256(content_str.encode()).hexdigest()[:16]

# get_or_create ensures deduplication
source_content, created = SourceContent.objects.get_or_create(hash_id=hash_id, ...)
```

### Fetching BlockInfo by Hash
When user opens a document, `get_document_info` returns the exact BlockInfo array:
```python
# In get_document_info view
if document.source_hash:
    response_data['source_content'] = {
        'hash_id': document.source_hash.hash_id,
        'blocks': document.source_hash.blocks_json,  # Your original BlockInfo array
        'filename': document.source_hash.original_filename
    }
```

### Yjs Integration
- Frontend sends binary Yjs updates via WebSocket
- Store as base64 in API calls, binary in database
- WebSocket broadcasts changes to all connected clients
- Periodic saves to database (every 30 seconds from frontend)

### Permissions
- Documents have owner + collaborators
- Only authenticated users can create/access documents  
- WebSocket consumer should validate document access
- Support public documents (optional)

### Error Handling
- Graceful fallbacks for missing source content
- Validation for malformed BlockInfo data
- WebSocket reconnection handling
- PDF processing error recovery

## Dependencies to Install
```bash
pip install channels channels-redis
pip install redis  # or use Docker: docker run -d -p 6379:6379 redis
```

## Testing Endpoints
Use the existing frontend which expects these exact API endpoints and response formats. The frontend will:
- Call `/api/documents/` on dashboard load
- Call `/api/documents/create/` for new documents  
- Call `/api/store-blocks/` after PDF processing (you'll need to update your PDF upload flow)
- Connect to `ws://127.0.0.1:8000/ws/yjs/{document_id}/` for collaboration
- Call `/api/documents/{document_id}/` when loading workspace

### Required Frontend Update
You'll need to modify your existing PDF upload component to call `/api/store-blocks/` after your PDF processing is complete, instead of directly navigating to workspace.

This implementation will provide a complete backend for your collaborative document editing system with proper source-target separation and real-time synchronization.