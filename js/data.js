// 게임 데이터. 새 재료/레시피/건물/연구는 이 파일에 줄을 추가하면 된다.
// 재료는 현실의 공업 재료이고, 레시피 수치와 연구 구성은 이 게임을 위해 정한 것이다.
export const TPS = 20;

export const ITEMS = {
  iron_ore: { n: '철광석', raw: 1 }, copper_ore: { n: '구리광석', raw: 1 }, coal: { n: '석탄', raw: 1 }, stone: { n: '석재', raw: 1 }, quartz: { n: '석영', raw: 1 },
  crude: { n: '원유', raw: 1, fl: 1 }, water: { n: '물', raw: 1, fl: 1 }, gas: { n: '정제 가스', fl: 1 }, // fl = 액체와 기체. 관으로만 옮긴다
  iron: { n: '철괴' }, copper: { n: '구리괴' }, brick: { n: '내화벽돌' }, glass: { n: '유리' }, steel: { n: '강재' },
  bolt: { n: '볼트' }, wire: { n: '구리선' }, bearing: { n: '베어링' }, motor: { n: '전동기' }, board: { n: '제어기판' }, concrete: { n: '콘크리트' },
  servo: { n: '서보장치' }, frame: { n: '중장비 골조' }, relay: { n: '궤도 중계기' }, ammo: { n: '탄약통' }, ammo2: { n: '철갑탄' },
  tar: { n: '역청' }, resin: { n: '합성수지' }, cell: { n: '전지 셀' }, chip: { n: '집적회로' }, dock: { n: '정거장 모듈' },
  shell: { n: '포격탄', late: 1 },
  titan_ore: { n: '티타늄 광석', raw: 1, late: 1 }, steam: { n: '지열 분출구', raw: 1, fl: 1, late: 1 }, titan: { n: '티타늄괴', late: 1 }, alloy: { n: '내열 합금', late: 1 }, rcore: { n: '반응로심', late: 1 }, gate: { n: '관문 모듈', late: 1 }, thorium: { n: '토륨', late: 1 }, rod: { n: '연료봉', late: 1 }, // 적색 고원에서 나거나 만드는 것
  m_speed: { late: 1, n: '가속 부품', mod: { sp: .25, pw: .4 }, d: '속도 25% 증가, 전기 40% 증가' }, m_save: { late: 1, n: '절전 부품', mod: { pw: -.3, pol: -.25 }, d: '전기 30% 감소, 공해 25% 감소' }, m_prod: { late: 1, n: '증산 부품', mod: { pr: .1, sp: -.1, pw: .3, pol: .15 }, d: '같은 재료로 10% 더 생산, 속도 10% 감소, 전기 30% 증가' }, // 설비의 강화 칸에 끼운다
  s_mat: { n: '재료 시편', lab: 1 }, s_mec: { n: '기계 시편', lab: 1 }, s_ele: { n: '전자 시편', lab: 1 }, s_chem: { n: '화학 시편', lab: 1 }, s_deep: { n: '심층 시편', lab: 1, late: 1 },
};

// t = 초, by = 작업 종류, alt = 기록 장치로 배우는 대체 레시피
const F = 'furnace', A = 'asm', C = 'chem';
export const RECIPES = {
  iron:    { n: '철괴', by: F, in: { iron_ore: 3 }, out: { iron: 2 }, t: 4 },
  copper:  { n: '구리괴', by: F, in: { copper_ore: 3 }, out: { copper: 2 }, t: 4 },
  brick:   { n: '내화벽돌', by: F, in: { stone: 4 }, out: { brick: 3 }, t: 6 },
  glass:   { n: '유리', by: F, in: { quartz: 4 }, out: { glass: 3 }, t: 6 },
  steel:   { n: '강재', by: F, in: { iron: 4, coal: 1 }, out: { steel: 2 }, t: 9 },
  bolt:    { n: '볼트', by: A, in: { iron: 2 }, out: { bolt: 6 }, t: 3 },
  wire:    { n: '구리선', by: A, in: { copper: 2 }, out: { wire: 5 }, t: 4 },
  ammo:    { n: '탄약통', by: A, in: { iron: 3, copper: 1 }, out: { ammo: 2 }, t: 5 },
  s_mat:   { n: '재료 시편', by: A, in: { brick: 3, bolt: 6 }, out: { s_mat: 2 }, t: 8 },
  bearing: { n: '베어링', by: A, in: { iron: 3 }, out: { bearing: 2 }, t: 4 },
  motor:   { n: '전동기', by: A, in: { bearing: 2, wire: 6 }, out: { motor: 1 }, t: 7 },
  s_mec:   { n: '기계 시편', by: A, in: { motor: 1, glass: 1 }, out: { s_mec: 2 }, t: 10 },
  board:   { n: '제어기판', by: A, in: { glass: 1, wire: 5 }, out: { board: 1 }, t: 5 },
  concrete:{ n: '콘크리트', by: A, in: { brick: 3, stone: 2 }, out: { concrete: 4 }, t: 6 },
  s_ele:   { n: '전자 시편', by: A, in: { board: 2, steel: 1 }, out: { s_ele: 2 }, t: 12 },
  servo:   { n: '서보장치', by: A, in: { motor: 1, board: 1 }, out: { servo: 1 }, t: 8 },
  frame:   { n: '중장비 골조', by: A, in: { steel: 3, bolt: 8 }, out: { frame: 1 }, t: 9 },
  relay:   { n: '궤도 중계기', by: A, in: { frame: 1, servo: 1, board: 3 }, out: { relay: 1 }, t: 15 },
  ammo2:   { n: '철갑탄', by: A, in: { ammo: 2, steel: 1 }, out: { ammo2: 2 }, t: 6 },
  refine:  { n: '원유 정제', by: C, in: { crude: 6 }, out: { gas: 4, tar: 1 }, t: 5, d: '부산물인 역청이 함께 나옵니다. 역청을 꺼내지 않으면 멈춥니다.' },
  resin:   { n: '합성수지', by: C, in: { gas: 6, coal: 1 }, out: { resin: 3 }, t: 6 },
  cell:    { n: '전지 셀', by: C, in: { water: 6, copper: 2, resin: 1 }, out: { cell: 1 }, t: 6 },
  s_chem:  { n: '화학 시편', by: A, in: { resin: 2, cell: 1, glass: 1 }, out: { s_chem: 3 }, t: 12 },
  chip:    { n: '집적회로', by: A, in: { board: 2, resin: 2 }, out: { chip: 1 }, t: 8 },
  dock:    { n: '정거장 모듈', by: A, in: { relay: 1, frame: 1, chip: 4, cell: 4 }, out: { dock: 1 }, t: 30 },
  shell:   { n: '포격탄', by: A, in: { ammo2: 2, steel: 2, resin: 2 }, out: { shell: 1 }, t: 10 },
  m_speed: { n: '가속 부품', by: A, in: { chip: 2, servo: 1 }, out: { m_speed: 1 }, t: 15 },
  m_save:  { n: '절전 부품', by: A, in: { chip: 2, cell: 2 }, out: { m_save: 1 }, t: 15 },
  m_prod:  { n: '증산 부품', by: A, in: { chip: 3, motor: 2, resin: 4 }, out: { m_prod: 1 }, t: 20 },
  titan:   { n: '티타늄괴', by: F, in: { titan_ore: 4, quartz: 1 }, out: { titan: 2 }, t: 8 },
  alloy:   { n: '내열 합금', by: F, in: { titan: 2, steel: 1, copper: 1 }, out: { alloy: 2 }, t: 10 },
  s_deep:  { n: '심층 시편', by: A, in: { alloy: 1, cell: 1, quartz: 2 }, out: { s_deep: 2 }, t: 14 },
  rcore:   { n: '반응로심', by: A, in: { alloy: 4, chip: 2, glass: 4 }, out: { rcore: 1 }, t: 18 },
  thorium: { n: '토륨', by: C, in: { titan_ore: 12, water: 10 }, out: { thorium: 1 }, t: 10, d: '티타늄 광석에 섞인 모래에서 원자로 연료를 골라냅니다.' },
  rod:     { n: '연료봉', by: A, in: { thorium: 3, alloy: 1 }, out: { rod: 1 }, t: 12 },
  gate:    { n: '관문 모듈', by: A, in: { rcore: 2, alloy: 6, dock: 1 }, out: { gate: 1 }, t: 30 },
  a_iron:  { n: '융제 제철', alt: 1, by: F, in: { iron_ore: 4, stone: 1 }, out: { iron: 4 }, t: 7, d: '석재를 섞어 불순물을 빼고 철을 더 얻습니다.' },
  a_steel: { n: '고탄소 제강', alt: 1, by: F, in: { iron: 3, coal: 2 }, out: { steel: 2 }, t: 6, d: '석탄을 더 쓰고 빠르게 만듭니다.' },
  a_wire:  { n: '피복 구리선', alt: 1, by: A, in: { copper: 1, coal: 1 }, out: { wire: 5 }, t: 4, d: '구리를 절반만 씁니다.' },
  a_bolt:  { n: '강재 절삭 볼트', alt: 1, by: A, in: { steel: 1 }, out: { bolt: 11 }, t: 4, d: '강재 하나로 볼트를 대량 생산합니다.' },
  a_motor: { n: '강심 전동기', alt: 1, by: A, in: { steel: 1, wire: 4 }, out: { motor: 1 }, t: 5, d: '베어링 공정을 건너뜁니다.' },
  a_board: { n: '후막 기판', alt: 1, by: A, in: { glass: 1, copper: 1 }, out: { board: 1 }, t: 6, d: '구리선 없이 구리괴로 만듭니다.' },
  a_concrete: { n: '골재 콘크리트', alt: 1, by: A, in: { brick: 1, stone: 5 }, out: { concrete: 4 }, t: 7, d: '벽돌을 아낍니다.' },
  a_frame: { n: '타설 골조', alt: 1, by: A, in: { steel: 2, concrete: 4 }, out: { frame: 1 }, t: 8, d: '볼트 대신 콘크리트로 굳힙니다.' },
  a_crack: { n: '역청 분해', alt: 1, by: C, in: { tar: 2, water: 4 }, out: { gas: 6 }, t: 5, d: '남는 역청을 가스로 되돌립니다.' },
  a_wet:   { n: '습식 제철', alt: 1, by: C, in: { iron_ore: 4, water: 5 }, out: { iron: 5 }, t: 5, d: '물로 불순물을 씻어 철을 더 얻습니다.' },
  a_cop:   { n: '침출 구리', alt: 1, by: C, in: { copper_ore: 4, water: 5 }, out: { copper: 5 }, t: 5, d: '물로 녹여 구리를 더 얻습니다.' },
  a_tarcon:{ n: '역청 콘크리트', alt: 1, by: A, in: { tar: 1, stone: 4 }, out: { concrete: 4 }, t: 5, d: '벽돌 대신 역청으로 굳힙니다.' },
  a_resin: { n: '역청 수지', alt: 1, by: C, in: { tar: 2, gas: 2 }, out: { resin: 3 }, t: 6, d: '남는 역청으로 수지를 만들어 가스를 아낍니다.' },
  a_cell:  { n: '흑연 전지', alt: 1, by: C, in: { coal: 2, water: 4, copper: 1 }, out: { cell: 1 }, t: 7, d: '합성수지 없이 석탄으로 만듭니다.' },
  a_servo: { n: '집적 서보', alt: 1, by: A, in: { chip: 1, bearing: 2, wire: 4 }, out: { servo: 2 }, t: 8, d: '집적회로 하나로 서보장치 두 개를 만듭니다.' },
  a_titan: { n: '습식 티타늄', alt: 1, reg: 1, by: C, in: { titan_ore: 4, water: 5 }, out: { titan: 3 }, t: 6, d: '석영 없이 물로 불순물을 씻어 더 많이 얻습니다.' },
  a_alloy: { n: '유리질 합금', alt: 1, reg: 1, by: F, in: { titan: 3, glass: 2 }, out: { alloy: 2 }, t: 10, d: '강재를 실어 오지 않아도 만들 수 있습니다.' },
  a_geo:   { n: '석영 제강', alt: 1, reg: 1, by: F, in: { iron: 5, quartz: 1 }, out: { steel: 2 }, t: 11, d: '석탄이 없는 곳에서도 강재를 만듭니다.' },
  a_chip:  { n: '석영 회로', alt: 1, by: A, in: { quartz: 3, wire: 8, resin: 2 }, out: { chip: 1 }, t: 9, d: '제어기판 없이 석영에서 바로 만듭니다.' },
};

