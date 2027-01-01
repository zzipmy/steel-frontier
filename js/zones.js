// 1.18: 연습 지도의 구역과 땅. 지도를 만드는 쪽(sim.js), 땅에 그리는 쪽(render.js), 공장을 짓는 쪽(demo.js)이 함께 본다. 자리는 본부에서 잰 칸 수
export const EXPO = 3; // 이 땅을 쓰는 지도의 번호(mv). 예전 연습 지도 저장은 예전 땅 그대로 열린다
// id, 이름, 왼쪽 위 x y, 너비, 높이, 색, 설명
export const ZONES = [
  { id: 'hub', n: '본부 광장', x: -22, y: -16, w: 44, h: 32, c: '#e0b54a', d: '모든 줄이 모이는 곳입니다. 열두 줄이 본부 네 면으로 들어갑니다. 왼쪽 아래에는 굴착기, 전기 용광로, 로봇팔로 된 가장 작은 첫 공장이 있습니다.' },
  { id: 'iron', n: '제철 구역', x: -153, y: -41, w: 108, h: 72, c: '#8fa3b5', d: '철광석을 캐서 용광로 예순 대로 녹입니다. 철괴는 볼트와 강재가 되어 본부로 갑니다. 전기, 초고압, 플라즈마 용광로를 나란히 볼 수 있습니다.' },
  { id: 'elec', n: '구리·전자 구역', x: -61, y: -125, w: 110, h: 76, c: '#d98a4e', d: '구리와 석영이 구리선, 유리, 제어기판을 거쳐 집적회로가 됩니다. 합성수지는 석유화학 단지에서 드론이 실어 옵니다.' },
  { id: 'mech', n: '기계 조립 구역', x: 59, y: -125, w: 94, h: 62, c: '#6fb0c9', d: '베어링, 전동기, 서보장치를 차례로 조립합니다. 조립기 세 종류와, 둘레를 빠르게 하는 강화 신호탑이 있습니다.' },
  { id: 'oil', n: '석유화학 단지', x: 62, y: -35, w: 104, h: 58, c: '#b58ad6', d: '원유를 정제해 가스와 역청을 얻고, 합성수지와 전지 셀을 만듭니다. 관, 지하관, 밸브, 저장 탱크의 쓰임을 볼 수 있습니다.' },
  { id: 'power', n: '발전 단지', x: 57, y: 46, w: 122, h: 72, c: '#f0d155', d: '풍력, 태양광, 태양열, 지열, 수력, 석탄, 토륨, 핵융합까지 전기를 만드는 모든 방법이 모여 있습니다.' },
  { id: 'logi', n: '물류 단지', x: -153, y: 44, w: 98, h: 66, c: '#7cc08a', d: '컨베이어 네 등급, 로봇팔 세 종류, 분배기와 결합기, 지하 통로와 교차로, 트럭과 드론을 견주어 볼 수 있습니다.' },
  { id: 'lab', n: '연구 단지', x: -37, y: 42, w: 80, h: 44, c: '#5cc3b0', d: '기술 연구소 스무 곳이 네 줄의 시편을 나누어 씁니다. 아래쪽 공원에서는 정화탑과 묘목장이 공기를 맑게 합니다.' },
  { id: 'war', n: '방어 시험장', x: -37, y: 100, w: 80, h: 44, c: '#d9665a', d: '훈련용 균수가 일정한 간격으로 걸어옵니다. 기관포탑, 방전탑, 광선포탑, 장거리 포대, 수리탑, 방벽이 어떻게 함께 막는지 보세요.' },
  { id: 'space', n: '우주 단지', x: -153, y: -125, w: 84, h: 72, c: '#8c93e8', d: '가장 복잡한 물건을 로봇팔만으로 이어 만들고, 화물 발사대가 로켓으로 쏘아 보냅니다. 궤도 수신소는 우주의 햇빛을 전기로 바꿉니다.' },
];
// 광맥: [자원 번호(ORES 순서, 1부터), x, y, 너비, 높이]. 0번은 물
export const FIELDS = [
  [1, -20, 8, 6, 7], [1, -151, -37, 24, 9], [1, -151, -23, 24, 9], [3, -151, -7, 18, 9], [4, -151, 7, 18, 9], [2, -59, -121, 24, 9], [5, 23, -121, 24, 9], [1, 127, -121, 24, 9],
  [6, 158, -29, 5, 5], [6, 158, -21, 5, 5], [6, 158, -13, 5, 5], [6, 158, -5, 5, 5], [0, 138, -15, 15, 9], [3, 126, -5, 24, 9], [3, 129, 60, 18, 9], [8, 149, 49, 5, 5], [8, 157, 49, 5, 5], [8, 165, 49, 5, 5], [0, 152, 62, 17, 11], [7, 59, 103, 18, 9], [2, -151, 49, 24, 9],
];
export const big = s => s.diff === 'free' && s.mv >= EXPO && !s.region; // 열 구역으로 된 큰 연습 공장인가
export const TARGET = [3, 176]; // 훈련용 군락
const BOX = [-164, -136, 190, 196]; // 평평하게 다지는 땅
export function paint(W, c, land, ore, amt, nests, finds) {
  const [x0, y0, x1, y1] = BOX; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const j = (c + y) * W + c + x, e = Math.min(x - x0, x1 - 1 - x, y - y0, y1 - 1 - y); if (e < 6 && ((x * 7 + y * 13) % 11 + 11) % 11 > e * 2) continue; land[j] = ore[j] = amt[j] = 0; }
  const out = q => q.x < c + x0 - 8 || q.x > c + x1 + 8 || q.y < c + y0 - 8 || q.y > c + y1 + 8; for (const L of [nests, finds]) for (let i = L.length; i--;) if (!out(L[i])) L.splice(i, 1);
  for (const [k, x, y, w, h] of FIELDS) for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { const u = Math.min(a, w - 1 - a), v = Math.min(b, h - 1 - b), j = (c + y + b) * W + c + x + a; if (w > 5 && u + v < 1 + ((a * 5 + b * 3) % 3 > 1 ? 1 : 0)) continue; if (!k) { land[j] = 1; continue; } ore[j] = k; amt[j] = k === 6 || k === 8 ? 1 : 200000; }
  nests.push({ x: c + TARGET[0], y: c + TARGET[1], hp: 4000, m: 4000, rage: 0 }); }
