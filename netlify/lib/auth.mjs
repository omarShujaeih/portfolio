// Sign-in for one owner. The password lives in Netlify as ADMIN_PASSWORD.
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { getStore } from '@netlify/blobs';

const DAYS = 7;
const MIN_LENGTH = 10;
const TRIES = 8;
const LOCK_MINUTES = 15;

export const store = (name) => getStore({ name, consistency: 'strong' });
export const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers },
});

const password = () => process.env.ADMIN_PASSWORD || '';
export const ready = () => password().length >= MIN_LENGTH;
const digest = (v) => createHash('sha256').update(v).digest();

// A random secret kept with the site. Mixing in the password ends every session when it changes.
async function signingKey() {
  const s = store('private');
  let secret = await s.get('session-secret');
  if (!secret) {
    await s.set('session-secret', randomBytes(32).toString('hex'), { onlyIfNew: true });
    secret = await s.get('session-secret');
  }
  return createHmac('sha256', secret).update(password()).digest();
}
const sign = async (text) => createHmac('sha256', await signingKey()).update(text).digest('hex');
const cookie = (value, seconds) => `session=${value}; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=${seconds}`;

export async function signedIn(req) {
  if (!ready()) return false;
  const token = /(?:^|;\s*)session=(\d+)\.([0-9a-f]{64})(?:;|$)/.exec(req.headers.get('cookie') || '');
  if (!token || Number(token[1]) < Date.now()) return false;
  return timingSafeEqual(Buffer.from(token[2], 'hex'), Buffer.from(await sign(token[1]), 'hex'));
}

// Requests that change something must come from this site's own pages.
export function sameSite(req) {
  const origin = req.headers.get('origin');
  try { return new URL(origin).host === new URL(req.url).host; } catch { return false; }
}

export async function login(req, ip) {
  const s = store('private');
  const key = `tries-${digest(ip || 'unknown').toString('hex')}`;
  const past = (await s.get(key, { type: 'json' })) || { n: 0, since: 0 };
  const open = Date.now() - past.since > LOCK_MINUTES * 60000;
  if (!open && past.n >= TRIES) return json({ error: `Too many tries. Wait ${LOCK_MINUTES} minutes, then try again.` }, 429);

  const body = await req.json().catch(() => ({}));
  const given = typeof body.password === 'string' ? body.password.slice(0, 200) : '';
  if (!timingSafeEqual(digest(given), digest(password()))) {
    await s.setJSON(key, { n: open ? 1 : past.n + 1, since: open ? Date.now() : past.since });
    return json({ error: 'The password is not right.' }, 401);
  }
  if (past.n) await s.delete(key);
  const until = String(Date.now() + DAYS * 86400000);
  return json({ ok: true }, 200, { 'set-cookie': cookie(`${until}.${await sign(until)}`, DAYS * 86400) });
}

export const logout = () => json({ ok: true }, 200, { 'set-cookie': cookie('', 0) });
