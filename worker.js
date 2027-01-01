/**
 * Steuertrainer – Cloudflare Worker Backend
 * Zero-Knowledge E2E-verschlüsselter Steuer-Tresor über Cloudflare KV (TAX_VAULT).
 * Der Server sieht und speichert ausschließlich Ciphertext, IV und doppelt gehashte Verifier.
 */

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, no-cache, must-revalidate',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin'
};

const SESSION_COOKIE_NAME = 'st_session';
const SESSION_TTL_SECONDS = 86400; // 24 Stunden
const MAX_VAULT_BYTES = 512 * 1024; // 512 KB
const DEFAULT_KDF_ITERATIONS = 310000;

function jsonResponse(payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...JSON_HEADERS, ...extraHeaders }
  });
}

function bytesToBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function sha256Bytes(input) {
  const data = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  const digest = await crypto.subtle.digest('SHA-256', data);
  return new Uint8Array(digest);
}

async function sha256Hex(input) {
  return bytesToHex(await sha256Bytes(input));
}

function timingSafeEqualBytes(a, b) {
  if (!(a instanceof Uint8Array) || !(b instanceof Uint8Array) || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

function randomBase64(length = 32) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return bytesToBase64(bytes);
}

function randomTokenHex(length = 32) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

function normalizeUsername(raw) {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase();
  if (cleaned.length < 3 || cleaned.length > 64) return null;
  if (!/^[a-z0-9._@+-]+$/.test(cleaned)) return null;
  return cleaned;
}

function parseCookies(request) {
  const header = request.headers.get('Cookie') || '';
  const cookies = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    cookies[key] = decodeURIComponent(val);
  }
  return cookies;
}

function buildSessionCookie(token, maxAge = SESSION_TTL_SECONDS) {
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
}

function isValidEncryptedVault(obj) {
  if (!obj || typeof obj !== 'object') return false;
  if (obj.v !== 1 || obj.alg !== 'AES-256-GCM') return false;
  if (typeof obj.iv !== 'string' || obj.iv.length < 8 || obj.iv.length > 64) return false;
  if (typeof obj.ciphertext !== 'string' || obj.ciphertext.length < 16) return false;
  return true;
}

async function readJsonBody(request, maxBytes = MAX_VAULT_BYTES + 8192) {
  const contentLength = Number(request.headers.get('Content-Length') || '0');
  if (contentLength > maxBytes) {
    return { error: 'Anfrage ist zu groß.', status: 413 };
  }
  const text = await request.text();
  if (text.length > maxBytes) {
    return { error: 'Anfrage ist zu groß.', status: 413 };
  }
  try {
    return { data: JSON.parse(text) };
  } catch {
    return { error: 'Ungültige JSON-Anfrage.', status: 400 };
  }
}

async function getAuthenticatedSession(request, env) {
  const cookies = parseCookies(request);
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token || token.length < 32) return null;
  const tokenHash = await sha256Hex(token);
  const sessionKey = `session:${tokenHash}`;
  const raw = await env.TAX_VAULT.get(sessionKey);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return { ...parsed, sessionKey };
  } catch {
    return null;
  }
}

async function hashServerVerifier(serverSalt, authVerifier) {
  return sha256Hex(`${serverSalt}:${authVerifier}`);
}

