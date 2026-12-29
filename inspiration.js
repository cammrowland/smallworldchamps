// The Inspiration wall: mockups of the posters in rooms. Separate from the poster table.
import { say } from './words.js?v=3';

// file, words in it, large on the wall at the left (l) or right (r), caption when the poster is not in the tray
const PHOTOS = [
  ['make-believe', 'make believe', 'l'],
  ['lets-go', 'lets go'],
  ['yes-we-can', 'yes we can'],
  ['fight', 'fight'],
  ['la', 'la'],
  ['justice', 'justice'],
  ['b-and-c', 'b and c'],
  ['give', 'give'],
  ['good-luck', 'good luck'],
  ['beautiful', 'beautifulpride', 'r'],
  ['always-love', 'always love'],
  ['hola-howdy', 'hello'],
  ['kindness', 'kindness'],
  ['everything-now', 'everything now'],
  ['ok', 'ok', 'l'],
  ['resist', 'resist'],
  ['start-today', 'start today'],
  ['yes', 'yes'],
  ['fast-and-loud', 'fast and loud'],
  ['play-1', 'play'],
  ['play-2', 'play2'],
  ['play-3', 'play3'],
  ['play', 'play play2 play3'],
  ['everything-forever', 'everything forever', 'r'],
  ['go', 'go'],
  ['kindness-is-everything', 'kindness is everything'],
  ['new', 'new'],
  ['you-and-me', 'you and2 me'],
  ['chi', 'chi', 'l'],
  ['live-for-today', 'live for today'],
  ['and', 'and'],
  ['thank-you', '', '', 'Thank you'],
  ['make-your-own-luck', 'make your own luck'],
  ['fun', 'fun'],
  ['justice-2', 'justice'],
  ['nyc', 'nyc'],
  ['yeah', 'yeah'],
  ['go-for-it', 'go for it', 'r'],
  ['me-and-you', 'me and2 you'],
  ['make-something-good', 'make something good'],
  ['equality', 'equality'],
  ['you-are-beautiful', 'you are beautiful'],
].map(([file, w, large, title]) => { const words = w ? w.split(' ') : []; return { file, words, large, name: title || say(words) }; });

const $ = s => document.querySelector(s), wall = $('#wall'), grid = $('#photos'), big = $('#big'), img = $('#big img');
let at = -1, scroll = 0;

grid.innerHTML = PHOTOS.map((p, i) => `<button data-i="${i}"${p.large ? ` class="l ${p.large === 'r' ? 'r' : ''}"` : ''}><img src="rooms/${p.large ? '' : 's/'}${p.file}.webp" alt="Posters in a room: ${p.name}" loading="lazy" width="800" height="800"></button>`).join('');

const still = matchMedia('(prefers-reduced-motion: reduce)');
const thumb = i => grid.children[i].firstChild;
// The photo you pick grows into the large view and shrinks back to its place.
function morph(from, to, change) {
  if (!document.startViewTransition || still.matches) return change();
  from.style.viewTransitionName = 'photo';
  const t = document.startViewTransition(async () => { from.style.viewTransitionName = ''; change(); to().style.viewTransitionName = 'photo'; try { await to().decode(); } catch {} });
  t.finished.finally(() => { to().style.viewTransitionName = ''; });
}
function fill(i) {
  at = (i + PHOTOS.length) % PHOTOS.length; const p = PHOTOS[at];
  img.src = `rooms/${p.file}.webp`; img.alt = `Posters in a room: ${p.name}`;
  $('#big figcaption span').textContent = p.name; $('#use').hidden = !p.words.length; $('#use').textContent = p.words.length > 1 ? 'Put these on the table' : 'Put this on the table';
  for (const d of [1, -1]) new Image().src = `rooms/${PHOTOS[(at + d + PHOTOS.length) % PHOTOS.length].file}.webp`;
}
const mode = large => { big.hidden = !large; grid.hidden = large; $('#wback').hidden = !large; $('#wx').hidden = large; wall.classList.toggle('large', large); wall.scrollTop = large ? 0 : scroll; };
const open = i => { scroll = wall.scrollTop; morph(thumb(i), () => img, () => { fill(i); mode(true); $('#bn').focus({ preventScroll: true }); }); };
const back = () => { const i = at; morph(img, () => thumb(i), () => { mode(false); const r = grid.children[i].getBoundingClientRect(), mid = r.top + r.height / 2; if (mid < 60 || mid > innerHeight - 60) grid.children[i].scrollIntoView({ block: 'center' }); /* only when the photo is not already in view */ grid.children[i].focus({ preventScroll: true }); }); };


