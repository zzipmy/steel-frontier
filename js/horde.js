// 1.9에서 더한 체계: 첫 장면에서 잃은 공장을 얼마나 되찾았는지 재는 재건 기록, 그 대군과 다시 싸우는 대군의 귀환, 한 번 눌러 답하기. sim.js가 Sim에 붙인다
import { BUILD, ENEMY, TPS } from './data.js';
import { mechSum } from './mech.js';
import { W, H, kind } from './sim.js'; // 함수 안에서만 쓴다
const C = 256 /* 본부 자리 */, MIN = 60 * TPS;
const any = (s, f) => { let n = 0; for (const e of s.ents.values()) if (!e.was && f(e.type, e)) n++; return n; }, has = (...L) => s => any(s, t => L.includes(t));
// 옛 공장에 있던 것. n = 첫 장면의 수를 다시 짓기에 알맞게 다듬은 값, w = 되찾은 정도에서 차지하는 몫
export const PAST = [
  { k: 'belt', ic: 'belt', nm: '컨베이어', n: 90, w: 10, at: 1, v: s => any(s, t => kind(t) === 'belt') },
  { k: 'furnace', ic: 'furnace', nm: '전기 용광로', n: 20, w: 15, at: 1, v: has('furnace', 'furnace2', 'furnace3') },
  { k: 'asm', ic: 'asm', nm: '조립기', n: 16, w: 15, at: 1, v: has('asm', 'asm2', 'asm3') },
  { k: 'gun', ic: 'turret', nm: '포탑과 방어탑', n: 40, w: 15, at: 1, v: has('turret', 'arc', 'cannon', 'beam') },
  { k: 'wall', ic: 'wall', nm: '방벽', n: 120, w: 8, at: 2, v: has('wall') },
  { k: 'mech', ic: 'mech', nm: '전투 기체의 강화', n: 40, w: 15, at: 2, u: '단계', v: s => s.mech ? 1 + mechSum(s.mech) : 0 },
  { k: 'gen', ic: 'gen', nm: '발전소', n: 14, w: 12, at: 1, v: s => any(s, t => kind(t) === 'gen' || ['wind', 'solar', 'orb', 'csp', 'hydro', 'geo'].includes(t)) },
  { k: 'lab', ic: 'lab', nm: '기술 연구소와 화학 설비', n: 5, w: 10, at: 2, v: has('lab', 'chem') },
];
// 되찾은 정도마다 한 번씩 받는 보상. card = 특성 카드 뽑기
export const REWON = [{ p: 5, rw: { bolt: 60, wire: 60 } }, { p: 15, rw: { kit: 1, medal: 1 } }, { p: 30, rw: { cpu: 1, kit: 1 } }, { p: 50, rw: { shell: 1, medal: 2 }, card: 1 }, { p: 75, rw: { cpu: 1, kit: 3, medal: 3 } }, { p: 100, rw: { medal: 8 }, card: 2 }];
// 대군: at = 부를 수 있는 목표 수, n = 마리 수, q = 나누어 오는 횟수, gap = 그 간격(초), dir = 오는 방향의 수, mix = 종류의 비율, queen = 모체종, sug = 권하는 준비
export const HORDE = [
  { n: '선봉대', at: 3, c: 45, q: 3, gap: 26, dir: 2, mix: { scout: 6, ram: 3, spit: 1 }, queen: 0, hp: 1.6, dm: 1.2, sug: { gun: 10, mech: 8 }, rw: { medal: 3, cpu: 1, kit: 2 }, card: 1, d: '무너지던 날 맨 앞에 있던 무리입니다.' },
  { n: '본대', at: 7, c: 110, q: 5, gap: 24, dir: 4, mix: { scout: 4, ram: 4, spit: 2, siege: 1 }, queen: 1, hp: 2.4, dm: 1.6, sug: { gun: 20, mech: 20 }, rw: { medal: 5, shell: 2, kit: 4 }, card: 1, d: '방어선을 무너뜨린 무리입니다. 모체종이 이끕니다.' },
  { n: '대군', at: 10, c: 240, q: 8, gap: 22, dir: 8, mix: { scout: 4, ram: 4, spit: 2, siege: 2 }, queen: 3, hp: 3, dm: 1.8, sug: { gun: 34, mech: 32 }, rw: { medal: 12, cpu: 3 }, card: 2, d: '첫 장면에서 공장을 모두 무너뜨린 그 대군입니다. 사방에서 옵니다.' },
];
export const CALL = 60; // 부른 뒤 도착하기까지(초)
const LATE = 60 * TPS, REST = 5 * MIN, YIELD = .3; // 다시 부르기까지 쉬는 시간, 본부 내구도가 이만큼 남으면 대군이 물러난다
// 한 번 눌러 답하기. 답은 일지에 남고, 전투와 수리는 난이도를 한 단계씩 옮긴다
export const ASK = {
  war:  { q: '방금 전투는 어땠나요?', a: ['쉬웠음', '알맞음', '어려웠음'], s: [1, 0, -1], lo: -4, hi: 6 },
  mend: { q: '방금 수리는 어땠나요?', a: ['쉬웠음', '알맞음', '어려웠음'], s: [1, 0, -1], lo: -1, hi: 1 },
  goal: { q: '이 목표까지 오는 동안 어땠나요?', a: ['지루함', '괜찮음', '재미있음'] },
  buff: { q: '버프가 걸린 것이 느껴지나요?', a: ['모르겠음', '알맞음', '너무 셈'] },
};
const EVERY = 4 * MIN, SAME = 9 * MIN;
export const HARD = { hp: .08, dmg: .06 }; // 전투 답 한 단계에 적이 세지는 정도

