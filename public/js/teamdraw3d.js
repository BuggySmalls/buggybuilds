// 90s lane-monitor style 3D team draws (Nick, Dec 16 2026). A tiny WebGL renderer (no library) plus three scenes:
//   ufo  — a flying saucer abducts every bowler-pin and spits them back out red or blue
//   bomb — a lit bomb-ball rolls up behind the pins, and the blast sorts them into teams
//   bowl — bowler-balls roll down a track in space, a gate flips, and they splash into the red or blue cereal bowl
// Same inputs as the gym scene: d = {line:[{pid,team,num}], teams:[{name,color,pids}], people:{pid:{name,initials,color,img}}, me}
import { finale, say, pop, ease, inout, clamp } from './teamdraw.js';
const V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm: a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); }, dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] };
const lerp = (a, b, t) => a + (b - a) * t, lerp3 = (a, b, t) => a.map((x, i) => lerp(x, b[i], t)), rand = i => { const x = Math.sin(i * 91.7 + 4.1) * 43758.5453; return x - Math.floor(x); };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
function at(x, y, z, { rx = 0, ry = 0, rz = 0, s = 1, sx = s, sy = s, sz = s } = {}) {
  const [a, b] = [Math.cos(rx), Math.sin(rx)], [c, d] = [Math.cos(ry), Math.sin(ry)], [e, f] = [Math.cos(rz), Math.sin(rz)];
  return new Float32Array([(c * e + d * b * f) * sx, a * f * sx, (-d * e + c * b * f) * sx, 0, (-c * f + d * b * e) * sy, a * e * sy, (d * f + c * b * e) * sy, 0, d * a * sz, -b * sz, c * a * sz, 0, x, y, z, 1]);
}
const VS = `attribute vec3 p,n;attribute vec2 u;uniform mat4 M,VP;varying vec3 w,nn,l,ln;varying vec2 uv;void main(){vec4 q=M*vec4(p,1.);w=q.xyz;nn=mat3(M)*n;l=p;ln=n;uv=u;gl_Position=VP*q;}`;
const FS = `precision highp float;varying vec3 w,nn,l,ln;varying vec2 uv;uniform vec3 C,C2,eye,sky,hor,gnd;uniform float mode,refl,spec,alpha,emis,fog;uniform sampler2D T;
vec3 env(vec3 r){float h=r.y;vec3 c=h>0.?mix(hor,sky,sqrt(h)):mix(gnd*.35,gnd,step(.5,fract((r.x/(-h+.02))*1.5))*.8);return c+smoothstep(.97,1.,dot(r,normalize(vec3(.4,.8,.6))))*1.5;}
void main(){vec3 b=C;float a=alpha;vec3 N=normalize(nn);vec3 E=normalize(eye-w);if(dot(N,E)<0.)N=-N;
if(mode==1.){vec2 k=floor(w.xz*.5);b=mod(k.x+k.y,2.)<1.?C:C2;}
else if(mode==2.){vec4 t=texture2D(T,uv);b=t.rgb;a*=t.a;if(a<.4)discard;}
else if(mode==3.){if(ln.z>.02){vec4 t=texture2D(T,vec2(l.x*.5+.5,.5-l.y*.5));b=mix(C,t.rgb,t.a);}}
else if(mode==4.){if(texture2D(T,uv).a<.5)discard;}
else if(mode==5.){b=l.y>1.02?vec3(.97,.95,.9):C;if((l.y>1.1&&l.y<1.17)||(l.y>1.24&&l.y<1.31))b=C2;}
else if(mode==6.){vec2 k=uv-.5;a*=smoothstep(.5,.1,length(k));}
else if(mode==7.){float g=fract(uv.x*9.);b=g<.06||fract(uv.y*14.)<.03?C2:C;}
vec3 L=normalize(vec3(.45,.85,.6));float d=max(dot(N,L),0.);vec3 c=b*(.34+.8*d);vec3 R=reflect(-E,N);
c+=spec*pow(max(dot(R,L),0.),38.);float f=refl+(refl>0.?.35*pow(1.-max(dot(N,E),0.),3.):0.);c=mix(c,env(R)*mix(vec3(1.),b,.45),clamp(f,0.,1.));c=mix(c,b,emis);
if(fog>0.)c=mix(c,hor,1.-exp(-pow(length(eye-w)*fog,2.)));c=floor(c*31.+.5)/31.;gl_FragColor=vec4(c*a,a);}`;
let G = null;
function gl3() {
  if (G) return G; const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  const U = {}; for (const k of ['M', 'VP', 'C', 'C2', 'eye', 'sky', 'hor', 'gnd', 'mode', 'refl', 'spec', 'alpha', 'emis', 'fog', 'T']) U[k] = gl.getUniformLocation(pr, k);
  const A = ['p', 'n', 'u'].map(k => gl.getAttribLocation(pr, k)); A.forEach(a => gl.enableVertexAttribArray(a)); gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const mesh = (v, idx) => { const b = gl.createBuffer(), e = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW); return { b, e, n: idx.length }; };
  const lathe = (pts, seg = 20) => { const v = [], ix = []; pts.forEach(([r, y], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], nl = V.norm([b[1] - a[1], -(b[0] - a[0]), 0]); for (let s = 0; s <= seg; s++) { const q = s / seg * 6.28318, c = Math.cos(q), d = Math.sin(q); v.push(r * c, y, r * d, nl[0] * c, nl[1], nl[0] * d, s / seg, i / (pts.length - 1)); if (i && s) { const k = i * (seg + 1) + s; ix.push(k, k - 1, k - seg - 1, k - 1, k - seg - 2, k - seg - 1); } } }); return mesh(v, ix); };
  const ball = Array.from({ length: 15 }, (_, i) => { const a = -Math.PI / 2 + i / 14 * Math.PI; return [Math.cos(a), Math.sin(a)]; });
  const box = (() => { const v = [], ix = []; for (const [n, u, w] of [[[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]]]) { const o = v.length / 8; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) v.push(...n.map((x, i) => (x + u[i] * a + w[i] * b) / 2), ...n, (a + 1) / 2, (1 - b) / 2); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); } return mesh(v, ix); })();
  const quad = mesh([-.5, -.5, 0, 0, 0, 1, 0, 1, .5, -.5, 0, 0, 0, 1, 1, 1, .5, .5, 0, 0, 0, 1, 1, 0, -.5, .5, 0, 0, 0, 1, 0, 0], [0, 1, 2, 0, 2, 3]);
  const S = { ball: lathe(ball, 22), box, quad,
    pin: lathe([[0, 0], [.2, 0], [.24, .06], [.36, .4], [.4, .62], [.36, .84], [.25, 1.04], [.17, 1.18], [.16, 1.3], [.2, 1.44], [.1, 1.5]]), cone: lathe([[.12, 1], [1, 0]], 26), tube: lathe([[1, 0], [1, 1]], 18),
    saucer: lathe([[0, -.28], [.5, -.26], [1.1, -.12], [1.75, 0], [1.8, .05], [1.1, .22], [.62, .34]], 30), dome: lathe(ball.slice(7).map(([r, y]) => [r * .66, y * .6]), 22),
    bowl: lathe([[0, 0], [.55, 0], [.6, .1], [1.05, .3], [1.5, .72], [1.75, 1.25], [1.82, 1.3], [1.72, 1.32], [1.45, .78], [0, .5]], 34), disc: lathe([[0, 0], [1, 0.001]], 30), ring: lathe(Array.from({ length: 11 }, (_, i) => [1 + Math.cos(i / 10 * 6.283) * .34, Math.sin(i / 10 * 6.283) * .3]), 30) };
  const tex = src => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  G = { gl, cv, U, A, S, tex, words: {}, faces: new WeakMap() }; return G;
}
/* one frame's drawing helper */
function begin(W, H, { eye, look, fov = 46, sky, hor, gnd = [.2, .1, .35], fog = 0 }) {
  const { gl, cv, U, A, S } = gl3(), k = Math.min(1.25, 620 / Math.min(W, H)), w = Math.round(W * k), h = Math.round(H * k); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  gl.viewport(0, 0, w, h); gl.depthMask(true); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const f = V.norm(V.sub(eye, look)), r = V.norm(V.cross([0, 1, 0], f)), u = V.cross(f, r), q = 1 / Math.tan(fov * Math.PI / 360), n = .1, fr = 160;
  const view = new Float32Array([r[0], u[0], f[0], 0, r[1], u[1], f[1], 0, r[2], u[2], f[2], 0, -V.dot(r, eye), -V.dot(u, eye), -V.dot(f, eye), 1]), VP = mul(new Float32Array([q * H / W, 0, 0, 0, 0, q, 0, 0, 0, 0, (fr + n) / (n - fr), -1, 0, 0, 2 * fr * n / (n - fr), 0]), view);
  gl.uniformMatrix4fv(U.VP, false, VP); gl.uniform3fv(U.eye, eye); gl.uniform3fv(U.sky, sky); gl.uniform3fv(U.hor, hor); gl.uniform3fv(U.gnd, gnd); gl.uniform1f(U.fog, fog);
  const late = [];
  const put = (m, M, { c = [1, 1, 1], c2 = [0, 0, 0], mode = 0, refl = 0, spec = .5, alpha = 1, emis = 0, tex = null } = {}) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, m.b); A.forEach((a, i) => gl.vertexAttribPointer(a, i < 2 ? 3 : 2, gl.FLOAT, false, 32, [0, 12, 24][i])); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.e);
    gl.uniformMatrix4fv(U.M, false, M); gl.uniform3fv(U.C, c); gl.uniform3fv(U.C2, c2); gl.uniform1f(U.mode, mode); gl.uniform1f(U.refl, refl); gl.uniform1f(U.spec, spec); gl.uniform1f(U.alpha, alpha); gl.uniform1f(U.emis, emis); if (tex) gl.bindTexture(gl.TEXTURE_2D, tex); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
  };
  return { S, eye, r, u, put, glass: (...a) => late.push(a), proj: p => { const v = [0, 1, 2, 3].map(i => VP[i] * p[0] + VP[4 + i] * p[1] + VP[8 + i] * p[2] + VP[12 + i]); return [(v[0] / v[3] * .5 + .5) * W, (.5 - v[1] / v[3] * .5) * H, v[3]]; },
    end(c) { gl.enable(gl.BLEND); gl.depthMask(false); for (const a of late) put(...a); gl.depthMask(true); c.imageSmoothingEnabled = false; c.drawImage(cv, 0, 0, W, H); c.imageSmoothingEnabled = true; } };
}
function faceTex(b) { const g = gl3(); let t = g.faces.get(b); if (t) return t; const k = document.createElement('canvas'), z = k.width = k.height = 256, c = k.getContext('2d'); c.fillStyle = b.color; c.fillRect(0, 0, z, z); if (b.img) { const s = Math.max(z / b.img.naturalWidth, z / b.img.naturalHeight), w = b.img.naturalWidth * s, h = b.img.naturalHeight * s; c.drawImage(b.img, (z - w) / 2, (z - h) / 2, w, h); } else say(c, b.initials, z / 2, z / 2, 120, '#fff', { max: 190, edge: .14 }); t = g.tex(k); g.faces.set(b, t); return t; }
// Chrome block letters: the word as a cut-out, stacked 14 deep, with a sunset-chrome face
function word(g, text, x, y, z, h, o = {}) {
  const G0 = gl3(); let w = G0.words[text]; if (!w) { const k = document.createElement('canvas'), c = k.getContext('2d'); c.font = '400 150px Bungee, Impact, sans-serif'; k.width = Math.ceil(c.measureText(text).width) + 40; k.height = 200; c.font = '400 150px Bungee, Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const q = c.createLinearGradient(0, 35, 0, 165); for (const [a, b] of [[0, '#2F7BFF'], [.3, '#BFE6FF'], [.47, '#FFFFFF'], [.5, '#5A2A0A'], [.62, '#D9822B'], [.85, '#FFE9A8'], [1, '#FFFFFF']]) q.addColorStop(a, b); c.fillStyle = q; c.fillText(text, k.width / 2, 106); c.lineWidth = 4; c.strokeStyle = '#FFF7D6'; c.strokeText(text, k.width / 2, 106); w = G0.words[text] = { t: G0.tex(k), a: k.width / k.height }; }
  const { rx = 0, ry = 0, rz = 0, side = [.75, .12, .4], max = 1e9 } = o; if (h * w.a > max) h = max / w.a; const base = at(x, y, z, { rx, ry, rz });
  for (let i = 14; i >= 1; i--) g.put(g.S.quad, mul(base, at(0, 0, -i * h * .02, { sx: h * w.a, sy: h })), { mode: 4, c: side.map(v => v * (1 - i / 26)), tex: w.t, spec: 0, emis: .6 });
  g.put(g.S.quad, mul(base, at(0, 0, 0, { sx: h * w.a, sy: h })), { mode: 2, tex: w.t, emis: .85, spec: .2 });
}
const GREY = [.62, .63, .7], WHITE = [.97, .95, .9];
function bowlerPin(g, b, x, y, z, { col = GREY, rx = 0, ry = 0, rz = 0, s = 1, squash = 0, shadow = true } = {}) {
  const M = mul(at(x, y, z, { rx, ry, rz, sx: s * (1 + squash * .4), sy: s * (1 - squash), sz: s * (1 + squash * .4) }), at(0, 0, 0));
  g.put(g.S.pin, M, { mode: 5, c: col, c2: col === GREY ? [.85, .1, .2] : col, spec: .9, refl: .08 }); g.put(g.S.ball, mul(M, at(0, 1.78, 0, { s: .47 })), { mode: 3, c: col === GREY ? WHITE : col, tex: faceTex(b), spec: .25, emis: .25 });
  if (shadow) g.glass(g.S.quad, at(x, .02, z, { rx: -Math.PI / 2, s: 1.5 * s / (1 + Math.max(0, y) * .25) }), { mode: 6, c: [0, 0, 0], alpha: .55 / (1 + Math.max(0, y) * .3), emis: 1 });
}
function sky(c, W, H, t, a, b, { stars = true, hor = .6 } = {}) { const q = c.createLinearGradient(0, 0, 0, H * hor); q.addColorStop(0, a); q.addColorStop(1, b); c.fillStyle = q; c.fillRect(0, 0, W, H); if (stars) for (let i = 0; i < 70; i++) { c.globalAlpha = .4 + .6 * rand(i + 9); c.fillStyle = ['#fff', '#9fe8ff', '#ffd7f2'][i % 3]; const z = i % 9 ? 2 : 3; c.fillRect(Math.round(rand(i) * W), Math.round(rand(i + 99) * H * hor), z, z); } c.globalAlpha = 1; }
function caption(c, W, H, text, k, fill = '#FFE347') { if (k > 0) { c.save(); c.translate(W / 2, H * .9); c.scale(k, k); say(c, text, 0, 0, Math.min(44, W * .085), fill, { max: W * .62 }); c.restore(); } }
function flare(c, x, y, r, a) { if (a <= 0) return; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; const q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, '#fff'); q.addColorStop(.2, 'rgba(255,230,160,.8)'); q.addColorStop(1, 'rgba(255,60,160,0)'); c.fillStyle = q; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.fillStyle = '#fff'; for (const [w, h] of [[r * 1.7, 2], [2, r * 1.2]]) c.fillRect(x - w, y - h, w * 2, h * 2); c.restore(); }
// rack the pins like real pins: 1-2-3-4 (front row nearest the camera gets the first in line)
function rack(n) { const out = []; for (let r = 0; out.length < n; r++) { const m = Math.min(r + 1, n - out.length); for (let i = 0; i < m; i++) out.push([(i - (m - 1) / 2) * 1.25, -r * 1.2]); } return out; }
// landing spots: each team stands in rows on its own side
function spots(d, W, H) { const tall = H > W, out = {}, per = tall ? 2 : 3; d.teams.forEach((tm, i) => tm.pids.forEach((pid, j) => { const row = Math.floor(j / per), m = Math.min(per, tm.pids.length - row * per); out[pid] = [(i - (d.teams.length - 1) / 2) * (tall ? 3.1 : 4.6) + (j % per - (m - 1) / 2) * 1.22, -row * 1.5]; })); return out; }
const fit = (W, H, hw, hh, fov) => { const t = Math.tan(fov * Math.PI / 360); return Math.max(hw / (t * W / H), hh / t); };
const step = n => clamp(7.8 / n, .4, .8);
export const SCENES = {
  ufo: { title: 'Alien Abduction', timing(n) { const s = step(n), a = 4.3, b = a + n * s, drop = b + 1.0, vs = drop + n * .2 + 2.0; return { s, a, b, drop, vs, end: vs + 6 }; },
    draw(c, W, H, t, d) {
      const n = d.line.length, T = this.timing(n), R = rack(n), L = spots(d, W, H), back = t >= T.drop, rows = -R[n - 1][1];
      sky(c, W, H, t, '#05021A', '#5B1F8C'); const pr = Math.min(W, H) * .2, px = W * .78, py = H * .14, pg = c.createRadialGradient(px - pr * .4, py - pr * .4, pr * .1, px, py, pr); pg.addColorStop(0, '#FFC27A'); pg.addColorStop(.6, '#E0457B'); pg.addColorStop(1, '#3A0E4E'); c.fillStyle = pg; c.beginPath(); c.arc(px, py, pr, 0, 7); c.fill(); c.strokeStyle = '#9FE8FF'; c.lineWidth = 5; c.beginPath(); c.ellipse(px, py, pr * 1.6, pr * .32, -.35, -.35, 3.5); c.stroke();
      const fov = 44, hw = back ? (H > W ? 3.1 : 5.6) : 3.1, D = fit(W, H, hw, 3.4, fov), sw = inout((t - 1.5) / 1.8);
      const eye = back ? [Math.sin((t - T.drop) * .25) * .8, 3.6, D + 1] : lerp3([-9, 7.5, D + 9], [Math.sin(t * .35) * .7, 3.1, D + .6], sw), look = back ? [0, 1.5, -1.2] : lerp3([0, 5.2, 0], [0, 2.3, -rows * .4], sw);
      const g = begin(W, H, { eye, look, fov, sky: [.1, .02, .3], hor: [.36, .12, .55], gnd: [.1, .5, .6], fog: .03 });
      g.put(g.S.quad, at(0, 0, -20, { rx: -Math.PI / 2, s: 130 }), { mode: 1, c: [.10, .03, .22], c2: [.42, .16, .7], spec: .2, refl: .1 });
      if (t < 3.2) word(g, 'TEAM NIGHT', 0, lerp(5.6, 13, inout((t - 2.3) / .8)), 1, 1.9, { ry: lerp(-2.2, .12, ease(t / 1.2)), rx: -.12, max: hw * 2.1 });
      const i = Math.floor((t - T.a) / T.s), q = clamp((t - T.a) / T.s - i), cur = d.line[clamp(i, 0, n - 1)], on = t >= T.a && t < T.b, spot = k => R[clamp(k, 0, n - 1)];
      let ux = 0, uy = 6.2, uz = -rows * .5; if (t < T.a) { const k = ease((t - 2.9) / 1.2); ux = lerp(-16, spot(0)[0], k); uy = lerp(12, 5.1, k); uz = lerp(-14, spot(0)[1], k); } else if (on) { const k = inout(q / .3), a = spot(i - 1), b = spot(i); ux = lerp(i ? a[0] : b[0], b[0], k); uz = lerp(i ? a[1] : b[1], b[1], k); uy = 5.1 + Math.sin(t * 5) * .08; } else if (!back) { const k = ((t - T.b) / 1) ** 2; ux = spot(n)[0] + k * 14; uy = 5.1 + k * 8; } else { ux = Math.sin((t - T.drop) * 1.6) * 1.4; uy = 6.6 + Math.max(0, (t - T.drop - n * .2 - .6)) ** 2 * 9; uz = -2; }
      const tilt = on ? Math.sin(t * 4) * .07 : .12, UM = at(ux, uy, uz, { rx: tilt, rz: tilt, ry: t * 1.5 });
      g.put(g.S.saucer, UM, { c: [.72, .78, .86], refl: .62, spec: 1.2 }); g.put(g.S.ball, mul(UM, at(0, .42, 0, { s: .2 })), { c: [.45, 1, .4], spec: .8 }); for (const s of [-1, 1]) g.put(g.S.ball, mul(UM, at(s * .09, .5, .16, { sx: .07, sy: .1, sz: .05 })), { c: [0, 0, 0], spec: 1.5 }); g.glass(g.S.dome, mul(UM, at(0, .3, 0)), { c: [.5, 1, .9], alpha: .33, refl: .4, spec: 1.5 });
      for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; g.put(g.S.ball, mul(UM, at(Math.cos(a) * 1.5, -.1, Math.sin(a) * 1.5, { s: .13 })), { c: (k + Math.floor(t * 6)) % 3 ? [.35, .1, .1] : [1, .9, .2], emis: .9 }); }
      const lock = q > .42, beam = on && q > .22; if (beam || back && t < T.drop + n * .2 + .5) { const col = back || lock ? hex(d.teams[back ? Math.floor(t * 5) % d.teams.length : cur.team].color) : hex(d.teams[Math.floor(t * 9) % d.teams.length].color); g.glass(g.S.cone, at(ux, 0, uz, { sx: 1.05, sy: uy - .1, sz: 1.05 }), { c: col, alpha: .42, emis: 1 }); g.glass(g.S.disc, at(ux, .04, uz, { s: 1.1 }), { c: col, alpha: .6, emis: 1 }); }
      d.line.forEach((l, k) => { const b = d.people[l.pid], col = hex(d.teams[l.team].color);
        if (!back) { if (t >= T.a + (k + 1) * T.s) return; const me = on && k === i, up = me ? clamp((q - .45) / .5) : 0, [x, z] = R[k], scared = !me && t > 3.6 ? Math.sin(t * 30 + k) * .03 : 0, hop = t < 1.5 ? 0 : 0; bowlerPin(g, b, x + scared, up * up * (uy - 1.2) + hop, z, { col: me && lock ? col : GREY, ry: up * 9, s: 1 - up * .55 }); }
        else { const s = t - T.drop - .2 - k * .2; if (s < 0) return; const f = clamp(s / .62), [x, z] = L[l.pid], e = s - .62, sq = e > 0 ? Math.exp(-e * 7) * Math.abs(Math.cos(e * 18)) * .28 : 0, dance = e > .5 ? Math.abs(Math.sin(t * 6 + k)) * .22 : 0; bowlerPin(g, b, lerp(ux, x, f), (1 - f * f) * 5.4 + Math.sin(f * 3.14) * .8 + dance, lerp(-2, z, f), { col, rz: (1 - f) * 8, ry: e > .5 ? Math.sin(t * 3 + k) * .2 : 0, squash: sq }); } });
      g.end(c); if (on && lock) caption(c, W, H, d.people[cur.pid].name, pop((q - .42) / .25), d.teams[cur.team].color); if (t > 2.9 && t < T.a - .1) caption(c, W, H, 'UH OH…', pop((t - 2.9) / .25)); if (t > T.b && !back) caption(c, W, H, 'BEAMED UP!', pop((t - T.b) / .25));
    } },
  bomb: { title: 'The Big Bang', timing(n) { const boom = 5.6, land = boom + 1.5, vs = land + n * .26 + 1.8; return { boom, land, vs, end: vs + 6 }; },
    draw(c, W, H, t, d) {
      const n = d.line.length, T = this.timing(n), R = rack(n), L = spots(d, W, H), rows = -R[n - 1][1], a = t - T.boom, after = a > 0, mid = rows / 2;
      sky(c, W, H, t, '#0A0430', '#FF5A36', { hor: .5 }); const sun = Math.min(W, H) * .24, sy = H * .36; const q = c.createLinearGradient(0, sy - sun, 0, sy + sun); q.addColorStop(0, '#FFF27A'); q.addColorStop(1, '#FF2E93'); c.save(); c.beginPath(); c.arc(W / 2, sy, sun, 0, 7); c.clip(); c.fillStyle = q; c.fillRect(0, 0, W, H); c.fillStyle = '#B23A63'; for (let k = 0; k < 6; k++) c.fillRect(0, sy + sun * (.1 + k * .16), W, 2 + k * 2); c.restore();
      const fov = 46, D = fit(W, H, after ? (H > W ? 3.1 : 5.6) : 2.9, 2.6, fov), k = inout((t - 1.3) / 1.4), z = after ? inout((a - .9) / .9) : 0, peek = inout((t - 2.7) / .7) * (1 - inout((t - 4.5) / .6)), quake = after && a < .7 ? (1 - a / .7) * .25 : clamp((t - 3.4) / 2) * .03;
      const eye0 = lerp3([7, 8, D + 7], [0, 2.7 + peek * 2.9, D + .6 + peek * .8], k), eye = lerp3(eye0, [Math.sin(a * .3) * .6, 3.5, D + 1], z).map((v, i) => v + Math.sin(t * 61 + i * 2) * quake), look = lerp3(lerp3([0, 4, 0], [0, 1.9 - peek * .5, -6 - peek * 5], k), [0, 1.5, -1.2], z);
      const g = begin(W, H, { eye, look, fov, sky: [.1, .02, .35], hor: [.95, .38, .3], gnd: [.35, .15, .1], fog: .016 });
      g.put(g.S.box, at(0, -.06, -28, { sx: 6.4, sy: .1, sz: 70 }), { mode: 7, c: [.86, .58, .28], c2: [.55, .32, .12], refl: .22, spec: .8 }); g.put(g.S.quad, at(0, -.35, -20, { rx: -Math.PI / 2, s: 130 }), { mode: 1, c: [.08, .02, .2], c2: [.5, .1, .45], spec: .1 });
      if (t < 2.7) word(g, 'TEAM NIGHT', 0, lerp(4.4, 11, inout((t - 1.9) / .7)), 2, 1.9, { rx: lerp(1.9, -.1, ease(t / 1)), max: D * .7 * W / H });
      const roll = clamp((t - 2.6) / (T.boom - 2.6)), bz = lerp(-58, -rows - 1.1, roll ** .55); if (!after && t > 2.6) { const hop = Math.abs(Math.sin(roll * 34)) * .25 * (1 - roll), BM = at(Math.sin(roll * 7) * 1.2 * (1 - roll), 1.15 + hop, bz, { rx: t * 9, s: 1.15 }); g.put(g.S.ball, BM, { c: [.06, .06, .09], refl: .4, spec: 1.6 });
        const top = at(Math.sin(roll * 7) * 1.2 * (1 - roll), 2.15 + hop, bz, { rz: Math.sin(t * 9) * .3 }); g.put(g.S.tube, mul(top, at(0, 0, 0, { sx: .28, sy: .25, sz: .28 })), { c: [.7, .7, .75], refl: .5 }); g.put(g.S.tube, mul(top, at(0, .2, 0, { sx: .06, sy: .6 * (1 - roll) + .1, sz: .06 })), { c: [.9, .8, .6] }); g.fuse = [Math.sin(roll * 7) * 1.2 * (1 - roll), 2.5 + .6 * (1 - roll) + hop, bz]; }
      d.line.forEach((l, i) => { const b = d.people[l.pid], [x, z0] = R[i], col = hex(d.teams[l.team].color), [lx, lz] = L[l.pid];
        if (!after) { const look2 = clamp((t - 3.3 - i * .04) / .3) * (1 - clamp((t - 4.5 - i * .03) / .2)), shake = t > 4.6 ? Math.sin(t * 44 + i) * .05 : 0; return bowlerPin(g, b, x + shake, t > 4.7 ? Math.abs(Math.sin(t * 13 + i)) * .16 : 0, z0, { ry: look2 * 2.7 * (x < 0 ? -1 : 1) }); }
        const s = a - 1.5 - i * .26; if (s < 0) { const u = a * (.75 + rand(i) * .5), r = 1 + u * .9; const px = x * r + (rand(i + 5) - .5) * u * 5, py = u * (9 + rand(i + 3) * 5) - u * u * 4.4; if (a < 1.5) bowlerPin(g, b, px, Math.max(0, py), z0 + u * (1 + rand(i + 8) * 2.5), { rx: -a * (4 + rand(i) * 6), rz: (rand(i + 2) - .5) * a * 10, col: a > .5 ? col : GREY, shadow: false }); return; }
        const f = clamp(s / .5), e = s - .5, sq = e > 0 ? Math.exp(-e * 7) * Math.abs(Math.cos(e * 18)) * .34 : 0; bowlerPin(g, b, lx, (1 - f * f) * 9 + (e > .5 ? Math.abs(Math.sin(t * 6 + i)) * .22 : 0), lz, { col, ry: (1 - f) * 12, squash: sq }); });
      if (after && a < 1.6) for (let i = 0; i < 46; i++) { const u = a * (1 + rand(i)), an = rand(i + 50) * 6.283; g.put(i % 3 ? g.S.box : g.S.ball, at(Math.cos(an) * u * 7, Math.max(.1, 1 + u * (4 + rand(i + 7) * 9) - u * u * 5), -mid + Math.sin(an) * u * 5 + u * 2, { rx: t * 9, ry: t * 7 + i, s: .12 + rand(i + 4) * .25 }), { c: [[1, .9, .2], [1, .2, .5], [.1, .9, 1], [1, .5, .1]][i % 4], emis: .4, refl: .2 }); }
      if (after && a < .9) { const r = ease(a / .8); g.glass(g.S.ball, at(0, 1.2, -rows - .6, { s: .5 + r * 8 }), { c: [1, .75 - r * .5, .1], alpha: (1 - r) * .85, emis: 1 }); g.glass(g.S.ring, at(0, .6, -rows - .6, { s: .5 + r * 9, sy: .5 }), { c: [1, 1, 1], alpha: (1 - r) * .8, emis: 1 }); }
      if (after && a > .25 && a < 1.55) word(g, 'BOOM!', 0, 3.1, 3, 2.6, { rz: -.12, ry: Math.sin(a * 3) * .25, max: D * .55 * W / H * ease((a - .25) / .25), side: [.8, .1, .05] });
      g.end(c); if (g.fuse) { const p = g.proj(g.fuse); flare(c, p[0], p[1], Math.max(14, 260 / p[2]) * (1 + Math.sin(t * 40) * .2), .95); } if (after && a < .28) { c.globalAlpha = .75 * (1 - a / .28); c.fillStyle = '#FFF6DC'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
      if (!after) { if (t > 3.3 && t < 4.5) caption(c, W, H, 'WHAT’S THAT NOISE?', pop((t - 3.3) / .25)); else if (t > 4.55) caption(c, W, H, 'OH NO.', pop((t - 4.55) / .2), '#FF4D6D'); } else { const i = Math.floor((a - 1.7) / .26); if (i >= 0 && i < n) caption(c, W, H, d.people[d.line[i].pid].name, 1, d.teams[d.line[i].team].color); }
    } },
  bowl: { title: 'Cereal Split', timing(n) { const s = step(n), a = 3.2, b = a + n * s + 1.6, vs = b + 1.5; return { s, a, b, vs, end: vs + 6 }; },
    draw(c, W, H, t, d) {
      const n = d.line.length, T = this.timing(n), tall = H > W, k = inout((t - 1.5) / 1.5), BX = tall ? 1.95 : 2.9, BS = tall ? 1 : 1.25;
      sky(c, W, H, t, '#02062A', '#0A6A8F', { hor: 1 }); const fov = 44, D = fit(W, H, BX + 2.05 * BS, 4.4, fov);
      const eye = lerp3([6, 11, D + 8], [Math.sin(t * .4) * .5, 5.6, D + 1], k), look = lerp3([0, 8, -4], [0, 3.1, -1], k);
      const g = begin(W, H, { eye, look, fov, sky: [.05, .1, .4], hor: [.1, .6, .75], gnd: [.5, .1, .5], fog: 0 });
      // the track: comes down out of space, then forks over the two bowls
      const path = (u, side) => { if (u < .6) { const v = u / .6; return [Math.sin(v * 5.2) * 1.5 * (1 - v), lerp(9.4, 5.1, v ** .8), lerp(-17, -1.6, v)]; } const v = (u - .6) / .4; return [side * BX * (1 - (1 - v) ** 2), lerp(5.1, 3.5, v ** 1.5), lerp(-1.6, 0, v)]; };
      const rail = (u0, u1, side, col, m) => { for (let i = 0; i < m; i++) { const p = path(lerp(u0, u1, i / m), side), q = path(lerp(u0, u1, (i + 1) / m), side), v = V.sub(q, p), L = Math.hypot(...v), mid = lerp3(p, q, .5); g.put(g.S.box, at(mid[0], mid[1] - .12, mid[2], { ry: Math.atan2(v[0], v[2]), rx: -Math.asin(v[1] / L), sx: 1.05, sy: .12, sz: L * 1.06 }), { c: i % 2 ? col : col.map(x => x * .72), refl: .3, spec: 1 }); } };
      const cur = Math.floor((t - T.a) / T.s), nx = d.line[clamp(Math.floor((t - T.a - T.s * .0) / T.s - .0), 0, n - 1)];
      rail(0, .6, 0, [.85, .85, .95], 22); d.teams.forEach((tm, i) => rail(.6, .97, i ? 1 : -1, hex(tm.color), 7));
      d.teams.slice(0, 2).forEach((tm, i) => { const x = (i ? 1 : -1) * BX, col = hex(tm.color); g.put(g.S.bowl, at(x, 0, .3, { s: BS }), { c: col, refl: .22, spec: 1.2 }); g.put(g.S.disc, at(x, 1.02 * BS + Math.sin(t * 4 + i) * .02, .3, { s: 1.6 * BS }), { c: [1, .99, .95], spec: 1, refl: .12, emis: .25 }); for (let j = 0; j < 16; j++) { const an = j / 16 * 6.283 + t * .12, r = (.45 + rand(j + i * 20) * .95) * BS; g.put(g.S.ring, at(x + Math.cos(an) * r, 1.05 * BS + Math.sin(t * 3 + j) * .03, .3 + Math.sin(an) * r, { s: .19, rx: rand(j) * .4 }), { c: [[1, .75, .2], [.95, .2, .3], [.2, .85, .4], [.6, .3, 1]][j % 4], spec: .6 }); } });
      if (t < 2.9) word(g, 'TEAM NIGHT', 0, lerp(8, 15, inout((t - 2.1) / .7)), 0, 2, { ry: lerp(6.6, .15, ease(t / 1.4)), max: D * .75 * W / H });
      const sit = {}; let gate = 0, name = null;
      d.line.forEach((l, i) => { const b = d.people[l.pid], tm = d.teams[l.team], side = l.team ? 1 : -1, s = t - T.a - i * T.s + .9, dur = 1.75, u = s / dur, cnt = sit[l.team] = (sit[l.team] ?? -1) + 1, col = hex(tm.color); if (s < 0) return;
        if (u > .42 && u < .8) gate = side; const r = .62; let p, bob = 0, done = 0;
        if (u < 1) p = path(u, side); else { const e = s - dur, f = clamp(e / .42), m = tm.pids.length, an = cnt / Math.max(1, m) * 6.283 + (i % 2) * .3, rr = m > 1 ? .92 * BS : 0, end = [side * BX + Math.cos(an) * rr, 1.28 * BS, .3 + Math.sin(an) * rr * .9], st = path(1, side); p = lerp3(st, end, f); p[1] += Math.sin(f * 3.14) * .9; done = e - .42; if (done > 0) bob = Math.sin(t * 3 + i) * .05 - Math.exp(-done * 4) * Math.cos(done * 12) * .4; if (e > 0 && e < T.s + .5) name = l; }
        const y = p[1] + (u < 1 ? r : lerp(r, 0, clamp((s - dur) / .42))) + bob; g.put(g.S.ball, at(p[0], y, p[2], { s: r, rz: u < 1 ? Math.sin(s * 9) * .35 : Math.sin(t * 2 + i) * .1, rx: u < 1 ? Math.sin(s * 14) * .25 : -.15 }), { mode: 3, c: u > .62 ? col : GREY, tex: faceTex(b), spec: 1, refl: .06, emis: .12 });
        if (done > 0 && done < .9) for (let j = 0; j < 14; j++) { const an = j / 14 * 6.283, v = 1.6 + rand(j + i) * 1.6; g.put(g.S.ball, at(p[0] + Math.cos(an) * v * done * .8, 1.05 * BS + (3 + rand(j + 9) * 2.6) * done - 6.5 * done * done, p[2] + Math.sin(an) * v * done * .8, { s: .12 * (1 - done * .6) }), { c: [1, 1, .98], emis: .5, spec: 1 }); } });
      if (t > 2.4) { const fl = path(.6, 0); g.put(g.S.cone, at(fl[0], fl[1] + .35, fl[2] + .3, { rz: gate ? -gate * 1.35 : Math.sin(t * 9) * 1.2, sx: .34, sy: 1.15, sz: .2 }), { c: gate ? hex(d.teams[gate > 0 ? 1 : 0].color) : [1, .9, .2], emis: .5, spec: 1 }); }
      g.end(c); if (name && t < T.b) caption(c, W, H, d.people[name.pid].name, 1, d.teams[name.team].color); else if (t > 2.4 && t < T.a + .9) caption(c, W, H, 'HERE WE ROLL!', pop((t - 2.4) / .25)); else if (t >= T.b) caption(c, W, H, 'PART OF A COMPLETE BREAKFAST', pop((t - T.b) / .25));
    } },
};
export function drawScene3d(c, W, H, t, d, key) { const S = SCENES[key], T = S.timing(d.line.length); c.setTransform(c.canvas.width / W, 0, 0, c.canvas.height / H, 0, 0); c.globalAlpha = 1; if (t < T.vs + .15) S.draw(c, W, H, t, d); if (t > T.vs - .35) finale(c, W, H, t, T, d); const bye = clamp((t - T.end + .4) / .4); if (bye) { c.globalAlpha = bye; c.fillStyle = '#07040E'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; } }

