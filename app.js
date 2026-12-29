import { THREE, Posters, Sheet, studio, spring, calm, clamp, W, H, FRAME } from './paper.js?v=2';
import { enlarge } from './zoom.js?v=2';
import { WORDS, LABEL, PAIRS, PHRASES, say } from './words.js?v=2';

const $ = s => document.querySelector(s), canvas = $('#c'), main = $('main');
const MAX = 6, pick = a => a[Math.random() * a.length | 0];
const HINT = $('#hint').textContent;

let st, posters, view = {}, table = [], leaving = [], playing = !calm.matches, nextAt = 0, recent = [], shown = false, awake = true, job = 0;

let framed = false; try { framed = localStorage.getItem('swc-framed') === '1'; } catch {}
const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), V = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ');

/* ---------- one loose sheet ---------- */
// The corner under the pointer rolls up. The paper keeps its length: whatever goes up comes in from the edge.
const CURL = 1.5, ROLL = 24, TIGHT = 1.0, run = new Float32Array(ROLL + 1), rise24 = new Float32Array(ROLL + 1);
function curl(hx, hy, amount) {
  const L = Math.hypot(hx, hy); if (L < .01) return null;
  const nx = hx / L, ny = hy / L, end = TIGHT * amount * Math.min(1, L / Math.SQRT2), ds = CURL / ROLL;
  for (let i = 0; i < ROLL; i++) { const t = (i + .5) / ROLL, a = end * t * t; run[i + 1] = run[i] + Math.cos(a) * ds; rise24[i + 1] = rise24[i] + Math.sin(a) * ds; }
  return { nx, ny, run, rise: rise24, fold: Math.abs(nx) * W / 2 + Math.abs(ny) * H / 2 - CURL };
}

