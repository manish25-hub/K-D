/**
 * Converts a base64 string to a Uint8Array for Web Push applicationServerKey
 */
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/**
 * Compares two Uint8Array / ArrayBuffer keys byte-for-byte.
 */
function keysMatch(existingKeyBuffer, expectedKeyBytes) {
  if (!existingKeyBuffer || !expectedKeyBytes) return false;
  const existingBytes = new Uint8Array(existingKeyBuffer);
  if (existingBytes.length !== expectedKeyBytes.length) return false;
  for (let i = 0; i < existingBytes.length; i++) {
    if (existingBytes[i] !== expectedKeyBytes[i]) return false;
  }
  return true;
}

/**
 * Registers the browser push subscription and syncs it with the backend database.
 * Automatically replaces stale subscriptions if the server VAPID public key changed.
 */
export async function subscribeUserToPush(username, room, authToken) {
  if (typeof window === 'undefined') return null;
  if (!authToken) {
    console.log('[WebPush] Skipping subscription sync: missing auth token.');
    return null;
  }
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    console.log('[WebPush] Push notifications are not supported by this browser.');
    return null;
  }

  try {
    // Request notification permission if not yet granted
    let permission = Notification.permission;
    if (permission === 'default') {
      permission = await Notification.requestPermission();
    }
    if (permission !== 'granted') {
      console.log('[WebPush] Notification permission was not granted:', permission);
      return null;
    }

    // Wait for the active service worker
    const registration = await navigator.serviceWorker.ready;
    if (!registration) {
      console.warn('[WebPush] Service worker registration not found.');
      return null;
    }

    // Fetch current server VAPID public key (bypass cache so key rotations apply immediately)
    const keyRes = await fetch('/api/notifications/vapid-public-key', { cache: 'no-store' });
    if (!keyRes.ok) {
      console.warn('[WebPush] Failed to fetch VAPID public key:', keyRes.status);
      return null;
    }
    const keyData = await keyRes.json();
    if (!keyData.publicKey) {
      console.warn('[WebPush] VAPID public key empty in response.');
      return null;
    }

    const convertedVapidKey = urlBase64ToUint8Array(keyData.publicKey);

    // Retrieve existing subscription and re-subscribe if VAPID key changed
    let subscription = await registration.pushManager.getSubscription();
    if (subscription) {
      const existingKey = subscription.options?.applicationServerKey;
      if (!keysMatch(existingKey, convertedVapidKey)) {
        console.log('[WebPush] Server VAPID key changed. Refreshing push subscription...');
        try {
          await subscription.unsubscribe();
        } catch (unsubErr) {
          console.warn('[WebPush] Failed to unsubscribe stale subscription:', unsubErr);
        }
        subscription = null;
      }
    }

    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: convertedVapidKey
      });
    }

    // Save subscription in backend database (authenticated)
    const saveRes = await fetch('/api/notifications/subscribe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify({
        subscription,
        username,
        room
      })
    });

    if (!saveRes.ok) {
      console.warn('[WebPush] Failed to sync push subscription with server:', saveRes.status);
      return null;
    }

    console.log('[WebPush] Push subscription synced successfully for user:', username);
    return subscription;
  } catch (err) {
    console.warn('[WebPush] Failed to subscribe user to push notifications:', err);
    return null;
  }
}
