const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const email = 'aromi.serrano.pol@gmail.com';
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// localStorage puede fallar (modo privado), así que nunca se usa sin protección.
const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* sin almacenamiento */ } },
};
const session = {
  get(key) { try { return sessionStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { sessionStorage.setItem(key, value); } catch { /* sin almacenamiento */ } },
};

/* ---------- Idioma ---------- */

const SUPPORTED = ['es', 'en', 'ca'];
let lang = 'es';

function detectLang() {
  const saved = store.get('lang');
  if (SUPPORTED.includes(saved)) return saved;
  for (const code of navigator.languages || [navigator.language]) {
    const short = String(code).slice(0, 2).toLowerCase();
    if (SUPPORTED.includes(short)) return short;
  }
  return 'es';
}

function t(key) {
  return (window.I18N[lang] && window.I18N[lang][key]) ?? window.I18N.es[key] ?? key;
}

function applyLang(next, { save = false } = {}) {
  lang = SUPPORTED.includes(next) ? next : 'es';
  document.documentElement.lang = lang;
  if (save) store.set('lang', lang);

  $$('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  $$('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  $$('[data-i18n-attr]').forEach((el) => {
    el.dataset.i18nAttr.split(';').forEach((pair) => {
      const [attr, key] = pair.split(':');
      if (attr && key) el.setAttribute(attr, t(key));
    });
  });

  document.title = t('meta.title');
  const description = $('meta[name="description"]');
  if (description) description.setAttribute('content', t('meta.desc'));

  $('#lang-current').textContent = lang.toUpperCase();
  $$('.lang-option').forEach((option) => {
    option.setAttribute('aria-checked', String(option.dataset.lang === lang));
  });
  setMenuState(navLinks.classList.contains('is-open'));
  renderCount(shownCount);
  renderPosts();
}

/* ---------- Cabecera y menú ---------- */

const header = $('#site-header');
const menuButton = $('#menu-button');
const navLinks = $('#nav-links');

function setMenuState(isOpen) {
  navLinks.classList.toggle('is-open', isOpen);
  menuButton.setAttribute('aria-expanded', String(isOpen));
  menuButton.setAttribute('aria-label', t(isOpen ? 'menu.close' : 'menu.open'));
}

menuButton.addEventListener('click', () => {
  setLangMenu(false);
  setMenuState(!navLinks.classList.contains('is-open'));
});
$$('a', navLinks).forEach((link) => link.addEventListener('click', () => setMenuState(false)));

window.addEventListener('scroll', () => {
  header.classList.toggle('is-scrolled', window.scrollY > 12);
}, { passive: true });

/* ---------- Selector de idioma ---------- */

const langBox = $('#lang');
const langButton = $('#lang-btn');
const langOptions = $$('.lang-option');

function setLangMenu(isOpen, { focusButton = false } = {}) {
  langBox.classList.toggle('is-open', isOpen);
  langButton.setAttribute('aria-expanded', String(isOpen));
  if (isOpen) {
    setMenuState(false);
    (langOptions.find((o) => o.dataset.lang === lang) || langOptions[0]).focus();
  } else if (focusButton) {
    langButton.focus();
  }
}

langButton.addEventListener('click', () => setLangMenu(!langBox.classList.contains('is-open')));

langOptions.forEach((option) => {
  option.addEventListener('click', () => {
    applyLang(option.dataset.lang, { save: true });
    setLangMenu(false, { focusButton: true });
  });
});

langBox.addEventListener('keydown', (event) => {
  if (!langBox.classList.contains('is-open')) return;
  const index = langOptions.indexOf(document.activeElement);
  if (event.key === 'Escape') {
    event.preventDefault();
    setLangMenu(false, { focusButton: true });
  } else if (event.key === 'ArrowDown') {
    event.preventDefault();
    langOptions[(index + 1) % langOptions.length].focus();
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    langOptions[(index - 1 + langOptions.length) % langOptions.length].focus();
  } else if (event.key === 'Tab') {
    setLangMenu(false);
  }
});

document.addEventListener('click', (event) => {
  if (!langBox.contains(event.target)) setLangMenu(false);
});

/* ---------- Barra de progreso y aparición al hacer scroll ---------- */

const progress = $('.progress');
function updateProgress() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
}
window.addEventListener('scroll', updateProgress, { passive: true });
updateProgress();

if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });
  $$('.reveal').forEach((el) => revealObserver.observe(el));
} else {
  $$('.reveal').forEach((el) => el.classList.add('is-visible'));
}

