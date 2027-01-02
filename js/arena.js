// 1.12에서 더한 전투 시뮬레이션: 본부에서 들어가는 별도의 전장. 본래 공장은 멈춰 있고, 여기서는 방어와 전투 기체에만 집중한다
// Sim을 이어받아 생산과 목표 대신 정비시간과 웨이브를 돌린다. 화면 코드는 arenaui.js에 있다
import { Sim, W, H, kind } from './sim.js';
import { BUILD, RECIPES, ENEMY, TPS } from './data.js';
import { CLS, MECH, mechSum, mechRank } from './mech.js';
import { TRAITS } from './traits.js'; import { ARDECK } from './deck.js'; import { UTIL } from './util.js'; import { GX } from './gunx.js'; import { SKILL, BOMB, bombAt, domeT } from './support.js';
const C = W / 2, M = C + .5, PREP = 5 * 60 * TPS, LATE = 45 * TPS;

// 시뮬레이션에서 지을 수 있는 것과, 이미 지어져 있는 기지
export const AB = ['turret', 'wall', 'arc', 'beam', 'repair', 'cannon'];
const START = { iron: 180, copper: 100, brick: 160, bolt: 150, wire: 110, steel: 50, glass: 50, bearing: 14, board: 10, ammo: 300, ammo2: 40, shell: 4 }, CASH = 1800;
const BASE = [['asm3', -7, -1, 0, 'ammo'], ['asm3', 4, -1, 0, 'ammo'], ['asm3', -7, -5, 0, 'ammo2'], ['asm3', 4, -5, 0, 'shell'],
  ['arm_fast', -4, 0, 1], ['arm_fast', 3, 0, 3], ['belt3', -3, 0, 1], ['belt3', -2, 0, 1], ['belt3', 2, 0, 3],
  ['arm_fast', -4, -4, 1], ['belt3', -3, -4, 1], ['belt3', -2, -4, 1], ['belt3', -1, -4, 2], ['belt3', -1, -3, 2], ['belt3', -1, -2, 2],
  ['arm_fast', 3, -4, 3], ['belt3', 2, -4, 3], ['belt3', 1, -4, 2], ['belt3', 1, -3, 2], ['belt3', 1, -2, 2],
  ['thor', -13, -10], ['cc', 9, -10], ['fusion', -13, 7], ['orb', 9, 7], ['batt', -9, 4], ['batt', -9, 6], ['batt', 8, 4], ['batt', 8, -5],
  ['turret', -5, -10], ['turret', 4, -10], ['turret', -5, 9], ['turret', 4, 9], ['lab', -1, 6]];
// 군락의 자리: [수, 거리]. 멀수록 세고 전리품이 좋다
const RING = [[4, 56, 60], [5, 80, 92], [5, 110, 126], [4, 148, 166], [3, 186, 204], [1, 222, 224]];
// 군락에서 얻는 것. 등급은 war.js의 RANK와 같다
export const LOOT = [
  { won: 700, iron: 110, copper: 50, brick: 70, bolt: 90, wire: 80 },
  { won: 1300, steel: 50, bearing: 18, glass: 50, board: 10, concrete: 50, bolt: 60 },
  { won: 2400, motor: 14, board: 24, servo: 8, steel: 60, concrete: 60 },
  { won: 4200, chip: 12, servo: 12, frame: 10, alloy: 10, steel: 60 },
  { won: 7000, chip: 26, alloy: 24, frame: 16, cell: 20, resin: 40 },
  { won: 16000, chip: 60, alloy: 60, frame: 30, cell: 50, servo: 40, resin: 60 } ];
const KILL = { scout: 7, ram: 18, spit: 18, siege: 60, ember: 20, queen: 900, dart: 8, burst: 14, shell: 28, mend: 30, split: 24 };
// 웨이브 하나를 막아 낸 보급. 웨이브가 오를수록 높은 재료가 섞인다
export const pack = w => { const o = { won: 500 + 220 * w, iron: 70 + 6 * w, copper: 30, brick: 60 + 8 * w, bolt: 70 + 6 * w, wire: 50 }; if (w > 1) Object.assign(o, { steel: 20 + 6 * w, glass: 30, bearing: 10, board: 4 + 2 * w }); if (w > 3) Object.assign(o, { motor: 4 + w, servo: 2 + w, concrete: 40 }); if (w > 5) Object.assign(o, { chip: 2 + w, frame: w, alloy: 2 + w }); if (w > 8) Object.assign(o, { cell: w, resin: 2 * w }); return o; };

