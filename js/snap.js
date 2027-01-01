// 자석 연결: 컨베이어와 로봇팔을 비어 있는 입구(파랑)나 출구(주황) 근처에 놓으면 그 자리에 맞춘다. 화면 없이도 시험할 수 있다
import { BUILD, RECIPES, ITEMS, FUEL } from './data.js';
import { DX, DY, W, H, kind } from './sim.js';
const solid = o => Object.keys(o || {}).filter(k => !ITEMS[k].fl);
// 건물에 이미 이어진 것: 넣어 주는 것(fed)과 꺼내 가는 것(taken)이 있는가
const links = (sim, B) => { let fed = false, taken = false; const s = BUILD[B.type].s; for (let d = 0; d < 4; d++) for (let i = 0; i < s; i++) for (let r = 1; r <= 2; r++) { const x = d === 1 ? B.x + s - 1 + r : d === 3 ? B.x - r : B.x + i, y = d === 2 ? B.y + s - 1 + r : d === 0 ? B.y - r : B.y + i, e = sim.at(x, y); if (!e) continue; if (kind(e.type) === 'arm') { if (BUILD[e.type].reach1 !== r) continue; if (e.dir === d) taken = true; else if (e.dir === (d + 2) % 4) fed = true; } else if (r < 2 && sim.sends(e, x - DX[d], y - DY[d], (d + 2) % 4)) fed = true; } return { fed, taken }; };
// 건물 B의 d쪽 면에 놓는 로봇팔은 꺼내는가(true) 넣는가(false). 재료는 컨베이어가 바로 넣으므로, 짐작할 것이 없으면 어느 면에서든 꺼낸다. F는 팔의 바깥쪽 끝에 있는 것
export function armOut(sim, B, F, d) {
  const k = kind(B.type), R = k === 'craft' && RECIPES[B.recipe]; if (!['craft', 'chest'].includes(k) && B.sm !== 'drop' || R && !solid(R.out).length) return false; if (B.sm === 'drop' || R && !solid(R.in).length) return true;
  const { fed, taken } = links(sim, B); if (F && kind(F.type) === 'belt') { if (F.dir === (d + 2) % 4) return false; if (!fed && F.dir !== d && sim.feedIn(F) >= 0) return false; } return fed || !taken; }
// 로봇팔: 자리와 방향을 돌려준다. 긴 팔은 한 칸 더 물러난다
export function armSnap(sim, L, tool, x, y, R) {
  const r = BUILD[tool].reach1 - 1; let b = null, bd = R;
  for (const p of L) { const e = sim.ents.get(p.id), k = e && kind(e.type); if (!e || k === 'arm' || p.io === 'out' && k === 'miner') continue; const s = p.io === 'in' ? -r : r, cx = p.x + DX[p.d] * s, cy = p.y + DY[p.d] * s, o = p.io === 'in' ? (p.d + 2) % 4 : p.d, d = Math.min(Math.hypot(p.x + .5 - x, p.y + .5 - y), Math.hypot(cx + .5 - x, cy + .5 - y)); if (d >= bd || sim.check(tool, cx, cy)) continue; bd = d; b = { x: cx, y: cy, dir: p.d, port: p }; if (p.any) { const out = armOut(sim, e, sim.at(cx + DX[o] * (r + 1), cy + DY[o] * (r + 1)), o); b.dir = out ? o : (o + 2) % 4; if (out !== (p.io === 'out')) b.port = { ...p, io: out ? 'out' : 'in', d: b.dir }; } }
  return b; }
