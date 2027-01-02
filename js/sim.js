// 시뮬레이션. 화면 코드와 완전히 분리되어 있고 초당 20번 고정 간격으로 돈다.
import { HAND, WARTIER, WARWAIT, REST, ITEMS, RECIPES, BUILD, FUEL, START, MILESTONES, TECHS, CART, diffOf, ENEMY, UNLOCK, FINDR, DRY, POL, OVER, DAY, ORE_CRUDE, ORE_VENT, NEST, SCEN, MKUP, RICHX, TPS } from './data.js';
import { Kick } from './kick.js';
import { Mids } from './mids.js'; import { Hangar } from './hangar.js'; import { Tactic } from './tactic.js'; import { Assault, ALL } from './assault.js'; import { Bundle, pk, pn, pb } from './bundle.js'; import { Support, freshSup, MERCY, CHILL } from './support.js'; import { More, nestHp, condable } from './more.js'; import { EXPO, paint, expoTick } from './zones.js'; import { Care, canOver, fixCost, scrap, pastCpu } from './care.js'; import { Traits, NOFX, owedTraits } from './traits.js'; import { Field } from './field.js'; import { Buffs } from './buff.js'; import { Mech } from './mech.js'; import { GunX } from './gunx.js'; import { Util } from './util.js'; import { Breed } from './breed.js'; import { War, techSec } from './war.js'; import { Trade } from './trade.js'; import { Horde } from './horde.js'; import { Capital, seatCapital } from './capital.js'; import { Late } from './late.js'; import { Tiers, MAPV, layOres, flowOf, oreItem, isRich, to11 } from './tiers.js'; export { nestHp, condable, canOver, fixCost, scrap };

export const SAVE_VERSION = 13;
export const W = 512, H = 512;
export const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0]; // 0 위 1 오른쪽 2 아래 3 왼쪽
const LEN = 240, GAP = 80;
export const BELT_LEN = LEN;
export const kind = t => BUILD[t].k; const IDLE = new Set(['wreck', 'wall', 'chest', 'pole', 'pipe', 'gen', 'wind', 'solar', 'batt', 'hub', 'rail', 'geo', 'nurse']); // 매 틱 할 일이 없는 것
const NOMOD = { sp: 1, pw: 1, pr: 0, pol: 1 };

const isBelt = t => BUILD[t].k === 'belt';
for (const r of Object.values(RECIPES)) { const f = o => { const l = Object.keys(o).filter(k => ITEMS[k].fl); return l.length ? l : null; }; r.fi = f(r.in); r.fo = f(r.out); } // 액체 재료와 액체 생산물
export const OPTS = ['recipe', 'oc', 'flt', 'fdir', 'pri', 'bm', 'lim', 'mods', 'sm', 'cond']; // 복사할 때 함께 가져가는 설정
const Q = 4, CW = W / Q, PC = POL.cell; export const PW = W / PC; // 적의 길찾기는 4x4칸 단위로 한다

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// 부드러운 잡음. 화면 쪽 땅 그림도 같은 함수를 쓴다.
export function noise(seed) {
  const h = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 144269) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  return (x, y) => { const X = Math.floor(x), Y = Math.floor(y); let u = x - X, v = y - Y; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = h(X, Y), b = h(X + 1, Y), c = h(X, Y + 1), d = h(X + 1, Y + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
}
const wet = t => [BUILD[t].gasfuel, BUILD[t].cool].filter(Boolean); // 관으로 받아야 하는 액체
export const ORES = ['iron_ore', 'copper_ore', 'coal', 'stone', 'quartz', 'crude', 'titan_ore', 'steam', 'iron_rich', 'copper_rich'], tileOf = t => t === ORE_CRUDE || t === ORE_VENT ? t : 0;
// ore: 0 없음, 1.. = ORES 순서. land: 0 땅, 1 물, 2 암벽. amt: 남은 매장량
export function makeMap(seed, diff = 'normal', region = 0, mv = MAPV) { // region 1 = 적색 고원: 물이 없고 티타늄과 분출구가 있다. mv 1은 1.3까지의 배치(연습 지도는 지금도 쓴다)
  const D = diffOf(diff), V2 = mv > 1 && !D.free, r = rng(seed), ore = new Uint8Array(W * H), land = new Uint8Array(W * H), amt = new Uint32Array(W * H), c = W / 2, n1 = noise(seed), n2 = noise(seed + 77);
  const lim = region ? 9 : .74 - D.terrain * .12, rock = .8 - D.terrain * .13 - region * .03, KS = region ? [1, 4, 2, 7, 5] : [1, 4, 2, 3, 5], FAR = region ? [1, 1, 2, 2, 4, 5, 7, 7] : [1, 1, 2, 2, 3, 3, 4, 5];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.hypot(x - c, y - c), safe = Math.max(0, 1 - Math.max(0, d - 34) / 30) * .5;
    const w = n1(x / 38, y / 38) * .7 + n1(x / 13, y / 13) * .3 - safe, k = n2(x / 26, y / 26) * .65 + n2(x / 8, y / 8) * .35 - safe;
    if (w > lim) land[y * W + x] = 1; else if (k > rock) land[y * W + x] = 2;
  }
  const patch = (cx, cy, rad, k, rich) => { const p = r() * 6.28, q = r() * 6.28, R = Math.ceil(rad * 1.4); for (let y = Math.max(1, cy - R | 0); y < Math.min(H - 1, cy + R); y++) for (let x = Math.max(1, cx - R | 0); x < Math.min(W - 1, cx + R); x++) { const a = Math.atan2(y - cy, x - cx), d = Math.hypot(x - cx, y - cy) / (rad * (1 + .18 * Math.sin(a * 3 + p) + .1 * Math.sin(a * 5 + q))), j = y * W + x; if (d < 1 && (Math.abs(x - c) > 6 || Math.abs(y - c) > 6)) { land[j] = 0; ore[j] = k; amt[j] = Math.round(rich * D.ore * (1.3 - d * .7)); } } };
  const nests = [], finds = [], S = 40;
  if (V2) { nests.push(...layOres(seed, D, region, land, (x, y, rad, k, rich) => { if (rad) return patch(x, y, rad, k, rich); for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if (u * u + v * v < 7) { const j = (y + v) * W + x + u; ore[j] = k; amt[j] = 1; } })); }
  else { const base = r() * 6.28; KS.forEach((k, i) => { const a = base + i * 1.2566, d = 17 + r() * 5; patch(c + Math.cos(a) * d, c + Math.sin(a) * d, k === 1 ? 5.4 : 4.6, k, 650); });
  for (let gy = 0; gy < H / S - 1; gy++) for (let gx = 0; gx < W / S - 1; gx++) {
    const x = (gx + .25 + r() * .5) * S + 6, y = (gy + .25 + r() * .5) * S + 6, d = Math.hypot(x - c, y - c), roll = r(), pick = r(), rad = 4 + r() * 4;
    if (d < 40) continue;
    if (roll < .62) patch(x, y, rad, FAR[pick * 8 | 0], 700 + d * 6);
    else if (d > D.nest && roll < .9) nests.push({ x: Math.round(x), y: Math.round(y), hp: 900, rage: 0 });
  } }
  const cap = !region && !D.free && !D.scen ? seatCapital(land, ore, amt, nests) : null; // 오른쪽 위 끝의 수도
  { let b = null, bd = 0; for (const n of nests) { const d = n.g ? 0 : Math.hypot(n.x - c, n.y - c); if (d > bd) { bd = d; b = n; } } if (b) { b.big = 1; b.hp = NEST.big; } } // 가장 먼 군락이 모군락
  for (const n of nests) for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const j = (n.y + y) * W + n.x + x; if (land[j] !== undefined && x * x + y * y < 28) { land[j] = 0; ore[j] = 0; amt[j] = 0; } } if (cap) nests.push(cap);
  let g = 0; while (finds.length < 40 && g++ < 9999) { const near = finds.length < 6, d = near ? 14 + r() * 20 : 40 + r() * 190, a = r() * 6.28, x = c + Math.cos(a) * d | 0, y = c + Math.sin(a) * d | 0, j = y * W + x; if (land[j] || ore[j] || finds.some(f => Math.hypot(f.x - x, f.y - y) < 7) || nests.some(n => Math.hypot(n.x - x, n.y - y) < 9)) continue; finds.push({ x, y, k: finds.length % 2 ? 'tuner' : 'core' }); }
  // 유정: 0.4 이전 지도의 자원 배치가 바뀌지 않도록 별도 난수로 마지막에 놓는다
  const R = rng(seed * 13 + 5); let wells = 0; for (let i = 0; i < 600 && wells < 18 && !V2; i++) { const near = wells < 3, d = region ? near ? 24 + R() * 18 : 40 + R() * 150 : near ? 38 + R() * 26 : 66 + R() * 170, a = R() * 6.28, x = c + Math.cos(a) * d | 0, y = c + Math.sin(a) * d | 0; let ok = x > 8 && y > 8 && x < W - 8 && y < H - 8 && !nests.some(n => Math.hypot(n.x - x, n.y - y) < 14) && !finds.some(f => Math.hypot(f.x - x, f.y - y) < 5); for (let v = -4; v <= 4 && ok; v++) for (let u = -4; u <= 4; u++) { const j = (y + v) * W + x + u; if (land[j] || ore[j]) { ok = false; break; } } if (!ok) continue; wells++; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if (u * u + v * v < 7) { const j = (y + v) * W + x + u; ore[j] = region ? ORE_VENT : ORE_CRUDE; amt[j] = 1; } }
  if (D.free && mv >= EXPO && !region) paint(W, c, land, ore, amt, nests, finds); // 1.18의 큰 연습 지도
  else if (D.free) { // 예전 연습 지도: 본부 둘레를 평평하게 하고 광맥을 정해진 자리에 둔다
    for (let y = -46; y < 46; y++) for (let x = -92; x < 60; x++) { const j = (c + y) * W + c + x; land[j] = ore[j] = amt[j] = 0; } for (let i = finds.length; i--;) if (Math.abs(finds[i].y - c) < 47 && finds[i].x > c - 93 && finds[i].x < c + 61) finds.splice(i, 1);
    for (const [k, x, y, w, h] of [[1, -84, -8, 12, 14], [1, 14, -24, 12, 9], [2, -26, -26, 12, 9], [3, 30, 2, 10, 9], [4, -26, 20, 11, 8], [5, 12, 24, 10, 7], [6, 32, -26, 4, 4]]) for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { const j = (c + y + b) * W + c + x + a; ore[j] = k; amt[j] = k === 6 ? 1 : 60000; }
    for (let y = 68; y < 90; y++) for (let x = -2; x < 22; x++) { const j = (c + y) * W + c + x; land[j] = ore[j] = amt[j] = 0; } nests.push({ x: c + 10, y: c + 78, hp: 900, rage: 0 });
    for (let y = 0; y < 7; y++) for (let x = 0; x < 9; x++) land[(c - 14 + y) * W + c + 44 + x] = 1; }
  return { ore, land, amt, nests, finds };
}

export class Sim {
  constructor(seed = 7, diff = 'normal', region = 0, mv = MAPV) {
    this.region = region; this.other = null; this.ship = []; this.expH = []; this.expR = {}; this.impA = {}; this.medal = 0; this.won = 0; this.perk = {}; this.mis = {}; this.cnt = {}; this.con = null; this.nextCon = 0; this.scen = null; this.fight = null; this.calmed = 0; this.ports8 = []; this.conds = [];
    this.seed = seed; this.diff = diff; this.tick = 0; this.nextId = 1;
    this.mv = mv; Object.assign(this, makeMap(seed, diff, region, mv)); this.hid = this.ore; this.ore = new Uint8Array(W * H); this.known = new Set(); this.kits = 0; this.mks = new Set(); this.wild = []; this.nextWild = 20 * TPS; this.expose(diffOf(diff).free ? ORES : START.ores); this.used = new Set(); this.techs = new Set(); this.tech = null; this.tp = {}; this.hand = []; this.handP = 0; this.handF = {};
    this.foes = []; this.wave = 0; this.nextWave = diffOf(diff).calm * 60 * TPS; this.pend = null; this.pol = new Float64Array(PW * PW); this.emit = 0; this.rc = 0; this.hurt = new Set(); this.lost = false; this.bonus = { dmg: 1, drill: 0, lab: 1, dry: 0, clean: 1, sort: 0, feed: 0, stack: 1, pair: 0, make: 1, mend: 0, cart: CART.cap, truck: 1, dock: 1, wing: 1, cond: 0, carry: 0, dron: 0, gen: 1, hub: 0, hand: 1, quad: 0 }; this.rep = {}; this.carts = []; this.orders = []; this.fly = []; this.railDirty = true; this.nextGrab = 0; this.nest0 = this.nests.length;
    this.grid = new Int32Array(W * H); this.ents = new Map();
    this.stock = {}; for (const k in ITEMS) this.stock[k] = START.stock[k] || 0;
    this.made = {}; this.hist = []; this.recent = {}; this.histU = []; this.recU = {}; this.mh = []; this.ph = []; this.fnets = []; this.batts = 0;
    this.builds = new Set([...START.builds]); this.recipes = new Set(START.recipes);
    this.level = 0; this.given = {}; this.over = false; this.shells = 0; this.cpu = 0; this.nextBrk = 0; this.lastBk = -1;
    this.choice = null; this.nets = []; this.dirty = true; this.rev = 0; this.events = []; this.trait = {}; this.picks = []; this.deal = null; this.dealN = 0; this.tx = { e: 0, l: 0, rv: 0, ban: [] }; this.fx = NOFX(); this.dark = false;
    this.buffs = []; this.bfs = new Set(); this.bfT = null; this.arc = { n: 2, at: 0, st: 0, day: 0, rec: {} }; this.mech = null; this.sup = freshSup(); this.aids = []; this.hz = this.freshHz(); this.vt = this.freshVt(); this.works = []; this.ocs = 0; this.guards = []; this.shots = []; this.burns = []; this.efly = []; this.hotN = []; this.defA = []; this.diary = null; this.plantWood(); this.hub = this.add('hub', (W >> 1) - 1, (H >> 1) - 1, 0); this.makeFlow(); this.fortAll(); this.seatMids();
  }

