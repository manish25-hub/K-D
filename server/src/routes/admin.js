const express = require('express');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const {
  getUserByUsername,
  createUser,
  verifyUser,
  setUserAdmin,
  getAllRooms,
  getMessages,
  getAllUsers,
  getSystemStats,
  deleteRoom,
  deleteUser,
  clearOldMessages,
  migrateEncryptedMessages
} = require('../db');
const { activeTokens, revokeUserTokens } = require('./auth');
const {
  broadcastUserDeleted,
  broadcastRoomDeleted,
  broadcastMessagesPurged
} = require('../socket');

const router = express.Router();

const MASTER_DEV_KEY = process.env.ADMIN_PASSKEY || '';

function isValidPasskey(input) {
  if (!MASTER_DEV_KEY || typeof input !== 'string') return false;
  const a = Buffer.from(input.trim(), 'utf8');
  const b = Buffer.from(MASTER_DEV_KEY.trim(), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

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
  try {
    const files = fs.readdirSync(uploadsDir);
    for (const file of files) {
      try {
        const stats = fs.statSync(path.join(uploadsDir, file));
        if (stats.isFile()) totalBytes += stats.size;
      } catch (e) { /* ignore single file stat errors */ }
    }
  } catch (e) { /* ignore dir read errors */ }
  return totalBytes;
}

function generateToken() {
  return crypto.randomBytes(32).toString('hex');
}

// Middleware: Authenticate user session
async function getSessionUser(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.substring(7).trim();
  if (!token) return null;
  const session = activeTokens.get(token);
  if (!session || !session.username) return null;
  return await getUserByUsername(session.username);
}

// Middleware: Require Admin
async function requireAdmin(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized: Authentication token required' });
    }

    const token = authHeader.substring(7).trim();
    const session = activeTokens.get(token);
    if (!session || !session.username) {
      return res.status(401).json({ error: 'Unauthorized: Session invalid or expired' });
    }

    const user = await getUserByUsername(session.username);
    if (!user) {
      activeTokens.delete(token);
      return res.status(401).json({ error: 'Unauthorized: User account not found' });
    }

    if (!user.isAdmin) {
      return res.status(403).json({ error: 'Forbidden: Developer / Admin access required' });
    }

    req.adminUser = user;
    next();
  } catch (err) {
    console.error('requireAdmin error:', err.message);
    return res.status(500).json({ error: 'Authorization check failed' });
  }
}

// POST /api/admin/login: Direct developer portal login with passkey
router.post('/admin/login', async (req, res) => {
  const { username, password, passkey } = req.body;

  if (!username || !password || !passkey) {
    return res.status(400).json({ error: 'Username, password, and developer passkey are required' });
  }

  if (!MASTER_DEV_KEY) {
    return res.status(503).json({ error: 'Admin passkey is not configured on this server' });
  }

  if (!isValidPasskey(passkey)) {
    return res.status(401).json({ error: 'Invalid developer passkey' });
  }

  try {
    let user = await verifyUser(username.trim(), password);
    if (!user) {
      // If user doesn't exist yet and passkey is valid, auto-provision developer account
      const existing = await getUserByUsername(username.trim());
      if (!existing) {
        const created = await createUser(username.trim(), password);
        if (created) {
          user = { id: created.id, username: created.username, isAdmin: true };
        }
      }
      if (!user) {
        return res.status(401).json({ error: 'Invalid username or password' });
      }
    }

    // Grant admin privileges
    await setUserAdmin(user.username, true);

    const token = generateToken();
    activeTokens.set(token, { username: user.username, createdAt: Date.now() });

    return res.json({
      success: true,
      token,
      user: { id: user.id, username: user.username, isAdmin: true }
    });
  } catch (err) {
    console.error('Admin login error:', err.message);
    return res.status(500).json({ error: 'Admin authentication failed' });
  }
});

// POST /api/admin/verify-passkey: Promotes existing logged-in session
router.post('/admin/verify-passkey', async (req, res) => {
  const { passkey } = req.body;

  try {
    const user = await getSessionUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized: Valid user session required' });
    }

    if (!MASTER_DEV_KEY) {
      return res.status(503).json({ error: 'Admin passkey is not configured on this server' });
    }

    if (!passkey || !isValidPasskey(passkey)) {
      return res.status(401).json({ error: 'Invalid developer passkey' });
    }

    await setUserAdmin(user.username, true);

    return res.json({
      success: true,
      message: 'Developer privileges granted successfully!',
      user: { ...user, isAdmin: true }
    });
  } catch (err) {
    console.error('Verify passkey error:', err.message);
    return res.status(500).json({ error: 'Failed to verify passkey' });
  }
});

