// 임무, 긴급 의뢰, 훈장, 도전과제, 도전 지도. 새 항목은 여기에 줄을 추가하면 된다
import { BUILD, RECIPES, TECHS, MILESTONES } from './data.js';
const cnt = (s, f) => { let n = 0; for (const e of s.ents.values()) if (typeof f === 'string' ? e.type === f : f(e)) n++; return n; }, sup = s => { let n = 0; for (const m of s.nets) n += m.sup; return n; }, made = k => s => s.made[k] || 0, rate = k => s => Math.floor(s.rate(k) + .5), st = k => s => s.cnt[k] || 0, B = t => s => cnt(s, t);
const free = s => { let n = 0; for (const m of s.nets) n += m.winds.length * 30 + m.solars * 32 + (m.geo || 0); return Math.round(n); };
// v = 지금 값을 재는 법, n = 필요한 값, rw = 보상(재료, cpu는 열 개 중 하나에 sim.js가 더한다, shell 기록 장치, medal 훈장)
export const TRACKS = { prod: '생산', trip: '탐험', war: '방어', eco: '환경', red: '고원 개척' }; // red는 적색 고원에 다녀온 뒤에 나타난다
export const MISSIONS = {
  prod: [
    { n: '볼트 장인', d: '볼트를 모두 500개 생산', v: made('bolt'), n2: 500, rw: { motor: 8, glass: 30 } },
    { n: '쉬지 않는 제철', d: '철괴를 분당 90개 생산', v: rate('iron'), n2: 90, rw: { motor: 10, brick: 80 } },
    { n: '전동기 공장', d: '전동기를 모두 120개 생산', v: made('motor'), n2: 120, rw: { bearing: 80, medal: 1 } },
    { n: '새 옷을 입은 공장', d: '설비 5대를 신형으로 개조', v: st('mk'), n2: 5, rw: { kit: 2, medal: 1 } },
    { n: '전자 산업', d: '제어기판을 분당 25개 생산', v: rate('board'), n2: 25, rw: { shell: 1, steel: 60 } },
    { n: '손에 익은 공구', d: '고장 난 설비를 3번 수리', v: st('fix'), n2: 3, rw: { medal: 2, motor: 10 } },
    { n: '강재 도시', d: '강재를 모두 1500개 생산', v: made('steel'), n2: 1500, rw: { medal: 2, chip: 20 } },
    { n: '회로의 강', d: '집적회로를 분당 20개 생산', v: rate('chip'), n2: 20, rw: { medal: 2, m_speed: 4 } },
    { n: '부품을 키우는 부품', d: '강화 부품을 끼운 설비 10대', v: s => cnt(s, e => e.mods?.length), n2: 10, rw: { medal: 2, m_prod: 4 } },
    { n: '궤도의 단골', d: '정거장 모듈을 모두 30개 생산', v: made('dock'), n2: 30, rw: { medal: 4 } },
  ],
  trip: [
    { n: '첫 발견', d: '전투 기체를 보내 지도의 장치 1개 열기', v: st('find'), n2: 1, rw: { bolt: 60, wire: 60 } },
    { n: '주변 조사', d: '지도의 장치 4개 열기', v: st('find'), n2: 4, rw: { medal: 1, motor: 6 } },
    { n: '숨은 광맥', d: '연구로 새 자원 3가지 찾아내기', v: s => Object.keys(TECHS).filter(t => TECHS[t].ore && s.techs.has(t)).length, n2: 3, rw: { kit: 1, bearing: 30 } },
    { n: '먼 광산', d: '본부에서 60칸 넘게 떨어진 곳에 굴착기 3대', v: s => cnt(s, e => BUILD[e.type].k === 'miner' && Math.hypot(e.x - 256, e.y - 256) > 60), n2: 3, rw: { steel: 60, medal: 1 } },
    { n: '유정을 찾아서', d: '유정 펌프 2대', v: B('well'), n2: 2, rw: { shell: 1, medal: 1 } },
    { n: '긴 여정', d: '트럭 행렬이나 드론으로 물건 3000개 운반', v: st('haul'), n2: 3000, rw: { medal: 2, servo: 10 } },
    { n: '탐험가', d: '지도의 장치 12개 열기', v: st('find'), n2: 12, rw: { shell: 2, medal: 2 } },
    { n: '새로운 땅', d: '적색 고원에 도착', v: s => s.other ? 1 : 0, n2: 1, rw: { shell: 1, medal: 2 } },
    { n: '두 지역의 다리', d: '발사대로 물건 2000개 보내기', v: st('ship'), n2: 2000, rw: { medal: 4 } },
  ],
  war: [
    { n: '첫 방어선', d: '기관포탑 4대', v: B('turret'), n2: 4, rw: { ammo: 30 } },
    { n: '첫 공격 막기', d: '공격을 1번 막아 내기', v: st('held'), n2: 1, rw: { ammo: 40, medal: 1 } },
    { n: '빈틈없는 벽', d: '방벽 40칸', v: B('wall'), n2: 40, rw: { concrete: 60, brick: 60 } },
    { n: '사냥꾼', d: '균수 100마리 처치', v: st('kill'), n2: 100, rw: { ammo2: 40, medal: 1 } },
    { n: '들짐승 몰이', d: '돌아다니는 균수 10마리 사냥', v: st('hunt'), n2: 10, rw: { kit: 1, medal: 1 } },
    { n: '군락 청소', d: '균수 군락 1곳 제거', v: st('nest'), n2: 1, rw: { shell: 1, medal: 2 } },
    { n: '철벽', d: '건물을 하나도 잃지 않고 공격 5번 막기', v: st('clean'), n2: 5, rw: { medal: 2, m_save: 4 } },
    { n: '거대한 적', d: '모체종 1마리 처치', v: st('queen'), n2: 1, rw: { medal: 3, shell: 10 * 0 } },
    { n: '뿌리 뽑기', d: '모군락 제거', v: st('root'), n2: 1, rw: { medal: 5 } },
  ],
  eco: [
    { n: '바람의 힘', d: '풍력 발전소 4대', v: B('wind'), n2: 4, rw: { copper: 80 } },
    { n: '필터 달기', d: '집진 필터 1 연구 완료', v: s => s.techs.has('clean1') ? 1 : 0, n2: 1, rw: { brick: 60, medal: 1 } },
    { n: '깨끗한 전기', d: '풍력, 태양광, 지열의 평균 전기 합계 300', v: free, n2: 300, rw: { glass: 80, medal: 1 } },
    { n: '맑은 하늘', d: '정화탑 3대', v: B('scrub'), n2: 3, rw: { motor: 15, medal: 1 } },
    { n: '밤에도 끄떡없이', d: '축전지 6대', v: B('batt'), n2: 6, rw: { cell: 30, medal: 2 } },
    { n: '절제의 미덕', d: '전기 1000을 쓰면서 공해 배출 분당 100 아래', v: s => { let d = 0; for (const m of s.nets) d += m.dem; return s.emit < 100 ? Math.round(d) : 0; }, n2: 1000, rw: { medal: 3, m_save: 6 } },
    { n: '땅의 열기', d: '지열 발전소 3대', v: B('geo'), n2: 3, rw: { medal: 3 } },
  ],
  red: [
    { n: '첫 증기', d: '지열 발전소 1대', v: B('geo'), n2: 1, rw: { iron: 200, concrete: 60 } },
    { n: '보랏빛 돌', d: '티타늄 광석을 캐는 굴착기 3대', v: s => cnt(s, e => e.ore?.k === 'titan_ore'), n2: 3, rw: { steel: 80, motor: 10 } },
    { n: '고원의 방어선', d: '적색 고원에 포탑 4대', v: s => s.region ? s.turrets.length : 0, n2: 4, rw: { ammo2: 60, medal: 1 } },
    { n: '가벼운 금속', d: '티타늄괴를 모두 150개 생산', v: made('titan'), n2: 150, rw: { steel: 120, medal: 1 } },
    { n: '열을 견디는 벽', d: '내열 합금을 모두 100개 생산', v: made('alloy'), n2: 100, rw: { chip: 30, medal: 2 } },
    { n: '깊은 연구', d: '심층 시편을 모두 60개 생산', v: made('s_deep'), n2: 60, rw: { chip: 30, medal: 3 } },
    { n: '별을 담는 그릇', d: '반응로심을 모두 15개 생산', v: made('rcore'), n2: 15, rw: { alloy: 40, medal: 3 } },
    { n: '열린 하늘', d: '관문 모듈을 모두 20개 생산', v: made('gate'), n2: 20, rw: { medal: 6 } },
  ],
};
for (const t in MISSIONS) for (const m of MISSIONS[t]) for (const k in m.rw) if (!m.rw[k]) delete m.rw[k];
// 훈장으로 사는 영구 혜택. max = 살 수 있는 횟수
export const PERKS = {
  hubp: { n: '본부 발전소', c: 2, max: 5, d: '본부가 만드는 전기 40 증가' },
  hand: { n: '본부 작업대', c: 2, max: 2, d: '본부 제작 속도 두 배, 세 배' },
  dig:  { n: '굴착 교범', c: 3, max: 5, d: '모든 굴착기 생산량 6% 증가' },
  gun:  { n: '사격 교범', c: 3, max: 5, d: '모든 포탑 피해 10% 증가' },
  lab:  { n: '연구 교범', c: 3, max: 5, d: '연구 속도 12% 증가' },
  dron: { n: '드론 증편', c: 4, max: 2, d: '드론 기지마다 드론 한 대 추가' },
  box:  { n: '보급 상자', c: 1, max: 99, d: '지금 단계에 맞는 재료 묶음을 바로 받음' },
  card: { n: '특성 카드', c: 3, max: 99, d: '특성 카드를 한 번 고름. 살 때마다 훈장 1개씩 비싸져 10개까지 오름' },
  calm: { n: '유인 미끼', c: 1, max: 99, d: '다음 공격이 적어도 10분 뒤로 미뤄짐' },
};
// 단계별 보급품: 의뢰 보상과 보급 상자에 쓴다
export const SUPPLY = [{ iron: 120, copper: 60 }, { bolt: 100, wire: 100 }, { glass: 60, bearing: 30 }, { motor: 15, concrete: 40 }, { motor: 15, board: 20 }, { steel: 60, board: 20 }, { steel: 80, servo: 8 }, { steel: 80, servo: 12 }, { resin: 50, cell: 15 }, { chip: 20, cell: 20 }, { chip: 30, m_speed: 2 }, { chip: 30, steel: 150 }, { chip: 40, m_save: 3 }, { chip: 40, m_prod: 3 }, { chip: 60, m_prod: 4 }];
export const CON = { first: 3, gap: [4, 7], offer: 3 }; // 의뢰: 목표 2 뒤 첫 제안까지, 다음 제안까지, 제안이 남아 있는 시간(분)
export const CONS = { deliver: '긴급 납품', rate: '생산 경쟁', raid: '습격 경보', meteor: '운석 낙하', clean: '맑은 공기 주간', power: '전력 복구', ammo: '탄약 보급', hunt: '배회 무리 사냥' }; // power와 ammo는 공장에 실제로 문제가 있을 때만 온다
// 도전과제: 저장 칸과 관계없이 이 사람의 기록으로 남는다
const lv = n => s => s.level >= n, tm = (n, m) => s => s.level >= n && s.total() <= m * 1200;
export const ACH = [
  ['iron1', '첫 쇳물', '철괴 생산', s => s.made.iron > 0], ['goal1', '전초기지', '목표 1 달성', lv(1)], ['goal4', '기계의 시대', '목표 4 달성', lv(4)], ['goal7', '하늘과 통신', '목표 7 달성', lv(7)], ['goal10', '궤도 정거장', '목표 10 달성', lv(10)], ['goal14', '별 사이의 문', '목표 14 달성', lv(14)],
  ['fast4', '빠른 출발', '50분 안에 목표 4 달성', tm(4, 50)], ['fast7', '속도광', '110분 안에 목표 7 달성', tm(7, 110)],
  ['tech10', '연구원', '연구 10개 완료', s => s.techs.size >= 10], ['tech30', '수석 연구원', '연구 30개 완료', s => s.techs.size >= 30], ['tech99', '모든 것을 알다', '반복 연구를 뺀 모든 연구 완료', s => s.techs.size >= Object.keys(TECHS).filter(t => !TECHS[t].rep).length], ['rep5', '끝없는 연마', '반복 연구 5단계', s => Object.values(s.rep).some(n => n >= 5)],
  ['alt5', '다른 길', '대체 레시피 5개', s => [...s.recipes].filter(r => RECIPES[r].alt).length >= 5], ['alt12', '연금술사', '대체 레시피 12개', s => [...s.recipes].filter(r => RECIPES[r].alt).length >= 12], ['find10', '발굴단', '장치 10개 열기', s => s.cnt.find >= 10],
  ['wave10', '버티는 자', '공격 10번 막기', s => s.cnt.held >= 10], ['kill500', '균수의 악몽', '균수 500마리 처치', s => s.cnt.kill >= 500], ['nest5', '개척자', '군락 5곳 제거', s => s.cnt.nest >= 5], ['queen', '여왕 사냥', '모체종 처치', s => s.cnt.queen > 0], ['root', '뿌리 뽑기', '모군락 제거', s => s.cnt.root > 0], ['clean5', '흠집 하나 없이', '피해 없이 공격 5번 막기', s => s.cnt.clean >= 5],
  ['iron300', '철의 강', '철괴 분당 300개', s => s.rate('iron') >= 300], ['chip60', '반도체 강국', '집적회로 분당 60개', s => s.rate('chip') >= 60], ['b1000', '거대 공장', '건물 1000개', s => s.ents.size >= 1000], ['b5000', '공장 행성', '건물 5000개', s => s.ents.size >= 5000], ['pow2k', '전기 재벌', '전기 공급 2000', s => sup(s) >= 2000],
  ['rail5', '도로왕', '트럭 행렬 5개', s => s.carts.length >= 5], ['drone4', '하늘길', '드론 기지 6곳', s => cnt(s, 'dport') >= 6], ['ship', '택배입니다', '발사대로 1000개 보내기', s => s.cnt.ship >= 1000], ['con10', '믿을 만한 거래처', '의뢰 10건 완수', s => s.cnt.con >= 10], ['green', '초록 공장', '공해 저감 연구 3개와 정화탑 5대', s => s.techs.has('clean3') && cnt(s, 'scrub') >= 5],
  ['fix1', '초보 정비공', '고장 난 설비 1번 수리', s => s.cnt.fix >= 1], ['fix20', '명장', '고장 난 설비 20번 수리', s => s.cnt.fix >= 20], ['oc3', '한계 돌파', '설비 하나를 3단계까지 오버클럭', s => cnt(s, e => e.oc === 3) > 0],
  ['mk10', '새 단장', '설비 10대를 신형으로 개조', s => s.cnt.mk >= 10], ['mk50', '세대교체', '설비 50대를 신형으로 개조', s => s.cnt.mk >= 50], ['hunt30', '들판의 추적자', '돌아다니는 균수 30마리 사냥', s => s.cnt.hunt >= 30], ['gold', '금빛 순간', '금빛 도약종 사냥', s => s.cnt.gold > 0], ['ores', '땅속을 읽는 눈', '모든 자원 찾아내기', s => Object.keys(TECHS).every(t => !TECHS[t].ore || s.techs.has(t)) && s.D().free !== 1], ['guard3', '길목을 여는 자', '자원을 지키는 군락 3곳 제거', s => s.cnt.guard >= 3],
  ['sc1', '시간과의 싸움', '도전 지도 "속도 시험" 성공', s => s.scen === 'win' && s.D().scen === 1], ['sc2', '마지막 보루', '도전 지도 "생존" 성공', s => s.scen === 'win' && s.D().scen === 2], ['sc3', '맑은 굴뚝', '도전 지도 "청정 공장" 성공', s => s.scen === 'win' && s.D().scen === 3],
  ['plants6', '발전 박람회', '서로 다른 발전소 6종류 짓기', s => new Set([...s.ents.values()].filter(e => BUILD[e.type].cat === 'power' && BUILD[e.type].gen).map(e => e.type)).size >= 6], ['fusion', '작은 태양', '핵융합 발전소 켜기', s => cnt(s, e => e.type === 'fusion' && e.on) > 0],
].map(([id, n, d, f]) => ({ id, n, d, f })).concat([
  // 1.20 초대형 업적: 값을 재는 함수와 목표 수. 얼마나 왔는지 보여 준다
  ['g_iron', '철의 산', '철괴를 모두 합쳐 10만 개 생산', s => s.made.iron || 0, 1e5], ['g_steel', '강철 대륙', '강재를 모두 합쳐 5만 개 생산', s => s.made.steel || 0, 5e4], ['g_chip', '생각하는 행성', '집적회로를 모두 합쳐 2만 개 생산', s => s.made.chip || 0, 2e4], ['g_titan', '붉은 땅의 주인', '티타늄괴를 모두 합쳐 2만 개 생산', s => s.made.titan || 0, 2e4], ['g_gate', '별의 문지기', '관문 모듈을 모두 합쳐 200기 생산', s => s.made.gate || 0, 200],
  ['g_rate', '쇳물 폭포', '철괴를 1분에 1,500개 생산', s => s.rate('iron'), 1500], ['g_rsteel', '제강 도시', '강재를 1분에 400개 생산', s => s.rate('steel'), 400], ['g_rchip', '반도체 제국', '집적회로를 1분에 200개 생산', s => s.rate('chip'), 200], ['g_pow', '빛나는 행성', '전기 공급 20,000', s => sup(s), 2e4],
  ['g_big1', '별에서 온 주문', '초대형 주문 1건 완수', s => s.cnt.big || 0, 1], ['g_big5', '별들의 단골', '초대형 주문 5건 완수', s => s.cnt.big || 0, 5], ['g_big10', '별의 공장장', '초대형 주문 10건 완수', s => s.cnt.big || 0, 10], ['g_fast', '약속은 지킨다', '초대형 주문 5건을 기한 안에 완수', s => s.cnt.bigF || 0, 5],
  ['g_cap', '수도 함락', '적의 수도 무너뜨리기', s => s.cnt.cap || 0, 1], ['g_kill', '행성 방위군', '균수 5,000마리 처치', s => s.cnt.kill || 0, 5000], ['g_mag', '떠다니는 길', '자기부상 컨베이어 500칸', s => cnt(s, 'belt4'), 500], ['g_away', '잠들지 않는 공장', '게임을 닫은 동안 물건 1만 개 생산', s => s.cnt.away || 0, 1e4],
].map(([id, n, d, v, n2]) => ({ id, n, d, v, n2, big: 1, f: s => v(s) >= n2 })));
