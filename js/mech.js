// 1.6에서 더한 체계: 한 대뿐인 전투 기체. 격자를 차지하지 않고 걸어 다니며, 업그레이드를 계속 쌓는다. sim.js가 Sim에 붙인다
import { BUILD, ENEMY, NEST, TPS } from './data.js';
import { W, H } from './sim.js';
import { flowOf } from './tiers.js';
import { MID, CTR } from './mids.js'; import { UTIL } from './util.js'; import { GX, gxOf } from './gunx.js'; import { RANKN } from './traits.js'; import { FEED } from './support.js';
const Q = 4, CW = 128;

export const MECH = { n: '전투 기체', tier: 2, cost: { iron: 150, brick: 40, bolt: 80, wire: 80, glass: 20 }, make: 60, hp: 700, dmg: 34, cd: 26, range: 9, v: .085, splash: 1.7, fix: .004, down: 90, refit: 60, line: 3 };
// 종류: 처음 만들 때 고르며 주포와 패시브를 정한다. acc = 명중률, eye = 조준기 한 단계의 사정거리
export const CLS = {
  flame: { n: '화염형', g: '화염방사기', w: '근거리', hp: 1.2, v: 1.15, dmg: 12.5, cd: 5, range: 4.6, acc: 1, eye: .2, cone: .46, back: .35, heal: .012, d: '앞쪽 부채꼴의 적을 한꺼번에 태웁니다. 항상 맞습니다.', p: [['반사 장갑', '받은 피해의 35%를 때린 적에게 돌려줍니다'], ['잔불 흡수', '적을 쓰러뜨릴 때마다 내구도 1.2%를 되찾습니다. 반격 무리에서는 0.4%입니다']] },
  gun: { n: '기총형', g: '기관총', w: '중거리', gs: 1.8, gd: .6, hp: 1.2, v: 1, dmg: 15, cd: 5, range: 9.5, acc: .8, eye: .5, splash: 1, d: '한 마리씩 빠르게 쏩니다. 명중률 80%로 시작합니다.', p: [['호위 드론', '작은 드론이 맴돌며 다가오는 적을 쏩니다. 강화를 쌓으면 세 대까지 늘어납니다'], ['냉각탄', '드론이 6초마다 가까운 적 하나를 반드시 얼립니다. 2초에서 5초 동안 멈춥니다'], ['기지 강습', '적 기지 둘레 26칸에서는 받는 피해가 40% 줄고 탄이 1.8배 넓게 퍼집니다']] },
  how: { n: '포격형', g: '곡사포', w: '장거리', gd: .65, hp: 1, v: .85, dmg: 170, cd: 120, range: 15, far: 22, acc: .55, eye: 1, splash: 3.3, d: '아주 멀리 큰 포탄을 쏩니다. 매우 느리고 명중률 55%로 시작합니다.', p: [['고정 포격(시즈 모드)', '멈춰서 3초 동안 다리를 박으면 연사가 30% 빨라지고 사정거리가 15칸에서 22칸으로 늘어납니다. 다시 움직일 때 푸는 데 3초가 걸립니다'], ['넓은 폭발', '빗나간 포탄도 떨어진 자리의 적에게 피해를 줍니다. 적 기지 둘레에서는 받는 피해가 20% 줄어듭니다'], ['호위 드론', '작은 드론 두 대가 맴돌며 가까이 온 적을 쏩니다. 다리를 박는 동안에도 쏘며, 강화를 쌓으면 네 대까지 늘어납니다']] },
};
const NEARFOE = 8, RAID = 26; // RAID = 적 기지로 치는 둘레. 여기서는 기총형과 포격형이 덜 다친다 (gd = 받는 피해, gs = 탄이 퍼지는 넓이)
export const SIEGE = { t: 60, up: 1.3 }, DRONE2 = { r: 7, cd: 16, mul: .45, cool: 120, ice: [40, 100], near: 5.5, base: 15, how: 1 };
export const upSec = n => Math.min(180, 15 + n * 9); // n단계에서 다음 단계로 올리는 시간(초)
// 부위마다 단계를 쌓는다. up = 한 단계의 효과, max가 없으면 끝없이 올린다. mat = 단계 묶음(0~2, 3~5, 6~9, 10~14, 15~)별 재료
export const PART = {
  gun:   { n: '주포', d: '피해 +20%', up: .2, mat: [{ iron: 40, bolt: 30 }, { steel: 30, bolt: 60 }, { steel: 60, motor: 12 }, { frame: 4, chip: 8, steel: 50 }, { alloy: 12, chip: 14, bolt: 200 }] },
  armor: { n: '장갑', d: '내구도 +20%', up: .2, mat: [{ iron: 50, brick: 30 }, { steel: 35, brick: 60 }, { steel: 40, concrete: 120 }, { frame: 4, concrete: 160, brick: 120 }, { alloy: 10, concrete: 160, brick: 100 }] },
  rate:  { n: '장전 장치', d: '발사 속도 +10%', up: .1, max: 20, mat: [{ copper: 40, wire: 40 }, { bearing: 10, wire: 80, bolt: 40 }, { motor: 14, bearing: 20, bolt: 80 }, { servo: 6, board: 16 }, { servo: 8, chip: 14, bolt: 200 }] },
  aim:   { n: '조준 보정', d: '명중률 +4%p', up: .04, max: 15, mat: [{ glass: 20, bolt: 40 }, { glass: 30, bearing: 10, bolt: 60 }, { board: 12, glass: 40, bolt: 80 }, { chip: 8, board: 20 }, { chip: 22, servo: 10 }] },
  leg:   { n: '다리', d: '이동 속도 +10%', up: .1, max: 10, mat: [{ iron: 40, bolt: 40 }, { bearing: 10, bolt: 80 }, { motor: 14, steel: 40 }, { servo: 6, frame: 4 }, { servo: 16, frame: 8 }] },
  eye:   { n: '조준기', d: '사정거리 +0.6칸', up: .6, max: 10, mat: [{ glass: 24, wire: 40 }, { glass: 30, wire: 90, bolt: 60 }, { glass: 50, board: 12, bolt: 80 }, { chip: 8, glass: 140 }, { chip: 24, resin: 40 }] },
  fix:   { n: '수리 장치', d: '스스로 고치는 속도 +30%', up: .3, max: 15, mat: [{ copper: 40, bolt: 30 }, { steel: 20, wire: 90 }, { motor: 10, board: 10 }, { cell: 14, board: 20 }, { cell: 40, chip: 16 }] },
};
// 단계를 모두 더한 수가 at에 이르면 무기가 저절로 달린다
export const ARMS = [
  { k: 'rocket', at: 8, n: '어깨 로켓', d: '5초마다 로켓 3발을 멀리 있는 적에게 쏩니다', cd: 100, more: 4, mul: 1.2, r: 2.2 },
  { k: 'field', at: 18, n: '방전 고리', d: '가까이 붙은 적 여럿에게 1.5초마다 전기를 뿜습니다', cd: 30, r: 5, mul: .7, hits: 8 },
  { k: 'beam', at: 30, n: '집속 광선', d: '10초마다 한 줄로 꿰뚫는 강한 광선을 쏩니다', cd: 200, more: 5, mul: 9 },
];
import { growOf } from './trade.js';
export const partOf = p => PART[p] || UTIL[p] || GX[p]; // 강화할 수 있는 부위와 유틸리티와 주포 특화
export const mechSum = m => { let n = 0; for (const p in PART) n += m?.up?.[p] || 0; return n; }; // 유틸리티 단계는 세지 않는다
// 상체는 다리와 따로 돈다. turn = 한 틱에 도는 각도, fit = 이만큼 맞으면 쏜다, back = 겨눌 것이 없어진 뒤 앞을 보기까지(틱)
export const TORSO = { flame: { turn: .5, fit: .42 }, gun: { turn: .42, fit: .3 }, how: { turn: .2, fit: .12 }, old: { turn: .3, fit: .2 }, back: 36 };
const bend = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export const mechRank = m => Math.floor(Math.sqrt((m?.k || 0) / 10)); // 처치 수로 오르는 숙련도. 10, 40, 90, 160...
export const MARK = ['기본형', '강화형', '중장형', '돌격형', '결전형']; export const markOf = m => { const n = mechSum(m); return n >= 45 ? 4 : n >= 30 ? 3 : n >= 18 ? 2 : n >= 8 ? 1 : 0; };

