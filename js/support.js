// 1.23에서 더한 본부의 전투 지원: 궤도 포격, 급속 냉각, 긴급 보호막을 본래 공장에서도 쓰고, 공장의 물건으로 키운다. 긴급전투지원과 전투 보급도 여기에 있다. sim.js가 Sim에 붙인다
import { growOf } from './trade.js'; import { BUILD, TPS } from './data.js'; import { W, H } from './sim.js';
// 전투 시뮬레이션과 함께 쓰는 지원 기능. cd = 시뮬레이션의 대기시간(초), cd2 = 본래 공장의 대기시간, r = 범위, c = 본래 공장에서 한 번 쓸 때 드는 물건, up = 강화 두 단계마다 바뀌는 재료
export const SKILL = {
  strike: { n: '궤도 포격', d: '고른 곳의 둘레 7.5칸에 포탄 열네 발이 쏟아집니다', cd: 45, cd2: 60, r: 7.5, c: { ammo: 30, bolt: 40, brick: 30 }, u: '피해 12% 증가', up: [{ bolt: 150, brick: 150 }, { concrete: 150, steel: 80 }, { concrete: 250, motor: 40, ammo2: 60 }, { concrete: 300, chip: 40, shell: 15 }, { alloy: 60, cell: 60, shell: 30 }] },
  frost:  { n: '급속 냉각', d: '둘레 7칸의 적을 9초 동안 얼리고, 그동안 새로 들어온 적은 이동과 공격이 80% 느려집니다', cd: 40, cd2: 50, r: 7, c: { glass: 20, copper: 40, brick: 20 }, u: '얼리는 시간 0.5초, 범위 3% 증가', up: [{ glass: 120, copper: 150 }, { glass: 180, steel: 80 }, { concrete: 150, motor: 40, board: 60 }, { concrete: 250, resin: 80, chip: 30 }, { alloy: 60, cell: 80, chip: 60 }] },
  dome:   { n: '긴급 보호막', d: '둘레 9칸의 건물이 17초 동안 다치지 않고 내구도 25%를 되찾습니다', cd: 70, cd2: 90, r: 9, c: { brick: 50, glass: 12, wire: 40 }, u: '지속 시간 0.8초, 회복 3%, 범위 3% 증가', up: [{ brick: 200, wire: 150 }, { concrete: 200, bearing: 80 }, { concrete: 300, board: 80, steel: 150 }, { concrete: 400, cell: 50, servo: 50 }, { alloy: 80, chip: 80, cell: 80 }] },
};
// 궤도 포격: n발이 lead틱 뒤부터 gap틱마다 떨어진다. mul = 한 발의 피해 비율(예전 여섯 발과 모두 합친 세기가 비슷하다), fly = 떨어지는 모습이 보이는 시간
export const BOMB = { n: 14, lead: 24, gap: 5, mul: .65, r: 4.5, fly: 15, end: 100 };
export const bombAt = (f, i) => { const a = i * 2.4 + f.a, d = i ? .9 + 5.25 * (i / (BOMB.n - 1)) ** .7 : 0; return [f.x + Math.cos(a) * d, f.y + Math.sin(a) * d, f.a + BOMB.lead + i * BOMB.gap]; };
// 냉각과 보호막의 지속 시간(틱). P = 강화 배수. 1.26에서 냉각은 5초, 보호막은 10초 늘었고, 강화로 느는 양은 그대로다. 모체종은 얼음을 일찍 깬다
export const coldT = P => Math.round(180 + 80 * (P - 1)), coldQ = P => Math.round(68 + 30 * (P - 1)), domeT = P => Math.round(340 + 140 * (P - 1)), CHILL = .8;
export const SUPMAX = 10, SUPTIER = 2;
// 긴급전투지원: n = 기체 수, part = 내 전투 기체에 견준 성능, sec = 싸우는 시간, cd = 다시 부르기까지, far = 본부에서 나가는 한도
export const AID = { k: 3, part: .8, sec: 300, cd: 600, far: 46, fall: 50, calm: 8 };
// 전투 보급: 싸우는 동안 10초마다 본부 창고에서 쓰고, 그동안 모든 전투 기체가 효과를 받는다
export const FEED = {
  ap:    { n: '철갑탄 장전', d: '전투 기체의 피해 20% 증가', c: { ammo2: 6 }, v: .2 },
  plate: { n: '덧댐 장갑판', d: '전투 기체가 받는 피해 20% 감소', c: { concrete: 6, brick: 4 }, v: .2 },
  weld:  { n: '현장 용접', d: '싸우는 중에도 전투 기체가 1초마다 내구도 0.6% 회복', c: { steel: 2, coal: 6 }, v: .006 },
};
export const MERCY = { r: 30, p: .2, hub: .04 }; // 본부 둘레 30칸 안에서 건물을 부순 적이 돌아갈 확률. 본부는 내구도가 4% 깎일 때마다 한 채로 친다
export const freshSup = () => ({ cd: {}, lv: {}, fx: [], on: {}, u: {}, aid: null, acd: 0 });
const C = 256.5;