// GET /api/admin/stats: Real-time server and database stats
router.get('/admin/stats', requireAdmin, async (req, res) => {
  try {
    const stats = await getSystemStats();
    const storageBytes = calculateUploadsSize();
    return res.json({
      success: true,
      stats: {
        ...stats,
        storageBytes,
        formattedStorage: formatBytes(storageBytes)
      }
    });
  } catch (err) {
    console.error('Admin stats error:', err.message);
    return res.status(500).json({ error: 'Failed to retrieve system statistics' });
  }
});

// GET /api/admin/rooms: List all rooms
router.get('/admin/rooms', requireAdmin, async (req, res) => {
  try {
    const rooms = await getAllRooms();
    return res.json({ success: true, rooms });
  } catch (err) {
    console.error('Admin rooms error:', err.message);
    return res.status(500).json({ error: 'Failed to retrieve rooms' });
  }
});

// GET /api/admin/rooms/:room/messages: Inspect any room's messages
router.get('/admin/rooms/:room/messages', requireAdmin, async (req, res) => {
  const { room } = req.params;
  try {
    const messages = await getMessages(room);
    return res.json({ success: true, room, messages });
  } catch (err) {
    console.error('Admin inspect room messages error:', err.message);
    return res.status(500).json({ error: 'Failed to load messages for room' });
  }
});

// GET /api/admin/users: Directory of all users
router.get('/admin/users', requireAdmin, async (req, res) => {
  try {
    const users = await getAllUsers();
    return res.json({ success: true, users });
  } catch (err) {
    console.error('Admin get users error:', err.message);
    return res.status(500).json({ error: 'Failed to retrieve users' });
  }
});

// DELETE /api/admin/users/:id: Drop user record, messages, active tokens, and sockets
router.delete('/admin/users/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const { deleted, username } = await deleteUser(id);
    if (!deleted) {
      return res.status(404).json({ error: 'User account not found' });
    }
    if (username) {
      revokeUserTokens(username);
      broadcastUserDeleted(username);
    }
    console.log(`[Admin] Permanently deleted user account & history: ${username || id}`);
    return res.json({
      success: true,
      message: `User account "${username || id}" and all associated history were permanently deleted.`
    });
  } catch (err) {
    console.error('Admin delete user error:', err.message);
    return res.status(500).json({ error: 'Failed to delete user account' });
  }
});

// DELETE /api/admin/rooms/:room: Wipe specific room messages and notify active clients
router.delete('/admin/rooms/:room', requireAdmin, async (req, res) => {
  const { room } = req.params;
  try {
    const deleted = await deleteRoom(room);
    broadcastRoomDeleted(room);
    console.log(`[Admin] Permanently deleted room: ${room} (${deleted} messages cleared).`);
    return res.json({
      success: true,
      message: `Room "${room}" and ${deleted} message(s) were permanently deleted.`
    });
  } catch (err) {
    console.error('Admin delete room error:', err.message);
    return res.status(500).json({ error: 'Failed to delete room messages' });
  }
});

/**
 * POST /api/admin/clear-old-messages & DELETE /api/admin/clear-old-messages
 * Secured developer maintenance endpoint:
 * Purges chat messages by retention period (or all messages if days === 0)
 * and dispatches live update event to open client applications.
 */
async function handleClearOldMessages(req, res) {
  try {
    const rawDays = req.body?.days !== undefined ? req.body.days : req.query?.days;
    // Default to 30 days if unspecified, or 0 if explicitly requested to wipe all
    const days = rawDays !== undefined ? Number(rawDays) : 30;
    const deletedCount = await clearOldMessages(days);

    // Broadcast live event to open client applications
    broadcastMessagesPurged({ days, deletedCount });

    console.log(`[Admin Maintenance] Purged ${deletedCount} messages (retention: ${days === 0 ? 'All' : days + ' days'}).`);
    return res.json({
      success: true,
      deletedCount: Number(deletedCount) || 0,
      days,
      message: days === 0
        ? `Successfully cleared all ${deletedCount} message(s) across all chats.`
        : `Successfully cleared ${deletedCount} message(s) older than ${days} day(s).`
    });
  } catch (err) {
    console.error('Admin clear old messages error:', err.message);
    return res.status(500).json({ error: 'Failed to execute message cleanup' });
  }
}

router.post('/admin/clear-old-messages', requireAdmin, handleClearOldMessages);
router.delete('/admin/clear-old-messages', requireAdmin, handleClearOldMessages);

// POST /api/admin/clean-encrypted: Decrypt and normalize all remaining legacy encrypted messages across all rooms
router.post('/admin/clean-encrypted', requireAdmin, async (req, res) => {
  try {
    await migrateEncryptedMessages();
    return res.json({
      success: true,
      message: 'All historical encrypted messages have been decrypted and normalized to plain text.'
    });
  } catch (err) {
    console.error('Admin clean encrypted error:', err.message);
    return res.status(500).json({ error: 'Failed to clean encrypted messages' });
  }
});

module.exports = router;