/* ---------- coming and going, the way the posters and the About card do ---------- */
const prints = [...grid.children], own = i => { const v = Math.sin(i * 127.1 + 3) * 43758.5; return (v - Math.floor(v)) * 2 - 1; }; // each print keeps its own small tilt
prints.forEach((b, i) => { const k = PHOTOS[i].large ? .55 : 1; b.style.cssText = `--r:${(own(i) * 2.1 * k).toFixed(2)}deg;--x:${(own(i + 50) * 5).toFixed(1)}px;--y:${(own(i + 90) * 5).toFixed(1)}px`; });
const hung = () => document.documentElement.classList.contains('framed');
const seen = () => prints.filter(b => { const r = b.getBoundingClientRect(); return r.bottom > -20 && r.top < innerHeight + 20; });
const ready = b => Promise.race([b.firstChild.decode().catch(() => {}), new Promise(ok => setTimeout(ok, 700))]);
const path = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
let going = false, round = 0;

// falls in from above and eases flat, in one curve. far: from off the screen, otherwise from just over the table
async function land(b, i, delay, far) {
  const mine = round; b.firstChild.loading = 'eager'; await ready(b); if (mine !== round || !wall.open) return;
  const s = own(i + 7) < 0 ? -1 : 1, h = far ? b.getBoundingClientRect().bottom + 60 : 46, turn = (far ? 15 : 5) * (hung() ? .3 : 1), big = far ? .24 : .13;
  const a = b.animate(path(24, t => { const q = 1 - t, up = q ** 2.6, tip = q ** 2.1, sway = Math.sin(Math.PI * q) * q;
    return { transform: `perspective(1400px) translate(${(s * (far ? 34 : 6) * sway).toFixed(2)}px,${(-h * up).toFixed(2)}px) rotateX(${(turn * 1.7 * tip).toFixed(2)}deg) rotate(${(s * turn * tip).toFixed(2)}deg) scale(${(1 + big * tip).toFixed(4)})`, opacity: far ? 1 : Math.min(1, t * 6) }; }), { duration: far ? 820 : 620, delay, fill: 'backwards' });
  b.classList.remove('wait'); await a.finished.catch(() => {});
}
const watch = new IntersectionObserver(es => { let n = 0; for (const e of es) if (e.isIntersecting) { watch.unobserve(e.target); if (e.target.classList.contains('wait')) land(e.target, prints.indexOf(e.target), n++ * 70, false); } }, { root: wall, rootMargin: '0px 0px -5% 0px' });

