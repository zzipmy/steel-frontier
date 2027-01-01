// 1.8의 첫 장면: 다 지어진 공장이 대공세에 무너지고 본부만 남는다. 실제로 시작할 지도와 같은 땅에서 벌어진다
// stage()는 화면 없이도 돌아가는 무대와 각본이고, camera()는 그 시각에 화면이 볼 곳을 알려 준다
import { BUILD, RECIPES, TECHS, ENEMY, TPS } from './data.js'; import { Sim, W, kind } from './sim.js';
const C = W / 2, M = C + .5;
export const CUE = { spawn: 4, alarm: 7.4, hit: 11.6, end: 23.6, howl: 25, gone: 28.4, stop: 31.6 }; // 초
export const LINES = [[.6, 5.6, '한때 이곳에는 거대한 공장이 있었습니다'], [7.4, 11, '사방에서 균수의 대군이 몰려옵니다'], [25.2, 28.2, '모든 것이 무너졌습니다'], [28.6, 31.6, '남은 것은 본부 하나. 여기서 다시 시작합니다']];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = u => u * u * (3 - 2 * u);
// 무너지는 선: 이 반지름 바깥의 건물은 버티지 못한다
export const ring = t => t < CUE.hit ? 40 : 34.5 - 32 * clamp((t - CUE.hit) / (CUE.end - CUE.hit)) ** .9;

