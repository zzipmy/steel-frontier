// 1.10에서 더한 체계: 본부 창고의 물건을 팔아 돈을 벌고, 돈은 전투 기체 강화와 티어 승급에 쓴다. 컨베이어 등급 바꾸기도 여기 있다. sim.js가 Sim에 붙인다
import { BUILD, RECIPES, ITEMS, TIER } from './data.js';

// 한 개의 값(원). 재료를 가공할수록 재료 값의 합보다 비싸져, 높은 티어의 물건이 같은 설비 시간에 더 많은 돈이 된다
export const PRICE = {
  iron_ore: 2, copper_ore: 2, stone: 2, coal: 2, quartz: 2, titan_ore: 6, tar: 2, // 원광
  iron: 5, copper: 5, brick: 5, bolt: 3, wire: 3, ammo: 14, // 티어 1
  glass: 5, s_mat: 18, bearing: 11, motor: 60, s_mec: 42, // 티어 2
  board: 30, concrete: 7, steel: 17, frame: 100, servo: 115, s_ele: 50, ammo2: 29, // 티어 3
  relay: 380, resin: 8, cell: 30, s_chem: 32, // 티어 4
  chip: 100, dock: 1250, shell: 130, m_speed: 380, m_save: 320, m_prod: 560, // 티어 4~5
  titan: 20, alloy: 38, s_deep: 46, rcore: 470, thorium: 90, rod: 350, gate: 3100, // 티어 5~6
};
export const LADDER = ['belt', 'belt2', 'belt3', 'belt4']; // 컨베이어 등급
export const TIER_PAY = [0, 800, 2500, 6000, 14000, 45000]; // 티어 1~6으로 올라갈 때 내는 돈
export const UP_PAY = [150, 300, 700, 1500, 3500]; // 전투 기체 강화 단계 묶음(0~2, 3~5, 6~9, 10~14, 15~)의 첫 단계 값. 묶음 안에서는 한 단계마다 30%씩 는다
// 1.23.1: 단계가 오를 때마다 앞의 값에 더 곱한다. 재료는 1.1배, 돈은 1.2배, 50단계부터는 더 가파르게. 전투 시뮬레이션은 따로 맞춘 값이라 빼 둔다
export const GROW = { at: 50, mat: [1.1, 1.15], won: [1.2, 1.3] }, growOf = (k, n) => GROW[k][0] ** Math.min(n, GROW.at) * GROW[k][1] ** Math.max(0, n - GROW.at);
export const BUNDLE = 10, sellRate = sec => sec < 5 ? 100 : sec < 10 ? 500 : 1000; // 누르면 10개, 꾹 누르면 초당 몇 개
export const won = n => Math.floor(n).toLocaleString('ko-KR') + '원';

export const Trade = {
  // ---- 판매와 돈 ----
  sell(k, n) { n = Math.min(Math.floor(n), Math.floor(this.stock[k] || 0)); if (!(n > 0) || !PRICE[k]) return { n: 0, won: 0 }; const w = Math.round(n * PRICE[k] * this.fx.price); this.stock[k] -= n; this.won += w; this.cnt.won = (this.cnt.won || 0) + w; return { n, won: w }; },
  // 지금 목표에 아직 내야 할 양. 꾹 눌러 팔 때는 여기서 한 번 멈춘다
  reserve(k) { return Math.max(0, (this.goal()?.need[k] || 0) - (this.given[k] || 0)); },
  // 다음 목표를 이루면 티어가 오르는 경우의 승급 비용. 도전 지도에서는 받지 않는다
  goalPay() { const i = TIER.findIndex(t => t.at === this.level + 1); return i > 0 && !this.D().S && !this.D().free ? Math.round(TIER_PAY[i] * this.fx.toll) : 0; },
  mechPay(n) { const i = n < 3 ? 0 : n < 6 ? 1 : n < 10 ? 2 : n < 15 ? 3 : 4; return Math.round(UP_PAY[i] * (1 + (n - [0, 3, 6, 10, 15][i]) * .3) * (this.ar ? 1 : growOf('won', n)) * this.fx.muc / 10) * 10; },

  // ---- 컨베이어 등급 ----
  beltNext(type, up) { const i = LADDER.indexOf(type); if (i < 0) return null; for (let j = i + (up ? 1 : -1); j >= 0 && j < LADDER.length; j += up ? 1 : -1) if (this.builds.has(LADDER[j])) return LADDER[j]; return null; },
  // 쓴 재료는 전부 돌려받고 새 등급의 값을 낸다. 재료가 모자라면 되는 데까지만 바꾼다. 흐르던 물건은 그대로다
  swapBelts(ids, type) {
    const was = []; let lack = null; if (!LADDER.includes(type) || !this.builds.has(type)) return { n: 0, was, err: '아직 개발되지 않았습니다' };
    for (const id of ids) { const e = this.ents.get(id); if (!e || !LADDER.includes(e.type) || e.type === type || e.brk || e.was) continue; this.pay(e.type, 1); const k = this.afford(type); if (k) { this.pay(e.type); lack = k; break; } this.pay(type); was.push({ belt: id, type: e.type }); e.hp = Math.max(1, Math.round(e.hp / BUILD[e.type].hp * BUILD[type].hp)); e.type = type; }
    if (was.length) { this.dirty = true; this.rev++; } return { n: was.length, was, lack }; },
  // 모두 바꾸는 데 드는 재료. 음수는 돌려받는 양
  swapCost(ids, type) { const c = {}; for (const id of ids) { const e = this.ents.get(id); if (!e || e.type === type || !LADDER.includes(e.type)) continue; for (const k in BUILD[type].cost) c[k] = (c[k] || 0) + BUILD[type].cost[k]; for (const k in BUILD[e.type].cost) c[k] = (c[k] || 0) - BUILD[e.type].cost[k]; } return c; },
};
