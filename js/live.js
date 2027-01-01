// 1.11에서 더한 그림: 건물이 지금 무엇을 하는지 보여 주는 움직임과 빛.
// CPU 장착, 양수기의 펌핑, 축전지의 충전량, 발전소의 가동. 계산에는 손대지 않고 sim의 값을 읽기만 한다
import * as T from '../lib/three.module.min.js';
import { BUILD, TPS } from './data.js';
import './sim.js'; import { OCSEC } from './war.js';
export const rgb = h => new T.Color(h).toArray(), mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const GREY = rgb('#79838a'), SKY = rgb('#7fe0ff'), PALE = rgb('#d6f6ff'), ELEC = rgb('#3fa9ff'), CORE = rgb('#d3efff'), WATER = rgb('#3f9fce'), FOAM = rgb('#d5eef6'), HOT = rgb('#ff8a2b'), LAVA = rgb('#ff5a1f'), SUNNY = rgb('#ffe3a0'), WINDOW = rgb('#ffd98a'), RED = rgb('#ff3d2e'), CHER = rgb('#39c6ff'), COIL = rgb('#ffcf5a'), DARK = rgb('#3a3226');
const hash = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// ---- 숫자로 된 판단 (시험할 수 있게 따로 둔다) ----
export const charge = net => { const cap = net ? net.batts.length * BUILD.batt.cap * (net.bk || 1) : 0; return cap ? Math.max(0, Math.min(1, net.en / cap)) : 0; };
export const cells = f => Math.floor(f * 4 + 1e-6); // 다 찬 네모의 수. 25%마다 하나
export const battMode = net => !net ? 'none' : net.dis > .5 ? 'out' : net.chg > .5 ? 'in' : 'idle';
export const pumpHard = e => e.rate >= BUILD[e.type].rate * .6; // 물가에서 퍼 올리는가, 지하수인가
export const ocProg = (e, tick, al = 0) => e.ow ? Math.max(0, Math.min(1, 1 - (e.ow[1] - tick % TPS - al) / (OCSEC * TPS))) : 0;