// ---- 웨이브 ----
const NUM = [24, 44, 62, 74, 84, 90, 98, 106, 118, 220];
const HPW = [1.1, 1.55, 2.1, 2.75, 3.4, 4.1, 5, 6.5, 9, 13], DMW = [1.1, 1.5, 1.8, 2.1, 2.35, 2.6, 2.8, 3, 3.2, 3.5]; // 웨이브마다 적의 내구도와 피해 배수
export const ALIVE = 300; // 한꺼번에 나와 있는 적의 상한. 넘으면 앞선 무리가 줄 때까지 다음 무리가 기다린다 (휴대폰이 버티도록)
// 오는 모양: mul = 수의 배수, fod = 그 가운데 총알받이(약한 도약종)의 비율, few = 나누어 오는 횟수의 배수. dirs(w) = 방향의 수
export const FORM = {
  focus: { n: '한 방향 집중', d: '모든 적이 한쪽으로 몰려옵니다. 전투 기체와 포탑을 그쪽에 모으세요', mul: 2.5, fod: .4, few: .6, dirs: () => 1 },
  pincer: { n: '양쪽 협공', d: '마주 보는 두 방향에서 함께 옵니다. 한쪽은 전투 기체, 한쪽은 포탑과 방벽으로 막으세요', mul: 2.5, fod: .5, few: .7, dirs: () => 2 },
  multi: { n: '사방 공세', d: '여러 방향에서 총알받이를 앞세워 옵니다. 방전탑과 화염, 궤도 포격이 잘 듣습니다', mul: 2.8, fod: .62, few: .7, dirs: w => w < 4 ? 3 : w < 8 ? 4 : 6 },
};
const FIX = [null, 'focus', 'multi', 'focus', 'pincer', 'multi', 'focus', 'pincer', 'multi', 'focus', 'multi']; // 처음 열 웨이브의 모양
export const formOf = (w, r) => FIX[w] || (w % 10 === 0 ? 'multi' : ['focus', 'pincer', 'multi'][r * 3 | 0]);
export const MODS = {
  swift: { n: '빠른 발', d: '걸음이 35% 빠릅니다. 바깥에서 미리 맞이하세요', v: 1.35 },
  shell: { n: '단단한 껍질', d: '내구도가 35% 높고 수는 적습니다. 광선포탑과 전투 기체가 잘 듣습니다', hp: 1.35, c: .8 },
  swarm: { n: '끝없는 무리', d: '수가 절반 더 많고 약합니다. 방전탑과 화염이 잘 듣습니다', hp: .7, c: 1.5 },
  spore: { n: '포자 사격', d: '멀리서 쏘는 포자종이 많습니다. 전투 기체로 먼저 치우세요', mix: { spit: 6, dart: 2, mend: 1 } },
  giant: { n: '거목 행렬', d: '덩치 큰 거목종이 앞장섭니다. 화력을 한곳에 모으세요', mix: { siege: 3, ram: 2, shell: 2, burst: 1 }, c: .75 },
  blast: { n: '폭발하는 무리', d: '폭발종이 잔뜩 섞여 옵니다. 멀리서 쏘아 저희끼리 터지게 하세요', mix: { burst: 6, dart: 2, ram: 2 } },
  noble: { n: '정예의 행렬', d: '금빛 정예가 세 배로 옵니다. 정예 둘레의 적은 더 빠릅니다', el: 3 },
  fury:  { n: '성난 이빨', d: '피해가 40% 높습니다. 방벽과 수리탑을 늘리세요', dm: 1.4 },
};
// 웨이브마다 새로운 종이 하나씩 끼어든다
export const NEWF = { 2: 'ram', 3: 'dart', 4: 'burst', 5: 'spit', 6: 'shell', 7: 'mend', 8: 'split', 9: 'siege' };
const MIX = w => { const m = { scout: 3, ram: w > 1 ? 3 : 0, dart: w > 2 ? 2 : 0, burst: w > 3 ? 2 : 0, spit: w > 4 ? 2 : 0, shell: w > 5 ? 2 : 0, mend: w > 6 ? .7 : 0, split: w > 7 ? 1 : 0, siege: w > 9 ? 2 : w > 8 ? 1 : 0 }; for (const k in m) if (!m[k]) delete m[k]; return m; };
const NOB = w => w < 3 ? 0 : Math.round(w * .8); // 정예의 수
export const BOSS = w => w === 5 ? 1 : w === 8 ? 1 : w === 10 ? 3 : w > 10 && w % 5 === 0 ? 2 + (w - 10) / 5 : 0;
export const PICKW = [1, 3, 5, 7, 10], PAYW = { 1: { cpu: 1 }, 3: { cpu: 1 }, 5: { cpu: 1, card: 1 }, 7: { cpu: 1 }, 10: { cpu: 3, card: 1 }, 15: { card: 1 }, 20: { cpu: 5, card: 2 } };
export const LAST = 10, SECRET = 20, SMALL = [5, 10];
// 위협 단계 lv(0부터)와 웨이브 w의 무리. mod는 변이
export function waveOf(w, lv = 0, mod = null, fm = null) {
  const m = MODS[mod] || {}, e = Math.max(0, w - LAST), big = w % 10 === 0, F = FORM[fm] || FORM.multi; let n = w <= 10 ? NUM[w - 1] : Math.min(210, 130 + 10 * e); if (big && w > 10) n = 250; n *= (m.c || 1) * (1 + .09 * lv) * F.mul; const f = Math.max(1, n / 640), N = Math.round(n / f), q = Math.min(9, 2 + (w * .6 | 0)) + (big ? 1 : 0); // 640마리를 넘는 만큼은 내구도로 바꾼다
  return { w, mod, fm: FORM[fm] ? fm : 'multi', n: N, fod: Math.round(N * F.fod), nob: Math.round((m.el ? NOB(w) + 1 : NOB(w)) * (m.el || 1)), hp: f * HPW[Math.min(w, 10) - 1] * 1.17 ** e * (m.hp || 1) * (1 + .22 * lv), dm: DMW[Math.min(w, 10) - 1] * 1.09 ** e * (m.dm || 1) * (1 + .13 * lv), v: m.v || 1, dir: F.dirs(w), q: Math.max(2, Math.round(q * F.few)), gap: big ? 18 : 16, mix: m.mix && w > 1 ? m.mix : MIX(w), queen: BOSS(w), big };
}

