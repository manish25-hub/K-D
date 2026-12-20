const webpush = require('web-push');
const path = require('path');
const fs = require('fs');

const dataDir = path.join(__dirname, '../../data');
const vapidFilePath = path.join(dataDir, 'vapid.json');

let vapidKeys = {
  publicKey: (process.env.VAPID_PUBLIC_KEY || '').trim(),
  privateKey: (process.env.VAPID_PRIVATE_KEY || '').trim()
};
let vapidInitialized = false;

// Initialize VAPID keys
try {
  if (!vapidKeys.publicKey || !vapidKeys.privateKey) {
    if (process.env.RENDER_EXTERNAL_URL) {
      console.warn(
        '[WebPush] WARNING: VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY env vars are not set. ' +
        'Temporary keys will be generated on disk and lost on server restart, breaking push notifications.'
      );
    }

    if (fs.existsSync(vapidFilePath)) {
      const stored = JSON.parse(fs.readFileSync(vapidFilePath, 'utf8'));
      vapidKeys = {
        publicKey: (stored.publicKey || '').trim(),
        privateKey: (stored.privateKey || '').trim()
      };
    } else {
      vapidKeys = webpush.generateVAPIDKeys();
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      fs.writeFileSync(vapidFilePath, JSON.stringify(vapidKeys, null, 2), 'utf8');
      console.log('[WebPush] Generated and stored new VAPID keys.');
    }
  }

  // Must be a valid mailto: or https:// URL (avoid .localhost, which push services reject)
  const subject = (process.env.VAPID_SUBJECT || 'mailto:noreply@example.com').trim();
  webpush.setVapidDetails(subject, vapidKeys.publicKey, vapidKeys.privateKey);
  vapidInitialized = true;
  console.log('[WebPush] VAPID successfully initialized.');
} catch (err) {
  console.error('[WebPush] Failed to initialize VAPID details:', err.message);
}

function getVapidPublicKey() {
  return vapidInitialized ? vapidKeys.publicKey : '';
}

/**
 * Dispatches a strictly disguised K-Drama notification.
 * Never includes sender, room name, or message text to preserve stealth.
 */
async function sendStealthPushNotification(pushSubscription, deleteSubscriptionByEndpoint) {
  if (!vapidInitialized) {
    console.warn('[WebPush] Skipping push dispatch: VAPID not initialized.');
    return;
  }
  if (!pushSubscription || !pushSubscription.endpoint) return;

  const payload = JSON.stringify({
    title: 'KD-Drama Update',
    body: 'A new trending episode has been uploaded. Watch now!',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: 'kd-chat-notification-group',
    url: '/'
  });

  const pushOptions = {
    TTL: 86400,
    headers: {
      Urgency: 'high',
      Topic: 'kd-chat-notification-group'
    }
  };

  try {
    await webpush.sendNotification(pushSubscription, payload, pushOptions);
  } catch (err) {
    const code = err && err.statusCode;
    // 403 indicates VAPID key mismatch (stale subscription from old keys); 404/410 indicate expired endpoints
    if (code === 403 || code === 404 || code === 410) {
      console.log(`[WebPush] Subscription invalid or expired (${code}). Cleaning up endpoint.`);
      if (typeof deleteSubscriptionByEndpoint === 'function') {
        try {
          await deleteSubscriptionByEndpoint(pushSubscription.endpoint);
        } catch (dbErr) {
          console.error('[WebPush] Error deleting stale subscription:', dbErr.message);
        }
      }
    } else {
      console.error(`[WebPush] Error dispatching push notification (status ${code || 'unknown'}):`, err.message);
    }
  }
}

module.exports = {
  getVapidPublicKey,
  sendStealthPushNotification
};