const BED = n => .012 * (n + 1); // each sheet lies a hair above the one before
class Loose {
  constructor(id, sheet, delay = 0) {
    this.id = id; this.sheet = sheet; this.seed = Math.random() * 6.28; this.mode = calm.matches ? 'rest' : 'fall';
    this.u = -delay; this.x = { x: 0, v: 0 }; this.y = { x: 0, v: 0 }; this.z = { x: 0, v: 0 }; this.r = { x: 0, v: 0 };
    this.lx = { x: 0, v: 0 }; this.ly = { x: 0, v: 0 }; this.k = { x: 0, v: 0 }; this.hov = { x: 0, v: 0 }; this.hx = { x: 1, v: 0 }; this.hy = { x: -1, v: 0 };
    this.sc = { x: 1, v: 0 }; this.bed = { x: 0, v: 0 }; this.f = { x: framed ? 1 : 0, v: 0 }; this.wait = 0; this.jit = (Math.random() - .5) * .05; this.grab = [0, 0]; this.slot = { x: 0, y: 0 }; this.fresh = true; this.dir = [1, 0];
    this.time = 1.75 + Math.random() * .3; this.spin = (Math.random() < .5 ? -1 : 1) * (.35 + Math.random() * .5); this.side = Math.random() - .5;
  }
  get lean() { return framed ? 0 : this.jit; } // framed posters hang dead straight
  go(mode, delay = 0) { this.mode = mode; this.u = -delay; this.from = { x: this.x.x, y: this.y.x, r: this.r.x, z: this.z.x }; }
  step(dt) {
    if (this.n !== undefined) spring(this.bed, BED(this.n), this.mode === 'drag' ? 14 : 7, dt);
    this.u += dt; const s = this.slot; if (this.sc.x !== 1) { spring(this.sc, 1, 10, dt); if (Math.abs(this.sc.x - 1) < .001 && Math.abs(this.sc.v) < .01) this.sc.x = 1; }
    if ((this.wait -= dt) <= 0 && this.mode !== 'gust' && this.mode !== 'fling') {
      const to = framed ? 1 : 0; if (calm.matches) this.f.x = to; else spring(this.f, to, 9, dt);
      if (Math.abs(this.f.x - to) < .002 && Math.abs(this.f.v) < .02) { this.f.x = to; this.f.v = 0; }
    }
    if (this.mode === 'fall') {
      // position tracks the slot directly, the drift is added when the sheet is shaped
      if (this.u < 0 || this.fresh) { this.x.x = s.x; this.y.x = s.y; this.r.x = this.lean; this.fresh = false; }
      spring(this.x, s.x, 7, dt); spring(this.y, s.y, 7, dt);
      if (this.u >= this.time) { this.mode = 'rest'; this.z.x = 0; this.z.v = 0; }
    } else if (this.mode === 'rest') {
      if (this.fresh) { this.x.x = s.x; this.y.x = s.y; this.r.x = this.lean; this.fresh = false; }
      spring(this.x, s.x, 9, dt); spring(this.y, s.y, 9, dt); spring(this.r, this.lean, 9, dt); spring(this.z, 0, 7, dt);
      spring(this.lx, this.x.v * .02, 13, dt, .4); spring(this.ly, this.y.v * .02, 13, dt, .4);
    } else if (this.mode === 'drag') {
      const gx = this.grab[0] * this.sc.x, gy = this.grab[1] * this.sc.x, c = Math.cos(this.r.x), n = Math.sin(this.r.x);
      spring(this.x, this.px - (gx * c - gy * n), 30, dt); spring(this.y, this.py - (gx * n + gy * c), 30, dt); spring(this.z, 1.1, 11, dt);
      spring(this.r, this.lean + clamp((gy * this.x.v - gx * this.y.v) * .022, -.5, .5) * (1 - this.f.x * .6), 9, dt, .45);
      spring(this.lx, clamp(this.x.v * .045, -.8, .8), 12, dt, .32); spring(this.ly, clamp(this.y.v * .045, -.8, .8), 12, dt, .32);
    } else if (this.mode === 'fling') {
      this.x.x += this.x.v * dt; this.y.x += this.y.v * dt; this.z.x += 1.6 * dt; this.r.x += this.rv * dt;
    }
    spring(this.hov, this.over && this.mode === 'rest' && !calm.matches ? 1 : 0, 9, dt);
    if (this.over) { spring(this.hx, this.over[0], 10, dt); spring(this.hy, this.over[1], 10, dt); }
  }
  get gone() {
    if (this.mode === 'gust') return this.u > 1.9;
    return this.mode === 'fling' && (Math.abs(this.x.x) > view.W / 2 + 4 || Math.abs(this.y.x) > view.H / 2 + 5);
  }
  get still() { return this.mode === 'rest' && this.sc.x === 1 && this.f.x === (framed ? 1 : 0) && [this.x, this.y, this.z, this.r, this.lx, this.ly, this.hov].every(q => Math.abs(q.v) < .002) && this.hov.x < .002 && Math.abs(this.z.x) < .002 && Math.abs(this.bed.x - BED(this.n)) < .0005; }
  draw(n) {
    let ox = this.x.x, oy = this.y.x, oz = this.z.x, rx = 0, ry = 0, rz = this.r.x, k = 0, e = [1, 0], piv = [0, 0];
    const u = this.u, floor = this.n === undefined ? this.bed.x = BED(n) : this.bed.x; this.n = n;
    if (this.mode === 'fall') {
      const q = clamp(u / this.time, 0, 1), left = 1 - q, amp = Math.pow(left, .75), a = u * 3.6 + this.seed;
      oz += view.D * .34 * Math.pow(left, 1.3);
      oy += view.H * .98 * Math.pow(left, 2) + .45 * amp * Math.cos(a * .8);
      ox += .85 * amp * Math.sin(a) + this.side * view.W * .1 * left * left;
      ry = -.72 * amp * Math.cos(a); rx = .5 * amp * Math.sin(a * .8 + .4); rz += this.spin * Math.pow(left, 1.4);
      k = .46 * amp * Math.sin(a + 1.1) + .14 * amp; const b = .5 + this.side; e = [Math.cos(b), Math.sin(b)];
    } else if (this.mode === 'gust') {
      const t = Math.max(0, u), r = Math.max(0, t - .14);
      const lift = Math.min(1, t * 3.2), ease = lift * lift * (3 - 2 * lift);
      piv = [W / 2 * (1 - Math.min(1, r * 2)), -.6]; // air gets under the left edge first, the right one drags
      ry = ease * .5 + r * r * 2.2; rx = -ease * .16 + r * .35 * Math.sin(this.seed); rz += r * r * .9 * Math.sin(this.seed * 3);
      k = .3 * Math.sin(Math.min(Math.PI, t * 5)) + .22 * Math.sin(r * 9 + this.seed) * Math.min(1, r * 3); e = [.93, .37];
      ox += 15 * r * r + r * 1.5; oy += 2.2 * r * r * Math.sin(this.seed) + r * .7; oz += r * r * 5.5;
    } else {
      const L = Math.hypot(this.lx.x, this.ly.x);
      if (L > .02) this.dir = [this.lx.x / L, this.ly.x / L];
      e = this.dir; piv = this.grab; const h = clamp(this.z.x, 0, 1.4);
      k = -(L * .55 + h * .1); ry = -this.lx.x * .55 * Math.min(1, h * 1.5 + .1); rx = this.ly.x * .55 * Math.min(1, h * 1.5 + .1);
      if (this.mode === 'fling') { ry += .4 * Math.sin(u * 8); rx += .3 * Math.sin(u * 6 + 1); k = .25 * Math.sin(u * 7 + 1); }
    }
    // a frame is stiff: no bend, and less rocking on the way down
    const f = clamp(this.f.x, 0, 1); k *= 1 - f; if (this.mode === 'fall') { rx *= 1 - f * .6; ry *= 1 - f * .6; }
    const [cx, sx, cy, sy, cz, sz] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)];
    const [ex, ey] = e, sc = this.sc.x, qx = piv[0] * sc, qy = piv[1] * sc, hv = this.hov.x, hx = this.hx.x, hy = this.hy.x, bent = Math.abs(k) > 1e-4, rise = .05 * f * sc, hl = hv * (1 - f);
    oz += hv * f * .16;
    if (f > 0) {
      // place the frame with the same turn as the poster, and lift it so no corner cuts into the table
      M.makeTranslation(ox, oy, 0).multiply(M2.makeRotationZ(rz)).multiply(M2.makeTranslation(qx, qy, 0)).multiply(M2.makeRotationFromEuler(E.set(rx, ry, 0, 'YXZ'))).multiply(M2.makeTranslation(-qx, -qy, 0)).multiply(M2.makeScale(sc, sc, sc));
      let low = 0; for (const a of [-1, 1]) for (const b of [-1, 1]) low = Math.min(low, oz + V.set(a * (W / 2 + FRAME), b * (H / 2 + FRAME), 0).applyMatrix4(M).z);
      oz -= low * f; M.premultiply(M2.makeTranslation(0, 0, oz + floor));
      const g = 1 + (1 - f) * .07; M.multiply(M2.makeTranslation(0, 0, (1 - f) * .8)).multiply(M2.makeScale(g, g, 1)); // frames settle on from above
    }
    const roll = hl > .001 && curl(hx, hy, hl);
    this.sheet.shape((x, y, o) => {
      let up = 0;
      x *= sc; y *= sc; let a = x - qx, b = y - qy, c = 0;
      if (bent) { const s = a * ex + b * ey, m = Math.sin(k * s) / k - s; a += ex * m; b += ey * m; c = (1 - Math.cos(k * s)) / k; }
      c += rise;
      if (roll) { const d = x / sc * roll.nx + y / sc * roll.ny - roll.fold; if (d > 0) { const t = Math.min(ROLL, d / CURL * ROLL), i = Math.min(ROLL - 1, t | 0), q = t - i, m = (roll.run[i] + (roll.run[i + 1] - roll.run[i]) * q - d) * sc; a += roll.nx * m; b += roll.ny * m; up = (roll.rise[i] + (roll.rise[i + 1] - roll.rise[i]) * q) * sc; c += up; } }
      let y1 = b * cx - c * sx, z1 = b * sx + c * cx, x1 = a * cy + z1 * sy; z1 = z1 * cy - a * sy;
      x1 += qx; y1 += qy;
      o[0] = ox + x1 * cz - y1 * sz; o[1] = oy + x1 * sz + y1 * cz;
      const z = oz + z1; o[2] = floor + (z > .0 ? z : z * .004); // the table pushes back
      if (up) { const g = 1 - up / (view.D - o[2] + up); o[0] *= g; o[1] = view.cy + (o[1] - view.cy) * g; } // the camera would swell a raised corner, which reads as stretching
    });
    const v = !this.away && !(this.mode === 'fall' && u < 0); this.sheet.front.visible = this.sheet.back.visible = v; this.sheet.dress(f, M, M.elements[14] - floor); this.sheet.order(n);
  }
}

