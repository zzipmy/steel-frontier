// 1.1에서 더한 체계: 고장과 수리, 폐건물, CPU 오버클럭. sim.js가 Sim에 붙인다
import { BUILD, OVER, BRK, BTIER, TPS } from './data.js';
import { MISSIONS } from './goals.js';
import { kind, rng, OPTS } from './sim.js'; import { OCSEC } from './war.js';

// 보상 열 개를 한 묶음으로 보고, 묶음마다 하나에 CPU를 넣는다(10%). 어느 것인지는 지도 번호로 정해져 있어 미리 볼 수 있다
export const luckOf = (seed, what, i) => { let h = seed; for (const c of what) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return i % 10 === (rng(h + (i / 10 | 0) * 7919)() * 10 | 0); };
const TK = Object.keys(MISSIONS), misNo = (t, i) => i * TK.length + TK.indexOf(t);
export const pastCpu = d => { const s = d.region ? d.seed - 5003 : d.seed; let n = 0; for (let i = 0; i < d.level; i++) n += luckOf(s, 'goal', i); for (const t of TK) for (let i = 0; i < Math.min(d.mis[t] || 0, MISSIONS[t].length); i++) n += luckOf(s, 'mis', misNo(t, i)); return n; };

const OCK = new Set(['craft', 'miner', 'lab', 'pump', 'scrub', 'repair', 'arc']);
export const canOver = t => OCK.has(BUILD[t].k);
const half = c => Object.fromEntries(Object.entries(c).map(([k, n]) => [k, Math.ceil(n / 2)]));
export const fixCost = e => half(BUILD[e.was].cost); // 폐건물을 그 자리에서 다시 짓는 비용
const back = c => Object.fromEntries(Object.entries(c).map(([k, n]) => [k, Math.floor(n / 2)]).filter(([, n]) => n));
export const scrap = e => back(BUILD[e.was || e.type].cost); // 철거하면 돌려받는 재료

