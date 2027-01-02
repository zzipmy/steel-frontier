// 기본 설계도: 처음 하는 사람이 그대로 놓고 재료 컨베이어만 이으면 돌아가는 모양. test/sim.test.js가 실제로 돌려 확인한다
const mk = (id, n, d, f) => { const l = [], P = (type, x, y, dir = 0, o = {}) => l.push({ type, x, y, dir, ...o }), L = (type, x, y, n, dir) => { for (let i = 0; i < n; i++) P(type, x + [0, 1, 0, -1][dir] * i, y + [-1, 0, 1, 0][dir] * i, dir); }; const [w, h] = f(P, L); return { id, n, d, w, h, l }; };
// 재료 줄 -> 로봇팔 -> 설비 -> 로봇팔 -> 완성품 줄
const row = (type, s, n, recipe) => (P, L) => { const w = s * n; L('belt', 0, 0, w, 1); for (let i = 0; i < n; i++) { P('arm', i * s, 1, 2); P('pole', i * s + 1, 1); P(type, i * s, 2, 0, { recipe }); P('arm', i * s, 2 + s, 2); } L('belt', 0, 3 + s, w, 1); return [w, 4 + s]; };
// 재료가 둘일 때: 바깥 줄은 장축 로봇팔이, 안쪽 줄은 보통 로봇팔이 집는다
const two = (type, s, n, recipe) => (P, L) => { const w = s * n; L('belt', 0, 0, w, 1); L('belt', 0, 1, w, 1); for (let i = 0; i < n; i++) { P('arm_long', i * s, 2, 2); P('arm', i * s + 1, 2, 2); P(type, i * s, 3, 0, { recipe }); P('arm', i * s, 3 + s, 2); P('pole', i * s + 1, 3 + s); } L('belt', 0, 4 + s, w, 1); return [w, 5 + s]; };
export const PRESETS = [
  mk('basesmelt', '제련 줄', '전기 용광로 6대. 위쪽 줄 왼쪽에 철광석을 넣으면 아래쪽 줄로 철괴가 나옵니다. 제조 항목을 바꾸면 구리에도 씁니다.', row('furnace', 2, 6, 'iron')),
  mk('basesteel', '강재 줄', '전기 용광로 4대. 맨 위 줄에 석탄, 둘째 줄에 철괴를 넣으세요. 제강과 장축 로봇팔 연구가 필요합니다.', two('furnace', 2, 4, 'steel')),
  mk('basebolt', '볼트 조립 줄', '조립기 3대. 위쪽 줄에 철괴를 넣으면 볼트가 나옵니다.', row('asm', 3, 3, 'bolt')),
  mk('basemotor', '전동기 줄', '조립기 3대. 맨 위 줄에 베어링, 둘째 줄에 구리선을 넣으세요.', two('asm', 3, 3, 'motor')),
  mk('baselab', '기술 연구소 세 곳', '위아래 네 줄에 시편을 한 종류씩 넣으세요. 한 줄에 섞으면 남는 시편이 길을 막습니다. 바깥 줄은 장축 로봇팔이 집습니다.', (P, L) => { for (const y of [0, 1, 7, 8]) L('belt', 0, y, 9, 1); for (const x of [0, 3, 6]) { P('arm_long', x, 2, 2); P('arm', x + 1, 2, 2); P('pole', x + 2, 2); P('lab', x, 3); P('arm_long', x, 6, 0); P('arm', x + 1, 6, 0); } return [9, 9]; }),
  mk('baseguard', '포탑 방어선', '기관포탑 4대와 방벽. 아래 줄에 탄약통을 넣으세요. 위쪽이 적이 오는 방향입니다.', (P, L) => { for (let i = 0; i < 12; i++) P('wall', i, 0); for (let i = 0; i < 4; i++) { P('turret', i * 3, 2); P('arm', i * 3, 4, 0); } L('belt', 0, 5, 12, 1); return [12, 6]; }),
  mk('basesun', '태양광과 축전지', '태양광판 8개와 축전지 12개. 연료 없이 밤낮으로 전기 약 220을 이어서 냅니다.', P => { for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { const edge = x % 4 === 0 && y % 4 === 0; if (x === 2 && y === 2 || edge) continue; P((x + y) % 2 && (x % 4 === 0 || y % 4 === 0) ? 'solar' : 'batt', x * 2, y * 2); } P('pole2', 4, 4); return [10, 10]; }),
  mk('basesample', '첫 연구 줄', '조립기가 재료 시편을 만들어 기술 연구소에 바로 넣습니다. 위쪽 줄에 내화벽돌, 아래쪽 줄에 볼트 컨베이어를 이으세요. 본부로 가는 줄 가운데에 끼워 넣어도 됩니다.', (P, L) => { L('belt', 0, 0, 7, 1); P('arm', 1, 1, 2); P('asm', 0, 2, 0, { recipe: 's_mat' }); P('arm', 3, 3, 1); P('pole', 3, 2); P('lab', 4, 2); P('arm', 1, 5, 0); L('belt', 0, 6, 7, 1); return [7, 7]; }),
  mk('basesplit', '네 갈래 분배', '왼쪽에서 들어온 물건을 네 줄로 똑같이 나눕니다.', (P, L) => { L('belt', 0, 3, 2, 1); P('spl', 2, 3, 1); P('belt', 2, 2, 0); P('belt', 2, 4, 2); P('belt', 2, 1, 1); P('belt', 2, 5, 1); for (const y of [1, 5]) { P('spl', 3, y, 1); L('belt', 3, y - 1, 3, 1); L('belt', 3, y + 1, 3, 1); } return [6, 7]; }),
];