// ---- 방어 강화: 돈으로만 산다 ----
export const AUP = {
  gun:   { n: '포탑 화력', d: '포탑, 방전탑, 광선포탑의 피해 +15%', c: 500 },
  range: { n: '탐지 장비', d: '방어 건물의 사정거리 +5%', c: 600, max: 6 },
  wall:  { n: '장갑 외벽', d: '모든 건물이 받는 피해 8% 감소', c: 450, max: 10 },
  fix:   { n: '현장 정비반', d: '전투 중에도 모든 건물이 초당 내구도 0.4% 회복', c: 500, max: 6 },
  hub:   { n: '본부 요새화', d: '본부 방어포의 피해 +50%, 본부가 받는 피해 10% 감소', c: 400, max: 8 },
  loot:  { n: '전리품 회수', d: '적과 군락에서 얻는 돈과 재료 +12%', c: 450, max: 8 },
  // 지원 강화. s = 기술 연구소의 지원 쪽에 놓는다. 효과는 본래 공장의 지원 강화와 같다
  strike: { n: '궤도 포격', d: SKILL.strike.u, c: 300, max: 10, s: 1 },
  frost: { n: '급속 냉각', d: SKILL.frost.u, c: 300, max: 10, s: 1 },
  dome:  { n: '긴급 보호막', d: SKILL.dome.u, c: 300, max: 10, s: 1 },
  tac:   { n: '전술 통신', d: '세 지원 기능의 대기시간 10% 감소', c: 450, max: 5, s: 1 },
};
export const aupCost = (k, n) => Math.round(AUP[k].c * 1.38 ** n / 10) * 10, aupSec = n => 8 + 4 * n;
// ---- 전술 지원: 누르고 지도에서 자리를 고른다 ----
export { SKILL };
const DECK = ['gun', 'volt', 'chain', 'pierce', 'slow', 'boom', 'thorn', 'last', 'hot', 'hub', 'mend', 'phoenix', 'amech', 'ahull', 'amini', 'aheal', 'atime', 'agold', 'acool', 'abig', 'afrz', 'ahp', 'alast', 'atrio', ...ARDECK]; // 여기서 나오는 특성 카드
const freshAr = () => ({ lv: 0, w: 0, st: 'prep', t: 0, q: 0, qt: 0, at: [], mod: null, up: {}, wk: [], cd: {}, fx: [], cap: null, lost: [], who: 'all', kills: 0, nest: 0, t0: 0, dn: 0, al: 0, a3: 0, rk: 0, fm: null, ut: {} });

export class Arena extends Sim {
  constructor(seed = 7, diff = 'arena', region = 0, mv) {
    super(seed, 'arena', 0, mv); this.ar = freshAr(); this.minis = []; this.finds = []; this.wild = []; this.ore.fill(0); this.hid.fill(0); this.amt.fill(0); this.known = new Set();
    for (let y = -46; y <= 46; y++) for (let x = -46; x <= 46; x++) if (x * x + y * y < 2100) this.land[(C + y) * W + C + x] = 0; // 전장이 될 가운데는 평평하게
    this.nests = []; this.level = 4; this.over = false; this.setKit(); this.camps(); this.makeFlow(); this.fortAll(); this.nest0 = this.nests.length; }
  setKit() { this.builds = new Set(AB); this.recipes = new Set(['ammo', 'ammo2', 'shell']); }
  // 군락을 고리 모양으로 놓는다
  camps() { let i = 0; const a0 = this.seed % 628 / 100; RING.forEach(([n, lo, hi], r) => { for (let k = 0; k < n; k++) { const a = a0 + r * 1.1 + k / n * 6.283 + ((this.seed >> k) % 7 - 3) * .05, d = lo + (this.seed * 7 + i++ * 13) % (hi - lo + 1), x = Math.round(C + Math.cos(a) * d), y = Math.round(C + Math.sin(a) * d); this.camp(x, y, r); } }); }
  camp(x, y, r) { x = Math.max(12, Math.min(W - 13, x)); y = Math.max(12, Math.min(H - 13, y)); for (let j = -11; j <= 11; j++) for (let i = -11; i <= 11; i++) if (i * i + j * j < 122) this.land[(y + j) * W + x + i] = 0; const hp = [600, 800, 1100, 1300, 1500, 6000][r], n = { x, y, hp, m: hp, rage: 0 }; if (r === 5) n.big = 1; this.nests.push(n); return n; }
  // 새 시뮬레이션. cls = 전투 기체의 종류, lv = 위협 단계
  static create(seed, cls = 'gun', lv = 0, ut = []) { // ut = 본래 공장에서 연구를 마친 유틸리티
    const s = new Arena(seed), A = s.ar; A.lv = lv; for (const k of ut) A.ut[k] = 1; for (const k in s.stock) s.stock[k] = START[k] || 0; s.won = CASH; for (const o of BASE) s.lend(...o); const [x, y] = s.mechHome(); s.mech = { c: CLS[cls] ? cls : 'gun', q: [], sg: 0, x, y, a: 0, t: 0, hp: 1, up: {}, k: 0, cd: 0, sk: 0, o: null, off: 0 }; s.mech.hp = s.mechStat().hp; s.rebuild(); for (const n of s.nets) n.en = 1e5; s.prep(); s.events = []; for (let i = 0; i < 3; i++) s.breedWild(); return s; }
  // 처음부터 지어져 있는 건물. 부서져도 웨이브가 끝나면 저절로 다시 선다
  lend(type, x, y, dir = 0, r = null, hp) { const e = this.add(type, C + x, C + y, dir, { pre: 1 }); if (r) { e.recipe = r; e.oc = 3; } if (type === 'turret') e.inv = { ammo: 12 }; if (hp) e.hp = hp; return e; }

  // ---- 본래 게임의 진행은 여기서 돌지 않는다 ----
  story() { return false; } atWar() { return false; } goal() { return null; } queenAt() { return false; } foeAdj() { return 0; } askNow() { return false; } settle() { return null; } evoOf() { return { hp: 1, dmg: 1, el: 0 }; }
  stepGoals() {} stepPast() {} stepAsk() {} stepBrk() {} stepPol() {} stepWood() {} stepDiary() {} stepRegion() {} sendWave() {} sell() { return { n: 0, won: 0 }; } makeCon() { return null; }
  nearNest() { return null; }