// k = 동작 종류, s = 크기, pw = 전력 소비, rot = 방향 있음, cat = 건설 메뉴 분류, term = 장르에서 부르는 말
export const CATS = [['logi', '물류'], ['prod', '생산'], ['power', '전력'], ['fluid', '액체'], ['def', '방어·연구']];
export const BUILD = {
  belt:    { n: '컨베이어', k: 'belt', cat: 'logi', s: 1, rot: 1, hp: 60, cost: { iron: 1 }, speed: 15, term: '벨트', d: '물건을 화살표 쪽으로 옮깁니다. 손가락으로 길게 그리면 곧게 이어지고, 옆으로 두 칸을 가면 꺾입니다. 건물의 아무 면에나 바로 이으면 들어갑니다.' },
  belt2:   { n: '고속 컨베이어', k: 'belt', cat: 'logi', s: 1, rot: 1, hp: 80, cost: { bolt: 3, bearing: 1 }, speed: 30, term: '상위 벨트', d: '두 배 빠릅니다. 기존 컨베이어 위에 덧그리면 교체됩니다.' },
  belt3:   { n: '초고속 컨베이어', k: 'belt', cat: 'logi', s: 1, rot: 1, hp: 100, cost: { steel: 1, bearing: 1, resin: 1 }, speed: 45, term: '고급 벨트', d: '기본보다 세 배 빠릅니다. 기존 컨베이어 위에 덧그리면 교체됩니다.' },
  belt4:   { n: '자기부상 컨베이어', k: 'belt', cat: 'logi', s: 1, rot: 1, hp: 140, cost: { bolt: 5, wire: 3, bearing: 2, motor: 1, board: 1 }, speed: 60, term: '최상위 벨트', d: '물건을 띄워 기본보다 네 배 빠르게 보냅니다. 여러 줄을 하나로 모을 때 씁니다. 기존 컨베이어 위에 덧그리면 교체됩니다.' },
  under:   { n: '지하 통로', k: 'under', cat: 'logi', s: 1, rot: 1, hp: 80, cost: { iron: 5, brick: 2 }, span: 5, term: '지하 벨트', d: '같은 방향으로 두 개를 5칸 안에 놓으면 그 사이 땅 밑으로 지나갑니다.' },
  spl:     { n: '분배기', k: 'split', cat: 'logi', s: 1, hp: 80, rot: 1, cost: { iron: 4, copper: 2 }, term: '스플리터', d: '파란 화살표 한 곳으로 받아 주황 화살표 쪽으로 번갈아 내보냅니다. 처음에는 좌우 두 쪽, "사방 분배"를 연구하면 앞까지 세 쪽입니다. 깔려 있는 컨베이어 위에 바로 놓을 수 있습니다.' },
  mrg:     { n: '결합기', k: 'split', cat: 'logi', s: 1, hp: 80, rot: 1, cost: { iron: 4, copper: 2 }, term: '머저', d: '줄을 합치는 유일한 방법입니다. 파란 화살표 세 쪽(뒤와 좌우)으로 받아 주황 화살표 한 곳으로 모읍니다. 컨베이어 옆구리에 다른 줄을 대기만 하면 합쳐지지 않으니, 두 줄이 만나는 칸에 놓으세요. 깔려 있는 컨베이어 위에 바로 놓을 수 있습니다.' },
  split:   { n: '옛 분배기', k: 'split', s: 1, hp: 80, cost: { iron: 4, copper: 2 }, term: '스플리터', d: '1.2 버전까지 쓰던 사방 분배기입니다. 어느 쪽으로 들어와도 이어진 컨베이어로 번갈아 나눕니다. 위에 새 분배기나 결합기를 놓으면 바뀝니다.' },
  cross:   { n: '교차로', k: 'cross', cat: 'logi', s: 1, hp: 80, cost: { iron: 4, copper: 2 }, d: '두 컨베이어가 섞이지 않고 십자로 지나갑니다.' },
  arm:     { n: '로봇팔', k: 'arm', cat: 'logi', s: 1, rot: 1, hp: 60, cost: { iron: 2, copper: 1 }, half: 9, reach1: 1, term: '인서터', d: '건물이 만든 물건을 꺼내는 유일한 방법입니다. 파란 화살표 칸에서 집어 주황 화살표 칸에 놓습니다. 전력은 쓰지 않습니다.' },
  arm_long:{ n: '장축 로봇팔', k: 'arm', cat: 'logi', s: 1, rot: 1, hp: 60, cost: { iron: 3, bolt: 3 }, half: 9, reach1: 2, term: '긴 인서터', d: '두 칸 떨어진 곳에서 집어 두 칸 앞에 놓습니다.' },
  arm_fast:{ n: '고속 로봇팔', k: 'arm', cat: 'logi', s: 1, rot: 1, hp: 60, cost: { bolt: 3, bearing: 2, wire: 3 }, half: 4, reach1: 1, term: '빠른 인서터', d: '두 배 넘게 빠른 로봇팔입니다.' },
  chest:   { n: '적재함', k: 'chest', cat: 'logi', s: 1, hp: 120, cost: { iron: 6 }, cap: 400, term: '상자', d: '물건을 400개까지 보관합니다. 로봇팔로 꺼냅니다. 누르면 보관 한도를 줄일 수 있습니다.' },
  chest2:  { n: '대형 적재함', k: 'chest', cat: 'logi', s: 2, hp: 300, cost: { steel: 8, concrete: 6 }, cap: 2400, term: '큰 상자', d: '물건을 2400개까지 보관합니다.' },
  rail:    { n: '화물 도로', k: 'rail', cat: 'logi', s: 1, hp: 100, cost: { iron: 1 }, term: '트럭 도로', d: '트럭 행렬이 오가는 2차선 도로입니다. 손가락으로 길게 그리세요. 맞닿은 도로는 저절로 이어지고 갈림길도 됩니다.' },
  station: { n: '트럭 터미널', k: 'station', cat: 'logi', s: 3, rot: 1, hp: 400, pw: 5, cap: 1000, cost: { steel: 8, concrete: 8, motor: 1 }, term: '트럭 정거장', d: '도로 옆에 붙여 짓습니다. 싣는 터미널에는 컨베이어나 로봇팔로 물건을 넣고, 내리는 터미널에서는 로봇팔로 물건을 꺼냅니다. 싣고 내리는 데 시간이 걸리며 연구로 줄일 수 있습니다.' },
  dport:   { n: '드론 기지', k: 'drone', cat: 'logi', s: 2, rot: 1, hp: 260, pw: 18, cap: 400, range: 60, cost: { steel: 6, servo: 2, chip: 2 }, term: '물류 로봇 기지', d: '길이 없어도 하늘로 물건을 나릅니다. 싣는 기지에 물건을 넣으면 60칸 안의 내리는 기지로 드론 두 대가 스스로 오갑니다. 내리는 기지에서는 로봇팔로 물건을 꺼냅니다.' },
  pad:     { n: '화물 발사대', k: 'pad', cat: 'logi', s: 4, hp: 800, pw: 60, cap: 1000, cost: { steel: 40, concrete: 60, chip: 10, motor: 10 }, term: '행성 간 화물 로켓', d: '넣은 물건을 다른 지역의 본부 창고로 쏘아 보냅니다. 200개가 모이거나 30초가 지나면 발사합니다. 이 지역을 떠나 있어도 최근 평균만큼 계속 보냅니다.' },
  miner:   { n: '굴착기', slots: 1, k: 'miner', cat: 'prod', s: 2, rot: 1, hp: 200, pw: 5, cost: { iron: 10, brick: 4 }, pol: 4, term: '채굴 드릴', d: '광맥 위에 놓으면 캐서 주황 화살표 칸으로 저절로 내보냅니다. 로봇팔 없이 그 칸에 컨베이어만 놓으면 됩니다. 광맥이 고갈되면 30% 속도로 계속 캡니다.' },
  miner2:  { n: '대형 굴착기', slots: 2, k: 'miner', cat: 'prod', s: 3, rot: 1, hp: 350, pw: 12, cost: { steel: 8, motor: 4, bearing: 4 }, pol: 8, term: '상위 채굴 드릴', d: '3x3칸을 한꺼번에 캐서 굴착기보다 1.8배 빠릅니다.' },
  furnace: { n: '전기 용광로', slots: 1, k: 'craft', by: F, sp: 1, cat: 'prod', s: 2, hp: 220, pw: 6, cost: { iron: 4, brick: 10 }, pol: 3, term: '용광로', d: '광석을 녹여 금속, 벽돌, 유리로 바꿉니다. 컨베이어를 아무 면에나 붙이면 들어가고, 꺼낼 때는 로봇팔을 씁니다.' },
  furnace2:{ n: '초고압 용광로', slots: 2, k: 'craft', by: F, sp: 1.6, cat: 'prod', s: 2, hp: 300, pw: 11, cost: { steel: 8, brick: 12, board: 3 }, pol: 3.5, term: '상위 용광로', d: '1.6배 빠른 제련 설비입니다.' },
  asm:     { n: '조립기', slots: 1, k: 'craft', by: A, sp: 1, cat: 'prod', s: 3, hp: 300, pw: 9, cost: { iron: 14, brick: 6, copper: 4 }, pol: 2, term: '조립 기계', d: '여러 재료를 합쳐 부품을 만듭니다. 재료 줄은 아무 면에나 붙이고, 완성품은 로봇팔로 꺼냅니다.' },
  asm2:    { n: '정밀 조립기', slots: 2, k: 'craft', by: A, sp: 1.6, cat: 'prod', s: 3, hp: 400, pw: 16, cost: { steel: 6, motor: 3, board: 3 }, pol: 2.5, term: '상위 조립 기계', d: '1.6배 빠른 조립기입니다.' },
  furnace3:{ n: '플라즈마 용광로', slots: 3, k: 'craft', by: F, sp: 2.6, cat: 'prod', s: 2, hp: 420, pw: 22, cost: { alloy: 10, brick: 20, chip: 6 }, pol: 4, term: '최상위 용광로', d: '전기 용광로보다 2.6배 빠르고 강화 칸이 세 개입니다.' },
  asm3:    { n: '자율 조립기', slots: 3, k: 'craft', by: A, sp: 2.6, cat: 'prod', s: 3, hp: 520, pw: 30, cost: { alloy: 10, servo: 4, chip: 6 }, pol: 3, term: '최상위 조립 기계', d: '조립기보다 2.6배 빠르고 강화 칸이 세 개입니다.' },
  beacon:  { n: '강화 신호탑', slots: 2, k: 'beacon', cat: 'prod', s: 2, hp: 240, pw: 60, range: 6, cost: { steel: 10, chip: 8, servo: 4 }, term: '비컨', d: '끼운 가속 부품과 절전 부품의 효과를 6칸 안의 굴착기, 생산 설비, 기술 연구소, 펌프 모두에 절반씩 나눠 줍니다. 한 설비는 신호탑 네 개까지 받습니다. 증산 부품은 끼울 수 없습니다.' },
  chem:    { n: '화학 설비', slots: 2, k: 'craft', by: C, sp: 1, cat: 'fluid', s: 3, hp: 320, pw: 14, cost: { steel: 6, motor: 2, glass: 4, board: 2 }, pol: 5, term: '정유·화학 공장', d: '원유를 정제하고 합성수지와 전지 셀을 만듭니다. 액체는 관을 아무 면에나 붙이면 저절로 드나들고, 고체는 컨베이어로 넣고 로봇팔로 꺼냅니다.' },
  well:    { n: '유정 펌프', slots: 1, k: 'pump', cat: 'fluid', s: 3, hp: 280, pw: 10, cost: { steel: 6, motor: 2, concrete: 4 }, pol: 6, rate: 90, fk: 'crude', term: '원유 시추기', d: '검은 유정 위에 놓으면 원유를 분당 최대 90 뽑습니다. 고갈되지 않습니다. 옆에 관을 붙이세요.' },
  pump:    { n: '양수기', k: 'pump', cat: 'fluid', s: 2, hp: 180, pw: 4, cost: { iron: 8, motor: 1 }, rate: 90, fk: 'water', term: '취수 펌프', d: '물가에 붙여 지으면 물을 분당 90 퍼 올립니다. 물이 없는 땅에서는 지하수를 분당 30 얻습니다. 원통이 빠르게 뛰면 물가, 천천히 움직이면 지하수입니다.' },
  pipe:    { n: '관', k: 'pipe', cat: 'fluid', s: 1, hp: 80, cost: { iron: 1 }, vol: 20, term: '파이프', d: '액체와 기체를 옮깁니다. 맞닿은 관은 모두 한 줄로 이어지고 한 줄에는 한 종류만 흐릅니다. 손가락으로 길게 그리세요.' },
  upipe:   { n: '지하관', k: 'pipe', cat: 'fluid', s: 1, rot: 1, hp: 80, cost: { iron: 4, brick: 1 }, vol: 20, span: 9, term: '지하 파이프', d: '같은 방향으로 두 개를 9칸 안에 놓으면 땅 밑으로 이어집니다. 앞뒤 끝에만 관이 붙어서 다른 관과 섞이지 않습니다.' },
  valve:   { n: '밸브', k: 'pipe', cat: 'fluid', s: 1, hp: 80, cost: { iron: 3, motor: 1 }, vol: 5, term: '펌프와 스위치', d: '관 사이에 놓고 누르면 흐름을 끄고 켭니다. 꺼 두면 양쪽 관이 서로 다른 줄이 됩니다.' },
  tank:    { n: '저장 탱크', k: 'pipe', cat: 'fluid', s: 3, hp: 400, cost: { steel: 5, iron: 10 }, vol: 1500, term: '저장고', d: '액체를 1500까지 모아 둡니다.' },
  pole:    { n: '전신주', k: 'pole', cat: 'power', s: 1, hp: 80, cost: { iron: 1, copper: 2 }, reach: 3, link: 9, term: '전봇대', d: '둘레 3칸에 전기를 줍니다. 9칸 안의 전신주끼리 저절로 이어집니다.' },
  pole2:   { n: '송전탑', k: 'pole', cat: 'power', s: 1, hp: 160, cost: { steel: 3, copper: 4 }, reach: 5, link: 22, term: '대형 전봇대', d: '22칸까지 이어져 먼 광산에 전기를 보냅니다.' },
  gen:     { n: '석탄 발전소', k: 'gen', cat: 'power', s: 2, hp: 250, cost: { iron: 12, brick: 10 }, gen: 100, pol: 14, term: '증기 발전', d: '석탄이나 역청을 태워 전기 100을 만듭니다. 쓰는 만큼만 태웁니다. 컨베이어로 연료를 계속 넣으세요.' },
  wind:    { n: '풍력 발전소', k: 'wind', cat: 'power', s: 2, hp: 160, cost: { iron: 20, copper: 10, brick: 8 }, gen: 30, lo: 10, hi: 40, term: '풍력 터빈', d: '바람에 따라 전기 10~40을 만듭니다. 평균은 30입니다. 연료도 공해도 없습니다.' },
  solar:   { n: '태양광판', k: 'solar', cat: 'power', s: 2, hp: 120, cost: { glass: 6, copper: 5, steel: 2 }, gen: 50, term: '태양광 패널', d: '낮에 전기 50을 만들고 밤에는 멈춥니다. 하루 평균은 약 32입니다. 축전지와 함께 쓰세요.' },
  batt:    { n: '축전지', k: 'batt', cat: 'power', s: 2, hp: 180, cost: { cell: 4, steel: 3 }, cap: 4000, flow: 50, term: '축전기', d: '남는 전기를 모아 부족할 때 내보냅니다. 전기 50을 80초 동안 낼 수 있습니다. 위의 네모 하나가 25%이고, 다 차면 파랗게 켜집니다. 내보내는 동안에는 둘레에 파란 전기가 튑니다.' },
  turb:    { n: '가스 터빈', k: 'gen', cat: 'power', s: 3, hp: 380, cost: { steel: 12, motor: 4, board: 4 }, gen: 260, pol: 12, gasfuel: 'gas', per: 2, term: '화력 발전', d: '관으로 받은 정제 가스를 태워 전기 260을 만듭니다.' },
  cc:      { n: '복합 발전소', k: 'gen', cat: 'power', s: 4, hp: 700, cost: { steel: 40, concrete: 40, motor: 8, chip: 8 }, gen: 900, pol: 26, gasfuel: 'gas', cool: 'water', per: 1, term: '대형 발전소', d: '정제 가스를 태우고, 남은 열로 물을 끓여 한 번 더 발전합니다. 전기 900을 만들고 최대 출력에서 분당 가스 60과 물 60을 씁니다. 가스 터빈보다 가스를 70% 넘게 알뜰하게 씁니다.' },
  geo:     { n: '지열 발전소', k: 'geo', cat: 'power', s: 3, hp: 450, cost: { steel: 16, motor: 6, concrete: 20 }, gen: 320, term: '지열 발전', d: '적색 고원의 분출구 위에 놓으면 연료와 공해 없이 전기를 최대 320까지 계속 만듭니다. 덮은 분출구 칸이 많을수록 많이 나옵니다.' },
  hydro:   { n: '수력 발전소', k: 'geo', cat: 'power', s: 3, rot: 1, hp: 420, cost: { steel: 8, concrete: 20, motor: 3 }, gen: 120, full: 14, gap: 12, term: '수력 발전', d: '물가에 붙여 지으면 밤낮없이 전기를 최대 120까지 만듭니다. 연료도 공해도 없지만 둘레에 물이 많아야 하고, 서로 12칸 넘게 떨어져야 합니다.' },
  diesel:  { n: '원유 발전소', k: 'gen', cat: 'power', s: 2, hp: 280, cost: { iron: 20, steel: 6, motor: 2 }, gen: 170, pol: 24, gasfuel: 'crude', per: 2, term: '디젤 발전', d: '유정에서 뽑은 원유를 정제하지 않고 바로 태워 전기 170을 만듭니다. 짓기 쉽지만 공해가 가장 많습니다. 최대 출력에서 분당 원유 30을 씁니다.' },
  csp:     { n: '태양열 발전소', k: 'geo', cat: 'power', s: 4, hp: 380, cost: { steel: 30, glass: 60, concrete: 40, motor: 4 }, gen: 190, term: '집광형 태양열 발전', d: '거울로 모은 열을 소금 탱크에 담아 두어 밤에도 똑같이 전기 190을 만듭니다. 축전지가 필요 없는 대신 넓은 자리와 많은 유리가 듭니다.' },
  orb:     { n: '궤도 수신소', k: 'geo', cat: 'power', s: 4, hp: 500, cost: { dock: 2, chip: 30, steel: 40 }, gen: 550, max: 3, term: '우주 태양광', d: '궤도 정거장이 모은 햇빛을 전파로 받아 언제나 전기 550을 만듭니다. 어디에나 지을 수 있지만 한 지역에 세 곳까지만 받을 수 있습니다.' },
  thor:    { n: '토륨 원자로', k: 'gen', cat: 'power', s: 4, hp: 900, cost: { steel: 80, concrete: 200, chip: 40, alloy: 40 }, gen: 2500, solid: 'rod', burn: 150, cool: 'water', wps: 2, term: '원자력 발전', d: '연료봉 하나로 150초 동안 전기 2500을 만듭니다. 공해가 없습니다. 분당 물 120으로 식혀야 하고, 물이 끊기면 안전하게 멈춥니다. 연료봉은 컨베이어로 넣습니다.' },
  fusion:  { n: '핵융합 발전소', k: 'gen', cat: 'power', s: 4, hp: 1200, cost: { gate: 2, rcore: 8, alloy: 60, chip: 120 }, gen: 6000, gasfuel: 'water', per: .5, boot: 8000, term: '핵융합 발전', d: '물에서 얻은 수소로 전기 6000을 만듭니다. 처음 켤 때 같은 전력망의 축전지에 모아 둔 전기 8000을 한꺼번에 씁니다. 물이 끊겨 꺼지면 다시 시동해야 합니다. 최대 출력에서 분당 물 120을 씁니다.' },
  lab:     { n: '기술 연구소', slots: 2, k: 'lab', cat: 'def', s: 3, hp: 250, pw: 10, cost: { brick: 10, bolt: 16, wire: 12 }, term: '연구소', d: '시편을 넣으면 선택한 연구가 진행됩니다. 여러 개 지으면 빨라집니다.' },
  turret:  { n: '기관포탑', k: 'turret', cat: 'def', s: 2, hp: 400, cost: { iron: 12, copper: 6, bolt: 8 }, range: 11, term: '포탑', d: '11칸 안의 적을 쏩니다. 탄약통이나 철갑탄을 컨베이어나 로봇팔로 넣으세요. 포탑을 누르면 창고에서 직접 채울 수도 있습니다.' },
  arc:     { n: '방전탑', k: 'arc', cat: 'def', s: 2, hp: 450, pw: 40, cost: { steel: 8, board: 4, wire: 20 }, range: 8, dmg: 15, hits: 5, term: '전격 포탑', d: '탄약 없이 전기로 8칸 안의 적 다섯 마리까지 한꺼번에 공격합니다. 적이 있을 때만 전기를 씁니다.' },
  beam:    { n: '광선포탑', k: 'arc', cat: 'def', s: 2, hp: 550, pw: 90, cost: { alloy: 8, chip: 6, glass: 20 }, range: 14, dmg: 75, hits: 1, term: '레이저 포탑', d: '탄약 없이 14칸 안의 적 하나를 강한 광선으로 태웁니다. 덩치 큰 적에게 좋습니다. 적이 있을 때만 전기를 씁니다.' },
  cannon:  { n: '장거리 포대', k: 'cannon', cat: 'def', s: 3, hp: 600, pw: 25, cost: { steel: 20, concrete: 16, servo: 6, chip: 4 }, range: 70, dmg: 150, cd: 160, term: '곡사포', d: '포격탄으로 70칸 안의 균수 군락을 스스로 부숩니다. 맞은 군락 둘레는 자극을 받아 공격이 빨라질 수 있으니 방어선을 먼저 갖추세요.' },
  repair:  { n: '수리탑', k: 'repair', cat: 'def', s: 2, hp: 260, pw: 6, cost: { steel: 4, servo: 2, board: 2 }, range: 10, d: '10칸 안의 부서진 건물을 전투 중에도 고칩니다.', term: '수리 설비' },
  wall:    { n: '방벽', k: 'wall', cat: 'def', s: 1, hp: 500, cost: { brick: 3 }, term: '벽', d: '적을 막아 포탑이 쏠 시간을 법니다. 손가락으로 길게 그릴 수 있습니다.' },
  scrub:   { n: '정화탑', k: 'scrub', cat: 'def', s: 2, hp: 220, pw: 8, cost: { steel: 6, glass: 8, motor: 2 }, clean: 14, d: '주변 공해를 1분에 최대 14씩 빨아들입니다. 굴뚝이 많은 곳이나 군락 방향에 세우세요.' },
  nursery: { n: '묘목장', k: 'nurse', cat: 'def', s: 2, hp: 200, cost: { brick: 16, glass: 10, servo: 2 }, d: '24칸 안에 나무를 심고 시든 숲을 되살립니다. 숲은 공해를 빨아들입니다. 전기가 들지 않지만 숲이 우거지기까지 8분쯤 걸립니다.', term: '없음. 이 게임에만 있는 건물' },
  hub:     { n: '본부', k: 'hub', s: 3, hp: 2500, cost: {}, gen: 40, reach: 6, link: 9, range: 10, fixed: 1, d: '들어온 물건이 창고에 쌓입니다. 기본 전력 40과 약한 방어포를 갖췄습니다. 파괴되면 끝납니다.' },
};
export const CART = { cost: { steel: 4, motor: 3, board: 2 }, cap: 200, v: .4, rate: 1, max: 30 }; // 트럭 행렬: 적재량, 한 틱에 가는 칸, 한 틱에 싣거나 내리는 양(1이면 200개에 10초), 도로 한 줄의 최대 대수
export const FUEL = { coal: 12, tar: 20 }; // 연료 한 개가 최대 출력으로 타는 시간(초)

