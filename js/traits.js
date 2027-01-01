// 1.3에서 더한 체계: 특성 카드. 목표를 이루거나 군락을 부수면 세 장 가운데 하나를 고른다. 연구로는 얻을 수 없는 이득만 담는다
import { BUILD, MILESTONES } from './data.js';
import { rng, kind } from './sim.js'; import { MORE, MOREFX, LINE, STEP, OLD } from './deck.js';

const B = (...t) => s => t.some(b => s.builds.has(b)), AR = s => !!s.ar;
// 등급 다섯과 조합. w 목표를 이뤘을 때 나오는 비율(%)
export const RARE = { c: { n: '일반', w: 42 }, u: { n: '고급', w: 31 }, r: { n: '희귀', w: 18 }, e: { n: '영웅', w: 7 }, l: { n: '전설', w: 2 }, x: { n: '조합', w: 0 } }, ORDER = 'curelx';
export const NESTW = { c: 28, u: 32, r: 25, e: 11, l: 4 }, TIERW = { c: 15, u: 29, r: 34, e: 16, l: 6 }; // 군락과 티어 상승의 카드는 좋은 것이 더 자주 나온다
export const SURE = { e: 6, l: 18 }, BANMAX = 5, MIXP = .4; // 이만큼 연달아 안 나오면 다음에는 영웅 이상, 전설이 꼭 나온다. 봉인할 수 있는 장수, 조합 카드가 섞일 확률
// n 이름, d 한 장의 효과, r 등급, max 겹칠 수 있는 장수, g 그림, on 이 조건이 되어야 나온다, now 고르는 즉시 받는 것, f 효과표에 더하는 일
export const TRAITS = {
  gun:   { n: '무기 혁명', d: '기관포탑의 사정거리 10% 증가', r: 'c', max: 4, g: 'aim', on: B('turret'), f: t => t.gun += .1 },
  volt:  { n: '길게 뻗는 전류', d: '방전탑과 광선포탑의 사정거리 15% 증가', r: 'u', max: 2, g: 'volt', on: B('arc', 'beam'), f: t => t.volt += .15 },
  chain: { n: '갈래 번개', d: '방전탑이 한 번에 맞히는 적 3마리 증가', r: 'r', max: 2, g: 'volt', on: B('arc'), f: t => t.chain += 3 },
  mag:   { n: '탄약 회수', d: '포탑이 탄창을 갈 때 25% 확률로 탄약이 줄지 않음', r: 'u', max: 2, g: 'ammo', on: B('turret'), f: t => t.mag += .25 },
  pierce:{ n: '관통탄', d: '포탑의 탄환이 뒤에 있는 적 하나에게도 절반의 피해', r: 'r', max: 2, g: 'aim', on: B('turret'), f: t => t.pierce++ },
  slow:  { n: '끈끈이 탄', d: '맞은 적이 1초 동안 35% 느려짐', r: 'r', max: 1, g: 'drip', on: B('turret'), f: t => t.slow = .35 },
  boom:  { n: '연쇄 폭발', d: '쓰러진 적이 30% 확률로 터져 둘레에 피해 40', r: 'r', max: 2, g: 'burst', on: B('turret'), f: t => t.boom += .3 },
  thorn: { n: '가시 외벽', d: '건물을 때린 적이 그때마다 피해 15를 받음', r: 'c', max: 3, g: 'spike', f: t => t.thorn += 15 },
  last:  { n: '마지막 보루', d: '본부 내구도가 60% 아래면 모든 무기의 피해가 두 배', r: 'r', max: 1, g: 'shield', f: t => t.last = 1 },
  hot:   { n: '과열 포신', d: '포탑 피해 50% 증가. 대신 탄약을 두 배로 씀', r: 'e', max: 1, g: 'flame', on: B('turret'), trade: 1, f: t => t.hot = 1 },
  hub:   { n: '요새가 된 본부', d: '본부 방어포의 사정거리 30%, 피해 50% 증가', r: 'c', max: 2, g: 'shield', f: t => { t.hubr += .3; t.hubd += .5; } },
  loot:  { n: '전리품 회수', d: '적을 쓰러뜨릴 때마다 창고에 철괴 2개와 구리괴 1개', r: 'c', max: 3, g: 'crate', f: t => t.loot++ },
  bounty:{ n: '군락 표본', d: '군락을 부술 때마다 CPU 1개와 훈장 2개', r: 'r', max: 1, g: 'spore', on: B('turret'), f: t => t.bounty = 1 },
  calm:  { n: '포자 교란', d: '군락이 공해를 먹고 쌓는 분노 15% 감소', r: 'c', max: 3, g: 'spore', on: s => s.D().rage < 1e9, f: t => t.calm *= .85 },
  mend:  { n: '스스로 아무는 외벽', d: '공격이 멎은 건물이 세 배 빨리 회복', r: 'c', max: 2, g: 'heart', f: t => t.mend += 2 },
  phoenix:{ n: '불사조 설계', d: '적에게 부서질 건물이 30% 확률로 내구도 절반을 되찾고 버팀', r: 'e', max: 1, g: 'flame', f: t => t.phoenix = .3 },

  dig:   { n: '채광기 개선', d: '채광할 때 50% 확률로 추출량이 두 배', r: 'e', max: 1, g: 'pick', f: t => t.dig = .5 },
  vein:  { n: '마르지 않는 광맥', d: '채광할 때 30% 확률로 매장량이 줄지 않음', r: 'u', max: 2, g: 'pick', f: t => t.vein += .3 },
  crit:  { n: '장인의 손길', d: '제련과 조립을 마칠 때 8% 확률로 결과물이 두 배', r: 'r', max: 3, g: 'gear', f: t => t.crit += .08 },
  night: { n: '야간 조업', d: '밤 동안 채광과 제조 속도 25% 증가', r: 'u', max: 2, g: 'moon', f: t => t.night += .25 },
  belt:  { n: '기름칠한 롤러', d: '모든 컨베이어의 속도 15% 증가', r: 'u', max: 2, g: 'belt', f: t => t.belt += .15 },
  arm:   { n: '가벼운 관절', d: '모든 로봇팔이 25% 짧은 시간에 움직임', r: 'u', max: 2, g: 'arm', f: t => t.arm *= .75 },
  idea:  { n: '번뜩임', d: '기술 연구소가 시편 한 벌을 쓸 때 20% 확률로 두 벌만큼 연구', r: 'r', max: 2, g: 'bulb', on: B('lab'), f: t => t.idea += .2 },
  short: { n: '비상 배전', d: '전기가 모자랄 때 생산이 느려지는 정도가 절반', r: 'c', max: 1, g: 'volt', f: t => t.short = .5 },
  pw:    { n: '초전도 배선', d: '모든 설비가 쓰는 전기 8% 감소', r: 'c', max: 3, g: 'volt', f: t => t.pw -= .08 },
  sun:   { n: '강렬한 태양', d: '태양광 발전의 최대 발전량 30% 증가', r: 'c', max: 3, g: 'sun', on: B('solar'), f: t => t.sun += .3 },
  wind:  { n: '계절풍', d: '풍력 발전소의 발전량 25% 증가', r: 'c', max: 3, g: 'wind', on: B('wind'), f: t => t.wind += .25 },
  fuel:  { n: '완전 연소', d: '발전소가 연료를 넣을 때 25% 확률로 연료가 줄지 않음', r: 'u', max: 2, g: 'flame', on: B('gen'), f: t => t.fuel += .25 },
  brk:   { n: '튼튼한 이음새', d: '설비가 고장 나는 간격 50% 증가', r: 'c', max: 2, g: 'wrench', f: t => t.brk += .5 },
  empty: { n: '빈 차 질주', d: '실은 것이 없는 트럭과 드론이 두 배로 빠름', r: 'r', max: 1, g: 'truck', on: B('station', 'dport'), f: t => t.empty = 2 },
  mad:   { n: '폭주 가동', d: '채광과 제조 속도 30% 증가. 대신 공해가 40% 늘어남', r: 'l', max: 1, g: 'gear', trade: 1, f: t => { t.make += .3; t.pol += .4; } },
  heart: { n: '공장의 심장', d: '가진 특성 한 장마다 채광과 제조 속도 2% 증가', r: 'l', max: 1, g: 'heart', f: (t, s) => t.make += .02 * s.traitN() },
  echo:  { n: '메아리', d: '앞으로 특성을 고를 때 세 장이 아니라 네 장이 나옴', r: 'l', max: 1, g: 'cards', f: t => t.deal = 4 },
  mkc:   { n: '알뜰한 정비반', d: '신형으로 개조하는 비용 30% 감소', r: 'u', max: 2, g: 'wrench', on: s => s.mks.size > 0, f: t => t.mkc *= .7 },
  mkt:   { n: '빠른 손', d: '신형으로 개조하는 시간이 절반', r: 'c', max: 2, g: 'wrench', on: s => s.mks.size > 0, f: t => t.mkt *= .5 },
  mkb:   { n: '신형의 진가', d: '신형 설비의 생산 속도가 구형 기준 15% 더 빨라짐', r: 'r', max: 3, g: 'gear', on: s => s.mks.size > 0, f: t => t.mkb += .15 },
  prosp: { n: '선발대', d: '자원 탐사와 신형 연구에 드는 시편 35% 감소', r: 'u', max: 2, g: 'bulb', on: s => s.level < 12, f: t => t.prosp *= .65 },
  rich:  { n: '광맥의 심장', d: '짙은 광맥에서 더 캐는 양이 50%에서 100%로 증가', r: 'r', max: 1, g: 'pick', on: s => s.known.has('iron_rich'), f: t => t.rich = 2 },
  hunt:  { n: '사냥꾼의 몫', d: '돌아다니는 균수를 잡을 때마다 볼트 6개와 구리선 6개', r: 'c', max: 3, g: 'aim', on: B('turret'), f: t => t.hunt++ },
  tame:  { n: '균사 향료', d: '돌아다니는 균수가 건물에 다가와도 성내지 않고 돌아감', r: 'u', max: 1, g: 'spore', f: t => t.tame = 1 },
  spoil: { n: '전리품 지도', d: '군락을 부술 때 특성 카드를 얻을 확률이 50%에서 80%로 증가', r: 'r', max: 1, g: 'cards', on: B('turret'), f: t => t.spoil = .8 },
  kit:   { n: '개조 키트 상자', d: '지금 바로 개조 키트 3개. 키트 하나로 설비 한 대를 재료 없이 절반의 시간에 신형으로 바꿈', r: 'r', max: 99, g: 'crate', on: s => s.mks.size > 0, now: { kit: 3 } },
  cpu:   { n: '여분의 회로', d: '지금 바로 CPU 2개', r: 'r', max: 3, g: 'chip', now: { cpu: 2 } },
  // 전투 시뮬레이션에서만 나오는 카드
  amech: { n: '전투 기체 각성', d: '전투 기체와 소형 전투 기체의 피해 20% 증가', r: 'c', max: 4, g: 'aim', on: AR, f: t => t.am += .2 },
  ahull: { n: '겹장갑', d: '전투 기체와 소형 전투 기체의 내구도 25% 증가', r: 'c', max: 3, g: 'shield', on: AR, f: t => t.ah += .25 },
  amini: { n: '쌍둥이 회로', d: '소형 전투 기체의 성능이 본체의 60%에서 15%p 증가', r: 'e', max: 2, g: 'gear', on: AR, f: t => t.ami += .15 },
  aheal: { n: '포식 장치', d: '전투 기체가 적을 쓰러뜨릴 때마다 내구도 1%를 되찾음', r: 'e', max: 1, g: 'heart', on: AR, f: t => t.ae += .01 },
  atime: { n: '긴 정비', d: '정비시간 1분 증가, 일찍 시작할 때 받는 돈 50% 증가', r: 'u', max: 2, g: 'wrench', on: AR, f: t => t.at++ },
  agold: { n: '현상금', d: '적과 군락에서 얻는 돈 30% 증가', r: 'c', max: 3, g: 'crate', on: AR, f: t => t.ag += .3 },
  acool: { n: '궤도 통제실', d: '전술 지원의 대기시간 20% 감소', r: 'u', max: 2, g: 'sun', on: s => AR(s) || s.supOn(), f: t => t.ac *= .8 },
  abig:  { n: '대구경 궤도포', d: '궤도 포격의 피해 60% 증가', r: 'r', max: 2, g: 'burst', on: s => AR(s) || s.supOn(), f: t => t.ab += .6 },
  afrz:  { n: '서리 탄두', d: '포탑이 맞힌 적을 4% 확률로 1초 동안 얼림', r: 'r', max: 2, g: 'drip', on: AR, f: t => t.af += .04 },
  ahp:   { n: '철옹성', d: '모든 건물이 받는 피해 12% 감소', r: 'c', max: 3, g: 'shield', on: AR, f: t => t.ahp *= .88 },
  alast: { n: '최후의 저항', d: '본부가 무너질 때 한 번 버티고 내구도 절반을 되찾으며, 가까운 적을 모두 얼림', r: 'l', max: 1, g: 'flame', on: AR, f: t => t.al = 1 },
  atrio: { n: '세 번째 그림자', d: '소형 전투 기체 한 대가 바로 합류', r: 'l', max: 1, g: 'cards', on: AR, f: t => t.a3 = 1 },
  medal: { n: '개척자 포상', d: '지금 바로 훈장 3개', r: 'c', max: 99, g: 'medal', now: { medal: 3 } },
};
Object.assign(TRAITS, MORE); for (const l in OLD) for (const k of OLD[l].split(' ')) TRAITS[k].l = l;
export const MIXES = Object.keys(TRAITS).filter(k => TRAITS[k].need), LOW = ['goal', 'wave', 'again', 'blood', 'mid', 'held', 'rank', 'buy']; // 조합 카드, 가장 흔한 비율을 쓰는 까닭들
export const HELDN = 4, RANKN = 6; // 공격을 이만큼 막을 때마다, 기체 숙련도가 여기까지 오를 때마다 카드 한 번
export const NOFX = () => ({ ...MOREFX(), gun: 1, volt: 1, chain: 0, mag: 0, pierce: 0, slow: 0, boom: 0, thorn: 0, last: 0, hot: 0, hubr: 1, hubd: 1, loot: 0, bounty: 0, calm: 1, mend: 1, phoenix: 0, dig: 0, vein: 0, crit: 0, night: 0, belt: 1, arm: 1, idea: 0, short: 1, pw: 1, sun: 1, wind: 1, fuel: 0, brk: 1, empty: 1, make: 1, pol: 1, deal: 3, mkc: 1, mkt: 1, mkb: 0, prosp: 1, rich: 1, hunt: 0, tame: 0, spoil: .5, am: 1, ah: 1, ami: .6, ae: 0, at: 0, ag: 1, ac: 1, ab: 1, af: 0, ahp: 1, al: 0, a3: 0 });

