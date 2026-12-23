import { store } from '../lib/auth.mjs';

const TYPES = { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', pdf: 'application/pdf' };

// Uploaded pictures and the CV. Names never repeat, so they can be cached for good.
export default async (req) => {
  const name = new URL(req.url).pathname.slice('/media/'.length);
  const ok = /^[0-9a-f-]{36}\.(webp|jpg|png|pdf)$/.exec(name);
  const file = ok && await store('media').get(name, { type: 'arrayBuffer' });
  if (!file) return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain' } });
  return new Response(file, {
    headers: {
      'content-type': TYPES[ok[1]],
      'cache-control': 'public, max-age=31536000, immutable',
      'netlify-cdn-cache-control': 'public, max-age=31536000, durable, immutable',
      'x-content-type-options': 'nosniff',
    },
  });
};

export const config = { path: '/media/*' };
