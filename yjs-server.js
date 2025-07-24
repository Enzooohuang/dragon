const WebSocket = require('ws');

const host = process.env.HOST || 'localhost';
const port = process.env.PORT || 1234;

const wss = new WebSocket.Server({ host, port });

// Simple Yjs WebSocket server setup
wss.on('connection', (ws, request) => {
  console.log('📡 New client connected');
  
  ws.on('message', (message) => {
    // Broadcast message to all other connected clients
    wss.clients.forEach((client) => {
      if (client !== ws && client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  });

  ws.on('close', () => {
    console.log('📡 Client disconnected');
  });
});

console.log(`🚀 Simple Yjs WebSocket server running on ws://${host}:${port}`);
console.log('   Ready for collaboration testing!');