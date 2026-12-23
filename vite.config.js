import { defineConfig, loadEnv } from 'vite';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { renderPage, mergeContent, esc } from './src/render.js';

const SITE = 'https://omarshujaeih.netlify.app';

// The newest saved content if the database answers, otherwise content/content.json.
async function loadContent(env) {
  const seed = JSON.parse(await readFile(resolve('content/content.json'), 'utf8'));
  const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key } = env;
  if (!url || !key) return seed;
  try {
    const r = await fetch(`${url}/rest/v1/site_content?select=key,data`, { headers: { apikey: key }, signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return mergeContent(seed, await r.json());
  } catch (e) {
    console.warn(`Could not read Supabase (${e.message}). Building with content/content.json.`);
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

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  let content;
  const get = () => (content ??= loadContent(env));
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
