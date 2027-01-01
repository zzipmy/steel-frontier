// 1.21에서 더한 체계: 지도에 고장 난 채 서 있는 중형 전투 기체 세 대와, 전투 기체가 군락을 칠 때 쏟아지는 반격 무리. sim.js가 Sim에 붙인다
import { ENEMY, FINDR, TPS } from './data.js';
import { W, H } from './sim.js';
import { flowOf } from './tiers.js';
import { CLS } from './mech.js';

// 중형 전투 기체. 본체가 어떤 종류든 늘 중거리 기총형이다. dmg = 기총형에 견준 공격력, part = 본체의 강화 단계 가운데 물려받는 비율
export const MID = { n: '중형 전투 기체', dmg: .6, part: .5, down: 30, make: 15, fix: .05, calm: 60, at: [64, 116, 168] };
const BASE = { bolt: 500, wire: 500, bearing: 500, motor: 250 };
export const MIDCOST = [BASE, { ...BASE, board: 500 }, { ...BASE, board: 500, servo: 200 }]; // 가까운 것부터
// 반격 무리. n = 첫 무리의 수, max = 가장 많을 때의 배수, par = 50마리를 이 시간에 잡으면 그대로, 더 빨리 잡으면 그만큼 늘어난다. out = 쏟아지는 데 걸리는 시간
export const CTR = { n: 50, max: 3, par: 36, out: 7, hp: 1.4, dmg: .4, shell: .35, near: 6, far: 18, give: 150 * TPS, full: 230, thick: .4, heal: 1 / 3, fast: 14, up: 1.5, bite: .9, pow: { easy: 1.8, normal: 3.5, hard: 6 }, base: { easy: .8, normal: 1, hard: 1.35 } };

