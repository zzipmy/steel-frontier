// 1.18: 건물이 물건을 받고 내주는 방법. 굴착기, 로봇팔, 분배기, 결합기처럼 방향이 정해진 것만 화살표로 알리고,
// 나머지 건물은 둘레의 띠로 "아무 면에나"를 보여 준다. 파란 띠 = 컨베이어를 아무 면에나, 주황 점선 = 로봇팔로 아무 면에서나, 청록 띠 = 관을 아무 면에나
import { BUILD, RECIPES, ITEMS } from './data.js';
const TAKE = new Set(['craft', 'gen', 'lab', 'turret', 'chest', 'hub', 'station', 'cannon', 'drone', 'pad']);
const allFl = o => Object.keys(o).every(i => ITEMS[i].fl);
// 방향이 없는 건물이면 {i 컨베이어로 넣기, o 로봇팔로 꺼내기, f 관}, 방향이 있거나 나르는 것이 없으면 null
export function openIO(type, e = {}) {
  const B = BUILD[type], k = B.k, R = k === 'craft' && RECIPES[e.recipe], drop = e.sm === 'drop'; if (!TAKE.has(k) && k !== 'pump') return null;
  const i = TAKE.has(k) && !drop && !B.gasfuel && !(R && allFl(R.in)), o = ['craft', 'chest'].includes(k) && !(R && allFl(R.out)) || drop, f = k === 'pump' || !!B.gasfuel || !!B.cool || (R ? [...Object.keys(R.in), ...Object.keys(R.out)].some(i => ITEMS[i].fl) : type === 'chem');
  return { i, o, f }; }
const S = { i: ['컨베이어: 아무 면에 넣기', 'b_belt'], f: ['관: 아무 면에 잇기', 'b_pipe'], o: ['로봇팔: 아무 면에서 꺼내기', 'b_arm'] };
// 건물 창에 붙는 짧은 안내
export const ioChips = (type, e, IC) => { if (BUILD[type].k === 'miner') return `<div class="iol"><span class="ioo"><img src="${IC.b_belt}" alt="">주황 화살표 칸으로 저절로 나옴 (로봇팔 필요 없음)</span></div>`; const q = openIO(type, e); return q ? `<div class="iol">${['i', 'f', 'o'].filter(k => q[k]).map(k => `<span class="io${k}"><img src="${IC[S[k][1]]}" alt="">${S[k][0]}</span>`).join('')}</div>` : ''; };
// 건설할 때 아래쪽에 나오는 한두 문장
export const ioText = (type, e) => { const q = openIO(type, e); return q ? [q.i && '컨베이어를 <em class="ioi">아무 면에나</em> 붙이면 들어갑니다.', q.f && '<em class="iof">관</em>도 아무 면에나 붙입니다.', q.o && '꺼낼 때는 <em>로봇팔</em>을 아무 면에나 놓습니다.'].filter(Boolean).join(' ') : ''; };
// 운반 방법 창의 그림: 세 면에서 컨베이어로 들어가고 한 면에서 로봇팔로 나온다
export const ioPic = () => { const ch = (x, y, r, c) => `<path transform="translate(${x} ${y}) rotate(${r})" d="M-5 3l5-6 5 6" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`, belt = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#3b4548" stroke="#59666a"/>`;
  return `<svg class="iopic" viewBox="0 0 340 150" role="img" aria-label="건물의 어느 면이든 컨베이어를 붙이면 들어가고, 꺼낼 때는 로봇팔을 쓴다">${belt(20, 62, 78, 26) + belt(147, 2, 26, 24) + belt(147, 124, 26, 24) + belt(262, 62, 70, 26)}${[36, 58, 80].map(x => ch(x, 75, 90, '#7db4ff')).join('') + ch(160, 14, 180, '#7db4ff') + ch(160, 136, 0, '#7db4ff') + [282, 304].map(x => ch(x, 75, 90, '#ffa65c')).join('')}
    <rect x="104" y="30" width="112" height="90" fill="none" stroke="#3b93f2" stroke-width="5"/><rect x="112" y="38" width="96" height="74" rx="4" fill="#4b585c"/><text x="160" y="80" text-anchor="middle" fill="#e9e7df" font-size="15" font-weight="600">건물</text>
    <circle cx="240" cy="75" r="17" fill="#f0761c" stroke="#fff" stroke-width="2"/><path d="M231 84v-9l9-7 7 7m-4 5l4-5 4 5M227 84h9" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="50" y="52" text-anchor="middle" fill="#9cc6ff" font-size="13">컨베이어로 넣기</text><text x="262" y="44" text-anchor="middle" fill="#ffb37a" font-size="13">로봇팔로 꺼내기</text></svg>`; };