export const Mech = {
  // 지금 움직일 수 있는 기체들. 전투 시뮬레이션에서는 소형 전투 기체가 더해진다
  mechs() { const m = this.mech, L = m && !m.off ? [m] : []; for (const q of this.mids) if (q.st && !q.off) L.push(q); for (const q of this.aids) if (!q.off) L.push(q); return L; },
  mechNear(x, y, L = this.mechs()) { let b = null, bd = 1e18; for (const m of L) { const d = (m.x - x) ** 2 + (m.y - y) ** 2; if (d < bd) { bd = d; b = m; } } return b; },
  upTime(n) { return upSec(n) * this.fx.mut; },
  mechCan() { return !this.mech && this.tier() >= MECH.tier; },
  // 종류가 없는 기체는 1.6에서 만든 것: 예전 대포 그대로이고, 창에서 무료로 종류를 고를 수 있다
  mechStat(m = this.mech) { if (m.mid) return this.midStat(m); if (m.aid) return this.aidStat(m); const u = m.up, C = CLS[m.c] || { hp: 1, v: 1, dmg: MECH.dmg, cd: MECH.cd, range: MECH.range, acc: .75, eye: .6, splash: MECH.splash }, z = (m.sg >= SIEGE.t ? SIEGE.up : 1) * this.fx.mrt * this.sprayRate(m.c) * (1 + this.heatUp(m)), ac = C.acc + (u.aim || 0) * PART.aim.up + this.fx.mac, sl = (C.splash || 0) * this.fx.msp * (C.gs && m.x != null && this.nearRaid(m) ? C.gs : 1), hp = Math.round(MECH.hp * C.hp * (1 + (u.armor || 0) * PART.armor.up) * this.fx.ah * this.fx.ahx), sp = this.utOn('spray') ? 1 - this.utPow('spray') : 0, x = this.gxLv(m), xv = this.gxVal(m); return { C, x, out: !x ? 0 : m.c === 'gun' ? sl + xv : m.c === 'how' ? sl * GX.x_how.wide : 0, pct: !x ? 0 : m.c === 'gun' ? GX.x_gun.ring : xv, acc: Math.min(1, ac) * (sp || 1), crit: sp ? 0 : Math.min(1, Math.max(0, ac - 1) + this.fx.mc), cone: (C.cone || 0) * this.fx.cone, splash: sl, hp, dmg: C.dmg * (1 + (u.gun || 0) * PART.gun.up) * (1 + mechRank(m) * .03) * this.bonus.dmg * (1 + this.wide('mech')) * (this.feedOn('ap') ? 1 + FEED.ap.v : 1) * this.fx.am * (this.fx.mkill ? 1 + Math.min(.3, Math.floor((m.k || 0) / 25) * .01) : 1) * (this.fx.mlast && m.hp < hp * .4 ? 1 + this.fx.mlast : 1), cd: C.cd / (1 + (u.rate || 0) * PART.rate.up) / z, range: this.reachOf(m, m.sg >= SIEGE.t) * (sp ? UTIL.spray.range : 1), v: MECH.v * C.v * (1 + (u.leg || 0) * PART.leg.up) * (this.utOn('dash') ? UTIL.dash.v : 1) * this.fx.mv, fix: MECH.fix * this.fx.mf * (1 + (u.fix || 0) * PART.fix.up) }; },
  // 특성 '달아오른 총열': 쉬지 않고 쏜 5초마다 공격 속도 5%, 25%까지
  heatUp(m) { return this.fx.mheat && m.h0 != null && this.tick - m.ft <= 60 + (m.hc || 0) ? Math.min(.25, Math.floor((this.tick - m.h0) / 100) * .05) : 0; },
  // 조준기까지 더한 사정거리. far = 다리를 박았을 때의 거리(포격형)
  reachOf(m, dug) { const C = CLS[m.c] || { range: MECH.range, eye: .6 }, e = ((m.mini && this.mech || m).up?.eye || 0) * C.eye; return (dug && C.far ? C.far + e * SIEGE.up : C.range + e) * this.fx.mr; },
  mechHome() { return [this.hub.x + 1.5, this.hub.y + 5.5]; },
  makeMech(c = 'gun') { if (!CLS[c]) return { err: '종류를 고르세요' }; if (!this.mechCan()) return { err: '아직 만들 수 없습니다' }; for (const k in MECH.cost) if (this.stock[k] < MECH.cost[k]) return { err: '재료가 부족합니다' }; for (const k in MECH.cost) { this.stock[k] -= MECH.cost[k]; this.use(k, MECH.cost[k]); } const [x, y] = this.mechHome(); this.mech = { c, q: [], sg: 0, x, y, a: 0, t: 0, hp: MECH.hp, up: {}, k: 0, cd: 0, sk: 0, o: null, off: this.tick + MECH.make * TPS, mk: 1 }; this.add1('mech'); this.rev++; return { ok: 1 }; },
  // 종류 바꾸기: 본부 가까이에서, 처음 만들 때와 같은 재료로. 강화는 그대로 남는다. 1.6의 기체는 한 번 무료
  refitMech(c) { const m = this.mech; if (!m || m.off || !CLS[c] || m.c === c) return { err: '지금은 바꿀 수 없습니다' }; const [x, y] = this.mechHome(); if (m.c && Math.hypot(m.x - x, m.y - y) > 14) return { err: '본부 옆으로 복귀한 뒤 바꿀 수 있습니다' }; if (m.c) { for (const k in MECH.cost) if (this.stock[k] < MECH.cost[k]) return { err: '재료가 부족합니다' }; for (const k in MECH.cost) { this.stock[k] -= MECH.cost[k]; this.use(k, MECH.cost[k]); } } m.c = c; m.o = null; m.sg = 0; m.rf = 1; m.off = this.tick + MECH.refit * TPS; this.rev++; return { ok: 1 }; },
  mechLv(p) { const m = this.mech; return (m?.up[p] || 0) + (m?.q || []).filter(q => q.p === p).length; }, // 예약까지 더한 단계
  // 1.10부터 재료는 예전의 절반이고, 나머지 절반 값은 돈(mechPay)으로 낸다
  mechUpCost(p, n = this.mechLv(p)) { const i = n < 3 ? 0 : n < 6 ? 1 : n < 10 ? 2 : n < 15 ? 3 : 4, b = [0, 3, 6, 10, 15][i], c = partOf(p).mat[i]; return Object.fromEntries(Object.entries(c).map(([k, v]) => [k, Math.ceil(v * (1 + (n - b) * .4) * .5 * (this.ar ? 1 : growOf('mat', n)) * this.fx.muc)])); },
  // 강화는 한 번에 하나씩 시간을 들여 진행한다. 세 개까지 예약
  upMech(p) { const m = this.mech, P = partOf(p); if (!m || !P || m.mk) return { err: '기체가 없습니다' }; if (!PART[p] && !this.utHas(p)) return { err: '연구를 먼저 마쳐야 합니다' }; if (GX[p] && GX[p].c !== m.c) return { err: '이 종류의 특화가 아닙니다' }; const n = this.mechLv(p), Q = m.q ||= []; if (P.max && n >= P.max) return { err: '끝까지 올렸습니다' }; if (Q.length >= MECH.line) return { err: '강화는 세 개까지 예약할 수 있습니다' }; const c = this.mechUpCost(p); for (const k in c) if (!(this.stock[k] >= c[k])) return { err: '재료가 부족합니다' }; const w = this.mechPay(n + (UTIL[p] ? 2 : GX[p] ? 8 : 0)); if (this.won < w) return { err: '돈이 부족합니다. 본부 창고의 물건을 팔아 모으세요' }; this.won -= w; for (const k in c) { this.stock[k] -= c[k]; this.use(k, c[k]); } const t = Math.round(this.upTime(n + (GX[p] ? 4 : 0)) * TPS); Q.push({ p, c, w, left: t, all: t }); this.rev++; return { ok: 1 }; },
  // 특성 카드로 바로 오르는 단계. 끝까지 올린 부위 대신 가장 낮은 다른 부위가 오른다
  freeUp(L) { const m = this.mech; if (!m) return; for (let p of L) { const full = k => PART[k].max && (m.up[k] || 0) >= PART[k].max; if (full(p)) p = Object.keys(PART).filter(k => !full(k)).sort((a, b) => (m.up[a] || 0) - (m.up[b] || 0))[0]; const h = this.mechStat().hp; m.up[p] = (m.up[p] || 0) + 1; if (!m.off) m.hp += this.mechStat().hp - h; this.add1('mechup'); this.events.push({ t: 'mechUp', p, n: m.up[p] }); } this.rev++; },
  dropUp(i) { const Q = this.mech?.q, q = Q?.[i]; if (!q) return false; const last = Q.findLastIndex(o => o.p === q.p), z = Q[last]; for (const k in z.c) this.stock[k] += z.c[k]; this.won += z.w || 0; Q.splice(last, 1); this.rev++; return true; }, // 같은 부위의 마지막 예약부터 취소
  stepUp(m) { const q = m.q?.[0]; if (!q || --q.left > 0) return; m.q.shift(); const a = mechSum(m), h = this.mechStat().hp; m.up[q.p] = (m.up[q.p] || 0) + 1; if (!m.off) m.hp += this.mechStat().hp - h; this.add1('mechup'); this.rev++; const b = mechSum(m); this.events.push({ t: 'mechUp', p: q.p, n: m.up[q.p], arm: ARMS.find(w => a < w.at && b >= w.at)?.n, mk: markOf(m) !== markOf({ up: { gun: a } }) }); },
  // 명령: move 그 자리로, atk 그 자리를 공격, home 본부 옆으로
  orderMech(k, x, y) { return this.mids.some(m => m.st) ? this.orderAll(k, x, y) : this.order1(this.mech, k, x, y); },
  order1(m, k, x, y) { if (!m || m.off) return false; if (k === 'home') [x, y] = this.mechHome(); x = Math.max(2, Math.min(W - 3, x)); y = Math.max(2, Math.min(H - 3, y)); m.o = { k, x, y, t: 0 }; m.sk = 0; m._f = null; return true; },
  packMech(m = this.mech) { if (!m) return null; const { _f, _sm, rx, ry, ra, ph, tg, o0, rt2, sd, kk, fx, fy, rl, zl, bl, fl, dl, _g, _sm2, _gf, _cf, sel, bk, ms, _tg, _tn, _gr, _ut, _mv, xl, _xd, ...o } = m; if (o.ua) o.ua = { ...o.ua }; if (o.uc) o.uc = { ...o.uc }; return { ...o, up: { ...o.up }, q: (o.q || []).map(q => ({ ...q })) }; },
  // 다른 지역에 도착하면 본부 옆에 함께 내린다. t0 = 떠나온 지역의 시각
  landMech(t0) { const m = this.mech; this.landMids(t0); this.landSup(); if (!m) return; [m.x, m.y] = this.mechHome(); m.o = null; m._f = null; m.sg = 0; if (m.off) m.off += this.tick - t0; m.ft = m.xt = m.hu = m.rt = m.bt = m.zt = m.dt = m.ct = m.lt = -999; delete m.h0; m.sh = m.su = 0; m.ua = {}; m.uc = {}; m._tg = m._tn = null; },
  walkMech(m, x, y, v) { // 물과 암벽은 돌아가고, 건물은 넘어간다
    const f = m._f ||= flowOf(this.land, m.o.x / Q | 0, m.o.y / Q | 0), cx = m.x / Q | 0, cy = m.y / Q | 0, c = f[cy * CW + cx]; let tx = x, ty = y;
    if (c > 1 && c !== 65535) { let b = c; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = cx + i, d = cy + j; if (a < 0 || d < 0 || a >= CW || d >= CW || i && j && (f[cy * CW + a] === 65535 || f[d * CW + cx] === 65535)) continue; const q = f[d * CW + a]; if (q < b) { b = q; tx = a * Q + 2; ty = d * Q + 2; } } }
    const d = Math.hypot(tx - m.x, ty - m.y); if (d < .02) return; const x0 = m.x, y0 = m.y, u = m.ht; m.ht = -99; this.walk(m, tx, ty, Math.min(v, d)); m.ht = u; m.go = Math.hypot(m.x - x0, m.y - y0) > .003 ? 1 : 0; },
  mechFell(m, f) { if (!f.ch || (m.kc = (m.kc || 0) + 1) % 4 === 0) m.k++; /* 반격 무리는 수가 많아 네 마리를 하나로 센다 */ if (m.c === 'flame') { const h = this.mechStat(m).hp; m.hp = Math.min(h, m.hp + h * CLS.flame.heal * this.fx.aex * (f.ch ? CTR.heal : 1)); } if (this.fx.ae) { const h = this.mechStat(m).hp; m.hp = Math.min(h, m.hp + h * this.fx.ae * this.fx.aex * (f.ch ? CTR.heal : 1)); } }, // 기체가 적을 쓰러뜨렸을 때
  mechHit(m, x, y, r, d, r2 = 0, p = 0) { // 둘레의 적과 군락에 피해. 맞힌 것이 있으면 true. r2 = 넓어진 바깥 범위, p = 그곳의 피해 비율
    let n = 0; for (const f of this.prey()) if (f.hp > 0) { const e = Math.hypot(f.x - x, f.y - y) - (f.df ? .5 : 0); if (e >= r && e >= r2) continue; this.hit(f, e < r ? d : d * p); n = 1; if (f.hp <= 0) this.mechFell(m, f); }
    for (const q of [...this.nests]) { const e = Math.hypot(q.x + .5 - x, q.y + .5 - y) - 1; if (e >= r && e >= r2) continue; this.mechNest(m, q, e < r ? d : d * p); n = 1; } return n; },
  mechNest(m, q, d) { if (m.aid) return; /* 지원 기체는 방어만 한다 */ const b = q.hp; d *= this.fx.sgr; this._mb = 1; this.hurtNest(q, d); this._mb = 0; if (q.hp <= 0 && b > 0) { m.k += 10; this.mechFell(m, q); } },
  mechHurt(d, by, m = this.mech) { if (!m || m.off) return; if (this.feedOn('plate')) d *= 1 - FEED.plate.v; if (CLS[m.c]?.gd && !m.mid && this.nearRaid(m)) d *= CLS[m.c].gd; if (this.fx.msh) { if (!(m.sh > this.tick) && m.hp - d < this.mechStat(m).hp * .35) { m.su = this.tick + 5 * TPS; m.sh = this.tick + 90 * TPS; this.events.push({ t: 'mshield', x: m.x, y: m.y }); } if (m.su > this.tick) d *= .2; } m.hp -= d; m.hu = this.tick; if (by && by.hp > 0) { if (m.c === 'flame') { m.bk = this.tick; this.hit(by, d * CLS.flame.back); if (by.hp <= 0) this.mechFell(m, by); } if (this.fx.thorn) this.hit(by, this.fx.thorn * this.bonus.dmg); } if (m.hp <= 0) this.downMech(m); },
  nearRaid(m) { if (this.ar) return false; if (m.nrT === this.tick) return m.nr; m.nrT = this.tick; return m.nr = this.nests.some(n => Math.hypot(n.x - m.x, n.y - m.y) < RAID); }, // 적 기지를 치는 중인가
  biteMech(f, E, m) { if (E.boom) return this.pop(f, 1); f.cd = E.range ? 36 : 20; f.bt = this.tick; this.mechHurt(f.dm || E.dmg, f, m); },
  // 주포 한 발. 빗나가면 겨눈 곳에서 벗어난 자리에 떨어진다
  mechFire(m, S, aim) {
    const T = this.tick, C = S.C, c = S.crit && this.rand() < S.crit ? 2 : 1, D = S.dmg * c; if (this.fx.mheat) { if (m.h0 == null || T - (m.ft ?? -999) > 60 + (m.hc || 0)) m.h0 = T; m.hc = Math.ceil(S.cd); } m.cd += this.lucky(this.fx.mtw) ? Math.min(3, S.cd) : S.cd; m.ft = T; let { x, y } = aim;
    if (m.c === 'flame') { const L = S.range + .6, on = (q, w) => { const X = q.x + w - m.x, Y = q.y + w - m.y, d = Math.hypot(X, Y); if (d > L + (w || q.df ? .8 : 0)) return false; const a = Math.abs(Math.atan2(Math.sin(Math.atan2(X, Y) - m.t), Math.cos(Math.atan2(X, Y) - m.t))); return a < S.cone || d < 1.6; }; m.fx = x; m.fy = y; if (S.x) this.ignite(m, x, y, S); for (const f of this.prey()) if (f.hp > 0 && on(f, 0) && (S.acc >= 1 || this.rand() < S.acc)) { this.hit(f, D); if (f.hp <= 0) this.mechFell(m, f); } for (const n of [...this.nests]) if (on(n, .5)) this.mechNest(m, n, D); return; }
    const hit = this.rand() < S.acc; m.ms = hit ? 0 : 1; if (!hit) { const a = this.rand() * 6.283, r = m.c === 'how' ? 2 + this.rand() * 2.6 : 1.1 + this.rand() * 1.4; x += Math.cos(a) * r; y += Math.sin(a) * r; } m.fx = x; m.fy = y;
    if (m.c === 'how') { this.shots.push({ x: m.x, y: m.y, tx: x, ty: y, a: T, b: T + 10 + Math.round(Math.hypot(x - m.x, y - m.y) * 1.3), d: D, r: S.splash, r2: S.out, p: S.pct }); if (this.lucky(this.fx.tw)) this.shots.push({ ...this.shots[this.shots.length - 1], b: this.shots[this.shots.length - 1].b + 8 }); this.events.push({ t: 'howl', x: m.x, y: m.y }); return; }
    if (!m.c || T % 10 < 5) this.events.push({ t: 'mshot', x, y, s: m.c ? .35 + S.x * .2 : 1, r: S.out }); this.mechHit(m, x, y, S.splash, D, S.out, S.pct); },
  stepShots() { const T = this.tick, L = this.shots; if (!L.some(f => f.b <= T)) return; this.shots = L.filter(f => f.b > T); for (const f of L) if (f.b <= T) { this.events.push({ t: 'blast', x: f.tx, y: f.ty, s: f.r2 ? 2.2 : 1.3, r: f.r, r2: f.r2 }); if (this.mech) this.mechHit(this.mech, f.tx, f.ty, f.r, f.d, f.r2, f.p); } },
  // 두 사정거리: [서서 쏠 때, 다리를 박았을 때]
  siegeR(m) { const k = this.utOn('spray') ? UTIL.spray.range : 1; return [this.reachOf(m) * k, this.reachOf(m, 1) * k]; },
  // 강제공격을 받은 포격형: 서서 닿으면 바로 쏘고, 박아야 닿으면 박은 뒤 쏘고, 그보다 멀면 박아서 닿을 곳까지 걷는다(null). e = 겨눈 곳까지의 거리
  siegeFor(m, o, e) {
    const [a, b] = this.siegeR(m), auto = m.as !== 0; if (m.sg >= SIEGE.t) return e <= b + .3 ? 1 : -1;
    if (m.sg > 0) return e <= a && !o.dg ? auto && m.sg * 2 >= SIEGE.t ? 1 : -1 : auto && e <= b + .3 ? (o.dg = 1) : -1;
    o.dg = 0; return e <= a ? 0 : auto && e <= b * .97 ? (o.dg = 1) : null; },
  stepMech(m = this.mech) {
    const T = this.tick, h = this.hub; this.stepUp(m); if (m.off) { if (T < m.off) return; [m.x, m.y] = this.mechHome(); this.events.push({ t: m.mk ? 'mechNew' : 'mechBack', rf: m.rf }); m.off = 0; delete m.mk; delete m.rf; m.sg = 0; m.o = null; m.hp = this.mechStat(m).hp; this.rev++; return; }
    if (T % 20 === 0 && !m.mid && !m.mini && !m.aid && !this.ar) { const r = Math.min(RANKN, mechRank(m)); if (r > (this.tx.rk || 0)) { this.tx.rk = (this.tx.rk || 0) + 1; if (this.earn('rank')) this.events.push({ t: 'rankUp', n: r }); } }
    this.utStep(m); let S = this.mechStat(m); const o = m.o, how = m.c === 'how'; m.go = 0; if (m.cd > 0) m.cd--; let still = 1, dig = null; // still = 0이면 움직이려는 중. dig = 강제공격이 정한 다리의 움직임(1 박기, -1 풀기, 0 그대로)
    // 움직임
    let aim = null; if (o) { const d = Math.hypot(o.x - m.x, o.y - m.y);
      if (o.k === 'atk') { if (m.tg && m.tg.hp <= 0 && m.tg.rage != null) o.nx = 1; if (m.tg && (m.tg.hp <= 0 || Math.hypot(m.tg.x - o.x, m.tg.y - o.y) > 7)) m.tg = null; if (!m.tg) { let b = null, bd = 16; for (const f of this.prey()) { const q = (f.x - o.x) ** 2 + (f.y - o.y) ** 2; if (f.hp > 0 && q < bd) { bd = q; b = f; } } for (const n of this.nests) { const q = (n.x + .5 - o.x) ** 2 + (n.y + .5 - o.y) ** 2; if (q < bd) { bd = q; b = n; } } m.tg = b; } if (m.tg && m.tg.hp <= 0) m.tg = null; const g = m.tg || o, w = m.tg && m.tg.rage != null ? .5 : 0; aim = { x: g.x + w, y: g.y + w }; const e = Math.hypot(aim.x - m.x, aim.y - m.y); if (how) { dig = this.siegeFor(m, o, e); if (dig === null) { dig = 0; this.walkMech(m, o.x, o.y, S.v); } } else if (e > S.range * .9) { still = 0; this.walkMech(m, o.x, o.y, S.v); } if (m.tg || how && !o.nx) o.t = 0; /* 포격형은 이동이나 복귀를 시킬 때까지 그 자리를 계속 쏜다. 공격하던 군락을 부쉈을 때만 스스로 끝낸다 */ else if (d <= S.range && ++o.t > 100) { m.o = null; this.events.push({ t: 'mechDone', k: 'atk' }); } }
      else if (d < .3) { m.o = null; this.events.push({ t: 'mechDone', k: o.k, x: m.x, y: m.y }); } else if (m.sg > 0) still = 0; else { still = 0; this.walkMech(m, o.x, o.y, S.v); if (!m.go) { if (++o.t > 60) { m.o = null; this.events.push({ t: 'mechDone', k: 'stuck', x: m.x, y: m.y }); } } else o.t = 0; } }
    // 고정 포격: 멈춘 채 쏠 것이 있으면 3초에 걸쳐 다리를 박고, 움직이려면 3초에 걸쳐 푼다
    if (how && dig !== null) { if (dig < 0 && m.sg > 0) m.sg--; else if (dig > 0 && m.sg < SIEGE.t && ++m.sg === SIEGE.t) S = this.mechStat(m); } else if (how) { if (!still) { if (m.sg > 0) m.sg--; } else if (m.sg < SIEGE.t && m.as !== 0 && (aim || m.sg > 0 || T % 10 === 0 && (this.nearFoe(m.x, m.y, this.siegeR(m)[1]) || this.nests.some(n => Math.hypot(n.x + .5 - m.x, n.y + .5 - m.y) < this.siegeR(m)[1])))) { m.sg++; if (m.sg === SIEGE.t) S = this.mechStat(m); } else if (m.as === 0 && m.sg > 0) m.sg--; } const busy = how && m.sg > 0 && m.sg < SIEGE.t; // 바꾸는 동안에는 쏘지 않는다
    // 주포: 강제공격 자리가 닿으면 그곳을, 아니면 닿는 적과 군락을 스스로 쏜다
    if (aim && Math.hypot(aim.x - m.x, aim.y - m.y) > S.range + .3) aim = null; if (aim && this.ctr.L.length && m.tg?.rage != null) { const f = this.nearFoe(m.x, m.y, Math.min(S.range, CTR.near)); if (f) aim = null; } /* 군락을 치는 중에도 반격 무리가 다가오면 그쪽부터 쏜다 */ if (aim && how && !m.tg && this.nearFoe(m.x, m.y, NEARFOE)) aim = null; /* 빈 땅을 쏘는 중에 적이 코앞까지 오면 그 적부터 */ aim ||= this.lockOn(m, S);
    // 상체는 다리와 상관없이 겨눈 쪽으로 돌고, 겨눌 것이 없어지면 잠시 뒤에 걷는 쪽을 본다. 조준이 맞았을 때만 쏜다
    const B0 = TORSO[m.c] || TORSO.old; let off = 0; if (aim) m.lt = T; if (aim || m.go && T - (m.lt ?? -999) > TORSO.back) { const d = bend(m.t, aim ? Math.atan2(aim.x - m.x, aim.y - m.y) : m.a), s = Math.max(-B0.turn, Math.min(B0.turn, d)); m.t = bend(0, m.t + s); off = Math.abs(d - s); }
    if (aim && m.cd <= 0 && !busy && off < B0.fit) { if (m.cd < -1) m.cd = 0; this.mechFire(m, S, aim); } else if (m.cd < 0) m.cd = 0; if (m.mid) return; if (m.c === 'gun' || m.c === 'how') this.stepEscort(m, S); else if (S.x && m.c === 'flame') this.stepFlare(m, S);
    // 단계를 쌓으면 달리는 무기
    const W1 = S.dmg / S.C.dmg * MECH.dmg, N = mechSum(m), [R, F, B] = ARMS, foe = this.prey().length || aim; if (foe) {
      if (N >= R.at && T - (m.rt ?? -999) >= R.cd) { const L = this.prey().filter(f => f.hp > 0 && Math.hypot(f.x - m.x, f.y - m.y) < 9 + R.more).slice(0, 3); if (!L.length && aim) L.push(aim); if (L.length) { m.rt = T; m.rl = L.map(f => [f.x, f.y]); for (const [x, y] of m.rl) { this.mechHit(m, x, y, R.r, W1 * R.mul); this.events.push({ t: 'blast', x, y, s: .7 }); } } }
      if (N >= F.at && T - (m.zt ?? -999) >= F.cd) { const L = this.prey().filter(f => f.hp > 0 && Math.hypot(f.x - m.x, f.y - m.y) < F.r).slice(0, F.hits); if (L.length) { m.zt = T; m.zl = L.map(f => [f.x, f.y]); for (const f of L) { this.hit(f, W1 * F.mul); if (f.hp <= 0) this.mechFell(m, f); } } }
      if (N >= B.at && aim && T - (m.bt ?? -999) >= B.cd) { const a = m.t, L = 9 + B.more, u = Math.sin(a), v = Math.cos(a); m.bt = T; m.bl = [m.x + u * L, m.y + v * L]; for (const f of this.prey()) { const p = (f.x - m.x) * u + (f.y - m.y) * v; if (p > 0 && p < L && Math.abs((f.x - m.x) * v - (f.y - m.y) * u) < 1.6 && f.hp > 0) { this.hit(f, W1 * B.mul); if (f.hp <= 0) this.mechFell(m, f); } } for (const n of [...this.nests]) { const x = n.x + .5 - m.x, y = n.y + .5 - m.y, p = x * u + y * v; if (p > 0 && p < L && Math.abs(x * v - y * u) < 2) { this.mechNest(m, n, W1 * B.mul); } } this.events.push({ t: 'blast', x: m.bl[0], y: m.bl[1] }); } }
    // 수리: 전투가 끝나고 5초 뒤부터. 본부 옆에서는 다섯 배
    if (T % 20 === 0 && m.hp < S.hp && T - (m.hu ?? -999) > 100) m.hp = Math.min(S.hp, m.hp + S.hp * S.fix * (Math.hypot(m.x - h.x - 1.5, m.y - h.y - 1.5) < 9 ? 5 : 1)); },
  // 겨눌 적: 가까우면서 상체가 이미 향한 쪽을 먼저. 한 번 겨누면 쓰러지거나 벗어나거나, 훨씬 가까운 적이 나타날 때까지 바꾸지 않는다
  lockOn(m, S) {
    const T = this.tick, far = f => Math.hypot(f.x - m.x, f.y - m.y); let f = m._tg; if (f && (f.hp <= 0 || far(f) > S.range + .3 || T % 20 === 0 && !this.prey().includes(f))) f = m._tg = null;
    if (T % 5 === 0 || !f && m.cd <= 0) { let b = null, bs = 1e9; if (this.prey().length) for (const o of this.prey()) { if (o.hp <= 0) continue; const d = far(o); if (d >= S.range) continue; const s = d + Math.abs(bend(m.t, Math.atan2(o.x - m.x, o.y - m.y))) * 1.2; if (s < bs) { bs = s; b = o; } } if (b && (!f || far(b) < far(f) * .55)) f = m._tg = b; }
    if (f || m.aid) return f || null; let n = m._tn; if (n && (n.hp <= 0 || Math.hypot(n.x + .5 - m.x, n.y + .5 - m.y) >= S.range + .5)) n = m._tn = null; if (!n && T % 5 === 0) n = m._tn = this.nests.find(n => Math.hypot(n.x + .5 - m.x, n.y + .5 - m.y) < S.range + .5) || null; return n ? { x: n.x + .5, y: n.y + .5 } : null; },
  // 균수가 기체를 본 경우: 닿으면 때리고 가까우면 달려든다
  onMech(f, E) {
    const m = this.mechNear(f.x, f.y); if (!m) return false; const d = Math.hypot(m.x - f.x, m.y - f.y), r = (E.range || 0) + 1.8; if (d > 9 || f.tg && this.ents.get(f.tg)) return false; f.a = Math.atan2(m.x - f.x, m.y - f.y);
    if (d <= r) { if (f.cd <= 0) this.biteMech(f, E, m); return true; } this.walk(f, m.x, m.y, E.v); return true; },
  // 호위 드론: 맴돌며 가볍게 쏘고, 6초마다 가까운 적 하나를 반드시 얼린다 (2~5초)
  escorts(m = this.mech) { if (m?.mid) return 0; const n = mechSum(m); return (n >= 24 ? 3 : n >= 12 ? 2 : 1) + (m?.c === 'how' ? DRONE2.how : 0) + this.fx.wman; },
  stepEscort(m, S) { const T = this.tick, D = DRONE2; if (!this.prey().length || T % 4) return; if (T - (m.dt ?? -999) >= D.cd) { const L = this.prey().filter(f => f.hp > 0 && Math.hypot(f.x - m.x, f.y - m.y) < D.r).sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y)); if (L.length) { const G = Array.from({ length: this.escorts(m) }, (_, i) => L[i % L.length]); m.dt = T; m.dl = G.map(f => [f.x, f.y]); for (const f of G) { if (f.hp <= 0) continue; this.hit(f, S.dmg / S.C.dmg * D.base * D.mul); if (f.hp <= 0) this.mechFell(m, f); } } }
    if (m.c === 'gun' && T - (m.ct ?? -999) >= D.cool) { const f = this.nearFoe(m.x, m.y, D.near); if (f && !f.df) { m.ct = T; f.fz = T + D.ice[0] + Math.floor(this.rand() * (D.ice[1] - D.ice[0] + 1)); this.events.push({ t: 'ice', x: f.x, y: f.y }); } } },
  downMech(m = this.mech) { if (m.aid) { m.hp = 0; m.gone = 1; this.events.push({ t: 'aidDown', x: m.x, y: m.y }); return; } if (m.mid) { m.hp = 0; m.off = this.tick + this.fx.midt * TPS; m.o = null; m.tg = null; this.events.push({ t: 'midDown', no: m.no, x: m.x, y: m.y }); this.rev++; return; } if (this.fx.mphx && !m.mini && !(this.tx.rv > this.tick && this.tx.rv <= this.tick + 6000)) { this.tx.rv = this.tick + 6000; m.hp = this.mechStat(m).hp / 2; m.hu = this.tick; this.events.push({ t: 'mechSave', x: m.x, y: m.y }); return; } m.hp = 0; m.off = this.tick + Math.round(Math.min(300, MECH.down + mechSum(m) * 3) * this.fx.mdn * TPS); m.o = null; m.tg = null; m.sg = 0; this.events.push({ t: 'mechDown', x: m.x, y: m.y }); this.add1('mechdown'); this.rev++; },
};
