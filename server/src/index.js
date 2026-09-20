const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

// Load .env configuration if present (for local/custom development)
const envPath = path.join(__dirname, '../.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const idx = trimmed.indexOf('=');
      if (idx > 0) {
        const key = trimmed.substring(0, idx).trim();
        const val = trimmed.substring(idx + 1).trim();
        process.env[key] = val;
      }
    }
  });
}

const uploadRoutes = require('./routes/upload');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const notificationsRoutes = require('./routes/notifications');
const { setupSocketIO } = require('./socket');

const app = express();
const server = http.createServer(app);

// Dynamic cloud port allocation (Render, Railway, Fly.io, etc.)
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: '*', methods: ['GET', 'POST', 'DELETE', 'OPTIONS'] }));
app.use(express.json());

// Static file uploads directory
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir, {
  setHeaders: (res) => { res.set('Access-Control-Allow-Origin', '*'); }
}));

// API Routes
app.use('/api', authRoutes);
app.use('/api', adminRoutes);
app.use('/api', uploadRoutes);
app.use('/api', notificationsRoutes);

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    time: new Date().toISOString()
  });
});

// Serve compiled Vite production frontend
const clientDistDir = path.join(__dirname, '../../client/dist');
if (fs.existsSync(clientDistDir)) {
  app.use(express.static(clientDistDir));

  // Express 5 catch-all route to support client-side routing on page refresh
  app.get('{*splat}', (req, res, next) => {
    if (
      req.path.startsWith('/api') ||
      req.path.startsWith('/uploads') ||
      req.path.startsWith('/socket.io')
    ) {
      return next();
    }
    const indexPath = path.join(clientDistDir, 'index.html');
    if (fs.existsSync(indexPath)) {
      return res.sendFile(indexPath);
    }
    next();
  });
}

// Socket.IO real-time server
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
  maxHttpBufferSize: 1e8
});

setupSocketIO(io);

// Listen on all network interfaces for containerized/cloud environments
server.listen(PORT, '0.0.0.0', () => {
  console.log(`[K_D ROOM] Server successfully bound to port ${PORT}`);
  console.log(`[K_D ROOM] Mode: ${process.env.NODE_ENV || 'production'}`);
});