/* ---------- arranging ---------- */
function layout() {
  const w = main.clientWidth, h = main.clientHeight, r = $('#table').getBoundingClientRect(), narrow = w < 700;
  const top = narrow ? 78 : 92, aw = w - (narrow ? 32 : Math.max(48, w * .06)), ah = r.height - top - (narrow ? 14 : 20), n = Math.max(1, table.length), gap = framed ? .56 : .22, edge = framed ? FRAME * 2 : 0;
  let best = { px: 0 };
  for (let rows = 1; rows <= n; rows++) {
    const cols = Math.ceil(n / rows), px = Math.min(aw / (cols * W + (cols - 1) * gap + edge), ah / (rows * H + (rows - 1) * gap + edge));
    if (px > best.px) best = { px, rows, cols };
  }
  // the camera height follows the biggest arrangement needed, the slots scale the scene around it
  view.px = view.px && !view.reset ? view.px : best.px; view.want = best.px; view.reset = false;
  view.w = w; view.h = h; view.mid = top + ah / 2;
  table.forEach((s, i) => {
    const row = Math.floor(i / best.cols), inRow = row === Math.ceil(n / best.cols) - 1 ? n - row * best.cols : best.cols, col = i % best.cols, rows = Math.ceil(n / best.cols);
    s.slot = { x: (col - (inRow - 1) / 2) * (W + gap), y: ((rows - 1) / 2 - row) * (H + gap) };
  });
  keys(); wake();
}
const scale = { x: 0, v: 0 };
function lens(dt) {
  if (!scale.x) scale.x = view.want; else spring(scale, view.want, 6, dt);
  const px = view.px = scale.x, c = st.camera; view.W = view.w / px; view.H = view.h / px;
  view.D = view.H / 2 / Math.tan(c.fov * Math.PI / 360); view.cy = (view.mid - view.h / 2) / px;
  c.aspect = view.w / view.h; c.position.set(0, view.cy, view.D); c.near = view.D * .05; c.far = view.D * 2; c.updateProjectionMatrix();
  st.reach(Math.max(12, view.W + 4), Math.max(10, view.H + 4));
}
function keys() {
  const el = $('#keys'), px = view.want, live = table.map(s => s);
  while (el.children.length > live.length) el.lastChild.remove();
  while (el.children.length < live.length) { const b = document.createElement('button'); el.append(b); }
  [...el.children].forEach((b, i) => {
    const s = live[i]; b.setAttribute('aria-label', `${LABEL[s.id]}. Enter shows it large, arrow keys move it, Delete takes it off.`); b.onclick = () => { stop(); zoom(s); };
    b.style.width = W * px + 'px'; b.style.height = H * px + 'px';
    b.style.transform = `translate(${view.w / 2 + (s.slot.x - W / 2) * px}px,${view.mid - (s.slot.y + H / 2) * px}px)`;
    b.onkeydown = e => {
      const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
      if (d) { e.preventDefault(); const j = i + d; if (j < 0 || j >= table.length) return; stop(); table.splice(i, 1); table.splice(j, 0, s); layout(); tell(); el.children[j].focus(); }
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); stop(); off(s, 7, 3); (el.children[Math.min(i, table.length - 1)] || $('#next')).focus(); }
    };
  });
}
function tell() {
  const ids = table.map(s => s.id); if (st?.lost) stills(ids);
  $('#hint').textContent = !ids.length ? 'Pick a word below to start.' : ids.length >= MAX ? `The ${framed ? 'wall' : 'table'} is full. Flick a ${framed ? 'poster' : 'sheet'} off to make room.` : HINT; $('#hint').classList.toggle('how', $('#hint').textContent === HINT);
  if (!playing) { $('#say').textContent = ids.length ? say(ids) : `The ${framed ? 'wall' : 'table'} is empty.`; try { history.replaceState(null, '', ids.length ? '#' + ids.join('-') : location.pathname); } catch {} }
}
function retire(s) { if (calm.matches) s.sheet.dispose(); else leaving.push(s); }
function gust() {
  const w = Math.max(1, view.W); table.forEach(s => { s.go('gust', (s.slot.x / w + .5) * .32 + Math.random() * .05); retire(s); }); table = [];
}
function off(s, vx, vy) {
  table = table.filter(q => q !== s); s.go('fling'); s.x.v = vx; s.y.v = vy; s.z.x = Math.max(s.z.x, .3); s.rv = clamp(-vx * .12, -2.500, 2.5); retire(s); layout(); tell();
}
async function lay(ids, { blow = true } = {}) {
  const my = ++job;
  if (!st) { flat(ids); return; }
  try {
    if (st.lost) { await back; if (my !== job) return; }
    const tex = await Promise.all(ids.map(id => posters.load(id))); if (my !== job) return;
    const hadAny = table.length > 0; if (blow) gust();
    ids.forEach((id, i) => table.push(new Loose(id, new Sheet(st.scene, posters, id, tex[i], 24, 32), (blow && hadAny ? .3 : 0) + i * .27)));
    layout(); tell(); if (!shown) { shown = true; lens(0); frame(performance.now(), true); document.documentElement.classList.add('gl'); hintOnce(); }
  } catch (e) { console.warn(e); }
}
function flat(ids) {
  table = ids.map(id => ({ id, slot: {} }));
  stills(ids); tell();
}
function stills(ids) { $('.still').replaceChildren(...ids.map(w => Object.assign(new Image(), { src: `p/${w}.webp`, alt: LABEL[w] }))); }
// A phrase waits for 60 others before it can come round again, and phrases share few words with the last ones shown.
// Whatever is on the table counts as shown too: the opening phrase, a shared link, or one the visitor made.
let said = [];
const text = p => p.map(w => LABEL[w]).join(' ');
function remember(p) { said.push(text(p)); said = said.slice(-61); recent.push(...p); recent = recent.slice(-16); }
function another() {
  const now = table.map(s => s.id), src = Math.random() < .3 ? PAIRS : PHRASES; if (now.length && said.at(-1) !== text(now)) remember(now);
  const fresh = q => !said.includes(text(q)) && q.filter(w => recent.includes(w) || now.includes(w)).length <= q.length / 3;
  const left = src.filter(fresh), from = left.length ? left : src.filter(q => !said.includes(text(q))), p = from[Math.random() * from.length | 0];
  remember(p); lay(p);
}
function stop() { if (playing) setPlay(false); }
function setPlay(v) { playing = v; $('#play').textContent = v ? 'Pause' : 'Play'; if (v) nextAt = performance.now() + 400; }