// 분배기와 결합기: 컨베이어 끝이나 굴착기 출구, 비어 있는 입구 칸에 딱 붙인다
export function nodeSnap(sim, L, tool, x, y, R) { let b = null, bd = R; for (const p of L) { const e = sim.ents.get(p.id), k = e && kind(e.type); if (!e || k === 'arm' || k === 'split' || p.io === 'out' && (['craft', 'chest'].includes(k) || e.sm === 'drop')) continue; const d = Math.hypot(p.x + .5 - x, p.y + .5 - y); if (d >= bd || sim.check(tool, p.x, p.y)) continue; bd = d; b = { x: p.x, y: p.y, port: p }; } return b; }
// 컨베이어 시작: 출구에서 출발한다. 조립기나 적재함처럼 저절로 나오지 않는 건물은 로봇팔을 함께 놓는다
export function beltStart(sim, L, x, y, R) {
  let b = null, bd = R; const X = Math.floor(x), Y = Math.floor(y); for (const p of L) { // 손가락이 건물 면에 바로 붙은 칸을 눌렀으면 그 면, 그 칸에서 나간다. 가장 가까운 출구 표시는 옆면에 있을 수도 있다
    const e = p.io === 'out' && p.any && sim.ents.get(p.id); if (!e || sim.at(X, Y)) continue; const s = BUILD[e.type].s, c = X >= e.x && X < e.x + s, r = Y >= e.y && Y < e.y + s, d = c && Y === e.y - 1 ? 0 : r && X === e.x + s ? 1 : c && Y === e.y + s ? 2 : r && X === e.x - 1 ? 3 : -1; if (d < 0) continue;
    const cx = X + DX[d], cy = Y + DY[d]; if (sim.check('arm', X, Y) || sim.at(cx, cy) || sim.check('belt', cx, cy)) continue; return { x: cx, y: cy, dir: d, port: { ...p, x: X, y: Y, d }, arm: { type: 'arm', x: X, y: Y, dir: d } }; }
  for (const p of L) { if (p.io !== 'out') continue; const e = sim.ents.get(p.id), k = e && kind(e.type), d = Math.hypot(p.x + .5 - x, p.y + .5 - y); if (!e || d >= bd) continue; if (['craft', 'chest'].includes(k) || e.sm === 'drop') { const cx = p.x + DX[p.d], cy = p.y + DY[p.d]; if (sim.check('arm', p.x, p.y) || sim.at(cx, cy) || sim.check('belt', cx, cy)) continue; b = { x: cx, y: cy, dir: p.d, port: p, arm: { type: 'arm', x: p.x, y: p.y, dir: p.d } }; } else { if (sim.check('belt', p.x, p.y)) continue; b = { x: p.x, y: p.y, dir: p.d, port: p }; } bd = d; }
  return b; }
// 컨베이어 끝: 입구 칸에서 그 건물을 향해 끝난다. to = 마지막 칸이 바라볼 칸
export function beltEnd(sim, L, x, y, R, not) {
  let b = null, bd = R; for (const p of L) { if (p.io !== 'in' || p.id === not) continue; const e = sim.ents.get(p.id), d = Math.hypot(p.x + .5 - x, p.y + .5 - y); if (!e || d >= bd || sim.check('belt', p.x, p.y)) continue; bd = d; b = { x: p.x, y: p.y, dir: p.d, port: p, to: kind(e.type) === 'arm' ? null : [p.x + DX[p.d], p.y + DY[p.d]] }; }
  return b; }
// 두 지점을 빈칸으로만 잇는 길. 가깝고 덜 꺾이는 길을 고른다
export function route(sim, a, b, max = 90) {
  const x0 = Math.max(0, Math.min(a[0], b[0]) - 12), y0 = Math.max(0, Math.min(a[1], b[1]) - 12), x1 = Math.min(W - 1, Math.max(a[0], b[0]) + 12), y1 = Math.min(H - 1, Math.max(a[1], b[1]) + 12), w = x1 - x0 + 1, h = y1 - y0 + 1; if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) > max) return null;
  const N = w * h * 4, cost = new Int32Array(N).fill(1 << 30), prev = new Int32Array(N).fill(-1), id = (x, y, d) => ((y - y0) * w + x - x0) * 4 + d, Q = [[]], free = (x, y) => x >= x0 && y >= y0 && x <= x1 && y <= y1 && !sim.at(x, y) && !sim.check('belt', x, y); if (!free(...b)) return null;
  const add = (i, c, p) => { if (c < cost[i]) { cost[i] = c; prev[i] = p; (Q[c] ||= []).push(i); } }; for (let d = 0; d < 4; d++) add(id(a[0], a[1], d), d === a[2] ? 0 : 3, -1);
  let end = -1; for (let c = 0; c < Q.length && end < 0; c++) for (const i of Q[c] || []) { if (cost[i] !== c) continue; const d = i & 3, k = i >> 2, x = x0 + k % w, y = y0 + (k / w | 0); if (x === b[0] && y === b[1]) { end = i; break; } for (let n = 0; n < 4; n++) if (n !== (d + 2) % 4 || prev[i] < 0) { const X = x + DX[n], Y = y + DY[n]; if (free(X, Y)) add(id(X, Y, n), c + 1 + (n === d ? 0 : 3), i); } }
  if (end < 0) return null; const o = []; for (let i = end; i >= 0; i = prev[i]) { const k = i >> 2; o.push([x0 + k % w, y0 + (k / w | 0)]); } return o.reverse(); }

