// 0.8~1.0에서 더한 체계: 드론, 조건 제어, 신호탑, 임무와 의뢰, 훈장, 두 번째 지역. sim.js가 Sim에 붙인다
import { ITEMS, RECIPES, BUILD, MILESTONES, DRONE, PAD, BOOST, NEST, KIT, SCEN, START, TPS, diffOf } from './data.js';
import { MISSIONS, PERKS, SUPPLY, CON } from './goals.js'; import { perkSec } from './war.js'; import { HELDN } from './traits.js';
import { Sim, W, H, DX, DY, kind, minerOut, ORES } from './sim.js';
const sum = o => { let n = 0; for (const k in o) n += o[k]; return n; };
export const SHARED = ['techs', 'recipes', 'builds', 'level', 'given', 'rep', 'tp', 'tech', 'over', 'shells', 'cpu', 'choice', 'made', 'medal', 'won', 'perk', 'mis', 'cnt', 'scen', 'con', 'nextCon', 'trait', 'picks', 'deal', 'dealN', 'tx', 'kits', 'diary', 'arc', 'mech', 'mids', 'who', 'ctr', 'sup', 'works', 'hz', 'vt', 'sm']; // 두 지역이 함께 쓰는 진행 상황
export const REST = { n: 12, min: 12 }; // 한 번의 싸움에서 건물을 이만큼 잃으면, 이만큼(분)은 다음 공격이 오지 않는다. 다시 지을 틈을 준다
export const More = {
  D() { return diffOf(this.diff); },
  total() { return this.tick + (this.other?.tick || 0); }, // 두 지역을 합친 플레이 시간
  add1(k, n = 1) { this.cnt[k] = (this.cnt[k] || 0) + n; },
  // ---- 연결 계산에서 함께 하는 일 ----
  linkMore(all) {
    this.ports8 = all.filter(e => e.type === 'dport'); for (const e of this.ports8) e.inc = 0; for (const e of this.ports8) for (const f of e.fl) if (f.n && !f.bk) { const u = this.ents.get(f.to); if (u?.fl) u.inc += f.n; }
    this.conds = all.filter(e => e.cond); for (const e of all) if (e.bc) { delete e.bc; delete e._m; }
    for (const b of all) if (b.type === 'beacon') { const R = BUILD.beacon.range, seen = new Set(); b._t = []; for (let y = Math.max(0, b.y - R); y < Math.min(H, b.y + 2 + R); y++) for (let x = Math.max(0, b.x - R); x < Math.min(W, b.x + 2 + R); x++) { const i = this.grid[y * W + x]; if (!i || seen.has(i)) continue; seen.add(i); const t = this.ents.get(i); if (t && ['miner', 'craft', 'lab', 'pump'].includes(kind(t.type))) { b._t.push(t); (t.bc ||= []).push(b); delete t._m; } } }
  },
  boostOf(e, o) { let n = 0; for (const b of e.bc) { if (!b.bon || !b.mods) continue; if (++n > BOOST.max) break; for (const m of b.mods) { const q = ITEMS[m].mod; for (const k in q) o[k] += q[k] * BOOST.eff; } } return n; },
  stepBeacon(e) { const on = !!e.net?.sup && e.net.sat >= .5 && !!e.mods; if (on !== !!e.bon) { e.bon = on; for (const t of e._t || []) delete t._m; } e.busy = !!e.net?.sup && !!e.mods; e.st = !e.net?.sup ? 'nopower' : !e.mods ? 'nomod' : on ? 'run' : 'low'; },

  // ---- 조건 제어: 본부 재고를 보고 설비를 멈추거나 돌린다. 경계에서 10% 여유를 두어 깜빡이지 않는다 ----
  setCond(id, c) { const e = this.ents.get(id); if (!e || !condable(e.type)) return false; if (!c) { if (e.hd) this.hold(e, false); delete e.cond; delete e.hd; } else { if (!ITEMS[c.k] || !['<', '>'].includes(c.op) || !(c.n > 0)) return false; e.cond = { k: c.k, op: c.op, n: Math.round(c.n) }; const b = c.b; if (b && ITEMS[b.k] && ['<', '>'].includes(b.op) && b.n > 0) { e.cond.j = c.j === 'or' ? 'or' : 'and'; e.cond.b = { k: b.k, op: b.op, n: Math.round(b.n) }; } this.judge(e, true); } this.conds = [...this.ents.values()].filter(e => e.cond); this.rev++; return true; },
  hold(e, on) { if (on) e.hd = 1; else delete e.hd; if (kind(e.type) === 'pole' && !e.off === on) { if (on) e.off = 1; else delete e.off; this.dirty = true; this.rev++; } },
  part(c, first) { const { k, op, n } = c, v = this.stock[k] || 0, was = !!c.h, h = first ? op === '<' ? v >= n : v < n : op === '<' ? was ? v >= n * .9 : v >= n : was ? v < n : v < n * .9; if (h) c.h = 1; else delete c.h; return h; }, // 조건 하나가 멈추라고 하는가
  judge(e, first) { const c = e.cond; if (c.h == null && e.hd && !c.b) c.h = 1; /* 1.4 저장에는 조건마다의 상태가 없다 */ const a = this.part(c, first), b = c.b && this.part(c.b, first), h = !c.b ? a : c.j === 'or' ? a && b : a || b; if (h !== !!e.hd) this.hold(e, h); }, // 그리고 = 둘 다 맞아야 작동, 또는 = 하나만 맞아도 작동

  // ---- 운반 드론: 날아가는 드론은 출발, 도착, 귀환 시각만 기억해서 수백 대여도 가볍다 ----
  drones() { return DRONE.n + this.bonus.dron; },
  wing(empty) { return DRONE.v * this.bonus.wing * this.fx.wing * (empty ? this.fx.empty : 1); }, // 한 틱에 나는 칸
  hover() { return Math.round(DRONE.turn / this.bonus.dock / this.fx.dock); }, // 한 번 싣거나 내리는 틱 수
  carry() { return Math.round((DRONE.carry + this.bonus.carry) * this.fx.cargo); },
  heldIn(e) { return sum(e.inv); },
  dropFor(e, k, n) { const R = BUILD.dport.range; let b = null, bs = -1e9; for (const u of this.ports8) { if (u === e || u.sm !== 'drop' || u.flt && u.flt !== k || !u.net?.sup) continue; const d = Math.hypot(u.x - e.x, u.y - e.y); if (d > R) continue; const r = BUILD.dport.cap - sum(u.inv) - u.inc; if (r < Math.min(n, this.carry())) continue; const v = (u.flt ? 1000 : 0) + r / BUILD.dport.cap * 100 - d * .3; if (v > bs) { bs = v; b = u; } } return b; },
  stepDrone(e) {
    const T = this.tick; if (e.fl.length) { let done = false; for (const f of e.fl) {
      if (f.n && !f.bk && T > f.u && T < f.b) { const u = this.ents.get(f.to); if (u?.fl && u.sm === 'drop' && (!u.flt || u.flt === f.k)) { const q = Math.min(f.n, f.n - f.w + Math.floor(f.w * (T - f.u) / f.l), BUILD.dport.cap - sum(u.inv)); if (q > 0) { u.inv[f.k] = (u.inv[f.k] || 0) + q; f.n -= q; u.inc -= q; u.bz = T; this.add1('haul', q); } } } // 내려앉아 조금씩 내린다
      if (f.n && !f.bk && T >= f.b) { const u = this.ents.get(f.to), q = u?.type === 'dport' && u.sm === 'drop' && (!u.flt || u.flt === f.k) ? Math.min(f.n, BUILD.dport.cap - sum(u.inv)) : 0; if (u?.fl) u.inc -= f.n; if (q > 0) { u.inv[f.k] = (u.inv[f.k] || 0) + q; f.n -= q; u.bz = T; this.add1('haul', q); } if (f.n) f.bk = 1; }
      if (T >= f.r) { if (f.n) e.inv[f.k] = (e.inv[f.k] || 0) + f.n; f.z = 1; done = true; } } if (done) e.fl = e.fl.filter(f => !f.z); }
    if (!e.net?.sup) { e.busy = false; e.st = 'nopower'; return; } e.busy = e.fl.length > 0 || T - (e.bz ?? -99) < 20;
    if (e.sm === 'drop') { e.st = sum(e.inv) >= BUILD.dport.cap ? 'full' : e.busy ? 'run' : 'wait'; return; }
    if ((T + e.id) % 10) return; let k = null; for (const i in e.inv) if (e.inv[i] > 0 && (!k || e.inv[i] > e.inv[k])) k = i; e.st = e.fl.length ? 'run' : 'wait'; if (!k) { e.lt = T; return; }
    const c = this.carry(); if (e.fl.length >= this.drones() || e.inv[k] < c && T - (e.lt || 0) < DRONE.wait) return; let u = null; for (const i of [k, ...Object.keys(e.inv).filter(i => i !== k && e.inv[i] > 0)]) if (u = this.dropFor(e, i, e.inv[i])) { k = i; break; } if (!u) { if (!e.fl.length) e.st = 'nodrop'; return; }
    const n = Math.min(c, e.inv[k]), D = Math.hypot(u.x - e.x, u.y - e.y), t = Math.ceil(D / this.wing()), l = this.hover(); e.inv[k] -= n; if (!e.inv[k]) delete e.inv[k]; u.inc += n; e.fl.push({ to: u.id, x: u.x, y: u.y, k, n, w: n, a: T, l, u: T + l + t, b: T + 2 * l + t, r: T + 2 * l + t + Math.ceil(D / this.wing(true)) }); e.lt = T; e.st = 'run'; },
  droneRate(e) { let d = 1e9; for (const u of this.ports8) if (u !== e && u.sm !== e.sm) d = Math.min(d, Math.hypot(u.x - e.x, u.y - e.y)); if (d > BUILD.dport.range) return 0; return this.drones() * this.carry() * 60 * TPS / (Math.ceil(d / this.wing()) + Math.ceil(d / this.wing(true)) + 2 * this.hover() + 5); },
  // 본부 밖에 쌓인 물건: 적재함, 역, 드론 기지
  away() { const o = {}; for (const e of this.others || []) if (e.inv && ['chest', 'station', 'drone', 'pad'].includes(kind(e.type))) for (const k in e.inv) o[k] = (o[k] || 0) + e.inv[k]; return o; },

  // ---- 화물 발사대와 두 지역 ----
  stepPad(e) { const n = sum(e.inv); if (!e.net?.sup) { e.busy = false; e.st = 'nopower'; return; } if (!this.other) { e.busy = false; e.st = 'noland'; return; } if (e.cd > 0) { e.cd--; e.busy = true; e.st = 'run'; return; } if (!n) { e.t0 = this.tick; e.busy = false; e.st = 'wait'; return; } e.t0 ??= this.tick; e.busy = true; e.st = 'run'; if (n < PAD.load && this.tick - e.t0 < PAD.wait || e.net.sat < .3) return;
    const c = {}; let left = PAD.load; for (const k in e.inv) { const q = Math.min(left, e.inv[k]); if (q <= 0) continue; c[k] = q; left -= q; if (!(e.inv[k] -= q)) delete e.inv[k]; } this.ship.push({ c, t: this.tick + PAD.fly }); this.add1('ship', PAD.load - left); e.lf = this.tick; e.cd = 60; e.t0 = this.tick; this.events.push({ t: 'launch', x: e.x + 2, y: e.y + 2 }); },
  fillPad(id, k, n) { const e = this.ents.get(id); if (e?.type !== 'pad') return 0; const q = Math.min(n, this.stock[k] || 0, BUILD.pad.cap - sum(e.inv)); if (q <= 0) return 0; this.stock[k] -= q; e.inv[k] = (e.inv[k] || 0) + q; e.t0 ??= this.tick; return q; },
  stepRegion() { // 20틱마다
    const o = this.other; if (!o) return; if (this.ship.length && this.ship[0].t <= this.tick) for (const s of this.ship.splice(0, 1)) for (const k in s.c) o.stock[k] = (o.stock[k] || 0) + s.c[k];
    if (this.tick % 1200 === 0) { this.expH.push(this.expR); this.expR = {}; if (this.expH.length > 10) this.expH.shift(); const ex = o.exp || {}; for (const k in ex) { this.impA[k] = (this.impA[k] || 0) + ex[k]; const q = Math.floor(this.impA[k]); if (q) { this.impA[k] -= q; this.stock[k] += q; } } } },
  exports() { const o = {}, n = this.expH.length; if (n) for (const h of this.expH) for (const k in h) o[k] = Math.round(((o[k] || 0) + h[k] / n) * 100) / 100; return o; }, // 컨베이어로 발사대에 실은 양의 분당 평균
  canTravel() { return this.level >= 11 && this.known.has('titan_ore') /* 고원에는 원유가 없어 거기서는 이 연구를 할 수 없다 */ && !this.pend && !this.foes.length && !this.hz.cur; },
  // 다른 지역으로 옮긴다. 떠난 지역은 저장된 채 멈추고 공격받지 않는다
  travel() {
    if (!this.canTravel()) return null; if (['raid', 'meteor', 'clean', 'power', 'ammo'].includes(this.con?.t)) this.endCon(null); /* 자리가 정해진 의뢰는 두고 떠난다 */ for (const s of this.ship.splice(0)) { this.lateShip ||= {}; for (const k in s.c) this.lateShip[k] = (this.lateShip[k] || 0) + s.c[k]; } const exp = this.exports(), cargo = this.lateShip || {}; delete this.lateShip; const here = this.save(); delete here.other; here.exp = exp; let s;
    if (this.other) { const d = { ...this.other, v: here.v }; for (const k of SHARED) d[k] = here[k]; s = Sim.load(d); } else { s = new Sim(this.seed + 5003, this.diff, 1 - this.region); for (const k in s.stock) s.stock[k] = KIT[k] || 0; const d = structuredClone(here); for (const k of SHARED) s[k] = d[k]; s.techs = new Set(); for (const k of ['recipes', 'builds']) s[k] = new Set(d[k]); s.reapply(d.techs); s.nextWave = 22 * 60 * TPS; s.rebuild(); }
    for (const k of SHARED) delete here[k]; s.wv0 = Math.max(0, Math.round(here.wave * .4 * (this.D().tough ?? 0)) - s.wave); /* 새 땅의 적도 앞선 싸움만큼 자라 있다 */ s.other = here; s.landMech(this.tick); for (const k in cargo) s.stock[k] = (s.stock[k] || 0) + cargo[k]; return s; },
  // 저장이나 다른 지역에서 이어받은 연구와 혜택을 능력치에 다시 적용한다
  reapply(techs) { for (const t of techs) this.applyTech(t, true); for (const t in this.rep) for (let i = 0; i < this.rep[t]; i++) this.applyTech(t, true); for (const p in this.perk) for (let i = 0; i < this.perk[p]; i++) this.usePerk(p); this.fitTraits(); },

  // ---- 임무 ----
  mission(t) { if (t === 'red' && !this.other) return null; return MISSIONS[t][this.mis[t] || 0] || null; },
  reward(rw) { for (const k in rw) if (k === 'cpu') this.cpu += rw[k]; else if (k === 'kit') this.kits += rw[k]; else if (k === 'medal') this.medal += rw[k]; else if (k === 'won') this.won += rw[k]; else if (k === 'shell') { this.shells += rw[k]; this.offer(); } else this.stock[k] += rw[k]; },
  stepGoals() { // 2초마다
    if (this.D().free) return; for (const t in MISSIONS) { const m = this.mission(t); if (m && m.v(this) >= m.n2) { const rw = this.misCpu(t) ? { ...m.rw, cpu: 1 } : m.rw; this.mis[t] = (this.mis[t] || 0) + 1; this.reward(rw); this.events.push({ t: 'mis', m, rw, track: t }); } }
    if (this.fight && !this.foes.length) { const n = (this.cnt.lostB || 0) - this.fight.lost, w = this.fight.n; this.fight = null; if (w) { const h = this.cnt.held || 0; this.add1('held', w); if (Math.floor((h + w) / HELDN) > Math.floor(h / HELDN)) this.earn('held'); if (!n) this.add1('clean', w); if (this.lucky(this.fx.blood)) this.earn('blood'); } if (n >= REST.n) this.nextWave = Math.max(this.nextWave, this.tick + REST.min * 1200); this.events.push({ t: 'held', n }); this.askNow('war'); }
    this.stepCon(); this.stepScen(); },

  // ---- 긴급 의뢰: 받을지 말지는 고를 수 있고, 실패해도 잃는 것은 없다 ----
  stepCon() {
    const c = this.con, M = 1200; if (this.level < 2) return; const now = this.total(); if (!this.nextCon) this.nextCon = now + CON.first * M;
    if (!c) { if (now >= this.nextCon) { this.con = this.makeCon(); this.nextCon = now + 4 * M; if (this.con) { const i = this.cnt.offer || 0; this.add1('offer'); if (this.luck('con', i)) this.con.rw.cpu = 1; } if (this.con) this.events.push({ t: 'con', c: this.con }); } return; }
    if (!c.on) { if (now >= c.end) this.endCon(null); return; }
    if (c.t === 'rate') { c.p = this.rate(c.k) >= c.n ? (c.p || 0) + 40 : Math.max(0, (c.p || 0) - 40); if (c.p >= c.hold) return this.endCon(true); } if (c.t === 'clean') { c.p = this.emit <= c.n ? (c.p || 0) + 40 : 0; if (c.p >= c.hold) return this.endCon(true); }
    if (c.t === 'power') { const w = this.trouble() !== 'power'; c.p = w ? (c.p || 0) + 40 : 0; if (c.p >= c.hold) return this.endCon(true); } if (c.t === 'ammo') { c.p = this.dryGuns() ? 0 : (c.p || 0) + 40; if (c.p >= c.hold) return this.endCon(true); }
    if (c.t === 'hunt') { c.h0 ??= this.cnt.hunt || 0; c.p = (this.cnt.hunt || 0) - c.h0; if (c.p >= c.n) return this.endCon(true); }
    if (c.t === 'meteor' && !this.finds.some(f => f.x === c.x && f.y === c.y)) return this.endCon(true);
    if (c.t === 'raid') { if (!c.go && now >= c.at) { c.go = 1; const n = this.nests.find(n => n.x === c.x && n.y === c.y) || this.nearNest(); c.l0 = this.cnt.lostB || 0; if (!n) return this.endCon(true); this.raid(n, c.n); } else if (c.go) { const l = (this.cnt.lostB || 0) - c.l0; c.p = this.foes.length; if (l > c.lose) return this.endCon(false); if (!this.foes.length) return this.endCon(true); } }
    if (now >= c.end) this.endCon(false); },
  dryGuns() { return (this.turrets || []).filter(e => e.type === 'turret' && e.st === 'noammo').length; },
  trouble() { const n = this.hub.net; return n && n.dem > n.sup * 1.05 && n.sup > 0 ? 'power' : this.dryGuns() > 1 ? 'ammo' : null; }, // 지금 공장에 생긴 문제
  makeCon() {
    const R = () => this.rand(), pick = L => L[R() * L.length | 0], now = this.total(), M = 1200, lv = this.level, T = ['deliver', 'deliver', 'rate', 'meteor']; if (this.wave > 1 && this.nests.length && !this.D().scen) T.push('raid'); if (this.emit > 40) T.push('clean'); if (this.wild.length > 5 && this.turrets?.length) T.push('hunt'); const prev = this.lastCon, t = pick(T.filter(t => t !== this.lastCon || t === 'deliver')); this.lastCon = t; const base = { t, on: 0, end: now + CON.offer * M, rw: { ...this.supply(lv + 1), medal: 1 } };
    const bad = this.trouble(); if (bad && bad !== prev) { this.lastCon = bad; return { ...base, t: bad, n: bad === 'ammo' ? this.dryGuns() : 0, hold: bad === 'ammo' ? 600 : 1200, min: 10, rw: { ...base.rw, medal: 2 } }; }
    const made = Object.keys(ITEMS).filter(k => !ITEMS[k].raw && !ITEMS[k].fl && !ITEMS[k].mod && !ITEMS[k].lab && this.rate(k) >= 2);
    if (t === 'meteor') { for (let i = 0; i < 60; i++) { const d = 28 + R() * 40, a = R() * 6.283, x = W / 2 + Math.cos(a) * d | 0, y = H / 2 + Math.sin(a) * d | 0, j = y * W + x; if (this.land[j] || this.hid[j] || this.grid[j] || this.finds.some(f => Math.hypot(f.x - x, f.y - y) < 5)) continue; this.finds.push({ x, y, k: 'meteor' }); return { ...base, x, y, on: 1, end: now + 10 * M }; } return null; }
    if (t === 'raid') { const n = this.nearNest(); return { ...base, x: n.x, y: n.y, n: Math.round(this.waveSize()) + 2, lose: 3, min: 10, rw: { ...base.rw, medal: 2 } }; }
    if (t === 'hunt') return { ...base, n: 4 + Math.min(6, lv >> 1), min: 15, rw: { ...base.rw, medal: 2, kit: 1 } };
    if (t === 'clean') return { ...base, n: Math.round(this.emit * .85), hold: 2 * M, min: 12 };
    if (!made.length) return null; const k = pick(made), r = this.rate(k), five = v => Math.max(10, Math.round(v / 5) * 5); return t === 'rate' ? { ...base, k, n: Math.ceil(r * 1.3 + 1), hold: 2 * M, min: 12, rw: { ...base.rw, medal: 2 } } : { ...base, k, n: Math.min(3000, five(r * 5 + Math.min(this.stock[k], r * 20) * .3)), min: 10 }; },
  acceptCon() { const c = this.con; if (!c || c.on) return false; const now = this.total(); c.on = 1; c.end = now + c.min * 1200; if (c.t === 'raid') c.at = now + 90 * TPS; return true; },
  giveCon() { const c = this.con; if (c?.t !== 'deliver' || this.stock[c.k] < c.n) return false; this.stock[c.k] -= c.n; this.use(c.k, c.n); if (!c.on) c.on = 1; this.endCon(true); return true; },
  endCon(ok) { const c = this.con; this.con = null; this.nextCon = this.total() + (CON.gap[0] + this.rand() * (CON.gap[1] - CON.gap[0])) * 1200 * (ok === null ? .6 : 1); if (c.t === 'meteor' && !ok) this.finds = this.finds.filter(f => f.x !== c.x || f.y !== c.y); if (ok) { this.reward(c.rw); this.medal += this.fx.con; this.add1('con'); } this.events.push({ t: 'conEnd', c, ok }); this.rev++; },
  raid(n, size) { const i0 = this.foes.length; this.fight ||= { lost: this.cnt.lostB || 0, n: 0 }; for (let i = 0; i < size; i++) this.spawn(this.breed(this.wave, this.rand()), n.x + this.rand() * 6 - 3, n.y + this.rand() * 6 - 3); this.toughen(i0); this.events.push({ t: 'wave', n: size, x: n.x, y: n.y }); },
  breed(w, r) { if (this.region) return w >= 6 && r < .1 ? 'siege' : r > .26 && r < .35 ? 'shell' : r < .35 ? 'ram' : r > .96 ? 'mend' : r > .82 ? 'spit' : r > .74 ? 'burst' : 'ember'; return w >= 11 && r < .04 ? 'split' : w >= 9 && r < .12 ? 'siege' : w >= 8 && r > .32 && r < .4 ? 'shell' : w >= 3 && r < .4 ? 'ram' : w >= 10 && r > .96 ? 'mend' : w >= 6 && r > .82 ? 'spit' : w >= 4 && r > .73 ? 'dart' : w >= 5 && r > .67 ? 'burst' : 'scout'; },

  // ---- 훈장 ----
  // 이번과 다음 목표의 납품 품목은 한 번이라도 직접 만든 뒤에만 보급한다 (보급만으로 단계를 건너뛰지 않게)
  supply(i) { for (i = Math.min(i, SUPPLY.length - 1); i >= 0; i--) { const c = { ...SUPPLY[i] }; for (const g of [MILESTONES[this.level], MILESTONES[this.level + 1]]) for (const k in g?.need || {}) if (!this.made[k]) delete c[k]; if (Object.keys(c).length) return c; } return { iron: 120 }; },
  perkCost(p) { return p === 'card' ? Math.min(10, PERKS.card.c + (this.cnt.buy || 0)) : PERKS[p].c; },
  buyPerk(p) { const P = PERKS[p]; if (!P || this.medal < this.perkCost(p) || (this.perk[p] || 0) >= P.max || this.working('perk', p)) return false; this.medal -= this.perkCost(p); if (p === 'card') { this.add1('buy'); this.earn('buy'); } else if (p === 'box') this.reward(this.supply(this.level + 2)); else if (p === 'calm') { this.nextWave = Math.max(this.nextWave, this.tick + 10 * 1200); this.pend = null; } else this.startWork('perk', p, perkSec(this.perk[p] || 0)); this.dirty = true; return true; },
  usePerk(p) { const b = this.bonus; if (p === 'hubp') b.hub += 40; if (p === 'hand') b.hand++; if (p === 'dig') b.drill += .06; if (p === 'gun') b.dmg += .1; if (p === 'lab') b.lab += .12; if (p === 'dron') b.dron++; },

  // ---- 도전 지도의 승패 ----
  stepScen() { const S = this.D().S; if (!S || this.scen) return; const end = r => { this.scen = r; this.scenT = this.total(); this.events.push({ t: 'scen', ok: r === 'win', S }); }; if (S.goal && this.level >= S.goal || S.wave && this.wave >= S.wave && !this.foes.length && !this.pend) return end('win'); if (S.limit && this.total() > S.limit * 1200) return end('fail'); if (S.emit) { this.over2 = this.emit > S.emit ? (this.over2 || 0) + 40 : 0; if (this.over2 > 2400) end('fail'); } },
};
export const condable = t => ['pole', 'craft', 'miner', 'pump', 'arm'].includes(kind(t));
export const nestHp = n => n.cap ? n.m : n.big ? NEST.big : n.m || NEST.hp;