export const START = {
  stock: { iron: 180, copper: 60, brick: 80, stone: 40 },
  ores: ['iron_ore', 'copper_ore', 'stone'], // 처음부터 보이는 자원. 나머지는 연구(TECHS의 ore)로 드러난다
  builds: ['belt', 'cross', 'arm', 'chest', 'miner', 'furnace', 'pole', 'wind'],
  recipes: ['iron', 'copper', 'brick'],
};

export const MILESTONES = [
  { n: '전초기지 가동', need: { iron: 180, brick: 90 }, builds: ['asm', 'turret'], recipes: ['bolt', 'wire', 'ammo'], d: '철광석과 석재를 전기 용광로에서 가공해 본부로 보내세요.' },
  { n: '부품 생산', need: { bolt: 120, wire: 100 }, builds: ['lab', 'gen'], recipes: ['s_mat', 'glass'], d: '조립기로 볼트와 구리선을 만드세요.' },
  { n: '전력과 유리', need: { glass: 100, wire: 250 }, builds: [], recipes: ['bearing', 'motor', 's_mec'], d: '기술 연구소에서 석영 탐사와 석탄 탐사를 연구하면 광맥이 지도에 나타납니다. 석영을 녹이고 석탄 발전소로 전력을 늘리세요.' },
  { n: '기계화', need: { motor: 120, brick: 1000 }, builds: [], recipes: ['board', 'concrete'], d: '베어링과 구리선을 모아 전동기를 만드세요.' },
  { n: '전자화', need: { board: 450, concrete: 900 }, builds: [], recipes: ['servo', 's_ele', 'frame'], d: '제어기판 생산 라인을 세우세요. 다음 단계에는 제강 연구가 필요합니다.' },
  { n: '중공업', need: { steel: 1500, servo: 170 }, builds: [], recipes: ['relay'], d: '강재와 서보장치를 함께 생산하세요.' },
  { n: '궤도 통신망', need: { relay: 70 }, builds: [], recipes: [], end: 1, d: '궤도 중계기 70기를 완성하면 외부와 연락이 닿습니다.' },
  { n: '석유화학 단지', need: { resin: 260, cell: 90 }, builds: [], recipes: [], d: '유정 개발과 합성 화학을 연구해 원유에서 합성수지와 전지 셀을 만드세요. 가까운 유정은 균수 군락이 지키고 있습니다.' },
  { n: '집적 산업', need: { chip: 80, steel: 400 }, builds: [], recipes: ['dock'], d: '집적회로를 연구하고 생산 라인을 세우세요.' },
  { n: '궤도 정거장', need: { dock: 14 }, builds: [], recipes: [], end: 2, d: '정거장 모듈 14기를 완성하면 궤도에 정거장이 섭니다.' },
  { n: '원정 준비', need: { dock: 4, chip: 60, concrete: 300 }, builds: ['pad', 'geo'], recipes: ['titan'], go: 1, d: '정거장을 발판 삼아 두 번째 지역으로 떠날 배를 꾸립니다. 티타늄 탐사 연구를 마쳐야 떠날 수 있습니다.' },
  { n: '고원 정착', need: { titan: 200 }, builds: [], recipes: ['alloy', 's_deep'], reg: 1, d: '적색 고원의 티타늄 광맥은 군락이 지킵니다. 포탑을 전진시켜 길을 열고 티타늄을 캐서 녹이세요. 지도 창에서 지역을 옮깁니다.' },
  { n: '내열 산업', need: { alloy: 450 }, builds: [], recipes: ['rcore', 'gate'], reg: 1, d: '황무지에서 만든 강재를 발사대로 실어 와 내열 합금을 만드세요.' },
  { n: '항성 관문', need: { gate: 20 }, builds: [], recipes: [], end: 3, reg: 1, d: '관문 모듈 20기를 완성하면 별 사이의 문이 열립니다. 관문 하나에 정거장 모듈이 하나씩 들어가니 황무지에서 만들어 발사대로 실어 오세요.' },
];