export const Mids = {
  // ---- 고장 난 기체: 본부에서 64, 116, 168칸쯤 떨어진 세 방향. 자리는 지도 씨앗으로 정해진다 ----
  seatMids() {
    this.mids = []; this.who = 'all'; this.ctr = { m: 1, p: 1, L: [] }; const D = this.D(); if (this.region || D.free || D.arena || D.S) return; let z = (this.seed * 7919 + 4217) % 2147483647 || 1; const R = () => (z = z * 48271 % 2147483647) / 2147483647, c = W / 2, F = flowOf(this.land, c >> 2, (c + 5) >> 2), a0 = R() * 6.283;
    for (let i = 0; i < 3; i++) for (let u = 0; u < 400; u++) { const r = MID.at[i] + (R() - .5) * (8 + u * .1), a = a0 + i * 2.1 + (R() - .5) * (.5 + u * .012), x = Math.round(c + Math.cos(a) * r), y = Math.round(H / 2 + Math.sin(a) * r);
      if (x < 12 || y < 12 || x > W - 12 || y > H - 12 || F[(y >> 2) * (W >> 2) + (x >> 2)] === 65535) continue; let ok = 1; for (let j = -2; j <= 2 && ok; j++) for (let k = -2; k <= 2; k++) { const q = (y + j) * W + x + k; if (this.land[q] || this.ore[q] || this.hid[q] || this.grid[q]) { ok = 0; break; } }
      if (!ok || this.nests.some(n => Math.hypot(n.x - x, n.y - y) < (n.cap ? 70 : 17)) || this.finds.some(f => Math.hypot(f.x - x, f.y - y) < 7)) continue;
      this.mids.push({ mid: 1, no: i, st: 0, c: 'gun', x: x + .5, y: y + .5, a: a + 1.2, t: a + 1.8, hp: 0, up: {}, k: 0, cd: i * 2, sk: 0, sg: 0, o: null, off: 0 }); break; } },
  midOn() { return this.mids.filter(m => m.st); }, // 고친 기체
  team() { return this.xm || [this.mech, ...this.mids.filter(m => m.st)].filter(Boolean); }, // 그리거나 누를 수 있는 기체 모두
  midAt(x, y, r) { return this.region ? null : this.mids.find(m => !m.st && Math.hypot(m.x - x, m.y - y) < r) || null; },
  midNear(m) { return this.mechs().some(o => Math.hypot(o.x - m.x, o.y - m.y) <= FINDR + 1); },
  fixMid(no) {
    const m = this.mids.find(m => m.no === no), c = MIDCOST[no]; if (!m || m.st) return { err: '이미 고쳤습니다' }; if (!this.midNear(m)) return { err: '전투 기체가 곁에 있어야 고칠 수 있습니다' }; for (const k in c) if (!(this.stock[k] >= c[k])) return { err: '재료가 부족합니다' };
    for (const k in c) { this.stock[k] -= c[k]; this.use(k, c[k]); } m.st = 1; m.mk = 1; m.off = this.tick + MID.make * TPS; this.add1('mid'); this.earn('mid'); this.rev++; return { ok: 1 }; },
  // 본체의 강화 단계를 절반만 물려받은 기총형. 주포 특화와 추가 무기와 드론은 없다
  midStat(m) { const u = this.mech?.up || {}, up = {}; for (const p in u) if (!p.startsWith('x_')) up[p] = u[p] * (MID.part + this.fx.midp); const S = this.mechStat({ c: 'gun', up, k: (this.mech?.k || 0) * MID.part ** 2, sg: 0 }); S.x = S.out = S.pct = 0; S.dmg *= MID.dmg * this.fx.midd; S.fix = MID.fix; return S; },
  // 장치나 고장 난 기체 곁으로 보낸다. 본체가 갈 수 있으면 누구를 골랐든 본체가 간다
  sendMech(x, y) { if (this.xm || !this.mech || this.mech.off) { const w = this.who; this.who = 'all'; const r = this.orderMech('move', x, y); this.who = w; return r; } return this.order1(this.mech, 'move', x, y); },
  midSpot(no) { const [x, y] = this.mechHome(); return [x + (no === 0 ? -3.6 : no === 1 ? 3.6 : 0), y + (no === 2 ? 4 : 1.4)]; },
  stepMids() { for (const m of this.mids) if (m.st) this.stepMid(m); },
  stepMid(m) {
    const T = this.tick, S = this.midStat(m); if (m.off) { if (T < m.off) return; const first = m.mk, b = this.mech; m.o = null; m.off = 0; if (!first && this.who !== 'main' && b && !b.off && b.o && b.o.k !== 'home') this.order1(m, b.o.k, b.o.x, b.o.y); /* 쓰러진 자리에서 일어나 본체가 하던 일을 거든다 */ delete m.mk; m.hp = m.mh = S.hp; this.events.push({ t: 'midUp', no: m.no, first, x: m.x, y: m.y }); this.rev++; return; }
    if (m.mh && S.hp > m.mh) m.hp += S.hp - m.mh; m.mh = S.hp; const n = this.events.length; this.stepMech(m); if (this.events.length > n) for (let i = this.events.length; i-- > n;) if (this.events[i].t === 'mechDone' && (this.events[i].k === 'stuck' || !this.mech?.off || this.mids.some(o => o.st && !o.off && o.no < m.no))) this.events.splice(i, 1); /* 도착은 한 번만 알린다 */
    if (!m.off && T % TPS === 0 && m.hp < S.hp && T - (m.hu ?? -999) > MID.calm && T - (m.ft ?? -999) > MID.calm) m.hp = Math.min(S.hp, m.hp + S.hp * MID.fix); }, // 3초 동안 맞지도 쏘지도 않으면 1초에 5%씩
  // 함께, 본체만, 중형만 가운데 고른 기체에 같은 명령을 내린다
  orderAll(k, x, y) {
    const L = this.team().filter(m => !m.off && (this.who === 'all' || (this.who === 'mid') === !!m.mid)); let ok = false; for (const m of L) { let a = x, b = y, q = k; if (m.mid) { if (k === 'home') { [a, b] = this.midSpot(m.no); q = 'move'; } else if (k === 'move') { a += m.no === 0 ? -3.4 : m.no === 1 ? 3.4 : 0; b += m.no === 2 ? 3.6 : 1.4; if (this.land[(b | 0) * W + (a | 0)]) [a, b] = [x, y]; } } ok = this.order1(m, q, a, b) || ok; } return ok; },
  packMids() { return this.mids.map(m => { const { up, q, mh, ...o } = this.packMech(m); return o; }); },
  loadMids(d) { this.seatMids(); if (d.mids?.length) this.mids = d.mids.map(m => ({ ...m, up: {} })); this.who = d.who || 'all'; this.ctr = { m: d.ctr?.m || 1, p: d.ctr?.p || 1, L: [] }; },
  // 다른 지역으로 옮길 때: 고친 기체는 함께 내리고, 고장 난 기체는 첫 지역에 남는다
  landMids(t0) { for (const m of this.mids) if (m.st) { [m.x, m.y] = this.midSpot(m.no); m.o = null; m._f = null; if (m.off) m.off += this.tick - t0; m.ft = m.hu = m.lt = -999; m._tg = m._tn = null; } this.ctr.L = []; },

  // ---- 반격 무리: 첫 공격, 내구도 50%, 25%에 50마리 넘게. 앞 무리를 빨리 잡을수록 다음 무리가 커진다 ----
  byMech(n) { const T = this.tick; return !!this._mb || this.mechs().some(m => T - (m.ft ?? -999) < 50 && Math.hypot(m.x - n.x, m.y - n.y) < 46); },
  ctrOf(n) { return this.ctr.L.findLast(c => c.x === n.x && c.y === n.y && !c.void); },
  ctrThick(c) { if (c.tk !== this.tick) { c.tk = this.tick; let k = c.left; for (const f of this.guards) if (f.ch === c.id && f.hp > 0) k++; c.al = k; } return c.al > c.n * CTR.thick; }, // 무리가 아직 많이 남았는가
  ctrLv() { const d = String(this.diff); return d.startsWith('easy') ? 'easy' : d.startsWith('hard') ? 'hard' : 'normal'; },
  ctrPow() { return CTR.base[this.ctrLv()] * (this.ctr.p || 1); }, // 개체의 세기. 150마리도 순식간에 잡으면 수 대신 세기가 오른다
  ctrSize() { return Math.round(CTR.n * this.ctr.m * this.fx.ctr); },
  counter(n, s) { if (this.ar || n.young || !this.manMul() || !this.byMech(n)) return false; const N = this.ctrSize(); this.ctr.L.push({ id: this.nextId++, x: n.x, y: n.y, s, n: N, left: N, out: 0, t0: this.tick }); this.events.push({ t: 'ctr', x: n.x + .5, y: n.y + .5, n: N, s }); return true; },
  // 가까운 군락은 도약종만, 멀리 갈수록 그 군락의 종류가 섞인다
  ctrMix(n, N) { const k = this.rankOf(n), part = [0, .06, .14, .2, .24, .24, .24][k], L = []; for (let i = 0; i < N; i++) L.push(this.rand() < part ? this.mixOf(n, 1)[0] : this.region ? 'ember' : k > 1 && this.rand() < .35 ? 'dart' : 'scout'); return L; },
  stepCtr() {
    const T = this.tick, C = this.ctr; for (const c of C.L) { const n = this.nests.find(n => n.x === c.x && n.y === c.y); if (!n || c.void) c.left = 0;
      if (c.left > 0 && T % 5 === 0) { const q = Math.min(c.left, Math.ceil(c.n * 5 / (CTR.out * TPS))), P = (n.d || []).filter(d => d.t === 'pod' && d.hp > 0), L = this.ctrMix(n, q); for (const t of L) { const p = P.length && this.rand() < .6 ? P[this.rand() * P.length | 0] : null; const g = this.guards.length; this.callOut(n, [t], p, c.id); if (this.guards.length === g) break; /* 너무 많으면 자리가 날 때까지 기다린다 */ c.out++; c.left--; } }
      if (c.left > 0) continue; if (T - c.t0 > CTR.give) c.void = 1; if (T % 10 || this.guards.some(f => f.ch === c.id && f.hp > 0)) { if (c.void && T - c.t0 > CTR.give) c.done = 1; continue; } c.done = 1;
      if (!n && c.out < c.n) continue; if (c.void || !c.out) { C.m = Math.max(1, +(C.m * .7).toFixed(2)); C.p = Math.max(1, +((C.p || 1) / CTR.up).toFixed(2)); continue; } const sec = Math.max(1, (T - c.t0) / TPS), was = C.m; C.m = +Math.max(1, Math.min(CTR.max, CTR.par * c.out / CTR.n / sec)).toFixed(2); const p0 = C.p || 1, sp = sec * CTR.n / c.out; C.p = +Math.max(1, Math.min(CTR.pow[this.ctrLv()], sp <= CTR.fast ? p0 * CTR.up : sp > CTR.par * .7 ? p0 / CTR.up : p0)).toFixed(2); this.add1('ctr'); this.events.push({ t: 'ctrEnd', p: C.p, p0, n: c.out, sec: Math.round(sec), m: C.m, was, next: this.ctrSize(), x: c.x, y: c.y, last: !n || c.s === 1 }); }
    if (C.L.some(c => c.done)) C.L = C.L.filter(c => !c.done); },
};
