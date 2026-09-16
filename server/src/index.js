const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const uploadRoutes = require('./routes/upload');
const { setupSocketIO } = require('./socket');

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 5000;

// Enable CORS
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'DELETE', 'OPTIONS']
}));

app.use(express.json());

// Serve static uploads
const uploadsDir = path.join(__dirname, '../uploads');
app.use('/uploads', express.static(uploadsDir, {
  setHeaders: (res) => {
    res.set('Access-Control-Allow-Origin', '*');
  }
}));

// API Routes
app.use('/api', uploadRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Serve frontend static build
const clientDistDir = path.join(__dirname, '../../client/dist');
if (fs.existsSync(clientDistDir)) {
  app.use(express.static(clientDistDir));

  // Fallback for SPA navigation (Express 5 compatible)
  app.use((req, res, next) => {
    if (
      req.method === 'GET' &&
      !req.path.startsWith('/api') &&
      !req.path.startsWith('/uploads') &&
      !req.path.startsWith('/socket.io')
    ) {
      return res.sendFile(path.join(clientDistDir, 'index.html'));
    }
    next();
  });
}

// Setup Socket.IO
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  },
  maxHttpBufferSize: 1e8 // 100MB for files/sockets
});

setupSocketIO(io);

// Listen on 0.0.0.0 so all network devices (phones, friends) can connect
server.listen(PORT, '0.0.0.0', () => {
  console.log(`[Server] WhatsApp Web Chat server is running on port ${PORT}`);
  console.log(`[Server] Local URL:   http://localhost:${PORT}`);
  console.log(`[Server] Uploads dir: ${uploadsDir}`);
});
