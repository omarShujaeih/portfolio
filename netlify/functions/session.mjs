import { json, login, logout, ready, sameSite, signedIn } from '../lib/auth.mjs';

// GET: is the dashboard ready, and am I signed in?  POST: sign in.  DELETE: sign out.
export default async (req, context) => {
  if (req.method === 'GET') return json({ ready: ready(), signedIn: await signedIn(req) });
  if (!sameSite(req)) return json({ error: 'Open the dashboard from your own site.' }, 403);
  if (req.method === 'DELETE') return logout();
  if (req.method !== 'POST') return json({ error: 'Not allowed.' }, 405);
  if (!ready()) return json({ error: 'No password is set in Netlify yet.' }, 503);
  return login(req, context.ip);
};

export const config = {
  path: '/api/session',
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
