// 1.24에서 더한 묶음 처리: 분배기는 묶음을 풀어 하나씩 나누거나 묶음째 나누고, 결합기는 들어온 대로 보내거나 연구한 만큼 눌러 묶는다. sim.js가 Sim에 붙인다
import { kind } from './sim.js';
export const pk = (k, n) => n > 1 ? k + '*' + n : k, pn = s => +s.split('*')[1] || 1, pb = s => s.split('*')[0]; // 겹쳐 놓은 물건을 분배기와 결합기 안에서 적는 법: 이름*개수
export const WAITB = 40; // 결합기가 묶음이 차기를 기다리는 틱. 물건이 드물어도 2초 안에는 내보낸다
export const Bundle = {
  // 지금 연구로 한 자리에 묶을 수 있는 가장 큰 수: 묶음 운반 1, 2, 3 = 2, 4, 5개
  packN() { return Math.max(this.bonus.stack, this.bonus.pair ? 2 : 1); },
  // 로봇팔이 컨베이어에 겹쳐 놓는 수. 묶음 집기를 마쳐야 겹쳐 놓는다
  slotN() { return this.bonus.pair ? this.packN() : 1; },
  // bm: 1 단일 처리, 2 묶음 처리, 없으면 기본값. 분배기의 기본은 늘 단일, 결합기의 기본은 묶음 운반을 연구한 뒤로 묶음
  bundles(e) { return e.bm ? e.bm === 2 : e.type === 'mrg' && this.bonus.stack > 1; },
  setBundle(id, v) { const e = this.ents.get(id); if (!e || kind(e.type) !== 'split' || v !== 1 && v !== 2) return false; e.bm = v; this.rev++; return true; },
  presses(e) { return e.type === 'mrg' && this.packN() > 1 && this.bundles(e); },
  pressFit(e, k, m) { if (e.q.length < (e.hi ? 5 : 3)) return true; const c = this.packN(); for (const s of e.q) if (pb(s) === k) m -= Math.max(0, c - pn(s)); return m <= 0; },
  pressIn(e, k, m) { const c = this.packN(); if (!e.q.length) e.mt = this.tick; for (let i = 0; i < e.q.length && m > 0; i++) if (pb(e.q[i]) === k) { const a = Math.min(m, c - pn(e.q[i])); if (a > 0) { e.q[i] = pk(k, pn(e.q[i]) + a); m -= a; } } if (m > 0) e.q.push(pk(k, m)); },
  // 가득 찬 묶음부터 내보낸다. 없으면 잠시 기다렸다가 있는 만큼 내보낸다
  stepPress(e) { const c = this.packN(); let i = e.q.findIndex(s => pn(s) >= c); if (i < 0) { if (this.tick - (e.mt ?? -99) < WAITB && e.q.length < (e.hi ? 5 : 3)) return; i = 0; } if (e.to.length && this.push(e.x, e.y, e.dir, pb(e.q[i]), -1, 15, pn(e.q[i]))) { e.q.splice(i, 1); e.mt = this.tick; } },
};