  // ---- 전투 기체와 소형 전투 기체 ----
  get xm() { return [this.mech, ...this.minis].filter(Boolean); }
  mechs() { return this.xm.filter(m => !m.off); }
  mechCan() { return false; }
  upTime(n) { return Math.round(super.upTime(n) * .4); }
  miniPart() { return Math.min(1, this.fx.ami); }
  // 소형 전투 기체는 본체의 강화와 숙련도를 그대로 따라간다
  mechStat(m = this.mech) { const S = super.mechStat(m.mini && this.mech ? { ...m, up: this.mech.up, k: this.mech.k } : m), p = m.mini ? this.miniPart() : 1; S.dmg *= p; S.hp = Math.round(S.hp * p); return S; }
  addMini(quiet) { const i = this.minis.length, [x, y] = this.spot(i); const m = { mini: 1, c: this.mech.c, sg: 0, x, y, a: 0, t: 0, hp: 1, up: this.mech.up, k: 0, cd: i * 7, sk: 0, o: null, off: 0, no: i }; this.minis.push(m); m.hp = this.mechStat(m).hp; if (!quiet) this.events.push({ t: 'amini', x, y, n: i + 1 }); return m; }
  spot(i) { const [x, y] = this.mechHome(); return [x + (i % 2 ? 1 : -1) * (3 + (i >> 1) * 3), y + 1.5 + (i >> 1)]; } // 본부 옆에서 서는 자리
  mechFell(m, f) { const x = this.mech; super.mechFell(m, f); if (m.mini && x) { m.k--; x.k++; } }
  stepMech() { for (const m of this.xm) { m.c = this.mech.c; const h = m.mini && !m.off ? this.mechStat(m).hp : 0; if (h && m.mh && h > m.mh) m.hp += h - m.mh; m.mh = h; super.stepMech(m); if (m.off === 0 && m.mini && !m.o && m.fresh) { [m.x, m.y] = this.spot(m.no); m.fresh = 0; } } const r = mechRank(this.mech); if (r > this.ar.rk) { this.ar.rk = r; for (const m of this.mechs()) { const h = this.mechStat(m).hp; m.hp = Math.min(h, m.hp + h * .3); } this.events.push({ t: 'arank', n: r, x: this.mech.x, y: this.mech.y }); } }
  downMech(m = this.mech) { super.downMech(m); m.off = this.tick + (m.mini ? 45 : 60) * TPS; m.fresh = 1; }
  // 명령은 고른 기체들에게 간다. 소형 전투 기체는 본체 양옆에 벌려 선다
  orderMech(k, x, y) { const who = this.ar.who, L = this.xm.filter(m => !m.off && (who === 'all' || (who === 'mini') === !!m.mini)); if (!L.length) return false; const main = this.mech; let ok = false; for (const m of L) { let [a, b] = [x, y]; if (m.mini) { if (k === 'home') [a, b] = this.spot(m.no); else if (k === 'move') { const s = m.no % 2 ? 1 : -1, g = 3.4 + (m.no >> 1) * 3; a += s * g; b += 1.6; if (this.land[(b | 0) * W + (a | 0)]) [a, b] = [x, y]; } } this.mech = m; ok = super.orderMech(k === 'home' && m.mini ? 'move' : k, a, b) || ok; this.mech = main; } return ok; }
  refitMech() { return { err: '시뮬레이션에서는 종류를 바꿀 수 없습니다' }; }

  // ---- 강화와 특성의 효과 ----
  aup(k) { return this.ar.up[k] || 0; }
  wide(k) { return super.wide(k) + (k === 'guard' ? .15 * this.aup('gun') : 0); }
  rangeOf(t) { return super.rangeOf(t) * (1 + .05 * this.aup('range')); }
  fitTraits() { super.fitTraits(); this.fx.hubd += .5 * this.aup('hub'); if (this.fx.a3 && !this.ar.a3 && this.mech) { this.ar.a3 = 1; this.addMini(); } }
  traitPool() { const w = this.ar.w; return DECK.filter(k => (this.trait[k] || 0) < TRAITS[k].max && !this.tx.ban.includes(k) && (TRAITS[k].need ? this.mixOk(k) : !ARDECK.includes(k) || !TRAITS[k].on || TRAITS[k].on(this)) && (k !== 'amini' || w >= 3) && !(w > 6 && ['thorn', 'boom'].includes(k))); }
  redeal() { if (!this.deal || this.won < 400) return false; this.won -= 400; this.dealTraits(true); return true; }
  buyUp(k) { const U = AUP[k], A = this.ar, n = this.aup(k); if (!U) return { err: '없는 강화입니다' }; if (U.max && n >= U.max) return { err: '끝까지 올렸습니다' }; if (A.wk.some(q => q.k === k)) return { err: '이미 올리는 중입니다' }; const c = aupCost(k, n); if (this.won < c) return { err: '돈이 부족합니다. 적과 군락을 잡아 모으세요' }; this.won -= c; const t = aupSec(n) * TPS; A.wk.push({ k, left: t, all: t }); this.rev++; return { ok: 1, sec: aupSec(n) }; }

  // ---- 전투 기체 유틸리티: 여기서는 돈과 시간으로 연구한다. 본래 공장에서 연구했다면 처음부터 쓸 수 있다 ----
  utHas(k) { return !!this.ar.ut[k]; }
  buyUt(k) { const U = UTIL[k] || GX[k], A = this.ar, id = 'ut_' + k; if (!U || U.c && GX[k] && U.c !== this.mech.c || this.utHas(k) || A.wk.some(q => q.k === id)) return { err: '이미 연구했습니다' }; if (this.won < U.won) return { err: '돈이 부족합니다. 적과 군락을 잡아 모으세요' }; this.won -= U.won; A.wk.push({ k: id, left: U.lab * TPS, all: U.lab * TPS }); this.rev++; return { ok: 1, sec: U.lab }; }

