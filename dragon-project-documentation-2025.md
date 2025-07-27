# Dragon Project Documentation - Updated 2025

## Project Overview

Dragon is a collaborative document editor built with React/TypeScript that enables real-time collaboration via Yjs and AI-powered content processing. It features a three-panel architecture for immersive document editing and analysis.

### Current State (July 2025)

- **Status**: Actively developed with real-time collaboration features implemented
- **Recent Focus**: WebSocket message processing, backend integration, document sharing
- **Architecture**: Mature three-panel editor with comprehensive BlockInfo system
- **Collaboration**: Full Yjs integration with IndexedDB persistence and automatic conflict resolution

## Core Technologies & Architecture

### Technology Stack

- **Frontend**: React 18 + TypeScript + Create React App
- **Editor**: Slate.js for rich text editing with custom element rendering
- **Collaboration**: Yjs (Y.js) with WebSocket provider for real-time synchronization
- **Styling**: Tailwind CSS + custom CSS for responsive design
- **Backend**: Django REST API with Django Channels for WebSocket support
- **Authentication**: Session-based auth with Google OAuth integration
- **Database**: PostgreSQL with Redis for WebSocket message caching
- **Persistence**: IndexedDB for offline-first document storage

### Three-Panel Editor Architecture

```
┌─────────────────┬─────────────────┬─────────────────┐
│   SourceEditor  │  TargetEditor   │    QAEditor     │
│   (Read-only)   │ (Collaborative) │  (AI Chat)      │
│                 │                 │                 │
│ • PDF content   │ • Yjs document  │ • AI tools      │
│ • Input blocks  │ • Real-time     │ • Context chat  │
│ • Immutable     │ • Multi-user    │ • Content gen   │
└─────────────────┴─────────────────┴─────────────────┘
```

**SourceEditor** (Left Panel):

- Displays immutable content from PDF processing or input
- Serves as reference material for collaborative editing
- Content stored in `sourceBlocksMap.input`

**TargetEditor** (Right Panel):

- Primary collaborative editing workspace
- Full Yjs integration for real-time multi-user editing
- Supports all BlockInfo types with live synchronization
- Content stored in Yjs shared types with IndexedDB persistence

**QAEditor** (Bottom/Side Panel):

- AI-powered chat interface for document analysis
- Supports two AI tool types: COMPOSER and CHATBOT
- Can reference both source and target content for context

## BlockInfo System Architecture

The project uses a sophisticated BlockInfo class hierarchy for unified content representation:

### Core Classes

```typescript
// Base class for all content blocks
class BlockInfo {
  block: SlateChildrenBlock; // Slate.js content structure
  id: string; // Auto-generated UUID
  filename: string; // Associated file reference
  type: BlockType; // Content type (TITLE, H1-H3, PARAGRAPH, etc.)
  status: StatusType; // Processing status (ACCEPTED, PENDING, OLD)
}

// Specialized subclasses
class BulletBlockInfo extends BlockInfo {
  level: number; // Nesting level for hierarchical bullets
}

class ImageBlockInfo extends BlockInfo {
  image: string; // Base64 encoded image data
}

class CodeBlockInfo extends BlockInfo {
  language: string; // Programming language for syntax highlighting
}
```

### Block Types

- **TITLE**: Document titles with special rendering
- **H1, H2, H3**: Hierarchical heading structure
- **PARAGRAPH**: Regular text content with rich formatting
- **LIST**: Structured list items
- **BULLET**: Nested bullet points with level support
- **IMAGE**: Base64-encoded images with captions
- **CODE**: Syntax-highlighted code blocks
- **FORMULA**: Mathematical expressions with KaTeX rendering

## Real-time Collaboration System

### Yjs Integration Architecture

The collaboration system uses a sophisticated wrapper that bridges BlockInfo objects with Yjs shared types:

```typescript
// YjsDocumentManager handles bidirectional conversion
class YjsDocumentManager {
  private ydoc: Y.Doc; // Core Yjs document
  private yBlocks: Y.Array<Y.Map<any>>; // Shared block array
  private yMetadata: Y.Map<any>; // Document metadata

  // Real-time sync methods
  updateBlocks(blocks: BlockInfo[]): void;
  addBlocks(blocks: BlockInfo[]): void;
  deleteBlock(id: string): void;
}
```

### Document ID Strategy

Documents use consistent naming conventions for proper collaboration:

```typescript
// File dashboard documents
`file-${fileId}`// PDF-based documents
`pdf-${sanitized - filename}`// User default documents
`user-${userId}-default`;
```

### WebSocket Message Processing

Recent development focused on robust message handling:

**SafeWebSocket Implementation** (`YjsDocumentManager.ts:180-280`):

- Corruption filtering for awareness messages (type 1)
- Variable-length decoding validation to prevent crashes
- Preservation of sync messages (type 0) for collaboration
- Comprehensive logging for debugging message flow

## Recent Development Work (2025)

### Major Features Implemented

1. **Document Sharing System**

   - Permission-based sharing (VIEW/EDIT) via `PermissionType` enum
   - Backend authorization before document loading
   - URL-based document access with user authentication

2. **Real-time Collaboration Robustness**

   - Fixed WebSocket message corruption issues with Base64 encoding
   - Implemented corruption filtering for malformed awareness messages
   - Added comprehensive WebSocket debugging and monitoring

3. **Authentication Integration**

   - Google OAuth integration with session management
   - Authorization checks before document access
   - User context integration with collaborative features

4. **UI/UX Improvements**
   - Responsive design with 1350px breakpoint
   - Enhanced visual styling for unauthenticated views
   - Better error handling and loading states

### Technical Debt & Known Issues