// 연습 지도가 늘 살아 움직이게 하는 일: 보급 적재함을 다시 채우고, 사격 훈련 표적을 보내고, 부서진 훈련용 군락을 되살린다
export const DRILL = { gap: 420, n: 7, hp: .5 };
export function expoTick(s) {
  if (s.tick % 40 === 0) for (const e of s.others || []) if (e.eat) { for (const k in e.inv) s.stock[k] += e.inv[k]; e.inv = {}; } else if (e.sup) for (const k of e.sup) if (!((e.inv[k] || 0) >= 200)) e.inv[k] = 400;
  if (s.drillOff) return; const c = s.hub.x + 1, [tx, ty] = TARGET;
  if (s.tick % 600 === 300 && !s.nests.some(n => Math.hypot(n.x - c - tx, n.y - c - ty) < 30)) { s.nests.push({ x: c + tx, y: c + ty, hp: 4000, m: 4000, rage: 0, d: [], near: false }); s.rev++; }
  if (s.tick % DRILL.gap === 0 && s.foes.length < DRILL.n * 2 && (s.turrets?.length || 0) > 7) { const w = s.tick / DRILL.gap | 0, K = ['scout', 'scout', 'ram', 'spit']; for (let i = 0; i < DRILL.n; i++) { s.spawn(w % 4 === 3 && i === 3 ? 'siege' : K[(i + w) % 4], c + tx - 24 + i * 8 + s.rand() * 3, c + ty - 20 - s.rand() * 3); const f = s.foes.at(-1); f.hp *= DRILL.hp; f.dr = 1; } } }
