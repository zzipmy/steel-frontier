// 연습 지도: 모든 것이 열려 있고, 건물마다 본보기가 실제로 돌아가는 큰 공장. 구역의 자리는 zones.js
import { ITEMS, OVER, BUILD, RECIPES, TECHS, MILESTONES } from './data.js'; import { Sim, W, DX, DY } from './sim.js'; import { EXPO, TARGET } from './zones.js';
const OPP = [0, 3, 2, 1], isB = t => BUILD[t].k === 'belt';
// 배치의 지문. 미리 돌려 둔 파일(expodata.js)이 지금 배치로 만든 것인지 시험이 견준다
export const sig = s => { let h = 7; for (const e of s.ents.values()) for (const c of [e.type, e.x, e.y, e.dir, e.recipe].join()) h = (h * 31 + c.charCodeAt(0)) | 0; return s.ents.size + ':' + (h >>> 0).toString(36); };
export function practice(seed = 1) {
  let s = new Sim(seed, 'free', 0, EXPO); const c = W / 2; s.level = MILESTONES.length; s.over = true; for (const t in TECHS) if (!TECHS[t].rep) s.applyTech(t, true); s = s.travel().travel(); // 적색 고원에 미리 다녀와 화물 발사대가 보낼 곳을 만든다
  for (const b in BUILD) if (b !== 'hub' && !BUILD[b].junk) s.builds.add(b); for (const r in RECIPES) s.recipes.add(r); s.cpu = 12; for (const k in ITEMS) if (!ITEMS[k].fl) s.stock[k] = 1e7;
  const bad = [], show = {};
  // F(ox, oy, m): 구역 안의 좌표계. m이면 좌우를 뒤집는다
  const F = (ox, oy, m) => {
    const X = (x, n = 1) => c + (m ? ox - x - n + 1 : ox + x), D = d => m ? OPP[d] : d;
    const P = (t, x, y, d = 0, r, o) => { const ax = X(x, BUILD[t].s), ay = c + oy + y, q = s.place(t, ax, ay, D(d)); if (!q.id) { bad.push([t, ax - c, ay - c, q.err]); return {}; } const e = s.ents.get(q.id); if (r) s.setRecipe(q.id, r); if (o) Object.assign(e, o); return e; };
    // 꺾은선을 따라 줄을 놓는다. 다른 줄을 가로지르는 칸에는 교차로를 놓는다
    const L = (t, ...p) => { for (let i = 0; i + 1 < p.length; i++) { const [x, y] = p[i], [a, b] = p[i + 1], dx = Math.sign(a - x), dy = Math.sign(b - y), d = dy < 0 ? 0 : dx > 0 ? 1 : dy > 0 ? 2 : 3; for (let n = Math.max(Math.abs(a - x), Math.abs(b - y)), k = 0; k < n + (i + 2 === p.length ? 1 : 0); k++) { const u = x + dx * k, v = y + dy * k, e = s.at(X(u), c + oy + v); if (!e) P(t, u, v, d); else if (isB(t) && isB(e.type) && e.dir % 2 !== d % 2 && k) { s.remove(e.id); P('cross', u, v); } else if (isB(t) && !['spl', 'mrg', 'cross'].includes(e.type) || t === 'rail' && e.type !== 'rail') bad.push([t, X(u) - c, oy + v, e.type + ' 위']); } } };
    // 지하 통로로 (x1,y)에서 (x2,y)까지. 세로면 v
    const U = (x1, x2, y, v, t = 'under') => { const d = v ? x2 > x1 ? 2 : 0 : x2 > x1 ? 1 : 3; if (v) { P(t, y, x1, d); P(t, y, x2, d); } else { P(t, x1, y, d); P(t, x2, y, d); } };
    const sup = (x, y, ...k) => { const e = P('chest2', x, y); e.sup = k; e.inv = Object.fromEntries(k.map(i => [i, 400])); return e; }; // 비지 않는 보급 적재함
    // 굴착기 밭: 가운데 줄 양쪽에 n대씩. 줄은 y=3, 오른쪽으로 흐른다
    const mine = (n, bt = 'belt2', t = 'miner2') => { const w = BUILD[t].s, x0 = i => i * w + (i >> 1), W1 = x0(n - 1) + w; L(bt, [0, w], [W1, w]); for (let i = 0; i < n; i++) { P(t, x0(i), 0, 2); P(t, x0(i), w + 1, 0); if (i % 4 === 1) P('pole2', x0(i) + w, w - 1); } P('pole2', W1 + 1, w - 2); return W1; };
    // 양쪽에서 넣고 가운데로 모으는 공장 줄. 재료 하나: 들어오는 줄은 (-4, M), 나가는 줄은 (n*s, M)
    const hall = (n, t, r, o = {}) => { const z = BUILD[t].s, M = 3 + z, E = n * z, bi = o.i || 'belt2', bo = o.o || 'belt2', A = o.a || 'arm_fast', y2 = 2 * M; P(o.m ? 'mrg' : bi, -4, M, 1); P('spl', -3, M, 1); L(bi, [-3, M - 1], [-3, 0], [E - 1, 0]); L(bi, [-3, M + 1], [-3, y2], [E - 1, y2]); L(bo, [0, M], [E - 1, M]);
      for (let i = 0; i < n; i++) { const x = i * z; P(A, x, 1, 2); P(t, x, 2, 0, r); P(A, x, 2 + z, 2); P(A, x, M + 1, 0); P(t, x, M + 2, 0, r); P(A, x, y2 - 1, 0); if (!(i % (z > 2 ? 2 : 3))) { P('pole', x + 1, 1); P('pole', x + 1, y2 - 1); } } P('pole2', E, 1); P('pole2', E, y2 - 1); return [E, M]; };
    // 재료 둘: 바깥 줄 A는 (-7, M), 안쪽 줄 B는 (-7, M+1)로 들어온다
    const duo = (n, t, r, o = {}) => { const z = BUILD[t].s, M = 4 + z, E = n * z, bi = o.i || 'belt2', A = o.a || 'arm_fast', y2 = 2 * M; P(bi, -7, M, 1); P('spl', -6, M, 1); L(bi, [-6, M - 1], [-6, 0], [E - 1, 0]); L(bi, [-6, M + 1], [-6, y2], [E - 1, y2]); L(bi, [-7, M + 1], [-4, M + 1]); P('spl', -3, M + 1, 1); L(bi, [-3, M], [-3, 1], [E - 1, 1]); L(bi, [-3, M + 2], [-3, y2 - 1], [E - 1, y2 - 1]); L(o.o || 'belt2', [0, M], [E - 1, M]);
      for (let i = 0; i < n; i++) { const x = i * z; P('arm_long', x, 2, 2); P(A, x + 1, 2, 2); P(t, x, 3, 0, r); P(A, x, 3 + z, 2); P(A, x, M + 1, 0); P(t, x, M + 2, 0, r); P('arm_long', x, y2 - 2, 0); P(A, x + 1, y2 - 2, 0); if (z > 2 ? !(i % 2) : 0) { P('pole', x + 2, 2); P('pole', x + 2, y2 - 2); } else if (z < 3 && !(i % 3)) { P('pole', x + 1, 2 + z + 1); P('pole', x + 1, M + 1); } } P('pole2', E, 2); P('pole2', E, y2 - 2); return [E, M]; };
    // 보급 적재함에서 재료를 받아 출하 적재함으로 보내는 공장 줄. 출하 적재함에 든 물건은 본부 창고로 들어간다
    const plant = (n, t, r, o = {}) => { const K = Object.keys(RECIPES[r].in), z = BUILD[t].s, E = n * z; const out = M => { const e = P('chest2', E, M - 1); e.eat = 1; e.inv = {}; }; if (K.length < 2) { const [, M] = hall(n, t, r, { ...o, m: 1 }); for (const g of [-1, 1]) { sup(-7, g < 0 ? M - 2 : M + 1, K[0]); for (const q of [2, 1]) { P('arm_fast', -5, M + g * q, 1); P('belt3', -4, M + g * q, g < 0 ? 2 : 0); } } return out(M); } const [, M] = duo(n, t, r, o); sup(-10, M - 1, K[0]); P('arm_fast', -8, M, 1); P('arm_fast', -8, M - 1, 1); P('belt3', -7, M - 1, 2); sup(-10, M + 1, K[1]); P('arm_fast', -8, M + 1, 1); P('arm_fast', -8, M + 2, 1); P('belt3', -7, M + 2, 0); out(M); };
    return { P, L, U, sup, mine, hall, duo, plant };
  };
  const G = F(0, 0), { P, L, U, sup } = G, mark = (k, e) => (show[k] = e, e);
  const towers = (...l) => { for (const [x, y] of l) P('pole2', x, y); };

  // ---- 본부 광장 ----
  towers([-3, -9], [3, -7], [-5, 5], [5, 5], [-24, -7], [24, 6], [-7, 24], [9, 24], [-7, -24], [9, -24]);
  for (const y of [9, 12]) P('miner', -20, y, 1); L('belt', [-18, 9], [-17, 9]); P('belt', -15, 9, 1); P('belt', -14, 9, 1); P('furnace', -13, 9, 0, 'iron'); P('arm', -11, 9, 1); L('belt', [-10, 9], [-9, 9]); P('asm', -8, 8, 0, 'bolt'); P('arm', -5, 9, 1); L('belt', [-4, 9], [-1, 9], [-1, 2]); P('pole', -18, 11); P('pole', -12, 11); P('pole', -6, 11); // 가장 작은 첫 공장
  P('mrg', -16, 9, 1); L('belt', [-18, 12], [-16, 12], [-16, 10]);

  // ---- 제철 ----
  { const a = F(-150, -36), b = F(-150, -22), S = F(-122, -38), T = F(-122, -24); a.mine(6, 'belt3'); b.mine(6, 'belt3'); L('belt3', [-129, -33], [-127, -33]); L('belt3', [-129, -19], [-127, -19]); S.hall(6, 'furnace', 'iron', { i: 'belt3', o: 'belt3' }); T.hall(5, 'furnace2', 'iron', { i: 'belt3', o: 'belt3' });
    const B = F(-88, -39); L('belt3', [-110, -33], [-96, -33]); P('spl', -95, -33, 1).pri = 1; L('belt3', [-94, -33], [-93, -33]); B.hall(4, 'asm', 'bearing', { o: 'belt3' }); L('belt3', [-95, -32], [-95, -26], [-62, -26]); U(-61, -58, -26); // 베어링. 남는 철괴는 아래 줄로 돌아 나가 따로 본부로 간다
    F(-150, -6).mine(4); const Z = F(-88, -25); L('belt3', [-112, -19], [-96, -19]); L('belt2', [-136, -3], [-96, -3], [-96, -17]); P('belt2', -96, -18, 1); Z.duo(4, 'furnace2', 'steel'); // 강재
    F(-150, 8).mine(4); const K = F(-122, 6); L('belt2', [-136, 11], [-127, 11]); K.hall(5, 'furnace', 'brick'); // 벽돌
    L('belt3', [-76, -33], [-62, -33]); U(-61, -58, -33); L('belt3', [-57, -33], [-52, -33], [-52, -1], [-2, -1]); L('belt3', [-80, -19], [-62, -19]); U(-61, -58, -19); L('belt3', [-57, -19], [-55, -19], [-55, 0], [-2, 0]); L('belt2', [-112, 11], [-52, 11], [-52, 1], [-2, 1]); L('belt3', [-57, -26], [-49, -26], [-49, 26], [-13, 26]); U(-12, -10, 26); L('belt3', [-9, 26], [1, 26], [1, 2]);
    towers([-100, -6], [-80, -6], [-62, -6], [-48, -8], [-36, -5], [-100, 6], [-64, 14], [-104, 18]); }

  // ---- 구리·전자 ----
  { const a = F(-58, -120); a.mine(6, 'belt3'); const S = F(-30, -122); L('belt3', [-37, -117], [-35, -117]); S.hall(5, 'furnace2', 'copper', { i: 'belt3', o: 'belt3' }); L('belt3', [-20, -117], [-4, -117], [-4, -114]); P('spl', -4, -113, 2).pri = 1; L('belt3', [-4, -112], [-4, -110], [-36, -110], [-36, -103]); P('belt3', -36, -102, 1); P('belt3', -35, -102, 1);
    const V = F(-30, -108); V.hall(4, 'asm2', 'wire', { i: 'belt3', o: 'belt3' }); L('belt3', [-18, -102], [0, -102], [0, -106], [71, -106]); // 구리선은 기계 구역으로

    const q = F(46, -120, 1); q.mine(6, 'belt3'); const g = F(17, -122, 1); L('belt3', [25, -117], [22, -117]); g.hall(3, 'furnace3', 'glass', { i: 'belt3' }); // 유리
    L('belt2', [11, -117], [5, -117], [5, -86]); P('belt2', 5, -85, 3); for (const x of [4, 3, 2]) if (x !== 3) P('belt2', x, -85, 3); L('belt3', [-3, -113], [3, -113], [3, -85]); P('belt3', 3, -84, 3); P('belt3', 2, -84, 3); if (s.at(c + 3, c - 85)) s.remove(s.at(c + 3, c - 85).id); P('cross', 3, -85);
    const B = F(-6, -92, 1); B.duo(5, 'asm2', 'a_board'); // 제어기판: 유리와 구리괴로 만드는 대체 레시피
    L('belt2', [-21, -85], [-32, -85]); L('belt2', [-33, -85], [-33, -76], [-21, -76]); P('spl', -20, -76, 1).pri = 1; L('belt2', [-19, -76], [47, -76]); P('spl', 48, -76, 1); L('belt2', [49, -76], [58, -76]);
    L('belt2', [-20, -75], [-20, -44], [-1, -44], [-1, -2]); L('belt2', [48, -75], [48, -67]); P('belt2', 48, -66, 3);
    const C = F(40, -73, 1); P('dport', 54, -65, 0, 0, { sm: 'drop' }); P('arm_fast', 53, -65, 3); P('arm_fast', 53, -64, 3); P('belt2', 52, -64, 0); L('belt2', [52, -65], [48, -65]); C.duo(2, 'asm3', 'chip'); L('belt2', [34, -66], [1, -66], [1, -2]); // 집적회로
    s.remove(s.at(c + 5, c - 100).id); P('spl', 5, -100, 2).pri = 2; L('belt2', [6, -100], [20, -100], [20, -46], [0, -46], [0, -2]); // 남는 유리는 본부로
    for (const [x, y] of [[30, -79], [38, -79], [30, -57], [38, -57]]) { const e = P('beacon', x, y); for (let i = 0; i < 2; i++) s.setMod(e.id, 'm_speed'); }
    towers([-8, -113], [14, -108], [34, -110], [50, -104], [56, -88], [44, -80], [26, -70], [10, -74], [-8, -70], [-28, -70], [-38, -84], [-40, -104], [-10, -54], [14, -54], [-10, -38], [10, -38], [56, -69], [33, -79]); }

  // ---- 기계 조립 ----
  { const a = F(150, -120, 1); a.mine(6, 'belt3'); const S = F(121, -122, 1); L('belt3', [129, -117], [126, -117]); S.hall(3, 'furnace2', 'iron', { i: 'belt3', o: 'belt3' }); L('belt3', [115, -117], [99, -117]); const B = F(94, -123, 1); B.hall(3, 'asm', 'bearing', { i: 'belt3' }); // 베어링
    L('belt2', [85, -117], [74, -117], [74, -100]); P('belt3', 74, -99, 1); L('belt3', [75, -99], [76, -99]); L('belt3', [72, -106], [72, -99]); L('belt3', [72, -98], [76, -98]); const M = F(84, -106); M.duo(3, 'asm2', 'motor', { i: 'belt3' }); // 전동기
    L('belt2', [93, -99], [116, -99], [116, -80]); P('belt2', 116, -79, 3); P('belt2', 115, -79, 3); L('belt2', [59, -76], [64, -76], [64, -68], [118, -68], [118, -79]); P('belt2', 118, -78, 3); L('belt2', [117, -78], [115, -78]); const V = F(107, -86, 1); V.duo(3, 'asm3', 'servo'); // 서보장치
    L('belt2', [98, -79], [58, -79], [58, -40], [24, -40], [24, -1], [2, -1]);
    for (const [x, y] of [[98, -89], [104, -89], [98, -71], [104, -71]]) { const e = P('beacon', x, y); for (let i = 0; i < 2; i++) s.setMod(e.id, i ? 'm_save' : 'm_speed'); }
    towers([62, -108], [102, -90], [66, -92], [66, -72], [84, -70], [120, -90], [120, -72], [122, -106], [54, -54], [40, -42], [28, -24], [86, -90]); }

  // ---- 석유화학 ----
  { for (const y of [-28, -20, -12, -4]) P('well', 159, y, 0, 0, { oc: OVER.max }); L('pipe', [158, -2], [158, -30], [96, -30]); const X = i => 100 + i * 4;
    for (let i = 0; i < 6; i++) { const x = X(i); P('chem', x, -29, 0, 'refine'); P('upipe', x, -26, 2); P('upipe', x, -24, 2); P('arm', x + 2, -26, 2); P('pole', x + 3, -27); } L('pipe', [98, -23], [140, -23]); // 정제: 위로 원유, 아래로 가스와 역청
    L('belt2', [133, -25], [64, -25], [64, 0], [2, 0]); for (let i = 0; i < 8; i++) { const x = 68 + i * 3; P('gen', x, -28); P('arm', x, -26, 0); P('gen', x, -23); P('arm', x, -24, 2); } // 역청을 태우는 발전소
    for (const x of [100, 104, 108, 112]) P('tank', x, -22); for (const x of [116, 120, 124]) P('turb', x, -22); P('cc', 128, -22); P('cc', 133, -22); L('pipe', [155, 9], [155, -18], [104, -18]); for (const y of [-14, -11]) P('pump', 153, y); for (const x of [140, 144, 148]) P('pump', x, -17); for (const x of [126, 130]) P('diesel', x, -32);
    L('pipe', [98, -22], [98, -12], [125, -12]); s.remove(s.at(c + 98, c - 16).id); P('valve', 98, -16); // 가스 밸브
    F(150, -4, 1).mine(4); L('belt2', [136, -1], [126, -1], [126, -6], [100, -6]); for (let i = 0; i < 4; i++) { const x = X(i); P('chem', x, -11, 0, 'resin'); P('arm_long', x, -8, 0); P('arm', x + 2, -8, 2); P('pole', x + 3, -9); } L('belt2', [123, -7], [87, -7]); P('spl', 86, -7, 3); L('belt2', [85, -7], [82, -7], [82, -1]); P('mrg', 82, 0, 2); P('belt2', 82, 1, 3); L('belt2', [81, 1], [2, 1]); // 합성수지
    if (s.at(c + 64, c)) 0; L('belt2', [86, -8], [86, -12], [78, -12]); P('dport', 76, -12);
    L('pipe', [154, 9], [100, 9]); for (let i = 0; i < 4; i++) { const x = 100 + i * 5; P('chem', x, 10, 0, 'cell'); P('arm_long', x, 13, 0, 0, { flt: 'copper' }); P('arm_long', x + 1, 13, 0, 0, { flt: 'resin' }); P('arm', x + 2, 13, 2); P('pole', x + 3, 12); } L('belt2', [119, 14], [90, 14], [90, 0], [83, 0]); P('mrg', 92, 14, 3);
    sup(122, 15, 'copper'); sup(122, 18, 'resin'); P('arm', 121, 15, 3); P('arm', 121, 18, 3); L('belt2', [120, 18], [120, 15], [98, 15], [98, 17], [92, 17], [92, 15]); // 구리와 수지를 한 줄에 섞어도 끝이 본부라 막히지 않는다
    towers([95, -27], [119, -22], [129, -32], [70, -30], [78, -30], [86, -30], [74, -20], [84, -20], [134, -27], [142, -26], [156, -24], [156, -8], [95, -9], [126, -9], [126, -17], [143, -20], [151, -20], [156, -13], [116, 6], [98, 7], [124, 13], [80, -14], [80, -3], [66, -14], [48, 4], [66, 4], [36, 4], [128, 4], [146, 6]); }

  // ---- 발전 단지 ----
  { for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const x = 60 + i * 10, y = 49 + j * 10, b = i === 3; for (let v = 0; v < 5; v++) for (let u = 0; u < 5; u++) if (u !== 2 || v !== 2) P(b && (u + v) % 2 ? 'batt' : 'solar', x + u * 2, y + v * 2); P('pole2', x + 4, y + 4); } // 태양광 밭
    for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) P('wind', 60 + i * 4, 72 + j * 5); for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) P('pole2', 62 + i * 8, 75 + j * 10); // 바람 밭
    for (const [x, y] of [[103, 48], [109, 48], [115, 48], [121, 48], [127, 48], [133, 48]]) P('csp', x, y); towers([102, 53], [114, 53], [126, 53], [138, 53], [146, 53], [155, 54], [171, 54], [100, 47]);
    for (const x of [150, 158, 166]) P('geo', x, 50); for (const [x, y] of [[149, 66], [169, 66]]) P('hydro', x, y);
    F(147, 61, 1).mine(4); L('belt2', [133, 64], [104, 64]); for (let i = 0; i < 9; i++) { const x = 104 + i * 3; P('gen', x, 61); P('arm', x, 63, 0); P('gen', x, 66); P('arm', x, 65, 2); } towers([103, 60], [115, 60], [127, 60], [131, 69], [107, 69], [115, 69], [123, 69]); // 석탄 발전소 줄
    for (const x of [153, 155, 162, 164, 166]) P('pump', x, 73); P('pump', 169, 70); L('pipe', [171, 70], [171, 76], [103, 76]); L('pipe', [153, 75], [156, 75]); L('pipe', [162, 75], [167, 75]);
    for (const [t, x] of [['thor', 104], ['thor', 112], ['fusion', 122], ['fusion', 130]]) { const e = P(t, x, 77); if (t === 'thor') e.inv = { rod: 4 }; } for (const x of [140, 144, 148]) P('tank', x, 77); towers([109, 80], [120, 80], [127, 80], [135, 80]); // 물 관 아래에 원자로와 핵융합
    F(60, 104).mine(4); L('belt2', [74, 107], [97, 107]); L('pipe', [102, 76], [99, 76], [99, 100], [80, 100]); for (let i = 0; i < 3; i++) { const x = 80 + i * 5; P('chem', x, 101, 0, 'thorium'); P('arm_long', x, 105, 0); P('arm_long', x + 2, 104, 2); P('pole', x + 3, 103); }
    L('belt', [82, 106], [105, 106]); P('asm2', 104, 102, 0, 'rod'); P('arm', 104, 105, 0); sup(105, 99, 'alloy'); P('arm', 105, 101, 2); P('arm', 107, 103, 1); L('belt', [108, 103], [108, 90], [102, 90], [102, 82], [116, 82]); P('arm', 105, 81, 0); P('arm', 113, 81, 0); // 티타늄 광석 -> 토륨 -> 연료봉 -> 원자로
    towers([152, 78], [161, 77], [169, 78], [173, 72], [110, 100], [110, 88], [98, 96], [78, 100], [30, 28], [48, 38], [58, 46], [100, 70], [148, 59]);
  }

  // ---- 빈자리를 채우는 공장 줄 ----
  for (const [x, y, n, t, r] of [[-13, -16, 3, 'asm2', 'bolt'], [10, -16, 3, 'asm2', 'wire'], [11, 4, 4, 'furnace3', 'glass'],
    [-92, -1, 6, 'furnace', 'glass'], [-68, -1, 5, 'furnace', 'copper'], [-90, 14, 8, 'asm2', 's_ele'], [-140, 19, 6, 'furnace', 'iron'], [-117, 19, 6, 'furnace', 'iron'],
    [-50, -108, 3, 'asm2', 's_ele'], [-50, -91, 3, 'asm2', 'm_save'], [-46, -68, 7, 'asm3', 'servo'],
    [134, -108, 5, 'asm2', 's_mec'], [134, -91, 5, 'asm2', 'm_save'], [72, 6, 4, 'asm2', 'concrete'],
    [-115, -114, 5, 'asm3', 'm_speed'], [-85, -114, 4, 'asm3', 'm_save'], [-115, -97, 4, 'asm3', 'ammo2'], [-85, -97, 4, 'asm3', 's_ele'], [-115, -80, 5, 'asm3', 's_mec'], [-85, -80, 4, 'asm3', 'm_speed']]) F(x, y).plant(n, t, r, { o: 'belt3', i: 'belt3' });
  for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const x = 117 + i * 10, y = 86 + j * 10; for (let v = 0; v < 5; v++) for (let u = 0; u < 5; u++) if (u !== 2 || v !== 2) P('solar', x + u * 2, y + v * 2); P('pole2', x + 4, y + 4); } // 태양광 바다
  L('pipe', [126, 13], [154, 13]); L('pipe', [154, 10], [154, 12]); for (let i = 0; i < 6; i++) { P('tank', 130 + i * 4, 10); P('tank', 130 + i * 4, 14); } // 저장 탱크 마당
  // 도는 줄: 물건이 끝없이 도는 네모난 고리. 물건을 미리 얹어 둔다
  const ring = (x0, y0, x1, y1, t, ...k) => { const n = s.ents.size; L(t, [x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0 + 1]); let i = 0; for (const e of [...s.ents.values()].slice(n)) if (e.type === t) { e.items.push({ k: k[i % k.length], p: 60, o: 60, f: (e.dir + 2) % 4 }); i++; } };
  const pick = (t, x, y, d) => P(t, x, y, d);
  // ---- 물류 단지 ----
  { F(-150, 50).mine(6, 'belt2'); L('belt2', [-129, 53], [-126, 53]); const A = P('station', -125, 52, 1); L('rail', [-122, 53], [-119, 53], [-119, 33], [-11, 33], [-11, 21]); const B = P('station', -12, 18, 1, 0, { sm: 'drop' }); for (const y of [18, 19, 20]) P('arm_fast', -9, y, 1); L('belt3', [-8, 18], [-8, 21], [0, 21], [0, 2]); // 트럭 행렬로 본부까지
    P('spl', -55, -10, 2); L('belt2', [-56, -10], [-62, -10]); const C = P('station', -65, -11, 3); L('rail', [-64, -12], [-60, -12], [-60, -50], [-127, -50], [-127, -55]); P('station', -128, -58, 0, 0, { sm: 'drop' }); // 강재를 우주 단지로
    towers([-123, 50], [-116, 46], [-100, 42], [-80, 42], [-60, 42], [-40, 40], [-20, 34], [-14, 24], [-66, -14], [-80, -48], [-104, -48], [-124, -53]); s.rebuild(); for (let i = 0; i < 4; i++) s.addCart(A.id); for (let i = 0; i < 3; i++) s.addCart(C.id);
    ring(-148, 66, -112, 88, 'belt', 'bolt'); ring(-146, 68, -114, 86, 'belt2', 'wire', 'glass'); ring(-144, 70, -116, 84, 'belt3', 'board', 'chip'); ring(-140, 74, -120, 80, 'belt4', 'motor'); // 네 등급의 컨베이어 고리와 그 사이를 옮기는 로봇팔 세 종류
    for (let i = 0; i < 12; i++) { const x = -143 + i * 2.4 | 0, d = i % 2 ? 2 : 0; P('arm', x, 67, d); P('arm', x, 87, d); P('arm_fast', x, 69, d); P('arm_fast', x, 85, d); if (x > -140 && x < -120) { P('arm_long', x, 72, d); P('arm_long', x, 82, d); } }
    L('belt2', [-104, 76], [-100, 76]); P('spl', -99, 76, 1); P('mrg', -81, 76, 1); for (const o of [-6, 0, 6]) { const g = Math.sign(o), y = 76 + o; o ? L('belt2', [-99, 76 + g], [-99, y], [-95, y]) : L('belt2', [-98, 76], [-95, 76]); P('spl', -94, y, 1); P('mrg', -86, y, 1); for (const p of [-2, 0, 2]) { const h = Math.sign(p); p ? L('belt', [-94, y + h], [-94, y + p], [-86, y + p], [-86, y + h]) : L('belt', [-93, y], [-87, y]); } o ? L('belt2', [-85, y], [-81, y], [-81, 76 + g]) : L('belt2', [-85, 76], [-82, 76]); }
    { const n = s.ents.size; L('belt2', [-80, 76], [-77, 76], [-77, 88], [-106, 88], [-106, 76], [-105, 76]); const K = ['iron', 'copper', 'glass', 'steel']; let i = 0; for (const e of [...s.ents.values()].slice(n)) if (e.type === 'belt2') for (const p of [20, 130]) e.items.push({ k: K[i++ % 4], p, o: p, f: (e.dir + 2) % 4 }); for (const e of [...s.ents.values()].slice(n)) e.items.reverse(); } // 세 갈래로 나누고 다시 셋씩 나눈 뒤 모두 모은다
    ring(-73, 64, -58, 74, 'belt2', 'servo'); ring(-69, 69, -62, 88, 'belt', 'iron'); L('belt', [-73, 78], [-71, 78]); U(-70, -68, 78); L('belt', [-67, 78], [-64, 78]); U(-63, -61, 78); L('belt', [-60, 78], [-58, 78], [-58, 83], [-60, 83]); U(-61, -63, 83); L('belt', [-64, 83], [-67, 83]); U(-68, -70, 83); L('belt', [-71, 83], [-73, 83], [-73, 79]); { const q = s.at(c - 73, c + 81); for (const y of [79, 80, 81, 82]) s.at(c - 73, c + y).items.push({ k: 'copper', p: 60, o: 60, f: 2 }); } // 교차로와 지하 통로
    ring(-148, 93, -102, 108, 'belt2', 'concrete', 'brick'); ring(-147, 98, -103, 103, 'belt2', 'steel'); for (let i = 0; i < 11; i++) { const x = -146 + i * 4; P('arm_fast', x, 94, 2); P('chest2', x, 95); P('arm_fast', x, 97, 2); P('arm', x, 104, 2); P('chest', x, 105); P('arm', x, 106, 2); P('arm', x + 2, 106, 2); P('chest', x + 2, 105); P('arm', x + 2, 104, 2); } // 창고
    for (let i = 0; i < 11; i++) P('arm', -146 + i * 4, 107, 2); towers([-131, 77], [-125, 101], [-140, 101], [-110, 101], [-125, 91], [-108, 84], [-110, 64]); }
  // ---- 연구 단지 ----
  { const D = [['s_mat', 46, 0], ['s_mec', 50, 1], ['s_ele', 57, 0], ['s_chem', 61, 0]]; for (const [k, y] of D) { sup(-66, y, k); P('arm_fast', -64, y, 1); P('dport', -63, y, 1, 0, { flt: k }); const e = P('dport', -34, y, 0, 0, { sm: 'drop', flt: k }); } // 물류 단지에서 드론이 시편을 실어 온다
    for (const y of [46, 47, 50, 51, 57, 58, 61, 62]) P('arm_fast', -32, y, 1); L('belt2', [-31, 47], [-31, 46], [-27, 46], [-27, 49]); L('belt2', [-27, 50], [36, 50]); L('belt2', [-31, 50], [-31, 51], [36, 51]); L('belt2', [-31, 58], [-31, 57], [36, 57]); L('belt2', [-31, 62], [-31, 61], [-27, 61], [-27, 59]); L('belt2', [-27, 58], [36, 58]);
    for (let i = 0; i < 20; i++) { const x = -23 + i * 3; P('arm_long', x, 52, 2); P('arm', x + 1, 52, 2); P('lab', x, 53); P('arm_long', x, 56, 0); P('arm', x + 1, 56, 0); if (i % 2) P('pole', x + 2, 52); } towers([-36, 49], [-36, 59], [-29, 54], [38, 54], [-60, 54], [-60, 62], [-60, 48], [0, 42], [20, 42]); s.rebuild(); s.setTech('x_make');
    for (let i = 0; i < 9; i++) { const x = -32 + i * 8; P('nursery', x, 68); P('scrub', x + 4, 68); P('scrub', x, 76); P('nursery', x + 4, 76); P('pole2', x + 3, 73); } }
  // ---- 방어 시험장 ----
  { sup(-35, 131, 'ammo2'); P('arm_fast', -33, 132, 1); L('belt', [-32, 132], [40, 132]); for (let i = 0; i < 14; i++) { const x = -31 + i * 5; P('turret', x, 134); P('arm', x, 133, 2); } L('wall', [-37, 138], [42, 138]); L('wall', [-37, 139], [42, 139]);
    for (let i = 0; i < 6; i++) { P('arc', -29 + i * 12, 135 - 7); P('beam', -23 + i * 12, 128); } for (let i = 0; i < 5; i++) P('repair', -27 + i * 14, 124); for (let i = 0; i < 8; i++) P('pole2', -33 + i * 10, 130); sup(-35, 115, 'shell'); P('arm', -33, 116, 1); L('belt', [-32, 116], [30, 116]); for (let i = 0; i < 4; i++) { P('cannon', -20 + i * 14, 118); P('arm', -19 + i * 14, 117, 2); } for (let i = 0; i < 4; i++) P('pole2', -22 + i * 16, 122); towers([-2, 110], [-2, 96], [-2, 86]); }
  // ---- 우주 단지 ----
  { for (const x of [-98, -90, -82]) P('orb', x, -122); const K = [['frame', 'steel', 'bolt'], ['relay', 'servo', 'board'], ['dock', 'frame', 'chip', 'cell'], ['gate', 'rcore', 'alloy']];
    for (let j = 0; j < 4; j++) { const y = -121 + j * 13; K.forEach(([r, ...k], i) => { const x = -149 + i * 5; k.forEach((q, u) => { const h = P('chest', x + u, y + 1); h.sup = [q]; h.inv = { [q]: 400 }; P('arm_fast', x + u, y + 2, 2); }); const e = P('asm3', x, y + 3, 0, r); P('arm_fast', x + 3, y + 4, 1); if (i < 3) P('belt', x + 4, y + 4, 1); P('pole', x + 3, y + 2); P('pole', x + 2, y + 7); const b = P('beacon', x, y + 7); for (let q = 0; q < 2; q++) s.setMod(b.id, 'm_speed'); }); P('pole2', -152, y + 7); P('pole2', -131, y + 8); }
    L('belt2', [-130, -117], [-130, -60], [-98, -60]); for (let i = 0; i < 4; i++) { const x = -124 + i * 7; P('pad', x, -65); P('arm_fast', x + 1, -61, 0); P('arm_fast', x + 2, -61, 0); P('pole2', x + 5, -63); } for (const x of [-128, -127, -126]) P('arm_fast', x, -59, 0);
    towers([-100, -117], [-78, -117], [-100, -96], [-120, -117], [-62, -117], [-131, -62], [-90, -60]); }
  s.rebuild(); for (const n of s.nets) if (n.batts.length) n.en = Math.max(n.en || 0, 30000); for (const e of s.ents.values()) if (e.type === 'spl' && !(e.x < c - 80 && e.y > c + 60)) e.bm = 2; /* 겹친 줄이 분배기에서 풀려 막히지 않게 묶음째 나눈다. 아홉 갈래 견본은 하나씩 고르게 흐르도록 단일 처리로 둔다 */ s.bad = bad; return s;
}
