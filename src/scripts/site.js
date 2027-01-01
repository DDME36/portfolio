const root = document.documentElement;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
root.classList.add('js');

/* Mobile navigation stays in the tab order next to its toggle while open. */
const header = document.querySelector('[data-header]');
const toggle = document.querySelector('[data-menu-toggle]');
const menu = document.getElementById('menu');
const main = document.querySelector('main');
const menuOpen = () => root.classList.contains('menu-open');

function setMenu(open) {
  root.classList.toggle('menu-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'ปิดเมนู' : 'เปิดเมนู');
  menu.inert = !open;
  main.inert = open;
  if (open) {
    header.classList.remove('is-hidden');
    menu.scrollTop = 0;
  }
}

if (toggle && menu) {
  toggle.addEventListener('click', () => setMenu(!menuOpen()));
  document.querySelectorAll('.site-header a, .menu a, .skip-link').forEach((a) => {
    a.addEventListener('click', () => { if (menuOpen()) setMenu(false); });
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuOpen()) { setMenu(false); toggle.focus(); }
  });
  window.matchMedia('(min-width: 961px)').addEventListener('change', (e) => {
    if (e.matches) setMenu(false);
  });
}
header?.addEventListener('focusin', () => header.classList.remove('is-hidden'));

/* Reveal only on arrival. The base style is always readable, including on script failure. */
if (!reduced.matches && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      if (entry.boundingClientRect.top > window.innerHeight * .45) {
        entry.target.classList.add('is-in');
      }
      io.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px 80px' });
  document.querySelectorAll('[data-reveal], [data-clip]').forEach(el => io.observe(el));
}

/* Allow vertical page scroll and pinch zoom. A tap still follows the native link. */
function bindSwipe(surface, step) {
  let start;
  let swiped = false;
  surface.addEventListener('touchstart', (event) => {
    start = event.touches.length === 1 ? event.touches[0] : null;
    swiped = false;
  }, { passive: true });
  surface.addEventListener('touchcancel', () => { start = null; });
  surface.addEventListener('touchend', (event) => {
    if (!start || event.touches.length) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    const dy = end.clientY - start.clientY;
    start = null;
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    swiped = true;
    step(dx < 0 ? 1 : -1);
  }, { passive: true });
  surface.addEventListener('click', (event) => {
    if (swiped && event.detail > 0 && event.sourceCapabilities?.firesTouchEvents !== false) event.preventDefault();
    swiped = false;
  }, true);
}