export const Support = {
  supOn() { return !this.ar && !this.D().S && (this.D().free || this.tier() >= SUPTIER); },
  supLv(k) { return this.sup.lv[k] || 0; },
  supPow(k) { return 1 + .12 * this.supLv(k); },
  supR(k) { return SKILL[k].r * (k === 'strike' ? 1 : 1 + .03 * this.supLv(k)); },
  // ---- 지원 기능 ----
  skCd(k) { return Math.round(SKILL[k].cd2 * TPS * .95 ** this.supLv(k) * this.fx.ac); },
  skLeft(k) { return Math.max(0, (this.sup.cd[k] || 0) - this.total()); },
  skErr(k) { const S = SKILL[k]; if (!S) return '없는 기능입니다'; if (!this.supOn()) return '티어 2부터 쓸 수 있습니다'; const w = this.skLeft(k); if (w) return `${S.n}: ${Math.ceil(w / TPS)}초 뒤에 다시 쓸 수 있습니다`; for (const q in S.c) if (!(this.stock[q] >= S.c[q])) return 'need:' + q; return null; },
  cast(k, x, y) {
    if (this.lost || this.skErr(k)) return false; const S = SKILL[k], T = this.tick, P = this.supPow(k), r = this.supR(k); for (const q in S.c) { this.stock[q] -= S.c[q]; this.use(q, S.c[q]); } this.sup.cd[k] = this.total() + this.skCd(k); const f = { k, x, y, r, a: T, b: T };
    if (k === 'strike') { f.b = T + BOMB.end; f.n = 0; } else if (k === 'frost') this.chillCast(f, P);
    else { f.b = T + domeT(P); for (const e of this.ents.values()) { const s = BUILD[e.type].s / 2; if (!e.was && Math.hypot(e.x + s - x, e.y + s - y) < r) { const m = BUILD[e.type].hp; e.hp = Math.min(m, e.hp + m * .25 * P); } } }
    if (f.b > T) this.sup.fx.push(f); this.add1('sup'); this.events.push({ t: 'scast', k, x, y, r }); return true; },
  // 냉각: 안에 있던 적은 얼고, 냉기가 남아 있는 동안 새로 들어온 적은 이동과 공격이 80% 느려진다 (cl = 느려진 상태가 끝나는 틱)
  chillCast(f, P) { const T = this.tick; f.b = T + coldT(P); for (const o of this.prey()) if (o.hp > 0 && !o.df && Math.hypot(o.x - f.x, o.y - f.y) < f.r) o.fz = Math.max(o.fz || 0, T + (o.t === 'queen' ? coldQ(P) : coldT(P))); },
  chillStep(L) { const T = this.tick; for (const f of L) if (f.k === 'frost' && f.b > T) for (const o of this.prey()) if (o.hp > 0 && !o.df && Math.hypot(o.x - f.x, o.y - f.y) < f.r) o.cl = T + 3; },
  // 느려진 적은 다음 공격까지의 시간도 다섯 틱에 한 번만 줄어든다
  cool(f) { if (f.cd > 0 && !(f.cl > this.tick && this.tick % 5)) f.cd--; },
  supShield(e) { const s = BUILD[e.type].s / 2; return this.sup.fx.some(f => f.k === 'dome' && f.b > this.tick && Math.hypot(e.x + s - f.x, e.y + s - f.y) < f.r); },
  strikeDmg() { return 120 * BOMB.mul * (1 + .45 * (this.tier() - 1)) * this.supPow('strike') * this.bonus.dmg * this.fx.ab; },
  stepSupFx() { const T = this.tick, L = this.sup.fx; if (T % 2 === 0) this.chillStep(L); for (const f of L) if (f.k === 'strike' && f.n < BOMB.n && T >= bombAt(f, f.n)[2]) { const [x, y] = bombAt(f, f.n++), D = this.strikeDmg(); this.events.push({ t: 'bomb', x, y }); for (const o of this.prey()) if (o.hp > 0 && Math.hypot(o.x - x, o.y - y) < BOMB.r) this.hit(o, D); for (const n of [...this.nests]) if (Math.hypot(n.x + .5 - x, n.y + .5 - y) < BOMB.r) { this.provokeNest(n); this.hurtNest(n, D * .35, 1); } } if (!this.sup.fx.some(f => f.b <= T)) return; const E = this.sup.fx.filter(f => f.b <= T); this.sup.fx = this.sup.fx.filter(f => f.b > T); for (const f of E) if (f.k === 'rage') this.angrySend(f); },
  // 지원 포격을 처음 맞은 군락은 본부를 향해 무리를 보낸다
  provokeNest(n) {
    if (n.sk || this.ar || !this.manMul()) return false; n.sk = 1; const T = this.tick; this.sup.fx.push({ k: 'rage', x: n.x, y: n.y, r: 0, a: T, b: T + 50, n: this.angryN(n) }); return true; },
  angryN(n) { return Math.max(8, Math.round(this.waveSize() * (n.cap ? 1.5 : n.young ? .5 : .8 + .1 * this.rankOf(n)))); },
  // 포격이 그친 뒤에 몰려나온다
  angrySend(n) { const N = n.n; this.fight ||= { lost: this.cnt.lostB || 0, n: 0 }; this.fight.n++; for (let i = 0; i < N; i++) this.spawn(this.breed(Math.max(1, this.wave), this.rand()), Math.max(2, Math.min(W - 3, n.x + this.rand() * 6 - 3)), Math.max(2, Math.min(H - 3, n.y + this.rand() * 6 - 3))); this.events.push({ t: 'angry', x: n.x, y: n.y, n: N }); },
  // ---- 강화: 공장의 물건과 돈으로 ----
  supCost(k) { const n = this.supLv(k), c = SKILL[k].up[Math.min(4, n >> 1)]; return Object.fromEntries(Object.entries(c).map(([q, v]) => [q, Math.round(v * (n % 2 ? 1.5 : 1) * growOf('mat', n))])); },
  supPay(k) { return this.mechPay(this.supLv(k) * 1.6 | 0) * 2; },
  upSup(k) { const n = this.supLv(k); if (!SKILL[k] || !this.supOn()) return { err: '아직 강화할 수 없습니다' }; if (n >= SUPMAX) return { err: '끝까지 올렸습니다' }; if (this.working('sup', k)) return { err: '이미 강화하는 중입니다' }; const c = this.supCost(k), w = this.supPay(k); for (const q in c) if (!(this.stock[q] >= c[q])) return { err: '재료가 부족합니다' }; if (this.won < w) return { err: '돈이 부족합니다. 본부 창고의 물건을 팔아 모으세요' }; for (const q in c) { this.stock[q] -= c[q]; this.use(q, c[q]); } this.won -= w; this.startWork('sup', k, 20 + 15 * n); return { ok: 1, sec: 20 + 15 * n }; },
  // ---- 긴급전투지원 ----
  threat() { return this.foes.some(f => f.hp > 0 && !f.rt) || !!this.pend || !!this.hz.cur; },
  aidLeft() { return Math.max(0, this.sup.acd - this.total()); },
  aidErr() { const m = this.mech; if (!this.supOn()) return '티어 2부터 쓸 수 있습니다'; if (!m || m.mk) return '전투 기체를 먼저 만들어야 부를 수 있습니다'; if (this.sup.aid) return '지원 기체가 싸우는 중입니다'; const w = this.aidLeft(); if (w) return `${Math.floor(w / 1200)}분 ${Math.ceil(w % 1200 / TPS)}초 뒤에 다시 부를 수 있습니다`; if (!this.threat()) return '공격이 올 때만 부를 수 있습니다'; return null; },
  callAid() {
    const e = this.aidErr(); if (e) return { err: e }; const T = this.tick, m = this.mech, L = this.aidWays(), h = this.hub; this.sup.acd = this.total() + AID.cd * TPS; this.sup.aid = { end: T + AID.fall + AID.sec * TPS, idle: 0, go: 0 };
    this.aids = Array.from({ length: AID.k + this.fx.aidn }, (_, i) => { const a = L[i % L.length].a + (L.length < AID.k + this.fx.aidn ? (i - 1) * .5 : 0); let x = h.x + 1.5 + Math.cos(a) * 7, y = h.y + 1.5 + Math.sin(a) * 7; if (this.land[(y | 0) * W + (x | 0)]) [x, y] = this.mechHome(); return { aid: 1, no: i, c: m.c, x, y, a: 0, t: 0, hp: 1, up: m.up, k: m.k, cd: i * 3, sk: 0, sg: 0, o: null, off: T + AID.fall + i * 9 }; });
    this.add1('aid'); this.rev++; this.events.push({ t: 'aid', x: h.x + 1.5, y: h.y + 1.5, L: this.aids.map(m => [m.x, m.y]) }); return { ok: 1 }; },
  aidStat(m) { const S = this.mechStat({ c: m.c, up: this.mech?.up || m.up, k: this.mech?.k || 0, sg: m.sg }); S.dmg *= AID.part; S.hp = Math.round(S.hp * AID.part); return S; },
  // 공격이 오는 방향들. 본부에 가까운 무리가 있는 쪽부터
  aidWays() {
    const G = {}; for (const f of this.foes) { if (f.hp <= 0 || f.rt) continue; const d = Math.hypot(f.x - C, f.y - C); if (d > 130) continue; const a = Math.atan2(f.y - C, f.x - C), k = Math.floor(a / .7854 + 8.5) % 8, g = G[k] ||= { a, d, f, n: 0 }; g.n++; if (d < g.d) Object.assign(g, { a, d, f }); }
    const L = Object.values(G).sort((a, b) => a.d - b.d); if (!L.length) { const P = [this.pend, ...(this.hz.cur && !this.hz.cur.run ? this.hz.cur.at : [])].filter(Boolean); for (const p of P) L.push({ a: Math.atan2(p.y - C, p.x - C), d: 999, f: null, n: 0 }); } return L.length ? L : [{ a: -1.57, d: 999, f: null, n: 0 }]; },
  stepAids() {
    const T = this.tick, A = this.sup.aid, h = this.hub, cx = h.x + 1.5, cy = h.y + 1.5; if (!A) return;
    if (T % TPS === 0) { A.idle = this.threat() ? 0 : A.idle + 1; if (!A.go && (T >= A.end || A.idle >= AID.calm)) { A.go = T; for (const m of this.aids) m.o = null; this.events.push({ t: 'aidBack', why: T >= A.end ? 'time' : 'calm' }); } }
    const L = T % 10 === 0 && !A.go ? this.aidWays() : null;
    for (const m of this.aids) {
      if (m.off) { if (T < m.off) continue; m.off = 0; m.hp = this.aidStat(m).hp; this.events.push({ t: 'aidLand', x: m.x, y: m.y }); this.hitNear(m); }
      if (A.go) { const d = Math.hypot(m.x - cx, m.y - cy); if (d < 6.5 || T - A.go > 40 * TPS) { m.gone = 1; this.events.push({ t: 'aidGone', x: m.x, y: m.y }); continue; } if (!m.o || m.o.k !== 'home') this.order1(m, 'home'); }
      else if (L) { const S = this.aidStat(m), R = m.c === 'how' ? this.siegeR(m)[1] : S.range, g = L[m.no % L.length], near = this.nearFoe(m.x, m.y, Math.min(R, this.aidStat(m).range) * .92); if (near) m.o = null; else if (!m.o || (T + m.no * 10) % 30 === 0) { let r, a = g.a; if (g.f) { r = Math.max(6, Math.min(AID.far, g.d - R * .55)); } else r = 22; a += (m.no - 1) * (L.length >= this.aids.length ? .03 : Math.min(.3, 4 / r)); let x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; for (let i = 0; i < 8 && this.land[(y | 0) * W + (x | 0)]; i++) { r = Math.max(5, r - 3); x = cx + Math.cos(a) * r; y = cy + Math.sin(a) * r; } if (Math.hypot(x - m.x, y - m.y) > 2) { if (!m.o || Math.hypot(m.o.x - x, m.o.y - y) > 3) this.order1(m, 'move', x, y); } } }
      const n = this.events.length; this.stepMech(m); for (let i = this.events.length; i-- > n;) if (this.events[i].t === 'mechDone') this.events.splice(i, 1); }
    if (this.aids.some(m => m.gone)) { this.aids = this.aids.filter(m => !m.gone); this.rev++; if (!this.aids.length) this.sup.aid = null; } },
  hitNear(m) { for (const o of this.prey()) if (o.hp > 0 && !o.df && Math.hypot(o.x - m.x, o.y - m.y) < 4) this.hit(o, this.aidStat(m).dmg * 4); }, // 캡슐이 떨어진 자리의 적이 다친다
  // ---- 전투 보급 ----
  feedOn(k) { return (this.sup.u[k] || 0) > this.tick; },
  stepFeed() { // 1초마다
    const T = this.tick, U = this.sup, M = this.mechs(); if (!M.some(m => T - (m.ft ?? -999) < 60 || T - (m.hu ?? -999) < 60)) return; for (const k in FEED) { if (!U.on[k]) continue; if (!this.feedOn(k)) { const c = FEED[k].c; if (Object.keys(c).some(q => !(this.stock[q] >= c[q]))) { if (!U.no) { U.no = 1; this.events.push({ t: 'feedOut', k }); } continue; } U.no = 0; for (const q in c) { this.stock[q] -= c[q]; this.use(q, c[q]); } U.u[k] = T + 10 * TPS; this.add1('feed'); } }
    if (this.feedOn('weld')) for (const m of M) { const h = this.mechStat(m).hp; m.hp = Math.min(h, m.hp + h * FEED.weld.v); } },
  // ---- 본부 둘레에서 건물을 부순 적은 20% 확률로 돌아간다 ----
  mercy(f, e) { if (!f || this.ar || f.rt || f.hp <= 0) return; const s = BUILD[e.type].s / 2; if (Math.hypot(e.x + s - C, e.y + s - C) > MERCY.r || this.rand() >= MERCY.p) return; f.rt = this.tick + 180; f.tg = 0; this.add1('flee'); this.events.push({ t: 'flee', x: f.x, y: f.y }); },
  stepSup() { if (this.sup.fx.length) this.stepSupFx(); if (this.sup.aid) this.stepAids(); if (this.tick % TPS === 0 && this.mech) this.stepFeed(); },
  packSup() { const { ...o } = this.sup; return { ...o, cd: { ...o.cd }, lv: { ...o.lv }, on: { ...o.on }, u: { ...o.u }, fx: o.fx.map(f => ({ ...f })), aid: o.aid && { ...o.aid } }; },
  loadSup(d) { this.sup = { ...freshSup(), ...(d.sup || {}) }; this.aids = (d.aids || []).map(m => ({ ...m, up: this.mech?.up || {} })); if (!this.aids.length) this.sup.aid = null; },
  // 다른 지역으로 옮길 때: 지원 기체와 떠 있는 포격은 두고 간다
  landSup() { this.sup.fx = []; this.sup.aid = null; this.sup.u = {}; this.aids = []; },
};
