// 1.20에서 더한 체계: 항성 관문 뒤에 이어지는 초대형 주문과, 게임을 닫은 동안의 생산. sim.js가 Sim에 붙인다
import { ITEMS, MILESTONES, RECIPES, TECHS, TIER, START } from './data.js';

// 초대형 주문. par 이 시간(분) 안에 채우면 훈장이 두 배. 열 건을 마치면 처음부터 더 큰 양으로 다시 온다
export const BIG = [
  { n: '궤도 도시의 뼈대', need: { steel: 6000, concrete: 4000 }, par: 40, medal: 8, d: '별 사이의 문 너머에서 온 첫 주문입니다. 궤도에 뜰 도시의 뼈대를 세웁니다.' },
  { n: '행성 통신망', need: { wire: 12000, board: 2500 }, par: 40, medal: 9, d: '행성 전체를 덮는 통신망입니다.' },
  { n: '무인 함대', need: { motor: 2500, servo: 700, chip: 700 }, par: 45, medal: 10, d: '자원을 나를 무인 화물선 함대를 만듭니다.' },
  { n: '태양 돛', need: { glass: 9000, titan: 2500 }, par: 45, medal: 11, d: '별빛으로 나아가는 돛입니다. 티타늄은 적색 고원에서 옵니다.' },
  { n: '이주선 선체', need: { steel: 12000, frame: 800, concrete: 6000 }, par: 50, medal: 12, d: '수만 명이 탈 배의 몸체입니다.' },
  { n: '별빛 송전탑', need: { copper: 15000, cell: 3000 }, par: 50, medal: 13, d: '행성 사이로 전기를 보내는 탑입니다.' },
  { n: '행성 방패', need: { alloy: 3000, relay: 300 }, par: 55, medal: 14, d: '떨어지는 별똥을 막을 방패입니다.' },
  { n: '궤도 조선소', need: { dock: 120, chip: 2500 }, par: 55, medal: 15, d: '정거장 모듈 120기를 이어 조선소를 짓습니다.' },
  { n: '두 번째 관문', need: { gate: 45, rcore: 120 }, par: 60, medal: 18, d: '다른 별로 가는 두 번째 관문입니다.' },
  { n: '별의 공장', need: { gate: 80, steel: 20000, chip: 4000 }, par: 75, medal: 25, d: '행성 하나를 통째로 공장으로 바꾸는 마지막 주문입니다.' },
];
const five = v => v >= 1000 ? Math.round(v / 500) * 500 : Math.max(5, Math.round(v / 5) * 5);
export const AWAY = { rate: .1, max: 24 * 3600, min: 60, span: 10, cap: [0, 1000, 500, 500, 100, 100, 100] }; // cap = 물건의 티어마다 한 번 닫을 때 얻는 최대 개수. 닫은 동안의 생산 비율, 인정하는 시간(초), 이보다 짧으면 세지 않음(초), 평균을 내는 구간(분)

// 물건이 처음 나오는 티어. 목표와 연구 자료에서 바로 뽑는다. 연습 지도에만 있는 것처럼 어디에도 없으면 6
const tierAt = lv => { let t = 1; TIER.forEach((x, i) => { if (lv >= x.at) t = i + 1; }); return t; }; let IT = null;
export const needTier = t => { const N = TECHS[t].need; return TECHS[t].tier || (N.includes('s_deep') ? 6 : N.includes('s_chem') ? 5 : N.includes('s_ele') ? 4 : N.includes('s_mec') ? 3 : 2); };
export function itemTier(k) { if (!IT) { IT = {}; const low = (k, t) => { IT[k] = Math.min(IT[k] ?? 99, t); }, rec = (r, t) => { for (const k in RECIPES[r].out) if (!RECIPES[r].alt) low(k, t); }; for (const o of START.ores) low(o, 1); for (const r of START.recipes) rec(r, 1); MILESTONES.forEach((m, i) => { for (const r of m.recipes) rec(r, tierAt(i + 1)); }); for (const t in TECHS) { const n = needTier(t); for (const o of TECHS[t].ore || []) low(o, n); for (const r of TECHS[t].recipes || []) rec(r, n); } } return Math.min(IT[k] ?? 6, 6); }
export const awayCap = k => AWAY.cap[itemTier(k)];

export const Late = {
  bigOn() { return this.level >= MILESTONES.length && !this.D().free && !this.D().scen && !this.ar; },
  bigGoal() { // 지금의 초대형 주문을 목표와 같은 모양으로 돌려준다
    if (!this.bigOn()) return null; const i = this.cnt.big || 0; if (this._bg?.big === i + 1) return this._bg; const b = BIG[i % BIG.length], lap = Math.floor(i / BIG.length), k = 1 + lap * .6, need = {}; for (const q in b.need) need[q] = lap ? five(b.need[q] * k) : b.need[q];
    return this._bg = { ...b, n: lap ? `${b.n} ${lap + 1}차` : b.n, need, big: i + 1, builds: [], recipes: [], par: Math.round(b.par * (1 + lap * .3)) }; },
  bigLeft() { const g = this.bigGoal(); if (!g) return 0; this.cnt.bigT ??= this.total(); return Math.max(0, this.cnt.bigT + g.par * 1200 - this.total()); }, // 남은 기한(틱). 처음 볼 때부터 센다
  bigDone(m) { const fast = this.bigLeft() > 0, rw = { medal: m.medal * (fast ? 2 : 1), cpu: 2 + (fast ? 1 : 0), kit: 3 }; this.add1('big'); if (fast) this.add1('bigF'); this.cnt.bigT = this.total(); this.reward(rw); this.won += 20000 + (m.big - 1) * 5000; this.given = {}; this.earn('big'); this.events.push({ t: 'big', m, rw, fast, won: 20000 + (m.big - 1) * 5000 }); return true; },

  // ---- 닫은 동안의 생산 ----
  // 최근 몇 분의 평균으로 만든 양에서 쓴 양을 뺀 값(분당)
  netRate() { const L = (this.mh || []).slice(-AWAY.span), o = {}; if (L.length) for (const { m, u } of L) { for (const k in m) o[k] = (o[k] || 0) + m[k] / L.length; for (const k in u) o[k] = (o[k] || 0) - u[k] / L.length; } else if (this.hist.length) { const f = 12 / this.hist.length; for (const h of this.hist) for (const k in h) o[k] = (o[k] || 0) + h[k] * f; for (const h of this.histU) for (const k in h) o[k] = (o[k] || 0) - h[k] * f; } for (const k in o) if (!(o[k] > .01) || !ITEMS[k] || ITEMS[k].fl) delete o[k]; return o; },
  restWork(sec) { // 저장한 때부터 지난 시간(초)으로 셈한다. 시계가 거꾸로 갔으면 0
    if (!(sec >= AWAY.min) || this.D().free || this.D().scen || this.ar || this.lost || this.awOff) return null; const s = Math.min(sec, AWAY.max), R = this.netRate(), got = {}, full = []; for (const k in R) { const w = Math.floor(R[k] * (AWAY.rate + this.fx.away) * s / 60 + 1e-6), n = Math.min(w, awayCap(k)); if (n < w) full.push(k); if (n > 0) { got[k] = n; this.stock[k] = (this.stock[k] || 0) + n; this.made[k] = (this.made[k] || 0) + n; this.cnt.away = (this.cnt.away || 0) + n; } }
    return { sec: s, real: sec, got, full, cut: sec > AWAY.max }; },
};