export const Care = {
  luck(what, i) { return luckOf(this.region ? this.seed - 5003 : this.seed, what, i); },
  misCpu(t, i = this.mis[t] || 0) { return this.luck('mis', misNo(t, i)); },

  // ---- 오버클럭: 한 단계에 CPU 하나. 생산량은 100%씩, 전기는 기본값의 50%씩 늘어난다 ----
  setOver(id, n, now0) { // now0 = 되돌리기처럼 있던 것을 되살릴 때는 바로
    const e = this.ents.get(id); if (!e || !canOver(e.type) || !this.over) return false; const now = e.oc || 0, to = e.ow?.[0] || now; n = Math.max(0, Math.min(OVER.max, n)); n = Math.min(n, to + this.cpu); if (n === to) return false; // now = 지금 단계, to = 장착을 마치면 될 단계
    this.cpu -= n - to; if (n > now && !now0) { e.ow = [n, e.ow?.[1] || OCSEC * TPS]; this.ocs = 1; } else { delete e.ow; if (n) e.oc = n; else delete e.oc; } this.rev++; return true; },
  ocOf(e) { return e.ow?.[0] || e.oc || 0; }, // 장착하는 중인 것까지 더한 CPU 수

  // ---- 고장: 공장 크기와 상관없이 5~10분마다 돌아가는 설비 하나가 멈춘다 ----
  brokens() { return (this.others || []).filter(e => e.brk); },
  canBreak(e) { const k = kind(e.type); return !!BTIER[e.type] && !e.brk && !this.bfOf(e, 'tough') && !e.mkT && !e.hd && !this.safeT(e) && (k === 'wind' ? !!e.net : k === 'geo' ? !!e.net : k === 'gen' ? !!e.on : !!e.busy || e.st === 'run' || e.st === 'low'); },
  safeT(e) { return Math.max(0, (e.fixT ?? -1e9) + (e.fixR || BRK.rest) * 60 * TPS - this.tick); }, // 고친 뒤 고장 나지 않는 시간이 얼마나 남았나(틱)
  fixLv(e, adj = 0) { return Math.max(1, Math.min(5, Math.min(5, BTIER[e.type] + Math.max(0, (e.brN || 1) - 1)) + adj + (this.vt?.mend || 0))); }, // 수리 난이도: 건물 티어에서 시작해 고장 날 때마다 한 단계씩
  gapBrk() { return Math.round((BRK.min + this.rand() * (BRK.max - BRK.min)) * 60 * TPS * Math.max(1, this.fx.brk)); },
  stepBrk() { // 1초마다
    if (this.level < 1) return; if (!this.nextBrk) { this.nextBrk = this.tick + this.gapBrk(); return; } if (this.tick < this.nextBrk) return;
    if (this.foes.length || this.pend) { this.nextBrk = this.tick + 30 * TPS; return; } // 공격받는 동안에는 미룬다
    if (this.brokens().length >= BRK.cap) { this.nextBrk = this.tick + this.gapBrk(); return; }
    const by = {}; for (const e of this.others) if (this.canBreak(e)) (by[e.type] ||= []).push(e); const T = Object.keys(by); if (!T.length) { this.nextBrk = this.tick + 60 * TPS; return; }
    const L = by[T[this.rand() * T.length | 0]]; this.breakDown(L[this.rand() * L.length | 0]); this.nextBrk = this.tick + this.gapBrk(); },
  breakDown(e, kindNo) { // brk 1 = 첫 시도 전, 2 = 한 번 실패
    if (!e || e.brk || !BTIER[e.type]) return false; let g = kindNo ?? (this.rand() * BRK.games | 0); if (kindNo == null && g === this.lastBk) g = (g + 1) % BRK.games; this.lastBk = g;
    e.brk = 1; e.bk = g; e.brN = (e.brN || 0) + 1; e.busy = false; e.on = false; e.load = 0; e.st = 'broken'; if (e.type === 'beacon') { e.bon = false; for (const t of e._t || []) delete t._m; } if (kind(e.type) === 'geo') this.dirty = true; this.rev++; this.events.push({ t: 'broke', id: e.id, x: e.x, y: e.y, type: e.type }); return true; },
  // 미니게임 결과. 두 번 실패하거나 포기하면 폐건물이 된다
  // 티어보다 어려운 단계로 고치면 그 건물은 단계마다 30분씩 더 버티고, 공장의 다음 고장도 2분씩 늦어진다
  fixed(id, lv = 0) { const e = this.ents.get(id); if (!e?.brk) return false; const up = Math.max(0, lv - BTIER[e.type]); if (up) { e.fixR = BRK.rest * (1 + up); if (this.nextBrk) this.nextBrk = Math.max(this.nextBrk, this.tick) + up * BRK.late * 60 * TPS; } else delete e.fixR; delete e.brk; delete e.bk; e.fixT = this.tick; e.st = 'idle'; if (kind(e.type) === 'geo') this.dirty = true; this.add1('fix'); this.rev++; return true; },
  failed(id, giveUp) { const e = this.ents.get(id); if (!e?.brk) return null; if (!giveUp && e.brk < 2) { e.brk = 2; return 'retry'; } this.ruin(id); return 'ruin'; },
  ruin(id) { // 폭발: 안의 물건은 사라지고, 끼운 CPU와 강화 부품은 창고로 돌아온다
    const e = this.ents.get(id); if (!e || BUILD[e.type].fixed || e.was) return null; const o = this.snap(e), { type, x, y, dir } = e, s = BUILD[type].s; this.remove(id, true, 'ruin');
    const w = this.add('wreck' + s, x, y, dir, { was: type, opt: o }); this.add1('ruin'); this.events.push({ t: 'ruin', x: x + s / 2, y: y + s / 2, s, type }); return w; },
  rebuildWreck(id) { const w = this.ents.get(id); if (!w?.was) return { err: '폐건물이 아닙니다' }; const c = fixCost(w); for (const k in c) if (!(this.stock[k] >= c[k])) return { err: '재료가 부족합니다' }; const { was, opt, x, y, dir } = w; for (const k in c) this.stock[k] -= c[k]; this.remove(id, true, 'clear'); const e = this.add(was, x, y, dir); this.apply(e.id, opt); return { id: e.id }; },
};
