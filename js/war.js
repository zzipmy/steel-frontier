// 1.7에서 더한 체계: 군락의 방어 건물과 지키는 무리, 멀리 갈수록 강해지는 균수, 얼림과 포탄, 시간이 걸리는 연구와 강화. sim.js가 Sim에 붙인다
import { BUILD, ENEMY, NEST, TECHS, TPS } from './data.js';
import { PERKS } from './goals.js'; import { HARD } from './horde.js';
import { W, H } from './sim.js'; import { CTR } from './mids.js'; import { CAPT, CAPMIN, SHELLED, SHELLMIN, LAST } from './capital.js';

// 방어 건물. near 가까이 온 것을 찌르고, spore 멀리 쏘고, mortar는 군락이 맞은 뒤에만 아주 멀리 포격한다
export const DEFS = {
  spine:  { n: '가시 촉수', hp: 230, dmg: 24, cd: 22, range: 4.2, d: '가까이 온 것을 찌릅니다' },
  spore:  { n: '포자 포대', hp: 170, dmg: 14, cd: 32, range: 9.5, d: '9칸 안을 쏩니다' },
  mortar: { n: '산성 포자포', hp: 320, dmg: 46, cd: 110, range: 34, splash: 2.3, d: '군락이 공격받으면 34칸까지 포격합니다' },
  pod:    { n: '포자 둥지', hp: 130, dmg: 0, cd: 0, range: 0, d: '군락이 공격받으면 적을 쏟아 냅니다. 먼저 부수면 나오지 않습니다' },
  wall:   { n: '가시 성벽', hp: 260, dmg: 0, cd: 0, range: 0, d: '수도를 둘러싼 벽입니다. 총알과 포탄을 대신 맞습니다' },
};
// 군락은 처음 맞을 때와 내구도가 4분의 1씩 줄 때마다 한 무리를 쏟고, 그때 잠깐 껍질이 단단해진다
// 군락의 등급은 본부에서 떨어진 거리로 정한다. hp·dmg = 방어 건물, uh·ud = 무리가 강해지는 배수, body = 군락 내구도 배수, def = 방어 건물 수, pod = 포자 둥지 수, out = 둥지마다 나오는 수, burst = 군락이 맞을 때 한꺼번에 나오는 수, men = 지키는 무리, el = 변이종이 섞일 확률
export const RANK = [
  { to: 62,  hp: 1, dmg: 1, body: 1, def: [1, 0, 0], pod: [1, 3], out: [1, 2], uh: 1, ud: 0.66, burst: 5, men: { scout: 5, ram: 1 }, el: 0 },
  { to: 98,  hp: 1.35, dmg: 1.4, body: 1, def: [2, 1, 0], pod: [2, 4], out: [1, 3], uh: 1.4, ud: 1.1, burst: 6, men: { scout: 5, ram: 2 }, el: 0 },
  { to: 135, hp: 2.1, dmg: 1.8, body: 1.2, def: [2, 2, 1], pod: [4, 6], out: [1, 4], uh: 1.8, ud: 1.08, burst: 7, men: { scout: 2, dart: 1, ram: 2, burst: 1, spit: 2 }, el: .1 },
  { to: 178, hp: 3.4, dmg: 2.4, body: 1.5, def: [3, 3, 1], pod: [6, 8], out: [1, 5], uh: 2.2, ud: 1.15, burst: 8, men: { dart: 2, ram: 3, shell: 2, burst: 1, spit: 3, mend: 1, siege: 1 }, el: .22 },
  { to: 1e9, hp: 5.2, dmg: 3.1, body: 1.9, def: [4, 4, 2], pod: [9, 11], out: [2, 5], uh: 2.2, ud: 0.86, burst: 9, men: { ram: 3, shell: 3, burst: 1, spit: 3, mend: 1, split: 1, siege: 3 }, el: .35 },
  { to: 1e9, hp: 5.6, dmg: 2.7, body: 1, def: [5, 5, 3], pod: [12, 12], out: [3, 5], uh: 2.6, ud: 1, burst: 10, men: { ram: 4, shell: 3, spit: 5, mend: 1, split: 1, siege: 4 }, el: .4 }, // 모군락
];
// 공격 무리는 티어를 따라 자란다. el = 변이종이 섞일 확률
export const EVO = [null, { hp: 1, dmg: 1, el: 0 }, { hp: 1, dmg: 1, el: 0 }, { hp: 1.12, dmg: 1.05, el: .03 }, { hp: 1.3, dmg: 1.15, el: .07 }, { hp: 1.45, dmg: 1.22, el: .1 }, { hp: 1.7, dmg: 1.35, el: .15 }];
export const ELITE = { hp: 1.9, dmg: 1.35, size: 1.3 }; // 변이종
const ALERT = 20 * TPS, REFILL = 180 * TPS, SHELL = 30, FULL = 130, REGROW = 240 * TPS, FAR = 46;