  // ---- 건물 ----
  remove(id, keep, wrecked) { if (!wrecked && this.ents.get(id)?.pre) return false; return super.remove(id, keep, wrecked); }
  moveErr(id, x, y) { return this.ents.get(id)?.pre ? '처음부터 있던 건물은 옮길 수 없습니다' : super.moveErr(id, x, y); }
  // 전선이 없어도 모든 건물에 전기가 닿는다
  rebuild() { super.rebuild(); const N = this.hub?.net; if (!N) return; for (const e of this.ents.values()) { const k = kind(e.type); if (e.net || !(BUILD[e.type].pw || ['gen', 'batt', 'geo', 'solar', 'wind'].includes(k))) continue; e.net = N; if (k === 'solar') N.solars++; else if (k === 'geo') N.geo += this.srcOut(e); else { (k === 'gen' ? N.gens : k === 'wind' ? N.winds : k === 'batt' ? N.batts : N.uses).push(e); if (k === 'batt') N.en += e.en; } } }
  shielded(e) { return this.ar.fx.some(f => f.k === 'dome' && f.b > this.tick && Math.hypot(e.x + BUILD[e.type].s / 2 - f.x, e.y + BUILD[e.type].s / 2 - f.y) < f.r); }
  damage(e, d) { if (this.ar.fx.length && this.shielded(e)) return; d *= .92 ** this.aup('wall') * this.fx.ahp; if (e === this.hub) { d *= .9 ** this.aup('hub'); if (!this.ar.sv && e.hp - d < BUILD.hub.hp * .4) return this.lastShield(); if (this.fx.al && !this.ar.al && e.hp <= d) { this.ar.al = 1; e.hp = BUILD.hub.hp / 2; for (const f of this.foes) if (Math.hypot(f.x - M, f.y - M) < 24) f.fz = this.tick + 120; this.events.push({ t: 'alast' }); return; } } super.damage(e, d); }
  noteLost(e) { this.ar.lost.push({ o: { ...this.snap(e), pre: e.pre }, mc: e.mc }); }
  hit(f, d) { if (this.fx.af && this._tur && !(f.fz > this.tick) && !f.df && f.t !== 'queen' && this.lucky(this.fx.af)) f.fz = this.tick + 20; super.hit(f, d); }
  stepTurret(e) { this._tur = 1; super.stepTurret(e); this._tur = 0; }
  // 공장의 재료와 발전소의 연료는 늘 채워져 있다. 포탑의 탄약은 창고에서 저절로 채운다
  supplyAll() { for (const e of this.others || []) { if (e.recipe && e.pre) for (const k in RECIPES[e.recipe].in) e.inv[k] = 99; if (kind(e.type) === 'gen') { e.burn = Math.max(e.burn, 1e5); e.wat = 1e5; e.hot = 1; } } for (const e of [...(this.turrets || []), ...(this.acts || [])]) if (e.type === 'turret' ? (e.inv.ammo || 0) + (e.inv.ammo2 || 0) < 5 : e.type === 'cannon' && !(e.inv.shell > 2)) this.loadAmmo(e.id); }

  // ---- 전리품 ----
  gain(rw, x) { const o = {}, l = 1 + .12 * this.aup('loot'); for (const k in rw) { const v = Math.round(rw[k] * l * (k === 'won' ? this.fx.ag : 1)); if (!v) continue; o[k] = v; if (k === 'won') this.won += v; else this.stock[k] += v; } if (x) this.events.push({ t: 'aloot', x: x[0], y: x[1], rw: o }); return o; }
  fell(f) { super.fell(f); if (f.df) { this.gain({ won: 15 }); return; } this.ar.kills++; this.gain({ won: f.fd ? 3 : KILL[f.t] * (f.pk ? 3 : 1) * (f.el === 2 ? 5 : f.el ? 2 : 1) }); if (f.pk || f.t === 'siege') this.gain(f.t === 'siege' ? { steel: 2 } : { bolt: 5, wire: 4, iron: 4 }); if (f.t === 'queen') this.gain({ chip: 6, alloy: 6, frame: 3 }, [f.x, f.y]); }
  hunted(f) { this.add1('hunt'); if (f.gold) this.gain({ won: 1500, chip: 4 }, [f.x, f.y]); }
  hurtNest(n, d, far) { const r = this.rankOf(n), was = n.hp; if (was <= 0) return; const kits = this.kits, picks = this.picks.length; super.hurtNest(n, d, far); if (n.hp > 0) return; this.kits = kits; this.ar.nest++; this.gain(LOOT[r], [n.x, n.y]); while (this.picks.length > picks && r < 2) { this.picks.pop(); if (!this.picks.length) this.deal = null; this.events = this.events.filter(e => e.t !== 'trait'); } } // 특성 카드는 먼 군락에서만 나온다