async function fakeSaltForUsername(username) {
  const digest = await sha256Bytes(`steuertrainer-fake-salt-v1:${username}`);
  return bytesToBase64(digest.slice(0, 16));
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;

    if (pathname === '/api/health' && request.method === 'GET') {
      return jsonResponse({
        ok: true,
        service: 'steuertrainer',
        version: '1.0.0',
        vaultConfigured: Boolean(env.TAX_VAULT)
      });
    }

    if (pathname.startsWith('/api/')) {
      if (!env.TAX_VAULT) {
        return jsonResponse(
          { ok: false, error: 'Der verschlüsselte Cloud-Tresor ist serverseitig nicht konfiguriert.' },
          503
        );
      }

      // 1. Register
      if (pathname === '/api/auth/register') {
        if (request.method !== 'POST') {
          return jsonResponse({ ok: false, error: 'Methode nicht erlaubt.' }, 405);
        }
        const parsed = await readJsonBody(request);
        if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);

        const { username: rawUsername, authVerifier, kdfSalt, kdfIterations, encryptedVault } = parsed.data || {};
        const username = normalizeUsername(rawUsername);
        if (!username) {
          return jsonResponse(
            { ok: false, error: 'Benutzername/E-Mail muss 3–64 Zeichen lang sein (a–z, 0–9, . _ @ + -).' },
            400
          );
        }
        if (typeof authVerifier !== 'string' || authVerifier.length < 32 || authVerifier.length > 128) {
          return jsonResponse({ ok: false, error: 'Ungültiger Authentifizierungs-Verifier.' }, 400);
        }
        if (typeof kdfSalt !== 'string' || kdfSalt.length < 16 || kdfSalt.length > 64) {
          return jsonResponse({ ok: false, error: 'Ungültiges KDF-Salt.' }, 400);
        }
        const iterations = Number(kdfIterations);
        if (!Number.isInteger(iterations) || iterations < 100000 || iterations > 1000000) {
          return jsonResponse({ ok: false, error: 'Ungültige KDF-Iterationsanzahl.' }, 400);
        }
        if (encryptedVault !== undefined && encryptedVault !== null && !isValidEncryptedVault(encryptedVault)) {
          return jsonResponse({ ok: false, error: 'Ungültiges Tresor-Format.' }, 400);
        }

        const userKey = await sha256Hex(username);
        const existing = await env.TAX_VAULT.get(`user:${userKey}`);
        if (existing) {
          return jsonResponse({ ok: false, error: 'Ein Konto mit diesem Benutzernamen existiert bereits.' }, 409);
        }

        const now = new Date().toISOString();
        const serverSalt = randomBase64(16);
        const storedVerifier = await hashServerVerifier(serverSalt, authVerifier);

        const userRecord = {
          username,
          kdfSalt,
          kdfIterations: iterations,
          serverSalt,
          storedVerifier,
          encryptedVault: encryptedVault || null,
          createdAt: now,
          updatedAt: now
        };

        await env.TAX_VAULT.put(`user:${userKey}`, JSON.stringify(userRecord));

        const sessionToken = randomTokenHex(32);
        const tokenHash = await sha256Hex(sessionToken);
        await env.TAX_VAULT.put(
          `session:${tokenHash}`,
          JSON.stringify({ userKey, username, createdAt: now }),
          { expirationTtl: SESSION_TTL_SECONDS }
        );

        return jsonResponse(
          {
            ok: true,
            username,
            kdfSalt,
            kdfIterations: iterations,
            updatedAt: now
          },
          201,
          { 'Set-Cookie': buildSessionCookie(sessionToken) }
        );
      }

      // 2. Challenge (Liefert KDF-Parameter; schützt vor einfacher User-Enumeration)
      if (pathname === '/api/auth/challenge') {
        if (request.method !== 'POST') {
          return jsonResponse({ ok: false, error: 'Methode nicht erlaubt.' }, 405);
        }
        const parsed = await readJsonBody(request, 2048);
        if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);

        const username = normalizeUsername(parsed.data?.username);
        if (!username) {
          return jsonResponse({ ok: false, error: 'Bitte gültigen Benutzernamen oder E-Mail eingeben.' }, 400);
        }

        const userKey = await sha256Hex(username);
        const raw = await env.TAX_VAULT.get(`user:${userKey}`);
        if (!raw) {
          const fakeSalt = await fakeSaltForUsername(username);
          return jsonResponse({
            ok: true,
            kdfSalt: fakeSalt,
            kdfIterations: DEFAULT_KDF_ITERATIONS
          });
        }

        const user = JSON.parse(raw);
        return jsonResponse({
          ok: true,
          kdfSalt: user.kdfSalt,
          kdfIterations: user.kdfIterations
        });
      }

      // 3. Login
      if (pathname === '/api/auth/login') {
        if (request.method !== 'POST') {
          return jsonResponse({ ok: false, error: 'Methode nicht erlaubt.' }, 405);
        }
        const parsed = await readJsonBody(request, 4096);
        if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);

        const username = normalizeUsername(parsed.data?.username);
        const authVerifier = parsed.data?.authVerifier;
        if (!username || typeof authVerifier !== 'string' || authVerifier.length < 32) {
          return jsonResponse({ ok: false, error: 'Anmeldedaten sind unvollständig.' }, 400);
        }

        const userKey = await sha256Hex(username);
        const raw = await env.TAX_VAULT.get(`user:${userKey}`);
        if (!raw) {
          // Vergleich ausführen, um Timing-Unterschied zu minimieren
          await hashServerVerifier('dummy-salt', authVerifier);
          return jsonResponse({ ok: false, error: 'Benutzername oder Passwort ist nicht korrekt.' }, 401);
        }

        const user = JSON.parse(raw);
        const candidateHash = await hashServerVerifier(user.serverSalt, authVerifier);
        const encoder = new TextEncoder();
        const match = timingSafeEqualBytes(
          encoder.encode(candidateHash),
          encoder.encode(user.storedVerifier)
        );
        if (!match) {
          return jsonResponse({ ok: false, error: 'Benutzername oder Passwort ist nicht korrekt.' }, 401);
        }

        const sessionToken = randomTokenHex(32);
        const tokenHash = await sha256Hex(sessionToken);
        await env.TAX_VAULT.put(
          `session:${tokenHash}`,
          JSON.stringify({ userKey, username, createdAt: new Date().toISOString() }),
          { expirationTtl: SESSION_TTL_SECONDS }
        );

        return jsonResponse(
          {
            ok: true,
            username: user.username,
            kdfSalt: user.kdfSalt,
            kdfIterations: user.kdfIterations,
            updatedAt: user.updatedAt
          },
          200,
          { 'Set-Cookie': buildSessionCookie(sessionToken) }
        );
      }

      // 4. Logout
      if (pathname === '/api/auth/logout') {
        if (request.method !== 'POST') {
          return jsonResponse({ ok: false, error: 'Methode nicht erlaubt.' }, 405);
        }
        const session = await getAuthenticatedSession(request, env);
        if (session) {
          await env.TAX_VAULT.delete(session.sessionKey);
        }
        return jsonResponse({ ok: true }, 200, { 'Set-Cookie': buildSessionCookie('', 0) });
      }

      // 5. Session Info
      if (pathname === '/api/auth/me') {
        if (request.method !== 'GET') {
          return jsonResponse({ ok: false, error: 'Methode nicht erlaubt.' }, 405);
        }
        const session = await getAuthenticatedSession(request, env);
        if (!session) {
          return jsonResponse({ authenticated: false });
        }
        const raw = await env.TAX_VAULT.get(`user:${session.userKey}`);
        if (!raw) {
          await env.TAX_VAULT.delete(session.sessionKey);
          return jsonResponse({ authenticated: false }, 200, { 'Set-Cookie': buildSessionCookie('', 0) });
        }
        const user = JSON.parse(raw);
        return jsonResponse({
          authenticated: true,
          username: user.username,
          kdfSalt: user.kdfSalt,
          kdfIterations: user.kdfIterations,
          updatedAt: user.updatedAt,
          hasVault: Boolean(user.encryptedVault)
        });
      }

      // 6. Vault Read/Write (Zero-Knowledge)
      if (pathname === '/api/vault') {
        const session = await getAuthenticatedSession(request, env);
        if (!session) {
          return jsonResponse({ ok: false, error: 'Nicht angemeldet.' }, 401);
        }
        const userRaw = await env.TAX_VAULT.get(`user:${session.userKey}`);
        if (!userRaw) {
          return jsonResponse({ ok: false, error: 'Konto nicht gefunden.' }, 404);
        }
        const user = JSON.parse(userRaw);

        if (request.method === 'GET') {
          return jsonResponse({
            ok: true,
            encryptedVault: user.encryptedVault || null,
            updatedAt: user.updatedAt
          });
        }

        if (request.method === 'PUT') {
          const parsed = await readJsonBody(request, MAX_VAULT_BYTES);
          if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);
          const encryptedVault = parsed.data?.encryptedVault;
          if (!isValidEncryptedVault(encryptedVault)) {
            return jsonResponse({ ok: false, error: 'Ungültiges verschlüsseltes Tresor-Format.' }, 400);
          }

          const now = new Date().toISOString();
          user.encryptedVault = {
            v: 1,
            alg: 'AES-256-GCM',
            iv: encryptedVault.iv,
            ciphertext: encryptedVault.ciphertext
          };
          user.updatedAt = now;

          await env.TAX_VAULT.put(`user:${session.userKey}`, JSON.stringify(user));
          return jsonResponse({ ok: true, updatedAt: now });
        }

        return jsonResponse({ ok: false, error: 'Methode nicht erlaubt.' }, 405);
      }

      // 7. Konto löschen (DSGVO Art. 17)
      if (pathname === '/api/account') {
        if (request.method !== 'DELETE') {
          return jsonResponse({ ok: false, error: 'Methode nicht erlaubt.' }, 405);
        }
        const session = await getAuthenticatedSession(request, env);
        if (!session) {
          return jsonResponse({ ok: false, error: 'Nicht angemeldet.' }, 401);
        }
        const parsed = await readJsonBody(request, 4096);
        if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);

        const authVerifier = parsed.data?.authVerifier;
        if (typeof authVerifier !== 'string' || authVerifier.length < 32) {
          return jsonResponse({ ok: false, error: 'Passwort-Bestätigung erforderlich.' }, 400);
        }

        const userRaw = await env.TAX_VAULT.get(`user:${session.userKey}`);
        if (!userRaw) {
          return jsonResponse({ ok: false, error: 'Konto nicht gefunden.' }, 404);
        }
        const user = JSON.parse(userRaw);
        const candidateHash = await hashServerVerifier(user.serverSalt, authVerifier);
        const encoder = new TextEncoder();
        const match = timingSafeEqualBytes(
          encoder.encode(candidateHash),
          encoder.encode(user.storedVerifier)
        );
        if (!match) {
          return jsonResponse({ ok: false, error: 'Passwort ist nicht korrekt.' }, 401);
        }

        await env.TAX_VAULT.delete(`user:${session.userKey}`);
        await env.TAX_VAULT.delete(session.sessionKey);
        return jsonResponse({ ok: true }, 200, { 'Set-Cookie': buildSessionCookie('', 0) });
      }

      return jsonResponse({ ok: false, error: 'API-Endpunkt nicht gefunden.' }, 404);
    }

    if (env.ASSETS && typeof env.ASSETS.fetch === 'function') {
      return env.ASSETS.fetch(request);
    }

    return new Response('Not Found', { status: 404 });
  }
};
