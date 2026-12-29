// One poster, large, alone on a clean ground. It grows out of its place on the table and goes back to it.
import { flexible } from './flex.js?v=2';
const $ = s => document.querySelector(s), one = $('#one'), pic = $('#pic'), img = $('#pic img'), ground = $('#ground');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let now = null, busy = false, closing = false, trip = null; // trip: how small the poster is at the table end

// where() gives the poster's centre, width and turn on screen
const place = ({ x, y, w, turn }) => { const r = one.getBoundingClientRect(); return `translate(${x - (pic.offsetLeft + pic.offsetWidth / 2) - r.left}px,${y - (pic.offsetTop + pic.offsetHeight / 2) - r.top}px) rotate(${turn}rad) scale(${w / pic.offsetWidth})`; };
// Going back starts from wherever the poster is at that moment, so closing halfway up never jumps.
function run(up) {
  const ms = calm.matches ? 160 : up ? 580 : 480, opt = { duration: ms, easing: calm.matches ? 'ease' : up ? 'cubic-bezier(.32,0,.12,1)' : 'cubic-bezier(.4,0,.2,1)', fill: 'both' }, shut = $('#shut');
  const seen = e => up ? 0 : +getComputedStyle(e).opacity, from = up ? place(now.where()) : getComputedStyle(pic).transform, was = [ground, shut, pic].map(seen);
  if (!up) clear();
  trip = calm.matches ? null : wide(up ? from : place(now.where())); const goal = up ? 1 : 0;
  ground.animate([{ opacity: was[0] }, { opacity: goal }], { ...opt, duration: ms * .8, delay: up ? 0 : ms * .2 });
  shut.animate([{ opacity: was[1] }, { opacity: goal }], { ...opt, duration: ms * .5, delay: up ? ms * .5 : 0 });
  return pic.animate(calm.matches ? [{ opacity: was[2] }, { opacity: goal }] : [{ transform: from }, { transform: up ? 'none' : place(now.where()) }], opt).finished;
}
const clear = () => [ground, pic, $('#shut')].forEach(e => e.getAnimations().forEach(a => a.cancel()));

// hide and show take the poster off the table while it is up here
export async function enlarge({ id, label, where, hide, show }) {
  if (busy || one.open) return; busy = true;
  const mine = now = { where, show };
  img.src = `p/${id}.webp`; img.alt = label; one.setAttribute('aria-label', label);
  try { await img.decode(); } catch {}
  one.showModal(); one.focus(); limp(); const rise = run(true); go(); hide();
  const sharp = new Image(); sharp.src = `big/${id}.webp`;
  await rise.catch(() => {}); if (now !== mine || closing) return; busy = false;
  try { await sharp.decode(); if (now === mine) { img.src = sharp.src; await img.decode(); if (now === mine && paper) paper.picture(img); } } catch {}
}
async function shrink() {
  if (closing || !one.open) return; busy = closing = true; settle(); go();
  await run(false).catch(() => {}); now.show();
  requestAnimationFrame(() => requestAnimationFrame(() => { one.close(); }));
}
one.addEventListener('close', () => { if (now) now.show(); now = null; busy = closing = false; clear(); rest(); if (paper) { if (paper.ok) paper.free(); paper = null; } });
one.addEventListener('cancel', e => { e.preventDefault(); shrink(); });
// anything that is not the poster closes; a drag that ends off the poster does not
let began = null;
one.addEventListener('pointerdown', e => { began = e.target; }, true);
one.addEventListener('click', e => { const on = card.contains(e.target) || (e.detail && began && card.contains(began)); began = null; if (!on && !(busy && e.detail > 1)) shrink(); });

