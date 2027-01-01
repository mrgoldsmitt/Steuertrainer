/**
 * Steuertrainer – Clientseitige Zero-Knowledge End-to-End-Verschlüsselung
 * Nutzt ausschließlich die native Web Crypto API:
 *   PBKDF2 (SHA-256, 310.000 Iterationen) → HKDF-SHA-256 →
 *     1) authVerifier (32 Bytes Base64, an Worker gesendet)
 *     2) encKey (AES-256-GCM CryptoKey, extractable: false, bleibt im RAM)
 */
(function (global) {
  'use strict';

  const DEFAULT_ITERATIONS = 310000;

  function bytesToBase64(bytes) {
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  function base64ToBytes(b64) {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  function generateSalt(length = 16) {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    return bytesToBase64(bytes);
  }

  async function deriveKeys(password, saltBase64, iterations = DEFAULT_ITERATIONS) {
    const enc = new TextEncoder();
    const saltBytes = base64ToBytes(saltBase64);

    const passwordKey = await crypto.subtle.importKey(
      'raw',
      enc.encode(password),
      { name: 'PBKDF2' },
      false,
      ['deriveBits']
    );

    const masterBits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: saltBytes,
        iterations,
        hash: 'SHA-256'
      },
      passwordKey,
      512
    );

    const hkdfKey = await crypto.subtle.importKey(
      'raw',
      masterBits,
      { name: 'HKDF' },
      false,
      ['deriveBits', 'deriveKey']
    );

    const authBits = await crypto.subtle.deriveBits(
      {
        name: 'HKDF',
        hash: 'SHA-256',
        salt: saltBytes,
        info: enc.encode('steuertrainer-auth-v1')
      },
      hkdfKey,
      256
    );

    const encKey = await crypto.subtle.deriveKey(
      {
        name: 'HKDF',
        hash: 'SHA-256',
        salt: saltBytes,
        info: enc.encode('steuertrainer-enc-v1')
      },
      hkdfKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );

    return {
      authVerifier: bytesToBase64(new Uint8Array(authBits)),
      encKey
    };
  }

  async function encryptData(encKey, plainObject) {
    const iv = new Uint8Array(12);
    crypto.getRandomValues(iv);
    const plaintext = new TextEncoder().encode(JSON.stringify(plainObject));
    const ciphertext = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      encKey,
      plaintext
    );
    return {
      v: 1,
      alg: 'AES-256-GCM',
      iv: bytesToBase64(iv),
      ciphertext: bytesToBase64(new Uint8Array(ciphertext))
    };
  }

  async function decryptData(encKey, encryptedVault) {
    if (!encryptedVault || encryptedVault.v !== 1 || encryptedVault.alg !== 'AES-256-GCM') {
      throw new Error('Unbekanntes oder ungültiges Tresor-Format.');
    }
    const iv = base64ToBytes(encryptedVault.iv);
    const ciphertext = base64ToBytes(encryptedVault.ciphertext);
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      encKey,
      ciphertext
    );
    return JSON.parse(new TextDecoder().decode(decrypted));
  }

  async function apiJson(path, options = {}) {
    const res = await fetch(path, {
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      },
      ...options
    });
    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }
    if (!res.ok) {
      const msg = (data && data.error) || `HTTP-Fehler ${res.status}`;
      const err = new Error(msg);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  const state = {
    authenticated: false,
    unlocked: false,
    username: null,
    kdfSalt: null,
    kdfIterations: DEFAULT_ITERATIONS,
    updatedAt: null,
    encKey: null
  };

  async function checkSession() {
    try {
      const res = await apiJson('/api/auth/me', { method: 'GET' });
      state.authenticated = Boolean(res.authenticated);
      if (res.authenticated) {
        state.username = res.username;
        state.kdfSalt = res.kdfSalt;
        state.kdfIterations = res.kdfIterations || DEFAULT_ITERATIONS;
        state.updatedAt = res.updatedAt || null;
      } else {
        state.unlocked = false;
        state.username = null;
        state.kdfSalt = null;
        state.encKey = null;
      }
      return { ...state, hasVault: Boolean(res.hasVault) };
    } catch {
      return { ...state, offline: true };
    }
  }

  async function register(username, password, initialPayload) {
    const kdfSalt = generateSalt(16);
    const kdfIterations = DEFAULT_ITERATIONS;
    const { authVerifier, encKey } = await deriveKeys(password, kdfSalt, kdfIterations);
    const encryptedVault = initialPayload ? await encryptData(encKey, initialPayload) : null;

    const res = await apiJson('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        username,
        authVerifier,
        kdfSalt,
        kdfIterations,
        encryptedVault
      })
    });

    state.authenticated = true;
    state.unlocked = true;
    state.username = res.username;
    state.kdfSalt = res.kdfSalt;
    state.kdfIterations = res.kdfIterations;
    state.updatedAt = res.updatedAt;
    state.encKey = encKey;
    return res;
  }

  async function login(username, password) {
    const challenge = await apiJson('/api/auth/challenge', {
      method: 'POST',
      body: JSON.stringify({ username })
    });
    const { authVerifier, encKey } = await deriveKeys(
      password,
      challenge.kdfSalt,
      challenge.kdfIterations || DEFAULT_ITERATIONS
    );

    const res = await apiJson('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, authVerifier })
    });

    state.authenticated = true;
    state.unlocked = true;
    state.username = res.username;
    state.kdfSalt = res.kdfSalt;
    state.kdfIterations = res.kdfIterations;
    state.updatedAt = res.updatedAt;
    state.encKey = encKey;
    return res;
  }

  async function unlockCurrentSession(password) {
    if (!state.authenticated || !state.username || !state.kdfSalt) {
      throw new Error('Keine aktive Sitzung zum Entsperren vorhanden.');
    }
    const { encKey } = await deriveKeys(password, state.kdfSalt, state.kdfIterations);
    const vaultRes = await apiJson('/api/vault', { method: 'GET' });
    let data = null;
    if (vaultRes.encryptedVault) {
      // Prüft indirekt, ob das Passwort korrekt ist (AES-GCM Auth-Tag)
      data = await decryptData(encKey, vaultRes.encryptedVault);
    }
    state.encKey = encKey;
    state.unlocked = true;
    state.updatedAt = vaultRes.updatedAt || state.updatedAt;
    return data;
  }

  async function loadVault() {
    if (!state.unlocked || !state.encKey) {
      throw new Error('Der Tresor ist aktuell gesperrt.');
    }
    const res = await apiJson('/api/vault', { method: 'GET' });
    state.updatedAt = res.updatedAt || state.updatedAt;
    if (!res.encryptedVault) return null;
    return decryptData(state.encKey, res.encryptedVault);
  }

  async function saveVault(plainObject) {
    if (!state.unlocked || !state.encKey) {
      throw new Error('Bitte zuerst im Cloud-Tresor anmelden und entsperren.');
    }
    const encryptedVault = await encryptData(state.encKey, plainObject);
    const res = await apiJson('/api/vault', {
      method: 'PUT',
      body: JSON.stringify({ encryptedVault })
    });
    state.updatedAt = res.updatedAt;
    return res;
  }

  async function logout() {
    try {
      await apiJson('/api/auth/logout', { method: 'POST' });
    } catch {
      // Lokalen Schlüssel in jedem Fall verwerfen
    }
    state.authenticated = false;
    state.unlocked = false;
    state.username = null;
    state.kdfSalt = null;
    state.updatedAt = null;
    state.encKey = null;
  }

  async function deleteAccount(password) {
    if (!state.authenticated || !state.kdfSalt) {
      throw new Error('Nicht angemeldet.');
    }
    const { authVerifier } = await deriveKeys(password, state.kdfSalt, state.kdfIterations);
    await apiJson('/api/account', {
      method: 'DELETE',
      body: JSON.stringify({ authVerifier })
    });
    state.authenticated = false;
    state.unlocked = false;
    state.username = null;
    state.kdfSalt = null;
    state.updatedAt = null;
    state.encKey = null;
  }

  global.TaxVaultCrypto = {
    DEFAULT_ITERATIONS,
    generateSalt,
    deriveKeys,
    encryptData,
    decryptData,
    state,
    checkSession,
    register,
    login,
    unlockCurrentSession,
    loadVault,
    saveVault,
    logout,
    deleteAccount
  };
})(typeof window !== 'undefined' ? window : globalThis);