// 로봇팔의 방향 짐작: 이미 팔이 붙어 돌아가는 건물에는 빈 입구와 출구 표시가 없다. 그래서 양쪽 끝에 무엇이 있고 무엇이 흐르는지, 옆의 팔이 어느 쪽으로 일하는지를 보고 정한다
const line = (sim, b) => { // 이 줄에 흐르는 물건. 앞뒤 12칸까지 본다
  const S = new Set(b.items.map(i => i.k)); let e = b; for (let i = 0; i < 12; i++) { e = sim.at(e.x + DX[e.dir], e.y + DY[e.dir]); if (!e || kind(e.type) !== 'belt') break; for (const i of e.items) S.add(i.k); } e = b;
  for (let i = 0; i < 12; i++) { const f = sim.feedIn(e), p = f >= 0 && sim.at(e.x + DX[f], e.y + DY[f]); if (!p || kind(p.type) !== 'belt') break; e = p; for (const i of e.items) S.add(i.k); } return S; };
const bin = e => ['belt', 'chest'].includes(kind(e.type)); // 무엇이든 담기고 꺼내지는 것
const gives = (sim, e) => { if (!e || e.was) return null; const k = kind(e.type); return k === 'belt' ? line(sim, e) : k === 'craft' ? new Set(e.recipe ? solid(RECIPES[e.recipe].out) : []) : k === 'chest' || e.sm === 'drop' ? new Set(Object.keys(e.inv || {}).filter(i => e.inv[i] > 0)) : null; };
const needs = (sim, e, d) => { if (!e || e.was || !sim.takes(e, d) && kind(e.type) !== 'belt') return null; const k = kind(e.type), B = BUILD[e.type]; if (k === 'craft') return i => !e.recipe || !!RECIPES[e.recipe].in[i]; if (k === 'gen') return B.gasfuel ? null : i => B.solid ? i === B.solid : !!FUEL[i]; if (k === 'lab') return i => !!ITEMS[i].lab; if (k === 'turret') return i => i === 'ammo' || i === 'ammo2'; if (k === 'cannon') return i => i === 'shell'; return i => !e.flt || e.flt === i; };
export function armAim(sim, tool, x, y, R) {
  const r = BUILD[tool].reach1, n = Math.ceil(R); let b = null;
  for (let j = Math.floor(y) - n; j <= Math.floor(y) + n; j++) for (let i = Math.floor(x) - n; i <= Math.floor(x) + n; i++) {
    const far = Math.hypot(i + .5 - x, j + .5 - y); if (far > R || sim.check(tool, i, j)) continue;
    for (let d = 0; d < 4; d++) {
      const S = sim.at(i - DX[d] * r, j - DY[d] * r), D = sim.at(i + DX[d] * r, j + DY[d] * r); if (!S && !D || S === D || S && D && kind(S.type) === 'belt' && kind(D.type) === 'belt') continue;
      const G = S && gives(sim, S), N = D && needs(sim, D, d); if (S && !G || D && !N) continue; let s = 1;
      if (S && D) { const L = [...G], hit = L.some(N); if (L.length && !hit) continue; // 옮길 것이 없는 방향
        if (!L.length) s = 2; else if (!bin(D)) s = 4; else { const I = gives(sim, D), own = kind(S.type) === 'craft' && S.recipe ? solid(RECIPES[S.recipe].in) : []; s = !I?.size ? 2.5 : L.some(k => I.has(k)) ? 4 : own.some(k => I.has(k)) ? 1.5 : 2.5; } } // 재료가 오는 줄에는 완성품을 섞지 않는다
      else if (kind((S || D).type) === 'belt') continue;
      const B = [D, S].find(e => e && !bin(e)) || D || S, io = B === D ? 'in' : 'out'; let near = 0; // 같은 건물의 같은 면에서 일하는 팔을 따라 한다
      for (const side of [1, 3]) for (let m = 1; m <= 3; m++) { const a = sim.at(i + DX[(d + side) % 4] * m, j + DY[(d + side) % 4] * m); if (!a || kind(a.type) !== 'arm') continue; const q = BUILD[a.type].reach1, c = sim.at(a.x + DX[d] * q, a.y + DY[d] * q), f = sim.at(a.x - DX[d] * q, a.y - DY[d] * q); if (c !== B && f !== B) continue; const v = 1.2 - m * .2; if (a.dir === d) near = Math.max(near, v); else if (a.dir === (d + 2) % 4 && near <= 0) near = Math.min(near, -v * .5); }
      if (s <= 2) { const e = [B, D, S].find(q => q && kind(q.type) !== 'belt'), o = e === S ? d : (d + 2) % 4; if (e && armOut(sim, e, e === S ? D : S, o) === (e === S)) s += links(sim, e).fed ? .5 : 1.8; }
      s += near; const v = s - far * 1.4; if (!b || v > b.v + 1e-6) b = { x: i, y: j, dir: d, s, v, far, port: { id: B.id, io, x: i, y: j, d } };
    } }
  return b; }
