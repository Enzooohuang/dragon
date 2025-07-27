# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

```bash
# Start development server (ESLint is disabled)
npm start

# Build for production
npm run build

# Run tests in watch mode
npm test
```

**Important**: ESLint is explicitly disabled in start/build commands via `DISABLE_ESLINT_PLUGIN=true`.

## Architecture Overview

Dragon is a collaborative document editor built with React/TypeScript, featuring real-time collaboration via Yjs and AI-powered content processing.

### Core Technologies
- **Editor**: Slate.js for rich text editing
- **Collaboration**: Yjs with WebSocket provider for real-time sync
- **Styling**: Tailwind CSS + custom CSS
- **Backend**: Django API at `http://127.0.0.1:8000/`
- **Authentication**: Session-based with Google OAuth

### Main Architecture Patterns

#### Three-Panel Editor Structure
- **SourceEditor** (left): Immutable content from PDF processing
- **TargetEditor** (right): Collaborative editing workspace with Yjs integration
- **QAEditor**: AI chat interface

#### BlockInfo System
The core data structure representing all content blocks. See `blockinfo-documentation.txt` for full details.

```typescript
// Base structure
class BlockInfo {
  block: SlateChildrenBlock;  // Slate.js content
  id: string;                 // Auto-generated UUID
  filename: string;          // Associated file
  type: BlockType;           // TITLE, H1-H3, PARAGRAPH, LIST, etc.
  status: StatusType;        // ACCEPTED, PENDING, OLD
}
```

**Specialized classes**: `BulletBlockInfo` (with nesting levels), `ImageBlockInfo` (base64 images), `CodeBlockInfo` (syntax highlighting).

#### State Management Architecture
- **AuthContext**: Global authentication state
- **sourceBlocksMap**: Manages input/chat blocks separately
- **rightBlocks**: Target editor collaborative content
- **YjsDocumentManager**: Bridges BlockInfo objects with Yjs shared types

### Key Directories
```
src/
├── components/          # React components
│   ├── editor/         # Slate.js editor components (Element.tsx, Editables.tsx)
│   └── [main editors]  # Workspace.tsx, SourceEditor.tsx, TargetEditor.tsx
├── classes/            # BlockInfo data structures
├── hooks/              # useYjsDocument.ts, useDragHandling.ts, etc.
├── providers/          # Yjs collaboration providers
├── utils/              # markdownParser.ts, utility functions
├── enums/              # BlockType, StatusType, AIToolType
└── types/              # TypeScript definitions
```

## Real-time Collaboration

Documents use consistent ID strategies:
- File dashboard: `file-${fileId}`
- PDF uploads: `pdf-${sanitized-filename}`
- User documents: `user-${userId}-default`

The collaboration system:
1. **YjsDocumentManager** converts BlockInfo ↔ Yjs shared types
2. **WebSocket server** (`yjs-server.js`) handles real-time sync
3. **IndexedDB persistence** for offline editing
4. **Automatic conflict resolution** via Yjs CRDTs

## Document Loading Flow

1. Check URL hash or state for `documentId`
2. Fetch from backend API: `GET /api/documents/${docId}/`
3. Load source content into `sourceBlocksMap.input`
4. Initialize Yjs collaboration if user authenticated
5. Fallback to legacy PDF processing if needed

## AI Integration

- **AIToolType.COMPOSER**: Content generation in target editor
- **AIToolType.CHATBOT**: Q&A interface in QAEditor
- **Context sources**: Can reference source/target content for AI processing

## Important Patterns

### BlockInfo Creation
Always use appropriate subclass constructors:
```typescript
// For bullets with nesting
const bullet = new BulletBlockInfo({ level: 1, ...props });

// For images with base64 data
const image = new ImageBlockInfo({ image: "data:image/...", ...props });
```

### Collaborative Updates
```typescript
// Updates automatically sync via Yjs
const { blocks, updateBlocks, addBlocks } = useYjsDocument({
  documentId: 'file-document-id',
  enableOfflineStorage: true
});
```

### Title Display Logic
Document titles use first TITLE block from source content:
```typescript
// Check sourceBlocksMap.input[0] for title, fallback to 'Untitled Document'
// Limit to 20 characters: .substring(0, 20)
```

## Backend Integration

- **Authentication**: `POST /userauth-api/login/`, session cookies
- **Documents**: `GET/POST /api/documents/` for CRUD operations
- **WebSocket**: Custom Yjs WebSocket server for collaboration

## Special Features

- **PDF Processing**: Upload PDFs → structured BlockInfo via `parseMarkdown()`
- **Export**: HTML/PDF export from target editor content
- **Drag & Drop**: Full drag-and-drop interface with `react-beautiful-dnd`
- **Math Rendering**: KaTeX integration for formula blocks
- **Responsive**: 1350px breakpoint for layout changes

## Development Guidelines

- Always use Tailwind CSS

## Known Issues

- Cross-browser sessions don't work (WebSocket keeps getting destroyed by HMR)