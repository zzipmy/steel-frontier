// 1.20에서 더한 체계: 적의 수도. 첫 지역의 오른쪽 위 끝에 하나뿐인 요새로, 우리 티어가 오를 때마다 자라고 세력을 넓힌다. 마지막 티어에 올라야 껍질을 뚫을 수 있다. sim.js가 Sim에 붙인다
import { NEST, TPS, TIER } from './data.js';
import { DEFS } from './war.js';
import { W, H } from './sim.js';
import { flowOf } from './tiers.js';

export const CAPXY = [482, 30], CAPR = 19, LAST = TIER.length; // 자리, 둘레를 비우는 반지름, 껍질이 뚫리는 티어
export const CAPMIN = 120; // 수도의 내구도가 다 차는 데 드는 시간(초)만큼만 깎인다. 모아 둔 20%를 빼면 아무리 강해도 1분 반은 걸린다
export const SHELLED = .03, SHELLMIN = .5; // 마지막 티어 전에는 피해의 3%만 들어가고, 내구도가 절반 아래로 내려가지 않는다
// 티어마다의 수도. hp 내구도, 나머지는 war.js의 RANK와 같은 뜻. wall = 성벽 수, col = 거느리는 군락 수, gap = 새 군락을 내는 간격(분), from = 새 군락이 본부에 다가올 수 있는 거리(칸)
export const CAPT = [null,
  { hp: 7000,  rh: 1.5, dmg: 1.8, def: [5, 4, 2], pod: 8, wall: 10, out: [2, 4], uh: 1.6, ud: 0.8, burst: 9, el: .2, col: 0, gap: 0, from: 999, men: { ram: 4, spit: 3, shell: 2, siege: 2 } },
  { hp: 11000, rh: 1.8, dmg: 1.95, def: [6, 5, 3], pod: 10, wall: 13, out: [2, 4], uh: 1.75, ud: 0.85, burst: 10, el: .24, col: 2, gap: 12, from: 190, men: { ram: 4, spit: 4, shell: 3, siege: 3, mend: 1 } },
  { hp: 16000, rh: 2.1, dmg: 2.1, def: [7, 6, 4], pod: 12, wall: 16, out: [2, 5], uh: 1.9, ud: 0.9, burst: 11, el: .28, col: 4, gap: 10, from: 160, men: { ram: 5, spit: 4, shell: 3, burst: 2, siege: 4, mend: 1 } },
  { hp: 22000, rh: 2.4, dmg: 2.25, def: [8, 7, 5], pod: 14, wall: 19, out: [3, 5], uh: 2.05, ud: 0.92, burst: 12, el: .32, col: 6, gap: 9, from: 135, men: { ram: 5, spit: 5, shell: 4, split: 1, siege: 5, mend: 2 } },
  { hp: 29000, rh: 2.7, dmg: 2.4, def: [10, 8, 5], pod: 16, wall: 22, out: [3, 6], uh: 2.2, ud: 0.94, burst: 13, el: .36, col: 9, gap: 8, from: 112, men: { ram: 6, spit: 6, shell: 5, split: 2, siege: 6, mend: 2 } },
  { hp: 36000, rh: 3, dmg: 2.55, def: [12, 10, 6], pod: 18, wall: 26, out: [3, 6], uh: 2.3, ud: 0.96, burst: 14, el: .4, col: 12, gap: 7, from: 92, men: { ram: 7, spit: 7, shell: 6, split: 3, siege: 7, mend: 3 } },
];
// 지도 만들기: 수도 자리를 비우고, 길이 없으면 본부 쪽으로 길을 낸다
export function seatCapital(land, ore, amt, nests, c = W / 2) {
  const [X, Y] = CAPXY, clear = (x, y, r, o) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const a = x + i, b = y + j; if (a < 1 || b < 1 || a >= W - 1 || b >= H - 1 || i * i + j * j > r * r) continue; const k = b * W + a; land[k] = 0; if (o) ore[k] = amt[k] = 0; } };
  clear(X, Y, CAPR, 1); const F = flowOf(land), at = (x, y) => F[(y >> 2) * (W >> 2) + (x >> 2)]; if (at(X, Y) === 65535) { const L = Math.hypot(c - X, c - Y); for (let d = 0; d < L - 30; d += 2) { const x = Math.round(X + (c - X) / L * d), y = Math.round(Y + (c - Y) / L * d); if (d > CAPR && at(x, y) !== 65535) break; clear(x, y, 5); } }
  for (let i = nests.length; i--;) if (Math.hypot(nests[i].x - X, nests[i].y - Y) < 34) nests.splice(i, 1);
  return { x: X, y: Y, hp: CAPT[1].hp, m: CAPT[1].hp, rage: 0, cap: 1, ct: 1 };
}