  // ---- 정비와 웨이브 ----
  prepLen() { return PREP + this.fx.at * 1200; }
  plan(w = this.ar.w + 1) { return waveOf(w, this.ar.lv, w === this.ar.w + 1 ? this.ar.mod : null, w === this.ar.w + 1 ? this.ar.fm : formOf(w, 0)); }
  gate(a) { const F = this.flow; for (let k = 0; k < 40; k++) { const b = a + (k % 2 ? 1 : -1) * (k >> 1) * .06, r = 66 - k % 4 * 4, x = Math.round(C + Math.cos(b) * r), y = Math.round(C + Math.sin(b) * r); if (!this.land[y * W + x] && F[(y >> 2) * (W >> 2) + (x >> 2)] !== 65535) return { x, y }; } return { x: Math.round(C + Math.cos(a) * 44), y: Math.round(C + Math.sin(a) * 44) }; }
  prep() { const A = this.ar, w = A.w + 1, K = Object.keys(MODS), a0 = this.rand() * 6.283; A.st = 'prep'; A.t = this.tick + this.prepLen(); A.len = this.prepLen(); A.q = 0; A.mod = w > 1 && (w % 2 === 0 || w > 10) && w !== 10 ? K[this.rand() * K.length | 0] : null; A.fm = formOf(w, this.rand()); const P = this.plan(), g = (a, w) => [0, -w, w].map(d => this.gate(a + d)); A.at = P.fm === 'focus' ? g(a0, .2) : P.fm === 'pincer' ? [...g(a0, .16), ...g(a0 + 3.1416, .16)] : Array.from({ length: P.dir }, (_, k) => this.gate(a0 + k / P.dir * 6.283 + (P.dir < 5 ? this.rand() * .7 : 0))); this.dropCap(); }
  // 보급 캡슐: 정비할 때마다 바깥에 하나 떨어진다. 전투 기체가 다가가면 연다
  dropCap() { const A = this.ar; for (let i = 0; i < 40; i++) { const a = this.rand() * 6.283, d = 34 + this.rand() * 16, x = C + Math.cos(a) * d | 0, y = C + Math.sin(a) * d | 0; if (this.land[y * W + x] || this.at(x, y) || this.nests.some(n => Math.hypot(n.x - x, n.y - y) < 12)) continue; A.cap = { x, y }; this.finds = [{ x, y, k: 'meteor' }]; this.rev++; return; } }
  pick() { return null; }
  unlockCost() { return {}; }
  early() { const A = this.ar; return A.st === 'prep' ? Math.round(Math.max(0, A.t - this.tick) / TPS * (2 + .5 * A.w) * (1 + .5 * this.fx.at) / 10) * 10 : 0; } // 일찍 시작할 때 받는 돈
  begin() { const A = this.ar; if (A.st !== 'prep' || this.lost) return false; const b = this.early(); if (b) this.won += b; A.st = 'war'; A.q = 0; A.qt = this.tick; A.t1 = this.tick; A.k0 = A.kills; this.wave = A.w + 1; this.events.push({ t: 'awar', w: A.w + 1, b, P: this.plan() }); return true; }
  // 화면 가장자리에 표시할 자리: 몰려오는 쪽마다 하나씩
  sidesAt() { const A = this.ar; return A.fm === 'focus' ? A.at.slice(0, 1) : A.fm === 'pincer' ? [A.at[0], A.at[3]].filter(Boolean) : A.at; }
  hordeRush(f) { return super.hordeRush(f) * (f.sv || 1); }
  // 비상 보호막: 본부 내구도가 40% 아래로 떨어지는 첫 순간에 한 번. 가까운 적을 얼려 손쓸 틈을 준다
  lastShield() { const T = this.tick; this.ar.sv = 1; this.hub.hp = Math.max(1, Math.min(this.hub.hp, BUILD.hub.hp * .4)); this.ar.fx.push({ k: 'dome', x: M, y: M, r: 11, a: T, b: T + 200 }); for (const f of this.foes) if (Math.hypot(f.x - M, f.y - M) < 16) f.fz = Math.max(f.fz || 0, T + (f.t === 'queen' ? 50 : 120)); this.events.push({ t: 'asave' }); }
  waveLeft() { const A = this.ar; if (A.st !== 'war') return 0; const P = this.plan(); return this.foes.length + P.n + P.queen - Math.round(P.n * A.q / P.q) - (A.q >= P.q ? P.queen : 0); }
  stepWaves() { // 10틱마다
    const A = this.ar, T = this.tick; if (A.st === 'prep') { if (T >= A.t) this.begin(); return; } if (A.st !== 'war') return; const P = this.plan();
    if (A.q < P.q && T >= A.qt) { const cut = (n, i) => Math.round(n * (i + 1) / P.q) - Math.round(n * i / P.q), n = cut(P.n, A.q), fd = Math.min(n, cut(P.fod, A.q)), nb = cut(P.nob, A.q); if (this.foes.length + n > ALIVE && T < A.qt + 40 * TPS) return;
      const L = Object.entries(P.mix), all = L.reduce((s, [, v]) => s + v, 0), big = L.filter(([k]) => ['ram', 'shell', 'spit', 'split', 'siege'].includes(k)); let e = big.length ? nb : 0; for (let i = 0; i < n; i++) { let v = this.rand() * all, t = L[0][0]; for (const [k, w] of L) if ((v -= w) < 0) { t = k; break; } const food = i < fd, el = !food && e > 0; if (food) t = 'scout'; else if (el) { t = big[(e + A.q) % big.length][0]; e--; } this.hordeSpawn(t, A.at[i % A.at.length], P.hp * (food ? .7 : 1), P.dm); const f = this.foes.at(-1); if (food) f.fd = 1; if (el) this.ennoble(f); if (P.v !== 1) f.sv = P.v; } if (++A.q === P.q) for (let i = 0; i < P.queen; i++) this.hordeSpawn('queen', A.at[i * 3 % A.at.length], P.hp * .55, P.dm); A.qt = T + P.gap * TPS; if (A.q === P.q && P.q > 1) this.events.push({ t: 'alastq', queen: P.queen }); return; }
    if (A.q >= P.q) { if (!this.foes.length) return this.won1(); if (T > A.qt + LATE) for (const f of [...this.foes]) { if (!f.rt && Math.hypot(f.x - C, f.y - C) > 40) f.rt = T + 60; if (f.hp > 0) this.hit(f, (f.mh || ENEMY[f.t].hp) * (f.t === 'queen' ? .004 : .015) * Math.max(1, (T - A.qt - LATE) / 600)); } } } // 오래 버티면 남은 무리가 지쳐 쓰러진다
  // 웨이브를 막아 냈다: 부서진 건물을 되살리고 보급과 특성을 받는다
  won1() { const A = this.ar, w = ++A.w; this.foes = []; const L = A.lost; A.lost = []; let n = 0; for (const { o, mc } of L) { if (o.pre) { if (!this.cells(o.type, o.x, o.y).some(([i, j]) => this.at(i, j))) this.lend(o.type, o.x - C, o.y - C, o.dir, o.recipe); continue; } for (const c of [BUILD[o.type].cost, mc || {}]) for (const k in c) this.stock[k] += Math.ceil(c[k] * .6); const { pre, ...q } = o; if (this.order(q)) n++; }
    this.hub.hp = Math.min(BUILD.hub.hp, this.hub.hp + BUILD.hub.hp * .5); const rw = this.gain(pack(w)); if (PICKW.includes(w) || w > LAST && (w - LAST) % 3 === 0) this.earn('wave'); if (SMALL.includes(w + 1)) this.addMini(); this.recamp(); const sec = Math.round((this.tick - A.t1) / TPS); this.prep(); if (w === LAST) A.st = 'end'; this.events.push({ t: 'awin', w, rw, n, sec, k: A.kills - A.k0 }); this.rev++; }
  // 10웨이브를 마친 뒤 끝없는 웨이브로
  endless() { if (this.ar.st !== 'end') return false; this.ar.st = 'prep'; this.ar.t = this.tick + this.prepLen(); return true; }
  recamp() { if (this.nests.length >= this.nest0 || this.ar.w % 2) return; const a = this.rand() * 6.283; for (let i = 0; i < 20; i++) { const r = 1 + (this.rand() * 4 | 0), d = RING[r][1] + this.rand() * 10, b = a + i * .31, x = Math.round(C + Math.cos(b) * d), y = Math.round(C + Math.sin(b) * d); if (this.nests.some(n => Math.hypot(n.x - x, n.y - y) < 24)) continue; this.fortify(this.camp(x, y, r)); this.rev++; this.makeFlow(); this.events.push({ t: 'agrow', x, y }); return; } }