// need = 시편 한 벌의 종류, n개 만큼 반복, t = 한 벌당 초
export const TECHS = {
  under:  { n: '지하 통로', need: ['s_mat'], u: 10, t: 5, builds: ['under'], d: '컨베이어 밑을 지나는 통로' },
  long:   { n: '장축 로봇팔', need: ['s_mat'], u: 12, t: 5, builds: ['arm_long'], d: '두 칸 건너 옮기는 팔' },
  wall:   { n: '방벽 공학', need: ['s_mat'], u: 10, t: 5, builds: ['wall'], d: '적을 막는 벽' },
  o_quartz: { n: '석영 탐사', need: ['s_mat'], u: 8, t: 5, ore: ['quartz'], d: '석영 광맥이 지도에 나타나고 캘 수 있음. 유리의 재료' },
  o_coal: { n: '석탄 탐사', need: ['s_mat'], u: 10, t: 5, ore: ['coal'], d: '석탄 광맥이 지도에 나타나고 캘 수 있음. 발전과 제강의 재료' },
  split:  { n: '분배와 합류', need: ['s_mat'], u: 8, t: 5, builds: ['spl', 'mrg'], d: '한 줄을 좌우로 나누는 분배기와 여러 줄을 하나로 합치는 결합기. 줄과 줄은 결합기가 있어야 합쳐집니다' },
  mk_miner: { n: '신형 굴착기', need: ['s_mat'], u: 18, t: 6, mk: ['miner'], d: '지어 둔 굴착기를 하나씩 눌러 신형으로 개조' },
  mk_furn: { n: '신형 전기 용광로', need: ['s_mat'], u: 18, t: 6, mk: ['furnace'], d: '지어 둔 전기 용광로를 하나씩 눌러 신형으로 개조' },
  mk_asm: { n: '신형 조립기', need: ['s_mat'], u: 22, t: 6, mk: ['asm'], pre: ['o_quartz'], d: '지어 둔 조립기를 하나씩 눌러 신형으로 개조' },
  steel:  { n: '제강', need: ['s_mat'], u: 30, t: 6, recipes: ['steel'], pre: ['o_coal'], d: '철괴와 석탄으로 강재 생산' },
  tune:   { n: '오버클럭', need: ['s_mat'], u: 25, t: 6, over: 1, d: 'CPU를 끼워 설비를 3단계까지 오버클럭. 한 단계마다 생산 100%, 전기 50% 증가' },
  dmg1:   { n: '탄두 개량 1', need: ['s_mat'], u: 30, t: 6, dmg: .25, pre: ['wall'], d: '포탑 피해 25% 증가' },
  drill1: { n: '채굴 효율 1', need: ['s_mat'], u: 40, t: 6, drill: .2, d: '같은 광맥에서 20% 더 채굴' },
  fast:   { n: '고속 물류', need: ['s_mat', 's_mec'], u: 25, t: 8, builds: ['belt2', 'arm_fast'], pre: ['under'], d: '두 배 빠른 컨베이어와 로봇팔' },
  grid:   { n: '고압 송전', need: ['s_mat', 's_mec'], u: 20, t: 8, builds: ['pole2'], pre: ['steel'], d: '먼 거리 송전탑' },
  solar:  { n: '태양광 발전', need: ['s_mat', 's_mec'], u: 35, t: 8, builds: ['solar'], pre: ['steel'], d: '연료가 필요 없는 발전' },
  u_dash: { n: '긴급가속', need: ['s_mat'], u: 24, t: 6, pre: ['wall'], d: '전투 기체 유틸리티. 누르면 10초 동안 두 배 빠르기로 움직임. 전투 기체 창에서 강화' },
  u_mend: { n: '긴급보수', need: ['s_mat', 's_mec'], u: 30, t: 8, pre: ['u_dash'], d: '전투 기체 유틸리티. 누르면 10초 동안 최대 내구도의 절반을 수리. 전투 기체 창에서 강화' },
  u_spray: { n: '사격난사', need: ['s_mat', 's_mec'], u: 35, t: 8, pre: ['dmg1'], d: '전투 기체 유틸리티. 누르면 15초 동안 사정거리 50%, 공격 속도 25% 증가, 명중률 절반. 포격형은 재장전 속도가 100% 더 빨라짐. 전투 기체 창에서 강화' },
  x_flame: { n: '화염 지대', need: ['s_mat', 's_mec', 's_ele'], u: 40, t: 10, pre: ['dmg2'], d: '화염형 전투 기체의 주포 특화. 화염 드론이 따라다니고, 공격한 자리에 5초 동안 불타는 땅이 남음. 전투 기체 창에서 3단계까지 강화' },
  x_gun:  { n: '확산탄', need: ['s_mat', 's_mec', 's_ele'], u: 40, t: 10, pre: ['dmg2'], d: '기총형 전투 기체의 주포 특화. 총알의 공격 범위가 1칸 늘어남. 전투 기체 창에서 3칸까지 강화' },
  x_how:  { n: '광역 포탄', need: ['s_mat', 's_mec', 's_ele'], u: 40, t: 10, pre: ['dmg2'], d: '포격형 전투 기체의 주포 특화. 폭발 범위가 두 배가 되고, 커진 자리의 적은 60%의 피해를 받음. 전투 기체 창에서 80%까지 강화' },
  dmg2:   { n: '탄두 개량 2', need: ['s_mat', 's_mec'], u: 50, t: 8, dmg: .35, pre: ['dmg1'], d: '포탑 피해 35% 추가 증가' },
  labs:   { n: '시험 자동화', need: ['s_mat', 's_mec'], u: 45, t: 8, lab: .5, d: '연구 속도 50% 증가' },
  split4: { n: '사방 분배', need: ['s_mat', 's_mec'], u: 20, t: 8, quad: 1, pre: ['split'], d: '지어 둔 분배기가 한꺼번에 강화되어 앞까지 세 쪽으로 내보냄' },
  o_rich: { n: '심부 광맥 탐사', need: ['s_mat', 's_mec', 's_ele'], u: 35, t: 10, ore: ['iron_rich', 'copper_rich'], pre: ['drill1', 'oil'], d: '먼 땅의 짙은 철과 구리 광맥이 드러남. 같은 굴착기로 50% 더 캠' },
  mk_oil: { n: '신형 석유 설비', need: ['s_mat', 's_mec', 's_ele'], u: 40, t: 10, mk: ['chem', 'well'], pre: ['oil'], d: '화학 설비와 유정 펌프를 하나씩 눌러 신형으로 개조' },
  asm2:   { n: '정밀 조립', need: ['s_mat', 's_mec', 's_ele'], u: 40, t: 10, builds: ['asm2'], pre: ['fast'], d: '1.6배 빠른 조립기' },
  furn2:  { n: '초고압 가열', need: ['s_mat', 's_mec', 's_ele'], u: 40, t: 10, builds: ['furnace2'], pre: ['grid'], d: '1.6배 빠른 제련' },
  deep1:  { n: '심부 채굴 1', need: ['s_mat', 's_mec'], u: 35, t: 8, dry: 1, pre: ['drill1'], d: '고갈된 광맥의 생산량 30% → 50%, 그 굴착기의 전력 30% 증가' },
  deep2:  { n: '심부 채굴 2', need: ['s_mat', 's_mec', 's_ele'], u: 60, t: 10, dry: 1, pre: ['deep1'], d: '고갈된 광맥의 생산량 50% → 70%, 그 굴착기의 전력은 기본보다 50% 증가' },
  clean1: { n: '집진 필터 1', need: ['s_mat'], u: 25, t: 6, clean: .2, d: '모든 건물의 공해 배출 20% 감소' },
  scrub:  { n: '대기 정화', need: ['s_mat', 's_mec'], u: 30, t: 8, builds: ['scrub'], pre: ['clean1', 'steel'], d: '공해를 빨아들이는 정화탑' },
  clean2: { n: '집진 필터 2', need: ['s_mat', 's_mec', 's_ele'], u: 50, t: 10, clean: .25, pre: ['scrub'], d: '공해 배출을 기본의 45%만큼 감소' },
  forest: { n: '조림', need: ['s_mat', 's_mec', 's_ele'], u: 30, t: 10, builds: ['nursery'], pre: ['clean1'], d: '숲을 심고 되살리는 묘목장. 숲은 공해를 빨아들임' },
  sort:   { n: '선별 제어', need: ['s_mat'], u: 15, t: 5, sort: 1, d: '로봇팔과 분배기가 고른 물건만 옮기게 설정' },
  store:  { n: '대용량 보관', need: ['s_mat', 's_mec'], u: 20, t: 8, builds: ['chest2'], pre: ['steel'], d: '2400개를 보관하는 대형 적재함' },
  oil:    { n: '유정 개발', need: ['s_mat', 's_mec'], u: 40, t: 8, ore: ['crude'], builds: ['well', 'pump', 'pipe', 'upipe', 'valve', 'tank', 'chem', 'diesel'], recipes: ['refine', 'resin'], pre: ['steel'], d: '검은 유정이 지도에 나타남. 원유를 뽑아 관으로 옮기고 합성수지 생산. 원유 발전소도 지을 수 있음' },
  ammo2:  { n: '철갑탄', need: ['s_mat', 's_mec'], u: 35, t: 8, recipes: ['ammo2'], pre: ['dmg1', 'steel'], d: '피해가 1.8배인 탄약' },
  repair: { n: '자동 수리', need: ['s_mat', 's_mec', 's_ele'], u: 35, t: 10, builds: ['repair'], pre: ['wall'], d: '전투 중에도 건물을 고치는 수리탑' },
  arc:    { n: '방전 무기', need: ['s_mat', 's_mec', 's_ele'], u: 45, t: 10, builds: ['arc'], pre: ['grid', 'dmg1'], d: '탄약 없이 전기로 여러 적을 공격하는 방전탑' },
  miner2: { n: '대형 굴착', need: ['s_mat', 's_mec', 's_ele'], u: 45, t: 10, builds: ['miner2'], pre: ['drill1', 'steel'], d: '3x3칸을 캐는 대형 굴착기' },
  chem:   { n: '합성 화학', need: ['s_mat', 's_mec', 's_ele'], u: 40, t: 10, recipes: ['cell', 's_chem'], pre: ['oil'], d: '전지 셀과 화학 시편 생산' },
  chip:   { n: '집적회로', need: ['s_mat', 's_mec', 's_ele'], u: 50, t: 10, recipes: ['chip'], pre: ['oil'], d: '제어기판과 합성수지로 집적회로 생산' },
  batt:   { n: '전력 저장', need: ['s_mat', 's_mec', 's_ele'], u: 40, t: 10, builds: ['batt'], pre: ['chem', 'solar'], d: '남는 전기를 모으는 축전지' },
  mk_asm2: { n: '신형 정밀 설비', need: ['s_mec', 's_ele', 's_chem'], u: 45, t: 10, mk: ['asm2', 'furnace2'], pre: ['chip', 'chem'], d: '정밀 조립기와 초고압 용광로를 하나씩 눌러 신형으로 개조' },
  mk_miner2: { n: '신형 대형 굴착기', need: ['s_mec', 's_ele', 's_chem'], u: 40, t: 10, mk: ['miner2'], pre: ['miner2', 'chem'], d: '대형 굴착기를 하나씩 눌러 신형으로 개조' },
  o_titan: { n: '티타늄 탐사', need: ['s_mec', 's_ele', 's_chem'], u: 40, t: 10, ore: ['titan_ore'], pre: ['chip', 'chem'], d: '적색 고원의 보랏빛 티타늄 광맥이 지도에 나타나고 캘 수 있음' },
  o_vent: { n: '지열 탐사', need: ['s_mec', 's_ele', 's_chem'], u: 25, t: 10, ore: ['steam'], pre: ['chem'], d: '적색 고원의 분출구가 지도에 나타남. 지열 발전소를 놓을 자리' },
  turb:   { n: '가스 발전', need: ['s_mat', 's_mec', 's_chem'], u: 50, t: 10, builds: ['turb'], pre: ['chem'], d: '정제 가스로 전기 260을 만드는 터빈' },
  belt3:  { n: '초고속 물류', need: ['s_mat', 's_mec', 's_chem'], u: 50, t: 10, builds: ['belt3'], pre: ['fast', 'chem'], d: '세 배 빠른 컨베이어' },
  belt4:  { n: '자기부상 물류', need: ['s_ele', 's_chem', 's_deep'], u: 70, t: 12, builds: ['belt4'], pre: ['belt3'], d: '기본보다 네 배 빠른 자기부상 컨베이어. 분배기, 결합기, 교차로, 지하 통로도 이 줄에 닿으면 함께 빨라짐' },
  pair:   { n: '묶음 집기', need: [], tier: 3, pay: { bolt: 500, wire: 500, board: 100 }, won: 5000, u: 1, t: 21, pair: 1, pre: ['stack'], d: '지어 둔 모든 로봇팔이 컨베이어에 묶음째 내려놓고 묶음째 집음. 지나가는 낱개 위에도 얹음. 묶는 수는 묶음 운반 1, 2, 3을 따라 두 개, 네 개, 다섯 개. 시편 대신 본부 창고의 재료와 돈을 냄' },
  labs2:  { n: '시험 자동화 2', need: ['s_mat', 's_ele', 's_chem'], u: 60, t: 10, lab: .7, pre: ['labs', 'chem'], d: '연구 속도 70% 추가 증가' },
  dmg3:   { n: '탄두 개량 3', need: ['s_mat', 's_mec', 's_ele'], u: 70, t: 10, dmg: .6, pre: ['dmg2', 'chem'], d: '포탑과 방전탑 피해 60% 추가 증가' },
  drill3: { n: '채굴 효율 3', need: ['s_mat', 's_mec', 's_ele'], u: 80, t: 10, drill: .5, pre: ['drill2', 'chem'], d: '50% 더 채굴' },
  feed:   { n: '탄약 이송', need: ['s_mat', 's_mec'], u: 25, t: 8, feed: 1, pre: ['dmg1'], d: '4칸 안의 기관포탑끼리 탄약을 나눠 가짐. 한 곳만 채우면 줄 전체가 채워짐' },
  stack:  { n: '묶음 운반 1', need: ['s_mat', 's_mec'], u: 40, t: 8, stack: 1, pre: ['fast', 'sort'], d: '로봇팔이 건물과 적재함에서 한 번에 두 개씩 옮김. 모든 결합기가 물건을 두 개씩 묶어 내보냄. 로봇팔은 묶음 집기를 마칠 때까지 컨베이어에 하나씩 내려놓음' },
  stack2: { n: '묶음 운반 2', need: ['s_mat', 's_mec', 's_ele'], u: 90, t: 10, stack: 2, pre: ['stack', 'chem'], d: '로봇팔이 한 번에 네 개씩 옮기고, 결합기가 네 개씩 묶음. 묶음 집기를 마쳤으면 로봇팔도 컨베이어에 네 개씩 겹쳐 놓음' },
  stack3: { n: '묶음 운반 3', need: ['s_mec', 's_ele', 's_chem'], u: 100, t: 10, stack: 1, pre: ['stack2', 'chip'], d: '로봇팔이 한 번에 다섯 개씩 옮기고, 결합기가 다섯 개씩 묶음. 묶음 집기를 마쳤으면 로봇팔도 컨베이어에 다섯 개씩 겹쳐 놓음' },
  rail:   { n: '도로 수송', need: ['s_mat', 's_mec'], u: 40, t: 8, builds: ['rail', 'station'], pre: ['steel', 'fast'], d: '도로와 터미널, 여러 대가 줄지어 스스로 오가는 트럭 행렬' },
  cars:   { n: '대형 트럭', need: ['s_mat', 's_mec', 's_ele'], u: 50, t: 10, cart: 200, pre: ['rail', 'chem'], d: '트럭 행렬이 더 길어지고, 하나가 200개 대신 400개를 실음' },
  cars2:  { n: '초대형 트럭', need: ['s_ele', 's_chem', 's_deep'], u: 60, t: 12, cart: 200, pre: ['cars'], d: '트럭 행렬 하나가 600개까지 실음' },
  dock1:  { n: '하역 장비 1', need: ['s_mat', 's_mec'], u: 30, t: 8, dock: .5, pre: ['rail'], d: '트럭과 드론의 상차와 하차가 1.5배 빨라짐' },
  dock2:  { n: '하역 장비 2', need: ['s_mat', 's_mec', 's_ele'], u: 55, t: 10, dock: 1, pre: ['dock1', 'chem'], d: '트럭과 드론의 상차와 하차가 처음의 2.5배로 빨라짐' },
  truck1: { n: '고출력 엔진 1', need: ['s_mat', 's_mec', 's_ele'], u: 35, t: 10, truck: .3, pre: ['rail'], d: '트럭 속도 30% 증가' },
  truck2: { n: '고출력 엔진 2', need: ['s_mat', 's_mec', 's_ele'], u: 60, t: 10, truck: .4, pre: ['truck1', 'chem'], d: '트럭 속도가 처음보다 70% 증가' },
  mend:   { n: '복구 예약', need: ['s_mat', 's_mec', 's_ele'], u: 40, t: 10, mend: 1, pre: ['repair'], d: '적에게 부서진 건물 자리에 건설 예약이 남고, 적이 물러나면 다시 지어짐' },
  cc:     { n: '복합 발전', need: ['s_mec', 's_ele', 's_chem'], u: 70, t: 12, builds: ['cc'], pre: ['turb', 'chip'], d: '가스와 물로 전기 900을 만드는 대형 발전소' },
  cannon: { n: '장거리 포격', need: ['s_mec', 's_ele', 's_chem'], u: 70, t: 12, builds: ['cannon'], recipes: ['shell'], pre: ['ammo2', 'chip'], d: '먼 군락을 부수는 포대와 포격탄' },
  mods:   { n: '강화 부품', need: ['s_mec', 's_ele', 's_chem'], u: 50, t: 10, recipes: ['m_speed', 'm_save'], pre: ['chip', 'chem'], d: '설비에 끼우는 가속 부품과 절전 부품' },
  mods2:  { n: '증산 부품', need: ['s_mat', 's_mec', 's_ele', 's_chem'], u: 70, t: 12, recipes: ['m_prod'], pre: ['mods'], d: '같은 재료로 더 많이 만드는 부품' },
  cond:   { n: '조건 제어', need: ['s_mat', 's_mec'], u: 20, t: 8, cond: 1, pre: ['sort'], d: '본부 창고의 재고가 많거나 적을 때만 설비, 로봇팔, 전신주가 움직이게 설정' },
  drone:  { n: '운반 드론', need: ['s_mat', 's_mec', 's_ele'], u: 45, t: 10, builds: ['dport'], pre: ['chip'], d: '길 없이 60칸 안의 기지끼리 물건을 나르는 드론' },
  drone2: { n: '대형 드론', need: ['s_mat', 's_mec', 's_ele'], u: 55, t: 10, carry: 20, pre: ['drone', 'chem'], d: '드론이 20개 대신 40개를 실음' },
  drone3: { n: '초대형 드론', need: ['s_ele', 's_chem', 's_deep'], u: 60, t: 12, carry: 20, pre: ['drone2'], d: '드론이 60개를 실음' },
  wing1:  { n: '드론 추진기 1', need: ['s_mat', 's_mec', 's_ele'], u: 40, t: 10, wing: .4, pre: ['drone'], d: '드론 속도 40% 증가' },
  wing2:  { n: '드론 추진기 2', need: ['s_mat', 's_mec', 's_ele'], u: 60, t: 10, wing: .6, pre: ['wing1', 'chem'], d: '드론 속도가 처음의 두 배' },
  beacon: { n: '강화 신호', need: ['s_mat', 's_mec', 's_ele', 's_chem'], u: 60, t: 12, builds: ['beacon'], pre: ['mods'], d: '강화 부품의 효과를 둘레 설비에 나눠 주는 신호탑' },
  hydro:  { n: '수력 발전', need: ['s_mat', 's_mec'], u: 25, t: 8, builds: ['hydro'], pre: ['steel'], d: '물가에 짓는 연료 없는 발전소' },
  csp:    { n: '태양열 발전', need: ['s_mat', 's_mec', 's_ele'], u: 45, t: 10, builds: ['csp'], pre: ['solar'], d: '밤에도 같은 전기를 내는 태양열 발전소' },
  orb:    { n: '궤도 전력', need: ['s_mec', 's_ele', 's_chem'], u: 80, t: 12, builds: ['orb'], pre: ['csp', 'chip'], d: '궤도 정거장에서 전기를 받는 수신소. 정거장 모듈이 필요' },
  thor:   { n: '토륨 원자력', need: ['s_ele', 's_chem', 's_deep'], u: 80, t: 12, builds: ['thor'], recipes: ['thorium', 'rod'], pre: ['cc'], d: '연료봉과 물로 전기 2500을 만드는 원자로' },
  fusion: { n: '핵융합', need: ['s_mec', 's_ele', 's_chem', 's_deep'], u: 120, t: 12, builds: ['fusion'], pre: ['thor'], d: '전기 6000을 만드는 마지막 발전소. 관문 모듈이 필요' },
  furn3:  { n: '플라즈마 가열', need: ['s_ele', 's_chem', 's_deep'], u: 60, t: 12, builds: ['furnace3'], pre: ['furn2', 'chip'], d: '2.6배 빠른 제련 설비' },
  asm3:   { n: '자율 조립', need: ['s_ele', 's_chem', 's_deep'], u: 60, t: 12, builds: ['asm3'], pre: ['asm2', 'chip'], d: '2.6배 빠른 조립기' },
  beam:   { n: '광선 무기', need: ['s_ele', 's_chem', 's_deep'], u: 50, t: 12, builds: ['beam'], pre: ['arc', 'chip'], d: '탄약 없이 먼 적을 태우는 광선포탑' },
  clean3: { n: '배기 재순환', need: ['s_mec', 's_chem', 's_deep'], u: 60, t: 12, clean: .2, pre: ['clean2'], d: '공해 배출을 기본의 65%만큼 감소' },
  labs3:  { n: '시험 자동화 3', need: ['s_ele', 's_chem', 's_deep'], u: 70, t: 12, lab: 1, pre: ['labs2'], d: '연구 속도 100% 추가 증가' },
  x_gen:  { n: '발전 연마', need: ['s_mat', 's_mec', 's_chem', 's_deep'], u: 60, t: 12, rep: 1, gen: .1, pre: ['labs3'], d: '반복 연구. 단계마다 모든 발전 설비의 출력 10% 증가' },
  x_dmg:  { n: '화력 연마', need: ['s_mat', 's_mec', 's_ele', 's_chem'], u: 60, t: 12, rep: 1, dmg: .15, pre: ['dmg3'], d: '반복 연구. 단계마다 포탑과 방전탑 피해 15% 증가' },
  x_drill:{ n: '채굴 연마', need: ['s_mat', 's_mec', 's_ele', 's_chem'], u: 60, t: 12, rep: 1, drill: .1, pre: ['drill3'], d: '반복 연구. 단계마다 10% 더 채굴' },
  x_make: { n: '공정 연마', need: ['s_mat', 's_mec', 's_ele', 's_chem'], u: 60, t: 12, rep: 1, make: .05, pre: ['mods', 'asm2'], d: '반복 연구. 단계마다 제련, 조립, 화학 설비가 5% 빨라짐' },
  drill2: { n: '채굴 효율 2', need: ['s_mat', 's_mec', 's_ele'], u: 60, t: 10, drill: .3, pre: ['drill1'], d: '30% 더 채굴' },
};

