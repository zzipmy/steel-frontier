// 1.13에서 더한 전투 기체의 유틸리티: 연구로 열고, 눌러서 쓰고, 강화로 키운다. 상태는 본체(this.mech)에만 있고 소형 전투 기체도 함께 받는다. sim.js가 Sim에 붙인다
import { TPS } from './data.js'; import { GX } from './gunx.js';
const MAT = [{ steel: 20, bearing: 10, wire: 40 }, { motor: 8, board: 8, steel: 30 }];
// sec = 이어지는 시간(초), cd = 다시 쓰기까지(초), more = 강화 한 단계에 늘어나는 시간, pow = 효과, up = 강화 한 단계의 효과, tech = 본래 공장의 연구, won·lab = 시뮬레이션에서 연구하는 값과 시간(초)
export const UTIL = {
  mend:  { n: '긴급보수', d: '10초 동안 초당 최대 내구도의 5%씩, 모두 50%를 수리합니다', u: '초당 수리 +0.5%p, 대기시간 -7%', sec: 10, cd: 60, more: 0, pow: .05, up: .005, max: 5, mat: MAT, tech: 'u_mend', won: 900, lab: 20, c: '#7be08a', ic: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>' },
  dash:  { n: '긴급가속', d: '10초 동안 두 배 빠르기로 움직입니다', u: '지속 +1초, 대기시간 -7%', sec: 10, cd: 40, more: 1, pow: 0, up: 0, v: 2, max: 5, mat: MAT, tech: 'u_dash', won: 700, lab: 15, c: '#7cc7ff', ic: '<path d="M4 5l7 7-7 7M12 5l7 7-7 7"/>' },
  spray: { n: '사격난사', d: '15초 동안 사정거리가 50%, 공격 속도가 25% 늘고 명중률이 절반이 됩니다. 포격형은 재장전 속도가 100% 더 빨라집니다', u: '명중률 감소폭 -4%p, 지속 +1초, 대기시간 -7%', sec: 15, cd: 45, more: 1, pow: .5, up: -.04, range: 1.5, rate: 1.25, how: 1, max: 5, mat: MAT, tech: 'u_spray', won: 900, lab: 20, c: '#ffb45a', ic: '<path d="M3 12h5M11 12h3M17 12h4M4 7l5 2M12 10l3-1M18 7l3-1M4 17l5-2M12 14l3 1M18 17l3 1"/>' },
};
export const Util = {
  utHas(k) { return this.techs.has((UTIL[k] || GX[k]).tech); },
  utLv(k) { return this.mech?.up?.[k] || 0; },
  sprayRate(c) { return this.utOn('spray') ? UTIL.spray.rate + (c === 'how' ? UTIL.spray.how : 0) + this.fx.mspr : 1; }, // 사격난사 동안의 공격 속도. 포격형은 재장전이 100%p 더 빨라진다
  utOn(k) { return (this.mech?.ua?.[k] || 0) > this.tick; },
  utPow(k) { return UTIL[k].pow + UTIL[k].up * this.utLv(k); },
  utLeft(k) { return Math.max(0, (this.mech?.ua?.[k] || 0) - this.tick); }, // 효과가 남은 틱
  utWait(k) { return Math.max(0, (this.mech?.uc?.[k] || 0) - this.tick); }, // 다시 쓰기까지 남은 틱
  utSec(k) { return UTIL[k].sec + UTIL[k].more * this.utLv(k) + this.fx.uts; },
  utCd(k) { return Math.round(UTIL[k].cd * .93 ** this.utLv(k) * this.fx.mcd); },
  useUtil(k) {
    const U = UTIL[k], m = this.mech; if (!U || !m || m.mk) return { err: '기체가 없습니다' }; if (!this.utHas(k)) return { err: '연구를 먼저 마쳐야 합니다' }; if (!this.mechs().length) return { err: '기체가 다시 일어난 뒤에 쓸 수 있습니다' }; const w = this.utWait(k); if (w) return { err: `${U.n}은 ${Math.ceil(w / TPS)}초 뒤에 다시 쓸 수 있습니다`.replace('수은', '수는').replace('사은', '사는') };
    if (k === 'mend' && this.mechs().every(o => o.hp >= this.mechStat(o).hp)) return { err: '내구도가 가득 차 있습니다' }; (m.ua ||= {})[k] = this.tick + this.utSec(k) * TPS; (m.uc ||= {})[k] = this.tick + this.utCd(k) * TPS; this.add1('util'); this.events.push({ t: 'util', k, x: m.x, y: m.y }); return { ok: 1 }; },
  // 긴급보수: 1초에 한 번씩, 저마다 자기 최대 내구도를 기준으로
  utStep(m) { const u = this.mech.ua?.mend; if (!u) return; const l = u - this.tick, S = this.utSec('mend') * TPS; if (l < 0 || l >= S || l % TPS) return; const h = this.mechStat(m).hp; m.hp = Math.min(h, m.hp + h * this.utPow('mend')); },
};
// 받침에 맞는 조사를 붙인다
export const jo = (w, a, b) => { const c = (w.charCodeAt(w.length - 1) - 0xAC00) % 28; return w + (c > 0 && !(a === '으로' && c === 8) ? a : b); };
