// The large poster as a sheet that can bend. Drawn only while it moves, at rest the plain image is shown.
// Everything is in pixels from the poster's centre, y down, z toward the viewer, the same as the CSS card.
const VS = `#version 300 es
in vec2 p; uniform vec2 size, view, piv, e, shift; uniform float k, far; uniform mat3 turn; out vec2 uv; out vec3 n;
void main(){
  vec2 q = p * size, d = q - piv; float s = dot(d, e), a = k * s, z = 0.;
  if (abs(k) > 1e-7) { d += e * (sin(a) / k - s); z = (1. - cos(a)) / k; }
  vec3 w = turn * vec3(d + piv, z); w.xy += shift; n = turn * vec3(-e * sin(a), cos(a)); uv = p + .5;
  gl_Position = vec4(w.x * 2. / view.x, -w.y * 2. / view.y, 0., (far - w.z) / far);
}`;
// a flat sheet comes out in exactly the image's own colours
const FS = `#version 300 es
precision highp float; in vec2 uv; in vec3 n; uniform sampler2D t; out vec4 c;
void main(){
  vec3 L = normalize(vec3(-.3, -.5, .84)); float l = dot(normalize(n), L) / L.z;
  c = vec4(texture(t, uv, -.6).rgb * mix(1., min(l, 1.), .5) + max(0., l - 1.) * .2, 1.);
}`;
const NX = 24, NY = 32, ROOM = .16;

export function flexible(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power' }); if (!gl) return null;
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, make(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, make(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr); const u = Object.fromEntries(['size', 'view', 'piv', 'e', 'shift', 'k', 'far', 'turn'].map(n => [n, gl.getUniformLocation(pr, n)]));
  const v = [], ix = [];
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { v.push(i / NX - .5, j / NY - .5); if (i < NX && j < NY) { const a = j * (NX + 1) + i, b = a + NX + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameteri(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  let W = 0, H = 0, VW = 0, VH = 0;
  return {
    get ok() { return !gl.isContextLost(); },
    picture(img) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); },
    fit(w, h) {
      if (w === W && h === H) return; W = w; H = h; VW = Math.round(w + 2 * ROOM * h); VH = Math.round(h * (1 + 2 * ROOM));
      const r = Math.min(devicePixelRatio || 1, 2, 2800 / VH); canvas.width = VW * r; canvas.height = VH * r;
      canvas.style.cssText = `width:${VW}px;height:${VH}px;left:${(w - VW) / 2}px;top:${(h - VH) / 2}px`; gl.viewport(0, 0, canvas.width, canvas.height);
    },
    free() { W = H = 0; canvas.width = canvas.height = 1; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); }, // give the memory back between posters
    draw({ x, y, tip, turn, spin, scale, k, e, piv }) {
      const r = Math.PI / 180, [cx, sx, cy, sy, cz, sz] = [Math.cos(tip * r), Math.sin(tip * r), Math.cos(turn * r), Math.sin(turn * r), Math.cos(spin * r), Math.sin(spin * r)];
      gl.uniform2f(u.size, W, H); gl.uniform2f(u.view, VW, VH); gl.uniform2f(u.piv, ...piv); gl.uniform2f(u.e, ...e); gl.uniform2f(u.shift, x, y); gl.uniform1f(u.k, k); gl.uniform1f(u.far, H * 2.1);
      gl.uniformMatrix3fv(u.turn, false, [cy * cz, cx * sz + sx * sy * cz, sx * sz - cx * sy * cz, -cy * sz, cx * cz - sx * sy * sz, sx * cz + cx * sy * sz, sy, -sx * cy, cx * cy].map(v => v * scale));
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawElements(gl.TRIANGLES, NX * NY * 6, gl.UNSIGNED_SHORT, 0);
    },
  };
}
