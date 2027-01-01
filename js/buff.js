// 1.6에서 더한 체계: 미니게임의 보상. 건물마다 다른 버프, 종류 전체 버프, 보상 카드. sim.js가 Sim에 붙인다
import { BUILD, TPS, BTIER } from './data.js';
import { kind } from './sim.js';

// v = 등급(1~3)별 세기, m = 등급별 [최소, 최대] 분. ok(건물 종류) = 그 건물에 뜻이 있는 버프인지
const POW = new Set(['craft', 'miner', 'lab', 'pump', 'scrub', 'repair', 'arc', 'drone', 'beacon', 'pad']), GEN = new Set(['gen', 'wind', 'geo']);
export const BUFF = {
  make:  { n: '생산 가속', c: '#ffb13d', v: [.3, .6, 1], m: [[5, 10], [10, 20], [20, 30]], u: '생산 속도 +', ok: k => ['craft', 'miner', 'pump', 'lab', 'scrub', 'repair'].includes(k), ic: '<path d="M4 6l7 6-7 6zM12 6l7 6-7 6z"/>' },
  twin:  { n: '덤 생산', c: '#8fd15f', v: [.1, .2, .3], m: [[10, 15], [15, 20], [20, 30]], u: '같은 재료로 생산 +', ok: k => k === 'craft' || k === 'miner', ic: '<path d="M7 4v16M3 8h8M14 12h7M17.500 8.500v7"/>' },
  save:  { n: '전력 절감', c: '#59c9e8', v: [.5, .5, .5], m: [[30, 40], [40, 50], [50, 60]], u: '전기 사용 -', ok: k => POW.has(k), ic: '<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>' },
  clean: { n: '공해 저감', c: '#6fdc93', v: [.5, .5, .5], m: [[60, 60], [60, 60], [60, 60]], u: '공해 배출 -', ok: (k, t) => !!BUILD[t].pol, ic: '<path d="M5 19C5 9 12 5 20 4c0 9-4 15-12 15M5 21c1-5 4-8 8-10"/>' },
  gen:   { n: '발전 강화', c: '#ffe14d', v: [.3, .4, .5], m: [[30, 40], [40, 50], [50, 60]], u: '발전량 +', ok: k => GEN.has(k), ic: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>' },
  fuel:  { n: '연료 절약', c: '#d9a06a', v: [.3, .4, .5], m: [[30, 40], [40, 50], [50, 60]], u: '연료 사용 -', ok: k => k === 'gen', ic: '<path d="M12 3c4 5 6 7 6 11a6 6 0 01-12 0c0-3 2-4 3-7 1 2 2 2 3-4z"/>' },
  dig:   { n: '광맥 보존', c: '#b8a5e8', v: [1, 1, 1], m: [[20, 30], [30, 45], [45, 60]], u: '', d: '캐도 광맥이 줄지 않음', ok: k => k === 'miner', ic: '<path d="M4 9l4-5h8l4 5-8 11z"/>' },
  tough: { n: '정밀 정비', c: '#a9bcc6', v: [1, 1, 1], m: [[60, 80], [80, 100], [100, 120]], u: '', d: '고장 나지 않음', ok: k => ['drone', 'beacon', 'pad', 'wind', 'geo', 'gen', 'scrub', 'repair'].includes(k), ic: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>' },
  // 아래 셋은 건물 하나가 아니라 공장 전체에 걸린다
  guard: { n: '방어 강화', c: '#ff8a70', v: [.3, .5, .7], m: [[10, 15], [15, 20], [20, 30]], u: '포탑 피해 +', ok: () => false, ic: '<path d="M12 2v5M12 17v5M2 12h5M17 12h5"/><circle cx="12" cy="12" r="5"/>' },
  hand:  { n: '본부 제작 가속', c: '#ffd0a0', v: [.5, .75, 1], m: [[10, 15], [15, 20], [20, 30]], u: '본부 제작 속도 +', ok: () => false, ic: '<path d="M4 20l8-8M10 6l3-3 8 8-3 3zM14 8l2 2"/>' },
  mech:  { n: '기체 출력 강화', c: '#ff6f91', v: [.3, .5, .7], m: [[10, 15], [15, 20], [20, 30]], u: '전투 기체 피해 +', ok: () => false, ic: '<path d="M8 4h8v7H8zM6 6v7M18 6v7M9 11v9M15 11v9"/>' },
};
export const WIDE = .6, CHARGE = { max: 3, gap: 6 }; // 종류 전체에 걸 때 세기의 비율, 보상 기회: 최대 개수와 하나가 차는 시간(분)
// 난이도 단계(1~5)가 오르면 버프의 세기와 시간에 곱하는 값
export const LVUP = [[1, 1], [1.1, 1.2], [1.2, 1.4], [1.35, 1.7], [1.5, 2]], DUO = 3, lvUp = l => LVUP[Math.max(1, Math.min(5, l || 1)) - 1]; // DUO: 이 단계부터 버프 두 개를 고를 수 있다
export const buffText = b => BUFF[b.k].d || `${BUFF[b.k].u}${Math.round(b.v * 100)}%`;

export const Buffs = {
  // 한 건물에 걸린 효과의 합: 그 건물의 버프와 종류 전체 버프
  bfOf(e, k) { return (e.bf && e.bf.k === k ? e.bf.v : 0) + (e.bf2 && e.bf2.k === k ? e.bf2.v : 0) + (this.bfT?.[e.type]?.[k] || 0); },
  wide(k) { return this.bfT?.['*']?.[k] || 0; }, // 공장 전체 버프
  bfSum() { this.bfT = null; for (const b of this.buffs) { this.bfT ||= {}; ((this.bfT[b.ty] ||= {})[b.k] ||= 0); this.bfT[b.ty][b.k] += b.v; } this.dirty = true; this.rev++; },
  bfFor(type) { const k = kind(type); return Object.keys(BUFF).filter(b => BUFF[b].ok(k, type) && !(k === 'lab' && b === 'twin')); },
  roll(k, q, wide, l = 1) { const B = BUFF[k], g = Math.max(1, Math.min(3, q)) - 1, [a, b] = B.m[g], lo = g && B.v[g] > B.v[g - 1] ? B.v[g - 1] : B.v[g]; let v = lo + (B.v[g] - lo) * this.rand(); if (wide && ['make', 'twin', 'gen', 'fuel'].includes(k)) v = Math.max(k === 'twin' ? .1 : .3, v * WIDE); const [pv, pm] = lvUp(l); if (B.u) v = B.u.endsWith('-') ? Math.min(.8, v * pv * this.fx.bfp) : v * pv * this.fx.bfp; return { k, v: Math.round(v * 20) / 20, m: Math.round((a + (b - a) * this.rand()) * pm * this.fx.bfl) }; },
  // 고친 건물에 거는 버프. 이미 걸려 있던 것보다 약하면 시간만 늘린다
  buffOne(id, q, l = 1) { const e = this.ents.get(id); if (!e || q < 1) return null; const L = this.bfFor(e.type); if (!L.length) return null; L.push(...L.filter(k => k === 'make' || k === 'gen')); /* 생산과 발전이 두 배 자주 나온다 */ const b = this.roll(L[this.rand() * L.length | 0], q, 0, l); this.putBf(id, [b]); this.add1('buff'); return b; },
  // 새 버프를 앞에 두고, 남은 자리에는 아직 걸려 있던 다른 종류를 남긴다(건물 하나에 두 개까지). 같은 종류면 센 쪽과 긴 쪽
  putBf(id, N) { const e = this.ents.get(id); if (!e) return; this.vt.b ||= this.total() + 3 * 60 * TPS; const O = [e.bf, e.bf2].filter(b => b && b.u > this.tick), L = N.map(b => { const o = O.find(o => o.k === b.k), u = this.tick + b.m * 60 * TPS; return { k: b.k, v: Math.max(b.v, o?.v || 0), u: Math.max(u, o?.u || 0) }; }); for (const o of O) if (L.length < 2 && !L.some(b => b.k === o.k)) L.push(o); delete e.bf; delete e.bf2; if (L[0]) e.bf = L[0]; if (L[1]) e.bf2 = L[1]; if ([...O, ...L].some(b => b.k === 'gen')) this.dirty = true; this.bfs.add(id); this.rev++; },
  // 버프 두 개: 한 등급 낮은 것을 서로 다른 종류로
  duoFor(id, q, l) { const e = this.ents.get(id), L = e ? this.bfFor(e.type) : []; if (L.length < 2 || q < 1 || l < DUO) return null; const a = L.splice(this.rand() * L.length | 0, 1)[0], b = L[this.rand() * L.length | 0]; return [a, b].map(k => this.roll(k, Math.max(1, q - 1), 0, l)); },
  buffWide(ty, b) { const o = this.buffs.find(x => x.k === b.k && x.ty === ty), u = this.tick + b.m * 60 * TPS; if (o) { o.v = Math.max(o.v, b.v); o.u = Math.max(o.u, u); } else this.buffs.push({ k: b.k, ty, v: b.v, u }); this.add1('buff'); this.bfSum(); },
  chgMax() { return this.fx.arcn ? 5 : CHARGE.max; }, chgGap() { return CHARGE.gap * (this.fx.arcn ? .8 : 1); }, // 보상 기회의 최대 개수와 차는 시간(분)
  stepBuff() { // 1초마다
    for (const id of this.bfs) { const e = this.ents.get(id); if (!e?.bf) { this.bfs.delete(id); continue; } for (const k of ['bf2', 'bf']) if (e[k] && this.tick >= e[k].u) { if (e[k].k === 'gen') this.dirty = true; delete e[k]; this.rev++; } if (!e.bf && e.bf2) { e.bf = e.bf2; delete e.bf2; } if (!e.bf) this.bfs.delete(id); }
    if (this.buffs.some(b => b.u <= this.tick)) { this.buffs = this.buffs.filter(b => b.u > this.tick); this.bfSum(); }
    const A = this.arc, T = this.total(); if (A.n >= this.chgMax()) A.at = T; else if (T - A.at >= this.chgGap() * 60 * TPS) { A.n++; A.at = T; } },

  // 운 좋게 받는 물건 하나
  luckyItem(q, l = 1) { if (this.rand() >= .1 + .07 * q + .04 * (l - 1)) return null; const r = this.rand(), k = r < .4 ? 'cpu' : r < .7 || this.tier() < 2 ? 'medal' : 'kit'; this.reward({ [k]: 1 }); return k; },
  // 미니게임장의 보상 카드 세 장
  prizes(q, l = 1) {
    const own = {}; for (const e of this.others || []) if (BTIER[e.type] && !e.was) own[e.type] = (own[e.type] || 0) + 1; const T = Object.keys(own).sort((a, b) => own[b] - own[a]).slice(0, 6), L = [], add = (k, ty, w) => L.push({ t: 'buff', ty, w, k });
    for (const t of T) for (const k of this.bfFor(t)) if (['make', 'twin', 'save', 'clean', 'gen', 'fuel'].includes(k)) add(k, t, k === 'make' || k === 'gen' ? 3 : 1); if (this.turrets?.length) add('guard', '*', 4); if (this.mech) add('mech', '*', 4); add('hand', '*', 3);
    L.push({ t: 'cpu', w: (q >= 2 ? 3 : 1) + (l >= 4 ? 1 : 0) }, { t: 'medal', n: (q >= 3 ? 2 : 1) + (l >= 4 ? 1 : 0), w: 3 }, { t: 'box', w: 4 }); if (this.tier() > 1) L.push({ t: 'kit', n: l >= 5 ? 2 : 1, w: 3 }); const ALL = L.filter(p => p.t === 'buff');
    const out = []; while (out.length < 3 && L.length) { let r = this.rand() * L.reduce((a, p) => a + p.w, 0), i = 0; while (i < L.length - 1 && (r -= L[i].w) > 0) i++; const p = L.splice(i, 1)[0]; if (out.some(o => o.t === 'buff' && p.t === 'buff' && o.k === p.k)) continue; out.push(p.t === 'buff' ? { t: 'buff', ty: p.ty, ...this.roll(p.k, q, p.ty !== '*', l) } : p.t === 'box' ? { t: 'box', rw: Object.fromEntries(Object.entries(this.supply(this.level)).map(([k, n]) => [k, Math.round(n * lvUp(l)[1])])) } : { t: p.t, n: p.n || 1 }); }
    if (l >= DUO) { const a = ALL[this.rand() * ALL.length | 0], R = ALL.filter(p => p.k !== a?.k), b = R[this.rand() * R.length | 0]; if (b) out[2] = { t: 'duo', L: [a, b].map(p => ({ ty: p.ty, ...this.roll(p.k, Math.max(1, q - 1), p.ty !== '*', l) })) }; } // 셋째 카드는 한 등급 낮은 버프 두 개
    return out; },
  givePrize(p) { if (p.t === 'duo') for (const b of p.L) this.buffWide(b.ty, b); else if (p.t === 'buff') this.buffWide(p.ty, p); else if (p.t === 'box') this.reward(p.rw); else this.reward({ [p.t]: p.n }); this.add1('prize'); this.rev++; },
};