1. **React HMR Interference**

   - Hot Module Replacement causes WebSocket disconnections during development
   - **Workaround**: Test collaboration in production builds or without code changes
   - **Location**: Development environment only, not production issue

2. **ESLint Configuration**

   - ESLint explicitly disabled via `DISABLE_ESLINT_PLUGIN=true`
   - **Commands affected**: `npm start`, `npm run build`
   - **Reason**: Performance optimization during development

3. **WebSocket Message Corruption**

   - Backend Redis serialization can corrupt binary Yjs messages
   - **Solution**: Base64 encoding implemented on backend
   - **Frontend backup**: Corruption filtering in `YjsDocumentManager.ts`

4. **Type Safety Improvements Needed**
   - Some WebSocket event handling uses `any` types
   - **Files**: `YjsDocumentManager.ts:258` closeCodes object typing

## File Structure & Key Components

### Core Directories

```
src/
├── components/
│   ├── editor/              # Slate.js components
│   │   ├── Element.tsx      # Block rendering logic
│   │   └── Editables.tsx    # Editable text components
│   ├── Workspace.tsx        # Main three-panel layout
│   ├── SourceEditor.tsx     # Left panel (read-only)
│   ├── TargetEditor.tsx     # Right panel (collaborative)
│   └── QAEditor.tsx         # AI chat interface
├── classes/                 # BlockInfo hierarchy
│   └── BlockInfo.ts         # Core data structures
├── providers/               # Collaboration logic
│   └── YjsDocumentManager.ts # Yjs integration & WebSocket
├── hooks/                   # React hooks
│   ├── useYjsDocument.ts    # Collaboration hook
│   └── useDragHandling.ts   # Drag-and-drop functionality
├── utils/                   # Utility functions
│   └── markdownParser.ts    # PDF → BlockInfo conversion
└── enums/                   # Type definitions
    ├── BlockType.ts         # Content block types
    ├── StatusType.ts        # Block processing states
    ├── AIToolType.ts        # AI feature types
    └── PermissionType.ts    # Document sharing permissions
```

### Critical Files for Collaboration

- `YjsDocumentManager.ts`: Core collaboration logic, WebSocket handling
- `useYjsDocument.ts`: React hook for document collaboration
- `BlockInfo.ts`: Data structure definitions and conversion logic
- `TargetEditor.tsx`: Main collaborative editing interface

## Development Setup & Commands

### Environment Setup

```bash
# Install dependencies
npm install

# Start development server (ESLint disabled)
npm start

# Run tests in watch mode
npm test

# Build for production
npm run build
```

### Backend Requirements

- Django server running at `http://127.0.0.1:8000/`
- WebSocket server for Yjs collaboration
- Redis for message caching and persistence
- PostgreSQL database for document storage

### Testing Collaboration

**Important**: Due to React HMR interference, test real-time collaboration using:

1. Production builds (`npm run build` + serve static files)
2. Development with minimal code changes
3. Multiple browser windows/tabs
4. Different devices on same network

## How to Resume Development (After Pause)

### 1. Environment Verification

```bash
# Verify Node.js and npm versions
node --version  # Should be compatible with React 18
npm --version

# Reinstall dependencies (after months away)
rm -rf node_modules package-lock.json
npm install

# Verify backend connectivity
curl http://127.0.0.1:8000/api/health  # Check Django API
```

### 2. Key Areas to Review

1. **WebSocket Integration**: Verify `YjsDocumentManager.ts` changes are working
2. **Authentication Flow**: Test Google OAuth and session management
3. **Document Sharing**: Verify permission system functionality
4. **Real-time Collaboration**: Test multi-user editing scenarios

### 3. Testing Checklist

- [ ] Single-user editing works correctly
- [ ] Multi-user real-time collaboration synchronizes
- [ ] Document sharing permissions function properly
- [ ] WebSocket reconnection handles network issues
- [ ] Offline editing with IndexedDB persistence
- [ ] AI tools (COMPOSER/CHATBOT) integration
- [ ] PDF upload and parsing to BlockInfo
- [ ] Export functionality (HTML/PDF)

### 4. Immediate Next Steps

1. **Update Dependencies**: Check for React/Yjs/Slate.js updates
2. **Security Review**: Audit authentication and sharing permissions
3. **Performance Testing**: Test with large documents and multiple users
4. **Error Handling**: Improve WebSocket error recovery
5. **Type Safety**: Address remaining TypeScript `any` types

### 5. Future Development Priorities

1. **Mobile Responsiveness**: Optimize three-panel layout for mobile
2. **Advanced AI Features**: Expand COMPOSER and CHATBOT capabilities
3. **Version History**: Implement document version tracking
4. **Advanced Permissions**: Role-based access control
5. **Performance Optimization**: Large document handling and rendering
6. **Offline-First**: Enhanced offline editing capabilities

### 6. Documentation Maintenance

- Update `CLAUDE.md` with new features and patterns
- Maintain `blockinfo-documentation.txt` for architecture changes
- Document new API endpoints and WebSocket protocols
- Create troubleshooting guides for common collaboration issues

## Production Deployment Considerations

1. **WebSocket Scaling**: Consider WebSocket load balancing for multiple servers
2. **Database Performance**: Optimize PostgreSQL for document storage queries
3. **Redis Configuration**: Ensure Redis persistence and clustering for collaboration
4. **SSL/TLS**: Secure WebSocket connections (wss://) for production
5. **Monitoring**: Implement logging for collaboration events and errors
6. **Backup Strategy**: Regular backups of user documents and collaborative state

This documentation provides a comprehensive view of the Dragon project's current state and should enable smooth resumption of development after an extended pause.