/* ---------- Contador de visitas ----------
   Usa un contador público (abacus.jasoncameron.dev). Solo suma desde la web
   publicada, y una vez por sesión del navegador: recargar no cuenta otra visita.
   Desde localhost o un archivo local solo lee el número. */

const COUNTER = {
  api: 'https://abacus.jasoncameron.dev',
  path: 'pfe1b99c46ba55e1bf/vbc21a9dfd3bc',
  baseline: 845,
  liveHosts: ['polserrano.github.io'],
};

const countEl = $('#visit-count');
let shownCount = 0;
let tweenFrame = 0;

function renderCount(value) {
  countEl.textContent = new Intl.NumberFormat(lang).format(Math.round(value));
}

function tweenCount(target, duration = 900) {
  cancelAnimationFrame(tweenFrame);
  if (reduceMotion || duration <= 0) {
    shownCount = target;
    renderCount(shownCount);
    return;
  }
  const from = shownCount;
  const start = performance.now();
  const step = (now) => {
    const progressRatio = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - progressRatio, 3);
    shownCount = from + (target - from) * eased;
    renderCount(shownCount);
    if (progressRatio < 1) tweenFrame = requestAnimationFrame(step);
  };
  tweenFrame = requestAnimationFrame(step);
}

async function loadVisits() {
  const cached = Number(store.get('visits')) || COUNTER.baseline;
  tweenCount(cached);

  const isLive = COUNTER.liveHosts.includes(location.hostname);
  const shouldCount = isLive && !session.get('visit-counted');
  const url = `${COUNTER.api}/${shouldCount ? 'hit' : 'get'}/${COUNTER.path}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch(url, { cache: 'no-store', signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const { value } = await response.json();
    if (!Number.isFinite(value)) throw new Error('valor no válido');
    if (shouldCount) session.set('visit-counted', '1');
    store.set('visits', String(value));
    tweenCount(value);
  } catch {
    // Sin conexión con el contador: se queda el último número conocido.
  } finally {
    clearTimeout(timer);
  }
}

/* ---------- Publicaciones de LinkedIn ----------
   Salen de data/posts.json: para añadir una, se agrega un bloque al archivo. */

const postsGrid = $('#posts-grid');
let posts = null;
let postsFailed = false;

function renderPosts() {
  if (!postsGrid) return;
  postsGrid.replaceChildren();

  if (postsFailed) {
    const message = document.createElement('p');
    message.className = 'posts-empty';
    message.textContent = t('posts.error');
    postsGrid.append(message);
    return;
  }
  if (!posts) return;

  const dateFormat = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long', year: 'numeric' });

  posts.forEach((post) => {
    const card = document.createElement('article');
    card.className = 'post-card';

    if (post.image) {
      const img = document.createElement('img');
      img.src = post.image;
      img.alt = '';
      img.width = post.imageWidth || 1200;
      img.height = post.imageHeight || 742;
      img.loading = 'lazy';
      img.decoding = 'async';
      card.append(img);
    }

    const body = document.createElement('div');
    body.className = 'post-body';

    const time = document.createElement('time');
    time.dateTime = post.date;
    time.textContent = dateFormat.format(new Date(`${post.date}T12:00:00`));

    const text = document.createElement('p');
    text.className = 'post-text';
    text.textContent = post.text;

    const link = document.createElement('a');
    link.className = 'project-link post-link';
    link.href = post.url;
    link.target = '_blank';
    link.rel = 'noreferrer';
    link.textContent = t('link.post');

    body.append(time, text, link);
    card.append(body);
    postsGrid.append(card);
  });
}

async function loadPosts() {
  try {
    const response = await fetch('data/posts.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    posts = (data.posts || []).slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  } catch {
    postsFailed = true;
  }
  renderPosts();
}

/* ---------- Copiar email ---------- */

const copyButton = $('#copy-email');
const toast = $('#toast');
copyButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(email);
    toast.classList.add('is-visible');
    setTimeout(() => toast.classList.remove('is-visible'), 1800);
  } catch {
    window.location.href = `mailto:${email}`;
  }
});

/* ---------- Arranque ---------- */

$('#year').textContent = new Date().getFullYear();
applyLang(detectLang());
loadVisits();
loadPosts();
