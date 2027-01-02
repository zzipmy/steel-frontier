// 1.22에서 더한 특성 카드와 갈래 공명, 조합 카드. traits.js의 카드와 한 벌로 섞인다
import { RECIPES } from './data.js';

const B = (...t) => s => t.some(b => s.builds.has(b)), ME = s => !!s.mech, CL = (...c) => s => !!s.mech && c.includes(s.mech.c), MI = s => s.mids?.some(m => m.st), NA = s => !s.ar, T = n => s => s.tier() >= n;
const ALT = s => Object.keys(RECIPES).some(r => RECIPES[r].alt && !s.recipes.has(r) && (!RECIPES[r].reg || s.other));
// 갈래: 같은 갈래의 카드를 3, 6, 10장 모으면 공명이 차례로 켜진다
export const STEP = [3, 6, 10];
export const LINE = {
  war:  { n: '방어', c: '#e0785c', g: 'shield', v: [.08, .18, .3], u: v => `포탑과 방전탑 피해 ${v}% 증가`, f: (t, v) => t.td += v },
  mech: { n: '기체', c: '#e06a94', g: 'mech', v: [.06, .14, .25], u: v => `전투 기체 피해와 내구도 ${v}% 증가`, f: (t, v) => { t.am += v; t.ah += v; } },
  make: { n: '생산', c: '#e0a040', g: 'gear', v: [.04, .09, .15], u: v => `채광과 제조 속도 ${v}% 증가`, f: (t, v) => t.make += v },
  move: { n: '물류', c: '#5fb0d8', g: 'truck', v: [.08, .18, .3], u: v => `트럭과 드론의 속도, 싣고 내리는 속도 ${v}% 증가`, f: (t, v) => { t.trk += v; t.wing += v; t.dock += v; } },
  pow:  { n: '전력', c: '#e6d24a', g: 'volt', v: [.04, .1, .18], u: v => `모든 발전소의 발전량 ${v}% 증가`, f: (t, v) => t.pwx += v },
  sci:  { n: '연구', c: '#9b8ae6', g: 'flask', v: [.08, .18, .3], u: v => `연구 속도 ${v}% 증가`, f: (t, v) => t.lab += v },
  eco:  { n: '경제', c: '#6cc08a', g: 'coin', v: [.05, .12, .2], u: v => `물건을 파는 값 ${v}% 증가`, f: (t, v) => t.price += v },
  fate: { n: '운명', c: '#c8a2e0', g: 'clover', v: [.15, .35, .6], u: v => `희귀 이상 카드가 나올 가능성 ${v}% 증가`, f: (t, v) => t.luck += v },
};
// 1.21까지 있던 카드의 갈래
export const OLD = { war: 'gun volt chain mag pierce slow boom thorn last hot hub calm mend phoenix tame afrz ahp abig acool alast', mech: 'amech ahull amini aheal atrio atime', make: 'dig vein crit night brk mad heart mkc mkt mkb rich kit cpu', move: 'belt arm empty', pow: 'short pw sun wind fuel', sci: 'idea prosp', eco: 'loot bounty hunt medal agold', fate: 'echo spoil' };

