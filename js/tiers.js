// 1.4에서 더한 체계: 티어마다 드러나는 자원, 신형 개조, 돌아다니는 균수. sim.js가 Sim에 붙인다
import { BUILD, TECHS, TIER, MK, WILD, ENEMY, NEST, TPS, ORE_CRUDE, ORE_VENT, RICH } from './data.js';
import { W, H, DX, DY, ORES, rng, kind } from './sim.js';

export const MAPV = 2; // 지도 만드는 방법의 번호. 저장에 함께 적어 두어, 방법이 바뀌어도 옛 저장의 지도는 그대로다
export const oreItem = o => RICH[ORES[o - 1]] || ORES[o - 1]; // 캐면 나오는 물건
export const isRich = o => !!RICH[ORES[o - 1]];
const Q = 4, CW = 128; // sim.js의 W / Q
// 본부까지의 거리 지도(4x4칸 단위). 길이 없으면 65535
export function flowOf(land, sx = CW / 2, sy = CW / 2) {
  const f = new Uint16Array(CW * CW).fill(65535), open = i => { const cx = i % CW, cy = i / CW | 0; let b = 0; for (let y = 0; y < Q; y++) for (let x = 0; x < Q; x++) if (land[(cy * Q + y) * W + cx * Q + x]) b++; return b < 7; };
  const s = sy * CW + sx; let q = [s]; f[s] = 0; while (q.length) { const n = []; for (const i of q) { const x = i % CW, y = i / CW | 0; for (let d = 0; d < 4; d++) { const a = x + DX[d], b = y + DY[d], j = b * CW + a; if (a < 0 || b < 0 || a >= CW || b >= CW || f[j] !== 65535 || !open(j)) continue; f[j] = f[i] + 1; n.push(j); } } q = n; } return f;
}
// 두 번째 방법: 티어가 높은 자원일수록 본부에서 멀고, 티어 3부터는 군락이 그 앞을 지킨다
export function layOres(seed, D, region, land, patch) { // patch(x, y, 반지름, 자원, 진하기)
  const c = W / 2, r = rng(seed * 7 + 3), F = flowOf(land), taken = [], nests = [], open = (x, y) => { const v = F[(y / Q | 0) * CW + (x / Q | 0)]; return v !== 65535 && v * Q < Math.hypot(x - c, y - c) * 1.6 + 14; };
  const free = (x, y, rad) => x > 12 && y > 12 && x < W - 12 && y < H - 12 && taken.every(t => Math.hypot(t.x - x, t.y - y) > t.r + rad);
  const spot = (d0, d1, rad, a0) => { for (let i = 0; i < 400; i++) { const w = .3 + i * .012, a = a0 + (r() - .5) * w, d = d0 + r() * (d1 - d0) + Math.max(0, i - 200) * .06, x = c + Math.cos(a) * d, y = c + Math.sin(a) * d; if (open(x, y) && free(x, y, rad)) { taken.push({ x, y, r: rad }); return [x, y, a]; } } return null; };
  const well = (x, y) => { x |= 0; y |= 0; for (let v = -5; v <= 5; v++) for (let u = -5; u <= 5; u++) if (u * u + v * v < 30) land[(y + v) * W + x + u] = 0; patch(x, y, 0, region ? ORE_VENT : ORE_CRUDE, 0); };
  const guard = (p, hp) => { for (let i = 0; i < 40; i++) { const a = p[2] + (r() - .5) * (.12 + i * .02), d = Math.hypot(p[0] - c, p[1] - c) - 12 - i * .05, x = Math.round(c + Math.cos(a) * d), y = Math.round(c + Math.sin(a) * d); if (Math.hypot(p[0] - x, p[1] - y) < 11 || taken.some(t => (t.x !== p[0] || t.y !== p[1]) && Math.hypot(t.x - x, t.y - y) < Math.min(t.r, 6) + 5.5)) continue; taken.push({ x, y, r: 7 }); nests.push({ x, y, hp, m: hp, rage: 0, g: 1 }); return; } }; // 본부에서 가는 길목
  const base = r() * 6.283, ring = (L, d0, d1, rad, a, rich, hp) => L.forEach((k, i) => { const p = spot(d0, d1, rad, a + i * 6.283 / L.length); if (!p) return; if (k === ORE_CRUDE || k === ORE_VENT) well(p[0], p[1]); else patch(p[0], p[1], rad - 1.5, k, rich); if (hp) guard(p, hp); });
  if (!region) {
    ring([1, 4, 2], 17, 22, 7, base, 700); // 티어 1: 철, 석재, 구리
    ring([5, 3, 5, 3], 34, 46, 6.5, base + .9, 800); // 티어 2: 석영, 석탄
    ring([6, 6, 6], 72, 88, 6.5, base + 2, 0, 500); // 티어 3: 유정
    ring([9, 10, 9, 10], 108, 138, 7.5, base + .5, 1600, 1300); // 티어 4: 짙은 철, 짙은 구리
  } else {
    ring([1, 4, 2, 5], 17, 22, 6.5, base, 700);
    ring([8, 8, 8], 56, 72, 6.5, base + .8, 0, 700); // 티어 5: 분출구
    ring([7, 7, 7], 66, 84, 7.2, base + 1.8, 900, 1000); // 티어 5: 티타늄
    ring([9, 10], 112, 140, 7.5, base + 2.6, 1600, 1500); }
  const FAR = region ? [1, 1, 2, 2, 4, 5, 5, 1] : [1, 1, 2, 2, 4, 1, 3, 5], FAR2 = region ? [1, 2, 4, 5, 7, 7, 9, 10] : [1, 1, 2, 3, 4, 5, 9, 10], S = 40;
  for (let gy = 0; gy < H / S - 1; gy++) for (let gx = 0; gx < W / S - 1; gx++) { // 나머지 땅
    const x = (gx + .25 + r() * .5) * S + 6, y = (gy + .25 + r() * .5) * S + 6, d = Math.hypot(x - c, y - c), roll = r(), pick = r() * 8 | 0, rad = 4 + r() * 4; if (d < 54 || !free(x, y, rad)) continue;
    if (roll < .6) { taken.push({ x, y, r: rad }); patch(x, y, rad, (d > 135 ? FAR2 : FAR)[pick], 700 + d * 6); } else if (d > D.nest && roll < .88) { taken.push({ x, y, r: 6 }); nests.push({ x: Math.round(x), y: Math.round(y), hp: NEST.hp, rage: 0 }); } }
  for (let i = 0, n = 0; i < 300 && n < 12; i++) { const a = r() * 6.283, d = region ? 90 + r() * 130 : 112 + r() * 124, x = c + Math.cos(a) * d, y = c + Math.sin(a) * d; if (!open(x, y) || !free(x, y, 7)) continue; n++; taken.push({ x, y, r: 6.5 }); well(x, y); }
  return nests;
}

