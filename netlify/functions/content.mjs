import { purgeCache } from '@netlify/functions';
import { json, sameSite, signedIn, store } from '../lib/auth.mjs';

const KEYS = ['site', 'profile', 'roles', 'startups', 'projects', 'stats', 'journey', 'study', 'moments', 'repos', 'community', 'tools'];
const LIMIT = 300 * 1024;

async function readAll() {
  const s = store('content');
  const rows = await Promise.all(KEYS.map(async (key) => ({ key, data: await s.get(key, { type: 'json' }) })));
  return rows.filter((r) => r.data);
}

// GET: everything saved so far, as [{ key, data }].  PUT: save some sections (owner only).
export default async (req) => {
  if (req.method === 'GET') {
    const fresh = new URL(req.url).searchParams.has('edit');
    // Visitors get a copy from the CDN. Saving clears it, so changes show at once.
    return json(await readAll(), 200, fresh ? {} : {
      'cache-control': 'public, max-age=0, must-revalidate',
      'netlify-cdn-cache-control': 'public, max-age=300, stale-while-revalidate=86400, durable',
      'netlify-cache-tag': 'content',
    });
  }
  if (req.method !== 'PUT') return json({ error: 'Not allowed.' }, 405);
  if (!sameSite(req)) return json({ error: 'Open the dashboard from your own site.' }, 403);
  if (!(await signedIn(req))) return json({ error: 'signed-out' }, 401);

  const text = await req.text();
  if (text.length > LIMIT) return json({ error: 'This is too much text to save at once.' }, 413);
  let rows;
  try { rows = JSON.parse(text); } catch { rows = null; }
  const valid = Array.isArray(rows) && rows.length && rows.every((r) => r && KEYS.includes(r.key) && r.data && typeof r.data === 'object');
  if (!valid) return json({ error: 'The changes could not be read.' }, 400);

  const s = store('content');
  for (const r of rows) await s.setJSON(r.key, r.data);
  await purgeCache({ tags: ['content'] }).catch((e) => console.warn('The CDN copy was not cleared:', e.message));
  return json({ saved: rows.map((r) => r.key) });
};

export const config = { path: '/api/content' };
