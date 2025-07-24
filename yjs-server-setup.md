# Yjs WebSocket Server Setup

## Quick Start (For Testing)

To test the collaboration features, you need a WebSocket server running. Here's the simplest setup:

### Option 1: Simple Node.js Server (Recommended for testing)

1. Create a new file `yjs-server.js` in your project root:

```javascript
const WebSocket = require('ws')
const { setupWSConnection } = require('y-websocket/bin/utils')

const host = process.env.HOST || 'localhost'
const port = process.env.PORT || 1234

const wss = new WebSocket.Server({ host, port })

wss.on('connection', setupWSConnection)

console.log(`🚀 Yjs WebSocket server running on ws://${host}:${port}`)
```

2. Install the WebSocket server dependency:
```bash
npm install ws
```

3. Run the server:
```bash
node yjs-server.js
```

### Option 2: Use the official y-websocket server

1. Install globally:
```bash
npm install -g y-websocket
```

2. Run the server:
```bash
y-websocket-server --port 1234
```

## Testing Collaboration

1. Start the WebSocket server (using either option above)
2. Open your React app in multiple browser tabs
3. Navigate to the page with `YjsCollaborationDemo`
4. Start typing in one tab - you should see changes appear in other tabs!

## Production Setup

For production, consider:
- **Hocuspocus**: A production-ready Yjs server with authentication
- **Liveblocks**: Managed collaboration service
- **Custom server**: With authentication, persistence, and scaling

## Environment Variables

You can customize the WebSocket URL in your app:

```typescript
// In your component
<TargetEditor
  documentId="my-document"
  enableCollaboration={true}
  websocketUrl={process.env.REACT_APP_YJS_WEBSOCKET_URL || 'ws://localhost:1234'}
/>
```

Add to your `.env.local`:
```
REACT_APP_YJS_WEBSOCKET_URL=ws://localhost:1234
```