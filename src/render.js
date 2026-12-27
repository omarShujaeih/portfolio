// Turns the content object into the page's HTML.
// Runs twice: at build time (so the page is complete without JavaScript)
// and in the browser when the dashboard has newer content.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

// Only links and images that are safe to open. Anything else becomes empty.
export const safeUrl = (v) => {
  const s = String(v ?? '').trim();
  return /^(https?:\/\/|mailto:|tel:|blob:|\/(?!\/)|#)/i.test(s) ? esc(s) : '';
};
const word = (v, fallback) => (/^[a-z]+$/.test(v || '') ? v : fallback);
const list = (v) => (Array.isArray(v) ? v.filter(Boolean) : []);
const each = (items, fn) => list(items).map(fn).join('');
const slug = (v, i) => String(v || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `item-${i}`;

// A project that links to its repository gets a button that says so.
const code = (url) => /^https:\/\/github\.com\//.test(url);
const ARROW = '<svg class="arrow" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 9l6-6M4 3h5v5"/></svg>';
const ext = 'target="_blank" rel="noopener"';

const link = (l, cls) => {
  const url = safeUrl(l.url);
  return url && l.label ? `<a class="${cls}" href="${url}" ${ext}>${esc(l.label)} ${ARROW}</a>` : '';
};
const chips = (tags) => (list(tags).length ? `<ul class="chips">${each(tags, (t) => `<li>${esc(t)}</li>`)}</ul>` : '');

function devices(name, desktop, phone) {
  const d = safeUrl(desktop);
  const p = safeUrl(phone);
  if (!d && !p) return '';
  if (!d) return `<div class="devices solo"><div class="handset"><img src="${p}" alt="${esc(name)} on a phone" width="485" height="992" loading="lazy" decoding="async"></div></div>`;
  return `<div class="devices">
<div class="screen"><img src="${d}" alt="${esc(name)} on a computer" width="1280" height="800" loading="lazy" decoding="async"></div>
<div class="base" aria-hidden="true"></div>
${p ? `<div class="handset"><img src="${p}" alt="${esc(name)} on a phone" width="485" height="992" loading="lazy" decoding="async"></div>` : ''}
</div>`;
}

// The headline, a real site and the portrait, drawn twice: in pencil and finished.
// The visitor slides a line across to turn one into the other.
function scene(p, pencil) {
  const screen = safeUrl(p.screen);
  const person = safeUrl(p.cutout);
  const words = [p.headline1, p.headline2, p.headlineAccent].map((w) => String(w ?? '').trim());
  const drawn = (src, cls) => `<div class="${cls} pencil" style="-webkit-mask-image:url('${src}');mask-image:url('${src}')"><div><img src="${src}" alt=""><img src="${src}" alt=""></div></div>`;
  const real = (src, cls, alt, size) => `<div class="${cls}"><img src="${src}" alt="${esc(alt)}" ${size} fetchpriority="high"></div>`;
  const line = `<span>${esc(words[0])}</span> <span>${esc(words[1])} ${esc(words[2])}</span>`;
  return `<div class="layer ${pencil ? 'sketch' : 'done'}"${pencil ? ' aria-hidden="true"' : ''}>
${pencil ? `<p class="headline">${line}</p>` : `<h1 class="headline">${line}</h1>`}
${screen ? (pencil ? drawn(screen, 'shot') : real(screen, 'shot', 'A website and a phone app', 'width="1280" height="800"')) : ''}
${person ? (pencil ? drawn(person, 'me') : real(person, 'me', p.name, 'width="650" height="1040"')) : ''}
</div>`;
}

function hero(p) {
  const cv = safeUrl(p.cv);
  const letters = `${p.headline1} ${p.headline2} ${p.headlineAccent}`.length;
  return `<header class="top"><div class="wrap">
<nav class="nav" aria-label="Main">
<a class="brand" href="#top">${esc(p.name)}</a>
<div class="nav-links"><a href="#work">Work</a><a href="#startups">Startups</a><a href="#journey">Journey</a><a href="#contact">Contact</a></div>
</nav>
<div class="lab" style="--n:${letters}">
${scene(p, true)}${scene(p, false)}
<div class="lab-text">
<p>${esc(p.intro)}</p>
<div class="row"><a class="btn solid" href="#work">See the work</a>${cv ? `<a class="btn line" href="${cv}" ${ext}>Download CV</a>` : ''}</div>
</div>
<div class="cut" aria-hidden="true"><i></i></div>
<input class="slide" type="range" min="0" max="100" step="0.5" value="44" aria-label="Slide between the sketch and the finished product">
</div></div>
</header>
<div class="wrap"><svg class="stitches" aria-hidden="true" width="100%" height="18"><defs><pattern id="stitch" width="24" height="18" patternUnits="userSpaceOnUse"><path d="M9 3l6 6M15 3L9 9M3 6l6 6M9 6L3 12M15 6l6 6M21 6l-6 6M9 9l6 6M15 9l-6 6"/></pattern></defs><rect width="100%" height="18" fill="url(#stitch)"/></svg>
</div>`;
}

const roles = (items) => (list(items).length ? `<div class="wrap grid roles">${each(items, (r) => `<div class="card lift" data-anim="flip"><span class="tag">${esc(r.when)}</span><h2 class="h-role">${esc(r.role)}</h2><p>${esc(r.org)}</p></div>`)}</div>` : '');

function startups(items) {
  const all = list(items);
  if (!all.length) return '';
  const cards = all.map((s, i) => {
    const id = slug(s.name, i);
    const logo = safeUrl(s.logo);
    return `<article class="startup t-${word(s.theme, 'night')}" data-anim="${i % 2 ? 'right' : 'left'}">
${logo ? `<img class="${s.logoIsName ? 'wordmark' : 'logo'}" src="${logo}" alt="${s.logoIsName ? esc(s.name) : ''}" ${s.logoIsName ? 'width="240" height="80"' : 'width="88" height="88"'} loading="lazy">` : ''}
<h3 class="${s.logoIsName && logo ? 'sr' : 'h-startup'}">${esc(s.name)}</h3>
<p>${esc(s.summary)}</p>
<button class="btn" type="button" data-open="${id}" data-name="${esc(s.name)}" aria-expanded="false" aria-controls="panel-${id}">Discover ${esc(s.name)}</button>
</article>`;
  }).join('');

  const panels = all.map((s, i) => {
    const id = slug(s.name, i);
    const logo = safeUrl(s.logoLight || s.logo);
    const screens = list(s.screens).map(safeUrl).filter(Boolean);
    const visual = screens.length
      ? `<div class="phones n${Math.min(screens.length, 3)}">${screens.map((u, n) => `<div class="phone"><img src="${u}" alt="${esc(s.name)} app screen ${n + 1}" width="500" height="860" loading="lazy" decoding="async"></div>`).join('')}</div>`
      : devices(s.name, s.desktop, s.phone);
    return `<section class="panel t-${word(s.theme, 'night')} ${screens.length ? 'wide' : 'split'}" id="panel-${id}" aria-label="${esc(s.name)}" hidden>
<div class="wrap"><div class="panel-in">
<div class="panel-text">
${s.logoIsName && logo ? `<img class="wordmark big" src="${logo}" alt="${esc(s.name)}" width="280" height="94">` : ''}
${s.kicker ? `<p class="kind">${esc(s.kicker)}</p>` : ''}
<h3 class="h-panel">${esc(s.heading)}</h3>
<p>${esc(s.text)}</p>
${chips(s.tags)}
${screens.length ? '' : `<div class="row">${each(s.links, (l, n) => link(l, n ? 'btn line' : 'btn white'))}</div>`}
</div>
${visual}
${list(s.facts).length ? `<dl class="grid facts">${each(s.facts, (f) => `<div><dt>${esc(f.value)}</dt><dd>${esc(f.text)}</dd></div>`)}</dl>` : ''}
${screens.length ? `<div class="row">${each(s.links, (l, n) => link(l, n ? 'btn line' : 'btn white'))}</div>` : ''}
<button class="close" type="button" data-close="${id}">Close ${esc(s.name)}</button>
</div></div></section>`;
  }).join('');

  return `<section id="startups"><div class="wrap">
<h2 data-anim="rise">Startups I co-founded</h2>
<p class="sub">Open one to see the story.</p>
<div class="grid startups">${cards}</div>
</div>${panels}</section>`;
}

function work(items) {
  const featured = list(items).filter((p) => p.featured);
  const more = list(items).filter((p) => !p.featured);
  const stages = featured.map((p, i) => {
    const url = safeUrl(p.url);
    const visual = devices(p.name, p.desktop, p.phone);
    return `<article class="stage c-${word(p.color, 'night')}${visual ? '' : ' plain'}">
<div class="stage-text">
<span class="num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
${p.kind ? `<p class="kind">${esc(p.kind)}</p>` : ''}
<h3>${esc(p.name)}</h3>
<p>${esc(p.text)}</p>
${chips(p.tags)}
${url ? `<a class="btn white" href="${url}" ${ext} aria-label="${code(url) ? `See the ${esc(p.name)} code` : `Visit the ${esc(p.name)} site`}">${code(url) ? 'See the code' : 'Visit the site'} ${ARROW}</a>` : ''}
</div>
${visual}
</article>`;
  }).join('');
  const tiles = more.map((p) => {
    const url = safeUrl(p.url);
    const inner = `${p.big ? `<b class="big">${esc(p.big)}</b>` : ''}<h4>${esc(p.name)}</h4><p>${esc(p.text)}</p>`;
    const cls = `tile lift c-${word(p.color, 'blue')}`;
    return url ? `<a class="${cls}" href="${url}" ${ext} data-anim="flip">${inner}</a>` : `<div class="${cls}" data-anim="flip">${inner}</div>`;
  }).join('');
  return {
    top: stages ? `<section class="work" id="work"><div class="wrap">
<h2 data-anim="rise">Selected work</h2>
<p class="sub">Real sites and products, on desktop and phone.</p>
<div class="stages">${stages}</div>
</div></section>` : '',
    more: tiles ? `<section class="wrap also"><h3 class="h-also" data-anim="rise">Also built</h3><div class="grid tiles">${tiles}</div></section>` : '',
  };
}

const stats = (items) => (list(items).length ? `<section class="wrap" aria-label="In numbers"><dl class="stats">${each(items, (n) => `<div data-anim="rise"><dt>${esc(n.value)}</dt><dd>${esc(n.text)}</dd></div>`)}</dl></section>` : '');

const journey = (items) => (list(items).length ? `<section class="wrap journey" id="journey">
<h2 data-anim="rise">The thread so far</h2>
<div class="thread" data-anim="draw" aria-hidden="true"></div>
<ol class="grid">${each(items, (y) => `<li data-anim="rise"><b>${esc(y.year)}</b>${esc(y.text)}</li>`)}</ol>
</section>` : '');

const study = (s) => (s && s.name ? `<section class="wrap"><div class="study" data-anim="blur">
<div class="study-text"><h2>${esc(s.name)}</h2><p>${esc(s.text)}</p>${chips(s.tags)}<p class="note">${esc(s.note)}</p></div>
${list(s.steps).length ? `<ol>${each(s.steps, (f) => `<li data-anim="right"><b>${esc(f.title)}</b>${esc(f.text)}</li>`)}</ol>` : ''}
</div></section>` : '');

const moments = (items) => (list(items).length ? `<section class="wrap"><h2 data-anim="rise">Moments</h2><div class="grid moments">${each(items, (m) => {
  const url = safeUrl(m.url);
  const inner = `<span class="tag">${esc(m.tag)}</span><h3>${esc(m.title)}</h3><p>${esc(m.text)}</p>`;
  return url ? `<a class="card lift" data-anim="tilt" href="${url}" ${ext}>${inner}<span class="more">${/linkedin\.com/i.test(url) ? 'Read on LinkedIn' : 'Read more'} ${ARROW}</span></a>` : `<div class="card" data-anim="tilt">${inner}</div>`;
})}</div></section>` : '');

const repos = (items) => (list(items).length ? `<section class="wrap"><h2 data-anim="rise">On GitHub</h2><div class="grid repos">${each(items, (g) => `<a class="card lift" data-anim="left" href="${safeUrl(g.url) || '#'}" ${ext}><h3 class="mono">${esc(g.name)}</h3><p>${esc(g.text)}</p></a>`)}</div></section>` : '');

const community = (items) => (list(items).length ? `<section class="wrap"><h2 data-anim="blur">Leadership and community</h2><dl class="lines">${each(items, (c) => `<div data-anim="blur"><dt>${esc(c.role)}</dt><dd>${esc(c.text)}</dd></div>`)}</dl></section>` : '');

const tools = (items) => (list(items).length ? `<section class="wrap"><h2 data-anim="rise">Toolbox and training</h2><div class="grid tools">${each(items, (t) => `<div class="card lift" data-anim="tilt"><h3>${esc(t.name)}</h3><p>${esc(t.text)}</p></div>`)}</div></section>` : '');

const marquee = (items) => {
  const run = list(items).map((t) => `<span>${esc(t)}</span><i>✕</i>`).join('');
  return run ? `<div class="marquee" aria-hidden="true"><div>${run}</div><div>${run}</div></div>` : '';
};

const contact = (p, s) => `<footer class="wrap contact" id="contact"><div class="contact-card">
<h2 data-anim="zoom">${esc(s.contactLine1)}<br>${esc(s.contactLine2)}</h2>
<p>${esc(p.location)}</p>
<div class="row">
${p.email ? `<a class="pill red" href="mailto:${esc(p.email)}">${esc(p.email)}</a>` : ''}
${p.phone ? `<a class="pill" href="tel:${esc(String(p.phone).replace(/[^+\d]/g, ''))}">${esc(p.phone)}</a>` : ''}
${[['WhatsApp', p.whatsapp], ['LinkedIn', p.linkedin], ['GitHub', p.github]].map(([n, u]) => (safeUrl(u) ? `<a class="pill" href="${safeUrl(u)}" ${ext}>${n}</a>` : '')).join('')}
</div></div></footer>`;

export function renderPage(c) {
  const site = c.site || {};
  const profile = c.profile || {};
  const w = work(c.projects);
  return `<div class="page g-${word(site.ground, 'ink')}" id="top">
<div class="light">${hero(profile)}</div>
<main>
<div class="light">${roles(c.roles)}${startups(c.startups)}</div>
${w.top}
<div class="dark">${w.more}${stats(c.stats)}${journey(c.journey)}${study(c.study)}${moments(c.moments)}${repos(c.repos)}${community(c.community)}${tools(c.tools)}${marquee(site.marquee)}</div>
</main>
<div class="dark">${contact(profile, site)}</div>
</div>`;
}

// Newer rows replace the built-in section of the same name; missing rows fall back to it.
export function mergeContent(seed, rows) {
  const out = structuredClone(seed);
  for (const r of rows || []) if (r && r.key in out && r.data && typeof r.data === 'object') out[r.key] = r.data;
  return out;
}

// Postgres reorders object keys, so compare with sorted keys.
export const fingerprint = (v) => JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