// 등급: c 일반, u 고급, r 희귀, e 영웅, l 전설, x 조합. act 고르는 즉시 하는 일
export const MORE = {
  // ---- 방어 ----
  twr:   { n: '강화 포가', d: '포탑, 방전탑, 광선포탑의 피해 8% 증가', r: 'c', max: 4, l: 'war', g: 'aim', on: B('turret'), f: t => t.td += .08 },
  bhp:   { n: '두꺼운 외벽', d: '모든 건물이 받는 피해 10% 감소', r: 'c', max: 3, l: 'war', g: 'shield', on: NA, f: t => t.bhp *= .9 },
  few:   { n: '흩어지는 포자', d: '공격해 오는 무리의 수 8% 감소', r: 'u', max: 3, l: 'war', g: 'spore', on: s => NA(s) && s.D().size > 0, f: t => t.wv *= .92 },
  scar:  { n: '사냥 본능', d: '내구도가 30% 아래인 적에게 주는 피해 35% 증가', r: 'r', max: 2, l: 'war', g: 'aim', f: t => t.scar += .35 },
  crown: { n: '백전노장', d: '막아 낸 공격 한 번마다 포탑 피해 1% 증가, 25%까지', r: 'e', max: 1, l: 'war', g: 'medal', on: s => NA(s) && B('turret')(s), f: t => t.crown = 1 },
  storm: { n: '궤도 낙뢰', d: '적이 있으면 4초마다 가장 튼튼한 적에게 벼락이 떨어짐. 티어가 높을수록 강함', r: 'l', max: 1, l: 'war', g: 'volt', f: t => t.storm = 1 },
  // ---- 기체 ----
  mdmg:  { n: '출력 상승', d: '전투 기체의 피해 8% 증가', r: 'c', max: 4, l: 'mech', g: 'mech', on: s => NA(s) && ME(s), f: t => t.am += .08 },
  mhull: { n: '덧댄 장갑', d: '전투 기체의 내구도 10% 증가', r: 'c', max: 4, l: 'mech', g: 'shield', on: s => NA(s) && ME(s), f: t => t.ah += .1 },
  mspd:  { n: '경쾌한 보행', d: '전투 기체의 이동 속도 12% 증가', r: 'c', max: 2, l: 'mech', g: 'mech', on: ME, f: t => t.mv += .12 },
  mrep:  { n: '빠른 응급 수리', d: '전투 기체가 스스로 고치는 속도 60% 증가', r: 'c', max: 2, l: 'mech', g: 'heart', on: ME, f: t => t.mf += .6 },
  mid3:  { n: '자동 복구 회로', d: '쓰러진 중형 기체가 12초 빨리 일어남', r: 'c', max: 1, l: 'mech', g: 'duo', on: MI, f: t => t.midt = 18 },
  mlens: { n: '긴 조준경', d: '전투 기체의 사정거리 6% 증가', r: 'u', max: 2, l: 'mech', g: 'aim', on: ME, f: t => t.mr += .06 },
  mup:   { n: '숙련된 정비반', d: '전투 기체를 강화하는 시간 15% 감소', r: 'u', max: 3, l: 'mech', g: 'wrench', on: ME, f: t => t.mut *= .85 },
  mupc:  { n: '규격 부품', d: '전투 기체를 강화하는 재료와 돈 12% 감소', r: 'u', max: 3, l: 'mech', g: 'crate', on: s => NA(s) && ME(s), f: t => t.muc *= .88 },
  mrev:  { n: '예비 골격', d: '쓰러진 전투 기체를 다시 만드는 시간 40% 감소', r: 'u', max: 2, l: 'mech', g: 'wrench', on: s => NA(s) && ME(s), f: t => t.mdn *= .6 },
  mcd:   { n: '빠른 냉각', d: '긴급보수, 긴급가속, 사격난사의 대기시간 15% 감소', r: 'u', max: 2, l: 'mech', g: 'drip', on: s => ME(s) && ['mend', 'dash', 'spray'].some(k => s.utHas(k)), f: t => t.mcd *= .85 },
  mid2:  { n: '중형 주포 개량', d: '중형 전투 기체의 공격력 12% 증가', r: 'u', max: 2, l: 'mech', g: 'duo', on: MI, f: t => t.midd += .12 },
  siegr: { n: '공성 탄두', d: '전투 기체가 군락과 적의 수도에 주는 피해 15% 증가', r: 'u', max: 3, l: 'mech', g: 'burst', on: ME, f: t => t.sgr += .15 },
  mvamp: { n: '고철 흡수', d: '전투 기체가 적을 쓰러뜨릴 때마다 내구도 0.4%를 되찾음', r: 'r', max: 2, l: 'mech', g: 'heart', on: s => NA(s) && ME(s), f: t => t.ae += .004 },
  mcrit: { n: '약점 포착', d: '전투 기체의 주포가 10% 확률로 두 배의 피해를 줌', r: 'r', max: 2, l: 'mech', g: 'aim', on: ME, f: t => t.mc += .1 },
  mid1:  { n: '편대 동기화', d: '중형 기체가 물려받는 강화가 10%p 늘어남', r: 'r', max: 2, l: 'mech', g: 'duo', on: MI, f: t => t.midp += .1 },
  ctrn:  { n: '기습 전술', d: '군락을 칠 때 쏟아지는 반격 무리의 수 12% 감소', r: 'r', max: 2, l: 'mech', g: 'spore', on: s => NA(s) && ME(s), f: t => t.ctr *= .88 },
  cone:  { n: '넓은 화구', d: '화염방사기의 부채꼴이 35% 넓어짐', r: 'r', max: 1, l: 'mech', g: 'flame', on: CL('flame'), f: t => t.cone = 1.35 },
  wman:  { n: '드론 편대', d: '전투 기체를 맴도는 호위 드론 한 대 추가', r: 'r', max: 1, l: 'mech', g: 'drone', on: CL('gun', 'how'), f: t => t.wman = 1 },
  twin2: { n: '이중 장전', d: '곡사포를 쏠 때 25% 확률로 같은 자리에 한 발 더', r: 'r', max: 1, l: 'mech', g: 'burst', on: CL('how'), f: t => t.tw = .25 },
  mkill: { n: '역전의 용사', d: '전투 기체가 적 25마리를 쓰러뜨릴 때마다 피해 1% 증가, 30%까지', r: 'e', max: 1, l: 'mech', g: 'medal', on: s => NA(s) && ME(s), f: t => t.mkill = 1 },
  glass: { n: '유리 대포', d: '전투 기체의 피해 45% 증가. 대신 내구도 35% 감소', r: 'e', max: 1, l: 'mech', g: 'burst', on: ME, trade: 1, f: t => { t.am += .45; t.ahx *= .65; } },
  // 1.25: 전투 기체를 키우는 카드
  mfast: { n: '고속 장전기', d: '전투 기체의 공격 속도 7% 증가', r: 'c', max: 4, l: 'mech', g: 'ammo', on: ME, f: t => t.mrt += .07 },
  macc:  { n: '영점 조정', d: '전투 기체의 명중률 5%p 증가. 100%를 넘으면 두 배 피해의 확률이 됨', r: 'c', max: 3, l: 'mech', g: 'aim', on: CL('gun', 'how'), f: t => t.mac += .05 },
  mgun:  { n: '야전 주포 개조', d: '지금 바로 전투 기체의 주포와 장전 장치가 한 단계씩 오름', r: 'u', max: 4, l: 'mech', g: 'wrench', on: ME, act: s => s.freeUp(['gun', 'rate']) },
  mbody: { n: '야전 장갑 개조', d: '지금 바로 전투 기체의 장갑과 수리 장치가 한 단계씩 오름', r: 'u', max: 4, l: 'mech', g: 'shield', on: ME, act: s => s.freeUp(['armor', 'fix']) },
  mbig:  { n: '대형 탄두', d: '기관총과 곡사포의 폭발 범위 15% 증가', r: 'u', max: 2, l: 'mech', g: 'burst', on: CL('gun', 'how'), f: t => t.msp += .15 },
  mutil: { n: '보조 축전지', d: '긴급보수, 긴급가속, 사격난사가 3초 더 이어짐', r: 'u', max: 2, l: 'mech', g: 'clock', on: s => ME(s) && ['mend', 'dash', 'spray'].some(k => s.utHas(k)), f: t => t.uts += 3 },
  mspry: { n: '난사 교본', d: '사격난사 동안 공격 속도 30%p 더 증가', r: 'r', max: 2, l: 'mech', g: 'ammo', on: s => ME(s) && s.utHas('spray'), f: t => t.mspr += .3 },
  mlast: { n: '배수의 진', d: '전투 기체의 내구도가 40% 아래면 피해 40% 증가', r: 'r', max: 1, l: 'mech', g: 'flame', on: ME, f: t => t.mlast = .4 },
  aidn:  { n: '증원 요청', d: '긴급전투지원으로 오는 기체 한 대 추가', r: 'r', max: 2, l: 'mech', g: 'duo', on: s => NA(s) && ME(s) && s.supOn(), f: t => t.aidn++ },
  mheat: { n: '달아오른 총열', d: '전투 기체가 쉬지 않고 쏘면 5초마다 공격 속도 5% 증가, 25%까지', r: 'e', max: 1, l: 'mech', g: 'flame', on: ME, f: t => t.mheat = 1 },
  mshld: { n: '비상 방벽', d: '전투 기체의 내구도가 35% 아래로 떨어지면 5초 동안 받는 피해 80% 감소. 90초마다 한 번', r: 'e', max: 1, l: 'mech', g: 'shield', on: ME, f: t => t.msh = 1 },
  mtwin: { n: '쌍열 주포', d: '전투 기체의 주포가 25% 확률로 곧바로 한 번 더 쏨', r: 'l', max: 1, l: 'mech', g: 'duo', on: ME, f: t => t.mtw = .25 },
  mphx:  { n: '불굴의 동력로', d: '전투 기체가 쓰러질 때 내구도 절반으로 다시 일어섬. 5분에 한 번', r: 'l', max: 1, l: 'mech', g: 'flame', on: s => NA(s) && ME(s), f: t => t.mphx = 1 },
  // ---- 생산 ----
  std:   { n: '작업 표준', d: '제련과 조립 속도 4% 증가', r: 'c', max: 4, l: 'make', g: 'gear', f: t => t.cs += .04 },
  bit:   { n: '날카로운 굴착날', d: '채광 속도 6% 증가', r: 'c', max: 3, l: 'make', g: 'pick', f: t => t.ms += .06 },
  handf: { n: '손에 익은 일', d: '본부에서 직접 만드는 속도 50% 증가', r: 'c', max: 2, l: 'make', g: 'wrench', f: t => t.hand += .5 },
  ocp:   { n: '저전력 회로', d: 'CPU 한 개가 더 쓰게 하는 전기가 50%에서 30%로 감소', r: 'u', max: 1, l: 'make', g: 'chip', on: s => s.over, f: t => t.ocp = .2 },
  bfl:   { n: '오래가는 기세', d: '미니게임으로 얻는 버프의 시간 25% 증가', r: 'u', max: 3, l: 'make', g: 'clock', f: t => t.bfl += .25 },
  arcn:  { n: '넉넉한 기회', d: '미니게임 보상 기회가 다섯 번까지 쌓이고 25% 빨리 찾아옴', r: 'u', max: 1, l: 'make', g: 'dice', f: t => t.arcn = 1 },
  ocx:   { n: '회로 과급', d: 'CPU 한 개가 늘리는 생산이 100%에서 15%p 증가', r: 'r', max: 2, l: 'make', g: 'chip', on: s => s.over, f: t => t.ocx += .15 },
  bfp:   { n: '뜨거운 기세', d: '미니게임으로 얻는 버프의 세기 15% 증가', r: 'r', max: 2, l: 'make', g: 'flame', f: t => t.bfp += .15 },
  mass:  { n: '규모의 경제', d: '건물 100채마다 채광과 제조 속도 1% 증가, 15%까지', r: 'e', max: 1, l: 'make', g: 'city', f: t => t.mass = 1 },
  // ---- 물류 ----
  trk:   { n: '가벼운 차체', d: '트럭의 속도 12% 증가', r: 'c', max: 3, l: 'move', g: 'truck', on: B('station'), f: t => t.trk += .12 },
  fly:   { n: '높은 순항', d: '드론의 속도 12% 증가', r: 'c', max: 3, l: 'move', g: 'drone', on: B('dport'), f: t => t.wing += .12 },
  dockx: { n: '숙련된 하역', d: '트럭과 드론이 싣고 내리는 속도 25% 증가', r: 'c', max: 2, l: 'move', g: 'crate', on: B('station', 'dport'), f: t => t.dock += .25 },
  cargo: { n: '넓은 짐칸', d: '트럭과 드론이 한 번에 싣는 양 15% 증가', r: 'u', max: 3, l: 'move', g: 'crate', on: B('station', 'dport'), f: t => t.cargo += .15 },
  grip:  { n: '큰 집게', d: '모든 로봇팔이 한 번에 하나씩 더 집음', r: 'e', max: 1, l: 'move', g: 'arm', on: T(3), f: t => t.grip += 1 },
  gold:  { n: '황금 항로', d: '트럭과 드론이 한 번에 두 배를 실음', r: 'l', max: 1, l: 'move', g: 'truck', on: B('station', 'dport'), f: t => t.cargo += 1 },
  // ---- 전력 ----
  rest:  { n: '대기 전력 차단', d: '할 일이 없어 멈춘 설비가 쓰는 전기 70% 감소', r: 'c', max: 1, l: 'pow', g: 'volt', f: t => t.rest = .3 },
  clean: { n: '촘촘한 여과망', d: '공장이 내뿜는 공해 10% 감소', r: 'c', max: 3, l: 'pow', g: 'leaf', f: t => t.pol *= .9 },
  batt:  { n: '두꺼운 극판', d: '축전지의 용량과 충전 속도 30% 증가', r: 'u', max: 3, l: 'pow', g: 'batt', on: B('batt'), f: t => t.batt += .3 },
  turb:  { n: '정밀 터빈', d: '연료를 쓰는 발전소의 발전량 8% 증가', r: 'u', max: 3, l: 'pow', g: 'gear', on: B('gen'), f: t => t.gen += .08 },
  moon:  { n: '달빛 전지판', d: '밤에도 태양광 발전이 낮의 35%만큼 돌아감', r: 'r', max: 1, l: 'pow', g: 'moon', on: B('solar'), f: t => t.moon = .35 },
  spare: { n: '여유 전력', d: '전기가 쓰는 양보다 30% 넘게 남는 전력망에서 채광과 제조 속도 8% 증가', r: 'r', max: 1, l: 'pow', g: 'volt', f: t => t.spare = .08 },
  star:  { n: '꺼지지 않는 별', d: '모든 발전소의 발전량 25% 증가', r: 'l', max: 1, l: 'pow', g: 'sun', f: t => t.pwx += .25 },
  // ---- 연구 ----
  focus: { n: '집중 연구', d: '기술 연구소의 연구 속도 8% 증가', r: 'c', max: 4, l: 'sci', g: 'flask', on: B('lab'), f: t => t.lab += .08 },
  app:   { n: '빠른 현장 적용', d: '연구를 마친 뒤 공장에 적용하는 시간 60% 감소', r: 'c', max: 1, l: 'sci', g: 'clock', on: B('lab'), f: t => t.app = .4 },
  samp:  { n: '시편 배양', d: '시편을 만들 때 12% 확률로 결과물이 두 배', r: 'u', max: 3, l: 'sci', g: 'flask', on: B('lab'), f: t => t.samp += .12 },
  spec:  { n: '전문 연구', d: '모든 연구에 드는 시편 8% 감소', r: 'r', max: 2, l: 'sci', g: 'bulb', on: B('lab'), f: t => t.unit *= .92 },
  paper: { n: '묻혀 있던 설계도', d: '지금 바로 대체 레시피 두 가지 가운데 하나를 배움', r: 'r', max: 3, l: 'sci', g: 'cards', on: s => NA(s) && ALT(s), now: { shell: 1 } },
  orbit: { n: '지식의 별자리', d: '마친 연구 하나마다 채광과 제조 속도 0.25% 증가, 18%까지', r: 'l', max: 1, l: 'sci', g: 'star', on: B('lab'), f: t => t.orbit = .0025 },
  // ---- 경제 ----
  price: { n: '흥정', d: '물건을 파는 값 6% 증가', r: 'c', max: 4, l: 'eco', g: 'coin', on: NA, f: t => t.price += .06 },
  head:  { n: '현상금 수배', d: '적을 쓰러뜨릴 때마다 돈 3원', r: 'c', max: 3, l: 'eco', g: 'coin', on: NA, f: t => t.head += 3 },
  cash:  { n: '돈 상자', d: '지금 바로 돈. 티어가 높을수록 많음(티어 1에 1,500원, 티어 6에 18,000원)', r: 'c', max: 99, l: 'eco', g: 'coin', on: NA, act: s => { s.won += [0, 1500, 2500, 5000, 8000, 12000, 18000][s.tier()]; } },
  box:   { n: '보급 투하', d: '지금 바로 단계에 맞는 재료 묶음 두 개', r: 'c', max: 99, l: 'eco', g: 'crate', on: NA, act: s => { for (let i = 0; i < 2; i++) s.reward(s.supply(s.level)); } },
  save:  { n: '이자', d: '1분마다 가진 돈의 0.4%가 늘어남, 한 번에 300원까지', r: 'u', max: 2, l: 'eco', g: 'coin', on: NA, f: t => t.save++ },
  con:   { n: '단골 의뢰인', d: '의뢰를 마칠 때마다 훈장 1개를 더 받음', r: 'u', max: 2, l: 'eco', g: 'medal', on: NA, f: t => t.con++ },
  toll:  { n: '승급 특례', d: '티어가 오를 때 내는 돈 35% 감소', r: 'u', max: 1, l: 'eco', g: 'coin', on: s => NA(s) && !s.D().S && s.tier() < 6, f: t => t.toll = .65 },
  away:  { n: '잠들지 않는 공장', d: '게임을 닫은 동안의 생산이 10%에서 5%p 증가', r: 'r', max: 2, l: 'eco', g: 'moon', on: s => NA(s) && !s.D().S, f: t => t.away += .05 },
  debt:  { n: '위험한 대출', d: '지금 바로 30,000원. 대신 물건을 파는 값 15% 감소', r: 'e', max: 1, l: 'eco', g: 'coin', on: s => NA(s) && s.tier() >= 3, trade: 1, act: s => { s.won += 30000; }, f: t => t.price -= .15 },
  midas: { n: '황금 손', d: '물건을 파는 값 30% 증가. 지금 바로 훈장 5개', r: 'l', max: 1, l: 'eco', g: 'coin', on: NA, act: s => { s.medal += 5; }, f: t => t.price += .3 },
  // ---- 운명 ----
  luck:  { n: '네잎클로버', d: '희귀 이상 카드가 나올 가능성 25% 증가', r: 'u', max: 3, l: 'fate', g: 'clover', f: t => t.luck += .25 },
  dice:  { n: '운명의 주사위', d: '지금 바로 일반, 고급, 희귀 가운데 무작위 카드 두 장', r: 'r', max: 3, l: 'fate', g: 'dice', act: s => s.gift(2) },
  again: { n: '쌍둥이 운명', d: '앞으로 카드를 고를 때마다 20% 확률로 한 번 더 고름', r: 'e', max: 1, l: 'fate', g: 'duo', f: t => t.again = .2 },
  copy:  { n: '거울', d: '지금 바로 가진 카드 가운데 더 겹칠 수 있는 세 종류가 한 장씩 늘어남', r: 'l', max: 1, l: 'fate', g: 'cards', on: s => s.stackable().length >= 3, act: s => s.mirror(3) },
  blood: { n: '피의 계약', d: '공격해 오는 무리가 35% 많아짐. 대신 막아 낼 때마다 20% 확률로 카드 한 번', r: 'l', max: 1, l: 'fate', g: 'spore', on: s => NA(s) && s.D().size > 0 && B('turret')(s), trade: 1, f: t => { t.wv *= 1.35; t.blood = .2; } },

  // ---- 조합: need의 카드를 모두 가지면 선택지에 섞여 나온다 ----
  x_gat: { n: '끝없는 탄막', d: '기관포탑이 33% 빠르게 쏨', r: 'x', max: 1, l: 'war', g: 'ammo', need: ['gun', 'mag'], f: t => t.gat = 1 },
  x_bolt: { n: '폭풍의 눈', d: '방전탑과 광선포탑의 피해 45% 증가', r: 'x', max: 1, l: 'war', g: 'volt', need: ['volt', 'chain'], f: t => t.arcd += .45 },
  x_titan: { n: '강철의 거인', d: '전투 기체의 내구도 30% 증가, 쓰러뜨려 되찾는 내구도 두 배', r: 'x', max: 1, l: 'mech', g: 'mech', need: ['mhull', 'mvamp'], f: t => { t.ah += .3; t.aex = 2; } },
  x_wing: { n: '강철 편대', d: '중형 기체의 공격력 35% 증가, 쓰러져도 8초 만에 일어남', r: 'x', max: 1, l: 'mech', g: 'duo', need: ['mid1', 'mid2'], f: t => { t.midd += .35; t.midt = 8; } },
  x_fury: { n: '강철의 폭풍', d: '전투 기체의 공격 속도 15%, 피해 10% 증가', r: 'x', max: 1, l: 'mech', g: 'ammo', need: ['mfast', 'mcrit'], f: t => { t.mrt += .15; t.am += .1; } },
  x_wall: { n: '무너지지 않는 벽', d: '전투 기체의 내구도 15% 증가, 스스로 고치는 속도 두 배', r: 'x', max: 1, l: 'mech', g: 'shield', need: ['mshld', 'mrep'], f: t => { t.ah += .15; t.mf += 1; } },
  x_line: { n: '무결점 공장', d: '제련과 조립 속도 8% 증가, 결과물이 두 배가 될 확률 6%p 증가', r: 'x', max: 1, l: 'make', g: 'gear', need: ['crit', 'std'], f: t => { t.cs += .08; t.crit += .06; } },
  x_vein: { n: '마르지 않는 땅', d: '채광해도 매장량이 줄지 않음', r: 'x', max: 1, l: 'make', g: 'pick', need: ['vein', 'bit'], f: t => t.vein = 1 },
  x_flow: { n: '멈추지 않는 흐름', d: '컨베이어 속도 10% 증가, 로봇팔이 한 번에 하나씩 더 집음', r: 'x', max: 1, l: 'move', g: 'belt', need: ['belt', 'arm'], f: t => { t.belt += .1; t.grip += 1; } },
  x_grid: { n: '영구 기관', d: '모든 설비가 쓰는 전기 12% 감소, 모든 발전소의 발전량 12% 증가', r: 'x', max: 1, l: 'pow', g: 'volt', need: ['pw', 'turb'], f: t => { t.pw -= .12; t.pwx += .12; } },
  x_lab: { n: '끝없는 탐구', d: '연구 속도 25% 증가, 시편이 두 배가 될 확률 10%p 증가', r: 'x', max: 1, l: 'sci', g: 'flask', need: ['focus', 'idea'], f: t => { t.lab += .25; t.samp += .1; } },
  x_bank: { n: '개척 은행', d: '이자의 한도가 300원에서 1,500원으로 증가', r: 'x', max: 1, l: 'eco', g: 'coin', need: ['price', 'save'], f: t => t.bank = 1500 },
};
// 새 카드가 쓰는 효과표의 처음 값
export const MOREFX = () => ({ td: 1, arcd: 1, bhp: 1, wv: 1, scar: 0, crown: 0, storm: 0, mv: 1, mf: 1, midt: 30, mr: 1, mut: 1, muc: 1, mdn: 1, mcd: 1, midd: 1, midp: 0, sgr: 1, mc: 0, ctr: 1, cone: 1, wman: 0, tw: 0, mkill: 0, ahx: 1, aex: 1, mphx: 0, cs: 1, ms: 1, hand: 1, ocp: 0, bfl: 1, arcn: 0, ocx: 0, bfp: 1, mass: 0, trk: 1, wing: 1, dock: 1, cargo: 1, grip: 0, rest: 1, batt: 1, gen: 1, moon: 0, spare: 0, pwx: 1, lab: 1, app: 1, samp: 0, unit: 1, orbit: 0, price: 1, head: 0, save: 0, bank: 300, con: 0, toll: 1, away: 0, luck: 0, again: 0, blood: 0, gat: 0, mrt: 1, mac: 0, msp: 1, uts: 0, mspr: 0, mlast: 0, mheat: 0, msh: 0, mtw: 0, aidn: 0 });
// 전투 시뮬레이션에서도 나오는 새 카드
export const ARDECK = ['twr', 'scar', 'storm', 'mspd', 'mrep', 'mlens', 'mup', 'mcd', 'siegr', 'mcrit', 'cone', 'wman', 'twin2', 'mfast', 'macc', 'mgun', 'mbody', 'mbig', 'mutil', 'mspry', 'mlast', 'mheat', 'mshld', 'mtwin', 'x_fury', 'glass', 'luck', 'dice', 'again', 'copy', 'x_bolt'];
