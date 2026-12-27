import { defineConfig } from 'vite';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { renderPage, mergeContent, esc } from './src/render.js';

const SITE = 'https://omarshujaeih.dev';

// Builds on Netlify start from what was last saved in the dashboard, otherwise from content/content.json.
async function loadContent() {
  const seed = JSON.parse(await readFile(resolve('content/content.json'), 'utf8'));
  if (!process.env.NETLIFY || !process.env.URL) return seed;
  try {
    const r = await fetch(`${process.env.URL}/api/content?edit`, { signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return mergeContent(seed, await r.json());
  } catch (e) {
    console.warn(`No saved content yet (${e.message}). Building with content/content.json.`);
    return seed;
  }
}

function head(c) {
  const p = c.profile;
  const title = `${p.name} | Software developer`;
  const person = {
    '@context': 'https://schema.org', '@type': 'Person', name: p.name, url: `${SITE}/`,
    jobTitle: 'Software developer', email: `mailto:${p.email}`, sameAs: [p.linkedin, p.github].filter(Boolean),
  };
  return `<title>${esc(title)}</title>
<meta name="description" content="${esc(p.intro)}">
<link rel="canonical" href="${SITE}/">
<meta name="google-site-verification" content="m6VZbGWITlTyM9WWdZTX2qw2UqrWT55U2i7QgZbluaU">
<meta name="theme-color" content="#ffffff">
<meta property="og:type" content="website">
<meta property="og:url" content="${SITE}/">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(p.intro)}">
<meta property="og:image" content="${SITE}/img/share.jpg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(person).replace(/</g, '\\u003c')}</script>`;
}

export default defineConfig(() => {
  let content;
  const get = () => (content ??= loadContent());
  return {
    build: {
      target: 'es2022',
      assetsInlineLimit: 0,
      rollupOptions: { input: { main: resolve('index.html'), admin: resolve('admin/index.html') } },
    },
    plugins: [{
      name: 'site-content',
      resolveId: (id) => (id === 'virtual:content' ? '\0content' : null),
      load: async (id) => (id === '\0content' ? `export default ${JSON.stringify(await get())}` : null),
      transformIndexHtml: {
        order: 'pre',
        async handler(html, ctx) {
          if (!html.includes('<!--app-->')) return html;
          const c = await get();
          return html.replace('<!--head-->', () => head(c)).replace('<!--app-->', () => renderPage(c));
        },
      },
    }],
  };
});
