// 연습 지도: 모든 것이 열려 있고, 기능마다 작은 본보기 공장이 이미 돌아간다
import { ITEMS, BUILD, RECIPES, TECHS, MILESTONES } from './data.js'; import { Sim, W } from './sim.js';
export const SPOTS = [['본부', 0, 0], ['철 생산 줄', 17, -10], ['분배기와 결합기', 24, -9], ['도로 수송', -13, 3], ['석유화학과 발전', 39, -18], ['발전소 전시장', 33, 7], ['구리선 조립', -14, -12], ['방어선과 포대', 8, 17], ['드론 화물', -13, 25], ['신호탑과 재고 조건', 14, -11]];
export function practice(seed = 1) {
  const s = new Sim(seed, 'free'), c = W / 2; for (const b in BUILD) if (b !== 'hub' && !BUILD[b].junk) s.builds.add(b); for (const r in RECIPES) s.recipes.add(r); for (const t in TECHS) if (!TECHS[t].rep) s.applyTech(t, true); s.over = true; s.level = MILESTONES.length; s.cpu = 12; for (const k in ITEMS) if (!ITEMS[k].fl) s.stock[k] = 20000;
  const bad = [], P = (t, x, y, d = 0, r) => { const q = s.place(t, c + x, c + y, d); if (!q.id) { bad.push([t, x, y, q.err]); return {}; } if (r) s.setRecipe(q.id, r); return s.ents.get(q.id); }, L = (t, ...p) => { for (let i = 0; i + 1 < p.length; i++) { const [x, y] = p[i], [a, b] = p[i + 1], dx = Math.sign(a - x), dy = Math.sign(b - y), d = dy < 0 ? 0 : dx > 0 ? 1 : dy > 0 ? 2 : 3; for (let n = Math.max(Math.abs(a - x), Math.abs(b - y)), k = 0; k < n + (i + 2 === p.length ? 1 : 0); k++) if (!s.at(c + x + dx * k, c + y + dy * k)) P(t, x + dx * k, y + dy * k, d); } };
  // 전력
  for (const [x, y] of [[-6, -4], [-14, -4], [-29, -3], [-50, -3], [-70, -3], [-80, -4], [-16, -16], [8, -4], [21, -13], [36, -20], [39, -12], [7, 8], [3, 17], [14, 17], [-16, 24], [10, 1], [13, -13], [22, 17]]) P('pole2', x, y);
  // 철: 굴착기 -> 전기 용광로 -> 로봇팔 -> 본부
  P('miner', 16, -18, 2); L('belt', [17, -16], [17, -12]); P('furnace', 17, -11, 0, 'iron'); P('arm', 17, -9, 2); L('belt', [17, -8], [17, 0], [2, 0]); P('mrg', 17, -1, 2);
  // 철도: 먼 광산 -> 싣는 터미널 -> 내리는 터미널 -> 본부
  for (const [x, y, d] of [[-78, -6, 1], [-78, -3, 1], [-75, -5, 3], [-75, -2, 3]]) P('miner', x, y, d); L('belt', [-76, -6], [-76, 0], [-69, 0]); const a = P('station', -68, -1, 1); L('rail', [-67, 2], [-50, 2], [-50, 10], [-24, 10], [-24, 2], [-13, 2]); const b = P('station', -14, -1, 1); b.sm = 'drop'; for (const y of [-1, 0, 1]) P('arm_fast', -11, y, 1); L('belt2', [-10, -1], [-10, 0], [-2, 0]); P('belt2', -10, 1, 0); P('mrg', -10, 0, 1); s.rebuild(); for (let i = 0; i < 2; i++) s.addCart(a.id);
  // 분배기와 결합기: 굴착기 한 대의 광석을 전기 용광로 세 대로 나누고, 철괴 세 줄을 하나로 모아 본부로 보낸다
  P('miner2', 23, -19, 2); L('belt', [24, -16], [24, -13]); P('spl', 24, -12, 2); L('belt', [23, -12], [20, -12], [20, -11]); P('belt', 24, -11, 2); L('belt', [25, -12], [28, -12], [28, -11]);
  for (const x of [20, 24, 28]) { P('furnace', x, -10, 0, 'iron'); P('arm', x, -8, 2); } P('pole2', 26, -9);
  P('mrg', 24, -6, 2); L('belt', [20, -7], [20, -6], [23, -6]); P('belt', 24, -7, 2); L('belt', [28, -7], [28, -6], [25, -6]); L('belt', [24, -5], [24, -1], [18, -1]);
  // 석유화학과 복합 발전
  P('well', 32, -26); L('pipe', [35, -25], [37, -25]); P('chem', 38, -26, 0, 'refine'); P('arm', 39, -23, 2); P('chest', 39, -22); L('pipe', [41, -25], [42, -25]); P('tank', 43, -26); L('pipe', [44, -23], [44, -16]); P('cc', 40, -18); P('pump', 42, -12); L('pipe', [42, -13], [42, -14]);
  // 구리선
  P('miner', -20, -21, 2); L('belt', [-19, -19], [-19, -15]); P('furnace', -19, -14, 0, 'copper'); P('arm', -19, -12, 2); L('belt', [-19, -11], [-13, -11]); P('asm', -12, -12, 0, 'wire'); P('arm', -9, -11, 1); L('belt', [-8, -11], [-8, -1], [-2, -1]);
  // 방어선. 포대는 꺼 두었다가 직접 켜 본다
  P('lab', -8, 6); const g = P('cannon', 7, 12); g.inv = { shell: 6 }; g.off = 1; for (const x of [-2, 6, 10, 18]) P('turret', x, 20).inv = { ammo2: 12 }; P('arc', 2, 20); P('repair', 14, 20); L('wall', [-5, 24], [23, 24]);
  P('beam', 22, 20);
  // 드론: 굴착기 -> 싣는 기지 -> 하늘 -> 내리는 기지 -> 본부
  for (const [x, y, d] of [[-22, 20, 1], [-22, 23, 1], [-19, 21, 3], [-19, 24, 3]]) P('miner', x, y, d); L('belt', [-20, 20], [-20, 28], [-15, 28]); P('dport', -14, 27, 1); const dr = P('dport', 8, 4, 3); dr.sm = 'drop'; for (const y of [4, 5]) P('arm_fast', 7, y, 3); L('belt2', [6, 5], [6, 1], [2, 1]);
  // 신호탑은 옆 전기 용광로를 빠르게 하고, 구리선은 재고가 30,000개를 넘으면 스스로 멈춘다
  const be = P('beacon', 14, -11); for (let i = 0; i < 2; i++) s.setMod(be.id, 'm_speed'); const wa = [...s.ents.values()].find(e => e.recipe === 'wire'); s.setCond(wa.id, { k: 'wire', op: '<', n: 30000 });
  // 발전소 전시장: 저마다 다른 방법으로 전기를 만든다
  for (const [x, y] of [[27, 1], [32, 1], [33, 9], [43, -3], [37, -28]]) P('pole2', x, y); P('hydro', 46, -7, 0); P('diesel', 35, -27); P('csp', 28, 2); P('orb', 33, 2); const th = P('thor', 28, 9); th.inv = { rod: 4 }; P('fusion', 34, 9); L('pipe', [28, 13], [36, 13]); P('tank', 29, 14); P('pump', 33, 14); const wt = s.at(c + 30, c + 15); for (let i = 0; i < 3; i++) P('batt', 38, 9 + i * 2);
  s.rebuild(); wt.fnet.k = 'water'; wt.fnet.n = 1400; const bn = s.at(c + 38, c + 9).net; bn.en = 12000;
  s.bad = bad; return s;
}
