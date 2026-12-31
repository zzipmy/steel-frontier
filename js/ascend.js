// 1.15: 티어가 오를 때의 연출. 본부에 빛을 모아 하늘로 쏘아 올리고, 흩어진 빛덩이가 공장 위로 내려앉은 뒤 새 티어를 알린다.
// 보여 주기만 하고 계산에는 관여하지 않는다. 진행은 연출을 시작하기 전에 이미 저장되어 있다
const R = Math.random, clamp = v => Math.max(0, Math.min(1, v)), ease = v => { v = clamp(v); return v * v * (3 - 2 * v); }, TAU = Math.PI * 2;
export const TINT = [null, [.7, .85, 1], [.07, .38, 1], [.03, .85, .34], [1, .2, .02], [.42, .1, 1], [1, .55, .16]]; // 티어마다의 빛깔(더해서 그리므로 짙게)
// 티어 up(2~6)의 연출 크기. 한 단계마다 모두 커진다
export const SHOW = up => { const n = up - 1; return {
  n, charge: .9 + .16 * n, // 빛을 모으는 시간(초)
  wide: .9 + .55 * n, // 빛기둥의 굵기(칸)
  sides: 2 * (n - 1), // 둘레에서 먼저 솟는 작은 기둥
  shots: 1 + (n >> 1), // 쏘아 올리는 횟수
  orbs: [0, 40, 72, 116, 172, 250][n], // 하늘에서 흩어져 내리는 빛덩이
  spray: [0, 16, 26, 38, 52, 70][n], // 본부에서 솟는 빛덩이
  coils: n + 2, rings: n, helix: Math.max(0, n - 3), // 레일의 고리, 땅에 번지는 고리, 기둥을 감는 빛줄
  reach: 9 + 4 * n, rock: .14 + .055 * n, dim: .6 + .06 * n, hold: 2 + .12 * n }; };
const GAP = .42, SAY = .9, RISE = 95, TOP = 64; // 이어 쏘는 간격, 첫 발에서 알림까지, 솟는 속도, 기둥 높이
export const lasts = up => { const S = SHOW(up); return S.charge + SAY + S.hold; };

