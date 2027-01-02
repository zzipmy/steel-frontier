// 1.14에서 더한 주포 특화: 종류마다 하나씩, 연구를 마치면 1단계가 되고 전투 기체 창에서 3단계까지 올린다. sim.js가 Sim에 붙인다
import { TPS } from './data.js';
const MAT = [{ steel: 60, bearing: 20, board: 16 }];
// s = 연구 전에 보여 주는 요약, lv = 단계마다의 값, max = 연구 뒤에 올리는 횟수, tech = 본래 공장의 연구, won·lab = 시뮬레이션에서 연구하는 값과 시간(초)
export const GX = {
  x_flame: { c: 'flame', n: '화염 지대', d: '화염 드론이 따라다니며 불을 뿌리고, 공격한 자리에 5초 동안 불타는 땅이 남습니다', t: v => `불타는 땅의 적은 주포 피해의 ${Math.round(v * 100)}%를 계속 받음`, s: '주포 피해의 50%에서 80%까지', lv: [.5, .65, .8], max: 2, mat: MAT, tech: 'x_flame', won: 1500, lab: 30, col: '#ff8a3a', ic: '<path d="M12 3c1 4 5 5 5 10a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-5 1-9z"/>' },
  x_gun: { c: 'gun', n: '확산탄', d: '총알이 맞은 자리에서 터져 둘레의 적까지 맞힙니다', t: v => `공격 범위 +${v}칸`, s: '범위 +1칸에서 +3칸까지', lv: [1, 2, 3], ring: 1, max: 2, mat: MAT, tech: 'x_gun', won: 1500, lab: 30, col: '#ffd24a', ic: '<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>' },
  x_how: { c: 'how', n: '광역 포탄', d: '폭발 범위가 3.3칸에서 6.6칸으로 두 배가 됩니다. 안쪽은 피해를 모두 받고, 새로 커진 바깥쪽은 일부를 받습니다', t: v => `범위 2배, 바깥쪽의 피해 ${Math.round(v * 100)}%`, s: '바깥쪽의 피해 60%에서 80%까지', lv: [.6, .7, .8], wide: 2, max: 2, mat: MAT, tech: 'x_how', won: 1500, lab: 30, col: '#ff7a6a', ic: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>' },
};
export const gxOf = c => Object.keys(GX).find(k => GX[k].c === c);
// 불타는 땅: r = 반지름, sec = 남는 시간, near = 이 안이면 새로 만들지 않고 시간만 늘린다, every = 피해를 주는 간격(틱). 드론은 cd틱마다 r2칸 안의 적에게 불을 뿌린다
export const FIRE = { r: 1.7, sec: 5, near: 1, every: 10, max: 36, cd: 30, r2: 8 };
export const GunX = {
  gxLv(m = this.mech) { if (m?.mid) return 0; const k = m && gxOf(m.c); return k && this.utHas(k) ? 1 + (this.mech?.up?.[k] || 0) : 0; }, // 0 = 연구 전
  gxVal(m = this.mech) { const l = this.gxLv(m); return l ? GX[gxOf(m.c)].lv[l - 1] : 0; },
  // 불타는 땅은 겹쳐도 가장 센 것 하나만 탄다. 5초면 사라지므로 저장하지 않는다
  ignite(m, x, y, S) {
    const w = S.dmg * TPS / S.cd * this.gxVal(m) * S.acc, L = this.burns, b = this.tick + FIRE.sec * TPS; let q = null, d = FIRE.near; for (const o of L) { const e = Math.hypot(o.x - x, o.y - y); if (e < d) { d = e; q = o; } }
    if (q) { q.b = b; q.w = Math.max(q.w, w); q.m = m; } else { L.push({ x, y, b, a: this.tick, w, m, r: FIRE.r }); if (L.length > FIRE.max) L.shift(); } },
  stepBurns() {
    const T = this.tick; if (T % FIRE.every) return; this.burns = this.burns.filter(o => o.b > T); const at = (x, y, z) => { let b = null; for (const o of this.burns) if ((!b || o.w > b.w) && Math.hypot(o.x - x, o.y - y) < o.r + z) b = o; return b; }, k = FIRE.every / TPS;
    for (const f of [...this.prey()]) { if (f.hp <= 0) continue; const o = at(f.x, f.y, f.df ? .5 : 0); if (o) { this.hit(f, o.w * k); if (f.hp <= 0) this.mechFell(o.m, f); } }
    for (const n of [...this.nests]) { const o = at(n.x + .5, n.y + .5, 1); if (o) this.mechNest(o.m, n, o.w * k); } },
  // 화염 드론: 아직 불타지 않는 가까운 적부터
  stepFlare(m, S) {
    const T = this.tick; if (T % 4 || T - (m.xt ?? -999) < FIRE.cd || !this.prey().length) return; let b = null, bs = 1e9; for (const f of this.prey()) { if (f.hp <= 0) continue; const d = Math.hypot(f.x - m.x, f.y - m.y); if (d > FIRE.r2) continue; const s = d + (this.burns.some(o => Math.hypot(o.x - f.x, o.y - f.y) < o.r) ? 20 : 0); if (s < bs) { bs = s; b = f; } }
    if (b) { m.xt = T; m.xl = [b.x, b.y]; this.ignite(m, b.x, b.y, S); } },
};