/* ---------- hands ---------- */
// A quick click shows a poster large. Holding it, or pulling it, picks it up.
let drag = null, press = null;
const at = (e, z = 0) => { const r = canvas.getBoundingClientRect(), f = (view.D - z) / view.D; return [((e.clientX - r.left) - view.w / 2) / view.px * f, -((e.clientY - r.top) - view.h / 2) / view.px * f + view.cy]; };
const find = p => { for (let i = table.length - 1; i >= 0; i--) { const s = table[i]; if (s.mode !== 'fall' && Math.abs(p[0] - s.x.x) < W / 2 && Math.abs(p[1] - s.y.x) < H / 2) return s; } };
const trayTop = () => $('.tray').getBoundingClientRect().top;
const lifting = on => main.classList.toggle('lifting', on); // a held sheet passes over the tray, not under it
function hold(s, e, more) {
  s.mode = 'drag'; s.over = null; [s.px, s.py] = at(e, 1.1);
  drag = { s, id: e.pointerId, x: e.clientX, y: e.clientY, now: { clientX: e.clientX, clientY: e.clientY }, hist: [[e.timeStamp, e.clientX, e.clientY]], ...more }; lifting(true); wake();
}
function carry(e) {
  const s = drag.s; drag.now = { clientX: e.clientX, clientY: e.clientY }; [s.px, s.py] = at(e, 1.1); wake();
  drag.hist.push([e.timeStamp, e.clientX, e.clientY]); while (drag.hist.length > 2 && e.timeStamp - drag.hist[0][0] > 200) drag.hist.shift();
  const i = table.indexOf(s), above = e.clientY < trayTop();
  if (!above) { if (i >= 0) { table.splice(i, 1); layout(); } return; } // over the tray: the others close up
  if (i < 0) {
    if (table.length >= MAX) return;
    const d = table.map(q => Math.hypot(q.slot.x - s.px, q.slot.y - s.py)), k = d.indexOf(Math.min(...d));
    table.splice(k < 0 ? 0 : k + (s.px > table[k].slot.x ? 1 : 0), 0, s); layout(); return;
  }
  // others make room as you pass over them
  const near = table.map(q => Math.hypot(q.slot.x - s.x.x, q.slot.y - s.y.x)), j = near.indexOf(Math.min(...near));
  if (j !== i && near[j] < near[i] - .6) { table.splice(i, 1); table.splice(j, 0, s); layout(); }
}
// Was that a throw? Hands slow down or pause a touch before they let go, so this takes the fastest moment just before
// release, not the average. Setting a poster down is different: the hand has almost stopped by its last movement.
function toss(hist, e) {
  const h = hist.slice(), z = h.at(-1); if (Math.hypot(e.clientX - z[1], e.clientY - z[2]) > (e.timeStamp - z[0] < 25 ? 1 : 12)) h.push([e.timeStamp, e.clientX, e.clientY]);
  const end = h.at(-1); if (h.length < 2 || e.timeStamp - end[0] > 130) return { v: 0, x: 0, y: 0 };
  const speed = (j, span) => { let i = j - 1; while (i > 0 && h[j][0] - h[i][0] < span) i--; const dt = Math.max(.012, (h[j][0] - h[i][0]) / 1000), x = (h[j][1] - h[i][1]) / dt, y = (h[j][2] - h[i][2]) / dt; return { v: Math.hypot(x, y), x, y }; };
  let best = { v: 0, x: 0, y: 0 }; for (let j = h.length - 1; j > 0 && end[0] - h[j][0] <= 80; j--) { const q = speed(j, 32); if (q.v > best.v) best = q; }
  return speed(h.length - 1, 20).v < best.v * .25 ? { v: 0, x: 0, y: 0 } : best;
}
function drop(e) {
  const { s, hist, tray } = drag; drag = null; lifting(false); canvas.style.cursor = '';
  if (!table.includes(s)) { off(s, 0, -view.H * 1.3); return; } // let go over the tray: it slides back in
  const r = canvas.getBoundingClientRect(), go = toss(hist, e), need = clamp(view.w * .5, 420, 720); // screen pixels a second
  const x = view.w / 2 + s.x.x * view.px, y = view.h / 2 - (s.y.x - view.cy) * view.px, px = e.clientX - r.left, py = e.clientY - r.top; // the poster's middle, and the hand
  const side = x < 0 || px < 16 ? [-1, 0] : x > view.w || px > view.w - 16 ? [1, 0] : y < 0 || py < 16 ? [0, 1] : null; // carried to the edge
  const cx = x + go.x * .3, cy = y + go.y * .3, leaving = go.v > need * .5 && (cx < 0 || cx > view.w || cy < 0 || cy > view.h); // a gentler throw that would still carry it off
  // a quick toss out of the tray should land, only sheets already on the table can be thrown off
  if (!tray && e.type === 'pointerup' && (go.v > need || leaving || side)) {
    const [dx, dy] = go.v > need || leaving ? [go.x / go.v, -go.y / go.v] : side, k = clamp(go.v / view.px, view.W * 1.1, view.W * 1.9); off(s, dx * k, dy * k);
  } else { s.mode = 'rest'; layout(); tell(); }
}
// The plus at the corner of the poster under the pointer: the hand says it can be picked up, the plus that it opens large.
const plus = $('#plus'); let plusOn = null, plusAt = [0, 0];
function mark() {
  const s = drag || press || document.querySelector('dialog[open]') ? null : table.find(q => q.over && q.mode === 'rest' && !q.away) || null;
  if (s !== plusOn) { if (s && plusOn) { plus.className = ''; plus.offsetWidth; } plusOn = s; plus.className = s ? 'on' : 'off'; }
  if (!s) return; const o = spot(s), k = framed ? 1 + FRAME * 2 / W : 1, a = o.w / 2 * k - 7, b = -(o.w * H / W / 2 + (framed ? FRAME * view.px : 0)) + 7, c = Math.cos(o.turn), n = Math.sin(o.turn);
  plusAt = [o.x + a * c - b * n, o.y + a * n + b * c]; const r = main.getBoundingClientRect(); plus.style.transform = `translate(${plusAt[0] - r.left}px,${plusAt[1] - r.top}px)`;
}
const under = e => find(at(e)) || (plusOn && Math.hypot(e.clientX - plusAt[0], e.clientY - plusAt[1]) < 19 ? plusOn : undefined);
// Phones have no cursor to explain this, so say it once.
const tip = $('#tip'); let tipped = false;
function hintOnce() {
  if (tipped || !st || !matchMedia('(hover: none)').matches) return; tipped = true;
  try { if (localStorage.getItem('swc-tip')) return; } catch {}
  setTimeout(() => { tip.hidden = false; tip.offsetWidth; tip.classList.add('on'); try { localStorage.setItem('swc-tip', '1'); } catch {} setTimeout(untip, 5500); }, 2600);
}
const untip = () => { tip.classList.remove('on'); setTimeout(() => { tip.hidden = true; }, 450); };
canvas.addEventListener('pointerdown', e => {
  if (drag || press || e.button) return; const s = under(e); if (!s) return; stop(); if (tip.classList.contains('on')) untip();
  press = { s, e, last: e, id: e.pointerId, timer: setTimeout(grab, 190) }; canvas.setPointerCapture(e.pointerId); wake();
});
function grab() {
  const { s, e, last, timer } = press; clearTimeout(timer); press = null; if (!table.includes(s)) return;
  const p = at(e), c = Math.cos(-s.r.x), n = Math.sin(-s.r.x), dx = p[0] - s.x.x, dy = p[1] - s.y.x;
  s.grab = [dx * c - dy * n, dx * n + dy * c]; hold(s, e); canvas.style.cursor = 'grabbing'; if (last !== e) carry(last);
}
// The poster's place on screen, for the large view to grow from and return to.
const spot = s => { const r = canvas.getBoundingClientRect(); return { x: r.left + view.w / 2 + s.x.x * view.px, y: r.top + view.h / 2 - (s.y.x - view.cy) * view.px, w: W * view.px * (framed ? view.D / (view.D - .12) : 1), turn: -s.r.x }; };
const zoom = s => { s.over = null; canvas.style.cursor = ''; enlarge({ id: s.id, label: LABEL[s.id], where: () => spot(s), hide: () => { s.away = true; wake(); }, show: () => { s.away = false; wake(); } }); };
$('.still').onclick = e => { const g = e.target.closest('img'), i = [...$('.still').children].indexOf(g); if (!g) return; stop(); const id = table[i]?.id ?? g.src.match(/([^/]+)\.webp/)[1];
  enlarge({ id, label: LABEL[id], where: () => { const r = g.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, turn: 0 }; }, hide: () => { g.style.visibility = 'hidden'; }, show: () => { g.style.visibility = ''; } }); };