const showcase = document.querySelector('[data-showcase]');
if (showcase) {
  const slides = Array.from(showcase.querySelectorAll('.slide'));
  const controls = showcase.querySelector('.slide-controls');
  const index = showcase.querySelector('[data-index]');
  let current = 0;
  let requested = 0;
  let dialPosition = 0;
  showcase.style.setProperty('--count', slides.length);
  controls.hidden = false;

  async function changeSlide(step) {
    requested = (requested + step + slides.length) % slides.length;
    const target = requested;
    if (target === current) return;
    const next = slides[target];
    const img = next.querySelector('img');
    img.loading = 'eager';
    try { await img.decode(); } catch { /* Keep the project link usable if the image fails. */ }
    if (target !== requested || target === current) return;

    const previous = slides[current];
    const refocus = previous === document.activeElement;
    showcase.classList.add('has-changed');
    previous.hidden = true;
    next.hidden = false;
    // Continue in the same direction when wrapping from the last item to the first.
    const delta = target - current;
    dialPosition += Math.sign(delta) === Math.sign(step) ? delta : delta + step * slides.length;
    showcase.style.setProperty('--turn', (dialPosition / slides.length) + 'turn');
    current = target;
    showcase.style.setProperty('--index', current);
    index.textContent = String(current + 1).padStart(2, '0');
    if (refocus) next.focus({ preventScroll: true });

    if (reduced.matches || !next.animate) return;
    const timing = { duration: 600, easing: 'cubic-bezier(.19,1,.22,1)' };
    const direction = Math.sign(step);
    // Keep both cutouts on the same transparent surface while switching projects.
    showcase.querySelector('.previous-art')?.remove();
    const cover = previous.querySelector('img').cloneNode();
    cover.classList.add('previous-art');
    cover.setAttribute('aria-hidden', 'true');
    img.after(cover);
    const exit = cover.animate([
      { opacity: 1, translate: '0', scale: 1 },
      { opacity: 0, translate: (-direction * 16) + '% 0', scale: .89 }
    ], { duration: 265, easing: 'ease-out', fill: 'forwards' });
    exit.onfinish = exit.oncancel = () => cover.remove();
    img.animate([
      { opacity: 0, translate: (direction * 20) + '% 0', scale: .9 },
      { opacity: 1, translate: '0', scale: 1 }
    ], { ...timing, delay: 85, fill: 'backwards' });
    next.querySelector('.slide-label').animate([
      { opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }
    ], timing);
  }

  controls.querySelectorAll('button').forEach(button => {
    button.addEventListener('click', () => changeSlide(Number(button.dataset.step)));
  });
  showcase.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    changeSlide(event.key === 'ArrowRight' ? 1 : -1);
  });
  bindSwipe(showcase.querySelector('.slides'), changeSlide);

  let frame;
  showcase.addEventListener('pointerleave', () => {
    cancelAnimationFrame(frame);
    showcase.style.removeProperty('--x');
    showcase.style.removeProperty('--y');
  });
  showcase.addEventListener('pointermove', ({ clientX, clientY }) => {
    if (!finePointer.matches || reduced.matches) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const r = showcase.getBoundingClientRect();
      showcase.style.setProperty('--x', ((.5 - (clientX - r.left) / r.width) * 28) + 'px');
      showcase.style.setProperty('--y', ((.5 - (clientY - r.top) / r.height) * 20) + 'px');
    });
  });
}

/* Centre the requested component, keeping all four edges inside the source.
   Clicking the image itself still opens the original, uncropped illustration. */
document.querySelectorAll('.work-study').forEach(study => {
  const controls = study.querySelector('.detail-controls');
  const image = study.querySelector('img');
  const buttons = controls.querySelectorAll('button');
  controls.hidden = false;
  buttons.forEach(button => button.addEventListener('click', () => {
    const { x, y } = button.dataset;
    const scale = x ? 2.4 : 1;
    // Request a sharper responsive source only when a visitor explores a detail.
    if (x) image.sizes = '1200px';
    const limit = (scale - 1) * 50;
    const offset = centre => clamp((50 - Number(centre ?? 50)) * scale, -limit, limit) + '%';
    image.style.setProperty('--scale', scale);
    image.style.setProperty('--dx', offset(x));
    image.style.setProperty('--dy', offset(y));
    buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  }));
});

/* Batch geometry reads before scroll writes. */
const progress = document.querySelector('[data-progress]');
const nav = Array.from(document.querySelectorAll('[data-nav]'), link => ({
  link, section: document.querySelector(link.hash)
}));
let activeLink;
let lastY = window.scrollY;
let ticking = false;

function update() {
  ticking = false;
  const y = window.scrollY;
  const vh = window.innerHeight;
  const fraction = clamp(y / Math.max(1, root.scrollHeight - vh));
  const active = nav.find(({ section }) => {
    const r = section.getBoundingClientRect();
    return r.top <= vh * .36 && r.bottom > vh * .36;
  })?.link;

  if (header) {
    header.classList.toggle('is-scrolled', y > 8);
    if (!menuOpen() && !header.contains(document.activeElement)) {
      if (y <= 240 || y < lastY - 6) header.classList.remove('is-hidden');
      else if (y > lastY + 6) header.classList.add('is-hidden');
    }
  }
  if (Math.abs(y - lastY) > 6) lastY = y;
  if (active !== activeLink) {
    activeLink?.classList.remove('is-active');
    activeLink?.removeAttribute('aria-current');
    active?.classList.add('is-active');
    active?.setAttribute('aria-current', 'location');
    activeLink = active;
  }
  progress?.style.setProperty('--p', fraction.toFixed(4));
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

  bindSwipe(image, (step) => showImage(currentIndex + step));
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
