// The name beside the emblem: shown for a moment on arrival, then on hover, focus or tap.
const root = document.documentElement, home = document.querySelector('#home'), LOCKUP = 5; // full width, in emblem widths
let timer = 0;
// On a small screen the whole lockup shrinks to fit, and the buttons beside it step aside while it shows.
function fit() {
  const w = home.offsetWidth, edge = home.offsetLeft, nav = document.querySelector('header nav').offsetWidth, beside = innerWidth - edge * 2 - nav - 24;
  const tight = beside < w * LOCKUP * .75, room = tight ? innerWidth - edge * 2 : beside;
  root.classList.toggle('tight', tight); root.style.setProperty('--fit', Math.min(1, room / (w * LOCKUP)).toFixed(3));
}
function show(ms) { fit(); clearTimeout(timer); root.classList.add('named'); if (ms) timer = setTimeout(hide, ms); }
function hide() { clearTimeout(timer); if (!held) root.classList.remove('named'); }
let held = false, finger = false;
for (const b of document.querySelectorAll('.brand')) {
  b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { held = true; show(); } });
  b.addEventListener('pointerleave', () => { held = false; hide(); });
  b.addEventListener('focus', () => { if (b.matches(':focus-visible')) show(); });
  b.addEventListener('blur', () => { held = false; hide(); });
}
addEventListener('pointerdown', e => { finger = e.pointerType !== 'mouse'; }, true);
let open = false; home.addEventListener('pointerdown', () => { open = root.classList.contains('named'); });
home.addEventListener('click', () => { if (finger) open ? hide() : show(2800); });
fit(); addEventListener('resize', fit);
setTimeout(() => show(3600), 350);