// 자석이 고르는 로봇팔 자리: 확실한 짐작, 비어 있는 입구와 출구, 약한 짐작의 순서
export function armBest(sim, L, tool, x, y, R) {
  const a = armAim(sim, tool, x, y, Math.min(R, 1.6)), q = armSnap(sim, L, tool, x, y, R); if (!a || !q) return a || q; const dq = Math.hypot(q.x + .5 - x, q.y + .5 - y);
  return a.s >= 3 && a.far <= dq + .4 || a.far < dq - .05 ? a : q; }
// 직선 우선 긋기: 지금 가는 방향을 지키고, 손가락이 줄에서 옆으로 min칸 벗어나야 그 자리에서 꺾는다. 되돌아오면 줄이 줄어들고 모퉁이도 풀린다
export function straight(path, t, min = 2) {
  const l = path.at(-1); let S = path.seg; if (!S || S.at(-1).i >= path.length) S = path.seg = [{ x: l[0], y: l[1], d: -1, i: path.length - 1 }];
  for (let g = 0; g < 200; g++) {
    const c = S.at(-1), dx = t[0] - c.x, dy = t[1] - c.y; if (!dx && !dy && S.length < 2) { path.length = c.i + 1; c.d = -1; return path; }
    if (c.d < 0) c.d = Math.abs(dx) >= Math.abs(dy) ? dx > 0 ? 1 : 3 : dy > 0 ? 2 : 0;
    const al = dx * DX[c.d] + dy * DY[c.d], sd = c.d % 2 ? dy : dx; if (al <= 0) { path.length = c.i + 1; if (S.length > 1) S.pop(); else c.d = -1; continue; }
    path.length = c.i + 1; for (let n = 1; n <= al; n++) { const x = c.x + DX[c.d] * n, y = c.y + DY[c.d] * n, i = path.findIndex(p => p[0] === x && p[1] === y); if (i >= 0) { path.length = i + 1; path.seg = [{ x, y, d: -1, i }]; return path; } path.push([x, y]); } // 이미 그은 칸으로 돌아오면 거기까지 지운다
    if (Math.abs(sd) < min) return path; const e = path.at(-1); S.push({ x: e[0], y: e[1], d: c.d % 2 ? sd > 0 ? 2 : 0 : sd > 0 ? 1 : 3, i: path.length - 1 });
  }
  return path; }
