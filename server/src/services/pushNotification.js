const webpush = require('web-push');
const path = require('path');
const fs = require('fs');

const dataDir = path.join(__dirname, '../../data');
const vapidFilePath = path.join(dataDir, 'vapid.json');

let vapidKeys = {
  publicKey: process.env.VAPID_PUBLIC_KEY || '',
  privateKey: process.env.VAPID_PRIVATE_KEY || ''
};

// Initialize VAPID keys
try {
  if (!vapidKeys.publicKey || !vapidKeys.privateKey) {
    if (fs.existsSync(vapidFilePath)) {
      const stored = JSON.parse(fs.readFileSync(vapidFilePath, 'utf8'));
      vapidKeys = stored;
    } else {
      vapidKeys = webpush.generateVAPIDKeys();
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      fs.writeFileSync(vapidFilePath, JSON.stringify(vapidKeys, null, 2), 'utf8');
      console.log('[WebPush] Generated and stored new VAPID keys.');
    }
  }

  const subject = process.env.VAPID_SUBJECT || 'mailto:support@kddrama.com';
  webpush.setVapidDetails(subject, vapidKeys.publicKey, vapidKeys.privateKey);
  console.log('[WebPush] VAPID successfully initialized.');
} catch (err) {
  console.error('[WebPush] Failed to initialize VAPID details:', err.message);
}

function getVapidPublicKey() {
  return vapidKeys.publicKey;
}

/**
 * Dispatches a strictly disguised TeluguTunes music notification.
 * Never includes sender, room name, or message text to preserve stealth.
 */
async function sendStealthPushNotification(pushSubscription, deleteSubscriptionByEndpoint) {
  if (!pushSubscription || !pushSubscription.endpoint) return;

  const payload = JSON.stringify({
    title: 'TeluguTunes Daily Hits',
    body: 'A new trending Tollywood track is now streaming. Listen now!',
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
    // 404 or 410 indicates the subscription has expired or is no longer valid
    if (err.statusCode === 404 || err.statusCode === 410) {
      console.log(`[WebPush] Subscription expired (${err.statusCode}). Cleaning up endpoint.`);
      if (typeof deleteSubscriptionByEndpoint === 'function') {
        try {
          await deleteSubscriptionByEndpoint(pushSubscription.endpoint);
        } catch (dbErr) {
          console.error('[WebPush] Error deleting expired subscription:', dbErr.message);
        }
      }
    } else {
      console.error('[WebPush] Error dispatching push notification:', err.message);
    }
  }
}

module.exports = {
  getVapidPublicKey,
  sendStealthPushNotification
};