function enter() {
  scroll = 0; round++; going = false; mode(false); wall.showModal(); wall.focus(); wall.scrollTop = 0;
  wall.animate([{ opacity: 0 }, { opacity: 1 }], { duration: still.matches ? 160 : 340, easing: 'ease' });
  if (still.matches) return;
  const first = seen(); prints.forEach(b => b.classList.add('wait'));
  const order = first.map(b => { const r = b.getBoundingClientRect(); return [b, r.left + r.top * 1.3]; }).sort((a, b) => a[1] - b[1]);
  order.forEach(([b], n) => land(b, prints.indexOf(b), 160 + n * 75, true));
  prints.filter(b => !first.includes(b)).forEach(b => watch.observe(b));
}
// the landing in reverse: they lift, tip and go back up, then the table is as you left it
async function leave(then) {
  if (going || !wall.open) return; going = true; watch.disconnect(); $('.top span').style.visibility = 'hidden';
  if (!still.matches) {
    const up = big.hidden ? seen().filter(b => !b.classList.contains('wait')) : [img];
    up.forEach((b, n) => { const h = b.getBoundingClientRect().bottom + 80, s = own(n + 7) < 0 ? -1 : 1, k = hung() ? .3 : 1;
      b.animate(path(20, t => { const y = t ** 2.5, tip = t ** 1.5; return { transform: `perspective(1400px) translate(${(-60 * y).toFixed(2)}px,${(-h * y).toFixed(2)}px) rotateX(${(24 * tip * k).toFixed(2)}deg) rotate(${(s * 9 * tip * k).toFixed(2)}deg) scale(${(1 + .12 * tip).toFixed(4)})` }; }), { duration: 520, delay: (up.length - 1 - n) * 28, fill: 'both' }); });
    await new Promise(ok => setTimeout(ok, 330 + up.length * 28));
  }
  await wall.animate([{ opacity: 1 }, { opacity: 0 }], { duration: still.matches ? 140 : 300, easing: 'ease', fill: 'both' }).finished.catch(() => {});
  wall.close(); then?.();
}
wall.addEventListener('close', () => { round++; going = false; watch.disconnect(); $('.top span').style.visibility = ''; wall.getAnimations({ subtree: true }).forEach(a => a.cancel()); prints.forEach(b => b.classList.remove('wait')); });

// the next photo is dealt onto the last one
async function deal(d) {
  const was = img.currentSrc; fill(at + d); const mine = at; try { await img.decode(); } catch {}
  if (mine !== at || still.matches || !was) return;
  img.animate(path(14, t => { const q = (1 - t) ** 2.4; return { transform: `translate(${(d * 46 * q).toFixed(2)}px,${(-16 * q).toFixed(2)}px) rotate(${(d * 3 * q * (hung() ? .3 : 1)).toFixed(2)}deg) scale(${(1 + .05 * q).toFixed(4)})`, opacity: Math.min(1, t * 5) }; }), { duration: 420 });
}

const inspo = $('#inspo'); inspo.onclick = enter;
for (const n of ['pointerenter', 'focus', 'pointerdown']) inspo.addEventListener(n, () => prints.slice(0, 9).forEach(b => { b.firstChild.loading = 'eager'; }), { once: true });
$('#wx').onclick = () => leave(); $('#whome').onclick = () => { if (big.hidden) leave(); };
// in the large view, a click on anything but the photo, the arrows or the button goes back to all the photos
let from = null;
wall.addEventListener('pointerdown', e => { from = e.target; }, true);
wall.addEventListener('click', e => { const on = x => x && x !== big && x.closest('#big>img,#big button,#photos,.top'); if (!big.hidden && !going && !on(e.target) && !(e.detail && on(from))) back(); from = null; });
$('#wback').onclick = back; $('#bp').onclick = () => deal(-1); $('#bn').onclick = () => deal(1);
grid.onclick = e => { const b = e.target.closest('[data-i]'); if (b && !going) open(+b.dataset.i); };
$('#use').onclick = () => { const words = PHOTOS[at].words; leave(() => dispatchEvent(new CustomEvent('lay-phrase', { detail: words }))); };
wall.addEventListener('cancel', e => { e.preventDefault(); if (!big.hidden) back(); else leave(); });
wall.addEventListener('keydown', e => { if (big.hidden) return; if (e.key === 'ArrowRight') deal(1); if (e.key === 'ArrowLeft') deal(-1); });
let x0 = null;
img.draggable = false;
big.addEventListener('pointerdown', e => { x0 = e.target === img ? e.clientX : null; });
big.addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 45) deal(e.clientX < x0 ? 1 : -1); x0 = null; });