export const Tiers = {
  tier() { let t = 1; TIER.forEach((x, i) => { if (this.level >= x.at) t = i + 1; }); return t; },
  // ---- 자원 드러내기: ore는 보이는 자원만, hid는 땅속의 모든 자원 ----
  expose(L) {
    const on = new Set(); for (const k of L) if (!this.known.has(k)) { this.known.add(k); on.add(ORES.indexOf(k) + 1); } if (!on.size) return false;
    const o = this.ore, h = this.hid; for (let j = 0; j < h.length; j++) if (h[j] && on.has(h[j])) o[j] = h[j]; this._pt = null; this.rev++; return true; },
  oreTech(k) { return Object.keys(TECHS).find(t => TECHS[t].ore?.includes(k)) || null; }, // 이 자원을 드러내는 연구

  // ---- 신형 개조: 지어 둔 설비를 하나씩, 비용과 시간을 들여 바꾼다 ----
  mkCost(t) { const c = {}; for (const k in MK[t].c) c[k] = Math.max(1, Math.round(MK[t].c[k] * this.fx.mkc)); return c; },
  mkTime(t) { return Math.max(TPS, Math.round(MK[t].s * TPS * this.fx.mkt)); },
  mkState(e) { return !e || !MK[e.type] || e.was ? null : e.mk ? 'done' : e.mkT ? 'busy' : this.mks.has(e.type) ? 'ok' : 'lock'; },
  mkNext(e) { // 같은 종류 가운데 아직 구형인 가장 가까운 설비
    let b = null, bd = 1e9; for (const o of this.others || []) { if (o === e || o.type !== e.type || o.mk || o.mkT || o.brk) continue; const d = Math.hypot(o.x - e.x, o.y - e.y); if (d < bd) { bd = d; b = o; } } return b; },
  // kit를 주면 개조 키트 하나로 재료 없이, 절반의 시간에 바꾼다
  upgrade(id, kit) {
    const e = this.ents.get(id), st = this.mkState(e); if (st !== 'ok') return { err: st === 'done' ? '이미 신형입니다' : st === 'busy' ? '개조하는 중입니다' : st === 'lock' ? '신형 연구를 먼저 마치세요' : '신형이 없는 건물입니다' }; if (e.brk) return { err: '고장 난 건물입니다. 먼저 수리하세요' };
    const c = kit ? {} : this.mkCost(e.type); if (kit && !(this.kits > 0)) return { err: '개조 키트가 없습니다' }; for (const k in c) if (this.stock[k] < c[k]) return { err: '재료가 부족합니다', k };
    for (const k in c) { this.stock[k] -= c[k]; this.use(k, c[k]); } if (kit) this.kits--; e.mc = c; e.mkT = e.mk0 = Math.round(this.mkTime(e.type) * (kit ? .5 : 1)); e.busy = false; e.st = 'upg'; this.rev++; return { id }; },
  stepMk(e) { e.busy = false; e.st = 'upg'; if (--e.mkT > 0) return; delete e.mkT; delete e.mk0; e.mk = 1; e.st = 'idle'; this.add1('mk'); this.rev++; this.events.push({ t: 'mk', id: e.id, x: e.x, y: e.y, type: e.type }); },

  // ---- 돌아다니는 균수: 군락을 벗어나 제 땅을 떠돈다. 공격 무리(foes)와 따로 세므로 전투로 치지 않는다 ----
  prey() { const w = this.wild, g = this.guards, q = this.defA; if (!w.length && !g.length && !q.length) return this.foes; const n = this.foes.length + g.length * 1e4; if (this._pk !== this.tick || this._pn !== n) { this._pk = this.tick; this._pn = n; this._pl = this.foes.concat(w, g, q); } return this._pl; }, // 포탑이 겨눌 수 있는 모든 균수
  stepWild() {
    if (this.tick >= this.nextWild) { this.nextWild = this.tick + WILD.gap * TPS; this.breedWild(); } if (!this.wild.length) return;
    for (const f of this.wild) this.roam(f); if (this.wild.some(f => f.hp <= 0)) this.wild = this.wild.filter(f => f.hp > 0); },
  breedWild() {
    if (this.D().free || this.wild.length >= WILD.cap) return null; const L = this.nests.filter(n => !n.young && !this.wild.some(f => f.hx === n.x && f.hy === n.y)); if (!L.length) return null;
    const n = L[this.rand() * L.length | 0], gold = this.rand() < WILD.gold && this.tier() > 1, u = this.rand(), t = gold ? 'scout' : this.region ? u < .6 ? 'ember' : 'ram' : this.tier() < 3 || u < .55 ? 'scout' : u < .85 ? 'ram' : 'spit', q = gold ? 1 : t === 'scout' ? 3 + (this.rand() * 3 | 0) : 2 + (this.rand() * 2 | 0), R = WILD.r[0] + this.rand() * (WILD.r[1] - WILD.r[0]), pk = this.nextId++;
    for (let i = 0; i < q; i++) { const f = { id: this.nextId++, t, x: n.x + this.rand() * 4 - 2, y: n.y + 3 + this.rand() * 2, hp: ENEMY[t].hp * (gold ? 4 : 1), cd: 0, a: 0, sk: 0, pk, hx: n.x, hy: n.y, R }; if (gold) { f.gold = 1; f.mh = f.hp; } this.wild.push(f); } return pk; },
  nearB(x, y, r) { let b = null, bd = r * r + .1; const X = Math.floor(x), Y = Math.floor(y), n = Math.ceil(r); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const d = i * i + j * j; if (d >= bd) continue; const e = this.at(X + i, Y + j); if (e) { bd = d; b = e; } } return b; },
  provoke(f, e) { for (const o of this.wild) if (o.pk === f.pk) { o.mad = this.tick + WILD.mad * TPS; if (e) o.g = e.id; } },
  roam(f) {
    const E = ENEMY[f.t], T = this.tick; if (f.cd > 0) f.cd--; if (f.hp <= 0 || f.fz > T) return;
    if (f.mad > T) { // 성난 동안에는 가까운 건물에 달려든다
      if (this.mech && this.onMech(f, E)) return;
      const q = f.tg; if (this.bite(f, E)) { if (q && !this.ents.has(q) || f.tg && !this.ents.has(f.tg)) { f.tg = 0; if ((f.kn = (f.kn || 0) + 1) >= WILD.fill) { f.kn = 0; f.mad = 0; for (const o of this.wild) if (o.pk === f.pk) { o.cal = T + 120 * TPS; o.mad = 0; o.R = Math.max(8, o.R * .6); } f.tx = f.hx; f.ty = f.hy; f.til = T + 600; } } return; } let g = this.ents.get(f.g); if (!g) { g = this.nearB(f.x, f.y, 9); if (g) f.g = g.id; else { f.mad = 0; f.g = 0; return; } } const s = BUILD[g.type].s / 2; this.walk(f, g.x + s, g.y + s, E.v); return; }
    if ((T + f.id) % 20 === 0 && !(f.cal > T)) { const b = this.nearB(f.x, f.y, WILD.near); if (b) { const s = BUILD[b.type].s / 2, a = Math.atan2(f.y - b.y - s, f.x - b.x - s); if (f.t === 'scout' || this.fx.tame) { f.tx = f.x + Math.cos(a) * 12; f.ty = f.y + Math.sin(a) * 12; f.til = T + 100; f.run = T + 60; } else this.provoke(f, b); } } // 도약종은 달아나고, 큰 종은 성낸다
    if (T >= (f.til || 0)) { // 쉬거나 새 자리로 간다. 무리는 맨 앞의 한 마리를 따라간다
      const L = this.wild.find(o => o.pk === f.pk), c = W / 2; if (L === f || L.tx == null) { f.tx = null; f.til = T + 60 + (this.rand() * 160 | 0); if (this.rand() < .62) for (let i = 0; i < 8; i++) { const a = this.rand() * 6.283, d = f.R * Math.sqrt(this.rand()), x = f.hx + Math.cos(a) * d, y = f.hy + Math.sin(a) * d; if (x < 3 || y < 3 || x > W - 4 || y > H - 4 || Math.hypot(x - c, y - c) < 30 || this.land[(y | 0) * W + (x | 0)]) continue; f.tx = x; f.ty = y; f.til = T + 400; break; } }
      else { f.tx = L.tx + (f.id % 5 - 2) * 1.1; f.ty = L.ty + (f.id % 3 - 1) * 1.4; f.til = T + 60 + f.id % 40; } }
    if (f.tx == null) return; if (Math.hypot(f.tx - f.x, f.ty - f.y) < 1) { f.tx = null; return; } const x0 = f.x, y0 = f.y; this.walk(f, f.tx, f.ty, E.v * (f.run > T ? 1 : f.gold ? .55 : .35)); if (Math.abs(f.x - x0) + Math.abs(f.y - y0) < 1e-4) { f.tx = null; f.sk = 0; } },
  // 배회하던 균수를 잡았을 때
  hunted(f) { this.add1('hunt'); if (this.fx.hunt) { this.stock.bolt += 6 * this.fx.hunt; this.stock.wire += 6 * this.fx.hunt; } if (f.gold) { this.medal += 2; this.kits++; this.add1('gold'); this.events.push({ t: 'gold', x: f.x, y: f.y }); } },
};
// 1.3까지의 저장: 이미 쓰고 있던 자원과 분배기는 연구한 것으로 치고, 지도는 만들 때의 방법을 그대로 쓴다
export function to11(d) {
  const T = new Set(d.techs), L = [...d.ents, ...(d.orders || []), ...(d.other ? [...d.other.ents, ...(d.other.orders || [])] : [])], lv = d.level, made = d.made || {}, split = L.some(e => ['spl', 'mrg', 'split'].includes(e.type));
  if (!String(d.diff).startsWith('free')) { if (lv > 2 || made.quartz || made.glass) T.add('o_quartz'); if (lv > 2 || made.coal || T.has('steel')) T.add('o_coal'); if (lv > 10 || d.other || made.titan_ore) { T.add('o_titan'); T.add('o_vent'); } if (split || lv > 2) T.add('split'); if (split) T.add('split4'); }
  else for (const t in TECHS) if (!TECHS[t].rep) T.add(t);
  const mis = { ...d.mis }; for (const [k, i] of [['prod', 3], ['trip', 2], ['war', 4]]) if (mis[k] > i) mis[k]++; // 중간에 새 임무가 들어갔다
  const builds = d.builds.filter(b => T.has('split') || !['spl', 'mrg', 'split'].includes(b)), more = () => ({ mv: 1, wild: [], nextWild: 0 }); // 두 지역이 같은 배열을 나눠 갖지 않게 따로 만든다
  return { ...d, ...more(), v: 11, techs: [...T], builds, mis, kits: 0, other: d.other && { ...d.other, ...more() } };
}