  // ---- 배치 ----
  at(x, y) { return x < 0 || y < 0 || x >= W || y >= H ? null : this.ents.get(this.grid[y * W + x]) || null; }
  cells(type, x, y) { const s = BUILD[type].s, o = []; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) o.push([x + i, y + j]); return o; }
  replaceable(type, e) { return !!e && ((isBelt(type) && isBelt(e.type)) || (['cross', 'split', 'spl', 'mrg', 'under'].includes(type) && isBelt(e.type)) || (['spl', 'mrg'].includes(type) && kind(e.type) === 'split') || (kind(type) === 'arm' && kind(e.type) === 'arm' && type !== e.type) || (kind(type) === 'craft' && kind(e.type) === 'craft' && BUILD[type].by === BUILD[e.type].by && type !== e.type) || (kind(type) === 'pole' && kind(e.type) === 'pole' && type !== e.type) || (['upipe', 'valve'].includes(type) && e.type === 'pipe')); }
  oreUnder(x, y, type = 'miner') { const n = {}, want = type === 'well' ? ORE_CRUDE : type === 'geo' ? ORE_VENT : 0; for (const [i, j] of this.cells(type, x, y)) { if (i < 0 || j < 0 || i >= W || j >= H) continue; const t = j * W + i, o = this.ore[t]; if (o && tileOf(o) === want) (n[o] ||= []).push(t); } let b = null; for (const k in n) if (!b || n[k].length > n[b].length) b = k; if (!b) return null; const r = { k: oreItem(+b), n: n[b].length, at: n[b].filter(t => this.amt[t]) }; if (isRich(+b)) r.rich = 1; return r; /* at = 아직 남은 칸 */ }
  check(type, x, y) {
    for (const [i, j] of this.cells(type, x, y)) {
      if (i < 0 || j < 0 || i >= W || j >= H) return '지도 밖입니다';
      const l = this.land[j * W + i]; if (l) return l === 1 ? '물 위에는 지을 수 없습니다' : '암벽 위에는 지을 수 없습니다';
      const e = this.at(i, j); if (e && (!this.replaceable(type, e) || e.x !== x || e.y !== y)) return e.was ? '폐건물을 먼저 치우세요' : '자리가 차 있습니다'; if (e?.brk) return '고장 난 건물입니다. 먼저 수리하세요';
      if (this.finds.some(f => f.x === i && f.y === j)) return '먼저 장치를 회수하세요';
    }
    if (this.nests.some(n => Math.abs(n.x - x) < 7 && Math.abs(n.y - y) < 7)) return '적 기지와 너무 가깝습니다'; if (this.nests.some(n => n.cap && Math.hypot(n.x - x, n.y - y) < 20)) return '적의 수도와 너무 가깝습니다'; if (this.nests.some(n => n.d && Math.abs(n.x - x) < 15 && Math.abs(n.y - y) < 15 && n.d.some(d => d.x > x - 1 && d.y > y - 1 && d.x < x + BUILD[type].s + 1 && d.y < y + BUILD[type].s + 1))) return '적의 방어 건물과 너무 가깝습니다';
    if (kind(type) === 'miner' && !this.oreUnder(x, y, type)) return '광맥 위에 놓아야 합니다';
    if (type === 'well' && !((this.oreUnder(x, y, type)?.n || 0) >= 4)) return '검은 유정 위에 놓아야 합니다'; if (type === 'geo' && !((this.oreUnder(x, y, type)?.n || 0) >= 4)) return '적색 고원의 분출구 위에 놓아야 합니다'; if (type === 'hydro') { if (this.srcN(type, x, y) < 4) return '물가에 붙여 지어야 합니다'; if ([...this.ents.values()].some(e => e.type === type && Math.max(Math.abs(e.x - x), Math.abs(e.y - y)) <= BUILD.hydro.gap && (e.x !== x || e.y !== y) && e.id !== this._mv)) return '다른 수력 발전소와 너무 가깝습니다. 12칸 넘게 떼어 주세요'; } if (BUILD[type].max && !this._mv && [...this.ents.values()].filter(e => e.type === type && (e.x !== x || e.y !== y)).length >= BUILD[type].max) return `한 지역에 ${BUILD[type].max}곳까지만 지을 수 있습니다`;
    if (kind(type) === 'pipe') { const s = BUILD[type].s, ks = new Set(); for (let i = 0; i < s; i++) for (const [a, b, d] of [[x + i, y - 1, 0], [x + s, y + i, 1], [x + i, y + s, 2], [x - 1, y + i, 3]]) { const n = this.at(a, b); if (!n || kind(n.type) !== 'pipe' || n.type === 'upipe' && n.dir % 2 !== d % 2 || n.type === 'valve' && n.off) continue; const k = this.fluidOf(n); if (k) ks.add(k); } if (type !== 'upipe' && ks.size > 1) return '서로 다른 액체의 관이 맞닿습니다'; }
    return null;
  }
  // 연료 없이 자리만으로 전기를 내는 발전소: 자리의 좋은 정도와 출력
  srcN(type, x, y) { const b = BUILD[type]; if (type === 'geo') return this.oreUnder(x, y, type)?.n || 0; if (type !== 'hydro') return 1; let n = 0; for (let j = y - 2; j < y + b.s + 2; j++) for (let i = x - 2; i < x + b.s + 2; i++) if (i >= 0 && j >= 0 && i < W && j < H && this.land[j * W + i] === 1) n++; return n; }
  srcOut(e) { const b = BUILD[e.type]; return b.gen * (1 + this.bfOf(e, 'gen')) * Math.min(1, e.vn / (e.type === 'geo' ? 9 : b.full || 1)); }
  afford(type) { const c = BUILD[type].cost; for (const k in c) if (this.stock[k] < c[k]) return k; return null; }
  pay(type, s = -1) { const c = BUILD[type].cost; for (const k in c) this.stock[k] += s * c[k]; }

  add(type, x, y, dir, extra) {
    const e = { id: this.nextId++, type, x, y, dir };
    const k = kind(type); e.hp = BUILD[type].hp;
    if (k === 'belt') { e.items = []; e.last = -1; e.want = -1; }
    else if (k === 'arm') { e.ph = 0; e.k = null; }
    else if (k === 'split') { e.q = []; e.rr = 0; if (type === 'spl' && !this.bonus.quad) e.lo = 1; /* 기본형 분배기: 좌우로만 내보낸다 */ if (type === 'mrg') { e.wt4 = [-9, -9, -9, -9]; e.sv = [0, 0, 0, 0]; } }
    else if (k === 'cross') { e.q = [[], [], [], []]; }
    else if (k === 'under') { e.q = []; }
    else if (k === 'chest') { e.inv = {}; } else if (k === 'station') { e.inv = {}; e.sm = 'load'; } else if (k === 'drone') { e.inv = {}; e.sm = 'load'; e.fl = []; e.lt = this.tick; } else if (k === 'pad') { e.inv = {}; e.cd = 0; } else if (k === 'geo') { e.vn = this.srcN(type, x, y); } else if (k === 'cannon') { e.inv = {}; e.cd = 0; }
    if (k === 'rail' || k === 'station') this.railDirty = true;
    else if (k === 'gen') { e.inv = {}; e.burn = 0; }
    else if (k === 'turret') { e.inv = {}; e.rd = 0; e.cd = 0; }
    else if (k === 'lab') { e.inv = {}; e.prog = 0; }
    else if (k === 'miner') { e.prog = 0; e.out = 0; e.bn = 0; e.ore = this.oreUnder(x, y, type); }
    else if (k === 'pump') { e.rate = this.pumpRate(type, x, y); }
    else if (k === 'batt') { e.en = 0; }
    else if (k === 'pipe') { e.fk = null; e.fa = 0; }
    else if (k === 'arc') { e.cd = 0; }
    else if (k === 'craft') { e.recipe = null; e.inv = {}; e.outv = {}; e.prog = 0; }
    if (BUILD[type].pw) { e.st = 'idle'; }
    Object.assign(e, extra);
    this.ents.set(e.id, e); this._tf = null; for (const [i, j] of this.cells(type, x, y)) this.grid[j * W + i] = e.id;
    if (type === 'wall' && !this.dirty) this.others.push(e); else this.dirty = true; this.rev++; return e;
  }
  // 성공하면 {id, removed}를, 실패하면 {err}를 돌려준다.
  place(type, x, y, dir = 0) {
    if (!this.builds.has(type)) return { err: '아직 개발되지 않았습니다' };
    const old = this.at(x, y);
    if (old && old.type === type && (isBelt(type) || kind(type) === 'split' && BUILD[type].rot)) { if (old.dir === dir) return { id: old.id, same: 1 }; const was = old.dir; this.faceTo(old, dir); this.dirty = true; this.rev++; return { id: old.id, turned: was }; }
    const bad = this.check(type, x, y); if (bad) return { err: bad };
    const k = this.afford(type); if (k) return { err: `${ITEMS[k].n} 부족` };
    let removed = null, keep = null, q = null;
    if (old) { if (isBelt(type)) keep = old.items; else if (kind(type) === 'split') q = isBelt(old.type) ? old.items.map(i => pk(i.k, i.n)) : old.q.slice(); /* 흐르던 물건은 그대로 이어받는다 */ removed = this.snap(old); this.remove(old.id, !!(keep || q)); if (kind(type) === 'miner') return { err: '자리가 차 있습니다' }; }
       this.pay(type); const e = this.add(type, x, y, dir); if (keep) e.items = keep; if (q) e.q = q; if (removed) this.apply(e.id, removed);
    return { id: e.id, removed };
  }
  // 지은 건물을 그대로 옮긴다. 안의 물건, 제조 항목, 오버클럭이 모두 유지되고 비용은 없다
  moveErr(id, x, y) {
    const e = this.ents.get(id); if (!e || BUILD[e.type].fixed || e.was) return '옮길 수 없는 건물입니다'; const own = this.cells(e.type, e.x, e.y); for (const [i, j] of own) this.grid[j * W + i] = 0;
    const bad = this.cells(e.type, x, y).some(([i, j]) => this.at(i, j)) ? '자리가 차 있습니다' : (this._mv = id, this.check(e.type, x, y)); this._mv = 0; for (const [i, j] of own) this.grid[j * W + i] = id; return bad;
  }
  move(id, x, y, dir) {
    const err = this.moveErr(id, x, y); if (err) return { err }; const e = this.ents.get(id), was = { move: id, x: e.x, y: e.y, dir: e.dir }; for (const [i, j] of this.cells(e.type, e.x, e.y)) this.grid[j * W + i] = 0;
    this._tf = null; e.x = x; e.y = y; if (BUILD[e.type].rot) this.faceTo(e, dir); for (const [i, j] of this.cells(e.type, x, y)) this.grid[j * W + i] = id; if (kind(e.type) === 'miner') { const o = this.oreUnder(x, y, e.type); if (o.k !== e.ore?.k) e.prog = 0; e.ore = o; } if (kind(e.type) === 'pump') e.rate = this.pumpRate(e.type, x, y); if (kind(e.type) === 'geo') e.vn = this.srcN(e.type, x, y); if (kind(e.type) === 'pipe') { this.syncStores(); e.fk = null; e.fa = 0; e.fnet = null; } this.railDirty = true; this.dirty = true; this.rev++; return { id, was };
  }
  snap(e) { const { type, x, y, dir } = e, o = { type, x, y, dir }; for (const k of OPTS) if (e[k] != null) o[k] = structuredClone(e[k]); return o; }
  // 제조 항목, 속도, 거르기, 우선 방향, 보관 한도를 한꺼번에 적용한다
  apply(id, o) { const e = this.ents.get(id); if (!e || !o) return; if (o.recipe && kind(e.type) === 'craft') this.setRecipe(id, o.recipe); if (o.oc) this.setOver(id, o.oc, true); for (const k of ['flt', 'fdir', 'pri', 'bm', 'lim', 'sm']) if (o[k] != null) e[k] = structuredClone(o[k]); if (o.cond && this.bonus.cond) this.setCond(id, o.cond); for (const m of o.mods || []) if (this.stock[m] > 0) this.setMod(id, m); }
  // 영역 복사: 사각형 안에 온전히 들어온 건물의 배치도
  grab(x0, y0, x1, y1) { const out = [], seen = new Set(); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const e = this.at(x, y); if (!e || seen.has(e.id)) continue; seen.add(e.id); const s = BUILD[e.type].s; if (BUILD[e.type].fixed || e.was || e.x < x0 || e.y < y0 || e.x + s - 1 > x1 || e.y + s - 1 > y1) continue; const o = this.snap(e); delete o.oc; /* CPU는 귀해서 복사하지 않는다 */ o.x -= x0; o.y -= y0; out.push(o); } return { w: x1 - x0 + 1, h: y1 - y0 + 1, l: out }; }
  static turn(bp) { return { w: bp.h, h: bp.w, l: bp.l.map(o => { const s = BUILD[o.type].s, n = { ...o, x: bp.h - o.y - s, y: o.x }; if (BUILD[o.type].rot) n.dir = (o.dir + 1) % 4; for (const k of ['fdir', 'pri']) if (o[k] != null && o[k] >= 0) n[k] = (o[k] + 1) % 4; return n; }) }; }
  bpCost(bp) { const c = {}; for (const o of bp.l) { for (const k in BUILD[o.type].cost) c[k] = (c[k] || 0) + BUILD[o.type].cost[k]; for (const m of o.mods || []) c[m] = (c[m] || 0) + 1; } return c; }
  // queue를 주면 재료가 모자란 건물을 예약으로 남긴다
  stamp(bp, x, y, queue) { const add = [], ord = []; let skip = 0, err = null; for (const o of bp.l) { if (this.at(x + o.x, y + o.y)) { skip++; err ||= '자리가 차 있습니다'; continue; } const r = this.place(o.type, x + o.x, y + o.y, o.dir); if (r.err) { if (queue && /부족$/.test(r.err)) { const q = this.order({ ...o, x: x + o.x, y: y + o.y }); if (q) { ord.push(q); continue; } } skip++; err ||= r.err; continue; } this.apply(r.id, o); add.push(r.id); } for (const id of add) if (this.ents.get(id)?.type === 'split') this.modern(this.ents.get(id)); return { add, ord, skip, err }; }
  // ---- 건설 예약: 재료가 들어오는 대로 앞에서부터 짓는다 ----
  orderAt(x, y) { return this.orders.find(o => { const s = BUILD[o.type].s; return x >= o.x && y >= o.y && x < o.x + s && y < o.y + s; }) || null; }
  order(o) { const s = BUILD[o.type].s; if (this.orders.length >= 3000 || this.cells(o.type, o.x, o.y).some(([i, j]) => this.at(i, j)) || this.orders.some(q => { const n = BUILD[q.type].s; return o.x < q.x + n && q.x < o.x + s && o.y < q.y + n && q.y < o.y + s; })) return null; const q = structuredClone(o); this.orders.push(q); this.rev++; return q; }
  unorder(o) { const i = this.orders.indexOf(o); if (i >= 0) { this.orders.splice(i, 1); this.rev++; } return i >= 0; }
  orderLack() { const c = {}; for (const o of this.orders) { for (const k in BUILD[o.type].cost) c[k] = (c[k] || 0) + BUILD[o.type].cost[k]; for (const m of o.mods || []) c[m] = (c[m] || 0) + 1; } for (const k in c) if ((c[k] -= this.stock[k]) <= 0) delete c[k]; return c; }
  stepOrders() { const L = this.orders; if (!L.length) return; const foe = o => this.foes.some(f => Math.abs(f.x - o.x) < 14 && Math.abs(f.y - o.y) < 14);
    for (let i = 0; i < L.length; i++) { const o = L[i]; if (this.afford(o.type) || o.mods?.some((m, i, a) => this.stock[m] < a.filter(q => q === m).length)) continue; if (this.at(o.x, o.y) || this.check(o.type, o.x, o.y)) { L.splice(i--, 1); this.rev++; continue; } if (!this.builds.has(o.type) || this.foes.length && foe(o)) continue; const r = this.place(o.type, o.x, o.y, o.dir); if (r.err) continue; L.splice(i, 1); this.apply(r.id, o); if (!L.length) this.events.push({ t: 'ordered' }); return; } }
  pumpRate(type, x, y) { const B = BUILD[type]; if (type === 'well') return B.rate * Math.min(1, (this.oreUnder(x, y, type)?.n || 0) / 9); const s = B.s, w = (a, b) => a >= 0 && b >= 0 && a < W && b < H && this.land[b * W + a] === 1; for (let i = 0; i < s; i++) if (w(x + i, y - 1) || w(x + i, y + s) || w(x - 1, y + i) || w(x + s, y + i)) return B.rate; return B.rate / 3; }
  // 전투로 부서진 것은 목록에서만 바로 빼고, 연결은 0.5초(공장이 크면 1~3초)마다 모아서 한 번 다시 계산한다 (대규모 전투 때 멈칫거림 방지)
  drop(e) { for (const l of [this.belts, this.others, this.acts, this.emits, this.turrets, this.labs]) { const i = l.indexOf(e); if (i >= 0) l.splice(i, 1); } e.busy = false; e.burn = 0; if (kind(e.type) === 'gen') { e.inv = {}; e.load = 0; } if (!this.late) this.late = this.tick + 10 + (this.ents.size / 500 | 0); }
  remove(id, keepItems, wrecked) {
    const e = this.ents.get(id); if (!e || (BUILD[e.type].fixed && !wrecked)) return false;
    if (!wrecked) { if (e.was || e.brk) { const c = scrap(e); for (const k in c) this.stock[k] += c[k]; } else this.pay(e.type, 1); for (const k in e.mc || {}) this.stock[k] += e.brk || e.was ? e.mc[k] >> 1 : e.mc[k]; } else keepItems = true; this.hurt.delete(id); this.cpu += this.ocOf(e); for (const m of e.mods || []) this.stock[m]++;
    if (!keepItems) this.empty(e); if (e.type === 'rail' || e.type === 'station') this.railDirty = true;
    const own = this.cells(e.type, e.x, e.y); for (const [i, j] of own) this.grid[j * W + i] = 0; this.tOpen(own);
    this.ents.delete(id); if (e.type === 'wall' && !this.dirty) this.others.splice(this.others.indexOf(e), 1); /* 벽은 연결이 없어 다시 계산하지 않는다 */ else if (wrecked && !this.dirty) this.drop(e); else this.dirty = true; this.rev++; if (wrecked === true && this.bonus.mend && !e.was && !BUILD[e.type].fixed) this.order(this.snap(e)); return true;
  }
  empty(e) { // 안에 있던 물건은 창고로 돌려준다
    const g = (k, n = 1) => { if (!ITEMS[k].fl) this.stock[k] += n; };
    e.items?.forEach(i => g(i.k, i.n || 1)); if (kind(e.type) === 'arm' && e.k) g(e.k, e.n || 1);
    if (kind(e.type) === 'split') e.q.forEach(k => g(pb(k), pn(k))); if (e.type === 'cross' || e.type === 'under') e.q.flat().forEach(i => g(i.k, i.n || 1));
    for (const v of [e.inv, e.outv]) if (v) for (const k in v) g(k, v[k]); if (e.ld) { const L = kind(e.type) === 'craft' ? RECIPES[e.recipe]?.in : kind(e.type) === 'lab' ? Object.fromEntries(TECHS[e.tech]?.need.map(k => [k, 1]) || []) : null; for (const k in L) g(k, L[k]); } // 만들던 재료도 돌려준다
    for (const f of e.fl || []) if (f.n) g(f.k, f.n); if (kind(e.type) === 'miner' && e.out) g(e.last || e.ore.k, e.out);
  }
  // 방향을 바꾸면 분배기의 거르기 방향과 우선 방향도 함께 돈다. 그대로 두면 입력 쪽을 가리켜 줄이 멈춘다
  faceTo(e, d) { const t = (d - e.dir + 4) % 4; e.dir = d; if (t && kind(e.type) === 'split') for (const k of ['fdir', 'pri']) if (e[k] != null && e[k] >= 0) e[k] = (e[k] + t) % 4; }
  rotate(id) { const e = this.ents.get(id); if (!e || !BUILD[e.type].rot) return false; this.faceTo(e, (e.dir + 1) % 4); this.dirty = true; this.rev++; return true; }
  setRecipe(id, r) {
    const e = this.ents.get(id); if (!e || kind(e.type) !== 'craft') return false;
    if (r && (RECIPES[r].by !== BUILD[e.type].by || !this.recipes.has(r))) return false;
    if (e.recipe === r) return true;
    this.empty(e); e.inv = {}; e.outv = {}; e.prog = 0; e.busy = false; delete e.ld; e.recipe = r; this.rev++; return true;
  }
  // 강화 부품: 창고에서 꺼내 빈 칸에 끼운다. i를 주면 그 칸의 부품을 빼서 창고로 돌려준다
  setMod(id, m) { const e = this.ents.get(id), n = BUILD[e?.type]?.slots || 0; if (!ITEMS[m]?.mod || (e.mods?.length || 0) >= n || !(this.stock[m] > 0) || e.type === 'beacon' && ITEMS[m].mod.pr) return false; this.stock[m]--; (e.mods ||= []).push(m); delete e._m; for (const t of e._t || []) delete t._m; return true; }
  pullMod(id, i) { const e = this.ents.get(id); if (!e?.mods?.[i]) return false; this.stock[e.mods.splice(i, 1)[0]]++; if (!e.mods.length) delete e.mods; delete e._m; for (const t of e._t || []) delete t._m; return true; }
  modOf(e) { if (!e.mods && !e.bc || e.type === 'beacon') return NOMOD; if (e._m) return e._m; const o = { sp: 1, pw: 1, pr: 0, pol: 1 }; if (e.bc) this.boostOf(e, o); for (const m of e.mods || []) { const q = ITEMS[m].mod; for (const k in q) o[k] += q[k]; } o.pw = Math.max(.3, o.pw); o.pol = Math.max(.3, o.pol); return e._m = o; }
  speed(e) { return (1 + this.bfOf(e, 'make')) * (1 + (e.oc || 0) * (OVER.make + this.fx.ocx)) * (e.mk ? MKUP.sp + this.fx.mkb : 1) * this.modOf(e).sp * (kind(e.type) === 'craft' ? this.bonus.make * BUILD[e.type].sp * this.rush(e) * this.fx.cs : kind(e.type) === 'miner' ? this.rush(e) * this.fx.ms : 1); } // 전력이 충분할 때의 속도 배수
  rush(e) { const x = this.fx; return x.make + (this.dark ? x.night : 0) + (x.mass ? Math.min(.15, Math.floor(this.ents.size / 100) * .01) : 0) + (x.orbit ? Math.min(.18, this.techs.size * x.orbit) : 0) + (x.spare && e?.net && e.net.sup > e.net.dem * 1.3 ? x.spare : 0); } // 특성으로 빨라진 채광과 제조
  // 재료를 기다리거나 출구가 막혀 멈춘 채광, 제조 설비도 전기를 조금 쓴다. 고장, 개조 중, 만들 물건을 안 고른 설비는 쓰지 않는다
  idles(e) { const k = BUILD[e.type].k; return (k === 'craft' ? !!e.recipe : k === 'miner' || k === 'pump') && !e.busy && !e.brk && !e.mkT && !e.was; }
  power(e) { return BUILD[e.type].pw * (1 - Math.min(.8, this.bfOf(e, 'save'))) * (e.mk ? MKUP.pw : 1) * this.fx.pw * this.modOf(e).pw * (e.ore && !e.ore.at.length ? DRY[this.bonus.dry].pw : 1) * (1 + (e.oc || 0) * (OVER.pw - this.fx.ocp)); }

  // ---- 진행 ----
  gather(x, y) { if (x < 0 || y < 0 || x >= W || y >= H) return null; const t = y * W + x, o = this.amt[t] && this.ore[t]; if (!o || tileOf(o) || this.at(x, y)) return null; this.dig(t); this.stock[oreItem(o)]++; return oreItem(o); }
  dig(t) { this.amt[t]--; this.used.add(t); if (!this.amt[t]) this.rev++; }
  unlockCost(f) { const d = Math.hypot(f.x - W / 2, f.y - H / 2); return UNLOCK.find(u => d <= u.max)[f.k]; }
  // 기록 장치와 부품 상자는 전투 기체가 곁에 있어야 열린다. 운석은 의뢰라서 그대로
  nearFind(f) { return f.k === 'meteor' || this.mechs().some(m => Math.hypot(m.x - f.x - .5, m.y - f.y - .5) <= FINDR); }
  pick(x, y) { // 창고의 재료를 내고 장치를 연다
    const i = this.finds.findIndex(f => f.x === x && f.y === y); if (i < 0 || !this.nearFind(this.finds[i])) return null; const c = this.unlockCost(this.finds[i]);
    for (const k in c) if (this.stock[k] < c[k]) return null; for (const k in c) this.stock[k] -= c[k];
    const f = this.finds.splice(i, 1)[0]; this.rev++;
    if (f.k !== 'meteor') this.add1('find'); if (f.k === 'meteor') { /* 보상은 의뢰에서 준다 */ } else if (f.k === 'tuner') { this.medal++; this.reward(this.supply(this.level + 2)); } else { this.shells++; this.offer(); }
    return f.k;
  }
  offer() { // 기록 장치 하나로 대체 레시피 두 개 중 하나를 고른다
    if (this.choice || !this.shells) return this.choice;
    const pool = Object.keys(RECIPES).filter(r => RECIPES[r].alt && !this.recipes.has(r) && (!RECIPES[r].reg || this.other)); if (!pool.length) return null;
    const r = rng(this.seed * 31 + pool.length * 7 + this.shells), a = pool.splice(r() * pool.length | 0, 1)[0], b = pool.splice(r() * pool.length | 0, 1)[0];
    return this.choice = b ? [a, b] : [a];
  }
  learn(r) { if (!this.choice?.includes(r)) return false; this.recipes.add(r); this.shells--; this.choice = null; this.offer(); return true; }
  goal() { return MILESTONES[this.level] || this.bigGoal(); }
  deliver() { // 창고에서 현재 목표로 가능한 만큼 납품
    const m = this.goal(); if (!m) return false; let done = true, moved = 0;
    for (const k in m.need) { const n = Math.min(this.stock[k], m.need[k] - (this.given[k] || 0)); this.stock[k] -= n; moved += n; this.given[k] = (this.given[k] || 0) + n; if (this.given[k] < m.need[k]) done = false; }
    const pay = this.goalPay(); if (done && pay) if (this.won < pay) done = false; else this.won -= pay;
    if (done && m.big) return this.bigDone(m); if (done) { m.builds.forEach(b => this.builds.add(b)); m.recipes.forEach(r => this.recipes.add(r)); if (m.over) this.over = true; const cpu = this.luck('goal', this.level) ? 1 : 0, t0 = this.tier(); this.cpu += cpu; this.level++; this.given = {}; const up = this.tier() > t0; this.earn(up ? 'tier' : 'goal'); if (up) this.earn('goal'); this.askNow('goal'); this.events.push({ t: 'level', m, cpu, up: up ? this.tier() : 0 }); }
    return moved > 0 || done;
  }

  canTech(t) { return !this.techs.has(t) && (TECHS[t].rep || !this.working('tech', t)) && (TECHS[t].pre || []).every(p => this.techs.has(p)); }
  hasLab() { for (const e of this.ents.values()) if (e.type === 'lab') return true; return false; }
  unit(t) { const T = TECHS[t]; const u = T.u * this.fx.unit; return T.rep ? Math.round(u * (1 + (this.rep[t] || 0) * .5)) : T.ore || T.mk ? Math.max(3, Math.round(u * this.fx.prosp)) : Math.round(u); }
  techT(t) { return Math.max(3, Math.round(techSec(t) * this.fx.app)); } // 연구를 공장에 적용하는 시간(초) // 반복 연구는 단계마다 시편이 더 든다
  // 시편 대신 재료와 돈을 한 번에 내는 연구. 모자란 것이 있으면 그 이름을 돌려준다
  techLack(t) { const T = TECHS[t]; for (const k in T.pay || {}) if (this.stock[k] < T.pay[k]) return k; return T.won && !this.D().S && this.won < T.won ? 'won' : null; }
  setTech(t) { if (!this.canTech(t) || !this.hasLab()) return false; if (TECHS[t].pay) { if (this.techLack(t)) return false; const T = TECHS[t]; for (const k in T.pay) { this.stock[k] -= T.pay[k]; this.use(k, T.pay[k]); } if (!this.D().S) this.won -= T.won || 0; this.startWork('tech', t, this.techT(t)); return true; } // 기술 연구소가 있어야 연구를 시작한다
    this.tech = t; return true; }
  applyTech(t, quiet) { const T = TECHS[t]; if (!T.rep) this.techs.add(t); else if (!quiet) this.rep[t] = (this.rep[t] || 0) + 1; this.bonus.feed += T.feed || 0; this.bonus.cond += T.cond || 0; this.bonus.carry += T.carry || 0; this.bonus.gen += T.gen || 0; this.bonus.stack += T.stack || 0; this.bonus.pair += T.pair || 0; this.bonus.mend += T.mend || 0; this.bonus.cart += T.cart || 0; this.bonus.truck += T.truck || 0; this.bonus.dock += T.dock || 0; this.bonus.wing += T.wing || 0; this.bonus.make += T.make || 0; (T.builds || []).forEach(b => this.builds.add(b)); (T.mk || []).forEach(b => this.mks.add(b)); if (T.ore) this.expose(T.ore); if (T.quad) { this.bonus.quad = 1; for (const e of this.ents.values()) delete e.lo; this.dirty = true; this.rev++; } (T.recipes || []).forEach(r => this.recipes.add(r)); if (T.over) this.over = true; this.bonus.dmg += T.dmg || 0; this.bonus.drill += T.drill || 0; this.bonus.lab += T.lab || 0; this.bonus.sort += T.sort || 0; this.bonus.dry += T.dry || 0; this.bonus.clean -= T.clean || 0; if (!quiet) this.events.push({ t: 'tech', k: t }); }
  // 본부 제작: 창고 재료로 직접 만든다. 막혔을 때도 항상 다시 시작할 수 있다.
  // 재료는 HAND배로 쓴다. 반 개씩 남는 몫은 handF에 적어 두었다가 다음 제작에서 쓰므로 여러 번 만들면 정확히 1.5배다
  handPay(r, k) { return Math.ceil(RECIPES[r].in[k] * HAND - (this.handF[k] || 0)); }
  handTime(r) { return Math.ceil(RECIPES[r].t * TPS * .5 / this.bonus.hand / this.fx.hand / (1 + this.wide('hand'))); }
  handOk(r) { return Object.keys(RECIPES[r].in).every(k => this.stock[k] >= this.handPay(r, k)); }
  handAdd(r, n = 1) { const R = RECIPES[r]; if (!this.recipes.has(r) || R.by === 'chem' || this.hand.length > 30) return false; let ok = 0; while (n-- > 0) { if (!this.handOk(r)) return ok > 0; for (const k in R.in) { const q = this.handPay(r, k); this.handF[k] = q + (this.handF[k] || 0) - R.in[k] * HAND; this.stock[k] -= q; if (q) this.use(k, q); } this.hand.push(r); ok++; if (this.hand.length > 40) break; } return true; }
  handCancel() { const n = this.hand.length; for (const r of this.hand) for (const k in RECIPES[r].in) { const v = RECIPES[r].in[k] * HAND + (this.handF[k] || 0), q = Math.floor(v); this.handF[k] = v - q; this.stock[k] += q; this.recU[k] = Math.max(0, (this.recU[k] || 0) - q); } this.hand = []; this.handP = 0; return n; } // 예약을 모두 취소하고 재료를 돌려받는다
  // 목표까지 남은 시간(분): 최근 1분의 남는 생산량 기준. 줄고 있거나 멈춘 재료가 있으면 Infinity
  eta() { const m = this.goal(); if (!m) return null; let t = 0; for (const k in m.need) { const left = m.need[k] - (this.given[k] || 0) - this.stock[k]; if (left <= 0) continue; const v = this.rate(k) - this.rateU(k); t = Math.max(t, v > .05 ? left / v : Infinity); } return t; }
  stepHand() { if (!this.hand.length) return; const R = RECIPES[this.hand[0]]; if (++this.handP >= this.handTime(this.hand[0])) { this.handP = 0; this.hand.shift(); for (const k in R.out) { this.stock[k] += R.out[k]; this.count(k, R.out[k]); } } }

  // ---- 물건 주고받기 ----
  accepts(e, k) {
    switch (kind(e.type)) {
      case 'hub': return true;
      case 'chest': { let n = 0; for (const i in e.inv) n += e.inv[i]; return n < Math.min(e.lim || 1e9, BUILD[e.type].cap); }
      case 'station': { if (e.sm !== 'load' || e.flt && e.flt !== k) return false; let n = 0; for (const i in e.inv) n += e.inv[i]; return n < BUILD[e.type].cap; }
      case 'drone': if (e.sm !== 'load' || e.flt && e.flt !== k) return false; /* 아래와 같이 */ case 'pad': { let n = 0; for (const i in e.inv) n += e.inv[i]; return n < BUILD[e.type].cap; }
      case 'cannon': return k === 'shell' && (e.inv.shell || 0) < 6;
      case 'gen': { const B = BUILD[e.type]; return B.solid ? k === B.solid && (e.inv[k] || 0) < 4 : !!FUEL[k] && !B.gasfuel && (e.inv[k] || 0) < 6; }
      case 'lab': return !!ITEMS[k].lab && (e.inv[k] || 0) < 6;
      case 'turret': return (k === 'ammo' || k === 'ammo2') && (e.inv[k] || 0) < 12;
      case 'craft': { const q = e.recipe && RECIPES[e.recipe].in[k]; return !!q && !ITEMS[k].fl && (e.inv[k] || 0) < q * 2 + 2; }
    }
    return false;
  }
  give(e, k, n = 1) { if (!this.accepts(e, k)) return false; if (e.type === 'hub') { this.stock[k] += n; e.hit = this.tick; } else e.inv[k] = (e.inv[k] || 0) + n; if (e.type === 'pad' && this.other) this.expR[k] = (this.expR[k] || 0) + n; return true; }
  // from = 물건이 들어오는 변의 방향(벨트 입장에서)
  beltIn(b, k, from, pos, prev, n = 1) {
    const l = b.items[b.items.length - 1]; if (l && l.p - pos < GAP) return false;
    if (from >= 0) { if (b.last === from && b.want >= 0 && b.want !== from && this.tick - b.wt <= 1) { return false; } b.last = from; if (b.want === from) b.want = -1; }
    b.items.push(n > 1 ? { k, p: pos, o: prev, f: from, n } : { k, p: pos, o: prev, f: from }); return true;
  }
  push(x, y, dir, k, pos = -1, sp = 15, m = 1) { // (x,y)에서 dir 쪽 칸으로 m개를 한 자리로 밀어 넣기. pos가 없으면 칸의 첫머리, 자기부상 줄에는 빈 곳의 가장 앞
    const n = this.at(x + DX[dir], y + DY[dir]); if (!n) return false; const from = (dir + 2) % 4;
    if (isBelt(n.type)) { if (n.dir === from || n.in >= 0 && n.in !== from && this.lineAt(x, y)) return false; /* 줄끼리는 결합기로만 합쳐진다 */ if (pos < 0) { /* 이음 시설에서 나올 때도 앞 물건 바로 뒤에 붙인다. 칸 첫머리에만 놓으면 틈이 벌어져 11% 느려진다 */ const l = n.items[n.items.length - 1]; sp = BUILD[n.type].speed; pos = Math.max(0, Math.min(sp, l ? l.p - GAP : 1e9)); } else if (n.type !== 'belt4') pos = Math.min(pos, BUILD[n.type].speed); if (this.beltIn(n, k, from, pos, pos - sp, m)) return true; n.want = from; n.wt = this.tick; return false; }
    if (kind(n.type) === 'split') { if (!inAt(n, dir)) return false; const w = n.wt4, v = n.sv, P = n.type === 'mrg' && n.pri >= 0 && inAt(n, n.pri) ? (n.pri + 2) % 4 : -1, B = this.presses(n); if ((B ? !this.pressFit(n, k, m) : n.q.length >= (n.hi ? 5 : 2)) || P >= 0 && P !== from && w && this.tick - w[P] <= 1 || P !== from && w && v.some((c, s) => s !== from && s !== P && c < v[from] && this.tick - w[s] <= 1)) { if (w) w[from] = this.tick; return false; } /* 결합기: 기다리는 입력 가운데 덜 받은 쪽부터 */
      if (B) this.pressIn(n, k, m); else n.q.push(pk(k, m)); n.src = from; if (w) { v[from]++; const lo = Math.min(...v); if (v[from] - lo > 4) for (let s = 0; s < 4; s++) v[s] = Math.max(v[s], v[from] - 4); } return true; }
    if (n.type === 'cross') { const q = n.q[dir]; if (q.length >= (n.hi ? 8 : 3)) return false; q.push({ k, t: this.tick + (n.hi ? 2 : Math.min(8, 120 / sp)), ...(m > 1 ? { n: m } : {}) }); return true; }
    if (n.type === 'under') { if (n.mode !== 'in' || dir !== n.dir || n.q.length >= n.dist * 3 + (n.hi ? 10 : 1)) return false; /* 지나는 시간은 들어오는 줄의 빠르기를 따른다 */ const l = n.q[n.q.length - 1]; n.q.push({ k, t: Math.max(this.tick + n.dist * (n.hi ? 2 : Math.min(16, 240 / sp)), l ? l.t + (n.hi ? 0 : Math.min(3, 80 / sp)) : 0), ...(m > 1 ? { n: m } : {}) }); return true; }
    return this.give(n, k, m);
  }

  // 아직 이어지지 않은 입구(in)와 출구(out)를 칸 단위로 찾는다. d는 물건이 움직이는 방향
  ports(fluid) {
    if (this.dirty || this.late) this.rebuild(); let any = 0; const fed = new Set(), taken = new Set(), marks = new Map(), L = [], T = (x, y, d, r = 1) => this.at(x + DX[d] * r, y + DY[d] * r), feed = n => n && fed.add(n.id);
    const add = (e, io, x, y, d) => { const t = y * W + x; if (x < 0 || y < 0 || x >= W || y >= H || this.grid[t] || this.land[t]) return false; const old = marks.get(t); if (old) { if (old.io === io && old.id !== e.id || old.io === 'in' && io === 'out') Object.assign(old, { io, d, id: e.id, any }); return true; } const m = { id: e.id, io, x, y, d }; if (any) m.any = 1; marks.set(t, m); L.push(m); return true; };
    const into = (n, d) => this.takes(n, d);
    if (fluid) { any = 1; // 관이 아직 닿지 않은 액체 입구와 출구
      for (const e of this.ents.values()) { const k = kind(e.type), s = BUILD[e.type].s, R = k === 'craft' && RECIPES[e.recipe], has = f => (e.fns || []).some(n => n.k === f), I = R && R.fi?.some(f => !has(f)) || wet(e.type).some(f => !has(f)), O = R && R.fo?.some(f => !has(f) && !(e.fns || []).some(n => !n.k)) || k === 'pump' && !e.fns?.length;
        for (const [io, on] of [['in', I], ['out', O]]) if (on) for (let d = 0; d < 4; d++) for (let i = 0; i < s; i++) { const q = io === 'in' ? i : s - 1 - i, x = d === 1 ? e.x + s : d === 3 ? e.x - 1 : e.x + q, y = d === 2 ? e.y + s : d === 0 ? e.y - 1 : e.y + q; if (marks.get(y * W + x)?.id === e.id) continue; if (add(e, io, x, y, io === 'out' ? d : (d + 2) % 4)) break; } }
      return L; }
    for (const e of this.ents.values()) { const k = kind(e.type);
      if (k === 'belt' || k === 'under' && e.mode === 'out') { const n = T(e.x, e.y, e.dir); if (into(n, e.dir)) { feed(n); taken.add(e.id); } }
      else if (k === 'miner') { const [x, y] = minerOut(e), n = this.at(x, y); if (into(n, e.dir)) { feed(n); taken.add(e.id); } }
      else if (k === 'arm') { const r = BUILD[e.type].reach1, a = T(e.x, e.y, (e.dir + 2) % 4, r), b = T(e.x, e.y, e.dir, r); if (a) { taken.add(a.id); fed.add(e.id); } if (b) { feed(b); taken.add(e.id); } }
      else if (k === 'split') for (const d of e.to) feed(T(e.x, e.y, d)); else if (k === 'cross') for (let d = 0; d < 4; d++) { const n = T(e.x, e.y, d); if (into(n, d)) feed(n); } }
    for (const e of this.ents.values()) { const k = kind(e.type), s = BUILD[e.type].s, b = (e.dir + 2) % 4;
      if (k === 'belt') { if (!fed.has(e.id)) add(e, 'in', e.x + DX[b], e.y + DY[b], e.dir); if (!taken.has(e.id)) add(e, 'out', e.x + DX[e.dir], e.y + DY[e.dir], e.dir); }
      else if (k === 'arm') { const r = BUILD[e.type].reach1; if (!fed.has(e.id)) add(e, 'in', e.x + DX[b] * r, e.y + DY[b] * r, e.dir); if (!taken.has(e.id)) add(e, 'out', e.x + DX[e.dir] * r, e.y + DY[e.dir] * r, e.dir); }
      else if (k === 'split') { if (e.type !== 'split') for (let d = 0; d < 4; d++) { if (inAt(e, d)) { const n = T(e.x, e.y, (d + 2) % 4); if (!n) add(e, 'in', e.x - DX[d], e.y - DY[d], d); } if (outDirs(e).includes(d) && !e.to.includes(d)) add(e, 'out', e.x + DX[d], e.y + DY[d], d); } }
      else if (k === 'miner') { if (!taken.has(e.id)) add(e, 'out', ...minerOut(e), e.dir); }
      else { const R = k === 'craft' && RECIPES[e.recipe], I = ['craft', 'gen', 'lab', 'turret', 'chest', 'hub', 'station', 'cannon', 'drone', 'pad'].includes(k) && e.sm !== 'drop' && !fed.has(e.id) && !BUILD[e.type].gasfuel && !(R && Object.keys(R.in).every(i => ITEMS[i].fl)), O = (['craft', 'chest'].includes(k) || e.sm === 'drop') && !taken.has(e.id) && !(R && Object.keys(R.out).every(i => ITEMS[i].fl)); any = 1; // 사방 어디로든 이을 수 있는 건물(any). 면마다 꺼낼 자리 한 칸을 남기고 나머지는 모두 넣는 자리다. 화면에는 화살표 대신 둘레의 띠로 보인다
        for (const [io, on] of [['in', I], ['out', O]]) if (on) for (let d = 0; d < 4; d++) { const c = Array.from({ length: s }, (_, i) => io === 'in' ? i : s - 1 - i); if (s === 1 && I && O && (d % 2 === 0) !== (io === 'in')) continue; for (const i of c) { const x = d === 1 ? e.x + s : d === 3 ? e.x - 1 : e.x + i, y = d === 2 ? e.y + s : d === 0 ? e.y - 1 : e.y + i; if (marks.get(y * W + x)?.id === e.id) continue; if (add(e, io, x, y, io === 'out' ? d : (d + 2) % 4)) break; } }
        if (I && s > 2) for (let d = 0; d < 4; d++) for (let i = 1; i < s; i++) { const x = d === 1 ? e.x + s : d === 3 ? e.x - 1 : e.x + i, y = d === 2 ? e.y + s : d === 0 ? e.y - 1 : e.y + i; if (!marks.has(y * W + x)) add(e, 'in', x, y, (d + 2) % 4); } any = 0; } }
    return L;
  }
  // 아직 짓지 않은 건물 가운데 방향이 정해진 것(굴착기, 분배기, 결합기)의 입구와 출구. 고스트에 작은 화살표로 보여 준다. 나머지는 둘레의 띠로 그린다(io.js)
  ghostPorts(type, x, y, dir) {
    const k = kind(type), L = [], add = (io, x, y, d) => { if (x >= 0 && y >= 0 && x < W && y < H && !this.land[y * W + x]) L.push({ io, x, y, d }); };
    if (k === 'miner') add('out', ...minerOut({ type, x, y, dir }), dir);
    else if (k === 'split') { if (type !== 'split') { const e = { type, dir, lo: this.bonus.quad ? 0 : 1 }; for (let d = 0; d < 4; d++) { if (inAt(e, d)) add('in', x - DX[d], y - DY[d], d); if (outDirs(e).includes(d)) add('out', x + DX[d], y + DY[d], d); } } }
    return L; }
  // ---- 분배기와 결합기 ----
  takes(n, d) { if (!n || n.was) return false; if (isBelt(n.type)) return n.dir !== (d + 2) % 4; if (n.type === 'under') return n.mode === 'in' && n.dir === d; if (kind(n.type) === 'split') return inAt(n, d); return ['cross', 'hub', 'chest', 'gen', 'lab', 'turret', 'craft', 'cannon', 'pad'].includes(kind(n.type)) || n.sm === 'load'; }
  // m이 (x,y) 칸으로 d 방향으로 물건을 내보내는가
  sends(m, x, y, d) { if (!m || m.was) return false; const k = kind(m.type); if (k === 'belt') return m.dir === d; if (k === 'under') return m.mode === 'out' && m.dir === d; if (k === 'split') return outDirs(m).includes(d); if (k === 'miner') { const o = minerOut(m); return m.dir === d && o[0] === x && o[1] === y; } if (k === 'cross') return this.sends(this.at(m.x - DX[d], m.y - DY[d]), m.x, m.y, d); return false; }
  // 컨베이어 한 칸은 줄 하나만 이어받는다. 곧게 뒤에서 오는 줄이 먼저이고, 없으면 옆에서 온 줄 하나가 모퉁이가 된다. 굴착기와 로봇팔이 얹는 것은 줄로 세지 않는다
  lineAt(x, y) { const m = this.at(x, y); return !!m && ['belt', 'under', 'split', 'cross'].includes(kind(m.type)); }
  feeders(b) { const L = []; for (let f = 0; f < 4; f++) { if (f === b.dir) continue; const x = b.x + DX[f], y = b.y + DY[f], d = (f + 2) % 4, m = this.at(x, y); if (!m || kind(m.type) === 'miner' || !this.sends(m, b.x, b.y, d)) continue; const w = f === (b.dir + 2) % 4 ? 0 : kind(m.type) !== 'split' || m.type === 'mrg' ? 1 : m.type === 'spl' && m.dir === d ? 2 : 3; L.push({ f, w, id: m.id, m }); } return L.sort((a, b) => a.w - b.w || a.id - b.id); }
  feedIn(b) { return this.feeders(b)[0]?.f ?? -1; }
  // 결합기가 없어 멈춘 줄: b는 받아야 할 칸, m은 막힌 줄의 끝
  joinsOf(b) { return this.feeders(b).slice(1).filter(q => q.w < 2).map(q => ({ b, m: q.m, f: q.f })); }
  // 줄이 만나는 칸을 결합기로 바꾼다. free는 옛 저장을 옮길 때
  toMerge(b, free) { if (!free) { const r = this.place('mrg', b.x, b.y, b.dir); return r; } const k = b.items.map(i => pk(i.k, i.n)); this.ents.delete(b.id); const e = this.add('mrg', b.x, b.y, b.dir, { id: b.id }); e.q = k.splice(0, 2); for (const i of k) this.stock[pb(i)] += pn(i); return { id: e.id }; }
  // 1.9까지의 저장: 옆에서 합쳐지던 칸을 모두 결합기로 바꿔 공장이 그대로 돌게 한다
  joinFix() { const L = []; for (const b of this.ents.values()) if (isBelt(b.type)) { const F = this.feeders(b), back = F[0]?.w === 0; if (F.filter(q => q.w < 3 || q.m.type === 'split' || !back).length > 1) L.push(b); } for (const b of L) this.toMerge(b, true); this.merged = L.length; return L.length; }
  backFed(n) { return this.sends(this.at(n.x - DX[n.dir], n.y - DY[n.dir]), n.x, n.y, n.dir); }
  // 실제로 물건을 내보낼 쪽. 옆을 지나가는 남의 줄에는 섞지 않는다
  links(e) { return outDirs(e).filter(d => { const n = this.at(e.x + DX[d], e.y + DY[d]); if (!this.takes(n, d)) return false; if (e.type === 'split' && !isBelt(n.type)) return false; return !isBelt(n.type) || this.feedIn(n) === (d + 2) % 4; }); }
  // (x,y)에 놓인 분배기나 결합기로 들어오는 방향(ins)과 여기서 시작하는 줄의 방향(outs)
  flows(x, y, own) { const ins = [], outs = [], near = []; for (let d = 0; d < 4; d++) { const b = this.at(x - DX[d], y - DY[d]), n = this.at(x + DX[d], y + DY[d]); if (b && b.id !== own && this.sends(b, x, y, d)) ins.push(d); if (!n || n.id === own) continue; if (isBelt(n.type)) { if (n.dir === d) outs.push(d); else if (n.dir !== (d + 2) % 4) { let f = 0; for (let s = 0; s < 4; s++) { const X = n.x - DX[s], Y = n.y - DY[s]; if ((X !== x || Y !== y) && s !== (n.dir + 2) % 4 && this.sends(this.at(X, Y), n.x, n.y, s)) f = 1; } if (!f) outs.push(d); } } else if (kind(n.type) !== 'split' ? this.takes(n, d) : inAt(n, d)) near.push(d); } return { ins, outs, near }; }
  // 둘레의 줄에 가장 잘 맞는 방향
  fitDir(type, x, y, dir) { const lo = this.bonus.quad ? 0 : 1, u = this.at(x, y), f = this.flows(x, y, u?.id); let b = dir, bs = 1e9; for (let d = 0; d < 4; d++) { const e = { type, dir: d, lo }, o = outDirs(e); let c = 0; for (const i of f.ins) if (!inAt(e, i)) c += 10; for (const i of f.outs) if (!o.includes(i)) c += 10; for (const i of f.near) if (o.includes(i)) c -= .3; if (u && isBelt(u.type) && u.dir === d) c -= 1; if (f.ins.includes(d)) c -= .5; if (d === dir) c -= .2; if (c < bs) { bs = c; b = d; } } return b; }
  misfit(e) { const f = this.flows(e.x, e.y, e.id), o = outDirs(e); return f.ins.filter(d => !inAt(e, d)).length + f.outs.filter(d => !o.includes(d)).length; }
  // 줄을 이은 뒤 방향이 어긋나 있으면, 모든 줄이 맞는 방향이 있을 때만 돌린다. 돌렸으면 전 방향을 돌려준다
  refit(id) { const e = this.ents.get(id); if (!e || kind(e.type) !== 'split' || e.type === 'split' || !this.misfit(e)) return null; const d = this.fitDir(e.type, e.x, e.y, e.dir), was = e.dir; if (d === was) return null; e.dir = d; if (this.misfit(e)) { e.dir = was; return null; } if (e.type === 'spl' && [e.fdir, e.pri].some(v => v != null && v >= 0 && !outDirs(e).includes(v))) { e.dir = was; this.faceTo(e, d); } this.dirty = true; this.rev++; return was; }
  // 옛 사방 분배기: 하는 일이 완전히 같을 때만 새 분배기나 결합기로 바꾼다
  modern(e) { const ins = [], arm = []; for (let d = 0; d < 4; d++) { if (this.sends(this.at(e.x - DX[d], e.y - DY[d]), e.x, e.y, d)) ins.push(d); for (const r of [1, 2]) { const a = this.at(e.x - DX[d] * r, e.y - DY[d] * r); if (a && kind(a.type) === 'arm' && a.dir === d && BUILD[a.type].reach1 === r) arm.push(d); } } const outs = this.links(e).join(), t0 = e.type, d0 = e.dir; if (!this.bonus.quad) e.lo = 1;
    for (const t of ['spl', 'mrg']) for (let d = 0; d < 4; d++) { e.type = t; e.dir = d; if ([...ins, ...arm].every(i => inAt(e, i)) && this.links(e).join() === outs && !(t === 'mrg' && e.flt)) { if (t !== t0) delete e.bm; if (t === 'mrg') { e.wt4 = [-9, -9, -9, -9]; e.sv = [0, 0, 0, 0]; delete e.pri; delete e.lo; } this.dirty = true; return true; } } e.type = t0; e.dir = d0; delete e.lo; return false; }
  // 풍력: 10초마다 새 바람이 정해지고 그 사이는 부드럽게 변한다. 난수 제곱근 분포라 평균이 정확히 30
  windOf(e) { const P = TPS * 10, b = BUILD.wind, u = k => { let h = Math.imul(k + 1, 374761393) + Math.imul(e.id, 668265263) + Math.imul(this.seed + 7, 1440662683) | 0; h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); return b.lo + (b.hi - b.lo) * Math.sqrt(((h ^ (h >>> 16)) >>> 0) / 4294967296); }, k = this.tick / P | 0, f = this.tick % P / P; return u(k) * (1 - f) + u(k + 1) * f; }
  // 전신주 스위치: 끄면 전력망에서 빠져 공급 범위와 전선이 모두 끊긴다. 전기를 잃거나 되찾은 설비 수를 돌려준다
  setPole(id, on) { const e = this.ents.get(id); if (!e || kind(e.type) !== 'pole' || !e.off === on) return 0; const c = () => [...this.ents.values()].filter(e => BUILD[e.type].pw && e.net && (e.net.free || e.net.winds.length || e.net.solars || e.net.en > 0 || e.net.gens.some(g => g.on))).length; if (this.dirty || this.late) this.rebuild(); const a = c(); if (on) delete e.off; else e.off = 1; this.dirty = true; this.rev++; this.rebuild(); return Math.abs(c() - a); }
  // ---- 연결 다시 계산 ----
  rebuild() {
    this.syncStores(); this.dirty = false; this.late = 0; const all = [...this.ents.values()];
    this.linkMore(all); this.belts = all.filter(e => isBelt(e.type)); this.others = all.filter(e => !isBelt(e.type)); this.acts = this.others.filter(e => !IDLE.has(kind(e.type))); this.emits = this.others.filter(e => BUILD[e.type].pol); this.nurses = this.others.filter(e => e.type === 'nursery');
    const seen = new Set(), order = []; // 하류부터 처리해야 물건이 빈틈없이 흐른다
    for (const b of this.belts) { const st = []; let c = b; while (c && isBelt(c.type) && !seen.has(c.id)) { seen.add(c.id); st.push(c); c = this.at(c.x + DX[c.dir], c.y + DY[c.dir]); } while (st.length) order.push(st.pop()); }
    // 옆에서 합류하는 길은 위 순서로는 본류보다 늦을 수 있어 안정 정렬한다
    const pos = new Map(); this.belts = order; this.jams = []; order.forEach((b, i) => pos.set(b.id, i));
    const U = all.filter(e => e.type === 'under').sort((a, b) => (a.x - b.x) * (DX[a.dir] || 0) + (a.y - b.y) * (DY[a.dir] || 0)); // 지하 통로 짝짓기: 진행 방향 순서로 입구, 출구
    for (const e of U) { e.mode = 'in'; e.pair = null; e.dist = 1; }
    for (let d = 0; d < 4; d++) for (const e of U.filter(e => e.dir === d).sort((a, b) => (a.x - b.x) * DX[d] + (a.y - b.y) * DY[d])) { if (e.mode === 'out') continue; for (let i = 1; i <= BUILD.under.span; i++) { const o = this.at(e.x + DX[d] * i, e.y + DY[d] * i); if (o?.type === 'under' && o.dir === d) { if (o.mode === 'in') { o.mode = 'out'; e.pair = o; e.dist = i; for (const q of o.q.splice(0)) this.stock[q.k] += q.n || 1; /* 입구였다가 출구가 되면 안에 남은 물건은 본부로 */ } break; } } }
    for (const b of this.belts) { // 어느 줄을 이어받는지 정한다. 뒤에서 오는 줄이 없고 옆 하나만 있으면 곡선
      const F = this.feeders(b); b.in = F[0]?.f ?? -1; b.curve = b.in >= 0 && F[0].w < 2 ? b.in : (b.dir + 2) % 4; for (const q of F) if (q !== F[0] && q.w < 2) this.jams.push({ b, m: q.m, f: q.f });
    }
    for (const e of this.others) if (kind(e.type) === 'split') e.to = this.links(e);
    if (this.builds.has('belt4')) { const M = (x, y) => this.at(x, y)?.type === 'belt4'; for (const e of this.others) { const k = kind(e.type); if (k === 'split' || k === 'cross') e.hi = [0, 1, 2, 3].some(d => M(e.x + DX[d], e.y + DY[d])); else if (k === 'under' && e.pair && e.mode === 'in') e.hi = M(e.x - DX[e.dir], e.y - DY[e.dir]) || M(e.pair.x + DX[e.dir], e.pair.y + DY[e.dir]); } } // 자기부상 줄에 닿은 이음 시설은 함께 빨라진다
    for (const n of this.nests) { n.near = false; for (let y = Math.max(0, n.y - 15); y <= n.y + 15 && y < H && !n.near; y++) for (let x = Math.max(0, n.x - 15); x <= n.x + 15 && x < W; x++) if (this.at(x, y)) { n.near = true; break; } }
    // 전력망
    this.turrets = all.filter(e => ['turret', 'arc'].includes(kind(e.type))); this.labs = all.filter(e => e.type === 'lab');
    for (const e of all) if (e.off) e.net = null; const TT = this.turrets.filter(e => e.type === 'turret'); { const g = new Map(), K = (x, y) => (x >> 2) * 1000 + (y >> 2); for (const e of TT) { const k = K(e.x, e.y); g.has(k) ? g.get(k).push(e) : g.set(k, [e]); } for (const e of TT) { e.nb = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const o of g.get(K(e.x, e.y) + a * 1000 + b) || []) if (o !== e && Math.hypot(o.x - e.x, o.y - e.y) <= 4.5) e.nb.push(o); } } const P = all.filter(e => BUILD[e.type].reach && !e.off), root = P.map((_, i) => i), find = i => root[i] === i ? i : (root[i] = find(root[i]));
    const ctr = e => [e.x + BUILD[e.type].s / 2, e.y + BUILD[e.type].s / 2]; this.wires = [];
    const cell = new Map(), CK = 24, C = P.map(ctr), ck = (x, y) => (y / CK | 0) * 64 + (x / CK | 0); C.forEach(([x, y], i) => { const k = ck(x, y); cell.has(k) ? cell.get(k).push(i) : cell.set(k, [i]); });
    for (let i = 0; i < P.length; i++) { const near = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) for (const j of cell.get(ck(C[i][0], C[i][1]) + dy * 64 + dx) || []) if (j > i) near.push(j); near.sort((a, b) => a - b); for (const j of near) { const [a, b] = C[i], [c, d] = C[j]; if (Math.hypot(a - c, b - d) <= Math.max(BUILD[P[i].type].link, BUILD[P[j].type].link) && Math.hypot(a - c, b - d) <= 9 + (Math.min(BUILD[P[i].type].link, BUILD[P[j].type].link) > 9 ? 13 : 0)) { if (find(i) !== find(j)) { root[find(i)] = find(j); this.wires.push([P[i], P[j]]); } } } }
    const cov = this._cov ||= new Int32Array(W * H); cov.fill(0); for (let i = P.length - 1; i >= 0; i--) { const p = P[i], ps = BUILD[p.type].s, r = BUILD[p.type].reach; for (let y = Math.max(0, p.y - r); y < Math.min(H, p.y + ps + r); y++) cov.fill(i + 1, y * W + Math.max(0, p.x - r), y * W + Math.min(W, p.x + ps + r)); } /* 칸마다 번호가 가장 앞선 전신주 */
    const nets = new Map(); this.nets = [];
    const netOf = i => { const r = find(i); if (!nets.has(r)) { const n = { gens: [], winds: [], batts: [], solars: 0, geo: 0, en: 0, dis: 0, chg: 0, uses: [], sup: 0, dem: 0, sat: 1, eff: 1, free: 0 }; nets.set(r, n); this.nets.push(n); } return nets.get(r); };
    P.forEach((p, i) => { p.net = netOf(i); if (p.type === 'hub') { p.net.free += BUILD.hub.gen + this.bonus.hub; if (diffOf(this.diff).free) p.net.aid = 5000; } });
    for (const e of all) {
      const ek = kind(e.type); if (!BUILD[e.type].pw && ek !== 'gen' && ek !== 'solar' && ek !== 'wind' && ek !== 'batt' && ek !== 'geo') continue; e.net = null; const s = BUILD[e.type].s;
      let c = 0; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const v = cov[(e.y + j) * W + e.x + i]; if (v && (!c || v < c)) c = v; } if (c) e.net = netOf(c - 1);
      if (!e.net) continue; if (ek === 'solar') e.net.solars++; else if (ek === 'geo') e.net.geo += e.brk ? 0 : this.srcOut(e); else (ek === 'gen' ? e.net.gens : ek === 'wind' ? e.net.winds : ek === 'batt' ? e.net.batts : e.net.uses).push(e);
    }
    for (const n of this.nets) for (const b of n.batts) n.en += b.en;
    this.pipeNets(all);
  }

  // ---- 액체: 맞닿은 관과 탱크를 한 통으로 계산한다 ----
  fluidOf(e) { return e.fnet ? e.fnet.k : e.fk; }
  syncStores() { // 통에 든 양을 관마다 나눠 적는다 (배치가 바뀌거나 저장할 때)
    for (const n of this.fnets) { let s = 0; for (const e of n.m) { e.fk = n.k; e.fa = n.k ? n.n * BUILD[e.type].vol / n.cap : 0; s += e.fa; } n.n = s; }
    for (const n of this.nets) if (n.batts.length) { let s = 0; for (const b of n.batts) { b.en = n.en / n.batts.length; s += b.en; } n.en = s; }
  }
  pipeNets(all) {
    const P = all.filter(e => kind(e.type) === 'pipe'); this.fnets = []; for (const e of P) { e.fnet = null; e.up = null; }
    for (const e of P) if (e.type === 'upipe' && !e.up) for (let i = 1; i <= BUILD.upipe.span; i++) { const o = this.at(e.x + DX[e.dir] * i, e.y + DY[e.dir] * i); if (o?.type === 'upipe' && o.dir === e.dir) { if (!o.up) { e.up = o; o.up = e; } break; } }
    const side = (e, f) => { const s = BUILD[e.type].s; for (let i = 0; i < s; i++) { f(this.at(e.x + i, e.y - 1), 0); f(this.at(e.x + s, e.y + i), 1); f(this.at(e.x + i, e.y + s), 2); f(this.at(e.x - 1, e.y + i), 3); } };
    // 지하관은 땅 위로 나온 앞뒤 끝에만 붙는다
    const open = (e, d) => e.type === 'valve' ? !e.off : e.type !== 'upipe' || (e.up ? d === (((e.up.x - e.x) * DX[e.dir] + (e.up.y - e.y) * DY[e.dir] > 0) ? (e.dir + 2) % 4 : e.dir) : d % 2 === e.dir % 2);
    for (const s of P) { if (s.fnet) continue; const n = { k: null, n: 0, cap: 0, m: [], flow: 0 }, by = {}; s.fnet = n; const q = [s]; while (q.length) { const e = q.pop(); n.m.push(e); n.cap += BUILD[e.type].vol; if (e.fk) by[e.fk] = (by[e.fk] || 0) + e.fa + 1e-9; const go = o => { if (o && !o.fnet && kind(o.type) === 'pipe') { o.fnet = n; q.push(o); } }; if (e.up) go(e.up); side(e, (o, d) => { if (o && kind(o.type) === 'pipe' && open(e, d) && open(o, (d + 2) % 4)) go(o); }); }
      n.m.sort((a, b) => a.id - b.id); for (const k in by) if (!n.k || by[k] > by[n.k]) n.k = k; if (n.k) for (const e of n.m) if (e.fk === n.k) n.n += e.fa; this.fnets.push(n); }
    for (const e of all) { const k = kind(e.type); if (k !== 'pump' && !wet(e.type).length && BUILD[e.type].by !== 'chem') continue; const L = []; side(e, (o, d) => { if (o?.fnet && open(o, (d + 2) % 4) && !L.includes(o.fnet)) L.push(o.fnet); }); e.fns = L; }
  }
  pipeLink(e, d) { // 화면용: 관이 이 방향으로 이어지는가
    const o = this.at(e.x + DX[d], e.y + DY[d]); if (!o) return false; const k = kind(o.type); if (o.type === 'upipe') return o.up ? (d + 2) % 4 === ((o.up.x - o.x) * DX[o.dir] + (o.up.y - o.y) * DY[o.dir] > 0 ? (o.dir + 2) % 4 : o.dir) : d % 2 === o.dir % 2; return k === 'pipe' || k === 'pump' || wet(o.type).length > 0 || BUILD[o.type].by === 'chem'; }
  railLink(e, d) { const o = this.at(e.x + DX[d], e.y + DY[d]); return !!o && o.type === 'rail'; }
  setValve(id, on) { // 켤 때 양쪽 액체가 다르면 거절한다
    const e = this.ents.get(id); if (e?.type !== 'valve') return '밸브가 아닙니다'; if (on) { const ks = new Set(e.fk || e.fnet?.k ? [this.fluidOf(e)] : []); for (let d = 0; d < 4; d++) { const n = this.at(e.x + DX[d], e.y + DY[d]); if (n && kind(n.type) === 'pipe' && !(n.type === 'upipe' && n.dir % 2 !== d % 2) && !(n.type === 'valve' && n.off) && this.fluidOf(n)) ks.add(this.fluidOf(n)); } if (ks.size > 1) return '양쪽 액체가 달라 켤 수 없습니다'; delete e.off; } else e.off = 1; this.dirty = true; this.rev++; this.rebuild(); return null; }
  drain(id) { const n = this.ents.get(id)?.fnet; if (n) { n.k = null; n.n = 0; for (const e of n.m) { e.fk = null; e.fa = 0; } this.rev++; } }
  takeFl(e, k, q) { let got = 0; for (const n of e.fns) if (n.k === k && n.n > 0) { const v = Math.min(q - got, n.n); n.n -= v; got += v; if (got >= q) break; } return got; }
  putFl(e, k, q) { let left = q; for (const pass of [0, 1]) for (const n of e.fns) { if (left <= 0) break; if (pass ? n.k : n.k !== k) continue; const v = Math.min(left, n.cap - n.n); if (v <= 0) continue; n.k = k; n.n += v; left -= v; } return q - left; }
  lucky(p) { return p > 0 && this.rand() < p; }
  daylight() { const L = DAY.len * TPS, p = this.tick % L / L; return p < DAY.day ? 1 : p < DAY.dusk ? 1 - (p - DAY.day) / (DAY.dusk - DAY.day) : p < DAY.dawn ? 0 : (p - DAY.dawn) / (1 - DAY.dawn); }
  genX() { return this.bonus.gen * this.fx.pwx; } // 모든 발전소에 곱하는 값
  stepNet(n, sun) {
    n.dem = 0; for (const e of n.uses) if (e.busy) n.dem += this.power(e); else if (this.idles(e)) n.dem += this.power(e) * REST * this.fx.rest;
    sun = Math.max(sun, this.fx.moon); const X = this.genX(); let free = n.free + (n.solars * BUILD.solar.gen * sun * this.fx.sun + n.geo) * X; for (const g of n.winds) free += g.w = g.brk ? 0 : this.windOf(g) * X * this.fx.wind * (1 + this.bfOf(g, 'gen')); let sup = free;
    for (const g of n.gens) { if (g.brk) { g.on = false; g.hot = 0; continue; } const B = BUILD[g.type], hv = k => g.fns.reduce((a, n) => a + (n.k === k ? n.n : 0), 0) >= 1;
      if (B.boot && !g.hot) { g.on = false; if (g.burn <= 0 && !hv(B.gasfuel) || !n.batts.length || n.en < B.boot - 1) continue; n.en = Math.max(0, n.en - B.boot); g.hot = 1; this.events.push({ t: 'boot', x: g.x, y: g.y }); } // 핵융합은 축전지의 전기로 시동한다
      if (g.burn <= 0) { if (B.gasfuel) { if (hv(B.gasfuel) && (!B.cool || hv(B.cool))) { if (!this.lucky(this.fx.fuel)) { this.takeFl(g, B.gasfuel, 1); this.use(B.gasfuel, 1); } if (B.cool) { this.takeFl(g, B.cool, 1); this.use(B.cool, 1); } g.burn += B.per * TPS; } } else if (B.solid) { if (g.inv[B.solid] > 0 && hv(B.cool)) { if (!this.lucky(this.fx.fuel)) { g.inv[B.solid]--; this.use(B.solid, 1); } g.burn += B.burn * TPS; } } else for (const k in FUEL) if (g.inv[k] > 0) { if (!this.lucky(this.fx.fuel)) { g.inv[k]--; this.use(k, 1); } g.burn += FUEL[k] * TPS; break; } }
      g.on = g.burn > 0; if (g.on && B.wps && !(g.wat > 0)) { if (hv(B.cool)) { this.takeFl(g, B.cool, 1); this.use(B.cool, 1); g.wat = (g.wat || 0) + TPS / B.wps; } else g.on = false; } if (B.boot && !g.on) g.hot = 0; if (g.on) sup += B.gen * X * this.fx.gen * (1 + this.bfOf(g, 'gen')); }
    const nb = n.batts.length; n.chg = n.dis = 0; if (nb) { n.bk = this.fx.batt; const F = nb * BUILD.batt.flow * n.bk, cap = nb * BUILD.batt.cap * n.bk; if (n.dem > sup) { n.dis = Math.min(n.dem - sup, F, n.en * TPS); n.en -= n.dis / TPS; } else { n.chg = Math.min(sup - n.dem, F, (cap - n.en) * TPS); n.en += n.chg / TPS; } }
    const own = sup, need = n.dem + n.chg, load = own > free ? Math.max(0, Math.min(1, (need - free) / (own - free))) : 0; n.sup = sup + n.dis + (n.aid || 0); /* aid: 연습 지도 본부의 보조 전기, 발전소가 먼저 돈다 */
    n.sat = n.dem > n.sup ? n.sup / n.dem : 1; n.eff = n.sup > 0 ? 1 - (1 - shortEff(n.dem / n.sup - 1)) * this.fx.short : n.dem ? 0 : 1; // sat: 기술 연구소·정화탑, eff: 생산·제조 건물
    for (const g of n.gens) { g.load = g.on ? load : 0; if (g.on) { g.burn -= load * (1 - Math.min(.8, this.bfOf(g, 'fuel'))); if (g.wat > 0) g.wat -= load; } }
  }
  stepPump(e) { const B = BUILD[e.type]; if (e.hd) { e.busy = false; e.st = 'held'; return; } if (!e.net?.sup) { e.busy = false; e.st = 'nopower'; return; } if (!e.fns.length) { e.busy = false; e.st = 'nopipe'; return; } const q = e.rate / 60 / TPS * this.speed(e) * e.net.eff, v = this.putFl(e, B.fk, q); e.busy = v > 0 || q === 0; e.st = !e.busy ? 'full' : e.net.eff < 1 ? 'low' : 'run'; if (v) this.count(B.fk, v); }
  towX() { const x = this.fx; return x.td * (x.crown ? 1 + Math.min(.25, (this.cnt.held || 0) * .01) : 1); } // 특성으로 세진 포탑의 피해
  stepArc(e) { const B = BUILD[e.type]; if (!e.net?.sup) { e.busy = false; e.st = 'nopower'; return; } if (e.cd > 0) { e.cd--; return; } const cx = e.x + 1, cy = e.y + 1, R = this.rangeOf(e.type), R2 = R * R, N = B.hits + (B.hits > 1 ? this.fx.chain : 0), hit = []; for (const f of this.prey()) if (f.hp > 0 && (f.x - cx) ** 2 + (f.y - cy) ** 2 < R2) { hit.push(f); if (hit.length >= N) break; }
    e.busy = hit.length > 0; e.st = e.busy ? e.net.sat < 1 ? 'low' : 'run' : 'ready'; e.cd = e.busy ? Math.round((B.hits > 1 ? 12 : 20) / Math.max(.2, e.net.sat)) : 4; if (!e.busy) return; e.ft = this.tick; e.arc = hit.map(f => [f.x, f.y]); for (const f of hit) this.hit(f, B.dmg * this.bonus.dmg * this.towX() * this.fx.arcd * (1 + this.wide('guard')) * (1 + (e.oc || 0))); }
  stepRepair(e) { if (!e.net?.sup) { e.busy = false; e.st = 'nopower'; return; } if ((this.tick + e.id) % 10) return; const R = BUILD.repair.range; e.busy = false; for (const id of this.hurt) { const t = this.ents.get(id); if (!t) continue; const s = BUILD[t.type].s / 2; if (Math.hypot(t.x + s - e.x - 1, t.y + s - e.y - 1) > R + s) continue; const m = BUILD[t.type].hp; if (t.hp >= m) continue; t.hp = Math.min(m, t.hp + (4 + m * .015) * e.net.sat * this.speed(e)); e.busy = true; } e.st = !e.busy ? 'ready' : e.net.sat < 1 ? 'low' : 'run'; }

  // ---- 한 틱 ----
  step() {
    if (this.lost) return; if (this.dirty || this.late && this.tick >= this.late) this.rebuild(); this.tick++; if (this.kick) this.stepKick();
    const sun = this.daylight(); this.dark = sun < .5; for (const n of this.nets) this.stepNet(n, sun);
    for (const b of this.belts) this.stepBelt(b); if (this.mv >= EXPO && !this.region && this.D().free) expoTick(this);
    for (const e of this.acts) if (e.brk) { e.busy = false; e.st = 'broken'; } else if (e.mkT) this.stepMk(e); else switch (kind(e.type)) {
      case 'miner': this.stepMiner(e); break;
      case 'craft': this.stepCraft(e); break;
      case 'lab': this.stepLab(e); break;
      case 'scrub': e.busy = !!e.net?.sup && this.pol[this.pcell(e)] > .5; e.st = !e.net?.sup ? 'nopower' : !e.busy ? 'clean' : e.net.sat < 1 ? 'low' : 'run'; break;
      case 'turret': this._tur = 1; this.stepTurret(e); this._tur = 0; break;
      case 'pump': this.stepPump(e); break;
      case 'arc': this.stepArc(e); break;
      case 'repair': this.stepRepair(e); break;
      case 'station': this.stepStation(e); break;
      case 'cannon': this.stepCannon(e); break;
      case 'drone': this.stepDrone(e); break;
      case 'beacon': this.stepBeacon(e); break;
      case 'pad': this.stepPad(e); break;
      case 'under': for (let z = e.hi ? 3 : 1; z-- > 0 && e.pair && e.q[0] && e.q[0].t <= this.tick && this.push(e.pair.x, e.pair.y, e.dir, e.q[0].k, -1, 15, e.q[0].n);) e.q.shift(); break;
      case 'arm': this.stepArm(e); break;
      case 'split': if (e.hi || e.q.length && e.type !== 'mrg' && pn(e.q[0]) > 1 && !this.bundles(e)) for (let z = 0; z < 3 && e.q.length; z++) this.stepSplit(e); else this.stepSplit(e); break;
      case 'cross': for (let d = 0; d < 4; d++) { const q = e.q[d]; for (let z = e.hi ? 3 : 1; z-- > 0 && q[0] && q[0].t <= this.tick && this.push(e.x, e.y, d, q[0].k, -1, 15, q[0].n);) q.shift(); } break;
    }
    if (this.railDirty || this.carts.length) this.stepCarts(); if (this.tick % 5 === 0) this.stepOrders(); if (this.fly.length) this.stepFly(); if (this.tick % 20 === 0) { for (const e of this.conds) this.judge(e); this.stepRegion(); this.stepCap(); this.stepBrk(); this.stepBuff(); if (this.works.length || this.ocs) this.stepWorks(); if (this.hz.cur) this.stepHorde(); if (this.tick % 40 === 0) { this.stepPast(); this.stepAsk(); } if (this.tick % 40 === 0) this.stepGoals(); } this.stepHand(); if (this.tick % 40 === 0) { this.stepPol(); this.stepWood(); if (this.tick % 120 === 0) this.stepDiary(); } this.stepWar(); this.stepWild(); if (this.mech) this.stepMech(); if (this.mids.length) this.stepMids(); if (this.sup.fx.length || this.sup.aid || this.mech) this.stepSup(); this.stepNests();
    if (this.tick % (TPS * 5) === 0) { this.hist.push(this.recent); this.histU.push(this.recU); this.recent = {}; this.recU = {}; if (this.hist.length > 12) this.hist.shift(); if (this.histU.length > 12) this.histU.shift(); // 최근 1분
      let s = 0, d = 0, en = 0, cap = 0; for (const n of this.nets) { s += n.sup; d += n.dem; en += n.en; cap += n.batts.length * BUILD.batt.cap * this.fx.batt; } this.ph.push([Math.round(s), Math.round(d), cap ? Math.round(en / cap * 100) : -1]); if (this.ph.length > 120) this.ph.shift(); // 최근 10분 전력
      if (this.tick % (TPS * 60) === 0) { const sum = l => { const o = {}; for (const h of l) for (const k in h) o[k] = Math.round(((o[k] || 0) + h[k]) * 100) / 100; return o; }; this.mh.push({ m: sum(this.hist), u: sum(this.histU) }); if (this.mh.length > 30) this.mh.shift(); } }
  }
  rate(k) { let n = 0; for (const h of this.hist) n += h[k] || 0; return this.hist.length ? n * 12 / this.hist.length : 0; } // 분당 생산
  rateU(k) { let n = 0; for (const h of this.histU) n += h[k] || 0; return this.histU.length ? n * 12 / this.histU.length : 0; } // 분당 소비
  use(k, n) { this.recU[k] = (this.recU[k] || 0) + n; }
  count(k, n) { this.made[k] = (this.made[k] || 0) + n; this.recent[k] = (this.recent[k] || 0) + n; }

  stepBelt(b) {
    const sp = Math.min(LEN - 4, BUILD[b.type].speed * this.fx.belt); let lim = 1e9;
    for (let i = 0; i < b.items.length; i++) {
      const it = b.items[i]; it.o = it.p; let np = it.p + sp; if (np > lim) np = Math.max(it.p, lim);
      if (i === 0 && np >= LEN) { if (this.push(b.x, b.y, b.dir, it.k, np - LEN, sp, it.n)) { b.items.shift(); i--; lim = 1e9; continue; } np = LEN - 1; if (np < it.p) np = it.p; }
      it.p = np; lim = np - GAP;
    }
  }
  stepMiner(e) {
    if (!e.ore) { e.busy = false; e.st = 'full'; return; } const [ox, oy] = minerOut(e);
    if (e.out > 0) { const n = this.at(ox, oy), d = e.dir; if (n && this.push(ox - DX[d], oy - DY[d], d, e.last || e.ore.k)) e.out--; }
    const dry = !e.ore.at.length; if (e.hd) { e.busy = false; e.st = 'held'; return; }
    if (!e.net?.sup) { e.busy = false; e.st = 'nopower'; return; } if (e.out >= 3) { e.busy = false; e.st = 'full'; return; }
    e.busy = true; e.st = e.net.eff < 1 ? 'low' : dry ? 'dry' : 'run'; e.prog += this.speed(e) * e.net.eff * (dry ? DRY[this.bonus.dry].rate : 1);
    const need = this.mineTicks(e); if (e.prog < need) return; e.prog -= need; const t = dry ? -1 : e.ore.at[this.tick % e.ore.at.length], k = e.last = e.ore.k;
    if (!dry && this.amt[t] && !this.bfOf(e, 'dig') && !this.lucky(this.fx.vein)) this.dig(t); const two = this.lucky(this.fx.dig) ? 2 : 1; e.out += two; this.count(k, two); e.bn += this.bonus.drill + this.modOf(e).pr + this.bfOf(e, 'twin') + (e.ore?.rich ? RICHX * this.fx.rich : 0); while (e.bn >= 1) { e.bn--; e.out++; this.count(k, 1); }
    if (!dry && !this.amt[t]) e.ore = this.oreUnder(e.x, e.y, e.type);
  }
  stepLab(e) { // 연구소마다 시편 한 벌씩 소비해 진행한다
    const T = this.tech && TECHS[this.tech]; if (!e.net?.sup) { e.busy = false; e.st = 'nopower'; return; } if (!T) { e.busy = false; e.st = 'notech'; return; }
    if (e.tech !== this.tech) { if (e.ld) { for (const k of TECHS[e.tech]?.need || []) e.inv[k] = (e.inv[k] || 0) + 1; delete e.ld; } e.busy = false; } else if (e.ld) e.busy = true; // 연구를 바꾸면 쓰던 시편을 되돌리고, 정전이면 이어서 한다
    if (!e.busy) { for (const k of T.need) if (!(e.inv[k] > 0)) { e.st = 'wait'; return; } for (const k of T.need) { e.inv[k]--; this.use(k, 1); } e.busy = true; e.ld = 1; e.tech = this.tech; e.prog = 0; }
    e.st = e.net.sat < 1 ? 'low' : 'run'; e.prog += this.speed(e) * (1 + this.modOf(e).pr) * e.net.sat * this.bonus.lab * this.fx.lab;
    if (e.prog >= T.t * TPS) { e.prog = 0; e.busy = false; delete e.ld; const n = this.tp[this.tech] = (this.tp[this.tech] || 0) + (this.lucky(this.fx.idea) ? 2 : 1); if (n >= this.unit(this.tech)) { const t = this.tech; this.tech = null; this.startWork('tech', t, this.techT(t)); this.events.push({ t: 'lab', k: t }); if (T.rep) { this.tp[t] = 0; this.tech = t; } } }
  }

  // ---- 도로 수송 ----
  // 터미널마다 도로를 따라 잰 거리표를 두고, 트럭 행렬은 목적지 거리표가 줄어드는 쪽으로 한 칸씩 간다
  isRail(i) { const e = this.ents.get(this.grid[i]); return !!e && e.type === 'rail'; }
  docks(s) { const o = [], add = (x, y) => { if (x >= 0 && y >= 0 && x < W && y < H && this.isRail(y * W + x)) o.push(y * W + x); }; for (let i = 0; i < 3; i++) { add(s.x + i, s.y - 1); add(s.x + 3, s.y + i); add(s.x + i, s.y + 3); add(s.x - 1, s.y + i); } return o; }
  railNb(i, d) { const x = i % W + DX[d], y = (i / W | 0) + DY[d], j = y * W + x; return x >= 0 && y >= 0 && x < W && y < H && this.isRail(j) ? j : -1; }
  dist(s) { if (s._dm) return s._dm; const m = s._dm = new Map(); let q = this.docks(s); for (const i of q) m.set(i, 0); while (q.length) { const n = []; for (const i of q) for (let d = 0; d < 4; d++) { const j = this.railNb(i, d); if (j >= 0 && !m.has(j)) { m.set(j, m.get(i) + 1); n.push(j); } } q = n; } return m; }
  stations() { return this._st ||= [...this.ents.values()].filter(e => e.type === 'station'); }
  linked(s) { const D = s._dk ||= this.docks(s); return this.stations().filter(o => o !== s && D.some(i => this.dist(o).has(i))); } // 도로로 이어진 다른 터미널
  cartsOf(s) { const L = new Set([s, ...this.linked(s)].map(e => e.id)); return this.carts.filter(c => L.has(c.at || c.to)); }
  held(s) { let n = 0; for (const k in s.inv) n += s.inv[k]; return n; }
  truckV(c) { return Math.min(.95, CART.v * this.bonus.truck * this.fx.trk * (c.n ? 1 : this.fx.empty)); } // 한 틱에 가는 칸
  handle() { return CART.rate * this.bonus.dock * this.fx.dock; }
  cartCap() { return Math.round(this.bonus.cart * this.fx.cargo); } // 트럭 한 대가 싣는 양 // 한 틱에 싣거나 내리는 개수
  // 소수로 쌓아 두었다가 온전한 개수만 옮긴다
  handled(c) { c.h = (c.h || 0) + this.handle(); const q = Math.floor(c.h); c.h -= q; return q; }
  room(u, k, not) { if (u.sm !== 'drop' || u.flt && u.flt !== k) return 0; let n = BUILD.station.cap - this.held(u); for (const c of this.carts) if (c !== not && (c.to === u.id || c.at === u.id)) n -= c.n; return n; }
  addCart(id) { const s = this.ents.get(id); if (s?.type !== 'station') return '트럭 터미널이 아닙니다'; if (!this.docks(s).length) return '터미널 옆에 도로를 먼저 붙이세요'; for (const k in CART.cost) if (this.stock[k] < CART.cost[k]) return `${ITEMS[k].n} 부족`; if (this.cartsOf(s).length >= CART.max) return `한 도로에는 ${CART.max}개까지입니다`; for (const k in CART.cost) this.stock[k] -= CART.cost[k]; this.carts.push({ id: this.nextId++, c: this.docks(s)[0], d: -1, p: 0, at: id, to: 0, k: null, n: 0, w: 0, st: 'wait' }); return null; }
  recall(c) { const i = this.carts.indexOf(c); if (i < 0) return; this.carts.splice(i, 1); for (const k in CART.cost) this.stock[k] += CART.cost[k]; if (c.n) this.stock[c.k] += c.n; }
  pullCart(id) { const s = this.ents.get(id), L = s ? this.cartsOf(s) : [], c = L.find(c => c.at === id) || L.sort((a, b) => a.n - b.n)[0]; if (!c) return false; this.recall(c); return true; }
  pickDrop(from, c) { let b = null, bs = -1e9; for (const u of this.stations()) { const r = this.room(u, c.k, c); if (r <= 0) continue; const m = this.dist(u); let d = 1e9; for (const i of from) if (m.has(i)) d = Math.min(d, m.get(i)); if (d === 1e9) continue; const v = Math.min(r, c.n) - d * .2 + (u.flt ? 1000 : 0); if (v > bs) { bs = v; b = u; } } return b; }
  pickLoad(from, c, here) { let b = null, bs = -1e9; for (const s of this.stations()) { if (s === here || s.sm !== 'load') continue; const m = this.dist(s); let d = 1e9; for (const i of from) if (m.has(i)) d = Math.min(d, m.get(i)); if (d === 1e9) continue; let n = 0; const k = this.bestKind(s, c); if (k) n = Math.min(this.cartCap(), s.inv[k]); let q = 0; for (const o of this.carts) if (o !== c && (o.to === s.id || o.at === s.id)) q++; if (here && (n < 20 || q)) continue; const v = n - q * this.cartCap() - d * .2; if (v > bs) { bs = v; b = s; } } return b; }
  bestKind(s, c) { let b = null; for (const k in s.inv) if (s.inv[k] > 0 && (!b || s.inv[k] > s.inv[b]) && (s._dk ||= this.docks(s), this.linked(s).some(u => this.room(u, k, c) > 0))) b = k; return b; }
  goTo(c, s, u) { const m = this.dist(u); let b = -1, bd = 1e9; for (const i of this.docks(s)) if (m.has(i) && m.get(i) < bd) { bd = m.get(i); b = i; } if (b < 0) return false; if (c.tr) c.o = { tr: c.tr, n0: c.n0, ar: c.ar }; c.tr = [this.inCell(s, b), b]; c.n0 = 0; c.c = b; c.at = 0; c.to = u.id; c.d = -1; c.p = 0; c.w = 0; c.st = 'run'; return true; }
  // 그림에 쓰는 지나온 길. 계산에는 쓰지 않고 저장하지도 않는다. tr: 칸 목록, n0: 앞에서 지운 칸 수, ar: 터미널에 들어간 시각
  inCell(s, i) { const x = i % W, y = i / W | 0; return Math.max(s.y, Math.min(s.y + 2, y)) * W + Math.max(s.x, Math.min(s.x + 2, x)); }
  trail(c, i) { if (!c.tr) { c.tr = []; c.n0 = 0; } c.tr.push(i); if (c.tr.length > 40) { c.tr.shift(); c.n0++; } }
  peek(c) { if (c.d < 0) return null; const n = this.railNb(c.c, c.d), u = c.to && this.ents.get(c.to), m = u?.type === 'station' ? this.dist(u) : null; if (n < 0 || !m?.has(n)) return null; const v = m.get(n); if (!v) return [n, this.inCell(u, n)]; for (const d of [c.d, 0, 1, 2, 3]) { const j = this.railNb(n, d); if (j >= 0 && m.get(j) === v - 1) return [n, j]; } return [n]; }
  stepCarts() {
    if (this.railDirty) { this.railDirty = false; this._st = null; for (const s of this.stations()) s._dm = s._dk = null; }
    for (const c of [...this.carts]) { if (c.at) { const s = this.ents.get(c.at); if (s?.type === 'station') { this.dockCart(c, s); continue; } c.at = 0; c.to = 0; c.d = -1; c.p = 0; }
      if (!this.isRail(c.c)) { this.recall(c); this.events.push({ t: 'cart' }); continue; }
      const u = c.to && this.ents.get(c.to), m = u?.type === 'station' ? this.dist(u) : null;
      if (!m || !m.has(c.c)) { c.d = -1; c.p = 0; c.st = 'stuck'; if ((this.tick + c.id) % 20) continue; const n = c.n ? this.pickDrop([c.c], c) : this.pickLoad([c.c], c), f = n || this.stations().find(s => this.dist(s).has(c.c)); if (f) { c.to = f.id; c.st = 'run'; } continue; }
      if (c.d >= 0 && this.railNb(c.c, c.d) < 0) { c.d = -1; c.p = 0; }
      if (c.d < 0) { if (m.get(c.c) === 0) { this.trail(c, this.inCell(u, c.c)); c.ar = this.tick; c.at = c.to; c.to = 0; c.w = 0; c.st = 'wait'; continue; } if (!this.steer(c, m)) continue; }
      c.p += this.truckV(c); if (c.p < 1) continue; c.p -= 1; c.c = this.railNb(c.c, c.d); this.trail(c, c.c); if (m.get(c.c) === 0 || !this.steer(c, m)) { c.ld = c.d; c.d = -1; c.p = 0; } }
  }
  steer(c, m) { const v = m.get(c.c), old = c.d >= 0 ? c.d : c.ld ?? 0; let best = -1; for (const d of [old, 0, 1, 2, 3]) { const j = this.railNb(c.c, d); if (j >= 0 && m.get(j) === v - 1) { best = d; break; } } if (best < 0) return false; // 앞에 같은 쪽으로 가는 차가 있으면 기다린다
    const n = this.railNb(c.c, best); for (const o of this.carts) if (o !== c && !o.at && o.to && (o.c === n && o.d !== (best + 2) % 4 || o.c === c.c && o.d === best && o.p > c.p)) { if (++c.w < 60) return false; } c.w = 0; c.d = c.ld = best; return true; }
  dockCart(c, s) {
    if (!s.net?.sup) { c.st = 'nopower'; return; } const turn = (this.tick + c.id) % 10 === 0;
    if (s.sm === 'load') {
      if (!c.n) c.k = turn || c.w === 0 ? this.bestKind(s, c) : c.k; const have = c.k && Math.min(s.inv[c.k] || 0, this.cartCap() - c.n), q = have > 0 ? Math.min(this.handled(c), have) : 0;
      if (have > 0) { if (!q) return; if (!c.n) c.t = this.tick; s.inv[c.k] -= q; if (!s.inv[c.k]) delete s.inv[c.k]; c.n += q; c.w = 0; s.bz = this.tick; c.st = 'load'; } else { c.w++; c.st = c.n ? 'load' : 'wait'; }
      if (c.n >= this.cartCap() || c.n && (c.w > 200 || this.tick - c.t > 600)) { if (turn) { const u = this.pickDrop(this.docks(s), c); if (!u || !this.goTo(c, s, u)) c.st = 'nodrop'; } else if (c.n >= this.cartCap() && c.w > 20) c.st = 'nodrop'; }
      else if (!c.n && turn && c.w > 100) { const n = this.pickLoad(this.docks(s), c, s); if (n) this.goTo(c, s, n); }
      return; }
    if (c.n) { const r = !s.flt || s.flt === c.k ? BUILD.station.cap - this.held(s) : 0, q = r > 0 ? Math.min(this.handled(c), r, c.n) : 0; if (r > 0) { if (!q) return; s.inv[c.k] = (s.inv[c.k] || 0) + q; c.n -= q; c.w = 0; s.bz = this.tick; c.st = 'drop'; } else { c.w++; c.st = 'full'; if (turn && c.w > 60) { const u = this.pickDrop(this.docks(s), c); if (u && u !== s) this.goTo(c, s, u); } } if (c.n) return; c.k = null; }
    c.st = 'wait'; if (turn) { const n = this.pickLoad(this.docks(s), c); if (n) this.goTo(c, s, n); }
  }
  stepStation(e) {
    if (!e.net?.sup) { e.busy = false; e.st = 'nopower'; return; } e.busy = this.tick - (e.bz ?? -99) < 20; const n = this.held(e);
    if (e.sm === 'drop') { e.st = n >= BUILD.station.cap ? 'full' : n ? 'run' : 'wait'; } else e.st = n ? 'run' : 'wait';
    if ((this.tick + e.id) % 20 === 0) e.wn = !this.docks(e).length ? 'norail' : !this.linked(e).some(o => o.sm !== e.sm) ? e.sm === 'load' ? 'nodrop' : 'noload' : !this.cartsOf(e).length ? 'nocart' : null; if (e.wn) e.st = e.wn;
  }
  // 이전 화면과 시험용: 이 역에서 1분에 옮길 수 있는 양을 어림한다
  haulRate(s) { const L = this.linked(s).filter(o => o.sm !== s.sm), D = s._dk ||= this.docks(s); let d = 1e9; for (const o of L) for (const i of D) if (this.dist(o).has(i)) d = Math.min(d, this.dist(o).get(i)); if (d === 1e9) return 0; const n = this.cartsOf(s).length, trip = d / this.truckV({ n: 1 }) + d / this.truckV({ n: 0 }) + 2 * this.cartCap() / this.handle() + 20; return n * this.cartCap() * 60 * TPS / trip; }

  // ---- 적과 방어 ----
  hurtNest(n, d, far) { if (n.hp <= 0) return; n.hp = this.nestHit(n, d, far); if (n.hp <= 0) { this.add1('nest'); if (n.cap) this.capFell(n); if (n.g) this.add1('guard'); if (n.big) { this.add1('root'); this.calmed = 1; } const D0 = (n.d || []).map(d => [d.x, d.y]); n.d = []; this.defA = this.defA.filter(d => this.nests.some(q => q !== n && q.d?.includes(d))); this._pk = -1; this.nests.splice(this.nests.indexOf(n), 1); this.rev++; this.events.push({ t: 'nest', x: n.x, y: n.y, big: n.cap ? 2 : n.big, d: D0 }); this.kits++; if (this.fx.bounty) { this.cpu++; this.medal += 2; } if (!n.cap && this.rand() < this.fx.spoil) this.earn('nest'); this.askNow('war'); } }
  nestFor(e) { let b = null, bd = 1e9; for (const n of this.nests) { const d = Math.hypot(n.x - e.x - 1, n.y - e.y - 1); if (d <= BUILD.cannon.range && d < bd) { bd = d; b = n; } } return b; }
  stepCannon(e) { const B = BUILD.cannon; if (!e.net?.sup) { e.busy = false; e.st = 'nopower'; return; } if (e.off) { e.busy = false; e.st = 'idle'; return; } if ((this.tick + e.id) % 20 === 0 || e.cd === 0) e.tn = this.nestFor(e) ? 1 : 0; e.busy = !!e.tn && e.inv.shell > 0; e.st = !(e.inv.shell > 0) ? 'noshell' : e.tn ? 'run' : 'notarget'; if (e.cd > 0) { e.cd = Math.max(0, e.cd - e.net.sat); return; } if (!e.busy) return;
    const n = this.nestFor(e); if (!n) return; e.inv.shell--; this.use('shell', 1); e.cd = B.cd; const x = e.x + 1.5, y = e.y + 1.5, d = Math.hypot(n.x + .5 - x, n.y + .5 - y); e.aim = Math.atan2(n.x + .5 - x, n.y + .5 - y); e.ft = this.tick; this.fly.push({ x, y, tx: n.x + .5, ty: n.y + .5, a: this.tick, b: this.tick + 20 + Math.round(d * .8) }); }
  stepFly() { const L = this.fly; if (!L.some(f => f.b <= this.tick)) return; this.fly = L.filter(f => f.b > this.tick); const D = diffOf(this.diff);
    for (const f of L) { if (f.b > this.tick) continue; this.events.push({ t: 'blast', x: f.tx, y: f.ty, c: 1 }); for (const o of this.prey()) if (Math.hypot(o.x - f.tx, o.y - f.ty) < 3.5) this.hit(o, 80 * this.bonus.dmg); for (const n of [...this.nests]) { if (n.d) for (const q of n.d) if (q.hp > 0 && !this.defA.includes(q) && Math.hypot(q.x - f.tx, q.y - f.ty) < 3.5) q.hp -= 80 * this.bonus.dmg; const d = Math.hypot(n.x + .5 - f.tx, n.y + .5 - f.ty); if (d < 2) this.hurtNest(n, BUILD.cannon.dmg * this.bonus.dmg, 1); else if (d < 40 && D.rage < 1e9) n.rage += this.raidNeed() * .08; } if (this.foes.length < 200) for (let i = 0; i < 2; i++) this.spawn(this.wave > 4 && i ? 'ram' : 'scout', f.tx + this.rand() * 6 - 3, f.ty + 3); } }
  rand() { return rng(this.seed * 7919 + this.rc++)(); }
  makeFlow() { // 본부까지의 거리 지도. 적은 물과 암벽을 돌아서 온다.
    this.flow = flowOf(this.land); this._tf = null;
  }
  nearNest() { const c = W / 2; let b = null, bd = 1e9; for (const n of this.nests) { const f = this.flow[(n.y / Q | 0) * CW + (n.x / Q | 0)], d = f === 65535 ? 5000 + Math.hypot(n.x - c, n.y - c) : f; if (d < bd) { bd = d; b = n; } } return b; }
  spawn(t, x, y) { const f = { id: this.nextId++, t, x, y, hp: ENEMY[t].hp, cd: 0, a: 0, sk: 0 }; if (t === 'queen') f.hp = f.mh = Math.round((700 + 110 * this.wave) * (diffOf(this.diff).boss || 1)); const V = this.evoOf(); this.foes.push(this.grow(f, t === 'queen' ? 1 : V.hp, V.dmg, V.el)); }
  queenAt(w) { return w >= 14 && (w - 14) % 5 === 0; }
  // ---- 공해 ----
  pcell(e) { const s = BUILD[e.type].s / 2; return ((e.y + s) / PC | 0) * PW + ((e.x + s) / PC | 0); }
  polOf(e) { const p = BUILD[e.type].pol; return !p ? 0 : (kind(e.type) === 'gen' ? e.load || 0 : e.busy ? (1 + (e.oc || 0) * OVER.make) * (e.mods ? this.modOf(e).sp : 1) : 0) * p * this.bonus.clean * this.fx.pol * this.modOf(e).pol * (1 - Math.min(.8, this.bfOf(e, 'clean'))); } // 분당 배출량
  stepPol() { // 2초마다: 배출 -> 정화 -> 확산 -> 땅과 군락이 흡수
    const p = this.pol; let sum = 0; for (const e of this.emits) { const v = this.polOf(e); if (v) { sum += v; p[this.pcell(e)] += v / 30; } } this.emit = sum;
    for (const e of this.acts) if (e.type === 'scrub' && e.busy) { let left = BUILD.scrub.clean / 30 * e.net.sat * this.speed(e); const c = this.pcell(e); for (const d of [0, 1, -1, PW, -PW]) { const v = Math.min(left, p[c + d] || 0); if (v > 0) { p[c + d] -= v; left -= v; } } }
    const o = p.slice(), k = POL.spread; for (let y = 0; y < PW; y++) for (let x = 0; x < PW; x++) { const i = y * PW + x, v = o[i], a = x ? o[i - 1] : 0, b = x < PW - 1 ? o[i + 1] : 0, c = y ? o[i - PW] : 0, d = y < PW - 1 ? o[i + PW] : 0; if (!v && !a && !b && !c && !d) continue; const n = (v + k * (a + b + c + d - 4 * v)) * (1 - POL.soak) - .0004; p[i] = n > 0 ? n : 0; }
    for (const n of this.nests) { const i = (n.y / PC | 0) * PW + (n.x / PC | 0), t = p[i] * POL.eat; if (t > 0) { p[i] -= t; n.rage += t * this.fx.calm * (n.g ? .12 : 1); /* 자원을 지키는 군락은 덜 자극받는다 */ } }
  }
  // wv0 = 떠나온 지역의 싸움에서 이어받은 몫. 여섯 번의 공격에 걸쳐 차오른다. 무리의 크기에만 더하고, 공격이 시작되는 자극(raidNeed)에는 넣지 않는다
  raidNeed() { return this.waveSize(0) * diffOf(this.diff).rage * (this.region ? .5 : 1); } // 두 번째 지역은 공장이 작아 공해가 적다
  waveSize(z = (this.wv0 || 0) * Math.min(1, this.wave / 6)) { const D = diffOf(this.diff); return Math.min(60, Math.round(D.size * (1 + (this.wave + z) * D.grow) * (this.calmed ? .7 : 1) * (this.cnt.cap ? .6 : 1) * this.fx.wv)); }
  nestRoom(x, y) { // 새 군락이 들어설 만한 자리인가: 본부에서 멀고, 걸어올 수 있고, 건물과 광맥과 다른 군락에서 떨어진 곳
    if (x < 8 || y < 8 || x > W - 9 || y > H - 9 || Math.hypot(x - W / 2, y - H / 2) < 64 || this.flow[(y / Q | 0) * CW + (x / Q | 0)] === 65535 || this.nests.some(n => Math.hypot(n.x - x, n.y - y) < (n.cap ? 24 : 14)) || this.finds.some(f => Math.hypot(f.x - x, f.y - y) < 5)) return false;
    for (let j = -13; j <= 13; j++) for (let k = -13; k <= 13; k++) { const X = x + k, Y = y + j; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const t = Y * W + X; if (this.grid[t] || Math.max(Math.abs(j), Math.abs(k)) < 4 && (this.land[t] || this.hid[t])) return false; } return true; }
  // 군락 확장: 다 자란 군락이 비어 있는 이웃 땅에 어린 군락을 낸다. 5분 동안 자라고, 그동안은 약하며 무리를 보내지 않는다
  settle() {
    if (this.calmed || this.nests.length - this.colonies() >= this.nest0 + 8) return null; const old = this.nests.filter(n => !n.young && !n.g && !n.c && !n.cap); if (!old.length) return null;
    for (let i = 0; i < 30; i++) { const m = old[this.rand() * old.length | 0], a = this.rand() * 6.283, d = 16 + this.rand() * 14, x = Math.round(m.x + Math.cos(a) * d), y = Math.round(m.y + Math.sin(a) * d); if (!this.nestRoom(x, y)) continue;
      const n = { x, y, hp: 200, rage: 0, young: 1 }; this.nests.push(n); this.rev++; this.events.push({ t: 'grow', x, y }); return n; }
    return null; }
  sendWave(n) {
    const D = diffOf(this.diff), w = ++this.wave, Q = this.queenAt(w), size = Math.round(this.waveSize() * (Q ? .7 : 1)); n.rage = 0;
    this.nextWave = this.tick + D.gap * (this.region ? 1.6 : 1) * 60 * TPS; this.fight ||= { lost: this.cnt.lostB || 0, n: 0 }; this.fight.n++; if (Q) this.spawn('queen', n.x, n.y + 2); const P = this.pour2(n, size, w);
    this.events.push({ t: 'wave', n: P.N, x: n.x, y: n.y, all: P.A, b: P.b && [P.b.x, P.b.y] });
  }
  atWar() { return !!this.region || !!diffOf(this.diff).scen || this.tier() >= WARTIER; } // 티어 1에서는 공격이 없다
  stepWar() {
    // 공해가 군락에 충분히 쌓이면 무리가 모이고, 40초 뒤 출발한다
    const SC = diffOf(this.diff).S; if (SC?.timer) { if (this.wave < (SC.wave || 99) && this.tick % 20 === 0 && this.tick >= (SC.from + this.wave * SC.timer) * 1200) { const n = this.nearNest(); if (n) this.sendWave(n); } } else if (!this.atWar()) { this.pend = null; if (this.tick % 20 === 0) { this.nextWave = Math.max(this.nextWave, this.tick + WARWAIT * 60 * TPS); const m = this.raidNeed(); for (const n of this.nests) if (n.rage > m) n.rage = m; } } else if (this.pend) { if (this.tick >= this.pend.t) { const n = this.nests.find(n => n.x === this.pend.x && n.y === this.pend.y); this.pend = null; if (n) this.sendWave(n); } }
    else if (this.tick % 20 === 0 && this.tick >= this.nextWave) { const need = this.raidNeed(); let b = null; for (const n of this.nests) if (n.rage >= need && !n.young && (!b || n.rage > b.rage)) b = n; if (b) { const A = this.allOutAt(this.wave + 1); this.pend = { x: b.x, y: b.y, t: this.tick + (A ? ALL.warn : 40) * TPS, all: A }; this.events.push({ t: 'warn', x: b.x, y: b.y, all: A }); } }
    if (this.tick % 500 === 0 && this.atWar()) for (const n of this.nests) if (n.near && this.foes.filter(f => Math.hypot(f.x - n.x, f.y - n.y) < 20).length < 5) for (let i = 0; i < 2; i++) this.spawn(this.wave > 4 && i ? 'ram' : 'scout', n.x + this.rand() * 6 - 3, n.y + 2); // 군락 가까이 지으면 바로 덤빈다
    if (this.tick % 20 === 0) for (const id of this.hurt) { const e = this.ents.get(id); if (!e) { this.hurt.delete(id); continue; } if (this.tick - e.ht > 300) { const m = BUILD[e.type].hp; e.hp = Math.min(m, e.hp + m * .02 * this.fx.mend); if (e.hp >= m) this.hurt.delete(id); } }
    if (this.tick % 20 === 0) { for (const n of this.nests) if (n.young) { n.hp += 700 / 300; if (n.hp >= 900) { n.hp = 900; delete n.young; this.rev++; } } const D = diffOf(this.diff); if (D.grab) { this.nextGrab ||= Math.max(this.tick, D.calm * 60 * TPS) + D.grab * 60 * TPS; if (this.tick >= this.nextGrab) { this.nextGrab = this.tick + D.grab * 60 * TPS; this.settle(); } } }
    const h = this.hub; if (h.gc > 0) h.gc--; else if (this.prey().length) { const f = this.nearFoe(h.x + 1.5, h.y + 1.5, this.rangeOf('hub')) || this.lobber(h); /* 사정거리 밖에서 본부를 쏘는 포자종에게는 맞받아 쏜다 */ if (f) { this.hit(f, (5 + this.level * 1.5) * this.bonus.dmg * this.fx.hubd); h.gc = 8; h.aim = Math.atan2(f.x - h.x - 1.5, f.y - h.y - 1.5); h.ft = this.tick; } }
    for (const f of this.foes) this.stepFoe(f);
    if (this.foes.some(f => f.hp <= 0)) this.foes = this.foes.filter(f => f.hp > 0);
  }
  nearFoe(x, y, R) { let b = null, bd = R * R; for (const f of this.prey()) { if (f.hp <= 0) continue; const d = (f.x - x) ** 2 + (f.y - y) ** 2; if (d < bd) { bd = d; b = f; } } return b; }
  aimFoe(x, y, R) { let b = null, bd = 1e9; for (const f of this.prey()) { if (f.hp <= 0) continue; const d = Math.hypot(f.x - x, f.y - y); if (d >= R) continue; const s = d - (ENEMY[f.t]?.heal ? 5 : ENEMY[f.t]?.boom ? 3 : 0) + (f.rt ? 9 : 0); if (s < bd) { bd = s; b = f; } } return b; } // 포탑은 치유종과 폭발종을 먼저, 달아나는 적은 나중에 쏜다
  hit(f, d) { if (f.hp <= 0) return; if (this._tur && !f.df && ENEMY[f.t].arm) d *= ENEMY[f.t].arm; if (this.fx.last && this.hub.hp < BUILD.hub.hp * .6) d *= 2; if (this.fx.scar && f.hp < .3 * (f.mh || ENEMY[f.t]?.hp || 0)) d *= 1 + this.fx.scar; f.hp -= d; f.ht = this.tick; if (f.pk) { if (f.hp <= 0) this.hunted(f); else if (!(f.mad > this.tick)) this.provoke(f, this.nearB(f.x, f.y, 14)); } if (f.hp <= 0) this.fell(f); if (f.hp <= 0) this.add1('kill'); if (f.hp <= 0 && f.t === 'queen') { this.add1('queen'); this.medal += 2; this.events.push({ t: 'queen' }); } if (f.hp <= 0) this.events.push({ t: 'kill', x: f.x, y: f.y, k: f.t }); }
  fell(f) { if (!f.df) this.lastAct(f); const x = this.fx; if (x.head && !f.df && !this.ar) this.won += x.head; if (x.loot) { this.stock.iron += 2 * x.loot; this.stock.copper += x.loot; } if (x.boom && this.lucky(x.boom)) { this.events.push({ t: 'blast', x: f.x, y: f.y }); for (const o of this.prey()) if (o !== f && o.hp > 0 && Math.hypot(o.x - f.x, o.y - f.y) < 2.6) this.hit(o, 40 * this.bonus.dmg); } } // 쓰러진 적에게서 생기는 일
  stepTurret(e) {
    if (this.bonus.feed && e.nb.length && (this.tick + e.id) % 8 === 0) { const sum = q => (q.inv.ammo || 0) + (q.inv.ammo2 || 0), a = sum(e); if (a > 1) { let b = null, m = a - 1; for (const o of e.nb) { const v = sum(o); if (v < m && o.hp > 0) { m = v; b = o; } } if (b) { const k = e.inv.ammo2 > 0 ? 'ammo2' : 'ammo'; e.inv[k]--; b.inv[k] = (b.inv[k] || 0) + 1; } } } // 포탑끼리 탄약 나눔
    e.st = e.rd > 0 || e.inv.ammo > 0 || e.inv.ammo2 > 0 ? 'ready' : 'noammo'; if (e.cd > 0) { e.cd--; return; } if (e.st === 'noammo') return;
    const cx = e.x + 1, cy = e.y + 1, R = this.rangeOf('turret'); let f = this.prey().length ? this.aimFoe(cx, cy, R) : null, nest = null;
    if (!f && (this.tick + e.id) % 10 === 0 || e.nest) nest = !f && this.nests.find(n => Math.hypot(n.x + .5 - cx, n.y + .5 - cy) < R + 1); e.nest = !!nest; if (!f && !nest) { e.cd = 3; return; }
    if (e.rd <= 0) { const k = e.inv.ammo2 > 0 ? 'ammo2' : 'ammo'; if (!this.lucky(this.fx.mag)) { const q = this.fx.hot ? Math.min(2, e.inv[k]) : 1; e.inv[k] -= q; this.use(k, q); } e.rd = 12; e.ap = k === 'ammo2' ? 1 : 0; } e.rd--; const t = f || nest, d = 6 * this.bonus.dmg * this.towX() * (1 + this.wide('guard')) * (e.ap ? 1.8 : 1) * (this.fx.hot ? 1.5 : 1); e.aim = Math.atan2(t.x - cx, t.y - cy); e.ft = this.tick; e.fd = Math.hypot(t.x - cx, t.y - cy); e.cd = this.fx.gat ? 3 : 4;
    if (f) { this.hit(f, d); if (this.fx.pierce) { let n = this.fx.pierce; for (const o of this.prey()) if (o !== f && o.hp > 0 && (o.x - f.x) ** 2 + (o.y - f.y) ** 2 < 9) { this.hit(o, d / 2); if (!--n) break; } } } else { if (this.tick % 120 < 5) this.spawn(this.wave > 4 ? 'ram' : 'scout', nest.x + this.rand() * 4 - 2, nest.y + 2); this.hurtNest(nest, d); }
  }
  bite(f, E) {
    if ((this.tick + f.id) % 6 === 0 || f.tg) { // 바로 옆 건물을 공격
      let g = f.tg && this.ents.get(f.tg); if (!g && E.range && (this.tick + f.id) % 6 === 0) { f.tg = 0; const R = E.range, X = Math.floor(f.x), Y = Math.floor(f.y); let bd = R * R + 1; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const q = x * x + y * y; if (q >= bd) continue; const o = this.at(X + x, Y + y); if (o) { bd = q; g = o; } } if (g) f.tg = g.id; } else if (!g) { f.tg = 0; for (let y = -1; y <= 1 && !g; y++) for (let x = -1; x <= 1 && !g; x++) g = this.at(Math.floor(f.x) + x, Math.floor(f.y) + y); if (g) f.tg = g.id; }
      if (g) { const s = BUILD[g.type].s / 2; f.a = Math.atan2(g.x + s - f.x, g.y + s - f.y); if (f.cd <= 0) { if (E.boom) { this.pop(f, 1); return true; } f.cd = E.range ? 36 : 20; f.bt = this.tick; this.damage(g, f.dm || E.dmg); if (this.fx.thorn) this.hit(f, this.fx.thorn * this.bonus.dmg); } return true; }
    } return false;
  }
  walk(f, tx, ty, v) {
    const d = Math.hypot(tx - f.x, ty - f.y) || 1, V = v * (this.fx.slow && this.tick - (f.ht ?? -99) < 20 ? 1 - this.fx.slow : 1) * (f.cl > this.tick ? 1 - CHILL : 1), vx = (tx - f.x) / d * V, vy = (ty - f.y) / d * V, ok = (x, y) => !this.land[(y | 0) * W + (x | 0)]; f.a = Math.atan2(vx, vy);
    if (f.sk > 40 || ok(f.x + vx, f.y + vy) || !ok(f.x, f.y)) { f.x += vx; f.y += vy; if (f.sk > 0 && ok(f.x, f.y)) f.sk--; } else { f.sk += 2; if (ok(f.x + Math.sign(vx) * v, f.y)) f.x += Math.sign(vx) * v; else if (ok(f.x, f.y + Math.sign(vy) * v)) f.y += Math.sign(vy) * v; }
    f.x = Math.max(1, Math.min(W - 2, f.x)); f.y = Math.max(1, Math.min(H - 2, f.y));
  }
  damage(e, d) { if (this.sup.fx.length && this.supShield(e)) return; d *= this.fx.bhp; if (this.hz.cur && this.saveHub(e, d)) return; if (e === this.hub && this.hubHold(e, d)) return; const by = this._by; if (by && e === this.hub) { const q = BUILD.hub.hp * MERCY.hub; if (Math.floor(e.hp / q) !== Math.floor((e.hp - d) / q)) this.mercy(by, e); } e.hp -= d; e.ht = this.tick; this.hurt.add(e.id); if (e.hp > 0) return; if (this.fx.phoenix && e !== this.hub && this.lucky(this.fx.phoenix)) { e.hp = BUILD[e.type].hp / 2; return; } this.add1('lostB'); if (by && e !== this.hub) this.mercy(by, e); this.noteLost(e); this.events.push({ t: 'lost', type: e.type, x: e.x, y: e.y }); if (e === this.hub) { e.hp = 0; this.lost = true; this.events.push({ t: 'over' }); } else this.remove(e.id, true, true); }
  loadAmmo(id) { const e = this.ents.get(id); if (e?.type === 'cannon') { const n = Math.min(6 - (e.inv.shell || 0), this.stock.shell); this.stock.shell -= n; e.inv.shell = (e.inv.shell || 0) + n; return n; } if (e?.type !== 'turret') return 0; let t = 0; for (const k of ['ammo2', 'ammo']) { const n = Math.min(12 - (e.inv[k] || 0), this.stock[k]); if (n > 0) { this.stock[k] -= n; e.inv[k] = (e.inv[k] || 0) + n; t += n; } } return t; }
  // 창고에 모은 시편을 지금 연구에 쓰는 만큼 기술 연구소에 넣는다. 종류마다 열두 개까지
  loadLab(id) { const e = this.ents.get(id), T = this.tech && TECHS[this.tech], L = []; if (e?.type !== 'lab' || !T) return { n: 0, L, err: 'tech' }; let lack = null, t = 0; for (const k of T.need) { const room = 12 - (e.inv[k] || 0), n = Math.min(room, Math.floor(this.stock[k])); if (n > 0) { this.stock[k] -= n; e.inv[k] = (e.inv[k] || 0) + n; L.push([k, n]); t += n; } else if (room > 0) lack ||= k; } return t ? { n: t, L } : lack ? { n: 0, L, k: lack } : { n: 0, L, err: 'full' }; }
  mineTicks(e) { return TPS * 4.4 / (1 + e.ore.n * .5) ; } // 4칸 모두 자원이면 분당 약 41개
  stepCraft(e) {
    if (!e.recipe) { e.busy = false; e.st = 'norecipe'; return; } if (!e.net?.sup) { e.busy = false; e.st = 'nopower'; return; }
    const r = RECIPES[e.recipe];
    if (r.fi) for (const k of r.fi) { const w = r.in[k] * 2 - (e.inv[k] || 0); if (w > 0) e.inv[k] = (e.inv[k] || 0) + this.takeFl(e, k, Math.min(w, 2)); } if (r.fo) for (const k of r.fo) if (e.outv[k] > 0) e.outv[k] -= this.putFl(e, k, Math.min(e.outv[k], 2));
    if (!e.busy) {
      if (e.hd) { e.st = 'held'; return; } if (e.ld) e.busy = true; /* 정전이나 고장으로 멈췄다면 넣어 둔 재료로 이어서 만든다 */ else { for (const k in r.out) if ((e.outv[k] || 0) >= Math.max(6, r.out[k] * 2)) { e.st = 'full'; return; }
      for (const k in r.in) if ((e.inv[k] || 0) < r.in[k]) { e.st = 'wait'; return; }
      for (const k in r.in) { e.inv[k] -= r.in[k]; this.use(k, r.in[k]); } e.busy = true; e.ld = 1; }
    }
    e.st = e.net.eff < 1 ? 'low' : 'run'; e.prog += this.speed(e) * e.net.eff;
    if (e.prog >= r.t * TPS) { e.prog -= r.t * TPS; e.busy = false; delete e.ld; for (const k in r.out) { e.outv[k] = (e.outv[k] || 0) + r.out[k]; this.count(k, r.out[k]); } if (this.lucky(this.fx.crit + (this.fx.samp && Object.keys(r.out)[0].startsWith('s_') ? this.fx.samp : 0))) for (const k in r.out) { e.outv[k] += r.out[k]; this.count(k, r.out[k]); } const pr = this.modOf(e).pr + this.bfOf(e, 'twin'); if (pr && (e.bn = (e.bn || 0) + pr) >= 1) { e.bn--; for (const k in r.out) { e.outv[k] += r.out[k]; this.count(k, r.out[k]); } } }
  }
  stepArm(e) { const HALF = this.half(e), R = BUILD[e.type].reach1; // ph: 0 집기 대기, 1..HALF 옮기는 중, HALF 놓기 대기, 이후 돌아오기
    if (e.ph > 0 && e.ph < HALF) { e.ph++; return; }
    if (e.ph > HALF) { e.ph = e.ph >= HALF * 2 ? 0 : e.ph + 1; return; }
    const d = e.dir, dst = this.at(e.x + DX[d] * R, e.y + DY[d] * R);
    if (e.ph === HALF) {
      if (!dst) return; let ok; let m = Math.min(this.slotN(), e.n || 1);
      if (isBelt(dst.type)) ok = m = this.dropMid(dst, e.k, m); else if (this.pour(e, dst)) return; else ok = this.push(e.x + DX[d] * (R - 1), e.y + DY[d] * (R - 1), d, e.k, -1, 15, m);
      if (ok) { if (e.n > m) e.n -= m; else { e.k = null; e.n = 1; e.ph++; } } return;
    }
    if (e.hd) return; const src = this.at(e.x - DX[d] * R, e.y - DY[d] * R); if (!src || !dst) return;
    const ok = k => isBelt(dst.type) || (kind(dst.type) === 'split' && inAt(dst, d)) || dst.type === 'cross' || (dst.type === 'under' && dst.mode === 'in' && dst.dir === d) || this.accepts(dst, k), F = e.flt; let k = null;
    if (isBelt(src.type)) { const i = src.items.findIndex(i => i.p >= 70 && (!F || i.k === F) && ok(i.k)); if (i >= 0) { const it = src.items.splice(i, 1)[0]; k = it.k; e.n = it.n || 1; for (let j = 0, c = this.slotN(); j < src.items.length && e.n < c; j++) { const o = src.items[j]; if (o.k === k && e.n + (o.n || 1) <= c) { e.n += o.n || 1; src.items.splice(j--, 1); } } } } // 덜 찬 채로 오면 같은 칸의 같은 물건까지 모아 든다
    else { const box = kind(src.type) === 'chest' || src.type === 'pad' || src.sm === 'drop', v = src.outv || (box ? src.inv : null); if (v) for (const i in v) if (v[i] > 0 && (!F || i === F) && !ITEMS[i].fl && ok(i)) { e.n = Math.min(v[i], Math.max(this.bonus.stack, this.bonus.pair ? 2 : 1) + this.fx.grip); v[i] -= e.n; if (box && !v[i]) delete v[i]; k = i; break; } }
    if (k) { e.k = k; e.ph = 1; }
  }
  // 든 재료를 설비와 연구소에 한꺼번에 놓는다. 하나씩 놓다가 가득 차면 팔이 막혀, 그 팔이 가져와야 할 다른 재료까지 영영 못 온다. 제조 항목이 바뀌어 쓸모없어진 재료는 본부로 돌려준다
  pour(e, dst) { const k = e.k, t = kind(dst.type); if (t !== 'craft' && t !== 'lab') return false; const q = t === 'lab' ? ITEMS[k].lab && 2 : dst.recipe && RECIPES[dst.recipe].in[k]; if (q) { if ((dst.inv[k] || 0) >= (q * 2 + 2) * 2) return false; dst.inv[k] = (dst.inv[k] || 0) + (e.n || 1); } else if (t === 'craft' && dst.recipe) this.stock[k] += e.n || 1; else return false; e.k = null; e.n = 1; e.ph++; return true; }
  // 팔이 컨베이어 가운데에 놓는다. 지나가는 같은 물건이 덜 찼으면 그 위에 얹고, 아니면 빈 자리에 놓는다. 놓은 수를 돌려준다
  dropMid(b, k, n = 1) { const P = 120, c = this.slotN(); if (c > 1) for (const o of b.items) { const v = o.n || 1; if (o.k === k && v < c && Math.abs(o.p - P) <= GAP) { const a = Math.min(n, c - v); o.n = v + a; return a; } } let i = 0; while (i < b.items.length && b.items[i].p > P) i++; const lo = Math.max(P - 60, i < b.items.length ? b.items[i].p + GAP : 0), hi = Math.min(P + 60, i > 0 ? b.items[i - 1].p - GAP : LEN), p = Math.max(lo, Math.min(hi, P)); if (lo > hi) return false; /* 가운데가 아니어도 앞뒤 사이에 들어갈 틈이 있으면 놓는다 */ b.items.splice(i, 0, n > 1 ? { k, p, o: p, f: -1, n } : { k, p, o: p, f: -1 }); return n; }
  stepSplit(e) {
    if (!e.q.length) return;
    if (e.type === 'mrg') { if (this.presses(e)) return this.stepPress(e); if (e.to.length && this.push(e.x, e.y, e.dir, pb(e.q[0]), -1, 15, pn(e.q[0]))) e.q.shift(); return; } const k = pb(e.q[0]), m = pn(e.q[0]), F = e.flt, one = m > 1 && !this.bundles(e), pr = e.pri != null && e.pri >= 0; // 거르기: 고른 물건은 정한 쪽으로만, 나머지는 다른 쪽으로만. 우선 방향은 먼저 시도한다
    for (let i = pr ? -1 : 0; i < 4; i++) { const d = i < 0 ? e.pri : (e.rr + i) % 4; if (F && e.fdir != null && (k === F) !== (d === e.fdir)) continue; if (!e.to.includes(d)) continue; if (this.push(e.x, e.y, d, k, -1, 15, one ? 1 : m)) { if (one) e.q[0] = pk(k, m - 1); else e.q.shift(); if (i >= 0 && k !== F) e.rr = (d + 1) % 4; return; } }
  }

  // 이어진 자원 칸을 하나의 광맥으로 묶는다 (이름표용)
  patches() {
    if (this._pt) return this._pt; const seen = new Uint8Array(W * H), out = [];
    for (let s = 0; s < W * H; s++) { const k = this.ore[s]; if (!k || seen[s]) continue; const t = [s]; seen[s] = 1; let x0 = W, x1 = 0, y0 = H, y1 = 0; for (let i = 0; i < t.length; i++) { const j = t[i], x = j % W, y = j / W | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; for (const n of [j - 1, j + 1, j - W, j + W, j - W - 1, j - W + 1, j + W - 1, j + W + 1]) if (this.ore[n] === k && !seen[n]) { seen[n] = 1; t.push(n); } } if (t.length > 3) out.push({ k: oreItem(k), ...(isRich(k) ? { rich: 1 } : {}), t, x0, x1: x1 + 1, y0, y1: y1 + 1 }); }
    return this._pt = out;
  }
  // 같은 줄로 이어진 컨베이어 (한 번에 철거용)
  // 실제로 이어진 한 줄. 결합기, 분배기, 교차로에서 끝난다
  lineOf(e) { if (this.dirty || this.late) this.rebuild(); const got = [e.id], on = new Set(got); for (let b = e; ;) { const p = b.in >= 0 && this.at(b.x + DX[b.in], b.y + DY[b.in]); if (!p || !isBelt(p.type) || on.has(p.id)) break; on.add(p.id); got.unshift(p.id); b = p; } for (let b = e; ;) { const n = this.at(b.x + DX[b.dir], b.y + DY[b.dir]); if (!n || !isBelt(n.type) || n.in !== (b.dir + 2) % 4 || on.has(n.id)) break; on.add(n.id); got.push(n.id); b = n; } return got; }

  // ---- 저장 ----
  save() {
    if (this.dirty || this.late) this.rebuild(); this.syncStores();
    const ents = [...this.ents.values()].map(e => { const o = { ...e }; for (const k of ['net', 'w', 'curve', 'load', 'on', 'hit', 'st', 'pair', 'aim', 'ft', 'fd', 'nest', '_s', '_a', '_g', 'fnet', 'fns', 'up', 'arc', 'rate', 'nb', '_m', '_dm', '_dk', 'wn', 'bc', '_t', 'inc', 'to', 'in', 'hi']) delete o[k]; if (o.items) o.items = o.items.map(i => i.n > 1 ? [i.k, i.p, i.f, i.n] : [i.k, i.p, i.f]); return o; });
    const { seed, diff, tick, nextId, stock, made, level, given, over, shells, cpu, nextBrk, lastBk, choice, finds, hist, histU, mh, ph, nests, foes, wave, nextWave, pend, emit, rc, tech, tp, hand, handP, lost, rep, nextGrab, carts, orders, fly, region, other, ship, expH, expR, impA, medal, won, perk, mis, cnt, con, nextCon, lastCon, scen, scenT, over2, fight, calmed, trait, picks, deal, dealN, mv, wild, nextWild, kits, handF } = this;
    return { v: SAVE_VERSION, mj: 1, ...(this.awOff ? { awOff: 1 } : {}), wv0: this.wv0, drillOff: this.drillOff, buffs: this.buffs, arc: this.arc, hz: this.hz, vt: this.vt, mech: this.packMech(), mids: this.packMids(), sup: this.packSup(), aids: this.aids.map(m => { const { up, q, mh, ...o } = this.packMech(m); return o; }), who: this.who, ctr: this.ctr, tx: this.tx, works: this.works.map(w => ({ ...w })), wd: this.packWood(), diary: this.diary, handF, sm: this.sm, kick: this.kick, mv, wild: wild.map(({ rx, ry, ra, ...f }) => f), nextWild, kits, seed, diff, region, other, ship, expH, expR, impA, medal, won, perk, mis, cnt, con, nextCon, lastCon, scen, scenT, over2, fight, calmed, trait, picks, deal, dealN, rep, nextGrab, carts: carts.map(({ rx, ry, ra, tr, n0, ar, o, _s, _l, ...c }) => c), orders, fly, nests, foes, wave, nextWave, pend, emit, rc, pol: [...this.pol].flatMap((v, i) => v ? [i, v] : []), tech, tp, hand, handP, lost, techs: [...this.techs], used: [...this.used].flatMap(t => [t, this.amt[t]]), tick, nextId, stock, made, level, given, over, shells, cpu, nextBrk, lastBk, choice, finds, hist, histU, mh, ph, builds: [...this.builds], recipes: [...this.recipes], ents };
  }
  static load(raw) {
    const d = migrate(raw), s = new this(d.seed, d.diff, d.region, d.mv || 1); for (const t of d.techs) if (TECHS[t]?.ore) s.expose(TECHS[t].ore); s.ents.clear(); s.grid.fill(0); for (let i = 0; i < d.used.length; i += 2) { s.amt[d.used[i]] = d.used[i + 1]; s.used.add(d.used[i]); }
    for (const k of ['tick', 'made', 'level', 'given', 'over', 'shells', 'cpu', 'nextBrk', 'lastBk', 'choice', 'finds', 'hist', 'histU', 'mh', 'ph', 'nests', 'foes', 'wave', 'wv0', 'nextWave', 'pend', 'emit', 'rc', 'tech', 'tp', 'hand', 'handP', 'lost', 'rep', 'nextGrab', 'carts', 'orders', 'fly', 'other', 'ship', 'expH', 'expR', 'impA', 'medal', 'perk', 'mis', 'cnt', 'con', 'nextCon', 'lastCon', 'scen', 'scenT', 'over2', 'fight', 'calmed', 'trait', 'picks', 'deal', 'dealN', 'wild', 'nextWild', 'kits']) s[k] = d[k]; s.won = d.won || 0; if (d.tx) s.tx = { ...d.tx, ban: [...d.tx.ban] }; else s.tx.rk = Math.max(0, Math.min(6, Math.floor(Math.sqrt((d.mech?.k || 0) / 10))) - 3); /* 1.21 저장: 이미 오른 숙련도의 몫은 세 번까지 */ if (d.drillOff) s.drillOff = 1; if (d.sm) s.sm = d.sm; if (d.awOff) s.awOff = 1; if (d.kick) s.kick = d.kick; s.handF = d.handF || {}; s.diary = d.diary || null; s.buffs = d.buffs || []; s.arc = { ...s.arc, ...d.arc }; s.hz = { ...s.hz, ...d.hz }; s.vt = { ...s.vt, ...d.vt }; s.mech = d.mech || null; if (s.mech) s.mech.q ||= []; s.works = d.works || []; s.unpackWood(d.wd); s.orders = s.orders.filter(o => BUILD[o.type]);
    for (const k in d.stock) if (ITEMS[k]) s.stock[k] = d.stock[k];
    s.builds = new Set([...START.builds, ...d.builds]); s.recipes = new Set(d.recipes);
    for (const o of d.ents) { if (!BUILD[o.type]) continue; const x = structuredClone(o); if (x.items) x.items = x.items.map(([k, p, f, n]) => n > 1 ? { k, p, o: p, f, n } : { k, p, o: p, f }); s.add(o.type, o.x, o.y, o.dir, x); }
    for (let i = 0; i < d.pol.length; i += 2) s.pol[d.pol[i]] = d.pol[i + 1];
    for (const e of s.ents.values()) { if (kind(e.type) === 'miner') e.ore = s.oreUnder(e.x, e.y, e.type); if (e.type === 'hub') s.hub = e; if (e.hp < BUILD[e.type].hp) s.hurt.add(e.id); if (e.bf) s.bfs.add(e.id); } s.bfSum(); s.reapply(d.techs); for (let i = 0; i < Math.min(s.level, MILESTONES.length); i++) { MILESTONES[i].builds.forEach(b => s.builds.add(b)); MILESTONES[i].recipes.forEach(r => s.recipes.add(r)); }
    for (const e of s.ents.values()) if (e.type === 'mrg') delete e.lo; s.nextId = d.nextId; if (!d.mj) s.joinFix(); for (const e of s.ents.values()) if (e.type === 'split') s.modern(e); if (s.bonus.quad) for (const e of s.ents.values()) delete e.lo; s.nextId = d.nextId; s.rebuild(); s.ocs = 1; s.lateCap(); s.fortAll(true); s.loadMids(d); s.loadSup(d); return s;
  }
}
for (const k in More) if (k in Sim.prototype) throw new Error('이름 겹침: ' + k);
Object.assign(Sim.prototype, More); for (const M of [Util, Breed, GunX]) { for (const k in M) if (k in Sim.prototype) throw new Error('이름 겹침: ' + k); Object.assign(Sim.prototype, M); } for (const k in Care) if (k in Sim.prototype) throw new Error('이름 겹침: ' + k); Object.assign(Sim.prototype, Care); for (const k in Traits) if (k in Sim.prototype) throw new Error('이름 겹침: ' + k); Object.assign(Sim.prototype, Traits); for (const k in Tiers) if (k in Sim.prototype) throw new Error('이름 겹침: ' + k); Object.assign(Sim.prototype, Tiers); for (const k in Field) if (k in Sim.prototype) throw new Error('이름 겹침: ' + k); Object.assign(Sim.prototype, Field); for (const M of [Buffs, Mech, Hangar, War, Horde, Trade, Capital, Late, Mids, Tactic, Assault, Bundle, Support, Kick]) { for (const k in M) if (k in Sim.prototype) throw new Error('이름 겹침: ' + k); Object.assign(Sim.prototype, M); }
// 저장 형식이 바뀌면 여기에 v1 -> v2 변환을 추가한다.
export function migrate(d) { if (!d || typeof d !== 'object' || !d.ents) throw new Error('저장 데이터가 아닙니다'); if (d.v < 2) throw new Error('0.1 버전의 저장은 재료 체계가 달라 불러올 수 없습니다'); if (d.v > SAVE_VERSION) throw new Error('더 새로운 버전의 저장입니다');
  if (d.v === 2) d = { ...d, v: 3, pol: [], pend: null, emit: 0, nextWave: Math.max(d.nextWave, d.tick + 6000), nests: d.nests.map(n => ({ ...n, rage: 0 })) }; // 0.2 저장: 공해 0에서 시작
  if (d.v === 3) d = { ...d, v: 4, histU: [], mh: [], ph: [] }; // 0.3 저장: 통계는 새로 쌓는다
  if (d.v === 4) d = { ...d, v: 5, rep: {}, nextGrab: 0 }; // 0.5 저장: 군락 확장은 지금부터 센다
  if (d.v === 5) d = { ...d, v: 6, carts: [], orders: [], fly: [] }; // 0.6 저장
  if (d.v === 6) { const c = W / 2; let b = null, bd = 0; const nests = d.nests.map(n => ({ ...n })); for (const n of nests) { const q = Math.hypot(n.x - c, n.y - c); if (!n.young && q > bd) { bd = q; b = n; } } if (b) { b.big = 1; b.hp *= NEST.big / NEST.hp; } d = { ...d, v: 7, nests, region: 0, other: null, ship: [], expH: [], expR: {}, impA: {}, medal: 0, perk: {}, mis: {}, cnt: { held: d.wave, find: Math.max(0, 40 - d.finds.length) }, con: null, nextCon: 0, scen: null, fight: null, calmed: 0 }; } // 0.7 저장: 가장 먼 군락이 모군락이 되고, 임무는 지금까지 한 일을 인정한다
  if (d.v === 7) { let n = d.shards || 0; const fix = L => L.map(o => { const { clock, sh, ...e } = o; if (sh) if (canOver(e.type)) e.oc = Math.min(sh, OVER.max); else n += sh; return e; }), strip = L => (L || []).map(({ clock, ...o }) => o); // 1.0 저장: 조율 모듈이 CPU가 된다. 끼운 모듈은 그대로 오버클럭 단계가 된다
    const ents = fix(d.ents), other = d.other && { ...d.other, ents: fix(d.other.ents), orders: strip(d.other.orders), nextBrk: 0 }; n += pastCpu(d); const { shards, ...r } = d; d = { ...r, v: 8, ents, other, orders: strip(d.orders), cpu: n, nextBrk: 0, lastBk: -1 }; }
  if (d.v === 8) d = { ...d, v: 9 }; // 1.2 저장: 사방 분배기는 불러온 뒤 modern()이 바꾼다
  if (d.v === 9) { const f = L => armsOut(L, d.techs || []); d = { ...d, v: 10, ents: f(d.ents), other: d.other && { ...d.other, ents: f(d.other.ents) }, trait: {}, picks: d.diff.startsWith('free') ? [] : owedTraits(d.level), deal: null, dealN: 0 }; } // 1.2 저장: 터미널과 드론 기지의 출구 칸에 로봇팔을 놓는다
  if (d.v === 10) d = to11(d);
  if (d.v === 11) d = { ...d, v: 12 }; // 1.9 저장: 옆에서 합쳐지던 칸은 불러온 뒤 joinFix()가 결합기로 바꾼다. 돈은 0에서 시작
  if (d.v === 12) d = { ...d, v: 13 }; // 1.19 저장: 컨베이어 물건에 겹친 개수가 붙을 수 있다. 예전 물건은 모두 한 개
  return d;
}
// 내리는 터미널과 기지는 이제 로봇팔로만 꺼낸다. 출구에서 곧게 이어지던 컨베이어의 첫 칸을 로봇팔로 바꾼다
function armsOut(L, techs) { const at = new Map(L.map(e => [e.x + ',' + e.y, e])), type = techs.includes('fast') ? 'arm_fast' : 'arm', out = new Map(); for (const e of L) { for (const f of e.fl || []) { f.l ??= 20; f.u ??= f.b - f.l; f.w ??= f.n; } if (e.sm !== 'drop') continue; const [x, y] = minerOut(e), b = at.get(x + ',' + y); if (b && BUILD[b.type]?.k === 'belt' && b.dir === e.dir && at.get((x + DX[e.dir]) + ',' + (y + DY[e.dir]))) out.set(b, { id: b.id, type, x, y, dir: b.dir, hp: BUILD[type].hp, ph: 0, k: null, n: 1 }); } return L.map(e => out.get(e) || e); }
// 사용량이 공급량을 넘은 비율 -> 생산·제조 효율. 10%, 20%, 30%, 40%를 넘을 때마다 20%씩 떨어지고 50%를 넘으면 10%만 남는다
export function shortEff(over) { const n = Math.max(0, Math.ceil(over * 10 - 1e-9) - 1); return n >= 5 ? .1 : 1 - n * .2; }
// 분배기는 뒤로 받아 세 쪽으로, 결합기는 세 쪽에서 받아 앞으로 보낸다. d는 물건이 움직이는 방향
// lo는 티어 2의 기본형 분배기: 좌우로만 내보낸다. 결합기는 줄을 합치는 유일한 방법이라 처음부터 세 쪽에서 받는다
export function inAt(e, d) { return e.type === 'spl' ? d === e.dir : e.type === 'mrg' ? d !== (e.dir + 2) % 4 : true; }
export function outDirs(e) { return e.type === 'mrg' ? [e.dir] : [0, 1, 2, 3].filter(d => e.type !== 'spl' || (e.lo ? d % 2 !== e.dir % 2 : d !== (e.dir + 2) % 4)); }
export function minerOut(e) { if (BUILD[e.type]?.s === 3) return [[e.x + 1, e.y - 1], [e.x + 3, e.y + 1], [e.x + 1, e.y + 3], [e.x - 1, e.y + 1]][e.dir]; return [[e.x, e.y - 1], [e.x + 2, e.y], [e.x + 1, e.y + 2], [e.x - 1, e.y + 1]][e.dir]; }

