const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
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
const roomsRoutes = require('./routes/rooms');
const { setupSocketIO } = require('./socket');

const app = express();
const server = http.createServer(app);

// Trust proxy for accurate client IP identification behind reverse proxies (Render, Cloudflare, etc.)
app.set('trust proxy', 1);

// Dynamic cloud port allocation (Render, Railway, Fly.io, etc.)
const PORT = process.env.PORT || 5000;

// ─── 1. SECURE HTTP HEADERS (HELMET) ─────────────────
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        imgSrc: [
          "'self'",
          "data:",
          "blob:",
          "https://images.unsplash.com",
          "https://m.media-amazon.com",
          "https://image.tmdb.org",
          "https://upload.wikimedia.org",
          "https://cdn.jsdelivr.net"
        ],
        mediaSrc: ["'self'", "data:", "blob:"],
        connectSrc: ["'self'", "wss:", "ws:", "https://*"]
      }
    },
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  })
);

// ─── 2. TIGHT CROSS-ORIGIN RESOURCE SHARING (CORS) ───
const allowedOrigins = [
  process.env.CLIENT_ORIGIN,
  process.env.RENDER_EXTERNAL_URL,
  'http://localhost:5173',
  'http://localhost:5000',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5000'
].filter(Boolean);

function isOriginAllowed(origin) {
  if (!origin) return true; // Direct same-origin requests, mobile webviews, or server-to-server requests
  if (allowedOrigins.includes(origin)) return true;
  try {
    const url = new URL(origin);
    if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
      return true;
    }
  } catch (e) {
    return false;
  }
  return false;
}

const corsOptions = {
  origin: (origin, callback) => {
    if (isOriginAllowed(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Blocked by CORS policy: Unauthorized origin domain'));
  },
  methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
  credentials: true
};

app.use(cors(corsOptions));
app.use(express.json({ limit: '10mb' }));

// ─── 3. EXPRESS API RATE LIMITING (DDOS DEFENSE) ─────
// Global rate limiter: max 100 requests per 15 minutes per IP
const globalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many requests from this IP. Please try again after 15 minutes.' }
});

// Sensitive authentication rate limiter: 5 attempts per 15 minutes to block brute-force hacker attacks
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts from this IP. Please try again after 15 minutes.' }
});

// Apply rate limiters
app.use('/api', globalRateLimiter);
app.use('/api/auth/login', authRateLimiter);
app.use('/api/auth/register', authRateLimiter);
app.use('/api/admin/login', authRateLimiter);
app.use('/api/admin/verify-passkey', authRateLimiter);

// Static file uploads directory
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir, {
  setHeaders: (res, filePath) => {
    res.set('Cross-Origin-Resource-Policy', 'cross-origin');
    res.set('X-Content-Type-Options', 'nosniff');
    const ext = path.extname(filePath).toLowerCase();
    const safeInlineExts = ['.webp', '.jpg', '.jpeg', '.png', '.gif', '.mp3', '.wav', '.ogg', '.webm', '.m4a', '.mp4'];
    if (!safeInlineExts.includes(ext)) {
      res.set('Content-Disposition', 'attachment');
    }
  }
}));

// API Routes
app.use('/api', authRoutes);
app.use('/api', adminRoutes);
app.use('/api', uploadRoutes);
app.use('/api', notificationsRoutes);
app.use('/api', roomsRoutes);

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
  app.use(express.static(clientDistDir, {
    setHeaders: (res, filePath) => {
      // Force mobile browsers and PWAs to always revalidate entry files and service workers
      if (
        filePath.endsWith('index.html') ||
        filePath.endsWith('sw.js') ||
        filePath.endsWith('manifest.json')
      ) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
      } else {
        // Static assets with unique hashes (JS, CSS, images) can be cached long-term
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
    }
  }));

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
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      return res.sendFile(indexPath);
    }
    next();
  });
}

// Centralized security error handler (prevents any raw stack trace or system leaks)
app.use((err, req, res, next) => {
  if (err && err.message && err.message.includes('CORS')) {
    return res.status(403).json({ error: 'Access denied: Cross-Origin request blocked by security policy' });
  }
  console.error('[Security Middleware Error]:', err.message || 'Internal error');
  return res.status(500).json({ error: 'Internal server error' });
});

// Socket.IO real-time server with tight CORS
const io = new Server(server, {
  cors: {
    origin: (origin, callback) => {
      if (isOriginAllowed(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Blocked by CORS: Unauthorized origin'));
    },
    methods: ['GET', 'POST'],
    credentials: true
  },
  maxHttpBufferSize: 1e8
});

setupSocketIO(io);

// Listen on all network interfaces for containerized/cloud environments
server.listen(PORT, '0.0.0.0', () => {
  console.log(`[K_D ROOM] Server successfully bound to port ${PORT}`);
  console.log(`[K_D ROOM] Mode: ${process.env.NODE_ENV || 'production'}`);
  if (!process.env.RENDER_EXTERNAL_URL) {
    console.log(`[K_D ROOM] Local testing URL: http://localhost:${PORT}`);
    console.log('[K_D ROOM] Security notice: Using localhost for testing. The original live link can be provided by the master of the application.');
  }
});
