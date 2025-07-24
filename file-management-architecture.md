# File Management Architecture with Backend Integration

## Overview
This architecture separates **source content** (read-only, from PDF) and **target content** (collaborative editing) while maintaining proper references and real-time synchronization.

## Data Flow

### 1. PDF Upload & Processing Flow
```
PDF Upload → Django Backend → PDF Processing → Markdown → BlockInfo → Hash ID Storage
```

### 2. Document Creation Flow
```
User Creates Document → Generate Document ID → Link to Source Hash → Create Yjs Target Document
```

### 3. Document Editing Flow
```
User Selects Document → Load Source (by Hash) → Load Target (by Yjs ID) → Real-time Editing
```

## Backend Schema Design

### Django Models
```python
# models.py
import hashlib
import json
from django.db import models
from django.contrib.auth.models import User

class SourceContent(models.Model):
    """Stores immutable source content from PDF processing"""
    hash_id = models.CharField(max_length=64, primary_key=True)  
    blocks_json = models.JSONField()  # Array of BlockInfo objects
    original_filename = models.CharField(max_length=255)
    pdf_text = models.TextField()  # Original markdown text
    metadata = models.JSONField(default=dict)  # PDF metadata, page count, etc.
    created_at = models.DateTimeField(auto_now_add=True)
    
    @classmethod
    def create_from_blocks(cls, blocks, filename, pdf_text=""):
        """Create source content with auto-generated hash"""
        content_str = json.dumps(blocks, sort_keys=True)
        hash_id = hashlib.sha256(content_str.encode()).hexdigest()[:16]
        
        return cls.objects.get_or_create(
            hash_id=hash_id,
            defaults={
                'blocks_json': blocks,
                'original_filename': filename,
                'pdf_text': pdf_text
            }
        )[0]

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
        """Generate consistent Yjs document ID"""
        return f"target-{self.id}"

class DocumentState(models.Model):
    """Yjs collaborative state for target editor"""
    document = models.OneToOneField(Document, on_delete=models.CASCADE, related_name='yjs_state')
    state_vector = models.BinaryField()
    update_data = models.BinaryField()
    last_sync = models.DateTimeField(auto_now=True)
```

### API Endpoints
```python
# views.py
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
import hashlib

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def upload_pdf_and_process(request):
    """Upload PDF, process to markdown, create source content"""
    pdf_file = request.FILES['pdf']
    
    # Process PDF to markdown (your existing logic)
    markdown_text = process_pdf_to_markdown(pdf_file)
    blocks = markdown_to_block_info(markdown_text, pdf_file.name)
    
    # Create source content with hash
    source_content = SourceContent.create_from_blocks(
        blocks=blocks,
        filename=pdf_file.name,
        pdf_text=markdown_text
    )
    
    # Create new document
    document_id = f"doc-{request.user.id}-{int(time.time())}"
    document = Document.objects.create(
        id=document_id,
        title=pdf_file.name.replace('.pdf', ''),
        source_hash=source_content,
        owner=request.user
    )
    
    return Response({
        'document_id': document.id,
        'source_hash': source_content.hash_id,
        'yjs_document_id': document.yjs_document_id,
        'title': document.title
    })

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_document_info(request, document_id):
    """Get document information for workspace loading"""
    try:
        document = Document.objects.get(id=document_id)
        
        # Check permissions
        if not (document.owner == request.user or 
                request.user in document.collaborators.all() or 
                document.is_public):
            return Response({'error': 'Permission denied'}, status=403)
        
        response_data = {
            'document_id': document.id,
            'title': document.title,
            'yjs_document_id': document.yjs_document_id,
            'source_content': None,
            'created_at': document.created_at.isoformat(),
            'updated_at': document.updated_at.isoformat()
        }
        
        # Include source content if available
        if document.source_hash:
            response_data['source_content'] = {
                'hash_id': document.source_hash.hash_id,
                'blocks': document.source_hash.blocks_json,
                'filename': document.source_hash.original_filename
            }
        
        return Response(response_data)
        
    except Document.DoesNotExist:
        return Response({'error': 'Document not found'}, status=404)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_user_documents(request):
    """Get user's document list for dashboard"""
    documents = Document.objects.filter(
        models.Q(owner=request.user) | 
        models.Q(collaborators=request.user) |
        models.Q(is_public=True)
    ).distinct().order_by('-updated_at')
    
    return Response([{
        'id': doc.id,
        'title': doc.title,
        'has_source': bool(doc.source_hash),
        'source_filename': doc.source_hash.original_filename if doc.source_hash else None,
        'updated_at': doc.updated_at.isoformat(),
        'is_owner': doc.owner == request.user
    } for doc in documents])

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_new_document(request):
    """Create new blank document"""
    title = request.data.get('title', 'Untitled Document')
    
    document_id = f"doc-{request.user.id}-{int(time.time())}"
    document = Document.objects.create(
        id=document_id,
        title=title,
        owner=request.user
    )
    
    return Response({
        'document_id': document.id,
        'yjs_document_id': document.yjs_document_id,
        'title': document.title
    })
```

## Frontend Integration

