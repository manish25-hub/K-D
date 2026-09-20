const express = require('express');
const { saveSubscription } = require('../db');
const { getVapidPublicKey } = require('../services/pushNotification');
const { activeTokens } = require('./auth');

const router = express.Router();

/**
 * GET /api/notifications/vapid-public-key
 * Returns the application server public key for browser push subscription
 */
router.get('/notifications/vapid-public-key', (req, res) => {
  const publicKey = getVapidPublicKey();
  if (!publicKey) {
    return res.status(503).json({ error: 'Push service unavailable or VAPID key not initialized' });
  }
  return res.json({ success: true, publicKey });
});

/**
 * POST /api/notifications/subscribe
 * Registers or updates a browser push subscription for a user and room
 */
router.post('/notifications/subscribe', async (req, res) => {
  const { subscription, username: bodyUsername, room } = req.body;

  if (!subscription || !subscription.endpoint) {
    return res.status(400).json({ error: 'Valid push subscription object required' });
  }

  // Determine username from auth header or request body
  let username = bodyUsername;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    const session = activeTokens.get(token);
    if (session && session.username) {
      username = session.username;
    }
  }

  if (!username) {
    return res.status(400).json({ error: 'Username is required to associate push subscription' });
  }

  try {
    await saveSubscription({
      username: username.trim(),
      room: room ? room.trim() : null,
      subscription
    });

    return res.json({ success: true, message: 'Push subscription stored successfully' });
  } catch (err) {
    console.error('[WebPush] Failed to store push subscription:', err);
    return res.status(500).json({ error: 'Failed to register push subscription' });
  }
});

module.exports = router;
