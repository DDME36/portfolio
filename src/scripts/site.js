const root = document.documentElement;
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ───────── Headings: split each masked line into words (Thai-aware) ───────── */
const segmenter = 'Segmenter' in Intl ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
if (segmenter) {
  document.querySelectorAll('.mask').forEach((heading) => {
    const label = Array.from(heading.querySelectorAll('.line > span'), (l) => l.textContent.trim()).join(' ');
    heading.querySelectorAll('.line > span').forEach((line) => {
      let n = 0;
      const frag = document.createDocumentFragment();
      for (const { segment } of segmenter.segment(line.textContent)) {
        if (!segment.trim()) { frag.appendChild(document.createTextNode(segment)); continue; }
        const outer = document.createElement('span');
        outer.className = 'w';
        const inner = document.createElement('span');
        inner.textContent = segment;
        inner.style.setProperty('--w', n++);
        outer.appendChild(inner);
        frag.appendChild(outer);
      }
      line.replaceChildren(frag);
      line.setAttribute('aria-hidden', 'true');
    });
    heading.setAttribute('aria-label', label);
    heading.classList.add('is-split');
  });
}

/* ───────── Intro ───────── */
requestAnimationFrame(() => requestAnimationFrame(() => {
  root.classList.add('is-ready');
  document.querySelector('.hero-title')?.classList.add('is-in');
}));

/* ───────── Mobile menu ───────── */
const header = document.querySelector('[data-header]');
const toggle = document.querySelector('[data-menu-toggle]');
const menu = document.getElementById('menu');
const menuOpen = () => root.classList.contains('menu-open');

function setMenu(open) {
  root.classList.toggle('menu-open', open);
  toggle?.setAttribute('aria-expanded', String(open));
  toggle?.setAttribute('aria-label', open ? 'ปิดเมนู' : 'เปิดเมนู');
  if (open) { menu?.removeAttribute('inert'); header?.classList.remove('is-hidden'); }
  else menu?.setAttribute('inert', '');
}
toggle?.addEventListener('click', () => setMenu(!menuOpen()));
document.querySelectorAll('[data-menu-link]').forEach((a) => a.addEventListener('click', () => setMenu(false)));
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menuOpen()) { setMenu(false); toggle?.focus(); }
});
window.matchMedia('(min-width: 961px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

/* Keep the header visible while anything inside it has keyboard focus */
header?.addEventListener('focusin', () => header.classList.remove('is-hidden'));

/* ───────── Reveal on enter ─────────
   Starts as soon as an element's top edge enters the viewport, so nothing sits blank on screen. */
const revealTargets = document.querySelectorAll('[data-reveal], .work-media[data-clip]');
if (!('IntersectionObserver' in window)) {
  revealTargets.forEach((el) => el.classList.add('is-in'));
} else {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      io.unobserve(entry.target);
    });
  }, { threshold: 0, rootMargin: '0px 0px -4% 0px' });
  revealTargets.forEach((el) => io.observe(el));

  /* Anything already above the viewport (anchor jumps, reloads mid-page) is shown immediately */
  const showPassed = () => revealTargets.forEach((el) => {
    if (!el.classList.contains('is-in') && el.getBoundingClientRect().bottom < 0) { el.classList.add('is-in'); io.unobserve(el); }
  });
  window.addEventListener('hashchange', () => requestAnimationFrame(showPassed));
  requestAnimationFrame(showPassed);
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

/* ───────── Loops (ticker, glow, badge): pause when offscreen or the tab is hidden ───────── */
const loops = Array.from(document.querySelectorAll('[data-loop]'));
if (loops.length && 'IntersectionObserver' in window) {
  const seen = new Map(loops.map((el) => [el, true]));
  const sync = () => loops.forEach((el) => el.classList.toggle('is-paused', !seen.get(el) || document.hidden));
  const loopIo = new IntersectionObserver((entries) => { entries.forEach((e) => seen.set(e.target, e.isIntersecting)); sync(); });
  loops.forEach((el) => loopIo.observe(el));
  document.addEventListener('visibilitychange', sync);
}

/* ───────── Spotlight grid that follows the pointer ───────── */
if (finePointer) {
  document.querySelectorAll('[data-spot]').forEach((area) => {
    let frame = 0;
    area.addEventListener('pointermove', (e) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = area.getBoundingClientRect();
        area.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(0)}px`);
        area.style.setProperty('--my', `${(e.clientY - r.top).toFixed(0)}px`);
      });
    });
  });
}

/* ───────── Hero showcase: restrained pointer depth ───────── */
const showcase = document.querySelector('[data-tilt]'); // hero visual
if (showcase && finePointer && !calm) {
  const hero = showcase.closest('.hero');
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    showcase.style.setProperty('--tx', (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(3));
    showcase.style.setProperty('--ty', (((e.clientY - r.top) / r.height - 0.5) * 2).toFixed(3));
  });
  hero.addEventListener('pointerleave', () => { showcase.style.setProperty('--tx', 0); showcase.style.setProperty('--ty', 0); });
}

/* ───────── Scroll: header hide/show, progress, image parallax ───────── */
const progress = document.querySelector('[data-progress]');
const parallax = calm ? [] : Array.from(document.querySelectorAll('[data-parallax]'));
let lastY = window.scrollY;
let ticking = false;

function update() {
  ticking = false;
  const y = window.scrollY;
  const vh = window.innerHeight;

  if (header) {
    header.classList.toggle('is-scrolled', y > 8);
    if (!menuOpen() && !header.contains(document.activeElement)) {
      if (y > 240 && y > lastY + 6) header.classList.add('is-hidden');
      else if (y < lastY - 6 || y <= 240) header.classList.remove('is-hidden');
    }
  }
  lastY = y;

  if (progress) progress.style.setProperty('--p', clamp(y / Math.max(1, root.scrollHeight - vh)).toFixed(4));

  parallax.forEach((img) => {
    const r = img.parentElement.getBoundingClientRect();
    if (r.bottom < -100 || r.top > vh + 100) return;
    const offset = (r.top + r.height / 2 - vh / 2) / vh;
    img.style.setProperty('--py', `${(offset * -r.height * 0.06).toFixed(1)}px`);
  });
}
const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll);
update();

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
