import './style.css';
import built from 'virtual:content';
import { renderPage, mergeContent, fingerprint } from './render.js';

const root = document.documentElement;
const app = document.getElementById('app');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let watcher;

// The site's security policy blocks style attributes, so these are set from here.
function dress() {
  app.querySelectorAll('.lab').forEach((el) => el.style.setProperty('--n', el.dataset.letters));
  app.querySelectorAll('.pencil').forEach((el) => {
    const picture = `url("${el.dataset.mask}")`;
    el.style.setProperty('-webkit-mask-image', picture);
    el.style.setProperty('mask-image', picture);
    el.classList.add('cut-out');
  });
}

function reveal() {
  dress();
  watcher?.disconnect();
  const items = app.querySelectorAll('[data-anim]:not(.go)');
  if (!('IntersectionObserver' in window)) return items.forEach((el) => el.classList.add('go'));
  watcher = new IntersectionObserver((entries) => entries.forEach((e) => {
    // Anything already scrolled past is shown too, so jumping down never leaves gaps.
    if (e.isIntersecting || e.boundingClientRect.top < 0) {
      e.target.classList.add('go');
      watcher.unobserve(e.target);
    }
  }), { threshold: 0.12 });
  items.forEach((el) => watcher.observe(el));
}

function setPanel(id, open) {
  app.querySelectorAll('[data-open]').forEach((b) => {
    const on = open && b.dataset.open === id;
    b.setAttribute('aria-expanded', on);
    b.textContent = `${on ? 'Close' : 'Discover'} ${b.dataset.name}`;
    document.getElementById(`panel-${b.dataset.open}`).hidden = !on;
  });
  const button = app.querySelector(`[data-open="${id}"]`);
  const target = open ? document.getElementById(`panel-${id}`) : button;
  target.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: open ? 'start' : 'center' });
  if (!open) button.focus({ preventScroll: true });
}

app.addEventListener('click', (e) => {
  const open = e.target.closest('[data-open]');
  const close = e.target.closest('[data-close]');
  if (open) setPanel(open.dataset.open, open.getAttribute('aria-expanded') !== 'true');
  if (close) setPanel(close.dataset.close, false);
});

// The line in the first screen follows the slider.
app.addEventListener('input', (e) => {
  if (!e.target.matches('.slide')) return;
  const lab = e.target.closest('.lab');
  lab.style.animation = 'none';
  lab.style.setProperty('--v', e.target.value);
});

async function newest() {
  const r = await fetch('/api/content');
  if (!r.ok || !/json/.test(r.headers.get('content-type'))) throw new Error(`content ${r.status}`);
  return mergeContent(built, await r.json());
}

if (location.search === '?preview' && localStorage.getItem('preview')) {
  // Opened from the dashboard's Preview button: unsaved content, only in this browser.
  app.innerHTML = renderPage(JSON.parse(localStorage.getItem('preview')));
  document.title = `Preview | ${document.title}`;
  reveal();
} else if (import.meta.env.PROD) {
  dress();
  // Hold the page for a moment so visitors don't see old content swap to new.
  root.classList.add('waiting');
  const show = () => root.classList.remove('waiting');
  const timer = setTimeout(show, 700);
  newest()
    .then((c) => {
      if (fingerprint(c) === fingerprint(built)) return;
      const hash = location.hash;
      app.innerHTML = renderPage(c);
      document.title = `${c.profile.name} | Software developer`;
      if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    })
    .catch((err) => console.warn('Showing the built-in content.', err.message))
    .finally(() => { clearTimeout(timer); show(); reveal(); });
} else {
  reveal();
}