export const Capital = {
  hasCap() { const D = this.D(); return !this.region && !D.free && !D.scen && !this.ar; }, // 연습, 도전, 시뮬레이션 지도와 두 번째 지역에는 없다
  capital() { return this.nests.find(n => n.cap) || null; },
  colonies() { let n = 0; for (const q of this.nests) if (q.c) n++; return n; },
  // 예전 저장에는 수도가 없었다. 부순 적이 없으면 그 자리에 세운다
  lateCap() { if (!this.hasCap() || this.cnt.cap || this.capital()) return; const [X, Y] = CAPXY, big = this.nests.some(n => n.big); this.nests = this.nests.filter(n => Math.hypot(n.x - X, n.y - Y) > 26); if (big && !this.nests.some(n => n.big)) { let b = null, bd = 0; for (const n of this.nests) { const d = n.g || n.young ? 0 : Math.hypot(n.x - W / 2, n.y - H / 2); if (d > bd) { bd = d; b = n; } } if (b) { b.big = 1; b.hp = NEST.big; delete b.d; } } this.nests.push({ x: X, y: Y, hp: CAPT[1].hp, m: CAPT[1].hp, rage: 0, cap: 1, ct: 1 }); this.newCap = 1; },
  fortCap(n) { // 안쪽부터 포자포, 포대, 촉수, 성벽, 포자 둥지가 겹겹이 둘러싼다. 본부 쪽 성벽에는 문이 하나 있다
    const R = CAPT[n.ct], q = this.manMul(), L = [], hq = Math.atan2(H / 2 - n.y, W / 2 - n.x), N = k => Math.max(1, Math.round(k * (q < 1 ? .8 : 1))), put = (t, a, r, hp) => { const x = +(n.x + .5 + Math.cos(a) * r).toFixed(2), y = +(n.y + .5 + Math.sin(a) * r).toFixed(2); if (x < 3 || y < 3 || x > W - 4 || y > H - 4 || this.land[(y | 0) * W + (x | 0)] || this.at(x | 0, y | 0) || L.some(o => Math.hypot(o.x - x, o.y - y) < 1.5)) return; hp = Math.round(hp * R.rh * (.5 + q / 2)); L.push({ df: 1, t, x, y, hp, mh: hp, cd: 0, a }); };
    if (!q) return n.d = []; const ring = (t, k, r, o) => { k = N(k); for (let i = 0; i < k; i++) put(t, hq + o + i / k * 6.283, r, DEFS[t].hp); };
    ring('mortar', R.def[2], 5.4, .4); ring('spore', R.def[1], 7.6, .2); ring('spine', R.def[0], 9.8, .1); { const k = N(R.wall); for (let i = 1; i < k; i++) put('wall', hq + i / k * 6.283, 12.2, DEFS.wall.hp); } ring('pod', R.pod, 14.8, .25); return n.d = L; },
  // 1초마다: 티어에 맞춰 자라고, 상처를 아물게 하고, 세력을 넓힌다
  stepCap() {
    const n = this.capital(); if (!n) return; const t = this.tier(), q = this.manMul();
    if (n.ct !== t || !n.ok) { const up = n.ok && n.ct < t, m = Math.round(CAPT[t].hp * (.4 + q * .6)), p = n.ok ? n.hp / n.m : 1; n.ct = t; n.m = m; n.hp = Math.max(1, Math.round(m * p)); n.ok = 1; if (!(n.al > this.tick)) { this.fortCap(n); n.d0 = n.d.length; } this.rev++; if (up) this.events.push({ t: 'capUp', x: n.x, y: n.y, n: t }); }
    if (!(n.al > this.tick)) { if (n.hp < n.m) n.hp = Math.min(n.m, n.hp + n.m * (t < LAST ? .01 : .0003)); } if (n.d && n.d.length < (n.d0 || 0) && !(n.al > this.tick)) { n.rg ||= this.tick + (t < LAST ? 15 : 180) * TPS; if (this.tick >= n.rg) { n.rg = 0; const o = n.d; this.fortCap(n); const lost = n.d.filter(a => !o.some(b => b.x === a.x && b.y === a.y)); n.d = [...o, ...lost.slice(0, 1)]; } }
    const R = CAPT[t], D = this.D(); if (!R.col || !D.grab || !this.atWar()) return; const gap = R.gap * 1200 * D.grab / 25; n.nx ||= this.tick + gap; if (this.tick < n.nx) return; n.nx = this.tick + gap; if (this.colonies() < Math.max(1, Math.round(R.col * (.4 + q * .6)))) this.spread(n); },
  // 수도나 거느린 군락에서 본부 쪽으로 한 걸음 나아간 자리에 새 군락을 낸다
  spread(n) { const L = this.nests.filter(q => q.cap || q.c && !q.young), R = CAPT[n.ct], C = W / 2; for (let i = 0; i < 50; i++) { const m = i < 25 && this.rand() < .6 ? L.reduce((a, b) => Math.hypot(a.x - C, a.y - H / 2) < Math.hypot(b.x - C, b.y - H / 2) ? a : b) : L[this.rand() * L.length | 0], a = Math.atan2(H / 2 - m.y, C - m.x) + (this.rand() - .5) * 2.4, d = (m.cap ? 28 : 22) + this.rand() * 16, x = Math.round(m.x + Math.cos(a) * d), y = Math.round(m.y + Math.sin(a) * d); if (Math.hypot(x - C, y - H / 2) < R.from || !this.nestRoom(x, y)) continue; const c = { x, y, hp: 200, rage: 0, young: 1, c: 1 }; this.nests.push(c); this.rev++; this.events.push({ t: 'grow', x, y, c: 1 }); return c; } return null; },
  // 수도가 무너졌을 때
  capFell(n) { const now = this.total(); this.add1('cap'); this.cnt.capT = now; this.reward({ medal: 30, cpu: 5, kit: 5 }); this.won += 100000; for (let i = 0; i < 2; i++) this.earn('horde'); this.nextWave = Math.max(this.nextWave, this.tick + 15 * 1200); this.pend = null; for (const q of this.nests) if (q.c && q.young) q.hp = 0; this.nests = this.nests.filter(q => q.hp > 0); this.events.push({ t: 'capDead', x: n.x, y: n.y }); },
  capInfo() { const n = this.capital(); return n && { t: n.ct, hp: Math.ceil(n.hp), m: n.m, def: (n.d || []).length, men: this.menOf(n).length, col: this.colonies(), open: n.ct >= LAST, next: CAPT[n.ct + 1] }; },
};