// 회수 장치를 여는 비용. 본부에서 max칸 안이면 그 줄을 쓴다. core = 기록 장치, tuner = 부품 상자
export const FINDR = 5; // 전투 기체가 이 거리 안에 있어야 연다
export const UNLOCK = [
  { max: 40, core: { iron: 60, brick: 30 }, tuner: { iron: 40, copper: 40 }, meteor: { iron: 40, brick: 20 } },
  { max: 90, core: { bolt: 120, wire: 80 }, tuner: { bolt: 80, glass: 40 }, meteor: { bolt: 40, wire: 40 } },
  { max: 150, core: { motor: 20, glass: 80 }, tuner: { motor: 15, concrete: 60 }, meteor: { motor: 5, bolt: 60 } },
  { max: 1e9, core: { steel: 60, board: 40 }, tuner: { steel: 40, servo: 10 }, meteor: { motor: 10, bolt: 60 } },
];

// 고갈된 광맥: 연구 단계별 생산 비율과 전력 배수
export const DRY = [{ rate: .3, pw: 1 }, { rate: .5, pw: 1.3 }, { rate: .7, pw: 1.5 }];
// 공해: 8x8칸 단위로 2초마다 퍼진다. spread 이웃으로 번지는 비율, soak 땅이 흡수하는 비율, eat 군락이 흡수하는 비율
export const POL = { cell: 8, spread: .1, soak: .0028, eat: .12 };
// 숲: 칸 공해의 soak만큼을 2초마다 흡수하고, 공해가 hurt를 넘으면 시든다. nurse/plant는 묘목장이 되살리고 심는 속도, range는 묘목장이 닿는 칸 수(8타일 단위). idle은 일지에 적는 멈춤의 길이(분)
export const WOOD = { soak: .006, hurt: 2, wilt: .0008, heal: .0006, nurse: .0035, plant: .002, range: 3, max: .95, idle: 5 };

