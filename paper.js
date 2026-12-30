// Shared paper kit: loads posters as textures and builds sheets whose shape
// is computed per vertex, so light and shadow follow every bend.
import * as THREE from './three.js?v=4';
export { THREE };

export const W = 3, H = 4;

// Real shadows are sharp where the paper touches the table and soften as it is lifted. First look for what
// blocks the light and how far away it is, then blur by that much: 28 points in a spiral, turned a little at
// each pixel so the soft edge has no steps. Pixels fully lit or fully covered stop after the first look.
// As a sheet comes down its shadow fades out over the last bit of height instead of switching off, and one from
// high up is paler. shadowRadius carries map size per world unit (see reach), shadowBias the height where it ends (see settle).
const chunk = THREE.ShaderChunk, PCF = '#if defined( SHADOWMAP_TYPE_PCF )', NEXT = '#elif defined( SHADOWMAP_TYPE_PCF_SOFT )', from = chunk.shadowmap_pars_fragment.indexOf(PCF), upto = chunk.shadowmap_pars_fragment.indexOf(NEXT);
const spiral = (n, far, line) => Array.from({ length: n }, (_, i) => { const a = i * 2.39996, q = far((i + .5) / n); return line(`shadowCoord.xy + spin * vec2( ${(q * Math.cos(a)).toFixed(4)}, ${(q * Math.sin(a)).toFixed(4)} )`); }).join('\n');
if (from > 0 && upto > from) chunk.shadowmap_pars_fragment = chunk.shadowmap_pars_fragment.slice(0, from + PCF.length) + `
  float turn = 6.2832 * fract( 52.9829 * fract( dot( floor( gl_FragCoord.xy ), vec2( .06711, .00584 ) ) ) ), gap = 0., hits = 0., d;
  mat2 spin = mat2( cos( turn ), sin( turn ), - sin( turn ), cos( turn ) ) * shadowRadius;
  ${spiral(12, v => .26 * Math.sqrt(v), at => `d = shadowCoord.z - unpackRGBAToDepth( texture2D( shadowMap, ${at} ) ); if ( d > 0. ) { gap += d; hits += 1.; }`)}
  if ( hits > 0. ) {
    float low = - shadowBias * 49., high = gap / hits * 49., soft = min( .024 + .066 * ( high + low ), .2 ); shadow = 0.;
    float ink = smoothstep( 0., .1 + ( low - .039 ) * 21., high ) * ( 1. - .55 * smoothstep( .8, 4.5, high ) );
    if ( hits < 12. || soft > .12 ) {
      spin *= soft;
      ${spiral(28, v => Math.sqrt(-2 * Math.log(1 - v * .95)), at => `shadow += texture2DCompare( shadowMap, ${at}, shadowCoord.z );`)}
      shadow /= 28.;
    }
    shadow = mix( 1., shadow, ink );
  }
` + chunk.shadowmap_pars_fragment.slice(upto);

export class Posters {
  constructor(renderer, base = 'p/') {
    this.r = renderer; this.base = base; this.map = new Map();
    this.max = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  }
  load(id) {
    const hit = this.map.get(id);
    if (hit) { hit.asked = performance.now(); this.map.delete(id); this.map.set(id, hit); return hit.ready; }
    const e = { tex: null, uses: 0, asked: performance.now() };
    e.ready = fetch(`${this.base}${id}.webp`)
      .then(r => { if (!r.ok) throw new Error(`${id}: ${r.status}`); return r.blob(); })
      .then(b => createImageBitmap(b, { imageOrientation: 'flipY' }))
      .then(img => {
        const t = new THREE.Texture(img);
        t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = this.max;
        t.needsUpdate = true; this.r.initTexture(t); e.tex = t; this.trim(e.asked); return t;
      })
      .catch(err => { this.map.delete(id); throw err; });
    this.map.set(id, e);
    return e.ready;
  }
  hold(id, n) { const e = this.map.get(id); if (e) e.uses += n; }
  // Keep about 12 posters on the graphics card. A phrase asks for all its posters at once, so one asked for alongside
  // a poster that is still on its way, or has only just arrived, is waiting for the rest and must stay.
  trim(just) {
    const busy = [just, ...[...this.map.values()].filter(e => !e.tex).map(e => e.asked)];
    for (const [id, e] of this.map) {
      if (this.map.size <= 12) break;
      if (e.uses < 1 && e.tex && performance.now() - e.asked > 4000 && !busy.some(t => Math.abs(t - e.asked) < 60)) { e.tex.dispose(); e.tex.image.close?.(); this.map.delete(id); }
    }
  }
}