export class Ascend {
  constructor(X) { this.X = X; this.orbs = []; this.motes = []; this.on = false; }
  start(up, name, done) {
    const V = this.X.view, h = this.X.sim.hub, G = V.gfx; Object.assign(this, { up, S: SHOW(up), done, t: 0, on: true, said: false, fired: 0, side: 0, orbs: [], motes: [], mt: 0, x: h.x + 1.5, z: h.y + 1.5, calm: !G.anim, lean: !G.fx, back: [V.x, V.z, V.zoom, V.pitchTo], c: TINT[up] });
    this.src = [...this.X.sim.ents.values()].filter(e => e !== h && Math.hypot(e.x - this.x, e.y - this.z) < 13 + up * 2); V.fly = null; V.asc = this; V.lights();
    const el = document.getElementById('asc'); el.hidden = false; el.className = this.calm ? 'calm' : ''; el.style.setProperty('--c', `rgb(${this.c.map(v => Math.round((v * .8 + .2) ** .45 * 255))})`); el.innerHTML = `<div class="ascT"><small>티어 상승</small><b>티어 ${up}</b><i>${name}</i><p>${[1, 2, 3, 4, 5, 6].map(k => `<u class="${k < up ? 'y' : k === up ? 'n' : ''}"></u>`).join('')}</p></div><em>누르면 넘어갑니다</em>`;
    el.onpointerdown = e => { e.preventDefault(); if (this.t > .5) this.end(); }; document.body.classList.add('asc'); this.X.sound.rise(this.S.n, this.S.charge);
  }
  // 카메라, 밝기, 발사 시각. 화면을 그리기 전에 부른다
  step(dt) {
    if (!this.on) return; const V = this.X.view, S = this.S, t = this.t += dt, C = S.charge, E = lasts(this.up), p = V.pitch * Math.PI / 180, wide = Math.min(V.w / 21, V.h / (39 + 3.4 * S.n));
    const u = this.calm ? 1 : ease(t / .6), out = this.calm ? 0 : ease((t - E + .75) / .75), k = u * (1 - out), kick = this.calm ? 0 : clamp(1 - (t - C) / .7) * (t > C), Z = Math.max(12, Math.min(26, wide)) * (1 - .07 * kick), [bx, bz, bk, bp] = this.back;
    V.fly = null; V.zoom = bk * (Z / bk) ** k; V.x = bx + (this.x - bx) * k; V.z = bz + (this.z - .23 * V.h / V.zoom / Math.sin(p) - bz) * k; V.pitchTo = this.calm || out > 0 ? bp : Math.min(bp, 42);
    V.dim = this.lean ? 0 : t < C ? S.dim * ease(t / C) : this.calm ? S.dim * (1 - ease((t - C) / (E - C))) : (S.dim * .8 * (1 - ease((t - C - 1) / (E - C - 1)))) - .75 * clamp(1 - (t - C) / .3);
    if (!this.lean) { if (t < C) for (this.mt += dt * (26 + 26 * S.n); this.mt > 1; this.mt--) this.mote(); while (this.side < S.sides && t >= C - .55 + .5 * this.side / S.sides) { this.side++; this.X.sound.launch(0, this.side); } }
    while (this.fired < (this.lean ? 1 : S.shots) && t >= C + GAP * this.fired) this.fire(this.fired++);
    if (!this.said && t >= C + SAY) { this.said = true; document.getElementById('asc').classList.add('on'); this.X.sound.fanfare(S.n); }
    if (t >= E) this.end();
  }
  mote() { const S = this.S, e = this.src.length && R() < .55 ? this.src[R() * this.src.length | 0] : null, a = R() * TAU, r = 5 + R() * (4 + S.n * 1.6); if (this.motes.length < 260) this.motes.push({ x: e ? e.x + .5 - this.x : Math.cos(a) * r, z: e ? e.y + .5 - this.z : Math.sin(a) * r, y: e ? .8 : R() * 5, t: 0, d: .45 + R() * .35, s: .5 + R() * .5, w: (R() - .5) * 1.6 }); }
  fire(i) {
    const V = this.X.view, S = this.S, big = i ? .6 : 1; this.X.sound.launch(S.n * big, 0); if (!i) navigator.vibrate?.([30, 30, 60 + S.n * 25]); if (!this.calm) V.rock(S.rock * big); if (this.lean) return;
    for (let j = 0; j < 8 + 5 * S.n; j++) { const a = R() * TAU, r = 1.8 + R() * 1.2; V.puffAt(this.x + Math.cos(a) * r, .3, this.z + Math.sin(a) * r, R() * .5, 1.2); } for (let j = 0; j < 14 + 8 * S.n; j++) { const a = R() * TAU, v = 4 + R() * (5 + S.n * 2); V.bit('spark', this.x, 1.8, this.z, Math.cos(a) * v, 3 + R() * 7, Math.sin(a) * v, .8 + R() * .7, .4 + R() * .5, { lit: 1 }); }
    const q = this.calm ? .5 : 1, w = S.reach; for (let j = 0; j < S.spray * q * big; j++) { const a = R() * TAU, v = 2 + R() * w * .42; this.orb(this.x, 2.2, this.z, Math.cos(a) * v, 15 + R() * (13 + S.n * 2), Math.sin(a) * v, 0); }
    for (let j = 0; j < S.orbs / S.shots * q; j++) { const a = R() * TAU, v = (1.5 + R() * w) * 1.5, y = 13 + R() * 26; this.orb(this.x, y, this.z, Math.cos(a) * v, 3 + R() * 9, Math.sin(a) * v, y / RISE); }
  }
  orb(x, y, z, vx, vy, vz, wait) { const old = this.up > 2 && R() < .1 * this.S.n ? TINT[2 + (R() * (this.up - 2) | 0)] : null; this.orbs.push({ x, y, z, vx, vy, vz, wait, t: 0, f: 0, s: (.42 + R() ** 2 * .75) * (1 + .05 * this.S.n), c: R() < .16 ? [1, 1, 1] : old || this.c, w: R() * 6, g: 4.5 + R() * 3.5 }); }
  end() { if (!this.on) return; const V = this.X.view; this.on = false; V.dim = 0; [V.x, V.z, V.zoom, V.pitchTo] = this.back; V.fly = null; document.body.classList.remove('asc'); const el = document.getElementById('asc'); el.hidden = true; el.onpointerdown = null; el.innerHTML = ''; const f = this.done; this.done = null; f?.(); }
  drop() { this.done = null; this.end(); this.orbs = []; } // 다른 판을 열면 조용히 접는다
  // 빛은 모두 더해서 그린다. 화면을 다 그리기 직전에 부른다
  draw(dt, V) {
    const L = V.lights(), P = [L.beam, L.dot, L.halo], pr = -V.pitch * Math.PI / 180; P.forEach(q => q.begin()); if (this.on) for (const q of [...Object.values(V.badge), ...Object.values(V.port), ...Object.values(V.pw), V.pb]) q.n = 0; // 표시와 막대는 잠시 감춘다
    const dot = (x, y, z, s, c, k) => { L.dot.put(x, y, z, 0, s, pr); L.dot.tint(c, k); }, beam = (x, y, z, w, h, c, k) => { L.beam.put(x, y, z, 0, w, 0, h); L.beam.tint(c, k); }, halo = (x, y, z, r, c, k) => { L.halo.put(x, y, z, 0, r); L.halo.tint(c, k); }, W = [1, 1, 1];
    for (const o of this.orbs) { if ((o.wait -= dt) > 0) continue; o.t += dt; const a = Math.exp(-dt * 1.5); if (!o.f) { o.vx *= a; o.vz *= a; o.vy += (-o.g - o.vy) * (1 - Math.exp(-dt * 1.7)); o.x += (o.vx + Math.sin(o.t * 3 + o.w) * .7) * dt; o.y += o.vy * dt; o.z += (o.vz + Math.cos(o.t * 2.6 + o.w) * .5) * dt; if (o.y < .3) { o.y = .3; o.f = .001; } } else o.f += dt * 1.7;
      const b = clamp(o.t * 8) * (1 - o.f) * (.82 + .18 * Math.sin(o.t * 11 + o.w)); if (o.f) halo(o.x, .2, o.z, .3 + o.f * 1.5, o.c, .8 * b); else for (let j = 1; j < 4; j++) dot(o.x - o.vx * .035 * j, o.y - o.vy * .035 * j, o.z - o.vz * .035 * j, o.s * (1.5 - .3 * j), o.c, b * (.42 - .1 * j)); dot(o.x, o.y, o.z, o.s * 2.2, o.c, b * .8); dot(o.x, o.y, o.z, o.s * .7, W, b * .9); }
    this.orbs = this.orbs.filter(o => o.f < 1 && o.t < 12); if (this.on) this.main(dt, V, dot, beam, halo, W); else if (!this.orbs.length) V.asc = null; P.forEach(q => q.end());
  }
  main(dt, V, dot, beam, halo, W) {
    const { S, t, x, z, c } = this, C = S.charge, E = lasts(this.up), g = clamp(t / C), u = t - C, gone = 1 - ease((t - E + .7) / .7), tall = 2.6 + S.coils * 1.15, spin = this.calm ? 0 : t;
    for (const m of this.motes) { m.t += dt / m.d; const k = 1 - m.t * m.t, a = m.w * m.t, X = m.x * Math.cos(a) - m.z * Math.sin(a), Z = m.x * Math.sin(a) + m.z * Math.cos(a); dot(x + X * k, m.y * k + 2.2 * (1 - k), z + Z * k, m.s * 1.2, c, clamp(m.t * 5) * .9); } this.motes = this.motes.filter(m => m.t < 1);
    V.lp.aura.put(x, .17, z, 0, (7 + 2.6 * S.n) * (u < 0 ? .4 + .6 * g : 1.2 + .5 * clamp(1 - u * 2))); V.lp.aura.tint(c, (u < 0 ? .75 * g : .5 + .8 * clamp(1 - u * 1.6)) * gone); if (!this.lean) {
      // 두 가닥 레일과 고리: 아래부터 하나씩 켜지고, 쏘는 순간 밖으로 튕겨 나간다
      const r0 = u < 0 ? 1 : clamp(1 - u * 2.2); if (r0 > 0) { const rise = tall * ease(g * 1.5); for (const q of [-1, 1]) { beam(x + q * 1.35, .3, z, .5, rise * 1.35, c, .9 * r0 * clamp(g * 3)); beam(x + q * 1.35, .3, z, .16, rise * 1.35, W, r0 * clamp(g * 3)); } for (let i = 0; i < S.coils; i++) { const l = clamp((g - .15 - .7 * i / S.coils) * 9); if (l) halo(x, 2 + i * 1.15, z, (1.9 + (u < 0 ? Math.sin(spin * 14 - i) * .06 : u * 14)), c, l * r0 * (.8 + .5 * (g > .92))); } if (g > .3 && u < 0 && !this.calm) for (let i = 0; i < 1 + (S.n >> 1); i++) if (R() < .5) { const y = 1.8 + R() * rise * .8; V.zap(x - 1.35, y, z, x + 1.35, y + (R() - .5), z); } dot(x, 2.4, z, (1.2 + S.n * .5) * g * 2.2, c, .9 * r0 * g); dot(x, 2.4, z, (1 + S.n * .3) * g, W, r0 * g); }
      for (let i = 0; i < this.side; i++) { const s = t - (C - .55 + .5 * i / S.sides), a = ((i >> 1) / S.sides + (i % 2) / 2) * TAU + .5, X = x + Math.cos(a) * (3.4 + .3 * S.n), Z = z + Math.sin(a) * (3.4 + .3 * S.n), h = Math.min(TOP * .8, 1 + s * RISE), k = (s < .35 ? 1 : .3 + .7 * Math.exp(-(s - .35) * 3)) * gone; beam(X, .1, Z, 1.1 + .12 * S.n, h, c, .7 * k); beam(X, .1, Z, .3, h, W, .8 * k); dot(X, h, Z, 2.4, W, s < .5 ? 1 : 0); halo(X, .2, Z, .5 + Math.min(1.4, s * 5), c, .8 * k); } }
    if (u < 0) return;
    // 본 기둥: 앞머리가 올라간 만큼 자라고, 이어 쏠 때마다 다시 굵어진다
    let last = 0; for (let i = 0; i < this.fired; i++) last = Math.max(last, clamp(1 - (u - GAP * i - .25) * 1.5)); const h = Math.min(TOP, 3 + u * RISE), k = (.3 + .7 * last) * gone, w = S.wide * (.45 + .55 * last) * (this.calm ? 1 : 1 + Math.sin(t * 31) * .04); beam(x, .4, z, w * 4.2, h, c, .3 * k); beam(x, .4, z, w * 1.9, h, c, .75 * k); beam(x, .4, z, w * .5, h, W, k);
    if (this.lean) return; for (let i = 0; i < this.fired; i++) { const s = u - GAP * i, y = 3 + s * RISE; if (y < TOP) { beam(x, Math.max(.4, y - 13), z, w, 13, W, .9); dot(x, y, z, 5 + S.n * 1.3, c, 1); dot(x, y, z, 2.4 + S.n * .5, W, 1); }
      for (let j = 0; j <= S.n + 1; j++) { const v = s - (3 + j * 5) / RISE, l = .75; if (v > 0 && v < l) halo(x, 5 + j * 5, z, 1.2 + (2.4 + S.n * .9) * Math.sqrt(v / l), c, 1.1 * (1 - v / l)); } // 기둥을 따라 솟는 고리
      if (!i || S.n > 3) for (let j = 0; j < (i ? 1 : S.rings); j++) { const v = s - j * .13, l = 1; if (v > 0 && v < l) halo(x, .22, z, 1.5 + S.reach * (1 - (1 - v / l) ** 2), j ? c : W, 1.2 * (1 - v / l)); } }
    for (let q = 0; q < S.helix; q++) for (let i = 0; i < 46; i++) { const y = 1 + i * .8, a = y * .55 - spin * 7 + q * Math.PI, r = S.wide * .62 + .5; if (y < h) { dot(x + Math.cos(a) * r, y, z + Math.sin(a) * r, .95, i % 3 ? c : W, .85 * k); } }
  }
}
