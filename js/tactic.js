// 1.23에서 더한 적의 전투 판단: 종류마다 노리는 것과 길을 고르는 법이 다르고, 장벽이 막혔는지 뚫렸는지를 길의 비용으로 안다. sim.js가 Sim에 붙인다
import { BUILD, ENEMY } from './data.js'; import { W, H, kind } from './sim.js';
// 길을 잘 찾게 된 만큼 본부를 무는 힘은 절반으로 낮춘다
const HUBW = 0, HUBD = .5, SEA = { type: 'sea' }, C = W_() / 2, Q = 4, R = 76, N = R * 2 + 1, X0 = C + 1 - R, LAST = 1e9;
function W_() { return 512; } // sim.js와 서로 불러서 W를 아직 쓸 수 없다
// 밟고 지나가는 낮은 시설. 길을 막지 않는다
const LOW = new Set(['belt', 'under', 'split', 'cross', 'arm', 'rail', 'pipe', 'pole']);
const CAT = { turret: 'def', arc: 'def', cannon: 'def', repair: 'def', gen: 'pow', geo: 'pow', batt: 'pow', wind: 'pow', solar: 'pow', pole: 'pow', miner: 'prod', craft: 'prod', lab: 'prod', pump: 'prod', beacon: 'prod', scrub: 'prod', nurse: 'prod', station: 'move', drone: 'move', pad: 'move', chest: 'move', hub: 'hub' };
export const catOf = t => t === 'tank' ? 'prod' : CAT[kind(t)] || null, lowOf = t => LOW.has(kind(t)) && t !== 'tank';
// see = 건물을 알아보는 거리, mech = 전투 기체에게 덤비는 거리, hard = 장벽을 돌아가지 않고 부수며 간다, w = 노리는 것(클수록 멀어도 먼저)
export const MIND = {
  scout: { see: 9, mech: 9, w: { def: 3, pow: 2, prod: 2, move: 1 }, say: '가까운 것부터 떼로 덤빕니다. 장벽에 틈이 있으면 그리로 몰립니다' },
  dart:  { see: 14, mech: 2.6, w: { pow: 9, prod: 6, move: 5, def: -7 }, say: '포탑을 피해 돌아 들어가 발전소와 생산 설비를 노립니다. 틈을 막아 두세요' },
  ram:   { see: 8, mech: 7, hard: 1, w: { def: 5, prod: 1, pow: 1 }, say: '장벽을 돌아가지 않고 들이받아 길을 냅니다' },
  shell: { see: 12, mech: 7, hard: 1, w: { def: 10 }, say: '장벽을 부수고 포탑부터 노립니다. 뒤따르는 무리의 방패가 됩니다' },
  siege: { see: 9, mech: 4, hard: 1, w: { def: 6, prod: 3, pow: 3 }, say: '장벽과 포탑을 차례로 무너뜨립니다. 전투 기체에는 잘 한눈팔지 않습니다' },
  burst: { see: 8, mech: 6, hard: 1, w: { def: 7 }, say: '막힌 장벽으로 달려가 터져 구멍을 냅니다. 이미 뚫렸으면 포탑으로 갑니다' },
  spit:  { see: 11, mech: 9, w: { def: 9, pow: 1, prod: 1 }, say: '장벽 너머의 포탑을 멀리서 쏩니다' },
  mend:  { see: 5, mech: 5, w: { def: 1 }, heal: 1, say: '다친 무리 뒤를 따라다니며 고칩니다. 혼자 앞서 나오지 않습니다' },
  ember: { see: 9, mech: 15, w: { def: 4, pow: 2, prod: 2 }, say: '전투 기체를 멀리서 알아보고 먼저 덤빕니다' },
  split: { see: 11, mech: 6, w: { prod: 8, pow: 4, def: 1 }, say: '생산 설비를 노리고 안쪽으로 파고듭니다' },
  queen: { see: 6, mech: 6, hard: 1, w: { def: 2 }, say: '길을 막는 것을 모두 부수며 본부로 곧장 갑니다' },
};
// 길의 비용(열 배). 한 칸 10. 부드러운 길은 장벽 하나를 26칸 돌아가는 것과 같게 본다
const COST = [{ wall: 260, solid: 130, low: 11 }, { wall: 50, solid: 35, low: 10 }], BK = 4096, BUCK = Array.from({ length: BK }, () => []); // 통 수는 한 번에 퍼뜨리는 칸들의 값 차이보다 커야 한다
export const Tactic = {
  // ---- 길 지도: 본부 둘레 153칸을 한 칸 단위로 잰다. 건물이 서면 새로 재고, 무너지면 그 둘레만 고친다 ----
  tfCost(j, h) { const id = this.grid[j]; if (!id) return this.land[j] ? 0 : 10; const e = this.ents.get(id); if (!e) return 10; if (e.type === 'hub') return 10; const c = COST[h]; return e.type === 'wall' ? c.wall : lowOf(e.type) ? c.low : c.solid; },
  tField(h) { const F = this._tf ||= [null, null]; if (F[h]) return F[h]; const c = new Uint16Array(N * N), D = new Int32Array(N * N).fill(LAST); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) c[y * N + x] = this.tfCost((y + X0) * W + x + X0, h); const s = []; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { const i = (this.hub.y - X0 + y) * N + this.hub.x - X0 + x; D[i] = 0; s.push(i); } const f = { c, D }; this.tSpread(f, s); return F[h] = f; },
  tSpread(f, s) { // 가까운 칸부터 넓혀 간다
    const { c, D } = f, B = BUCK; let left = 0, d = LAST; for (const i of s) { B[D[i] % BK].push(i, D[i]); left++; d = Math.min(d, D[i]); } for (; left > 0; d++) { const L = B[d % BK]; for (let k = 0; k < L.length; k += 2) { const i = L[k]; left--; if (L[k + 1] !== D[i]) continue; const x = i % N, y = i / N | 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { if (!u && !v) continue; const a = x + u, b = y + v; if (a < 0 || b < 0 || a >= N || b >= N) continue; const j = b * N + a, w = c[j]; if (!w) continue; if (u && v && (c[y * N + a] !== 10 && c[y * N + a] !== 11 || c[b * N + x] !== 10 && c[b * N + x] !== 11)) continue; const t = d + w + (u && v ? 4 : 0); if (t < D[j]) { D[j] = t; B[t % BK].push(j, t); left++; } } } L.length = 0; } },
  // 건물이 사라진 자리: 값이 줄기만 하므로 그 둘레에서 다시 퍼뜨린다
  tOpen(cells) { if (!this._tf) return; for (let h = 0; h < 2; h++) { const f = this._tf[h]; if (!f) continue; const { c, D } = f, s = new Set(); for (const [x, y] of cells) { const a = x - X0, b = y - X0; if (a < 0 || b < 0 || a >= N || b >= N) continue; c[b * N + a] = this.tfCost(y * W + x, h); for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const p = a + u, q = b + v; if (p >= 0 && q >= 0 && p < N && q < N) s.add(q * N + p); } } const L = []; for (const i of s) if (c[i]) { const x = i % N, y = i / N | 0; let m = D[i]; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { if (!u && !v) continue; const p = x + u, q = y + v; if (p < 0 || q < 0 || p >= N || q >= N || D[q * N + p] >= LAST) continue; if (u && v && (c[y * N + p] !== 10 && c[y * N + p] !== 11 || c[q * N + x] !== 10 && c[q * N + x] !== 11)) continue; m = Math.min(m, D[q * N + p] + c[i] + (u && v ? 4 : 0)); } if (m < LAST) { D[i] = m; L.push(i); } } if (L.length) this.tSpread(f, L); } },
  // 본부로 가는 길의 다음 칸. 지도 밖이면 네 칸 단위의 옛 길을 쓴다
  tNext(f, h) {
    const x = (f.x | 0) - X0, y = (f.y | 0) - X0; if (x > 0 && y > 0 && x < N - 1 && y < N - 1) { const { c, D } = this.tField(h), i = y * N + x; if (D[i] < LAST || this.land[(f.y | 0) * W + (f.x | 0)]) { let b = LAST, g = null; const k = f.id % 2 ? 1 : -1; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { if (!u && !v) continue; const a = x + u * k, e = y + v, j = e * N + a; if (D[j] >= LAST) continue; if (u && v && (c[y * N + a] !== 10 && c[y * N + a] !== 11 || c[e * N + x] !== 10 && c[e * N + x] !== 11)) continue; const t = D[j] + (u && v ? 4 : 0); if (t < b) { b = t; g = [a + X0, e + X0]; } } if (g) return [g[0] + .5 + (f.id % 5 - 2) * .14, g[1] + .5 + (f.id % 3 - 1) * .2, g]; } }
    let tx = C, ty = H / 2; const cx = Math.max(0, Math.min(W / Q - 1, f.x / Q | 0)), cy = Math.max(0, Math.min(H / Q - 1, f.y / Q | 0)), CW = W / Q, F = this.flow, c = F[cy * CW + cx]; if (c > 3 && c !== 65535) { let b = c; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const a = cx + u, d = cy + v; if (a < 0 || d < 0 || a >= CW || d >= CW || u && v && (F[cy * CW + a] === 65535 || F[d * CW + cx] === 65535)) continue; const q = F[d * CW + a]; if (q < b) { b = q; tx = a * Q + 2 + (f.id % 5 - 2) * .4; ty = d * Q + 2 + (f.id % 3 - 1) * .5; } } } return [tx, ty, null]; },
  boxFar(f, g) { const s = BUILD[g.type].s, a = Math.max(g.x - f.x, 0, f.x - g.x - s), b = Math.max(g.y - f.y, 0, f.y - g.y - s); return Math.hypot(a, b); }, // 건물 가장자리까지의 거리
  // 곧장 갈 때 처음 막히는 건물. 낮은 시설은 밟고 지나간다
  tBlock(f, g) { const s = BUILD[g.type].s / 2, x = g.x + s, y = g.y + s, d = Math.hypot(x - f.x, y - f.y), n = Math.ceil(d / .7); for (let i = 1; i < n; i++) { const a = f.x + (x - f.x) * i / n | 0, b = f.y + (y - f.y) * i / n | 0, e = this.at(a, b); if (e === g) return null; if (this.land[b * W + a]) return SEA; if (e && !lowOf(e.type)) return e; } return null; },
  // 노릴 건물 고르기. 장벽이 사이에 서 있으면, 부수는 종과 멀리서 쏘는 종이 아니면 포기하고 길을 따라간다
  tSeek(f, M, E) { if (f.nt > this.tick) return null; const keen = this.tKeen(f);
    const X = f.x | 0, Y = f.y | 0, S = M.see, seen = new Set(), L = []; for (let y = -S; y <= S; y += 2) for (let x = -S; x <= S; x += 2) { if (x * x + y * y > S * S) continue; const e = this.at(X + x, Y + y); if (!e || seen.has(e.id)) continue; seen.add(e.id); const c = catOf(e.type); if (!c || !keen && c !== 'def' && c !== 'hub') continue; const w = c === 'hub' ? HUBW : M.w[c] ?? 0; if (w < 0) continue; const s = BUILD[e.type].s / 2; L.push([Math.hypot(e.x + s - f.x, e.y + s - f.y) - w, e]); }
    L.sort((a, b) => a[0] - b[0] || a[1].id - b[1].id); for (const [, e] of L.slice(0, 3)) { if (E.range && this.boxFar(f, e) <= E.range) return e; const b = this.tBlock(f, e); if (b === SEA) continue; if (!b || b.type !== 'wall' || M.hard) return e; } return null; },
  // 오래 머물지 않는다: 건물 셋을 부쉈거나 처음 문 뒤 1분이 지나면 포탑 말고는 한눈팔지 않고 본부로 간다. 제자리에 막히면 잠시 길만 따라간다
  tKeen(f) { return !(f.kn >= 3 || f.b0 && this.tick - f.b0 > 1200); },
  tStuck(f) { if (f.sx !== undefined && Math.hypot(f.sx - f.x, f.sy - f.y) < .4 && !(this.tick - f.bt < 80)) { f.nt = this.tick + 200; f.tg = 0; } f.sx = Math.round(f.x * 100) / 100; f.sy = Math.round(f.y * 100) / 100; },
  tHit(f, g, E) { const s = BUILD[g.type].s / 2; f.a = Math.atan2(g.x + s - f.x, g.y + s - f.y); if (f.cd > 0) return; if (E.boom) return this.pop(f, 1); f.cd = E.range ? 36 : 20; f.bt = this.tick; f.b0 ||= this.tick; this._by = f; this.damage(g, (f.dm || E.dmg) * (g.type === 'hub' && !f.ru ? HUBD : 1)); this._by = null; if (!this.ents.has(g.id) && !lowOf(g.type) && g.type !== 'wall') f.kn = (f.kn || 0) + 1; if (this.fx.thorn) this.hit(f, this.fx.thorn * this.bonus.dmg); },
  // 전투 기체를 알아본 경우: 종류마다 덤비는 거리가 다르다
  tMech(f, E, M) { const m = this.mechNear(f.x, f.y); if (!m) return false; const d = Math.hypot(m.x - f.x, m.y - f.y), r = (E.range || 0) + 1.8; if (d > (f.ru ? 1.8 : Math.max(M.mech, f.hu > this.tick ? 9 : 0)) || d > r && f.tg && this.ents.get(f.tg)) return false; f.a = Math.atan2(m.x - f.x, m.y - f.y); if (d <= r) { if (f.cd <= 0) this.biteMech(f, E, m); return true; } const v = E.v * (f.ral > this.tick ? 1.2 : 1), b = this.at(f.x + Math.sin(f.a) * .8 | 0, f.y + Math.cos(f.a) * .8 | 0); if (b && !lowOf(b.type)) { if (b.type === 'wall' && !M.hard) return false; this.tHit(f, b, E); return true; } this.walk(f, m.x, m.y, v); return true; },
  stepFoe(f) {
    const E = ENEMY[f.t], T = this.tick, M = MIND[f.t] || MIND.scout; if (f.cd > 0) f.cd--; if (f.hp <= 0) return; if (f.rt) return this.runAway(f, E.v); if (f.fz > T) return; if (E.heal || f.el === 2) this.aura(f, E);
    if (this.mech || this.aid) if (this.tMech(f, E, M)) return;
    if (this.lob(f, E)) return this.tHit(f, this.hub, E);
    const v = E.v * (f.hz ? this.hordeRush(f) : 1) * (f.ral > T ? 1.2 : 1) * this.rushV(f);
    // 치유종: 둘레의 다친 무리에게 붙고, 앞서 나갔으면 기다린다
    if (M.heal && (T + f.id) % 10 === 0) { let b = null, bd = 14; for (const o of this.foes) { if (o === f || o.hp <= 0 || o.rt || o.t === 'mend') continue; const d = Math.hypot(o.x - f.x, o.y - f.y) - (o.hp < (o.mh || ENEMY[o.t].hp) ? 6 : 0); if (d < bd) { bd = d; b = o; } } f.fo = b ? b.id : 0; }
    if (M.heal && f.fo) { const o = this.foes.find(o => o.id === f.fo && o.hp > 0); if (o) { if (Math.hypot(o.x - f.x, o.y - f.y) > 2.6) { const b = this.at(f.x + Math.sin(f.a) * .8 | 0, f.y + Math.cos(f.a) * .8 | 0); if (!b || lowOf(b.type)) { this.walk(f, o.x, o.y, v * 1.15); return; } } else { const g = f.tg && this.ents.get(f.tg); if (!g || this.boxFar(f, g) > E.range) return; } } }
    if ((T + f.id) % 10 === 0) { const g = f.ru && !(f.b0 && E.range) ? null : this.tSeek(f, M, E); f.tg = g ? g.id : 0; } if ((T + f.id) % 80 === 0) this.tStuck(f); let g = f.tg ? this.ents.get(f.tg) : null; if (!g) f.tg = 0;
    if (g && this.boxFar(f, g) <= (E.range || 1)) return this.tHit(f, g, E);
    let tx, ty; if (g) { const s = BUILD[g.type].s / 2; tx = g.x + s; ty = g.y + s; } else { const n = this.tNext(f, M.hard ? 1 : 0); tx = n[0]; ty = n[1]; }
    // 바로 앞을 막은 건물부터 부순다
    const a = Math.atan2(tx - f.x, ty - f.y), d = Math.min(.9, Math.hypot(tx - f.x, ty - f.y)), b = this.at(f.x + Math.sin(a) * d | 0, f.y + Math.cos(a) * d | 0) || this.at(f.x | 0, f.y | 0); if (b && !lowOf(b.type)) { if (this.boxFar(f, b) <= 1) return this.tHit(f, b, E); }
    this.walk(f, tx, ty, v); },
};
