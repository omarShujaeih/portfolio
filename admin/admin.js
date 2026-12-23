import './admin.css';
import seed from '../content/content.json';
import { createClient } from '@supabase/supabase-js';
import { mergeContent, fingerprint } from '../src/render.js';
import { SECTIONS } from './schema.js';

const URL_ = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const db = URL_ && KEY ? createClient(URL_, KEY) : null;
const root = document.getElementById('root');

let content = structuredClone(seed);
let saved = {};
let current = 'projects';
let openItem = null;
let demo = false;
let busy = false;
let ids = 0;

/* ---------- small helpers ---------- */
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k in el && k !== 'list') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null && x !== false));
  return el;
}
const icon = (d) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 20 20'); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', d); s.append(p);
  return s;
};
const UP = 'M5 12l5-5 5 5', DOWN = 'M5 8l5 5 5-5', BIN = 'M4 6h12M8 6V4h4v2M6 6l1 10h6l1-10';
const STAR = 'M10 3l2.2 4.6 5 .7-3.6 3.5.9 5L10 14.4l-4.5 2.4.9-5-3.6-3.5 5-.7z';

const isDirty = (key) => fingerprint(content[key]) !== saved[key];
const dirtyKeys = () => SECTIONS.map((s) => s.key).filter(isDirty);
const markSaved = (keys) => keys.forEach((k) => { saved[k] = fingerprint(content[k]); });

let toastTimer;
function toast(text, action) {
  document.querySelector('.toast')?.remove();
  clearTimeout(toastTimer);
  const el = h('div', { class: 'toast', role: 'status' }, text, action && h('button', { type: 'button', onclick: () => { el.remove(); action.run(); } }, action.label));
  document.body.append(el);
  toastTimer = setTimeout(() => el.remove(), action ? 9000 : 4500);
}

