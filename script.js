'use strict';

// The portfolio is static. JavaScript only controls navigation, filters and image viewing.
const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');

function closeMenu() {
  navigation.classList.remove('open');
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', translate('Abrir menu'));
}

menuButton.addEventListener('click', () => {
  const open = navigation.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', translate(open ? 'Fechar menu' : 'Abrir menu'));
});
navigation.addEventListener('click', event => {
  if (event.target.closest('a')) closeMenu();
});
document.addEventListener('click', event => {
  if (!event.target.closest('.site-header')) closeMenu();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('open')) {
    closeMenu();
    menuButton.focus();
  }
});
matchMedia('(min-width: 701px)').addEventListener('change', event => {
  if (event.matches) closeMenu();
});

const cards = [...document.querySelectorAll('.project-card')];
const filters = [...document.querySelectorAll('.filter')];
filters.forEach(button => button.addEventListener('click', () => {
  filters.forEach(filter => {
    const active = filter === button;
    filter.classList.toggle('active', active);
    filter.setAttribute('aria-pressed', String(active));
  });
  cards.forEach(card => {
    card.hidden = button.dataset.filter !== 'all' && card.dataset.category !== button.dataset.filter;
  });
  updateProjectCount();
}));

const imageDialog = document.querySelector('.image-dialog');
const fullImage = document.querySelector('.full-image');
let imageTrigger;

document.querySelectorAll('[data-image]').forEach(button => {
  button.addEventListener('click', () => {
    imageTrigger = button;
    document.querySelector('#image-title').textContent = button.dataset.title;
    fullImage.src = button.dataset.image;
    fullImage.alt = button.querySelector('img').alt;
    imageDialog.showModal();
    imageDialog.scrollTop = 0;
    document.body.classList.add('dialog-open');
  });
});
document.querySelector('.close-dialog').addEventListener('click', () => imageDialog.close());
imageDialog.addEventListener('click', event => {
  if (event.target !== imageDialog) return;
  const rect = imageDialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
    imageDialog.close();
  }
});
imageDialog.addEventListener('close', () => {
  document.body.classList.remove('dialog-open');
  imageTrigger?.focus({ preventScroll: true });
});

const navLinks = [...navigation.querySelectorAll('a')];
const sections = navLinks.map(link => document.querySelector(link.hash)).filter(Boolean);
let scheduled = false;

function updateActiveSection() {
  scheduled = false;
  // Pick the last section that has reached the top of the viewport. Nested sections
  // are ordered by their actual position, not by navigation or DOM ordering.
  const active = sections
    .filter(section => section.getBoundingClientRect().top <= 150)
    .sort((a, b) => b.getBoundingClientRect().top - a.getBoundingClientRect().top)[0];
  navLinks.forEach(link => {
    if (active && link.hash === `#${active.id}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', () => {
  if (!scheduled) {
    scheduled = true;
    requestAnimationFrame(updateActiveSection);
  }
}, { passive: true });
window.addEventListener('resize', updateActiveSection);
updateActiveSection();
document.querySelector('#year').textContent = new Date().getFullYear();

// Reveal each section once without hiding content when scripting is unavailable.
const reveal = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('entered');
    reveal.unobserve(entry.target);
  }
});
document.querySelectorAll('.section-heading,.project-card,.skill-card,.experience,.about-text').forEach(el => reveal.observe(el));

// Sample rings along a trefoil curve and project the particles onto the canvas.
const canvas = document.querySelector('.signal');
const ctx = canvas.getContext('2d');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const {sin, cos, PI} = Math;
let visible = false, frame, previous = 0, tilt = 0, targetTilt = 0;
canvas.addEventListener('pointermove', e => {
  targetTilt = (e.offsetX / canvas.clientWidth - .5) * .55;
});
canvas.addEventListener('pointerleave', () => targetTilt = 0);

function render(time) {
  const t = motion.matches ? 0 : time / 1000;
  const size = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2));
  if (canvas.width !== size) canvas.width = canvas.height = size;
  const scale = size / 800;
  ctx.setTransform(scale,0,0,scale,size/2,size/2);
  ctx.clearRect(-400,-400,800,800);
  tilt += ((motion.matches ? 0 : targetTilt) - tilt) * .08;
  const angle = -.38 + .22*sin(t*.45) + tilt;
  const light = document.documentElement.dataset.theme === 'light';
  ctx.globalCompositeOperation = light ? 'source-over' : 'lighter';
  ctx.fillStyle = light ? '#00863b' : '#1ed760';
  for (let i=0; i<232; i++) {
    const u = 2*PI*i/232 + t*.048;
    const x = sin(u)+2*sin(2*u), y = cos(u)-2*cos(2*u), z = -sin(3*u);
    const dx = cos(u)+4*cos(2*u), dy = -sin(u)+4*sin(2*u);
    const length = Math.hypot(dx,dy);
    const radius = .68 + .1*sin(5*u-t);
    for (let j=0; j<46; j++) {
      const v = 2*PI*j/46 + t*.23;
      const a = x + radius*cos(v)*dy/length;
      const b = y - radius*cos(v)*dx/length + .21;
      const depth = z + radius*sin(v);
      const px = 99*(a*cos(angle)-b*sin(angle));
      const py = 99*(a*sin(angle)+b*cos(angle));
      const strength = (depth+1.8)/3.6;
      const dot = 1.45+2.8*strength;
      ctx.globalAlpha = .16+.8*strength;
      ctx.fillRect(px,py,dot,dot);
    }
  }
}
function animate(now) {
  if (now-previous >= 32) { render(now); previous = now; }
  frame = requestAnimationFrame(animate);
}
function refresh() {
  cancelAnimationFrame(frame);
  if (!visible) return;
  render(performance.now());
  if (!motion.matches) frame = requestAnimationFrame(animate);
}
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  refresh();
}).observe(canvas);
motion.addEventListener('change', refresh);
themeToggle.addEventListener('click', refresh);
window.addEventListener('resize', refresh);