export function cues3d(d, key) {
  const n = d.line.length, T = SCENES[key].timing(n), song = { ufo: 'space', bomb: 'jam', bowl: 'funk' }[key];
  const tail = () => [[T.vs - 0.1, 'hit'], [T.vs, 'music', 5.8, song], [T.vs + 0.3, 'cheer', 2.6]];
  // Alien Abduction
  if (key === 'ufo') return [[0, 'whoosh', 0.8], [0.3, 'music', T.drop - 0.5, 'space', 0.8], [2.9, 'ufo', 1.6], [3.0, 'gasp'], ...d.line.flatMap((l, i) => [[T.a + i * T.s + T.s * 0.2, 'zap'], [T.a + i * T.s + T.s * 0.42, 'snap', l.num]]), [T.b, 'whoosh', 0.8], [T.drop, 'ufo', 1.8], ...d.line.map((l, i) => [T.drop + 0.8 + i * 0.2, 'thud']), ...tail()];
  // The Big Bang
  if (key === 'bomb') return [[0, 'whoosh', 0.8], [0.3, 'music', 4.2, 'jam', 0.8, false], [2.6, 'roll', 2.9], [2.6, 'fuse', 2.9], [3.3, 'gasp'], [4.55, 'drum', 1], [T.boom, 'boom'], [T.boom + 0.2, 'crash'], ...d.line.flatMap((l, i) => [[T.land + i * 0.26 + 0.1, 'snap', l.num], [T.land + i * 0.26 + 0.5, 'thud']]), [T.land + n * 0.26 + 0.6, 'cheer', 1], ...tail()];
  // Cereal Split
  return [[0, 'whoosh', 0.8], [0.3, 'music', T.vs - 0.5, 'funk'], ...d.line.flatMap((l, i) => { const s = T.a + i * T.s - 0.9; return [[s, 'roll', 1.3], [s + 0.9, 'boing'], [s + 2.17, 'splash']]; }), [T.b, 'cheer', 0.8], ...tail()];
}