export const Horde = {
  freshHz() { return { st: 0, w: 0, best: 0, cur: null, cd: 0, tries: 0 }; },
  freshVt() { return { war: 0, mend: 0, at: 0, k: {} }; },
  story() { return !this.D().free && !this.D().scen; }, // 연습 지도와 도전 지도에는 없다
  // ---- 재건 기록 ----
  past() { return PAST.map(p => { const v = p.v(this); return { ...p, v, r: Math.min(1, v / p.n) }; }); },
  pastPct(L = this.past()) { const all = PAST.reduce((a, p) => a + p.w, 0); return Math.floor(L.reduce((a, p) => a + p.r * p.w, 0) / all * 100 + 1e-6); },
  stepPast() { // 2초마다. 본부가 있던 첫 지역에서만 센다
    if (this.region || !this.story()) return; const z = this.hz; if (!z.cur) z.best = Math.max(z.best, this.pastPct()); const i = this.hordeNo(); if (i >= 0 && this.level >= HORDE[i].at && z.sn !== i + 1) { z.sn = i + 1; this.events.push({ t: 'hopen', i }); }
    const g = REWON[z.st]; if (g && z.best >= g.p) { z.st++; this.reward(g.rw); for (let i = 0; i < (g.card || 0); i++) this.earn('past'); this.events.push({ t: 'past', p: g.p, rw: g.rw, card: g.card || 0 }); } },

  // ---- 대군의 귀환 ----
  hordeNo() { const w = this.hz.w; return w < HORDE.length ? w : -1; },
  hordeCan() { const i = this.hordeNo(), z = this.hz; if (!this.story()) return { err: '이 지도에는 없습니다' }; if (i < 0) return { err: '대군을 모두 물리쳤습니다' }; const h = HORDE[i]; if (this.region) return { err: '첫 지역의 본부에서만 부를 수 있습니다' }; if (this.level < h.at) return { err: `목표 ${h.at}까지 이루면 부를 수 있습니다`, lock: 1 }; if (z.cur) return { err: '대군과 싸우는 중입니다' }; if (this.foes.length || this.pend || this.con?.t === 'raid' && this.con.on) return { err: '지금 오는 공격부터 막아 내세요' }; if (z.cd > this.tick) return { err: '대군이 다시 모이는 중입니다', cd: z.cd - this.tick }; return { h, i }; },
  hordeSize(h) { return Math.round(h.c * this.manMul()); },
  // 오는 자리: 본부에서 70~95칸 떨어진, 걸어올 수 있는 땅
  hordeGate(a) { for (let k = 0; k < 40; k++) { const b = a + (k % 2 ? 1 : -1) * (k >> 1) * .06, r = 92 - k % 5 * 5, x = Math.round(C + Math.cos(b) * r), y = Math.round(H / 2 + Math.sin(b) * r); if (!this.land[y * W + x] && this.flow[(y >> 2) * (W >> 2) + (x >> 2)] !== 65535) return { x, y }; } return { x: Math.round(C + Math.cos(a) * 80), y: Math.round(H / 2 + Math.sin(a) * 80) }; },
  callHorde() { const q = this.hordeCan(); if (q.err) return q; const { h, i } = q, a0 = this.rand() * 6.283, at = Array.from({ length: h.dir }, (_, k) => this.hordeGate(a0 + k / h.dir * 6.283 + (h.dir < 4 ? this.rand() * .6 : 0))); this.hz.tries++; this.hz.cur = { i, t: this.tick + CALL * TPS, q: 0, at, all: 0, lost: [], t0: this.tick }; this.events.push({ t: 'hcall', i, at }); return { i }; },
  stepHorde() { // 1초마다
    const z = this.hz, c = z.cur; if (!c || this.region) return; const h = HORDE[c.i]; this.nextWave = Math.max(this.nextWave, this.tick + 4 * MIN); this.pend = null;
    if (c.run) { if (!this.foes.length) { z.cur = null; this.askNow('war'); } return; }
    if (c.q < h.q && this.tick >= c.t) { const N = this.hordeSize(h), n = Math.round(N * (c.q + 1) / h.q) - Math.round(N * c.q / h.q), M = Object.entries(h.mix), all = M.reduce((a, [, v]) => a + v, 0); for (let i = 0; i < n; i++) { let v = this.rand() * all, t = M[0][0]; for (const [k, w] of M) if ((v -= w) < 0) { t = k; break; } const p = c.at[(i + c.q) % c.at.length]; this.hordeSpawn(t, p, h.hp, h.dm); }
      if (c.q >= h.q - h.queen) this.hordeSpawn('queen', c.at[c.q * 3 % c.at.length], h.hp, h.dm); c.q++; c.t = this.tick + h.gap * TPS; this.events.push({ t: 'hpulse', i: c.i, q: c.q, all: h.q, n }); return; }
    if (c.q >= h.q && !this.foes.length) return this.hordeWon(c, h);
    if (c.q >= h.q && this.tick > c.t + LATE) for (const f of this.foes) if (f.hz && !f.rt && Math.hypot(f.x - C, f.y - C) > 45) f.rt = this.tick + 60; }, // 길을 잃고 뒤처진 무리는 흩어진다
  hordeSpawn(t, p, hp, dm = 1) { this.spawn(t, Math.max(2, Math.min(W - 3, p.x + this.rand() * 9 - 4.5)), Math.max(2, Math.min(H - 3, p.y + this.rand() * 9 - 4.5))); const f = this.foes[this.foes.length - 1]; f.hz = 1; if (hp !== 1) { f.hp = Math.round(f.hp * hp); f.mh = f.hp; } f.dm = +((f.dm || ENEMY[t].dmg) * dm).toFixed(1); },
  hordeRush(f) { return f.hz && Math.hypot(f.x - C, f.y - C) > 42 ? 1.7 : 1; }, // 멀리서는 서둘러 온다
  // 부서진 건물은 기록에 남아, 이기면 재료까지 돌려받아 저절로 다시 지어지고 물러나면 절반 값으로 다시 짓는다
  hordeSalvage(c, part) { const L = c.lost; c.lost = []; for (const { o, mc } of L) { for (const w of [BUILD[o.type].cost, mc || {}]) for (const k in w) this.stock[k] += Math.ceil(w[k] * part); this.order(o); } return L.length; }, // 이미 예약되었거나 다시 지은 자리면 재료만 돌려받는다
  hordeWon(c, h) { const z = this.hz; z.cur = null; z.w = c.i + 1; const n = this.hordeSalvage(c, 1); this.reward(h.rw); for (let i = 0; i < h.card; i++) this.earn('horde'); this.add1('horde'); this.hub.hp = BUILD.hub.hp; this.nextWave = Math.max(this.nextWave, this.tick + 8 * MIN); this.events.push({ t: 'hwon', i: c.i, n, sec: Math.round((this.tick - c.t0) / TPS) }); this.askNow('war'); },
  // 본부가 무너지기 직전에 울음소리와 함께 물러난다. 게임은 끝나지 않는다
  hordeFlee() { const z = this.hz, c = z.cur; if (!c || c.run) return; c.run = 1; z.cd = this.tick + REST; for (const f of this.foes) f.rt = this.tick + 50 + this.rand() * 70 | 0; const n = this.hordeSalvage(c, .5); this.events.push({ t: 'hflee', i: c.i, n }); },
  saveHub(e, d) { if (e !== this.hub || !this.hz.cur || this.region) return false; const m = BUILD.hub.hp * YIELD; if (e.hp - d > m) return false; e.hp = m; e.ht = this.tick; this.hurt.add(e.id); this.hordeFlee(); return true; },
  noteLost(e) { const c = this.hz.cur; if (c && !c.run && !this.region && !e.was && !BUILD[e.type].fixed) c.lost.push({ o: this.snap(e), mc: e.mc }); },
  runAway(f, v) { const a = Math.atan2(f.x - C, f.y - H / 2); f.a = a; f.x = Math.max(1, Math.min(W - 2, f.x + Math.sin(a) * (v * 2.5 + .05))); f.y = Math.max(1, Math.min(H - 2, f.y + Math.cos(a) * (v * 2.5 + .05))); if (this.tick >= f.rt) { f.hp = 0; this.events.push({ t: 'fade', x: f.x, y: f.y }); } },
  hordeLeft() { const c = this.hz.cur; if (!c) return 0; const h = HORDE[c.i], N = this.hordeSize(h); return this.foes.length + N - Math.round(N * c.q / h.q); },

  // ---- 한 번 눌러 답하기 ----
  askNow(k) { const V = this.vt, t = this.total(); if (!this.story() || V.at && t - V.at < EVERY || V.k[k] && t - V.k[k] < SAME) return false; V.at = V.k[k] = t || 1; this.events.push({ t: 'ask', k }); return true; },
  stepAsk() { if (this.vt.b && this.total() > this.vt.b) { this.vt.b = 0; this.askNow('buff'); } },
  answer(k, i) { const A = ASK[k], V = this.vt, D = this.diary ||= this.newDiary(); (D.v ||= []).push([this.total(), k, i, this.level]); if (D.v.length > 80) D.v.shift(); if (!A.s) return { d: 0 }; const o = V[k]; V[k] = Math.max(A.lo, Math.min(A.hi, o + A.s[i])); return { d: V[k] - o, v: V[k] }; },
  foeAdj() { return this.story() ? this.vt.war : 0; },
};
