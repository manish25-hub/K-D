/**
 * Web Crypto API client-side End-to-End Encryption (E2EE)
 * AES-GCM 256-bit with PBKDF2 Key Derivation
 */

import { useState, useEffect } from 'react';

// Global decryption cache to ensure 60fps rendering without UI flicker
const decryptCache = new Map();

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
 * Computes a quick SHA-256 fingerprint of a string
 */
async function computeFingerprint(str) {
  try {
    const data = new TextEncoder().encode(str);
    const hash = await window.crypto.subtle.digest('SHA-256', data);
    const bytes = new Uint8Array(hash);
    return Array.from(bytes.slice(0, 8)).map(b => b.toString(16).padStart(2, '0')).join('');
  } catch (e) {
    return String(str.length);
  }
}

/**
 * Derives an AES-GCM 256-bit CryptoKey from a user passphrase and room name.
 * Uses PBKDF2 with 100,000 iterations and SHA-256.
 */
export async function deriveRoomKey(passphrase, roomName) {
  if (!passphrase || !passphrase.trim()) {
    throw new Error('Encryption passphrase cannot be empty');
  }

  const normalizedRoom = (roomName || 'general').trim().toLowerCase();
  const rawKey = new TextEncoder().encode(passphrase.trim());
  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    rawKey,
    'PBKDF2',
    false,
    ['deriveKey']
  );

  // Deterministic salt tied to room ensures room participants with matching key get identical AES keys
  const salt = new TextEncoder().encode(`kd-room-e2ee-salt-v1:${normalizedRoom}`);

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

  const fingerprint = await computeFingerprint(`${passphrase}:${normalizedRoom}`);

  return { cryptoKey, fingerprint };
}

/**
 * Encrypts plain text with AES-GCM 256-bit using a fresh 12-byte IV.
 * Returns base64 ciphertext and base64 IV.
 */
export async function encryptMessage(plainText, cryptoKey) {
  if (!plainText) {
    return { ciphertext: '', iv: '' };
  }

  if (!cryptoKey) {
    throw new Error('No encryption key provided');
  }

  // Generate 96-bit (12-byte) initialization vector
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const encodedData = new TextEncoder().encode(plainText);

  const ciphertextBuffer = await window.crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv
    },
    cryptoKey,
    encodedData
  );

  const ciphertext = uint8ArrayToBase64(new Uint8Array(ciphertextBuffer));
  const ivBase64 = uint8ArrayToBase64(iv);

  return { ciphertext, iv: ivBase64 };
}

/**
 * Decrypts a base64 ciphertext using the AES-GCM 256-bit cryptoKey and IV.
 * Returns fallback "[Encrypted Message - Key Mismatch]" if decryption fails.
 */
export async function decryptMessage(ciphertextBase64, ivBase64, cryptoKey, fingerprint = '') {
  if (!ciphertextBase64) return '';

  let actualCiphertext = ciphertextBase64;
  let actualIv = ivBase64;

  // Support packed "IV:CIPHERTEXT" format if passed in text directly
  if (!actualIv && ciphertextBase64.includes(':')) {
    const parts = ciphertextBase64.split(':');
    if (parts.length === 2) {
      actualIv = parts[0];
      actualCiphertext = parts[1];
    }
  }

  if (!cryptoKey || !actualIv) {
    return '[Encrypted Message - Key Mismatch]';
  }

  // Check in-memory cache
  const cacheKey = `${fingerprint}:${actualIv}:${actualCiphertext}`;
  if (decryptCache.has(cacheKey)) {
    return decryptCache.get(cacheKey);
  }

  try {
    const iv = base64ToUint8Array(actualIv);
    const ciphertext = base64ToUint8Array(actualCiphertext);

    const decryptedBuffer = await window.crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv
      },
      cryptoKey,
      ciphertext
    );

    const decryptedText = new TextDecoder().decode(decryptedBuffer);
    decryptCache.set(cacheKey, decryptedText);
    return decryptedText;
  } catch (err) {
    const failureText = '[Encrypted Message - Key Mismatch]';
    decryptCache.set(cacheKey, failureText);
    return failureText;
  }
}

/**
 * React hook for decrypting message text smoothly with in-memory caching.
 */
export function useDecryptedText(text, iv, cryptoKey, fingerprint = '') {
  const getCachedOrInitial = () => {
    if (!text) return '';
    if (!iv && !text.includes(':')) return text;
    if (!cryptoKey) return '[Encrypted Message - Key Mismatch]';

    let actualCiphertext = text;
    let actualIv = iv;
    if (!actualIv && text.includes(':')) {
      const parts = text.split(':');
      if (parts.length === 2) {
        actualIv = parts[0];
        actualCiphertext = parts[1];
      }
    }

    const cacheKey = `${fingerprint}:${actualIv}:${actualCiphertext}`;
    if (decryptCache.has(cacheKey)) {
      return decryptCache.get(cacheKey);
    }
    return '...';
  };

  const [decrypted, setDecrypted] = useState(getCachedOrInitial);

  useEffect(() => {
    let isMounted = true;
    if (!text) {
      setDecrypted('');
      return;
    }

    if (!iv && !text.includes(':')) {
      setDecrypted(text);
      return;
    }

    if (!cryptoKey) {
      setDecrypted('[Encrypted Message - Key Mismatch]');
      return;
    }

    decryptMessage(text, iv, cryptoKey, fingerprint).then((result) => {
      if (isMounted) {
        setDecrypted(result);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [text, iv, cryptoKey, fingerprint]);

  return decrypted;
}

/**
 * Clear the in-memory decryption cache (e.g. when room key changes)
 */
export function clearDecryptionCache() {
  decryptCache.clear();
}