  // ---- 전술 지원 ----
  supPow(k) { return 1 + .12 * this.aup(k); }
  supR(k) { return SKILL[k].r * (k === 'strike' ? 1 : 1 + .03 * this.aup(k)); }
  strikeDmg() { return 170 * BOMB.mul * (1 + .16 * this.ar.w) * this.fx.ab * this.supPow('strike'); }
  skCd(k) { return Math.round(SKILL[k].cd * TPS * .9 ** this.aup('tac') * this.fx.ac); }
  skLeft(k) { return Math.max(0, (this.ar.cd[k] || 0) - this.tick); }
  cast(k, x, y) { const S = SKILL[k], A = this.ar; if (!S || this.skLeft(k) || this.lost) return false; A.cd[k] = this.tick + this.skCd(k); const P = this.supPow(k), f = { k, x, y, r: this.supR(k), a: this.tick, b: this.tick }; if (k === 'strike') { f.b = this.tick + BOMB.end; f.n = 0; } else if (k === 'frost') this.chillCast(f, P); else { f.b = this.tick + domeT(P); for (const e of this.ents.values()) if (Math.hypot(e.x - x, e.y - y) < f.r) { const m = BUILD[e.type].hp; e.hp = Math.min(m, e.hp + m * .25 * P); } } if (f.b > this.tick) A.fx.push(f); this.events.push({ t: 'acast', k, x, y, r: f.r }); return true; }
  stepFx() { const T = this.tick, A = this.ar; if (T % 2 === 0) this.chillStep(A.fx); for (const f of A.fx) if (f.k === 'strike' && f.n < BOMB.n && T >= bombAt(f, f.n)[2]) { const [x, y] = bombAt(f, f.n), D = this.strikeDmg(); f.n++; this.events.push({ t: 'bomb', x, y }); for (const o of this.prey()) if (o.hp > 0 && Math.hypot(o.x - x, o.y - y) < BOMB.r) this.hit(o, D); for (const n of [...this.nests]) if (Math.hypot(n.x + .5 - x, n.y + .5 - y) < BOMB.r) this.hurtNest(n, D * .5); } if (A.fx.some(f => f.b <= T)) A.fx = A.fx.filter(f => f.b > T); }

  step() {
    const A = this.ar; if (!this.lost) super.step(); if (this.lost) { A.st = 'over'; return; } const T = this.tick; if (A.fx.length) this.stepFx(); if (T % 10) return; this.supplyAll(); this.stepWaves();
    if (A.cap) for (const m of this.mechs()) if (Math.hypot(m.x - A.cap.x - .5, m.y - A.cap.y - .5) < 3.2) { const c = A.cap; A.cap = null; this.finds = []; this.rev++; const p = pack(A.w + 1), r = { won: Math.round(p.won * .5) }; for (const k in p) if (k !== 'won') r[k] = Math.round(p[k] * .5); this.gain(r, [c.x, c.y]); this.events.push({ t: 'acap' }); break; }
    if (T % 20) return; for (const w of A.wk) w.left -= TPS; for (const w of A.wk.filter(w => w.left <= 0)) { A.wk.splice(A.wk.indexOf(w), 1); if (w.k.startsWith('ut_')) { const k = w.k.slice(3); A.ut[k] = 1; this.rev++; this.events.push({ t: 'aut', k }); continue; } A.up[w.k] = this.aup(w.k) + 1; if (w.k === 'hub') this.fitTraits(); this.rev++; this.events.push({ t: 'aup', k: w.k, n: A.up[w.k] }); }
    const f = this.aup('fix') * .004; if (f) for (const id of this.hurt) { const e = this.ents.get(id); if (e) e.hp = Math.min(BUILD[e.type].hp, e.hp + BUILD[e.type].hp * f); } }

