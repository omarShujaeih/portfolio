import { randomUUID } from 'node:crypto';
import { json, sameSite, signedIn, store } from '../lib/auth.mjs';

const LIMIT = 4 * 1024 * 1024;
const text = (b, from, to) => String.fromCharCode(...b.slice(from, to));
// Decide the type from the file itself, not from its name.
const kind = (b) => {
  if (text(b, 0, 4) === 'RIFF' && text(b, 8, 12) === 'WEBP') return 'webp';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b[0] === 0x89 && text(b, 1, 4) === 'PNG') return 'png';
  if (text(b, 0, 5) === '%PDF-') return 'pdf';
  return null;
};

// POST a picture or PDF (owner only). Answers with its address on the site.
export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'Not allowed.' }, 405);
  if (!sameSite(req)) return json({ error: 'Open the dashboard from your own site.' }, 403);
  if (!(await signedIn(req))) return json({ error: 'signed-out' }, 401);
  const data = await req.arrayBuffer();
  if (data.byteLength > LIMIT) return json({ error: 'This file is larger than 4 MB. Choose a smaller one.' }, 413);
  const ending = kind(new Uint8Array(data));
  if (!ending) return json({ error: 'This type of file is not supported.' }, 415);
  const name = `${randomUUID()}.${ending}`;
  await store('media').set(name, data);
  return json({ url: `/media/${name}` }, 201);
};

export const config = { path: '/api/upload' };