// In the hand: a stiff card. A pull tips it, a pull on an edge or corner turns it, letting go brings it back.
const card = $('#card'), shine = $('#shine');
const at = [0, 0, 0, 0, 0], sp = [0, 0, 0, 0, 0], to = [0, 0, 0, 0, 0]; // x, y, tip, turn, spin
let hold = null, spring = [140, 16], frame = 0, last = 0;
const soft = (v, m) => m * Math.tanh(v / m);
// A loose sheet flexes a little: it trails the hand, and quivers once or twice when let go. A framed one is stiff.
const leaf = $('#leaf'); let kit, paper = null, k = 0, kv = 0, e = [.5, .86], piv = [0, 0];
function limp() {
  paper = null; if (calm.matches || document.documentElement.classList.contains('framed')) return;
  try {
    if (kit === undefined || (kit && !kit.ok)) { if (kit) { const c = leaf.cloneNode(false); $('#leaf').replaceWith(c); } kit = flexible($('#leaf')); }
    if (!kit) return; kit.fit(pic.offsetWidth, pic.offsetHeight); kit.picture(img); paper = kit;
  } catch { paper = kit = null; return; }
  k = -.34; kv = 0; e = [.5, .86]; piv = [0, 0]; draw(); go(); // it arrives slightly bowed and flattens out
}
function flex(dt) {
  let to = 0;
  if (hold) {
    let vx = sp[3], vy = -sp[2]; const v = Math.hypot(vx, vy), lean = Math.hypot(at[2], at[3]);
    if (v > 8) { if (vx * e[0] + vy * e[1] < 0) { vx = -vx; vy = -vy; } const m = Math.min(1, dt * 9), a = e[0] + (vx / v - e[0]) * m, b = e[1] + (vy / v - e[1]) * m, L = Math.hypot(a, b) || 1; e = [a / L, b / L]; }
    to = -Math.min(.6, .06 + lean * .012 + v * .0024);
  }
  const w = hold ? 15 : 14, z = busy ? .45 : hold ? .5 : .26; kv += (w * w * (to - k) - 2 * z * w * kv) * dt; k += kv * dt;
}
function rest() { k = kv = up = 0; pic.classList.remove('bends'); cancelAnimationFrame(frame); frame = 0; hold = null; [at, sp, to].forEach(a => a.fill(0)); card.classList.remove('held'); for (const e of [card, shine]) e.removeAttribute('style'); shade(); }
function draw() {
  const [x, y, tip, turn, spin] = at, H = pic.offsetHeight, far = Math.min(1, Math.hypot(tip, turn) / 30), r = Math.PI / 180;
  card.style.transform = `perspective(${H * 2.1}px) translate(${x}px,${y}px) rotateX(${tip}deg) rotateY(${turn}deg) rotateZ(${spin}deg) scale(${1 - .06 * far})`;
  if (paper && !paper.ok) { paper = null; pic.classList.remove('bends'); }
  if (paper) { paper.fit(pic.offsetWidth, H); paper.draw({ x, y, tip, turn, spin, scale: 1 - .06 * far, k: k / H, e, piv }); pic.classList.add('bends'); }
  shade(1 - .06 * far);
  // light comes from the top left: the side tipped away from it goes grey, the other catches it
  const dim = Math.max(0, Math.min(.3, (turn - tip) * .0062)), lit = Math.max(0, Math.min(.2, (tip - turn) * .005));
  shine.style.background = `linear-gradient(${Math.atan2(turn, tip) || 0}rad,rgba(16,20,19,${.12 * far + dim}),rgba(16,20,19,${dim * .35}) 62%),linear-gradient(118deg,rgba(255,255,255,${lit}),rgba(255,255,255,${lit * .25}) 70%)`;
}
// The shadow. One light, up and to the left and in front, at the same angle as on the table (10 across, 18 down).
// The poster's outline, bend and all, is carried onto the surface: the higher a point is above it, the further
// down and right it lands. At rest that comes to 10px, 18px, softened by 14px, and every move starts and ends there.
const LIGHT = [10, 18], SOFT = 14, UNIT = 3; // UNIT: poster width on the table
const layers = [[$('#cast'), 1, .34], [$('#touch'), .34, .24]]; // the cast shadow, and the darker edge close to the poster
let up = 0; // 0 at rest, 1 in the hand
const wide = t => { const m = new DOMMatrix(t); return Math.hypot(m.a, m.b); };
const over = v => .25 * Math.log(1 + Math.exp(v / .25)); // a corner pressed back tucks in but never goes below the surface
const ease = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
function shade(scale = 1) {
  const W = pic.offsetWidth, H = pic.offsetHeight; if (!W) return;
  const [x, y, tip, turn, spin] = at, r = Math.PI / 180, framed = document.documentElement.classList.contains('framed'), rim = framed ? parseFloat(getComputedStyle(card, '::before').left) * -1 || 0 : 0;
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(tip * r), Math.sin(tip * r), Math.cos(turn * r), Math.sin(turn * r), Math.cos(spin * r), Math.sin(spin * r)], far = H * 2.1, b = paper ? k / H : 0;
  // on its way between the table and here it is small and turned: keep the light where it is, and meet the shadow it has down there
  let s = 1, a = 0, there = 1;
  if (busy && trip) { const m = new DOMMatrix(getComputedStyle(pic).transform); s = Math.hypot(m.a, m.b); a = Math.atan2(m.b, m.a); there = trip < .98 ? Math.max(0, Math.min(1, (s - trip) / (1 - trip))) : 1; }
  const size = Math.max(.65, Math.min(1, H / 780)), low = framed ? (trip || 0) * W / UNIT * .0095 : .1, mix = (low + (size - low) * there) / s, raise = 1 + .5 * up, tall = there / (H * .067);
  const lx = (LIGHT[0] * Math.cos(a) + LIGHT[1] * Math.sin(a)) * mix, ly = (LIGHT[1] * Math.cos(a) - LIGHT[0] * Math.sin(a)) * mix, L = Math.hypot(lx, ly) || 1;
  const spot = (u, v) => { // a point of the poster: where it is seen, and its height over the surface
    let z = 0; if (Math.abs(b) > 1e-7) { const q = (u - piv[0]) * e[0] + (v - piv[1]) * e[1], g = b * q, d = Math.sin(g) / b - q; u += e[0] * d; v += e[1] * d; z = (1 - Math.cos(g)) / b; }
    u *= scale; v *= scale; z *= scale; [u, v] = [u * cz - v * sz, u * sz + v * cz]; [u, z] = [u * cy + z * sy, z * cy - u * sy]; [v, z] = [v * cx - z * sx, v * sx + z * cx];
    const m = far / (far - z); return [(u + x) * m, (v + y) * m, over(raise + z * tall)];
  };
  const w = W / 2 + rim, h = H / 2 + rim, C = [spot(-w, -h), spot(w, -h), spot(w, h), spot(-w, h)], mean = (C[0][2] + C[1][2] + C[2][2] + C[3][2]) / 4;
  for (const [el, reach, ink] of layers) {
    const blur = Math.min(36, SOFT * (.62 + .38 * mean)) * mix * (reach === 1 ? 1 : .36);
    // sides that face the light: pull the shape in by its blur, so nothing shows past them
    const [T, R, B, F] = C.map((p, i) => {
      const q = C[(i + 1) % 4], dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy) || 1, lit = (-dy * lx + dx * ly) / n / L;
      return ease((lit + .25) / .35) * Math.max(0, 2.5 * blur - lit * L * reach * Math.min(p[2], q[2])) * 1.08;
    });
    const n = paper ? 10 : 1, edge = [[-w + F, -h + T], [w - R, -h + T], [w - R, h - B], [-w + F, h - B]], out = [];
    edge.forEach((p, i) => { const q = edge[(i + 1) % 4]; for (let j = 0; j < n; j++) { const o = spot(p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n); out.push((o[0] + o[2] * lx * reach).toFixed(1) + ' ' + (o[1] + o[2] * ly * reach).toFixed(1)); } });
    el.firstElementChild.setAttribute('d', 'M' + out.join('L') + 'Z'); el.style.filter = `blur(${blur.toFixed(1)}px)`;
    el.style.opacity = ink * (framed ? 1 : .3 + 1.1 * there) * (reach === 1 ? Math.max(.8, Math.min(1, 1.05 - .05 * mean)) : 1 - .5 * up);
  }
}
new ResizeObserver(() => { if (one.open && !frame) shade(); }).observe(pic);
function step(t) {
  let left = Math.min(.05, (t - last) / 1000 || .016); last = t; const [pullK, drag] = spring;
  for (; left > 0; left -= .004) { const dt = Math.min(.004, left); for (let i = 0; i < 5; i++) { sp[i] += ((to[i] - at[i]) * pullK - sp[i] * drag) * dt; at[i] += sp[i] * dt; } if (paper) flex(dt); up += ((hold ? 1 : 0) - up) * dt * 11; }
  if (!hold && !busy && up < .004 && at.every((v, i) => Math.abs(v) < .03 && Math.abs(sp[i]) < .3) && Math.abs(k) < .002 && Math.abs(kv) < .02) return rest();
  draw(); frame = requestAnimationFrame(step);
}
const go = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(step); } };
function pull(e) {
  const H = pic.offsetHeight, dx = e.clientX - hold.x, dy = e.clientY - hold.y, { gx, gy } = hold;
  to[0] = soft(dx * .3, H * .06); to[1] = soft(dy * .3, H * .06);
  to[2] = soft(-dy / H * 80 - gy * 9, 26); to[3] = soft(dx / H * 80 + gx * 9, 26); to[4] = soft((gx * dy - gy * dx) / H * 75, 18);
  go();
}
function settle() { hold = null; k *= .5; to.fill(0); spring = [420, 41]; card.classList.remove('held'); }
function drop(e) { if (!hold || e.pointerId !== hold.id) return; hold = null; to.fill(0); spring = calm.matches ? [140, 24] : [140, 16]; card.classList.remove('held'); go(); }
card.addEventListener('pointerdown', e => {
  if (busy || hold || e.button) return; const r = pic.getBoundingClientRect(), H = pic.offsetHeight;
  hold = { id: e.pointerId, x: e.clientX, y: e.clientY, gx: (e.clientX - r.x - r.width / 2) / H, gy: (e.clientY - r.y - r.height / 2) / H };
  card.setPointerCapture(e.pointerId); card.classList.add('held'); spring = [300, 30]; piv = [hold.gx * H, hold.gy * H]; pull(e);
});
card.addEventListener('pointermove', e => { if (hold && e.pointerId === hold.id) pull(e); });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) card.addEventListener(n, drop);