  // ---- 저장 ----
  save() { return { ...super.save(), arena: 1, ar: structuredClone(this.ar), minis: this.minis.map(m => { const { up, q, mh, ...o } = this.packMech(m); return o; }), sm: undefined }; }
  static load(raw) { const s = super.load(raw); s.setKit(); s.ar = { ...freshAr(), ...raw.ar }; if (!s.ar.fm && s.ar.at.length) s.ar.fm = 'multi'; s.finds = s.ar.cap ? [{ x: s.ar.cap.x, y: s.ar.cap.y, k: 'meteor' }] : []; s.minis = (raw.minis || []).map(m => ({ ...m, up: s.mech.up })); for (const n of s.nests) for (let j = -11; j <= 11; j++) for (let i = -11; i <= 11; i++) if (i * i + j * j < 122) s.land[(n.y + j) * W + n.x + i] = 0; s.makeFlow(); s.nest0 = RING.reduce((a, [n]) => a + n, 0); s.fitTraits(); if (![...s.ents.values()].some(e => e.type === 'lab') && !s.cells('lab', C - 1, C + 6).some(([i, j]) => s.at(i, j))) s.lend('lab', -1, 6); s.dirty = true; s.rebuild(); return s; } // 1.25까지의 판에는 연구소가 없었다
}

// ---- 본래 공장에 주는 보상. 웨이브마다 결과를 적어 두고(run), 사용자가 수령할 때 본래 공장에 넣는다 ----
// 같은 위협 단계의 같은 웨이브는 한 번만 CPU와 특성 카드를 주고, 다시 이기면 훈장을 준다
// runs = 판마다의 결과 [{ id, lv, c, L: [{ w, sec, k, n, cpu, medal, card, ok }], kills, nest, mech, t, end }]. ok = 수령했다
export const freshSm = () => ({ n: 0, best: 0, top: 0, got: {}, sec: 0, runs: [], v: 2 });
export function smOf(home) { // 1.25까지의 기록: 이미 넘긴 5, 10웨이브의 카드를 받을 보상으로 넣는다. 20웨이브를 넘겼으면 15웨이브도 넘긴 것이다
  const Z = home.sm ||= freshSm(); if (Z.v === 2) return Z; Z.v = 2; Z.runs = []; if (!home.story()) return Z;
  for (const lv in Z.got) { const G = Z.got[lv]; if (G.includes(20) && !G.includes(15)) G.push(15); const L = [5, 10, 15].filter(w => G.includes(w)).map(w => ({ w, card: PAYW[w].card })); if (L.length) Z.runs.push({ id: 'old' + lv, old: 1, lv: +lv, L }); } return Z; }
export function payHome(home, lv, w, r = {}) { // r = { id, c, sec, k, n, kills, nest, mech, t }
  const Z = smOf(home), new1 = w > Z.best; Z.best = Math.max(Z.best, w); if (w >= LAST) Z.top = Math.max(Z.top, lv + 1); if (!home.story()) return { new1 };
  const id = r.id ?? 0; let R = Z.runs.find(o => o.id === id && !o.end); if (!R) { Z.runs.push(R = { id, lv, c: r.c, L: [] }); trim(Z); } noteRun(R, r); if (R.L.some(o => o.w === w)) return { new1 };
  const P = PAYW[w], G = Z.got[lv] ||= [], o = { w, sec: r.sec || 0, k: r.k || 0, n: r.n || 0 }; if (P) if (G.includes(w)) o.medal = 1; else { G.push(w); if (P.cpu) o.cpu = P.cpu; if (P.card) o.card = P.card; } R.L.push(o); return { new1, cpu: o.cpu || 0, medal: o.medal || 0, card: o.card || 0 }; }
const noteRun = (R, r) => { for (const k of ['kills', 'nest', 'mech', 't', 'end']) if (r[k] != null) R[k] = r[k]; };
export const endRun = (home, id, r) => { const R = home.sm?.runs?.find(o => o.id === id && !o.end); if (R) noteRun(R, r); };
const pays = o => !!(o.cpu || o.medal || o.card), open = R => R.L.some(o => pays(o) && !o.ok);
const trim = Z => { while (Z.runs.length > 4) { const i = Z.runs.findIndex((R, i) => i < Z.runs.length - 1 && !open(R)); if (i < 0) return; Z.runs.splice(i, 1); } }; // 받을 것이 남은 판은 지우지 않는다
// 아직 받지 않은 보상의 합과, 모두 받기
export const dueOf = home => { const s = { n: 0, cpu: 0, medal: 0, card: 0 }; if (home.story()) for (const R of smOf(home).runs) for (const o of R.L) if (pays(o) && !o.ok) { s.n++; for (const k of ['cpu', 'medal', 'card']) s[k] += o[k] || 0; } return s; };
export function claim(home) { const s = dueOf(home); if (!s.n) return null; for (const R of home.sm.runs) for (const o of R.L) if (pays(o)) o.ok = 1; home.cpu += s.cpu; home.medal += s.medal; for (let i = 0; i < s.card; i++) home.earn('sim'); trim(home.sm); return s; }
