const express = require('express');
const { saveSubscription } = require('../db');
const { getVapidPublicKey } = require('../services/pushNotification');
const { activeTokens } = require('./auth');

const router = express.Router();

function isValidPushSubscription(subscription) {
  if (!subscription || typeof subscription !== 'object') return false;
  if (typeof subscription.endpoint !== 'string') return false;
  try {
    const url = new URL(subscription.endpoint);
    if (url.protocol !== 'https:') return false;
  } catch (_) {
    return false;
  }
  if (
    !subscription.keys ||
    typeof subscription.keys.p256dh !== 'string' ||
    !subscription.keys.p256dh.trim() ||
    typeof subscription.keys.auth !== 'string' ||
    !subscription.keys.auth.trim()
  ) {
    return false;
  }
  return true;
}

/**
 * GET /api/notifications/vapid-public-key
 * Returns the application server public key for browser push subscription
 */
router.get('/notifications/vapid-public-key', (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  const publicKey = getVapidPublicKey();
  if (!publicKey) {
    return res.status(503).json({ error: 'Push service unavailable or VAPID key not initialized' });
  }
  return res.json({ success: true, publicKey });
});

/**
 * POST /api/notifications/subscribe
 * Registers or updates a browser push subscription for the authenticated user and room
 */
router.post('/notifications/subscribe', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const token = authHeader.substring(7).trim();
  const session = activeTokens.get(token);
  if (!session || !session.username) {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }
  const username = session.username;

  const { subscription, room } = req.body || {};

  if (!isValidPushSubscription(subscription)) {
    return res.status(400).json({ error: 'Valid push subscription object required' });
  }

  try {
    await saveSubscription({
      username: username.trim(),
      room: typeof room === 'string' && room.trim() ? room.trim() : null,
      subscription
    });

    return res.json({ success: true, message: 'Push subscription stored successfully' });
  } catch (err) {
    console.error('[WebPush] Failed to store push subscription:', err.message || err);
    return res.status(500).json({ error: 'Failed to register push subscription' });
  }
});

module.exports = router;
