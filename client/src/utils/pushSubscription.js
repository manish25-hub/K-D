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
 * Registers the browser push subscription and syncs it with the backend database.
 */
export async function subscribeUserToPush(username, room, authToken) {
  if (typeof window === 'undefined') return null;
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

    // Fetch server VAPID public key
    const keyRes = await fetch('/api/notifications/vapid-public-key');
    if (!keyRes.ok) {
      console.warn('[WebPush] Failed to fetch VAPID public key.');
      return null;
    }
    const keyData = await keyRes.json();
    if (!keyData.publicKey) {
      console.warn('[WebPush] VAPID public key empty in response.');
      return null;
    }

    // Subscribe or retrieve existing subscription
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      const convertedVapidKey = urlBase64ToUint8Array(keyData.publicKey);
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: convertedVapidKey
      });
    }

    // Save subscription in backend database
    const headers = { 'Content-Type': 'application/json' };
    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }

    await fetch('/api/notifications/subscribe', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        subscription,
        username,
        room
      })
    });

    console.log('[WebPush] Push subscription synced successfully for user:', username);
    return subscription;
  } catch (err) {
    console.warn('[WebPush] Failed to subscribe user to push notifications:', err);
    return null;
  }
}