// A thin black picture frame, FRAME wide and standing a little proud of the poster.
export const FRAME = .062;
let frameGeo;
function frameGeometry() {
  if (frameGeo) return frameGeo;
  const box = (s, w, h) => s.moveTo(-w, -h).lineTo(w, -h).lineTo(w, h).lineTo(-w, h).closePath(), b = .012;
  const s = box(new THREE.Shape(), W / 2 + FRAME - b, H / 2 + FRAME - b); s.holes.push(box(new THREE.Path(), W / 2 - .015 + b, H / 2 - .015 + b));
  const g = frameGeo = new THREE.ExtrudeGeometry(s, { depth: .12 - b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2 });
  // Folded away, the frame is a hairline on the poster's edge. Switching to Framed grows it out from there, solid the
  // whole time, so there is never a gap, a see-through frame or a shadow that has to switch on.
  const p = g.attributes.position, a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { a[i * 3] = Math.sign(p.getX(i)) * W / 2; a[i * 3 + 1] = Math.sign(p.getY(i)) * H / 2; a[i * 3 + 2] = .006; }
  g.morphAttributes.position = [new THREE.BufferAttribute(a, 3)];
  return g;
}
// The soft shadow the frame drops onto the poster. The light comes from the upper left, so it
// is deepest under the top edge, then the left, with a faint line along the other two.
let castTex;
function castShadow() {
  if (castTex) return castTex;
  const w = 384, h = 512, px = new Uint8Array(w * h * 4), fall = (d, reach, depth) => { const t = Math.max(0, 1 - d / reach); return depth * t * t * (3 - 2 * t); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const l = (x + .5) / w * W, b = (y + .5) / h * H, r = W - l, t = H - b;
    const lit = (1 - fall(t, .2, .36)) * (1 - fall(l, .14, .28)) * (1 - fall(r, .05, .1)) * (1 - fall(b, .05, .1));
    px[(y * w + x) * 4 + 3] = Math.round((1 - lit) * 255);
  }
  castTex = new THREE.DataTexture(px, w, h); castTex.minFilter = castTex.magFilter = THREE.LinearFilter; castTex.needsUpdate = true;
  return castTex;
}
let castGeo;
// The soft shadow a hanging frame drops onto the wall, down and to the right.
const DROP_W = W + FRAME * 2 + .9, DROP_H = H + FRAME * 2 + .9;
let dropTex, dropGeo;
function dropShadow() {
  if (dropTex) return dropTex;
  const w = 192, h = 256, px = new Uint8Array(w * h * 4), edge = (d, r) => { const t = Math.min(1, Math.max(0, d / r)); return t * t * (3 - 2 * t); };
  const at = (x, y, dx, dy, r) => edge(W / 2 + FRAME + r / 2 - Math.abs(x - dx), r) * edge(H / 2 + FRAME + r / 2 - Math.abs(y - dy), r);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = ((i + .5) / w - .5) * DROP_W, y = ((j + .5) / h - .5) * DROP_H;
    px[(j * w + i) * 4 + 3] = Math.round((1 - (1 - .3 * at(x, y, .035, -.06, .14)) * (1 - .26 * at(x, y, .1, -.16, .4))) * 255);
  }
  dropTex = new THREE.DataTexture(px, w, h); dropTex.minFilter = dropTex.magFilter = THREE.LinearFilter; dropTex.needsUpdate = true;
  return dropTex;
}
const soft = v => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
const PAPER_BACK = new THREE.Color(0xf6f4ec), BOARD = new THREE.Color(0x3b332b);