export const Traits = {
  traitN() { let n = 0; for (const k in this.trait) if (!TRAITS[k]?.now) n += this.trait[k]; return n; },
  lineN(l) { let n = 0; for (const k in this.trait) { const T = TRAITS[k]; if (T && T.l === l && T.f) n += Math.min(T.max, this.trait[k]); } return n; }, // 같은 갈래의 카드 수. 바로 받고 끝나는 카드는 세지 않는다
  lineLv(l) { const n = this.lineN(l); return STEP.filter(s => n >= s).length; },
  // 가진 카드로 효과표를 새로 만든다. 불러오기와 지역 이동 뒤에도 부른다
  fitTraits() { const t = this.fx = NOFX(); for (const k in this.trait) { const T = TRAITS[k]; if (T?.f) for (let i = 0; i < Math.min(T.max, this.trait[k]); i++) T.f(t, this); } for (const l in LINE) { const n = this.lineLv(l); if (n) LINE[l].f(t, LINE[l].v[n - 1]); } this.dirty = true; this.rev++; for (const e of this.ents.values()) if (kind(e.type) === 'arm') { const h = this.half(e); e.ph = e.k ? Math.min(e.ph, h) : e.ph > h ? Math.min(e.ph, h * 2) : 0; } }, // 로봇팔 걸음 수가 달라져도 들고 있던 물건을 잃지 않는다
  half(e) { return Math.max(2, Math.round(BUILD[e.type].half * this.fx.arm)); }, // 로봇팔이 한 번 뻗는 틱 수
  rangeOf(t) { const r = BUILD[t].range || 0, x = this.fx; return t === 'turret' ? r * x.gun : t === 'hub' ? r * x.hubr : t === 'arc' || t === 'beam' ? r * x.volt : r; }, // 특성까지 더한 사정거리
  // 카드 기회를 하나 쌓는다. src: goal 목표, tier 티어 상승, nest 군락
  earn(src) { if (this.D().free) return false; this.picks.push(src); this.dealTraits(); this.events.push({ t: 'trait', src }); return true; },
  traitPool() { return Object.keys(TRAITS).filter(k => { const T = TRAITS[k]; return (this.trait[k] || 0) < T.max && !this.tx.ban.includes(k) && (T.need ? this.mixOk(k) : !T.on || T.on(this)); }); },
  mixOk(k) { return TRAITS[k].need.every(q => this.trait[q] > 0); }, // 조합의 재료 카드를 모두 가졌는가
  // 지금 고를 카드. 한 번 나온 카드는 저장되므로 다시 불러와도 바뀌지 않는다
  // 등급별 비율. 티어가 오르고 운명 카드를 모을수록 희귀 이상이 자주 나온다
  odds(src = 'goal') { const W = { ...(src === 'nest' ? NESTW : LOW.includes(src) ? Object.fromEntries(ORDER.slice(0, 5).split('').map(r => [r, RARE[r].w])) : TIERW) }, L = this.fx.luck + (this.ar ? 0 : (this.tier() - 1) * .06); for (const r of ['r', 'e', 'l']) W[r] *= 1 + L; const all = Object.values(W).reduce((a, b) => a + b, 0); for (const r in W) W[r] = W[r] / all * 100; return W; },
  dealTraits(again) {
    if (!this.picks.length) return this.deal = null; if (this.deal && !again) return this.deal; const X = this.tx, src = this.picks[0], R = rng((this.region ? this.seed - 5003 : this.seed) * 131 + 17 + this.dealN++ * 7919), W = this.odds(src), all = this.traitPool(), pool = all.filter(k => TRAITS[k].r !== 'x'), mix = all.filter(k => TRAITS[k].r === 'x'), old = again && this.deal ? this.deal.c : [], c = [];
    const least = X.l >= SURE.l ? 'l' : X.e >= SURE.e ? 'e' : [...LOW, 'nest'].includes(src) ? '' : 'r'; /* 첫 장의 가장 낮은 등급 */
    while (c.length < this.fx.deal) {
      let v = R() * 100, r = 'c'; for (const k of 'leruc') if ((v -= W[k]) < 0) { r = k; break; } if (!c.length && least && ORDER.indexOf(r) < ORDER.indexOf(least)) r = least;
      const free = pool.filter(k => !c.includes(k)), fresh = free.filter(k => !old.includes(k)), L = fresh.length ? fresh : free; if (!L.length) break;
      let P = []; for (let i = ORDER.indexOf(r), j = i; !P.length && (i < 5 || j >= 0); i++, j--) P = L.filter(k => TRAITS[k].r === ORDER[i] && i < 5 || i !== j && TRAITS[k].r === ORDER[j]); if (!P.length) P = L; /* 그 등급에 남은 카드가 없으면 가까운 등급에서 */
      const w = k => (this.trait[k] ? 1.6 : 1) * (this.lineN(TRAITS[k].l) >= 2 ? 1.5 : 1) * (MIXES.some(q => !this.trait[q] && TRAITS[q].need.includes(k) && !this.trait[k] && TRAITS[q].need.some(a => this.trait[a])) ? 4 : 1); let u = R() * P.reduce((a, k) => a + w(k), 0), q = P[P.length - 1]; for (const k of P) if ((u -= w(k)) < 0) { q = k; break; } c.push(q); } // 가진 카드, 모으는 갈래, 조합에 모자란 한 장이 더 자주 나온다
    const M = mix.filter(k => !old.includes(k)); if (M.length && c.length && R() < MIXP) c[c.length - 1] = M[R() * M.length | 0];
    const has = r => c.some(k => ORDER.indexOf(TRAITS[k].r) >= ORDER.indexOf(r) && TRAITS[k].r !== 'x'); X.e = has('e') ? 0 : X.e + (again ? 0 : 1); X.l = has('l') ? 0 : X.l + (again ? 0 : 1);
    return this.deal = { src, c }; },
  redeal() { if (!this.deal || this.medal < 1) return false; this.medal--; this.dealTraits(true); return true; },
  // 넘기기: 카드를 받지 않고 훈장을 받는다
  skipDeal() { if (!this.deal) return false; this.picks.shift(); this.deal = null; if (this.ar) this.won += 300; else this.medal++; this.dealTraits(); this.rev++; return true; },
  // 봉인: 그 카드를 다시는 나오지 않게 하고 남은 자리는 새 카드로 채운다
  banCard(k) { const D = this.deal, X = this.tx, ok = this.ar ? this.won >= 200 : this.medal >= 1; if (!D?.c.includes(k) || X.ban.length >= BANMAX || !ok) return false; if (this.ar) this.won -= 200; else this.medal--; X.ban.push(k); const i = D.c.indexOf(k), R = rng(this.seed * 53 + this.dealN++ * 6133), P = this.traitPool().filter(q => !D.c.includes(q) && TRAITS[q].r !== 'x'), S = P.filter(q => TRAITS[q].r === TRAITS[k].r), L = S.length ? S : P; if (L.length) D.c[i] = L[R() * L.length | 0]; else D.c.splice(i, 1); this.rev++; return true; },
  addTrait(k) { const T = TRAITS[k]; this.trait[k] = (this.trait[k] || 0) + 1; if (T.now) this.reward(T.now); if (T.act) T.act(this); this.add1('trait'); if (T.r === 'x') this.add1('mix'); },
  takeTrait(k) {
    if (!this.deal?.c.includes(k)) return false; const src = this.deal.src, L0 = Object.fromEntries(Object.keys(LINE).map(l => [l, this.lineLv(l)])); this.picks.shift(); this.deal = null; this.addTrait(k); this.fitTraits();
    for (const l in LINE) { const n = this.lineLv(l); if (n > L0[l]) this.events.push({ t: 'reson', l, n }); }
    if (src !== 'again' && this.lucky(this.fx.again)) { this.picks.unshift('again'); this.events.push({ t: 'trait', src: 'again' }); } this.dealTraits(); return true; },
  stackable() { return Object.keys(this.trait).filter(k => { const T = TRAITS[k]; return T?.f && !T.act && T.max > this.trait[k]; }); },
  mirror(n) { const L = this.stackable(), got = []; while (got.length < n && L.length) got.push(L.splice(this.rand() * L.length | 0, 1)[0]); for (const k of got) this.trait[k]++; this.events.push({ t: 'gift', L: got }); },
  gift(n) { const got = []; for (let i = 0; i < n; i++) { const P = this.traitPool().filter(k => 'cur'.includes(TRAITS[k].r) && !TRAITS[k].act && !TRAITS[k].now); if (!P.length) break; const k = P[this.rand() * P.length | 0]; this.trait[k] = (this.trait[k] || 0) + 1; got.push(k); } this.events.push({ t: 'gift', L: got }); },
  // 매 틱: 벼락과 이자
  stepTraits() {
    const x = this.fx, T = this.tick; if (x.storm && T % 80 === 0) { let b = null; for (const f of this.prey()) if (f.hp > 0 && !f.df && (!b || f.hp > b.hp)) b = f; if (b) { this.events.push({ t: 'blast', x: b.x, y: b.y, s: 1.4 }); this.hit(b, 90 * (this.ar ? 2 + this.ar.w * .5 : this.tier()) * this.bonus.dmg); } }
    if (x.save && T % 1200 === 0 && this.won > 0 && !this.ar) this.won += Math.min(x.bank * x.save, Math.floor(this.won * .004 * x.save)); },
};
export const owedTraits = level => Array(Math.min(5, level, MILESTONES.length)).fill('goal'); // 1.2 저장: 이미 이룬 목표의 몫을 다섯 장까지 준다
