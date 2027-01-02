// 1.25에서 더한 지원 기능의 효과: 쏟아지는 포탄과 연기 기둥, 냉기 안개와 얼음 가시, 결계 모양의 보호막. render.js가 View에 붙인다. 계산에는 관여하지 않는다
import * as T from '../lib/three.module.min.js';
import { BOMB, bombAt } from './support.js';
const R = Math.random, TAU = Math.PI * 2, CAP = 190, QCAP = 110;
const canvas = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
// 뭉게뭉게한 연기 한 덩이와 둥근 빛
const cloudTex = () => canvas(128, g => { for (let i = 0; i < 34; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * 32, r = 12 + rnd() * 18, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, q = g.createRadialGradient(x, y - r * .25, 0, x, y, r), b = 190 + rnd() * 65 | 0; q.addColorStop(0, `rgba(${b},${b},${b},.5)`); q.addColorStop(.6, `rgba(${b - 40},${b - 40},${b - 40},.3)`); q.addColorStop(1, 'rgba(120,120,120,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); } });
const lightTex = () => canvas(64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.25, 'rgba(255,255,255,.62)'); q.addColorStop(.6, 'rgba(255,255,255,.16)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
// 얼어붙은 땅: 서리 바탕 위에 가지를 친 얼음 결
const frostTex = () => canvas(512, (g, n) => { const q = g.createRadialGradient(256, 256, 20, 256, 256, 254); q.addColorStop(0, 'rgba(214,242,255,.62)'); q.addColorStop(.7, 'rgba(150,214,246,.46)'); q.addColorStop(.93, 'rgba(226,248,255,.5)'); q.addColorStop(1, 'rgba(226,248,255,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); g.lineCap = 'round';
  const limb = (x, y, a, l, w, k) => { const u = x + Math.cos(a) * l, v = y + Math.sin(a) * l; if (Math.hypot(u - 256, v - 256) > 244) return; g.strokeStyle = `rgba(244,253,255,${.3 + w * .11})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.stroke(); if (k) for (const e of [-1, 0, 1]) if (!e || rnd() < .72) limb(u, v, a + e * (.5 + rnd() * .4) + (rnd() - .5) * .25, l * (.62 + rnd() * .3), w * .72, k - 1); };
  for (let i = 0; i < 9; i++) limb(256, 256, i * TAU / 9 + rnd() * .3, 50 + rnd() * 22, 4.2, 5); });

// 카메라를 바라보는 그림 조각 묶음. 조각마다 색과 투명도가 다르다
class Sprites {
  constructor(root, map, add, cap, order) {
    this.cap = cap; const geo = new T.PlaneGeometry(1, 1), m = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending }); this.c = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.c.setUsage(T.DynamicDrawUsage); geo.setAttribute('cA', this.c);
    m.onBeforeCompile = s => { s.vertexShader = 'attribute vec4 cA;\nvarying vec4 vC;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = cA;'); s.fragmentShader = 'varying vec4 vC;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor *= vC;'); };
    this.mesh = new T.InstancedMesh(geo, m, cap); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); this.mesh.count = 0; this.mesh.visible = false; root.add(this.mesh); this.L = []; }
  add(o) { if (this.L.length >= this.cap) this.L.shift(); this.L.push({ t: 0, vx: 0, vy: 0, vz: 0, rot: R() * TAU, vr: (R() - .5) * .7, in: .12, drag: 1.2, ...o }); }
  // o = 지금 화면에만 그릴 조각들 [x, y, z, 크기, 빨강, 초록, 파랑, 투명도]
  draw(dt, cam, now) {
    this.L = this.L.filter(o => (o.t += dt) < o.life); const e = cam.matrixWorld.elements, A = this.mesh.instanceMatrix.array, C = this.c.array; let n = 0;
    const put = (x, y, z, s, r, a, b, c, d) => { if (n >= this.cap) return; const i = n * 16, j = n++ * 4, u = Math.cos(r) * s, v = Math.sin(r) * s; for (let k = 0; k < 3; k++) { A[i + k] = e[k] * u + e[4 + k] * v; A[i + 4 + k] = e[4 + k] * u - e[k] * v; A[i + 8 + k] = e[8 + k]; } A[i + 3] = A[i + 7] = A[i + 11] = 0; const f = s * .62; /* 땅에 잘리지 않게 카메라 쪽으로 당긴다. 직교 카메라라 화면의 자리는 그대로다 */ A[i + 12] = x + e[8] * f; A[i + 13] = y + e[9] * f; A[i + 14] = z + e[10] * f; A[i + 15] = 1; C[j] = a; C[j + 1] = b; C[j + 2] = c; C[j + 3] = d; };
    for (const o of this.L) { if (o.t < 0) continue; const k = o.t / o.life, q = Math.exp(-o.drag * dt); o.vx *= q; o.vz *= q; o.vy *= 1 - (1 - q) * .45; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.rot += o.vr * dt; const g = Math.min(1, o.t / o.in) * Math.min(1, (1 - k) * (o.out || 1.8)), w = Math.min(1, k / (o.cool || .35)), a = o.c0, b = o.c1 || a; put(o.x, o.y, o.z, o.s0 + (o.s1 - o.s0) * (1 - (1 - k) ** 2), o.rot, a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w, o.a * g); }
    for (const o of now) put(o[0], o[1], o[2], o[3], 0, o[4], o[5], o[6], o[7]); now.length = 0; this.mesh.count = n; this.mesh.visible = n > 0; if (n) { this.mesh.instanceMatrix.needsUpdate = true; this.c.needsUpdate = true; } }
}
// 결계: 위에서 본 육각 격자, 아래로 흐르는 부호의 빛줄기, 가장자리로 갈수록 짙어지는 막. uP = 펼쳐진 정도(0~1), uA = 밝기
const DOME = { vertexShader: 'varying vec3 vP; varying vec3 vN; void main() { vP = position; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec3 vP; varying vec3 vN; uniform float uT, uP, uA, uR;
float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float hx(vec2 p) { p = abs(p); return max(dot(p, vec2(.5, .8660254)), p.x); }
void main() { vec3 p = normalize(vP); float la = asin(clamp(p.y, 0., 1.)), th = acos(clamp(p.y, 0., 1.)), lo = atan(p.z, p.x), up = la / 1.5707963;
  float front = uP * 1.12; if (up > front) discard; float edge = smoothstep(.1, 0., front - up) * step(uP, .995);
  float fr = pow(1. - abs(vN.z), 2.2); vec2 q = normalize(p.xz + 1e-5) * th * uR * .62; vec2 s = vec2(1., 1.7320508), a = mod(q, s) - s * .5, b = mod(q - s * .5, s) - s * .5, g = dot(a, a) < dot(b, b) ? a : b, id = q - g;
  float d = .5 - hx(g), line = smoothstep(.055, .0, d), rnd = h1(floor(id * 7. + .5)), tw = pow(max(0., sin(uT * (1.1 + rnd * 2.2) + rnd * 40.)), 14.);
  float ripple = smoothstep(.16, 0., abs(fract(th * .55 - uT * .42) - .5) * .9) ;
  float n = floor(uR * 7.), col = floor((lo / 6.2831853 + .5) * n), cu = fract((lo / 6.2831853 + .5) * n), sp = h1(vec2(col, 3.)), fl = fract(up * 1.1 + uT * (.16 + sp * .3) + sp * 9.), row = floor(up * 30.), bit = step(.42, h1(vec2(col, row + floor(uT * 5. * (.4 + sp))))) * step(.22, cu) * step(cu, .78) * step(.2, fract(up * 30.)) * step(fract(up * 30.), .85), rain = pow(fl, 5.) * bit * step(.35, sp) * smoothstep(.95, .45, up);
  vec3 c = mix(vec3(.16, .95, .62), vec3(.55, 1., .95), fr); float al = .035 + fr * .34 + line * (.13 + ripple * .3 + fr * .3) + tw * .17 + rain * .5 + edge * .9; gl_FragColor = vec4(c * (1. + edge + rain * .6), al * uA); }` };

export const SupFx = {
  supInit() {
    this.smk = new Sprites(this.root, cloudTex(), false, CAP, 6); this.lum = new Sprites(this.root, lightTex(), true, QCAP, 7); this.lnow = []; this.snow = []; this.cold = [];
    const ft = frostTex(), fg = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), dg = new T.SphereGeometry(1, 48, 20, 0, TAU, 0, Math.PI / 2); this.iceM = Array.from({ length: 3 }, () => { const m = new T.Mesh(fg, new T.MeshBasicMaterial({ map: ft, transparent: true, depthWrite: false, opacity: 0 })); m.visible = false; m.renderOrder = 1; this.root.add(m); return m; });
    this.domeM = Array.from({ length: 4 }, () => { const m = new T.Mesh(dg, new T.ShaderMaterial({ ...DOME, uniforms: { uT: { value: 0 }, uP: { value: 0 }, uA: { value: 1 }, uR: { value: 9 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); m.visible = false; m.renderOrder = 8; m.frustumCulled = false; this.root.add(m); return m; }); },
  supReset() { if (!this.smk) return; this.smk.L = []; this.lum.L = []; this.cold = []; },
  // ---- 궤도 포격 ----
  // 하늘에서 내리꽂히는 포탄과 꼬리 연기, 떨어질 자리
  drawStrike(s, f, al, dt) {
    const Q = this.part, L = this.disc.hit, T0 = s.tick + al, rich = this.gfx.fx; L[1].put(f.x, .21, f.y, 0, f.r * (1 + Math.sin(this.time * 6) * .015)); L[0].put(f.x, .13, f.y, 0, f.r);
    for (let i = 0; i < BOMB.n; i++) { const [x, y, at] = bombAt(f, i), u = (at - T0) / BOMB.fly; if (u <= 0 || u > 1) continue; const h = u * 30, X = x + u * 5.5, Z = y - u * 4, k = Math.max(1, 12 / this.zoom); this.items.shell.put(X, h + .5, Z, i, 6.5 * k, Math.PI + .16); L[1].put(x, .22, y, 0, .5 + u * 1.9); this.lnow.push([X + .15, h + 2.4 * k, Z - .1, 4.6 * k, 1, .62, .25, .85]);
      for (let j = 0; j < 5; j++) Q.fire.put(X + (j + 1) * .17, h + 1.7 * k + j * .8, Z - (j + 1) * .12, this.time * 9 + j, (2.6 - j * .42) * k); if (rich && R() < dt * 26) this.smk.add({ x: X + .2, y: h + 2, z: Z - .2, vy: .6, s0: .9, s1: 2.6, life: .8, c0: [.62, .6, .58], a: .42 }); } },
  // 포탄 한 발의 폭발: 섬광, 불덩이, 검은 연기 기둥, 사방으로 튀는 흙과 불티
  bomb(x, y) {
    this.rock(.3, x, y); if (!this.gfx.fx) return this.blast(x, y, 1.9); this.wave(x, y, BOMB.r * 1.5, .5); this.wave(x, y, BOMB.r * .9, .32); this.mark(x, y, 2.9, 14); const S = this.smk, q = this.slow > 1 ? .5 : 1;
    this.lum.add({ x, y: 1, z: y, s0: 14, s1: 8, life: .22, in: .01, c0: [1, .88, .62], a: 1, vr: 0 }); this.lum.add({ x, y: .8, z: y, s0: 4.6, s1: 9, life: .55, in: .02, c0: [1, .55, .18], c1: [.9, .22, .05], a: .9 });
    for (let i = 0; i < 5 * q; i++) { const a = R() * TAU, v = 1.6 + R() * 5; S.add({ x: x + Math.sin(a) * .5, y: .7 + R() * .7, z: y + Math.cos(a) * .5, vx: Math.sin(a) * v, vy: 2 + R() * 3, vz: Math.cos(a) * v, s0: 1.8, s1: 4.2 + R(), life: .8 + R() * .4, in: .03, c0: [1.25, .72, .26], c1: [.2, .17, .15], cool: .5, a: .9 }); }
    for (let i = 0; i < 7 * q; i++) S.add({ x: x + (R() - .5) * 1.6, y: 1 + i * .55, z: y + (R() - .5) * 1.2, vx: .5 + R() * .5, vy: 2.6 + i * .5 + R(), vz: -.3, drag: .7, t: -.12 - i * .05, s0: 1.9, s1: 5 + R() * 1.8, life: 3 + R() * 2.2, c0: [.2, .18, .17], c1: [.42, .4, .39], a: .85, out: 1.3 });
    for (let i = 0; i < 4 * q; i++) { const a = i * 1.57 + R(), v = 7.5 + R() * 3.5; S.add({ x, y: .5, z: y, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: .35, drag: 2.6, s0: 1.2, s1: 3.3, life: 1.2 + R() * .5, in: .04, c0: [.66, .58, .48], a: .55 }); }
    for (let i = 0; i < 11 * q; i++) { const a = R() * TAU, v = 3 + R() * 8; this.bit(i % 3 ? 'clod' : 'spark', x, .4, y, Math.sin(a) * v, 5 + R() * 9, Math.cos(a) * v, i % 3 ? 1 + R() * 1.5 : 1.5, .8 + R() * .6, { spin: 9, lit: !(i % 3) }); } },
  // 곡사포탄: 안쪽(피해 전부)과 특화로 커진 바깥쪽을 실제 범위 그대로 보여 준다
  shellHit(e) { const { x, y, r, r2 } = e; this.impact(x, y, e.s); if (!this.gfx.fx) return; this.wave(x, y, r, .4); const S = this.smk; for (let i = 0; i < 4; i++) S.add({ x: x + (R() - .5) * 1.4, y: .8 + i * .4, z: y + (R() - .5) * 1.4, vx: .4, vy: 1.8 + R(), t: -i * .04, s0: 1.3, s1: 3.2, life: 1.3 + R() * .7, c0: [.5, .4, .32], c1: [.48, .46, .44], a: .55, out: 1.4 }); this.lum.add({ x, y: .8, z: y, s0: r * 2.4, s1: r * 1.5, life: .25, in: .01, c0: [1, .74, .42], a: .9, vr: 0 }); if (!r2) return;
    this.wave(x, y, r2, .55); this.wave(x, y, r2 * .96, .62); this.rings.push({ x, y, r, r2, t: 0 }); for (let i = 0, n = 14; i < n; i++) { const a = i * TAU / n + R() * .3, d = (r + r2) / 2 + (R() - .5) * 1.6; this.lum.add({ x: x + Math.sin(a) * d, y: .6, z: y + Math.cos(a) * d, t: -.05 - R() * .08, s0: 2.1, s1: 3.3, life: .38, in: .03, c0: [1, .55, .2], a: .62 }); if (i % 2) S.add({ x: x + Math.sin(a) * d, y: .4, z: y + Math.cos(a) * d, vx: Math.sin(a) * 1.6, vy: .7, vz: Math.cos(a) * 1.6, t: -.08, s0: 1.1, s1: 2.6, life: .9 + R() * .4, c0: [.62, .5, .4], a: .5 }); this.bit('spark', x + Math.sin(a) * r, .4, y + Math.cos(a) * r, Math.sin(a) * 9, 2 + R() * 2, Math.cos(a) * 9, 1.2, .4, { lit: 1 }); } },
  // ---- 급속 냉각 ----
  // 냉기는 게임의 시간으로 흐른다. 멈추면 함께 멈추고, 불러온 판에서도 이어진다
  coldZone(f) { const { x, y, r } = f; if (this.cold.length > 2) this.cold.shift(); this.cold.push({ x, y, r, a: f.a, life: (f.b - f.a) / 20 + .9, t: 0, m: 0, sp: Array.from({ length: 34 }, (_, i) => { const k = i < 7 ? .22 : i < 18 ? .55 : .88, a = i * 2.4; return [Math.cos(a) * r * (k + (R() - .5) * .16), Math.sin(a) * r * (k + (R() - .5) * .16), R() * 6, .9 + R() * .9, k * .34]; }) }); },
  coldFx(x, y, r) {
    this.rock(.16, x, y); this.wave(x, y, r, .5); this.wave(x, y, r * 1.25, .75); this.wave(x, y, r * .6, .35); if (!this.gfx.fx) return; this.lum.add({ x, y: 1, z: y, s0: r * .8, s1: r * 3.1, life: .55, in: .02, c0: [.62, .9, 1], a: .95, vr: 0 });
    for (let i = 0; i < 20; i++) { const a = i * TAU / 20 + R() * .2, v = r * (1.5 + R() * .7); this.smk.add({ x, y: .6, z: y, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: .25, drag: 2.1, s0: 1.6, s1: 5.4, life: 1.9 + R() * 1.1, in: .05, c0: [.92, 1.1, 1.22], a: .85 }); this.bit('spark', x, .8, y, Math.sin(a) * v, 2 + R() * 4, Math.cos(a) * v, .6, .5, { lit: 1 }); } },
  drawCold(dt, now) {
    const Q = this.part; this.cold = this.cold.filter(c => { const t = (now - c.a) / 20; dt = Math.max(0, Math.min(dt, t - c.t)); c.t = t; return t >= 0 && t < c.life; }); this.iceM.forEach((m, i) => { const c = this.cold[i]; m.visible = !!c; if (!c) return; const g = 1 - (1 - Math.min(1, c.t / .38)) ** 3, o = Math.min(1, (c.life - c.t) / 1.1); m.position.set(c.x, .125 + i * .004, c.y); m.rotation.y = c.x; m.scale.set(c.r * g, 1, c.r * g); m.material.opacity = .92 * o; });
    for (const c of this.cold) { const end = Math.min(1, (c.life - c.t) / .7); for (const [a, b, q, s, d] of c.sp) { const u = Math.min(1, Math.max(0, (c.t - d) / .14)), k = u * (1 + Math.sin(u * Math.PI) * .35) * end; if (k > .02) Q.ice.put(c.x + a, (k - 1) * .3, c.y + b, q, s * k, 0, s * k * 1.25); }
      if (!this.gfx.fx) continue; const rate = this.slow > 1 ? 5 : 11; c.m += dt * rate * Math.min(1, c.life - c.t); while (c.m >= 1) { c.m--; const a = R() * TAU, d = Math.sqrt(R()) * c.r * .95; this.smk.add({ x: c.x + Math.sin(a) * d, y: .5 + R() * .7, z: c.y + Math.cos(a) * d, vx: Math.cos(a) * 1.1 + .3, vy: .12, vz: -Math.sin(a) * 1.1, drag: .25, s0: 2.6, s1: 6, life: 2.2 + R() * 1.4, in: .4, c0: [.86, 1.04, 1.18], a: .56, out: 1.5 }); const e = R() * TAU, h = Math.sqrt(R()) * c.r; this.lum.add({ x: c.x + Math.sin(e) * h, y: 3.4 + R() * 2, z: c.y + Math.cos(e) * h, vy: -1.5 - R(), vx: .5, drag: 0, s0: .42, s1: .26, life: 1.9, in: .2, c0: [.8, .96, 1], a: 1 }); } } },
  // ---- 보호막 ----
  drawDomes(s, F, al) {
    const D = this.domeM; let n = 0; const one = (x, y, r, age, left, h = .72) => { const m = D[n++]; if (!m) return; const u = m.material.uniforms, k = Math.min(1, age / 15), P = k * k * (3 - 2 * k); m.visible = true; m.position.set(x, .05, y); m.scale.set(r, r * h, r); u.uT.value = this.time; u.uP.value = P; u.uR.value = r; u.uA.value = left < 16 ? Math.max(0, left / 16) * (Math.sin(left * 2.6) > -.3 ? 1 : .35) : 1; this.ringw.put(x, .2, y, 0, r * 1.01); if (age < 14) this.lnow.push([x, r * h * P, y, 7 * (1 - age / 14) + 2, .4, 1, .75, .8 * (1 - age / 14)]); };
    for (const f of F) if (f.k === 'dome' && f.b > s.tick) one(f.x, f.y, f.r, s.tick + al - f.a, f.b - s.tick - al); if (s.fx.msh) for (const m of s.mechs()) if (m.su > s.tick) one(m.rx ?? m.x, m.ry ?? m.y, 3, 100 - (m.su - s.tick - al), m.su - s.tick - al, .95); for (; n < D.length; n++) D[n].visible = false; },
  drawSup(s, al, dt) {
    const F = s.ar ? s.ar.fx : s.sup?.fx || []; for (const f of F) if (f.k === 'strike' && f.b > s.tick) this.drawStrike(s, f, al, dt); this.drawDomes(s, F, al); for (const f of F) if (f.k === 'frost' && f.b > s.tick && !this.cold.some(c => c.a === f.a)) this.coldZone(f); this.drawCold(dt, s.tick + al); const L = this.disc.hit; this.rings = this.rings.filter(o => (o.t += dt) < .6); for (const o of this.rings) { const k = o.t / .6; if (k < .7) { L[1].put(o.x, .23, o.y, 0, o.r); L[1].put(o.x, .23, o.y, 0, o.r2); L[0].put(o.x, .16, o.y, 0, o.r2); } }
    this.smk.draw(dt, this.cam, this.snow); this.lum.draw(dt, this.cam, this.lnow); },
};