// 하루 8분. 앞의 55%는 낮, 10%씩 해질녘과 새벽, 나머지는 밤
export const DAY = { len: 480, day: .55, dusk: .65, dawn: .9 };
export const ORE_CRUDE = 6, ORE_VENT = 8; // 굴착기로 캘 수 없는 칸
export const RICH = { iron_rich: 'iron_ore', copper_rich: 'copper_ore' }, RICHX = .5; // 짙은 광맥: 캐면 나오는 것, 더 나오는 비율
// 티어: at은 이 티어가 시작되는 목표 수
export const TIER = [
  { at: 0, n: '기초', d: '철과 구리와 석재로 첫 생산 줄을 세웁니다.' },
  { at: 2, n: '재료', d: '연구가 시작됩니다. 석영과 석탄 광맥을 찾아내고, 분배기와 결합기를 열고, 굴착기와 전기 용광로와 조립기를 신형으로 개조할 수 있습니다. 본부에서 한 대뿐인 전투 기체를 만들 수 있습니다.' },
  { at: 3, n: '기계', d: '분배기가 한꺼번에 강화됩니다. 멀리 있는 유정을 찾아내고, 유정을 지키는 군락을 부숩니다.' },
  { at: 5, n: '전자', d: '짙은 광맥을 찾아 더 멀리 나갑니다. 화학 설비와 유정 펌프를 신형으로 개조합니다.' },
  { at: 7, n: '화학', d: '정밀 설비와 대형 굴착기를 신형으로 개조하고, 적색 고원의 티타늄과 지열을 찾습니다.' },
  { at: 12, n: '심층', d: '가장 강한 설비와 발전소로 관문을 완성합니다.' },
];
// 신형 개조: 지을 수 있게 된 다음 티어에서 연구한다. c 비용, s 걸리는 시간(초). 개조하는 동안 그 설비는 멈춘다
export const MK = {
  miner:    { t: 'mk_miner', c: { bolt: 12, wire: 10, brick: 4 }, s: 20 },
  furnace:  { t: 'mk_furn', c: { brick: 14, bolt: 8, wire: 8 }, s: 25 },
  asm:      { t: 'mk_asm', c: { bolt: 14, wire: 14, glass: 8 }, s: 30 },
  well:     { t: 'mk_oil', c: { motor: 3, board: 3, concrete: 8 }, s: 40 },
  chem:     { t: 'mk_oil', c: { motor: 3, board: 4, concrete: 8 }, s: 40 },
  miner2:   { t: 'mk_miner2', c: { chip: 3, servo: 2, resin: 6 }, s: 45 },
  furnace2: { t: 'mk_asm2', c: { chip: 3, resin: 6, brick: 16 }, s: 45 },
  asm2:     { t: 'mk_asm2', c: { chip: 4, servo: 2, resin: 6 }, s: 50 },
};
export const HAND = 1.5; // 본부 제작은 생산 건물보다 재료를 이만큼 더 쓴다
export const WARTIER = 2, WARWAIT = 2; // 이 티어부터 공격이 시작되고, 티어가 오른 뒤 이만큼(분) 준비할 틈을 준다
export const REST = .5; // 일이 없어 멈춘 채광, 제조 설비가 쓰는 전기 비율
export const MKUP = { sp: 1.4, pw: 1.2 }; // 신형: 속도와 전기 배수
// 돌아다니는 균수: cap 한 지역의 최대 마리 수, gap 새 무리가 나오는 간격(초), r 군락에서 벗어나는 거리(칸), near 이만큼 다가온 건물에 성냄, mad 성난 시간(초)
export const WILD = { fill: 3, /* 건물 셋을 부수면 분이 풀려 2분 동안 얌전하다 */ cap: 36, gap: 50, r: [18, 42], near: 3.2, mad: 14, gold: .06 };
export const DRONE = { v: .25, carry: 20, n: 2, wait: 200, turn: 60 }; // 드론: 한 틱에 가는 칸, 적재량, 기지마다 대수, 덜 차도 떠나는 시간, 한 번 싣거나 내리는 시간
export const PAD = { load: 200, wait: 600, fly: 400 }; // 발사대: 한 번에 보내는 양, 덜 차도 쏘는 시간, 도착까지 걸리는 시간
export const BOOST = { eff: .5, max: 4 }; // 신호탑: 부품 효과의 비율, 한 설비가 받는 최대 개수
export const NEST = { hp: 900, big: 6000 }; // 군락 내구도
export const REGION = [{ n: '녹슨 황무지', d: '석탄과 원유가 있는 첫 번째 지역' }, { n: '적색 고원', d: '티타늄과 지열이 있지만 석탄, 원유, 강물이 없는 두 번째 지역' }];
export const KIT = { iron: 800, copper: 400, brick: 300, stone: 50, glass: 80, steel: 200, concrete: 160, bolt: 300, wire: 300, bearing: 40, motor: 60, board: 50, servo: 10, chip: 20, cell: 20, ammo: 300 }; // 두 번째 지역에 처음 내릴 때 함께 실어 가는 짐

