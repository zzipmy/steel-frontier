// 1.24에서 더한 쳐들어오는 무리의 세기: 한 마리는 천천히 튼튼해지고, 대신 수가 늘고 일부가 본부로 곧장 달린다. 세 번에 한 번은 두 방향 총공세다. sim.js가 Sim에 붙인다
import { BUILD, ENEMY, TPS } from './data.js';
// hp·dmg = 티어마다 쳐들어오는 무리에만 곱하는 값, more = 티어마다의 수. 군락을 지키는 무리와 반격은 따로 맞춘 값이라 그대로다
export const RAID = { hp: [1, 1, 1, 1, 1, 1, 1], more: [1, 1, 1.1, 1.25, 1.4, 1.6, 1.8], top: 110 };
// 총공세: from 번째 공격부터 each 번에 한 번. 두 방향에서 오고 열에 여섯은 본부로 곧장 간다. 처음 한 번은 4분의 3만 오고 정예도 티어 3의 것만 온다
export const ALL = { from: 3, each: 3, tier: 3, rush: .65, warn: 70, spit: .2 }, RUSH = .2, RUN = { v: 1.6, far: 1.7, r: 42 }, LOB = 13;
// 정예 돌격대: 수는 적지만 튼튼하고 본부만 노린다. 무리의 나머지는 약한 채로 두어 강화한 만큼 시원하게 쓰러진다. hp = 티어마다의 내구도, n = 티어마다의 수
export const CHAMP = { hp: [0, 0, 0, 800, 1700, 3000, 4500], n: [0, 0, 0, 1.4, 3, 6, 9], dmg: [0, 0, 0, 26, 32, 40, 40], kind: ['ram', 'ram', 'shell', 'ember'] };
export const HOLD = { at: .25, sec: 10, r: 8, ice: 3 };
const C = 256.5; // sim.js와 서로 불러서 W를 아직 쓸 수 없다
export const Assault = {
  allOutAt(w) { return !this.ar && !this.D().scen && !this.D().free && w >= ALL.from && w % ALL.each === 0 && this.tier() >= ALL.tier && !this.queenAt(w); },
  toughen(from) { const t = this.tier(), q = this.D().tough ?? 1, h = RAID.hp[t]; for (const f of this.foes.slice(from)) { if (f.t === 'queen') continue; f.hp = Math.round(f.hp * h * (1 + (q - 1) * .2)); f.mh = f.hp; } },
  // 두 번째 군락: 본부에서 보아 50도 넘게 벌어진 쪽에서, 거리가 가장 비슷한 곳
  otherSide(n) { const a = Math.atan2(n.y - C, n.x - C), d = Math.hypot(n.x - C, n.y - C); let b = null, bd = 90; for (const o of this.nests) { if (o === n || o.young || o.cap) continue; let g = Math.atan2(o.y - C, o.x - C) - a; g = Math.abs(Math.atan2(Math.sin(g), Math.cos(g))); if (g < .87) continue; const k = Math.abs(Math.hypot(o.x - C, o.y - C) - d); if (k < bd) { bd = k; b = o; } } return b; },
  // 한 번의 공격. 늘어난 몫은 가벼운 종으로 채워 쓸어 담는 맛이 나게 한다
  pour2(n, size, w) { const D = this.D(), t = this.tier(), A = this.allOutAt(w), m = D.scen ? 1 : RAID.more[t] * (A ? (D.all ?? 1.5) * (w === ALL.from ? .75 : 1) : 1), N = Math.min(RAID.top, Math.round(size * m)), b = A ? this.otherSide(n) : null, R = D.scen ? 0 : (A ? ALL.rush : RUSH) * (.5 + .5 * (D.tough ?? 1)), i0 = this.foes.length;
    for (let i = 0; i < N; i++) { const o = b && i % 5 > 2 ? b : n, r = this.rand(), k = A && i % Math.round(1 / ALL.spit) === 4 ? 'spit' : i < size ? this.breed(w, r) : r < .3 && w > 3 ? 'dart' : r < .45 && this.region ? 'ember' : 'scout'; this.spawn(k, o.x + this.rand() * 6 - 3, o.y + this.rand() * 6 - 3); const f = this.foes[this.foes.length - 1]; if (R && t >= 3 && !ENEMY[k].heal && (i * .618034) % 1 < R) f.ru = 1; }
    this.toughen(i0); if (A) { const q = D.tough ?? 1, c = w === ALL.from ? 3 : t; for (let i = 0; i < Math.round(CHAMP.n[c] * (D.all ?? 1.6) / 1.6); i++) { const o = b && i % 2 ? b : n; this.spawn(CHAMP.kind[(w + i) % 4], o.x + this.rand() * 4 - 2, o.y + this.rand() * 4 - 2); Object.assign(this.foes[this.foes.length - 1], { el: 2, ru: 1, hp: Math.round(CHAMP.hp[c] * (.6 + .4 * q)), mh: Math.round(CHAMP.hp[c] * (.6 + .4 * q)), dm: CHAMP.dmg[c] }); } }
    return { N, A, b }; },
  // 본부의 마지막 기회: 한 번의 싸움에서 처음 25% 아래로 떨어지는 순간 10초 동안 보호막이 버틴다. 그 전에 60% 아래로 떨어지면 한 번 알린다
  hubHold(e, d) { const F = this.fight, T = this.tick, m = BUILD.hub.hp; if (e !== this.hub || this.ar || !F || this.scen) return false; if (!F.hw && e.hp - d < m * .6) { F.hw = 1; this.events.push({ t: 'hubhurt' }); } if (F.sv && T - F.sv < 300 * TPS || e.hp - d >= m * HOLD.at) return false;
    F.sv = T; e.hp = Math.min(e.hp, m * HOLD.at); e.ht = T; this.hurt.add(e.id); this.sup.fx.push({ k: 'dome', x: C, y: C, r: HOLD.r, a: T, b: T + HOLD.sec * TPS }); for (const f of this.foes) if (Math.hypot(f.x - C, f.y - C) < HOLD.r + 2) f.fz = Math.max(f.fz || 0, T + HOLD.ice * TPS); this.events.push({ t: 'hubhold' }); return true; },
  rushV(f) { return f.ru ? Math.hypot(f.x - C, f.y - C) > RUN.r ? RUN.far : RUN.v : 1; },
  // 본부를 노리는 포자종은 멀찍이 서서 본부를 쏜다
  lobber(h) { let b = null, bd = 1e9; for (const f of this.foes) { if (!f.ru || f.hp <= 0 || !this.lob(f, ENEMY[f.t])) continue; const d = this.boxFar(f, h); if (d < bd) { bd = d; b = f; } } return b; },
  lob(f, E) { return f.ru && E.range && !E.heal && this.boxFar(f, this.hub) <= LOB; },
};