export class Sheet {
  constructor(scene, posters, id, tex, nx = 30, ny = 40) {
    this.id = id; this.scene = scene; this.posters = posters; posters.hold(id, 1);
    const g = this.geo = new THREE.PlaneGeometry(W, H, nx, ny);
    this.rest = g.attributes.position.array.slice();
    g.attributes.position.setUsage(THREE.DynamicDrawUsage);
    g.attributes.normal.setUsage(THREE.DynamicDrawUsage);
    this.front = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: tex, shadowSide: THREE.DoubleSide }));
    this.back = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0xf6f4ec, side: THREE.BackSide }));
    this.front.castShadow = this.front.receiveShadow = this.back.receiveShadow = true;
    this.front.frustumCulled = this.back.frustumCulled = false;
    scene.add(this.front, this.back);
  }
  // fn(x, y, out) writes the bent position of the resting point (x, y)
  shape(fn) {
    const a = this.geo.attributes.position.array, r = this.rest, o = [0, 0, 0];
    for (let i = 0; i < r.length; i += 3) { fn(r[i], r[i + 1], o); a[i] = o[0]; a[i + 1] = o[1]; a[i + 2] = o[2]; }
    this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals();
  }
  // amount: 0 is a loose sheet, 1 is fully framed. matrix places the frame with the poster,
  // lift is how far it is off the wall.
  dress(amount, matrix, lift = 0) {
    if (amount < .004) { if (this.frame) this.frame.visible = this.drop.visible = false; this.back.material.color.copy(PAPER_BACK); return; }
    if (!this.frame) {
      this.frame = new THREE.Mesh(frameGeometry(), new THREE.MeshLambertMaterial({ color: 0x1b1815 }));
      this.frame.matrixAutoUpdate = false; this.frame.castShadow = this.frame.receiveShadow = true; this.frame.frustumCulled = false;
      this.cast = new THREE.Mesh(castGeo ||= new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: castShadow(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
      this.cast.frustumCulled = false; this.frame.add(this.cast);
      this.drop = new THREE.Mesh(dropGeo ||= new THREE.PlaneGeometry(DROP_W, DROP_H), new THREE.MeshBasicMaterial({ map: dropShadow(), color: 0x2a1c10, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
      this.drop.renderOrder = .5; this.drop.frustumCulled = false; this.drop.matrixAutoUpdate = false; this.scene.add(this.frame, this.drop);
    }
    // the painted shadow lies on the wall and stays flat there however the frame tips
    const a = matrix.elements, s = Math.hypot(a[0], a[1], a[2]), t = Math.atan2(a[1], a[0]), c = Math.cos(t) * s, n = Math.sin(t) * s;
    this.drop.matrix.set(c, -n, 0, a[12], n, c, 0, a[13], 0, 0, s, .004, 0, 0, 0, 1); this.drop.matrixWorldNeedsUpdate = true;
    this.frame.visible = this.drop.visible = this.front.visible; this.frame.matrix.copy(matrix); this.frame.matrixWorldNeedsUpdate = true;
    this.frame.morphTargetInfluences[0] = 1 - amount; this.cast.position.z = .006 + .05 * amount;
    // hanging flat it uses the painted shadow, lifted off the wall it throws a real one, and one fades into the other
    this.drop.material.opacity = amount * (1 - soft((lift - .05) / .55)); this.cast.material.opacity = soft(amount);
    this.back.material.color.copy(PAPER_BACK).lerp(BOARD, amount);
  }
  order(n) { this.front.renderOrder = this.back.renderOrder = n; if (this.frame) { this.frame.renderOrder = n; this.cast.renderOrder = n + .5; } }
  dispose() {
    if (this.frame) { this.scene.remove(this.frame, this.drop); this.frame.material.dispose(); this.cast.material.dispose(); this.drop.material.dispose(); }
    this.scene.remove(this.front, this.back); this.geo.dispose();
    this.front.material.dispose(); this.back.material.dispose(); this.posters.hold(this.id, -1);
  }
}

export function studio(canvas, { shadow = .3, dir = [-3.2, 6, 8.5] } = {}) {
  const st = { lost: false, onlost() {}, onback() {} };
  const start = c => {
    const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    c.addEventListener('webglcontextlost', () => { if (st.canvas === c && !st.lost) { st.lost = true; st.onlost(); revive(0); } });
    st.canvas = c; st.renderer = r;
  };
  // If the browser drops the graphics context, carry on with a new canvas. The scene itself lives in memory.
  const revive = n => setTimeout(() => {
    const old = st.canvas, c = old.cloneNode(false);
    try { start(c); if (st.renderer.getContext().isContextLost()) throw new Error('still lost'); }
    catch { st.canvas = old; if (n < 5) revive(n + 1); return; }
    old.replaceWith(c); st.lost = false; st.onback();
  }, [300, 1000, 2500, 5000, 10000, 20000][n]);
  start(canvas);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, .5, 80);
  // A flat sheet comes out at exactly the poster's own colours: the two lights add up to pi.
  const d = new THREE.Vector3(...dir), facing = d.z / d.length();
  scene.add(new THREE.AmbientLight(0xffffff, Math.PI * .56));
  const sun = new THREE.DirectionalLight(0xffffff, Math.PI * .44 / facing);
  sun.position.copy(d).multiplyScalar(2); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .03;
  scene.add(sun, sun.target);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: shadow }));
  ground.receiveShadow = true; scene.add(ground);
  const reach = (w, h) => {
    const c = sun.shadow.camera, m = Math.max(w, h) / 2; sun.shadow.radius = .5 / m; c.left = c.bottom = -m; c.right = c.top = m; c.near = 1; c.far = 50; c.updateProjectionMatrix();
  };
  // framed (0 to 1): how high a poster must be before its real shadow starts, and how dark shadows are
  const settle = framed => { sun.shadow.bias = -(.039 + .021 * framed) / 49; ground.material.opacity = shadow * (1.75 - .75 * framed); };
  settle(0);
  return Object.assign(st, { scene, camera, sun, reach, ground, settle });
}

// Critically damped spring by default; lower z and it wobbles.
export const spring = (s, target, w, dt, z = 1) => {
  s.v += (w * w * (target - s.x) - 2 * z * w * s.v) * dt; s.x += s.v * dt; return s.x;
};
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