canvas.addEventListener('pointermove', e => {
  if (press) { if (e.pointerId === press.id) { press.last = e; if (Math.hypot(e.clientX - press.e.clientX, e.clientY - press.e.clientY) > (e.pointerType === 'mouse' ? 5 : 9)) grab(); } return; }
  if (drag) { if (e.pointerId === drag.id) carry(e); return; }
  if (e.pointerType !== 'mouse') return; const p = at(e), h = under(e);
  table.forEach(s => { const o = s === h ? [p[0] > s.x.x ? 1 : -1, p[1] > s.y.x ? 1 : -1] : null; if (!!o !== !!s.over || (o && (o[0] !== s.over[0] || o[1] !== s.over[1]))) { s.over = o; wake(); } });
  canvas.style.cursor = h ? 'grab' : '';
});
const end = e => { if (press && e.pointerId === press.id) { const { s, timer, e: from } = press;
    // a throw so quick that the hand is gone before the poster was picked up is still a throw, not a click
    if (e.type === 'pointerup' && table.includes(s) && Math.hypot(e.clientX - from.clientX, e.clientY - from.clientY) > (e.pointerType === 'mouse' ? 5 : 9)) { grab(); drop(e); return; }
    clearTimeout(timer); press = null; if (e.type === 'pointerup' && table.includes(s)) zoom(s); return; } if (drag && e.pointerId === drag.id) drop(e); };
canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
canvas.addEventListener('pointerleave', () => { table.forEach(s => s.over = null); wake(); });

/* ---------- controls ---------- */
$('#tray').innerHTML = WORDS.map(([id, l], i) => `<button data-w="${id}"><i role="img" aria-label="${l}${id.endsWith('pride') ? ' in rainbow colours' : ''}" style="background-position:${i % 10 / 9 * 100}% ${(i / 10 | 0) / 7 * 100}%"></i></button>`).join('');
// Click drops a word in. Dragging lifts the sheet out of the tray under the pointer.
// On touch, sideways still scrolls the tray and pulling up lifts the sheet.
const trayEl = $('#tray'); let pull = null, dragged = false;
trayEl.addEventListener('pointerdown', e => {
  dragged = false; const b = e.target.closest('[data-w]'); if (!b || e.button || !e.isPrimary || drag || !st) return;
  pull = { b, word: b.dataset.w, id: e.pointerId, x: e.clientX, y: e.clientY }; b.setPointerCapture(e.pointerId); posters.load(pull.word).catch(() => {});
});
trayEl.addEventListener('pointermove', e => {
  if (!pull || e.pointerId !== pull.id) return; pull.last = e;
  if (pull.lifted) { if (drag?.id === e.pointerId) carry(e); return; }
  if (Math.hypot(e.clientX - pull.x, e.clientY - pull.y) < 7) return;
  const g = pull; g.lifted = dragged = true; trayEl.classList.add('held');
  if (playing) { stop(); job++; }
  if (table.length >= MAX) tell();
  const box = g.b.getBoundingClientRect();
  posters.load(g.word).then(tex => {
    if (pull !== g) return;           // already let go
    const s = new Loose(g.word, new Sheet(st.scene, posters, g.word, tex, 24, 32)), p = at(g.last, 1.1);
    s.fresh = false; s.sc.x = box.width / view.px / W; s.r.x = s.lean;
    s.grab = [((g.x - box.left) / box.width - .5) * W, (.5 - (g.y - box.top) / box.height) * H];
    s.x.x = p[0] - s.grab[0] * s.sc.x; s.y.x = p[1] - s.grab[1] * s.sc.x; s.z.x = .4;
    hold(s, g.last, { tray: true }); carry(g.last);
  }).catch(err => console.warn(err));
});
const letGo = e => {
  if (!pull || e.pointerId !== pull.id) return; const g = pull; pull = null; trayEl.classList.remove('held');
  if (drag?.id === e.pointerId) drop(e);
  else if (g.lifted && e.type === 'pointerup' && e.clientY < trayTop() && table.length < MAX) lay([g.word], { blow: false }); // poster was still loading
};
trayEl.addEventListener('pointerup', letGo); trayEl.addEventListener('pointercancel', letGo);
let queue = Promise.resolve();
$('#tray').onclick = e => { if (dragged) { dragged = false; return; } const b = e.target.closest('[data-w]'); if (!b) return; const fresh = playing; stop();
  queue = queue.then(() => { if (!fresh && table.length >= MAX) { tell(); return; } return !st ? flat((fresh ? [] : table.map(s => s.id)).concat(b.dataset.w)) : lay([b.dataset.w], { blow: fresh }); }); };
