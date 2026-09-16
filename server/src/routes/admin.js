const express = require('express');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const {
  getUserByUsername,
  verifyUser,
  setUserAdmin,
  getAllRooms,
  getMessages,
  getAllUsers,
  getSystemStats,
  deleteRoom
} = require('../db');
const { activeTokens } = require('./auth');

const router = express.Router();

const MASTER_DEV_KEY = process.env.ADMIN_PASSKEY || 'kd_dev_admin_2026';

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function calculateUploadsSize() {
  const uploadsDir = path.join(__dirname, '../../uploads');
  if (!fs.existsSync(uploadsDir)) return 0;
  let totalBytes = 0;
  const files = fs.readdirSync(uploadsDir);
  for (const file of files) {
    try {
      const stats = fs.statSync(path.join(uploadsDir, file));
      if (stats.isFile()) totalBytes += stats.size;
    } catch (e) { /* ignore */ }
  }
  return totalBytes;
}

function generateToken() {
  return crypto.randomBytes(32).toString('hex');
}

// Middleware: Authenticate user session
function getSessionUser(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.substring(7);
  const session = activeTokens.get(token);
  if (!session) return null;
  return getUserByUsername(session.username);
}

// Middleware: Require Admin
function requireAdmin(req, res, next) {
  const user = getSessionUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (!user.isAdmin) {
    return res.status(403).json({ error: 'Developer / Admin access required' });
  }
  req.adminUser = user;
  next();
}

// POST /api/admin/login: Direct developer portal login with passkey
router.post('/admin/login', (req, res) => {
  const { username, password, passkey } = req.body;

  if (!username || !password || !passkey) {
    return res.status(400).json({ error: 'Username, password, and developer passkey are required' });
  }

  if (passkey.trim() !== MASTER_DEV_KEY) {
    return res.status(401).json({ error: 'Invalid developer passkey' });
  }

  const user = verifyUser(username.trim(), password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  // Grant admin privileges
  setUserAdmin(user.username, true);

  const token = generateToken();
  activeTokens.set(token, { username: user.username, createdAt: Date.now() });

  return res.json({
    success: true,
    token,
    user: { id: user.id, username: user.username, isAdmin: true }
  });
});

// POST /api/admin/verify-passkey: Promotes existing logged-in session
router.post('/admin/verify-passkey', (req, res) => {
  const { passkey } = req.body;
  const user = getSessionUser(req);

  if (!user) {
    return res.status(401).json({ error: 'Please log in first' });
  }

  if (!passkey || passkey.trim() !== MASTER_DEV_KEY) {
    return res.status(401).json({ error: 'Invalid developer passkey' });
  }

  setUserAdmin(user.username, true);

  return res.json({
    success: true,
    message: 'Developer privileges granted successfully!',
    user: { ...user, isAdmin: true }
  });
});

// GET /api/admin/stats
router.get('/admin/stats', requireAdmin, (req, res) => {
  const stats = getSystemStats();
  const storageBytes = calculateUploadsSize();
  return res.json({
    success: true,
    stats: {
      ...stats,
      storageBytes,
      formattedStorage: formatBytes(storageBytes)
    }
  });
});

// GET /api/admin/rooms: List all rooms
router.get('/admin/rooms', requireAdmin, (req, res) => {
  const rooms = getAllRooms();
  return res.json({ success: true, rooms });
});

// GET /api/admin/rooms/:room/messages: Inspect any room's messages
router.get('/admin/rooms/:room/messages', requireAdmin, (req, res) => {
  const { room } = req.params;
  const messages = getMessages(room);
  return res.json({ success: true, room, messages });
});

// GET /api/admin/users: Directory of all users
router.get('/admin/users', requireAdmin, (req, res) => {
  const users = getAllUsers();
  return res.json({ success: true, users });
});

// DELETE /api/admin/rooms/:room: Wipe room messages
router.delete('/admin/rooms/:room', requireAdmin, (req, res) => {
  const { room } = req.params;
  const deleted = deleteRoom(room);
  return res.json({ success: true, message: `Deleted ${deleted} messages from room ${room}` });
});

module.exports = router;
