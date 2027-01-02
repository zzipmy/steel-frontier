// 1.29: 전투 기체의 격납고. 유형마다 강화를 따로 쌓고, 티어 3과 4에서 다른 유형을 하나씩 열어 2분에 바꿔 탄다. 쓰러지면 제작 재료의 절반을 저절로 내고 고친다. sim.js가 Sim에 붙인다
import { TPS } from './data.js'; import { MECH, CLS, mechSum } from './mech.js';
export const HANGAR = { slot: [0, 0, 1, 2, 3, 3, 3], swap: 120, near: 14, fix: .5 }; // slot = 티어마다 가질 수 있는 유형 수, swap = 바꾸는 시간(초), near = 본부에서 이 안이어야 바꾼다, fix = 수리에 드는 제작 재료의 비율
export const FIXCOST = Object.fromEntries(Object.entries(MECH.cost).map(([k, v]) => [k, Math.ceil(v * HANGAR.fix)]));
export const Hangar = {
  ownedCls() { const m = this.mech; return m ? m.own ||= m.c ? [m.c] : [] : []; },
  slotCls() { return HANGAR.slot[this.tier()] ?? 3; },
  nextCls() { const n = this.ownedCls().length; return HANGAR.slot.findIndex(s => s > n); }, // 다음 유형을 열 수 있는 티어. 모두 열었으면 -1
  upsOf(c) { const m = this.mech; return !m ? {} : c === m.c ? m.up : m.ups?.[c] || {}; },
  // 가장 많이 강화한 유형의 단계. 중형 기체는 새 유형으로 바꿔 타도 약해지지 않게 이것을 따른다
  topUp() { const m = this.mech; let b = m?.up || {}; for (const c in m?.ups || {}) if (c !== m.c && mechSum({ up: m.ups[c] }) > mechSum({ up: b })) b = m.ups[c]; return b; },
  openCls(c) { const m = this.mech, L = this.ownedCls(); if (!m || this.ar || !CLS[c] || !m.c) return { err: '지금은 개발할 수 없습니다' }; if (L.includes(c)) return { err: '이미 개발한 유형입니다' }; if (L.length >= this.slotCls()) return { err: `티어 ${this.nextCls()}에서 개발할 수 있습니다` }; for (const k in MECH.cost) if (this.stock[k] < MECH.cost[k]) return { err: '재료가 부족합니다' }; for (const k in MECH.cost) { this.stock[k] -= MECH.cost[k]; this.use(k, MECH.cost[k]); } L.push(c); (m.ups ||= {})[c] ||= {}; this.rev++; return { ok: 1 }; },
  homeFar(m = this.mech) { const [x, y] = this.mechHome(); return Math.hypot(m.x - x, m.y - y) > HANGAR.near; },
  // 유형 바꾸기. 멀리 있으면 본부로 돌아온 뒤 시작한다. 1.6의 유형 없는 기체는 한 번 무료로 1분
  refitMech(c) { const m = this.mech; if (!m || m.off || !CLS[c] || m.c === c) return { err: '지금은 바꿀 수 없습니다' }; if (!m.c) { m.own = [m.c = c]; m.o = null; m.sg = 0; m.rf = 1; m.off = this.tick + MECH.refit * TPS; this.rev++; return { ok: 1 }; }
    if (!this.ownedCls().includes(c)) return { err: '먼저 개발해야 하는 유형입니다' }; if (this.homeFar()) { this.order1(m, 'home'); m.sw = c; return { ok: 1, far: 1 }; } this.swapNow(c); return { ok: 1 }; },
  swapNow(c) { const m = this.mech; (m.ups ||= {})[m.c] = m.up; for (const q of m.q || []) q.c0 ||= m.c; m.up = m.ups[c] ||= {}; delete m.ups[c]; m.c = c; delete m.sw; delete m.h0; m.o = null; m.tg = null; m.sg = 0; m.rf = 1; m.off = this.tick + HANGAR.swap * TPS; this.rev++; this.events.push({ t: 'mechSwap', x: m.x, y: m.y, c }); },
  stepSwap(m) { if (!m.sw) return; if (!this.homeFar(m)) this.swapNow(m.sw); else if (m.o?.k !== 'home') delete m.sw; }, // 돌아오는 길에 다른 명령을 내리면 그만둔다
  // 쓰러진 기체: 재료가 모두 모일 때까지 기다렸다가 저절로 내고 고치기 시작한다. 멈추거나 무를 수 없다
  fixLack() { const o = {}; for (const k in FIXCOST) if (this.stock[k] < FIXCOST[k]) o[k] = FIXCOST[k] - Math.floor(this.stock[k]); return o; },
  fixTime(m) { return Math.round(Math.min(300, MECH.down + mechSum(m) * 3) * this.fx.mdn * TPS); },
  stepFix(m) { if (!m.rw) return false; m.off = this.tick + this.fixTime(m); for (const k in FIXCOST) if (this.stock[k] < FIXCOST[k]) return true; for (const k in FIXCOST) { this.stock[k] -= FIXCOST[k]; this.use(k, FIXCOST[k]); } delete m.rw; this.rev++; this.events.push({ t: 'mechFix' }); return true; },
};
