const header = document.getElementById('site-header');
const menuButton = document.getElementById('menu-button');
const navLinks = document.getElementById('nav-links');
const copyButton = document.getElementById('copy-email');
const toast = document.getElementById('toast');
const email = 'aromi.serrano.pol@gmail.com';

document.getElementById('year').textContent = new Date().getFullYear();

window.addEventListener('scroll', () => {
  header.classList.toggle('is-scrolled', window.scrollY > 12);
}, { passive: true });

menuButton.addEventListener('click', () => {
  const isOpen = navLinks.classList.toggle('is-open');
  menuButton.setAttribute('aria-expanded', String(isOpen));
  menuButton.setAttribute('aria-label', isOpen ? 'Cerrar menú' : 'Abrir menú');
});

navLinks.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    navLinks.classList.remove('is-open');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Abrir menú');
  });
});

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.13 });

document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

copyButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(email);
    toast.classList.add('is-visible');
    setTimeout(() => toast.classList.remove('is-visible'), 1800);
  } catch {
    window.location.href = `mailto:${email}`;
  }
});

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Barra de progreso de lectura
const progress = document.querySelector('.scroll-progress');
const updateProgress = () => {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
};
window.addEventListener('scroll', updateProgress, { passive: true });
updateProgress();

// Etiquetas de skills en cascada
document.querySelectorAll('.skill-card .skill-tags').forEach((group) => {
  group.querySelectorAll('span').forEach((tag, i) => tag.style.setProperty('--i', i));
});

// Luz que sigue al cursor en las tarjetas
document.querySelectorAll('.project-card, .skill-card, .timeline-card').forEach((card) => {
  card.addEventListener('pointermove', (event) => {
    const box = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${event.clientX - box.left}px`);
    card.style.setProperty('--my', `${event.clientY - box.top}px`);
  });
});

// Contadores de la franja de datos (solo el de proyectos)
const counter = document.querySelectorAll('.stat strong')[2];
if (counter && !reduceMotion) {
  const target = Number(counter.textContent);
  new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, Math.max(0, (now - start) / 900));
      counter.textContent = String(Math.round(target * t)).padStart(2, '0');
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }).observe(counter);
}