const fixUrl = (v) => {
  const s = v.trim();
  return s && !/^(https?:|mailto:|tel:|\/|#)/i.test(s) && /^[\w-]+(\.[\w-]+)+/.test(s) ? `https://${s}` : s;
};

/* ---------- uploads ---------- */
async function shrink(file, width) {
  let bitmap;
  try { bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch {
    throw new Error('This picture could not be read. Save it as JPG or PNG and try again.');
  }
  const scale = Math.min(1, width / bitmap.width);
  const canvas = h('canvas', { width: Math.round(bitmap.width * scale), height: Math.round(bitmap.height * scale) });
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const make = (type, q) => new Promise((ok) => canvas.toBlob(ok, type, q));
  let blob = await make('image/webp', 0.86);
  // Safari can't write WebP and hands back a PNG. Keep that only when the picture may be see-through.
  if (blob.type !== 'image/webp' && file.type === 'image/jpeg') blob = await make('image/jpeg', 0.86);
  return blob;
}

async function upload(blob, folder) {
  if (blob.size > 5 * 1024 * 1024) throw new Error('This file is larger than 5 MB. Choose a smaller one.');
  if (demo) return URL.createObjectURL(blob);
  const ending = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'application/pdf': 'pdf' }[blob.type];
  if (!ending) throw new Error('This type of file is not supported.');
  const path = `${folder}/${crypto.randomUUID()}.${ending}`;
  const { error } = await db.storage.from('media').upload(path, blob, { contentType: blob.type, cacheControl: '31536000' });
  if (error) throw new Error(`The upload did not go through: ${error.message}`);
  return db.storage.from('media').getPublicUrl(path).data.publicUrl;
}

/* ---------- fields ---------- */
function field(f, obj, redraw, folder) {
  if (f.when && !f.when(obj)) return null;
  const id = `f${++ids}`;
  const change = (v) => { obj[f.key] = v; bar(); };
  const wrap = (...kids) => h('div', { class: `field ${f.type}` }, h('label', { htmlFor: id }, f.label), ...kids, f.hint && h('p', { class: 'hint' }, f.hint));
  const value = obj[f.key];

  switch (f.type) {
    case 'textarea':
      return wrap(h('textarea', { id, rows: 3, value: value ?? '', oninput: (e) => change(e.target.value) }));
    case 'tags':
      return wrap(h('textarea', { id, rows: Math.max(3, (value || []).length), value: (value || []).join('\n'), oninput: (e) => change(e.target.value.split('\n').map((x) => x.trim()).filter(Boolean)) }));
    case 'toggle':
      return h('div', { class: 'field toggle' }, h('input', { id, type: 'checkbox', checked: !!value, onchange: (e) => { change(e.target.checked); redraw(); } }), h('label', { htmlFor: id }, f.label));
    case 'colour':
      return h('fieldset', { class: 'field colour' }, h('legend', {}, f.label), h('div', { class: 'swatches' }, f.options.map((o) => h('label', {},
        h('input', { type: 'radio', name: id, value: o, checked: value === o, onchange: () => change(o) }),
        h('span', { class: `swatch ${f.prefix || 'c'}-${o}` }), o))));
    case 'image':
    case 'pdf': {
      const pdf = f.type === 'pdf';
      const note = h('p', { class: 'error', role: 'alert' });
      const input = h('input', {
        id, type: 'file', accept: pdf ? 'application/pdf' : 'image/*', class: 'sr',
        onchange: async (e) => {
          const file = e.target.files[0];
          if (!file) return;
          note.textContent = '';
          pick.textContent = 'Uploading…';
          try {
            if (pdf && file.type !== 'application/pdf') throw new Error('Choose a PDF file.');
            change(await upload(pdf ? file : await shrink(file, f.width || 1600), folder));
            redraw();
          } catch (err) { note.textContent = err.message; pick.textContent = value ? 'Replace' : 'Choose file'; }
        },
      });
      const pick = h('label', { htmlFor: id, class: 'btn' }, value ? 'Replace' : 'Choose file');
      return h('div', { class: 'field image' }, h('span', { class: 'label' }, f.label),
        h('div', { class: 'media' },
          pdf ? value && h('a', { href: value, target: '_blank', rel: 'noopener' }, 'Open the current CV') : h('div', { class: `shot ${f.shape}` }, value ? h('img', { src: value, alt: '' }) : 'No picture'),
          h('div', { class: 'media-actions' }, input, pick, value && h('button', { type: 'button', class: 'btn quiet', onclick: () => { change(''); redraw(); } }, 'Remove'))),
        note, f.hint && h('p', { class: 'hint' }, f.hint));
    }
    case 'images': {
      const all = value || [];
      const note = h('p', { class: 'error', role: 'alert' });
      const input = h('input', {
        id, type: 'file', accept: 'image/*', multiple: true, class: 'sr',
        onchange: async (e) => {
          const files = [...e.target.files].slice(0, f.max - all.length);
          pick.textContent = 'Uploading…';
          try {
            for (const file of files) all.push(await upload(await shrink(file, f.width), folder));
          } catch (err) { note.textContent = err.message; }
          change(all);
          if (note.textContent) pick.textContent = 'Add screens'; else redraw();
        },
      });
      const pick = h('label', { htmlFor: id, class: 'btn' }, 'Add screens');
      return h('div', { class: 'field image' }, h('span', { class: 'label' }, f.label),
        h('div', { class: 'media' }, all.map((u, i) => h('div', { class: 'stack' }, h('div', { class: 'shot phone' }, h('img', { src: u, alt: '' })),
          h('button', { type: 'button', class: 'btn quiet', onclick: () => { all.splice(i, 1); change(all); redraw(); } }, 'Remove'))),
        all.length < f.max && h('div', { class: 'media-actions' }, input, pick)), note, h('p', { class: 'hint' }, f.hint));
    }
    case 'rows': {
      const all = (obj[f.key] ??= []);
      return h('fieldset', { class: 'field rows' }, h('legend', {}, f.label),
        all.map((row, i) => h('div', { class: 'row' }, f.fields.map((x) => field(x, row, redraw, folder)),
          h('button', { type: 'button', class: 'icon', 'aria-label': `Delete ${f.one} ${i + 1}`, onclick: () => { all.splice(i, 1); bar(); redraw(); } }, icon(BIN)))),
        h('button', { type: 'button', class: 'btn quiet', onclick: () => { all.push(Object.fromEntries(f.fields.map((x) => [x.key, '']))); bar(); redraw(); } }, `Add ${f.one}`));
    }
    default: {
      const input = h('input', {
        id, type: f.type === 'url' ? 'url' : 'text', value: value ?? '', placeholder: f.placeholder || '', required: f.required,
        oninput: (e) => { change(e.target.value); e.target.removeAttribute('aria-invalid'); },
        onblur: (e) => { if (f.type === 'url') { const v = fixUrl(e.target.value); if (v !== e.target.value) { e.target.value = v; change(v); } } },
      });
      return wrap(input);
    }
  }
}

/* ---------- screens ---------- */
function message(title, ...kids) {
  root.replaceChildren(h('main', { class: 'gate' }, h('div', { class: 'gate-card' }, h('h1', {}, title), ...kids)));
}

function setup() {
  message('Connect the database first',
    h('p', {}, 'The site works, but there is nowhere to save changes yet. Follow the steps in README.md, then add these two values in Netlify and deploy again:'),
    h('pre', {}, 'VITE_SUPABASE_URL\nVITE_SUPABASE_ANON_KEY'),
    h('button', { type: 'button', class: 'btn main', onclick: () => { demo = true; markSaved(SECTIONS.map((s) => s.key)); shell(); } }, 'Look around without saving'));
}

function login(problem = '') {
  const email = h('input', { id: 'email', type: 'email', autocomplete: 'username', required: true });
  const pass = h('input', { id: 'password', type: 'password', autocomplete: 'current-password', required: true });
  const error = h('p', { class: 'error', role: 'alert' }, problem);
  const go = h('button', { class: 'btn main' }, 'Sign in');
  message('Dashboard', h('form', {
    onsubmit: async (e) => {
      e.preventDefault();
      error.textContent = '';
      go.disabled = true; go.textContent = 'Signing in…';
      const { error: err } = await db.auth.signInWithPassword({ email: email.value.trim(), password: pass.value });
      if (!err) return start();
      go.disabled = false; go.textContent = 'Sign in';
      error.textContent = /invalid/i.test(err.message) ? 'The email or password is not right.' : `Sign in did not work: ${err.message}`;
      pass.select();
    },
  }, h('div', { class: 'field' }, h('label', { htmlFor: 'email' }, 'Email'), email), h('div', { class: 'field' }, h('label', { htmlFor: 'password' }, 'Password'), pass), error, go));
}

async function start() {
  message('Loading…');
  const { data: { session } } = await db.auth.getSession();
  if (!session) return login();
  const { data: ok, error } = await db.rpc('is_admin');
  if (error) return message('The dashboard could not load', h('p', {}, error.message), h('button', { class: 'btn main', type: 'button', onclick: start }, 'Try again'));
  if (!ok) { await db.auth.signOut(); return login('This account is not allowed to edit the site.'); }
  const { data, error: failed } = await db.from('site_content').select('key,data');
  if (failed) return message('The content could not load', h('p', {}, failed.message), h('button', { class: 'btn main', type: 'button', onclick: start }, 'Try again'));
  content = mergeContent(seed, data);
  markSaved(SECTIONS.map((s) => s.key));
  shell();
}

function shell() {
  root.replaceChildren(
    h('div', { class: 'shell' },
      h('aside', {},
        h('p', { class: 'brand' }, "Omar's dashboard"),
        h('nav', { 'aria-label': 'Sections' }, SECTIONS.map((s) => h('button', { type: 'button', 'data-key': s.key, onclick: () => { current = s.key; openItem = null; section(); scrollTo(0, 0); } }, s.title))),
        h('div', { class: 'aside-end' },
          h('a', { href: '/', target: '_blank', rel: 'noopener' }, 'Open the site'),
          !demo && h('button', { type: 'button', onclick: async () => { if (!dirtyKeys().length || confirm('You have unsaved changes. Sign out anyway?')) { await db.auth.signOut(); login(); document.querySelector('.bar')?.remove(); } } }, 'Sign out'))),
      h('main', { id: 'main' })),
    h('div', { class: 'bar', hidden: true },
      h('span', {}),
      h('button', { type: 'button', class: 'btn quiet', onclick: discard }, 'Discard'),
      h('button', { type: 'button', class: 'btn quiet', onclick: preview }, 'Preview'),
      h('button', { type: 'button', class: 'btn main', onclick: save }, 'Save changes')),
  );
  section();
}

function bar() {
  const el = document.querySelector('.bar');
  if (!el) return;
  const keys = dirtyKeys();
  el.hidden = !keys.length;
  el.firstChild.textContent = `Unsaved: ${SECTIONS.filter((s) => keys.includes(s.key)).map((s) => s.title).join(', ')}`;
  document.querySelectorAll('aside nav button').forEach((b) => {
    b.classList.toggle('dirty', keys.includes(b.dataset.key));
    b.setAttribute('aria-current', b.dataset.key === current ? 'page' : 'false');
  });
}

function section() {
  const s = SECTIONS.find((x) => x.key === current);
  const main = document.getElementById('main');
  const y = scrollY;
  main.replaceChildren(...[
    h('header', {}, h('h1', {}, s.title), !s.form && h('button', { type: 'button', class: 'btn main', onclick: () => add(s) }, `Add ${s.one}`)),
    demo && h('p', { class: 'demo' }, 'Trial view: nothing here is saved.'),
    s.intro && h('p', { class: 'intro' }, s.intro),
    s.form
      ? h('div', { class: 'card open' }, s.fields.map((f) => field(f, content[s.key], section, s.key)))
      : h('ol', { class: 'items' }, content[s.key].map((item, i) => row(s, item, i))),
    !s.form && !content[s.key].length && h('p', { class: 'empty' }, `Nothing here yet, so this part is hidden on the site. Press Add ${s.one} to start.`),
  ].filter(Boolean));
  scrollTo(0, y);
  bar();
}

function add(s) {
  content[s.key].unshift(structuredClone(s.blank));
  openItem = 0;
  section();
  document.querySelector('.item.open input:not([type=file])')?.focus();
}

function move(s, i, by) {
  const all = content[s.key];
  const [x] = all.splice(i, 1);
  all.splice(i + by, 0, x);
  if (openItem === i) openItem = i + by;
  section();
  const li = document.querySelectorAll('.items > li')[i + by];
  (li.querySelector(by < 0 ? '.up:not(:disabled)' : '.down:not(:disabled)') || li.querySelector('.icon')).focus();
}

function row(s, item, i) {
  const all = content[s.key];
  const name = item[s.name] || `New ${s.one}`;
  const open = openItem === i;
  return h('li', { class: `card item${open ? ' open' : ''}` },
    h('div', { class: 'head' },
      h('button', { type: 'button', class: 'title', 'aria-expanded': String(open), onclick: () => { openItem = open ? null : i; section(); } },
        s.thumb && h('span', { class: 'thumb' }, item[s.thumb] ? h('img', { src: item[s.thumb], alt: '' }) : ''),
        h('span', {}, h('b', {}, name), h('small', {}, item[s.sub] || ''))),
      h('div', { class: 'tools' },
        'featured' in item && h('button', { type: 'button', class: `icon star${item.featured ? ' on' : ''}`, 'aria-pressed': String(!!item.featured), 'aria-label': `Show ${name} in Selected work`, title: 'Show in Selected work', onclick: () => { item.featured = !item.featured; section(); } }, icon(STAR)),
        h('button', { type: 'button', class: 'icon up', disabled: !i, 'aria-label': `Move ${name} up`, onclick: () => move(s, i, -1) }, icon(UP)),
        h('button', { type: 'button', class: 'icon down', disabled: i === all.length - 1, 'aria-label': `Move ${name} down`, onclick: () => move(s, i, 1) }, icon(DOWN)),
        h('button', { type: 'button', class: 'icon', 'aria-label': `Delete ${name}`, onclick: () => { all.splice(i, 1); openItem = null; section(); toast(`${name} deleted.`, { label: 'Undo', run: () => { all.splice(i, 0, item); section(); } }); } }, icon(BIN)))),
    open && h('div', { class: 'fields' }, s.fields.map((f) => field(f, item, section, s.key))));
}

/* ---------- actions ---------- */
function problem() {
  for (const key of dirtyKeys()) {
    const s = SECTIONS.find((x) => x.key === key);
    const need = s.fields.filter((f) => f.required);
    const items = s.form ? [content[key]] : content[key];
    for (let i = 0; i < items.length; i++) for (const f of need) if (!String(items[i][f.key] || '').trim()) return { s, i, f };
  }
  return null;
}

async function save() {
  if (busy) return;
  const bad = problem();
  if (bad) {
    current = bad.s.key; openItem = bad.i; section();
    toast(`Fill in "${bad.f.label}" first.`);
    const input = document.querySelector('.open input[required]');
    input?.setAttribute('aria-invalid', 'true'); input?.focus();
    return;
  }
  const keys = dirtyKeys();
  if (demo) return toast('Trial view: connect the database to save.');
  const button = document.querySelector('.bar .main');
  busy = true; button.disabled = true; button.textContent = 'Saving…';
  const sent = keys.map((key) => ({ key, data: structuredClone(content[key]) }));
  const { data, error } = await db.from('site_content').upsert(sent).select('key');
  busy = false; button.disabled = false; button.textContent = 'Save changes';
  if (error || data?.length !== keys.length) {
    return toast(/jwt|expired/i.test(error?.message || '') ? 'Your session ended. Open the dashboard in a new tab, sign in, then save again here.' : `Not saved: ${error?.message || 'the database refused the change.'}`);
  }
  sent.forEach((r) => { saved[r.key] = fingerprint(r.data); });
  bar();
  toast('Saved. The site shows it now.', { label: 'Open the site', run: () => window.open('/', '_blank', 'noopener') });
}

function discard() {
  if (!confirm('Discard all unsaved changes?')) return;
  dirtyKeys().forEach((k) => { content[k] = JSON.parse(saved[k]); });
  openItem = null;
  section();
}

function preview() {
  localStorage.setItem('preview', JSON.stringify(content));
  window.open('/?preview', 'site-preview');
}

addEventListener('beforeunload', (e) => { if (dirtyKeys().length && !demo && Object.keys(saved).length) e.preventDefault(); });

if (db) start(); else setup();