$('#tray').addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); $('#tray').scrollLeft += e.deltaY; } }, { passive: false });
const roll = d => $('#tray').scrollBy({ left: d * $('#tray').clientWidth * .8, behavior: calm.matches ? 'auto' : 'smooth' });
$('#tl').onclick = () => roll(-1); $('#tr').onclick = () => roll(1);
$('#play').onclick = () => setPlay(!playing);
$('#next').onclick = () => { stop(); another(); };
$('#clear').onclick = () => { stop(); job++; if (st) { gust(); layout(); tell(); } else flat([]); };
// About is one more sheet: black paper that drops onto the table, then slides back off the way it came.
const about = $('#about'); let going = false;
const moveAbout = (frames, opt) => about.animate(calm.matches ? [{ opacity: going ? 1 : 0 }, { opacity: going ? 0 : 1 }] : frames, { fill: 'both', ...opt, ...(calm.matches ? { duration: 160, easing: 'ease' } : {}) });
const shade = (from, to, duration) => about.animate([{ opacity: from }, { opacity: to }], { pseudoElement: '::backdrop', duration, easing: 'ease', fill: 'both' });
$('#info').onclick = () => {
  going = false; about.showModal(); about.focus(); shade(0, 1, 420);
  // one curve all the way down: it slows as it falls, rocks just past straight, and settles
  moveAbout(Array.from({ length: 61 }, (_, i) => {
    const t = i / 60, e = 1 - t, y = e ** 3, rock = e ** 2.3 * Math.cos(Math.PI * 1.15 * t);
    return { transform: `perspective(1500px) translate(${(-7 * y).toFixed(3)}vw,${(-105 * y).toFixed(3)}vh) rotateX(${(46 * rock).toFixed(3)}deg) rotate(${(-13 * rock).toFixed(3)}deg) scale(${(1 + .16 * e ** 2.2).toFixed(5)})` };
  }), { duration: 920, easing: 'linear' });
  if (!calm.matches) about.querySelectorAll('p span, div').forEach((l, i) => l.animate([{ opacity: 0, transform: 'translateY(.42em)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 500 + i * 75, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'backwards' }));
};
const leaveAbout = () => {
  if (going || !about.open) return; going = true; shade(1, 0, 520);
  // the landing in reverse: it tips and swings as it lifts, then goes back up to the left. One curve, so nothing stops midway.
  moveAbout(Array.from({ length: 25 }, (_, i) => {
    const t = i / 24, up = t ** 2.5, tip = t ** 1.35, sway = Math.sin(Math.PI * t) * t;
    return { transform: `perspective(1500px) translate(${(2.4 * sway - 8 * up).toFixed(3)}vw,${(-112 * up).toFixed(3)}vh) rotateX(${(40 * tip).toFixed(2)}deg) rotateY(${(-9 * sway).toFixed(2)}deg) rotate(${(-13 * tip).toFixed(2)}deg) scale(${(1 + .13 * tip).toFixed(4)})` };
  }), { duration: 640, easing: 'linear' }).finished.then(() => about.close(), () => {});
};
about.addEventListener('close', () => { going = false; about.getAnimations({ subtree: true }).forEach(a => a.cancel()); });
about.addEventListener('cancel', e => { e.preventDefault(); leaveAbout(); });
$('#close').onclick = leaveAbout; about.onclick = e => { if (e.target === about) leaveAbout(); };
addEventListener('keydown', e => { if (e.key === ' ' && !e.target.closest?.('button,a,dialog')) { e.preventDefault(); setPlay(!playing); } });

/* ---------- run ---------- */
let was = 0;
function wake() { awake = true; }
function tick(dt) {
  const top = drag?.s, loose = top && !table.includes(top) ? top : null; if (top) [top.px, top.py] = at(drag.now, 1.1);
  for (let i = 0; i < 2; i++) { table.forEach(s => s.step(dt / 2)); leaving.forEach(s => s.step(dt / 2)); loose?.step(dt / 2); }
  lens(dt); leaving = leaving.filter(s => { if (s.gone) { s.sheet.dispose(); return false; } return true; });
  loose?.draw(14); table.forEach((s, i) => s.draw(s === top ? 14 : i)); leaving.forEach((s, i) => s.draw(7 + i));
  const all = table.concat(leaving); if (all.length) st.settle(clamp(all.reduce((n, s) => n + s.f.x, 0) / all.length, 0, 1));
  st.renderer.render(st.scene, st.camera); mark();
  awake = !!leaving.length || !!drag || table.some(s => !s.still) || Math.abs(scale.v) > .01 || Math.abs(scale.x - view.want) > .05;
}
function frame(now, once) {
  if (!once) requestAnimationFrame(frame);
  if ((paused && !once) || st.lost) { was = now; return; }
  const dt = Math.min(.033, Math.max(0, (now - was) / 1000)); was = now; if (awake && shown) tick(dt);
  if (playing && shown && now > nextAt && !document.hidden && !document.querySelector('dialog[open]')) { nextAt = now + 5600; if (started) another(); started = true; }
}
let paused = false, started = false, back = Promise.resolve(), revived = () => {};
try { st = studio($('#c canvas'), { shadow: .3, dir: [-2.6, 4.6, 9.5] }); posters = new Posters(st.renderer);
  st.onlost = () => { back = new Promise(ok => { revived = ok; }); drag = null; pull = null; if (press) clearTimeout(press.timer); press = null; lifting(false); table.forEach(s => { if (s.mode === 'drag') s.mode = 'rest'; }); stills(table.map(s => s.id)); document.documentElement.classList.remove('gl'); };
  st.onback = () => { posters.r = st.renderer; size(); if (shown) document.documentElement.classList.add('gl'); revived(); wake(); };
} catch (e) { st = null; console.warn('Showing flat posters, WebGL is not available.'); }
const link = location.hash.slice(1).split('-'), linked = link.length <= MAX && link.every(w => w in LABEL);
if (linked) playing = false;
document.documentElement.classList.toggle('framed', framed); document.querySelectorAll('[data-frame]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.frame === '1') === framed)));
setPlay(playing);
setTimeout(() => document.documentElement.classList.add('settled'), 7000);
const size = () => { if (st) st.renderer.setSize(main.clientWidth, main.clientHeight, false); layout(); if (st && !st.lost && shown && !paused) tick(0); };
new ResizeObserver(size).observe(main); size();
lay(linked ? link : ['make', 'something', 'beautifulpride'], { blow: false });
if (st) requestAnimationFrame(frame); else setInterval(() => { if (playing && !document.hidden) another(); }, 4500);
function setFramed(v, save = true) {
  framed = v; document.documentElement.classList.toggle('framed', v);
  document.querySelectorAll('[data-frame]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.frame === '1') === v)));
  if (save) try { localStorage.setItem('swc-framed', v ? '1' : '0'); } catch {}
  if (st) table.forEach((s, i) => { s.wait = i * .08; }); layout(); tell();
}
document.querySelectorAll('[data-frame]').forEach(b => b.onclick = () => { if ((b.dataset.frame === '1') !== framed) setFramed(b.dataset.frame === '1'); });
// The Inspiration wall sends a photo's words here.
addEventListener('lay-phrase', e => { stop(); lay(e.detail); });
window.swc = { st, tick, another, lay, setPlay, pause: () => { paused = true; }, table: () => table, leaving: () => leaving };