// 손가락이 지나간 칸들 -> 흐름길 배치 계획
export function planBelt(sim, path) {
  const out = []; if (!path.length) return out;
  for (let i = 0; i < path.length; i++) {
    const [x, y] = path[i], n = path[i + 1], p = path[i - 1], dirOf = (a, b) => DX.findIndex((_, d) => a[0] + DX[d] === b[0] && a[1] + DY[d] === b[1]);
    const dIn = p ? dirOf(p, path[i]) : -1, dir = n ? dirOf(path[i], n) : dIn, e = sim.at(x, y);
    if (e && !isBelt(e.type)) { if (e.type === 'cross') continue; if (i === 0) continue; if (kind(e.type) === 'split' && e.type !== 'split' && n && inAt(e, dIn) && outDirs(e).includes(dir)) continue; /* 분배기와 결합기를 지나 계속 잇는다 */ break; } // 건물에 닿으면 앞 칸이 그 건물을 향한다
    if (e && p && !n && (e.dir + dIn) % 2 === 1 || e && p && !n && e.dir === (dIn + 2) % 4) break; // 다른 줄에 닿으며 끝나면 그 줄은 건드리지 않고 바로 앞에서 멈춘다. 합치려면 결합기가 있어야 한다
    if (e && n && p && dIn === dir && (e.dir + dir) % 2 === 1 && sim.builds.has('cross')) out.push({ type: 'cross', x, y, dir: 0 });
    else out.push({ x, y, dir: dir < 0 ? null : dir });
  }
  return out;
}