export const OVER = { max: 3, make: 1, pw: .5 }; // 오버클럭 한 단계(CPU 하나)마다 생산 +100%, 전기 +50%
// 고장: 다음 고장까지 min~max분, 동시에 cap곳까지, 고친 뒤 rest분은 다시 고장 나지 않는다
export const BRK = { min: 5, max: 10, cap: 3, rest: 30, late: 2, games: 10 };
// 고장 나는 건물과 단계(미니게임 난이도 1~5). 여기에 없는 건물은 고장 나지 않는다
export const BTIER = { miner: 1, furnace: 1, asm: 1, lab: 1, wind: 1, gen: 1, pump: 2, furnace2: 2, asm2: 2, scrub: 2, miner2: 3, chem: 3, well: 3, turb: 3, repair: 3, dport: 4, beacon: 4, cc: 4, geo: 4, hydro: 2, diesel: 2, csp: 3, orb: 4, thor: 5, fusion: 5, furnace3: 5, asm3: 5, pad: 5 };
for (const s of [1, 2, 3, 4]) BUILD['wreck' + s] = { n: '폐건물', k: 'wreck', s, cost: {}, hp: 60 * s * s, junk: 1, cat: 'none', d: '수리하지 못해 폭발한 건물의 잔해입니다. 자리를 차지할 뿐 아무 일도 하지 않습니다.' };

