const express = require('express');
const crypto = require('crypto');
const { createUser, verifyUser, getUserByUsername } = require('../db');

const router = express.Router();

// Simple in-memory token store
const activeTokens = new Map(); // token -> { username, createdAt }

/**
 * SECURITY ISOLATION BOUNDARY:
 * Authentication & session lifecycle routes (/register, /login, /me, /logout) are
 * strictly isolated from the Web Push notification broadcast engine.
 * Under no circumstances may push alerts be triggered during authentication or session updates.
 */
function generateToken() {
  return crypto.randomBytes(32).toString('hex');
}

// POST /api/auth/register
router.post('/auth/register', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  const cleanUsername = username.trim();

  if (cleanUsername.length < 2 || cleanUsername.length > 30) {
    return res.status(400).json({ error: 'Username must be 2-30 characters' });
  }

  if (password.length < 4) {
    return res.status(400).json({ error: 'Password must be at least 4 characters' });
  }

  try {
    // Exact case-sensitive duplicate check
    const existing = await getUserByUsername(cleanUsername);
    if (existing) {
      return res.status(409).json({ error: 'Username is already in use.' });
    }

    const user = await createUser(cleanUsername, password);
    if (!user) {
      return res.status(409).json({ error: 'Username is already in use.' });
    }

    const token = generateToken();
    activeTokens.set(token, { username: user.username, createdAt: Date.now() });

    return res.json({
      success: true,
      token,
      user: { id: user.id, username: user.username, isAdmin: false }
    });
  } catch (err) {
    console.error('Registration error:', err.message);
    if (err.code === '23505' || err.message?.includes('UNIQUE') || err.message?.includes('unique') || err.message?.includes('duplicate')) {
      return res.status(409).json({ error: 'Username is already in use.' });
    }
    return res.status(500).json({ error: 'Failed to create user account' });
  }
});

// POST /api/auth/login
router.post('/auth/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  try {
    const user = await verifyUser(username.trim(), password);
    if (!user) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const token = generateToken();
    activeTokens.set(token, { username: user.username, createdAt: Date.now() });

    return res.json({
      success: true,
      token,
      user: { id: user.id, username: user.username, isAdmin: user.isAdmin }
    });
  } catch (err) {
    console.error('Login error:', err.message);
    return res.status(500).json({ error: 'Failed to authenticate user' });
  }
});

// GET /api/auth/me
router.get('/auth/me', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  const token = authHeader.substring(7);
  const session = activeTokens.get(token);
  if (!session) {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }

  try {
    const user = await getUserByUsername(session.username);
    if (!user) {
      activeTokens.delete(token);
      return res.status(401).json({ error: 'User not found' });
    }

    return res.json({
      success: true,
      user: { id: user.id, username: user.username, isAdmin: user.isAdmin }
    });
  } catch (err) {
    console.error('Session retrieval error:', err.message);
    return res.status(500).json({ error: 'Failed to retrieve session' });
  }
});

// POST /api/auth/logout
router.post('/auth/logout', (req, res) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    activeTokens.delete(token);
  }
  return res.json({ success: true });
});

function revokeUserTokens(username) {
  if (!username) return;
  for (const [token, session] of activeTokens.entries()) {
    if (session.username && session.username.toLowerCase() === username.toLowerCase()) {
      activeTokens.delete(token);
    }
  }
}

module.exports = router;
module.exports.activeTokens = activeTokens;
module.exports.revokeUserTokens = revokeUserTokens;
