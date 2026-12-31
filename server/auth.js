import crypto from 'node:crypto';
import { db, formatUser } from './db.js';

export const SESSION_COOKIE = 'vmarkettt_session';
export const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days
export const OTP_TTL_MS = 1000 * 60 * 10; // 10 minutes
export const MAX_OTP_ATTEMPTS = 5;

const AVATAR_COLORS = ['#154237', '#7A1E34', '#26594B', '#8E2840', '#1E3A5F', '#7C5318'];

export function pickAvatarColor(email) {
  const hash = crypto.createHash('sha256').update(email).digest();
  return AVATAR_COLORS[hash[0] % AVATAR_COLORS.length];
}

export function hashSecret(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

export function generateOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

export function createSession(userId) {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSecret(rawToken);
  const expiresAt = Date.now() + SESSION_TTL_MS;
  db.prepare('INSERT INTO sessions (user_id, token_hash, expires_at) VALUES (?, ?, ?)').run(
    userId,
    tokenHash,
    expiresAt
  );
  return { rawToken, expiresAt };
}

export function parseCookies(cookieHeader = '') {
  const out = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

export function extractToken(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie || '');
  return cookies[SESSION_COOKIE] || '';
}

export function getUserFromRequest(req) {
  const rawToken = extractToken(req);
  if (!rawToken) return null;
  const tokenHash = hashSecret(rawToken);
  const row = db
    .prepare(
      `SELECT u.*, s.id as session_id, s.expires_at as session_expires
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash);

  if (!row) return null;
  if (row.session_expires < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(row.session_id);
    return null;
  }
  return formatUser(row);
}

export function attachUser(req, _res, next) {
  req.user = getUserFromRequest(req);
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Please sign in with your email and OTP to continue.' });
  }
  next();
}

export function setSessionCookie(res, token, expiresAt) {
  const maxAge = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
  const isProd = process.env.NODE_ENV === 'production' && process.env.HTTPS === 'true';
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${isProd ? '; Secure' : ''}`
  );
}

export function clearSessionCookie(res) {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
  );
}