// ore = 매장량 배수, calm = 공격이 없는 최소 시간(분), gap = 공격 사이 최소 간격(분), rage = 한 마리를 부르는 데 필요한 공해, size/grow = 무리 규모, terrain = 물과 암벽의 양, nest = 군락 최소 거리(바꾸면 저장된 지도가 어긋남), grab = 새 군락이 생기는 간격(분)
export const DIFF = {
  easy:   { n: '쉬움', ore: 2.5, calm: 20, gap: 7, rage: 1.7, size: 4, boss: .55, grow: .28, tough: .5, all: 1.35, terrain: .12, nest: 105, grab: 40, d: '자원이 많고 지형이 단순합니다. 군락이 멀고 공해에 둔감합니다.' },
  normal: { n: '보통', ore: 1, calm: 12, gap: 5, rage: 1.4, size: 4, grow: .32, tough: 1, all: 2, terrain: .5, nest: 90, grab: 25, d: '자원과 지형이 보통입니다. 공해가 퍼지면 방어선이 필요합니다.' },
  hard:   { n: '어려움', ore: 1, calm: 7, gap: 3, rage: 1, size: 6, boss: 1.15, grow: .34, tough: 1.25, all: 2.1, terrain: 1, nest: 70, grab: 20, d: '군락이 가깝고 공해에 민감해 자주 공격합니다. 지형이 복잡하고 자원은 보통입니다.' },
};
// 연습 지도: 난이도 목록과 따로 고른다. 모든 것이 열려 있고 공격이 없다
DIFF.free = { n: '연습', free: 1, ore: 2.5, calm: 1e6, gap: 10, rage: 1e12, size: 3, grow: .2, terrain: .12, nest: 105, grab: 0, d: '열 구역으로 된 큰 공장이 이미 돌아가고 있습니다. 모든 건물의 사용법과 본보기를 눌러 보고, 마음껏 고쳐 볼 수 있습니다. 기지를 노리는 공격은 오지 않습니다.' };
// 전투 시뮬레이션의 땅. 난이도 목록에는 나오지 않는다
Object.defineProperty(DIFF, 'arena', { value: { n: '전투 시뮬레이션', arena: 1, ore: 1, calm: 1e6, gap: 1e6, rage: 1e12, size: 3, grow: 0, terrain: .16, nest: 1e9, grab: 0, d: '' } });
// 세부 조절: '보통+o2a1e0'처럼 난이도 이름 뒤에 붙는다. o 자원, a 공격, e 군락 확장
export const TUNE = { o: { n: '자원량', l: [['적게', .6], ['기본', 1], ['많이', 1.8]] }, a: { n: '공격 세기', l: [['없음', 0], ['약함', .55], ['기본', 1], ['강함', 1.5]] }, e: { n: '군락 확장', l: [['끔', 0], ['켬', 1]] } };
// 도전 지도: 난이도 이름 뒤에 c1, c2, c3으로 붙는다. limit 제한 시간(분), timer 정해진 간격으로 오는 공격(분), emit 넘으면 안 되는 공해 배출
export const SCEN = [null,
  { n: '속도 시험', d: '110분 안에 목표 7 "궤도 통신망"을 이루세요. 자원이 넉넉하고 공격은 약합니다.', goal: 7, limit: 110, set: { ore: 1.8, terrain: .12, size: 3, grow: .15, grab: 0 } },
  { n: '생존', d: '공해와 관계없이 10분부터 3분마다 공격이 옵니다. 15번째 공격까지 막아 내세요.', wave: 15, timer: 3, from: 10, set: { ore: 2, terrain: .3, rage: 1e12, size: 4, grow: .4, grab: 0 } },
  { n: '청정 공장', d: '공해 배출을 분당 60 넘게 2분 이상 내지 않고 목표 7을 이루세요. 풍력, 태양광, 집진 필터가 열쇠입니다.', goal: 7, emit: 60, set: { ore: 1.5, terrain: .3, rage: 1 } },
];
// 주간 도전: 월요일 0시(한국 시간)마다 바뀐다. 주 번호에서 지도 씨앗과 조건이 정해져 모두 같은 승부를 한다
export const weekNo = (t = Date.now()) => Math.floor((t / 36e5 + 9 + 72) / 168), weekEnd = w => new Date(((w + 1) * 168 - 72 - 9) * 36e5);
const GOALW = [{ goal: 3, limit: 60 }, { goal: 4, limit: 95 }, { goal: 5, limit: 120 }];
const TWIST = [
  { n: '넉넉한 광맥', d: '자원이 두 배 가까이 많습니다', set: { ore: 1.8 }, g: 'ore' }, { n: '메마른 광맥', d: '자원이 40% 적습니다', set: { ore: .6 }, g: 'ore' },
  { n: '험한 땅', d: '물과 암벽이 많습니다', set: { terrain: 1 }, g: 'land' }, { n: '사나운 균수', d: '공해에 민감하고 무리가 큽니다', set: { size: 6, rage: 1, grow: .4 }, g: 'foe' },
  { n: '맑은 공기', d: '공해 배출이 분당 70을 넘은 채 2분이 지나면 실패합니다', emit: 70, g: 'foe' }, { n: '정해진 습격', d: '20분부터 6분마다 공격이 옵니다', timer: 6, from: 20, set: { rage: 1e12, size: 3, grow: .25 }, g: 'foe' },
];
export function weekly(w) {
  let a = Math.imul(w ^ 0x5bd1, 2654435761) >>> 0; const r = n => { a = Math.imul(a ^ (a >>> 15), 2246822519) + 0x9E3779B9 >>> 0; return ((a ^ (a >>> 13)) >>> 0) % n; }; // 같은 주에는 늘 같은 수가 나온다
  const G = GOALW[r(3)], A = TWIST[r(6)], L = TWIST.filter(t => t.g !== A.g), B = L[r(L.length)]; return { n: '주간 도전', wk: w, seed: 1 + r(1e6), goal: G.goal, limit: G.limit, tw: [A, B], emit: A.emit || B.emit, timer: A.timer || B.timer, from: A.from || B.from, set: { ore: 1, terrain: .3, grab: 0, ...A.set, ...B.set }, d: `${G.limit}분 안에 목표 ${G.goal} "${MILESTONES[G.goal - 1].n}"까지 이루세요. ${A.n}: ${A.d}. ${B.n}: ${B.d}.` };
}
export const TUNE0 = { o: 1, a: 2, e: 1 }; const memo = {};
export function diffOf(d) { if (memo[d]) return memo[d]; const [b, t] = String(d).split('+'), D = { ...(DIFF[b] || DIFF.normal) }; if (t) { const g = k => TUNE[k].l[+(t.match(RegExp(k + '(\\d)'))?.[1] ?? TUNE0[k])]?.[1] ?? 1, a = g('a'); D.ore *= g('o'); if (!a) { D.rage = 1e12; D.calm = 1e6; } else { D.size = Math.max(1, D.size * a); D.rage /= Math.sqrt(a); } if (!g('e')) D.grab = 0; const c = +(t.match(/c(\d)/)?.[1] || 0), w = +(t.match(/w(\d+)/)?.[1] || 0), S = w ? weekly(w) : SCEN[c]; if (S) { Object.assign(D, S.set, { scen: w ? 'w' + w : c, S }); D.n = S.n; } else D.n += ' (조절)'; } return memo[d] = D; }
// m = 모습을 빌려 오는 종, arm = 포탑 총알에서 받는 피해의 배수, boom = 터지는 넓이, heal = 1초에 둘레의 적을 고치는 비율, kids = 쓰러질 때 나뉘는 수
export const ENEMY = {
  scout: { n: '도약종', hp: 32, v: .12, dmg: 6, d: '가장 흔한 적입니다. 떼로 몰려와 총알받이가 됩니다' },
  ram:   { n: '각갑종', hp: 150, v: .075, dmg: 18, d: '단단한 껍질로 밀고 들어옵니다' },
  siege: { n: '거목종', hp: 560, v: .05, dmg: 45, d: '느리지만 아주 튼튼하고, 건물을 크게 부숩니다' },
  spit:  { n: '포자종', hp: 110, v: .065, dmg: 13, range: 6, d: '6칸 밖에서 산성 포자를 쏩니다' },
  ember: { n: '잿불종', hp: 210, v: .1, dmg: 24, d: '적색 고원에 사는 빠르고 튼튼한 종입니다' }, // 적색 고원
  dart:  { n: '질주종', hp: 24, v: .2, dmg: 6, m: 'scout', d: '푸른 도약종입니다. 두 배 가까이 빠르게 파고듭니다' },
  burst: { n: '폭발종', hp: 55, v: .1, dmg: 30, m: 'scout', boom: 2.3, d: '붉게 부푼 종입니다. 닿으면 터져 둘레를 부숩니다. 멀리서 쏘면 곁의 적까지 함께 터집니다' },
  shell: { n: '철갑종', hp: 190, v: .066, dmg: 22, m: 'ram', arm: .5, d: '강철빛 껍질이 포탑 총알을 절반만 받습니다. 전투 기체, 광선포탑, 방전탑으로 잡으세요' },
  mend:  { n: '치유종', hp: 130, v: .065, dmg: 8, m: 'spit', range: 4, heal: .04, d: '초록빛 포자로 둘레의 적을 계속 고칩니다. 먼저 잡으세요' },
  split: { n: '분열종', hp: 260, v: .07, dmg: 20, m: 'ember', kids: 3, d: '보랏빛 종입니다. 쓰러지면 질주종 셋으로 나뉩니다' },
  queen: { n: '모체종', hp: 2400, v: .035, dmg: 100, d: '무리를 이끄는 거대한 종입니다' }, // 14번째 공격부터 다섯 번에 한 번. 내구도는 공격 횟수와 난이도에 따라 늘어난다(sim.spawn)
};
