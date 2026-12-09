'use strict';

const crypto = require('crypto');

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const USERNAME_RE = /^[a-zA-Z0-9 _.-]{2,16}$/;

const usedSessions = new Map(); // sessionId -> expiresAtMs
const rateBuckets = new Map();  // key -> { count, resetAt }

function getSigningSecret() {
  if (process.env.GAME_SESSION_SECRET) return process.env.GAME_SESSION_SECRET;
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return crypto.createHash('sha256').update(process.env.SUPABASE_SERVICE_ROLE_KEY).digest('hex');
  }
  return 'dev-only-local-secret-change-me';
}

function isValidUuidV4(val) {
  return typeof val === 'string' && UUID_RE.test(val);
}

function sanitizeUsername(raw) {
  const clean = String(raw || '').trim().replace(/\s+/g, ' ');
  if (!USERNAME_RE.test(clean)) return null;
  return clean;
}

function getJakartaDateString(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(date);
}

function signSessionToken(payload) {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(body)
    .digest('base64url');
  return `${body}.${sig}`;
}

function verifySessionToken(token) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = crypto
    .createHmac('sha256', getSigningSecret())
    .update(body)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!data || !data.sid || !data.guestId || !data.iat) return null;
    if (Date.now() - data.iat > 4 * 3600 * 1000) return null; // 4h max session
    return data;
  } catch (_) {
    return null;
  }
}

function markSessionUsed(sid) {
  const now = Date.now();
  for (const [k, exp] of usedSessions.entries()) {
    if (exp < now) usedSessions.delete(k);
  }
  if (usedSessions.has(sid)) return false;
  usedSessions.set(sid, now + 4 * 3600 * 1000);
  return true;
}

function checkRateLimit(key, limit = 20, windowMs = 60000) {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || entry.resetAt < now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= limit) return false;
  entry.count++;
  return true;
}

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

module.exports = {
  isValidUuidV4,
  sanitizeUsername,
  getJakartaDateString,
  signSessionToken,
  verifySessionToken,
  markSessionUsed,
  checkRateLimit,
  getClientIp
};