export const Live = {
  // 두 점 사이의 꺾인 파란 번개
  arc(x, y, z, a, b, c, w, seed, j = .22) { let p = [x, y, z]; const B = this.lp.box; for (let i = 1; i <= 4; i++) { const k = i / 4, q = i < 4 ? j : 0, r = n => (hash(seed + i * 3.7 + n) - .5) * 2 * q, g = [x + (a - x) * k + r(1), y + (b - y) * k + r(2) * .7, z + (c - z) * k + r(3)]; B.seg(...p, ...g, w * 2.1, ELEC, .75); B.seg(...p, ...g, w, CORE); p = g; } },
  // CPU 장착: 칩이 내려와 꽂히는 모습과 파란 진행 막대
  liveOc(e, x, z, n, s, al, at) {
    const p = ocProg(e, s.tick, al), y = 1.25 + n * .4, w = Math.max(n * 1.8, 1.5), h = Math.max(1.25, 30 / this.zoom), Z = z - n - .05, S = Math.max(1.2, 24 / this.zoom), u = at ? (at * .55) % 1 : .5, drop = u < .7 ? Math.min(1, u / .55) : 1;
    this.pb.bar(x, y, Z, w + .12, h * 1.6); this.pw.cpu.bar(x - w * (1 - p) / 2, y + .03, Z + .01, w * Math.max(.02, p), h);
    this.part.cpu.put(x, 2.5 + n * .3 - drop * drop * .8, z, .6, S); if (this.gfx.fx && at && u > .5 && this.zoom > 7) for (let i = 0; i < 3; i++) { const q = i * 2.094 + Math.floor(at * 9), r = .3 * S; this.arc(x, 1.7 + n * .3, z, x + Math.cos(q) * r * 1.9, 1.5, z + Math.sin(q) * r * 1.9, .03, Math.floor(at * 12) + i * 9 + e.id, .1); }
  },
  // 양수기: 두 원통의 피스톤이 엇갈려 오르내린다. 물가에서는 크고 빠르게, 지하수는 작고 느리게
  livePump(e, x, z, on, mv, t) {
    const hard = pumpHard(e), v = hard ? 7.5 : 1.7, A = hard ? .3 : .11, k = mv ? t * v + e.id : 1, P = this.part.piston, B = this.lp.ball; for (const i of [0, 1]) { const c = Math.sin(k + i * Math.PI); P.put(x - .44 + i * .88, .86 + (mv ? c * A : i ? -.1 : .1), z - .22, 0); }
    this.lp.box.put3(x, .44, z + .72, 0, .5, .12, .06, on ? mix(WATER, FOAM, hard ? .35 + .3 * Math.sin(k * 2) : 0) : DARK, on ? 1 : .6); if (!mv || !this.gfx.fx || this.zoom < 9) return;
    if (hard) for (let i = 0; i < 10; i++) { const u = (t * 1.5 + i * .1) % 1, s = i % 2 ? 1 : -1, q = hash(i + Math.floor(t * 1.5 + i * .1) * 7); B.put3(x + s * (.44 + u * (.35 + q * .3)), .75 + Math.sin(u * 2.7) * .75 - u * .55, z - .22 + (q - .4) * u * 1.3, 0, .07 * (1.3 - u), .1 * (1.3 - u), .07 * (1.3 - u), i % 3 ? WATER : FOAM); }
    else { const u = (t * .45 + e.id * .3) % 1; if (u < .5) B.put3(x + .44, .62 - u * u * 1.6, z + .12, 0, .055, .08, .055, WATER); } },
  // 축전지: 네모 하나가 25%. 충전하면 다음 네모가 은은하게 숨쉬고, 방전하면 둘레에 파란 전기가 튄다
  liveBatt(e, x, z, at) {
    const n = e.net, f = charge(n), k = cells(f), B = this.lp.box, live = e.brk ? 'none' : battMode(n); if (n) { if (live === 'in' || live === 'out') { n._bm = live; n._bt = this.time; } } const md = live === 'none' ? 'none' : n._bm && this.time - n._bt < .6 ? n._bm : 'idle', br = at ? .5 + .5 * Math.sin(at * 2.4) : .6; // 잠깐 멎는 순간에도 표시가 깜빡이지 않게 0.6초 이어 준다
    for (let i = 0; i < 4; i++) { const X = x - .63 + i * .42; let c = GREY, m = .55; if (i < k) { c = md === 'in' ? mix(SKY, PALE, br * .8) : SKY; m = 1; } else if (i === k && md === 'in') { c = mix(GREY, SKY, .12 + br * .4); m = .55 + br * .2; } B.put3(X, 1, z, 0, .33, .13, 1.2, c, m); }
    B.put3(x, .4, z + .765, 0, 1.5, .1, .03, DARK, .5); if (f > .005) B.put3(x - .75 * (1 - f), .4, z + .775, 0, 1.5 * f, .11, .035, md === 'in' ? mix(SKY, PALE, br * .5) : SKY);
    if (md === 'in' && this.zoom > 7) this.lp.aura.put3(x, .11, z, 0, 4, 1, 4, SKY, .22 + br * .26);
    if (md === 'out' && this.zoom > 6) { const T0 = Math.floor(at * 13); for (let i = 0; i < 4; i++) { const sd = T0 + i * 31 + e.id * 7; if (at && hash(sd) < .4) continue; const a = hash(sd + 1) * 6.283, b = a + .7 + hash(sd + 2) * .7, r = 1.02 + hash(sd + 3) * .25; this.arc(x + Math.cos(a) * r, .25 + hash(sd + 4) * .85, z + Math.sin(a) * r, x + Math.cos(b) * (r + .1), .2 + hash(sd + 5) * .8, z + Math.sin(b) * (r + .1), .035, sd); } }
  },
  // 돌아가는 발전소: 연기, 빛, 움직임. 출력이 클수록 세다
  livePlant(e, x, z, K, s, dt, at, dark) {
    const ty = e.type, Q = this.part, { box, ball, ring, haze, aura } = this.lp, L = e.load || 0, near = this.zoom > 8, w = Math.sin(at * 5 + e.id), P = (k, X, Y, Z, gap, q) => this.smoke(e, X, Y, Z, dt, gap, k, q);
    const run = !e.brk && (K === 'gen' ? !!e.on : K === 'solar' ? s.daylight() > .05 : !!e.net), go = run && (K !== 'gen' || L > .02); // run: 켜짐, go: 전기를 내는 중
    if (ty === 'gen') { if (go) e._r = (e._r || 0) + dt * (3 + L * 7); Q.flyw.spin(x + 1, .62, z + .1, Math.PI / 2, this.gfx.anim ? e._r || 0 : 0); if (run) { box.put3(x - .66, .35, z + .785, 0, .3, .24, .03, mix(LAVA, HOT, .5 + .5 * w)); if (near) aura.put3(x - .66, .16, z + 1.1, 0, 1.305, 1, 1.015, HOT, .25 + .08 * w); } if (go) { ball.put3(x - .66, 1.7, z - .5, 0, .15, .06, .15, HOT, .8 + .2 * w); P('soot', x - .66, 1.75, z - .5, .3 - L * .16, 1 + L * .5); } return; }
    if (ty === 'diesel') { if (go) e._r = (e._r || 0) + dt * (6 + L * 10); const r = e._r || 0; [-.5, -.17, .17, .5].forEach((o, i) => Q.pcap.put(x - .25, .92 + (go && at ? Math.sin(r * 1.6 + i * 1.571) * .09 : 0), z + o)); Q.flyw.spin(x + .58, .45, z + .6, 0, this.gfx.anim ? r : 0, .62); if (go) P('soot', x + .62, 1.6, z + .72, .2 - L * .12, .9 + L * .7); return; }
    if (ty === 'turb') { if (run) { ball.put3(x + .87, .9, z, 0, .05, .42, .42, mix(LAVA, HOT, .5 + .5 * w)); if (go) { ball.put3(x + .95 + L * .18, .9, z, 0, .16 + L * .28 + .03 * w, .26, .26, HOT); ball.put3(x + .95 + L * .1, .9, z, 0, .1 + L * .3 + .02 * w, .14, .14, SUNNY); P('steam', x + 1.05, 1.9, z - .7, .34 - L * .18, 1 + L * .5); } } return; }
    if (ty === 'cc') { if (go) e._r = (e._r || 0) + dt * (3 + L * 8); for (const o of [-.95, .95]) Q.fan2.put(x - .8, 1.6, z + o, this.gfx.anim ? (e._r || 0) * Math.sign(o) : 0); if (run) { for (let i = 0; i < 5; i++) box.put3(x - 1.56 + i * .38, 1.02, z + 1.665, 0, .24, .16, .06, WINDOW, .85 + .15 * Math.sin(at * 2 + i)); if (!at || Math.sin(at * 3.2) > 0) for (const o of [.65, 1.4]) ball.put3(x + o, 2.46, z - 1.1, 0, .1, .1, .1, RED); } if (go) { const i = e._n = ((e._n || 0) + 1) % 3; if (i === 0) P('steam', x + 1, 2.1, z + .85, .22 - L * .12, 1.7 + L * .8); else P('puff', x + (i > 1 ? .65 : 1.4), 2.45, z - 1.1, .22 - L * .12, .8 + L * .5); } return; }
    if (ty === 'thor') { if (run) { const b = .5 + .5 * Math.sin(at * 2.2); ring.put3(x - .7, .9, z - .6, 0, 1.17, 1.3, 1.17, CHER, .55 + .45 * b); ring.put3(x - .7, 1.52, z - .6, 0, .42 + b * .05, 1, .42 + b * .05, CHER, 1 - .4 * b); if (near) aura.put3(x - .7, .95, z - .6, 0, 4.35, 1, 4.35, CHER, .12 + .14 * b); for (let i = 0; i < 5; i++) box.put3(x - 1.55 + i * .35, .5, z + 1.8, 0, .22, .16, .05, WINDOW); } if (go) P('steam', x + 1.12, 1.95, z + 1.05, .24 - L * .15, 1.6 + L * 1.1); return; }
    if (ty === 'fusion') { if (!run) return; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, u = at ? Math.max(0, Math.cos(a * 2 - at * 6)) : .6; ball.put3(x + Math.cos(a) * 1.18, 1.24, z + Math.sin(a) * 1.18, 0, .15, .08, .15, mix(DARK, COIL, .25 + u * .75)); } const b = .5 + .5 * Math.sin(at * 7); ball.put3(x, 2.05, z, 0, .2 + b * .06, .2 + b * .06, .2 + b * .06, PALE); aura.put3(x, 1.3, z, 0, 4.93, 1, 4.93, CHER, .16 + .12 * b); if (go && this.gfx.fx && near) { const T0 = Math.floor(at * 11); for (let i = 0; i < 1 + Math.round(L * 2); i++) { const sd = T0 + i * 17 + e.id, a = hash(sd) * 6.283; this.arc(x, 2, z, x + Math.cos(a) * 1.18, 1.25, z + Math.sin(a) * 1.18, .04, sd, .25); } } return; }
    if (ty === 'geo') { if (!run) return; const b = .5 + .5 * Math.sin(at * 1.9); ball.put3(x - .3, 1.42, z - .2, 0, .43, .06, .43, mix(LAVA, HOT, b * .7)); if (near) aura.put3(x - .3, 1.5, z - .2, 0, 2.465, 1, 2.465, LAVA, .18 + .14 * b); e._r = (e._r || 0) + dt * 6; Q.flyw.spin(x + .85, .55, z + 1.53, 0, this.gfx.anim ? e._r : 0, .7); P('steam', x - .3, 1.65, z - .2, .16, 1.7); return; }
    if (ty === 'hydro') { if (!run) return; const a = -e.dir * Math.PI / 2, c = Math.cos(a), q = Math.sin(a), v = .5 + (e.vn || 0) * .05; for (let i = -1; i < 2; i++) for (let j = 0; j < 5; j++) { const u = at ? (at * v + j * .2 + i * .07) % 1 : j * .2, r = 1.32 + u * .95, o = i * .8 + (hash(j + i * 9) - .5) * u * .5, m = .13 + u * .12; ball.put3(x + o * c - r * q, .4 - u * u * .3, z - o * q - r * c, a, m, m * .6 * (1.1 - u * .6), m * 1.3, mix(WATER, FOAM, .35 + ((j + i + 9) % 3) * .3)); } return; }
    if (ty === 'csp') { if (!run) return; const day = 1 - dark, b = .5 + .5 * Math.sin(at * 2); ball.put3(x, 2.75, z, 0, .38 + b * .05, .34, .38 + b * .05, mix(HOT, SUNNY, day * .8)); if (near && day > .3) for (let i = 0; i < 12; i++) { const an = i * 6.2832 / 12, k = at ? Math.max(0, Math.cos(an * 2 - at * 1.3)) : .5; if (k > .05) haze.seg(x + Math.cos(an) * 1.62, .5, z + Math.sin(an) * 1.62, x, 2.7, z, .1, SUNNY, k * .5 * day); } return; }
    if (ty === 'orb') { if (!run) return; const b = .5 + .5 * Math.sin(at * 4); haze.put3(x, 5.2, z, 0, .34 + b * .1, 6.4, .34 + b * .1, CHER, .35 + b * .15); ball.put3(x, 2.02, z, 0, .16 + b * .05, .16 + b * .05, .16 + b * .05, PALE); for (let i = 0; i < 3; i++) { const u = at ? (at * .45 + i / 3) % 1 : i / 3, r = .3 + (1 - u) * 1.1; ring.put3(x, 1.35 + (1 - u) * 3.6, z, 0, r, 1, r, CHER, .3 + u * .7); } return; }
    if (ty === 'solar') { const d = s.daylight(); if (!run || !near) return; const u = at ? (at * .16 + e.id * .137) % 1 : .5; if (u < .5) { const X = x - .85 + u * 3.4, k = Math.sin(u * 6.283) * d; haze.seg(X, .69, z - .8, X, .315, z + .8, .16, PALE, k * .6); haze.seg(X + .2, .69, z - .8, X + .2, .315, z + .8, .05, PALE, k * .7); } return; }
    if (ty === 'wind') { if (run && dark > .3 && (!at || Math.sin(at * 2.6 + e.id) > .2)) ball.put3(x, 2.62, z - .1, 0, .08, .08, .08, RED); }
  },
};