export const techSec = t => Math.max(10, (TECHS[t].t - 3) * 5); // 연구가 끝난 뒤 공장에 적용하는 시간
export const perkSec = n => 30 + n * 15;
export const OCSEC = 20;

export const War = {
  // ---- 시간이 걸리는 일: 연구의 현장 적용, 훈장 혜택, CPU 장착 ----
  working(k, id) { return this.works.find(w => w.k === k && w.id === id); },
  startWork(k, id, sec) { this.works.push({ k, id, left: sec * TPS, all: sec * TPS }); this.rev++; },
  stepWorks() { // 1초마다
    for (const w of this.works) w.left -= TPS; for (const w of this.works.filter(w => w.left <= 0)) { this.works.splice(this.works.indexOf(w), 1); this.rev++; if (w.k === 'tech') this.applyTech(w.id); else if (w.k === 'sup') this.sup.lv[w.id] = (this.sup.lv[w.id] || 0) + 1; else { this.perk[w.id] = (this.perk[w.id] || 0) + 1; this.usePerk(w.id); this.dirty = true; } this.events.push({ t: 'work', k: w.k, id: w.id }); }
    if (this.ocs) { this.ocs = 0; for (const e of this.others || []) if (e.ow) { this.ocs = 1; if ((e.ow[1] -= TPS) <= 0) { e.oc = (e.oc || 0) + 1; if (e.oc >= e.ow[0]) delete e.ow; else e.ow[1] = OCSEC * TPS; this.rev++; this.events.push({ t: 'oc', id: e.id, x: e.x, y: e.y, n: e.oc }); } } } },

  // ---- 군락의 등급과 방어 건물 ----
  rk(n) { return n.cap ? CAPT[n.ct || 1] : RANK[this.rankOf(n)]; },
  rankOf(n) { if (n.cap) return 6; if (n.big) return 5; const d = Math.hypot(n.x - W / 2, n.y - H / 2) * (this.region ? 1.25 : 1); return RANK.findIndex(r => d < r.to); },
  manMul() { const s = this.D(); return s.free ? 0 : String(this.diff).startsWith('easy') ? .7 : String(this.diff).startsWith('hard') ? 1.25 : 1; },
  fortify(n) { if (n.cap) return this.fortCap(n); // 군락 둘레에 방어 건물을 놓는다. 자리는 군락의 위치로 정해져 늘 같다
    const k = this.rankOf(n), R = RANK[k], q = this.manMul(), L = []; let i = 0, a = (n.x * 37 + n.y * 91) % 628 / 100; if (!q) { n.d = []; return n.d; }
    for (const [j, t] of ['spine', 'spore', 'mortar'].entries()) { const N = R.def[j] && Math.max(1, Math.round(R.def[j] * q)); for (let u = 0; u < N; u++) { a += 2.4; const r = (t === 'mortar' ? 2.8 : t === 'spore' ? 4 : 5.2) + (i++ * 7 % 5) * .14 + (n.big ? 1.2 : 0), hp = Math.round(DEFS[t].hp * R.hp); L.push({ df: 1, t, x: +(n.x + .5 + Math.cos(a) * r).toFixed(2), y: +(n.y + .5 + Math.sin(a) * r).toFixed(2), hp, mh: hp, cd: 0, a }); } }
    // 포자 둥지: 가까운 군락은 한두 채, 멀리 갈수록 거리를 이루어 늘어선다. 물과 암벽은 비켜 놓는다
    const [lo, hi] = R.pod, N = Math.max(1, Math.round((lo + (n.x * 13 + n.y * 7) % (hi - lo + 1)) * (q < 1 ? .8 : 1))); let P = 0; for (let u = 0; u < 60 && P < N; u++) { const b = (n.x * 53 + n.y * 29) % 628 / 100 + u * 2.4, r = 6.3 + u % 3 * 1.25 + (n.big ? 1.6 : 0) + (N > 7 ? u / 60 * 3 : 0), x = +(n.x + .5 + Math.cos(b) * r).toFixed(2), y = +(n.y + .5 + Math.sin(b) * r).toFixed(2), j = (y | 0) * W + (x | 0); if (this.land[j] || this.at(x | 0, y | 0) || L.some(o => Math.hypot(o.x - x, o.y - y) < 1.75)) continue; const hp = Math.round(DEFS.pod.hp * R.hp); L.push({ df: 1, t: 'pod', x, y, hp, mh: hp, cd: 0, a: b }); P++; }
    return n.d = L; },
  // 처음 만들 때와 예전 저장을 열 때. 이미 공장 가까이에 있던 군락에는 새로 세우지 않는다
  fortAll(old) { for (const n of this.nests) if (n.cap) { if (!n.d) this.fortCap(n); } else if (!n.d && !n.young) { if (old && this.nearB(n.x, n.y, 16)) n.d = []; else this.fortify(n); const b = RANK[this.rankOf(n)].body; if (!old && b > 1 && !n.g) n.hp = n.m = Math.round(n.hp * b); } },
  evoOf() { return EVO[this.D().free ? 1 : this.tier()]; },
  grow(f, hp, dmg, el) { const E = ENEMY[f.t], V = this.foeAdj(); if (V) { hp *= 1 + HARD.hp * V; dmg *= 1 + HARD.dmg * V; } if (el && f.t !== 'queen' && this.rand() < el) { f.el = 1; hp *= ELITE.hp; dmg *= ELITE.dmg; } if (hp !== 1) { f.hp = Math.round(f.hp * hp); f.mh = f.hp; } if (dmg !== 1) f.dm = +(E.dmg * dmg).toFixed(1); return f; },

  // ---- 지키는 무리: 군락이 습격받으면 나오고, 물리치면 돌아간다 ----
  menOf(n) { const R = this.rk(n), q = this.manMul(), L = []; for (const t in R.men) { const N = Math.round(R.men[t] * q) || (q ? 1 : 0); for (let i = 0; i < N; i++) L.push(this.region && t === 'scout' ? 'ember' : t); } return L; },
  callOut(n, L, p, ch) { const R = this.rk(n); for (const t of L) { if (this.guards.length > (ch ? CTR.full : FULL)) break; const f = { id: this.nextId++, t, x: p ? p.x + this.rand() * 1.6 - .8 : n.x + .5 + this.rand() * 6 - 3, y: p ? p.y + this.rand() * 1.6 - .8 : n.y + 1.5 + this.rand() * 4 - 2, bn: this.tick, hp: ENEMY[t].hp, cd: 0, a: 0, sk: 0, hm: [n.x, n.y] }; if (ch) { f.ch = ch; this.guards.push(this.grow(f, R.uh * CTR.hp * this.ctrPow(), R.ud * CTR.dmg * (1 + (this.ctrPow() - 1) * CTR.bite), 0)); } else this.guards.push(this.grow(f, R.uh, R.ud, R.el)); } },
  // 다가오기만 하면 지키는 무리가, 맞으면 무리가 쏟아지고 포자 둥지도 터진다
  alarm(n, hit) { const T = this.tick; n.al = T + ALERT; if (!(n.gt > T)) { n.gt = T + REFILL; const L = this.menOf(n); n.rs = L.length >> 1; this.callOut(n, L); if (L.length) this.events.push({ t: 'alarm', x: n.x, y: n.y }); }
    if (!hit) return; n.hl = T + ALERT; if (n.ht > T) return; n.ht = T + REFILL; if (!this.counter(n, 4)) this.burst(n); let i = 0; for (const d of n.d || []) if (d.t === 'pod') d.sp = T + 14 + i++ * 9; },
  // 티어에 맞는 종류로 한 무리. 멀수록 굵은 종류가 섞인다
  mixOf(n, N) { const M = Object.entries(this.rk(n).men), all = M.reduce((a, [, v]) => a + v, 0), L = []; for (let i = 0; i < N; i++) { let v = this.rand() * all, t = M[0][0]; for (const [k, w] of M) if ((v -= w) < 0) { t = k; break; } L.push(this.region && t === 'scout' ? 'ember' : t); } return L; },
  burst(n) { const q = this.manMul(); if (!q || n.young) return; const N = Math.max(5, Math.min(n.cap ? 18 : 10, Math.round(this.rk(n).burst * q))); this.callOut(n, this.mixOf(n, N)); this.events.push({ t: 'burst', x: n.x + .5, y: n.y + .5, n: N }); },
  // 군락이 받는 피해. 4분의 1마다 멈춰 무리를 쏟고 잠깐 단단해진다. far = 닿지 않는 곳에서 온 포격
  nestHit(n, d, far) { const to = this.nestHit1(n, d, far); if (n.cap && n.rm != null) n.rm = Math.max(0, n.rm - Math.max(0, n.hp - to)); return n.cap && n.ct < LAST ? Math.max(to, Math.min(n.hp, n.m * SHELLMIN)) : to; }, // 수도는 마지막 티어 전에는 이 아래로 깎이지 않는다
  capRoom(n) { const R = n.m / CAPMIN / 20, M = n.m * .2; n.rm = Math.min(M, (n.rm ?? M) + (this.tick - (n.rt || this.tick)) * R); n.rt = this.tick; return n.rm + 1; }, // 한 번에 깎일 수 있는 양. 시간이 지나면 다시 찬다
  nestHit1(n, d, far) { if (n.cap) d *= (n.ct < LAST ? SHELLED : 1) * (far ? .15 : 1); const T = this.tick, cap = n.cap && n.ct >= LAST ? this.capRoom(n) : 0; if (cap) d = Math.min(d, cap - 1); const m = n.big ? NEST.big : n.m || NEST.hp; if (n.young || !this.manMul()) return n.hp - d; this.alarm(n, 1); if (n.hd > T) d *= .25; const C = this.ctr.L.length ? this.ctrOf(n) : null; if (C && !(n.hd > T)) d *= CTR.shell; /* 반격 무리가 남아 있으면 껍질을 닫는다 */ const q = Math.min(3, Math.ceil(n.hp / m * 4 - 1e-6) - 1), g = q * m / 4, to = n.hp - d; if (C && this.ctrThick(C)) { const fl = C.s === 4 ? m / 2 : C.s === 2 ? m / 4 : 0; if (to <= fl + 1) return Math.min(n.hp, fl + 1); } /* 무리의 절반 넘게 살아 있으면 다음 고비를 넘기지 못한다 */ if (q < 1 || to > g) return to; if (q > 2 || !this.counter(n, q)) this.burst(n); n.hd = T + SHELL; return far ? Math.min(to, g) : g; },
  stepNests() {
    const T = this.tick, M = this.mechs(); if (T % 10 === 0) { const A = []; for (const n of this.nests) { if (n.young || !n.d) { if (!n.young) this.fortify(n); continue; } const m = this.mechNear(n.x, n.y, M), d = m ? Math.hypot(n.x - m.x, n.y - m.y) : 1e9; if (d < FAR || n.near || n.al > T) A.push(n); if (d < 11 && !(n.gt > T)) this.alarm(n); // 다가오기만 해도 지키는 무리가 나온다
      const S = n.d0 ??= n.d.length; if (n.cap) continue; if (n.d.length < S && !(n.al > T)) { n.rg ||= T + REGROW; if (T >= n.rg) { n.rg = 0; const o = n.d; this.fortify(n); const lost = n.d.filter(q => !o.some(p => p.x === q.x && p.y === q.y)); n.d = [...o, ...lost.slice(0, 1)]; } } else n.rg = 0; } this.hotN = A; this.defA = A.flatMap(n => n.d); this._pk = -1; }
    for (const n of this.hotN) { if (n.hp <= 0) continue; let dead = 0; const R0 = this.rk(n); for (const d of n.d) { if (d.hp < (d.lh ?? d.mh)) { d.lh = d.hp; this.alarm(n, 1); } if (d.hp <= 0) { dead = 1; continue; } if (d.t === 'wall') continue; if (d.t === 'pod') { if (d.sp && T >= d.sp) { const [a, b] = R0.out, k = d.s2 ? 1 : Math.max(1, Math.round((a + this.rand() * (b - a)) * Math.min(1, this.manMul()))); d.s2 = 1; d.bt = T; d.sp = n.hl > T ? T + 360 : 0; if (!d.sp) d.s2 = 0; else { this.callOut(n, this.mixOf(n, k), d); this.events.push({ t: 'hatch', x: d.x, y: d.y }); } } continue; } if (d.cd > 0) { d.cd--; continue; } this.stepDef(n, d, this.mechNear(d.x, d.y, M)); } if (dead) { n.d = n.d.filter(d => d.hp > 0); this.defA = this.defA.filter(d => d.hp > 0); this._pk = -1; }
      if (n.al > T && n.rs > 0 && T % 90 === 0) { n.rs--; this.callOut(n, [this.menOf(n)[n.rs] || 'scout']); } }
    if (this.fx.storm || this.fx.save) this.stepTraits(); if (this.ctr.L.length) this.stepCtr(); if (this.efly.length) this.stepAcid(); if (this.shots.length) this.stepShots(); if (this.burns.length) this.stepBurns(); if (!this.guards.length) return; for (const f of this.guards) this.stepGuard(f, this.mechNear(f.x, f.y)); if (this.guards.some(f => f.hp <= 0)) { this.guards = this.guards.filter(f => f.hp > 0); this._pk = -1; } },
  stepDef(n, d, m) {
    const E = DEFS[d.t], R = this.rk(n), T = this.tick; d.cd = 5; if (d.t === 'mortar' && !(n.hl > T)) return; let g = null, x, y;
    if (m && Math.hypot(m.x - d.x, m.y - d.y) < E.range + 1) { g = m; x = m.x; y = m.y; }
    else if (d.t === 'mortar' || n.near && !(n.hl > T)) { let bd = E.range; /* 조용한 군락은 가까이 세운 포탑만 노리고, 습격받은 뒤에는 다른 건물도 노린다 */ for (const t of this.turrets || []) { const q = Math.hypot(t.x + 1 - d.x, t.y + 1 - d.y); if (q < bd) { bd = q; g = t; } } if (g) { x = g.x + 1; y = g.y + 1; } }
    else if (n.near) { g = this.nearB(d.x, d.y, E.range); if (g) { const s = BUILD[g.type].s / 2; x = g.x + s; y = g.y + s; } }
    if (!g) { d.cd = n.near ? 12 : 5; return; } d.cd = E.cd; d.bt = T; d.a = Math.atan2(x - d.x, y - d.y); d.f = [x, y]; const v = E.dmg * R.dmg;
    if (d.t === 'mortar') this.efly.push({ x: d.x, y: d.y, tx: x + this.rand() * 2 - 1, ty: y + this.rand() * 2 - 1, a: T, b: T + 34, d: v, r: E.splash }); else if (g === m) this.mechHurt(v, d, m); else this.damage(g, v); },
  stepAcid() { const T = this.tick, L = this.efly; if (!L.some(f => f.b <= T)) return; this.efly = L.filter(f => f.b > T); for (const f of L) { if (f.b > T) continue; this.events.push({ t: 'acid', x: f.tx, y: f.ty }); for (const m of this.mechs()) if (Math.hypot(m.x - f.tx, m.y - f.ty) < f.r + .8) this.mechHurt(f.d, null, m); const S = new Set(); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (i * i + j * j < f.r * f.r) { const e = this.at(Math.floor(f.tx) + i, Math.floor(f.ty) + j); if (e) S.add(e); } for (const e of S) this.damage(e, f.d); } },
  stepGuard(f, m) {
    const E = ENEMY[f.t], [hx, hy] = f.hm, T = this.tick; if (f.cd > 0) f.cd--; if (f.hp <= 0 || f.fz > T) return; if (E.heal) this.aura(f, E); const d = m ? Math.hypot(m.x - f.x, m.y - f.y) : 1e9;
    if (m && (d < 9 || Math.hypot(m.x - hx, m.y - hy) < 26)) { const r = (E.range || 0) + 1.8; f.a = Math.atan2(m.x - f.x, m.y - f.y); if (d > r) return this.walk(f, m.x, m.y, E.v); if (f.cd <= 0) this.biteMech(f, E, m); return; }
    if (this.bite(f, E)) return; if ((T + f.id) % 20 === 0) { const n = this.nests.find(n => n.x === hx && n.y === hy); f.hm0 = !n; const g = n?.near || !n ? this.nearB(f.x, f.y, 14) : null; f.g = g ? g.id : 0; }
    const g = f.g && this.ents.get(f.g); if (g) { const s = BUILD[g.type].s / 2; return this.walk(f, g.x + s, g.y + s, E.v); }
    if (f.hm0 || Math.hypot(hx - f.x, hy - f.y) < 2.2) { f.hp = 0; if (f.ch) for (const c of this.ctr.L) if (c.id === f.ch && !f.hm0) c.void = 1; return; } this.walk(f, hx + .5, hy + 1.5, E.v * .7); }, // 돌아가면 사라진다
};