export function stage(seed, diff, { foes = 240 } = {}) {
  const s = new Sim(seed, diff); s.nests = []; s.finds = []; s.mids = []; s.wild = []; s.nextWild = s.nextWave = s.nextCon = 1e12; s.story = () => false; s.order = () => {}; for (const b in BUILD) if (b !== 'hub' && !BUILD[b].junk) s.builds.add(b); for (const r in RECIPES) s.recipes.add(r); for (const t in TECHS) if (!TECHS[t].rep && !TECHS[t].ore) s.applyTech(t, true); for (const k in s.stock) s.stock[k] = 1e7;
  const P = (t, x, y, d = 0, r) => { const q = s.place(t, C + x, C + y, d); if (!q.id) return null; if (r) s.setRecipe(q.id, r); return s.ents.get(q.id); };
  // 본부로 모이는 네 갈래 줄과 양옆의 설비. 재료는 가득 채워 두어 쉬지 않고 돈다
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], MAKE = [['furnace2', 'iron'], ['asm2', 'bolt'], ['furnace3', 'copper'], ['asm3', 'wire'], ['furnace2', 'steel']];
  for (let q = 0; q < 4; q++) { const ux = DX[q], uy = DY[q], vx = -uy, vy = ux; for (let r = 23; r > 1; r--) P('belt3', ux * r, uy * r, (q + 2) % 4);
    for (let i = 0; i < 5; i++) for (const e of [-1, 1]) { const r = 4 + i * 4, [t, rc] = MAKE[(i + (e > 0 ? 2 : 0) + q) % 5], n = BUILD[t].s, ax = ux * r + vx * e, ay = uy * r + vy * e, d = [0, 1, 2, 3].find(d => DX[d] === -vx * e && DY[d] === -vy * e); const bx = vx * e > 0 ? ax + 1 : vx * e < 0 ? ax - n : ax - (n >> 1), by = vy * e > 0 ? ay + 1 : vy * e < 0 ? ay - n : ay - (n >> 1), b = P(t, bx, by, 0, rc); if (b) { for (const k in RECIPES[rc].in) b.inv[k] = 1e6; P('arm_fast', ax, ay, d); } } }
  // 네 귀퉁이: 발전 단지, 시험 구역, 연료 저장고, 화물 마당
  const Q = [['thor', 'cc', 'orb', 'fusion', 'batt', 'gen', 'gen', 'turb'], ['lab', 'beacon', 'lab', 'scrub', 'asm3', 'lab', 'scrub', 'beacon'], ['tank', 'gen', 'chem', 'tank', 'turb', 'gen', 'chem', 'csp'], ['dport', 'chest', 'solar', 'pad', 'dport', 'asm3', 'solar', 'wind']];
  [[1, -1], [-1, -1], [-1, 1], [1, 1]].forEach(([a, b], q) => { let n = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = 6 + i * 5, y = 6 + j * 5; if (Math.hypot(x + 1.5, y + 1.5) > 23.5) continue; const t = Q[q][n++ % 8], z = BUILD[t].s, e = P(t, a > 0 ? x : -x - z + 1, b > 0 ? y : -y - z + 1, 0, t === 'asm3' ? 'bolt' : t === 'chem' ? 'refine' : null); if (e?.recipe === 'bolt') e.inv.iron = 1e6; if (t === 'gen' && e) e.inv.coal = 1e6; if (t === 'dport' && e) { e.sm = n % 2 ? 'load' : 'drop'; if (n % 2) e.inv = { iron: 1e6 }; } P('pole2', a * (x + 4), b * (y + 4)); } });
  // 방어선: 포탑과 전격탑, 광선탑, 포대, 방벽
  for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283, t = i % 8 === 3 ? 'arc' : i % 12 === 6 ? 'cannon' : i % 8 === 7 ? 'beam' : 'turret', r = t === 'cannon' ? 25 : 27, e = P(t, Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r)); if (e) e.inv = t === 'cannon' ? { shell: 1e6 } : t === 'turret' ? { ammo2: 1e6 } : {}; }
  for (let i = 0; i < 230; i++) P('wall', Math.round(Math.cos(i / 230 * 6.283) * 31), Math.round(Math.sin(i / 230 * 6.283) * 31));
  // 전투 기체 여섯 대. 앞줄부터 쓰러지고, 마지막 한 대는 본부 곁에서 버틴다
  const up = n => ({ gun: n, rate: n, armor: n, eye: 2 }), XM = [['how', 9, -20, 9], ['gun', -19, -7, 10], ['flame', 15, 9, 8], ['gun', 6, 13, 9], ['how', -8, 7, 10], ['flame', -3, -5, 12]].map(([c, x, y, n], i) => { const a = Math.atan2(x, y), m = { c, q: [], sg: 0, x: M + x * .7, y: M + y * .7, a, t: a, hp: 1, up: up(n), k: 0, cd: i * 7, sk: 0, o: { k: 'move', x: M + x, y: M + y, t: 0 }, off: 0, mr: Math.hypot(x, y) }; m.hp = s.mechStat(m).hp; return m; }); s.xm = XM;
  const wire = s.rebuild.bind(s); s.rebuild = () => { wire(); for (const n of s.nets) n.free = 1e6; if (s.nets[0]) for (const e of s.ents.values()) if (BUILD[e.type].pw && e.type !== 'arm') e.net ||= s.nets[0]; }; s.rebuild(); for (let i = 0; i < 700; i++) { for (const b of s.belts) s.stepBelt(b); for (const e of s.acts) if (kind(e.type) === 'arm') s.stepArm(e); else if (kind(e.type) === 'craft') s.stepCraft(e); } s.events.length = 0;
  s.built = s.ents.size - 1; s.tick = 40; const t0 = s.tick, far = f => Math.hypot(f.x - M, f.y - M), step = s.step.bind(s), foe = s.stepFoe.bind(s), hurt = s.damage.bind(s), H = BUILD.hub.hp; s.time = () => (s.tick - t0) / TPS;
  s.damage = (e, d) => { if (e === s.hub) { e.ht = s.tick; s.hurt.add(e.id); } else if (s.time() >= CUE.hit - .4) hurt(e, d); }; s.mechHurt = () => { if (s.mech) s.mech.hu = s.tick; };
  // 무너지는 선보다 앞서 들어가지 않고, 울음소리 뒤에는 온 길로 물러나 흩어진다
  s.stepFoe = f => { const t = s.time(), E = ENEMY[f.t], d = far(f); if (t >= CUE.howl) { const v = E.v * 3 + .06, a = Math.atan2(f.x - M, f.y - M); f.a = a; f.x += Math.sin(a) * v; f.y += Math.cos(a) * v; f.x = clamp(f.x, 1, W - 2); f.y = clamp(f.y, 1, W - 2); if (t > f.go) { f.hp = 0; s.events.push({ t: 'fade', x: f.x, y: f.y }); } return; }
    if (f.cd > 0) f.cd--; if (f.hp <= 0) return; if (d < Math.max(4.2, ring(t) - 3)) { if (s.mech && s.onMech(f, E)) return; if (!s.bite(f, E)) f.a = Math.atan2(M - f.x, M - f.y); return; } foe(f); if (t > CUE.hit && d > ring(t) + 1 && !(f.tg && s.ents.get(f.tg))) for (let i = 0; i < 2; i++) s.walk(f, M, M, Math.max(E.v, .07)); }; // 뒤처진 무리는 서두른다
  const HP = { scout: 60, ram: 240, spit: 160, siege: 800, queen: 1e9 }, DM = { scout: 40, ram: 90, spit: 60, siege: 260, queen: 900 };
  const send = (k, r) => { const a = s.rand() * 6.283, x = M + Math.cos(a) * r, y = M + Math.sin(a) * r; s.spawn(k, clamp(x, 2, W - 3), clamp(y, 2, W - 3)); const f = s.foes.at(-1); f.hp = f.mh = HP[k]; f.dm = DM[k]; f.go = CUE.howl + .8 + s.rand() * (CUE.gone - CUE.howl - 1); return f; }, KIND = ['scout', 'scout', 'ram', 'scout', 'spit', 'ram', 'siege'];
  s.step = () => {
    const t = s.time(), R = ring(t), L = s.xm; for (let i = 0; i < L.length; i++) { s.mech = L[i]; if (i !== s.tick % L.length && !L[i].dead) s.stepMech(); } s.mech = L[s.tick % (L.length || 1)] || null; if (s.mech?.dead) s.mech = null; if (t < CUE.howl) { s.hub.hp = H * (1 - .7 * clamp((t - 17) / 7)); if (t > 17) s.hurt.add(s.hub.id); }
    step(); const u = s.time();
    if (u >= CUE.spawn && !s.sent) { s.sent = 1; for (let i = 0; i < foes * .75; i++) { const k = KIND[i % 7]; send(k, 32 + ENEMY[k].v * TPS * (CUE.hit - CUE.spawn - .6) + s.rand() * 7); } for (let i = 0; i < 3; i++) send('queen', 40 + i * 2); }
    if (u > CUE.hit && u < CUE.end - 2) for (let i = 0; i < 4 && s.foes.length < foes; i++) send(KIND[s.nextId % 7], Math.max(13, R + 8) + s.rand() * 6); // 쓰러뜨려도 줄지 않는다
    if (u >= CUE.hit && u < CUE.howl) { for (const e of [...s.ents.values()]) if (e !== s.hub && Math.hypot(e.x + BUILD[e.type].s / 2 - M, e.y + BUILD[e.type].s / 2 - M) + (e.id * 7 % 10) * .35 > R + 1.5 || e !== s.hub && u > CUE.end) hurt(e, 1e12);
      for (const m of [...s.xm]) { if (m.dead) { if (u > m.dead) { s.xm.splice(s.xm.indexOf(m), 1); s.events.push({ t: 'blast', x: m.x, y: m.y, s: 1.6 }); } continue; } const h = s.mechStat(m).hp, q = clamp((R - m.mr + 2.5) / 7, 0, 1); m.hp = Math.min(m.hp, h * q); if (q <= 0 || u > CUE.end) { m.dead = Math.min(u + 2.6, CUE.howl - .3); m.off = 1e12; m.hp = 1; s.mech = null; s.events.push({ t: 'mechDown', x: m.x, y: m.y }); } else m.hp = Math.max(m.hp, 1); } }
    if (u >= CUE.howl && !s.cry) { s.cry = 1; s.events.push({ t: 'cry' }); } if (u >= CUE.gone) { s.foes = []; s.shots = []; } };
  return s;
}
// 화면: 전체를 보다가 본부로 다가가고, 공격이 오면 물러났다가, 마지막에 시작 화면의 크기로 다가간다. w, h = 화면 크기
export function camera(t, w, h, end) {
  const fit = r => Math.min(w, h * .8) / (2 * r), K = [[0, fit(37), 0], [1.2, fit(36), 0], [6.4, Math.max(20, fit(9)), -1], [8.2, Math.max(20, fit(9)), -1], [11.2, fit(33), 0], [17, fit(25), 0], [23, fit(12), 0], [28, fit(11), 0], [31, end, 0], [99, end, 0]]; let i = 0; while (t >= K[i + 1][0]) i++; const [a, z0, y0] = K[i], [b, z1, y1] = K[i + 1], u = ease(clamp((t - a) / (b - a))); return { zoom: z0 * (z1 / z0) ** u, z: C + y0 + (y1 - y0) * u, x: C };
}
