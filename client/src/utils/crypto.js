/**
 * Web Crypto API client-side End-to-End Encryption (E2EE)
 * AES-GCM 256-bit with PBKDF2 Key Derivation
 */

// Global decryption and key caches in memory
const keyCache = new Map();

/**
 * Converts a Uint8Array to a Base64 string
 */
export function uint8ArrayToBase64(bytes) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

/**
 * Converts a Base64 string to a Uint8Array
 */
export function base64ToUint8Array(base64) {
  const binary = window.atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Automatically derives an AES-GCM 256-bit CryptoKey in memory using the combined
 * User Password + newly selected Room Code via PBKDF2 with SHA-256 (100,000 iterations).
 */
export async function deriveRoomKey(userPassword, roomCode) {
  if (typeof window === 'undefined' || !window.crypto || !window.crypto.subtle) {
    return null;
  }

  const pass = String(userPassword || '').trim();
  const room = String(roomCode || '').trim().toLowerCase();
  const combinedSecret = `${pass}:${room}`;

  if (keyCache.has(combinedSecret)) {
    return keyCache.get(combinedSecret);
  }

  try {
    const rawKey = new TextEncoder().encode(combinedSecret);
    const baseKey = await window.crypto.subtle.importKey(
      'raw',
      rawKey,
      'PBKDF2',
      false,
      ['deriveKey']
    );

    // Static room salt tied to the room code
    const salt = new TextEncoder().encode(`kd-room-e2ee-salt-v1:${room}`);

    const cryptoKey = await window.crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt,
        iterations: 100000,
        hash: 'SHA-256'
      },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );

    keyCache.set(combinedSecret, cryptoKey);
    return cryptoKey;
  } catch (err) {
    console.warn('[E2EE] Memory key derivation skipped or unsupported:', err.message);
    return null;
  }
}
