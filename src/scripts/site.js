const root = document.documentElement;

/* ───────── Header: shadow after scrolling ───────── */
const header = document.querySelector('[data-header]');
const onScroll = () => header?.classList.toggle('is-scrolled', window.scrollY > 8);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* ───────── Mobile menu ───────── */
const toggle = document.querySelector('[data-menu-toggle]');
const menu = document.getElementById('menu');

function setMenu(open) {
  document.body.classList.toggle('menu-open', open);
  toggle?.setAttribute('aria-expanded', String(open));
  toggle?.setAttribute('aria-label', open ? 'ปิดเมนู' : 'เปิดเมนู');
  if (open) menu?.removeAttribute('inert'); else menu?.setAttribute('inert', '');
}
toggle?.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
document.querySelectorAll('[data-menu-link]').forEach((a) => a.addEventListener('click', () => setMenu(false)));
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { setMenu(false); toggle?.focus(); }
});
window.matchMedia('(min-width: 961px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

/* ───────── Reveal on enter ───────── */
const revealTargets = document.querySelectorAll('[data-reveal]');
if (!('IntersectionObserver' in window)) {
  revealTargets.forEach((el) => el.classList.add('is-in'));
} else {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      io.unobserve(entry.target);
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -5% 0px' });
  revealTargets.forEach((el) => io.observe(el));
}

/* ───────── Active nav link ───────── */
const navLinks = Array.from(document.querySelectorAll('[data-nav]'));
if (navLinks.length && 'IntersectionObserver' in window) {
  const byId = new Map(navLinks.map((a) => [a.getAttribute('href').slice(1), a]));
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const link = byId.get(entry.target.id);
      if (!link || !entry.isIntersecting) return;
      navLinks.forEach((a) => { a.classList.toggle('is-active', a === link); a.removeAttribute('aria-current'); });
      link.setAttribute('aria-current', 'true');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  byId.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });
}

/* ───────── Lightbox ───────── */
const dialog = document.getElementById('imageLightbox');
if (dialog && typeof dialog.showModal === 'function') {
  const image = document.getElementById('lightboxImage');
  const caption = document.getElementById('lightboxCaption');
  const counter = document.getElementById('lightboxCounter');
  const imageLinks = Array.from(document.querySelectorAll('[data-lightbox]'));
  let gallery = [];
  let currentIndex = 0;

  function showImage(index) {
    currentIndex = (index + gallery.length) % gallery.length;
    const link = gallery[currentIndex];
    image.src = link.href;
    image.alt = link.dataset.caption;
    caption.textContent = link.dataset.caption;
    counter.textContent = `${currentIndex + 1} / ${gallery.length}`;
  }

  imageLinks.forEach((link) => {
    link.addEventListener('click', (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      gallery = imageLinks.filter((item) => item.dataset.gallery === link.dataset.gallery);
      showImage(gallery.indexOf(link));
      dialog.showModal();
      root.classList.add('dialog-open');
    });
  });

  dialog.querySelector('[data-dialog-close]').addEventListener('click', () => dialog.close());
  dialog.querySelector('[data-image-prev]').addEventListener('click', () => showImage(currentIndex - 1));
  dialog.querySelector('[data-image-next]').addEventListener('click', () => showImage(currentIndex + 1));
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      showImage(currentIndex + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => root.classList.remove('dialog-open'));
}