### 1. Updated Workspace Component
```typescript
// Enhanced Workspace.tsx
export default function Workspace(): JSX.Element {
  const location = useLocation();
  const { user } = useAuth();
  
  // Document state
  const [documentInfo, setDocumentInfo] = useState<any>(null);
  const [sourceBlocks, setSourceBlocks] = useState<BlockInfo[]>([]);
  const [documentId, setDocumentId] = useState<string>('');
  
  useEffect(() => {
    const loadDocument = async () => {
      // Get document ID from route params or location state
      const docId = location.state?.documentId || location.pathname.split('/').pop();
      
      if (docId && docId !== 'workspace') {
        try {
          // Load document info from backend
          const response = await fetch(`/api/documents/${docId}/`, {
            credentials: 'include'
          });
          
          if (response.ok) {
            const docInfo = await response.json();
            setDocumentInfo(docInfo);
            setDocumentId(docInfo.yjs_document_id); // Use Yjs ID for collaboration
            
            // Load source content if available
            if (docInfo.source_content) {
              setSourceBlocks(docInfo.source_content.blocks);
            }
          }
        } catch (error) {
          console.error('Failed to load document:', error);
        }
      } else {
        // Create new document
        setDocumentId(`new-doc-${user?.id}-${Date.now()}`);
      }
    };
    
    loadDocument();
  }, [location, user]);

  return (
    <div className="App" ref={workspaceRef}>
      {/* Source Editor - loads from hash-based source content */}
      <SourceEditor
        blocks={sourceBlocks} // From backend via hash
        onUpdateBlocks={() => {}} // Read-only, no updates
        mode={mode}
        handleAddingBlockToAIContext={handleAddingBlockToAIContext}
      />
      
      {/* Target Editor - collaborative with Yjs */}
      <TargetEditor
        documentId={documentId} // Yjs document ID
        enableCollaboration={!!user && !!documentId}
        sourceHash={documentInfo?.source_content?.hash_id} // Reference to source
        onCollaborationStatusChange={setCollaborationStatus}
        // ... other props
      />
    </div>
  );
}
```

### 2. Enhanced FileDashboard
```typescript
// Updated FileDashboard.tsx
const FileDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState<any[]>([]);
  
  useEffect(() => {
    // Load user's documents from backend
    const loadDocuments = async () => {
      const response = await fetch('/api/documents/', {
        credentials: 'include'
      });
      
      if (response.ok) {
        const docs = await response.json();
        setDocuments(docs);
      }
    };
    
    loadDocuments();
  }, []);

  const handleFileClick = (documentId: string) => {
    navigate('/workspace', { state: { documentId } });
  };
  
  const handlePDFUpload = async (file: File) => {
    const formData = new FormData();
    formData.append('pdf', file);
    
    const response = await fetch('/api/upload-pdf/', {
      method: 'POST',
      body: formData,
      credentials: 'include'
    });
    
    if (response.ok) {
      const newDoc = await response.json();
      // Redirect to new document
      navigate('/workspace', { state: { documentId: newDoc.document_id } });
    }
  };

  return (
    <main className="flex-1 overflow-y-auto min-h-0">
      <div className="p-8 max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          
          {/* PDF Upload Card */}
          <div className="upload-card">
            <input type="file" accept=".pdf" onChange={(e) => {
              if (e.target.files?.[0]) handlePDFUpload(e.target.files[0]);
            }} />
            <span>Upload PDF</span>
          </div>
          
          {/* Create New Document Card */}
          <div onClick={() => navigate('/workspace')} className="new-doc-card">
            <span>Create New Document</span>
          </div>

          {/* Existing Documents */}
          {documents.map((doc) => (
            <div key={doc.id} onClick={() => handleFileClick(doc.id)} className="doc-card">
              <h3>{doc.title}</h3>
              <p>
                {doc.has_source ? `📄 ${doc.source_filename}` : '📝 Text Document'}
              </p>
              <p className="text-xs text-gray-500">
                Modified {formatDate(doc.updated_at)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
};
```

### 3. Enhanced TargetEditor with Source Reference
```typescript
// Updated TargetEditor.tsx interface
interface TargetEditorProps {
  // ... existing props
  sourceHash?: string; // Reference to source content hash
  documentId?: string; // Yjs collaborative document ID
  enableCollaboration?: boolean;
}

function TargetEditor({
  sourceHash,
  documentId,
  enableCollaboration = false,
  // ... other props
}: TargetEditorProps): JSX.Element {
  
  // Initialize Yjs with document ID (not source hash)
  const yjsDocument = useYjsDocument({
    documentId: documentId || 'default-doc',
    enableOfflineStorage: true,
    autoConnect: enableCollaboration && !!documentId,
  });

  // Store source hash reference in document metadata
  useEffect(() => {
    if (sourceHash && yjsDocument.yjsManager) {
      yjsDocument.yjsManager.setMetadata('source_hash', sourceHash);
    }
  }, [sourceHash, yjsDocument.yjsManager]);

  // ... rest of component logic
}
```

## Key Benefits of This Architecture

### 1. **Separation of Concerns**
- **Source Content**: Immutable, hash-based, efficiently cached
- **Target Content**: Collaborative, real-time, version-controlled

### 2. **Efficient Storage**
- Duplicate PDF uploads automatically reference same hash
- Source content is deduplicated across users
- Only target edits require real-time sync

### 3. **Scalability**
- Source content can be cached/CDN'd by hash
- Yjs handles collaborative scaling automatically
- Clean separation allows independent optimization

### 4. **Data Integrity**
- Source content is immutable (can't accidentally modify original)
- Hash-based integrity checking for source content
- Target editor maintains full edit history via Yjs

This architecture gives you a robust file management system with proper source-target separation and real-time collaboration!