// 1.18: 연습 지도 안내. 구역 목록, 건물마다의 사용법과 본보기, 공장을 한 바퀴 도는 둘러보기
import { BUILD, CATS, ITEMS } from './data.js'; import { kind } from './sim.js'; import { ioChips } from './io.js'; import { ZONES, big } from './zones.js'; import { USE } from './usage.js';
const $ = i => document.getElementById(i), C = 256, ORDER = ['hub', ...CATS.flatMap(([c]) => Object.keys(BUILD).filter(b => BUILD[b].cat === c && !BUILD[b].junk))];
// 둘러보기의 차례: [x, y, 확대, 머무는 시간(초), 구역]
const WAY = ['hub', 'iron', 'space', 'elec', 'mech', 'oil', 'power', 'lab', 'war', 'logi', 'hub'];
export function setup(X) {
  const { view, hd, IC, img, openSheet, closeSheet, sfx } = X; let tab = 'z', trip = null;
  const pic = k => k.startsWith('b_') || IC[k] ? `<img src="${IC[k]}" alt="">` : img(k), nameOf = k => k.startsWith('b_') ? BUILD[k.slice(2)].n : ITEMS[k]?.n || '드론';
  // 본보기: 정해 둔 자리에 아직 있으면 그것, 아니면 돌아가고 있는 같은 건물
  const sample = t => { const s = X.sim, p = USE[t].e, q = p && s.at(C + p[0], C + p[1]); if (q?.type === t) return q; const L = [...s.ents.values()].filter(e => e.type === t); return L.find(e => e.st === 'run' || e.busy) || L[0] || null; };
  const go = (x, y, z, sheet = true) => { view.zoom = z; const h = view.h / z / Math.sin(view.pitch * Math.PI / 180); view.fly = [x, y + (sheet ? h * .27 : 0)]; };
  const seg = () => `<div class="seg">${[['z', '구역'], ['b', '건물 사용법']].map(([k, n]) => `<button data-tt="${k}" aria-pressed="${tab === k}">${n}</button>`).join('')}</div>`;
  const list = () => CATS.map(([c, n]) => `<h3>${n}</h3><div class="grid">${ORDER.filter(b => BUILD[b].cat === c || b === 'hub' && c === 'logi').map(b => `<button class="cell" data-use="${b}"><img src="${IC['b_' + b]}" alt="">${BUILD[b].n}</button>`).join('')}</div>`).join('');
  const sheets = {
    tour: () => hd('연습 지도') + (big(X.sim) ? `<div class="row" style="margin-top:0"><button class="btn t" data-tr="go">공장 한 바퀴 둘러보기</button><button class="btn" data-tr="drill">${X.sim.drillOff ? '사격 훈련 켜기' : '사격 훈련 끄기'}</button></div>${seg()}${tab === 'z' ? `<p>건물 ${X.sim.ents.size.toLocaleString('ko-KR')}개가 실제로 돌아가고 있습니다. 구역을 누르면 그곳으로 이동합니다. 마음껏 눌러 보고 고쳐도 됩니다. 기지를 노리는 공격은 오지 않습니다.</p>${ZONES.map(z => `<button class="rec zn" data-zn="${z.id}" style="--z:${z.c}"><b>${z.n}</b><span class="d">${z.d}</span></button>`).join('')}` : `<p>건물을 누르면 사용법과 함께, 실제로 돌아가고 있는 본보기로 이동합니다.</p>${list()}`}` : `<p>예전 연습 지도입니다. 새로 시작해 연습을 고르면 열 구역으로 된 큰 공장을 볼 수 있습니다.</p>${list()}`) + '<p>이 목록은 메뉴에서 다시 열 수 있습니다.</p>',
    use() { const t = X.sheet.id, b = BUILD[t], u = USE[t], i = ORDER.indexOf(t), e = sample(t); return hd(b.n + (b.term ? `<small>장르 용어: ${b.term}</small>` : ''), 'b_' + t) + `<div class="flow">${u.f.map(k => `<div class="fl">${pic(k)}<small>${nameOf(k)}</small></div>`).join('<i>→</i>')}</div>${ioChips(t, e || {}, IC)}<ul>${u.t.map(x => `<li>${x}</li>`).join('')}</ul><div class="row"><button class="btn" data-use="${ORDER[(i + ORDER.length - 1) % ORDER.length]}" aria-label="이전 건물">이전</button>${e ? `<button class="btn t" data-see="${e.id}">눌러 보기</button>` : ''}<button class="btn" data-use="${ORDER[(i + 1) % ORDER.length]}" aria-label="다음 건물">다음</button></div><div class="row"><button class="btn" data-a="tour">목록으로</button></div>`; } };
  const show = t => { const e = sample(t); openSheet('use', t); if (e) { const n = BUILD[t].s / 2; view.sel = e.id; go(e.x + n, e.y + n, Math.max(18, Math.min(30, view.w / (BUILD[t].s * 2 + 10)))); } };
  const zoneZoom = z => Math.max(4, Math.min(12, view.w / Math.min(z.w, 46)));
  function click(d) {
    if (d.tt) { tab = d.tt; sfx('tap'); openSheet('tour'); return true; } if (d.use) { sfx('tap'); show(d.use); return true; } if (d.see) { const e = X.sim.ents.get(+d.see); if (e) X.select(e.id); return true; }
    if (d.zn) { const z = ZONES.find(z => z.id === d.zn); sfx('tap'); closeSheet(); go(C + z.x + z.w / 2, C + z.y + z.h / 2, zoneZoom(z), false); return true; }
    if (d.tr === 'drill') { X.sim.drillOff = X.sim.drillOff ? 0 : 1; sfx('tap'); openSheet('tour'); return true; } if (d.tr === 'go') { start(); return true; } return false; }
  // ---- 둘러보기: 높은 곳에서 구역을 차례로 지나간다. 화면을 누르면 끝난다 ----
  const pts = WAY.map(id => { const z = ZONES.find(z => z.id === id); return [C + z.x + z.w / 2, C + z.y + z.h / 2, z]; }), LEG = 6.5;
  // 시각 t(초)의 자리. 구역 위에서는 천천히 가로지르고, 구역 사이는 높이 올라가 빠르게 건너간다
  function at(t, w = view.w) { const i = Math.floor(t / LEG) % (pts.length - 1), f = t / LEG - Math.floor(t / LEG), [x, y, z] = pts[i], [x2, y2, z2] = pts[(i + 1) % pts.length], near = q => Math.max(6, Math.min(24, w / 32)), g = f < .72 ? 0 : (f - .72) / .28, e = g * g * (3 - 2 * g), sl = f / .72 - .5, sx = Math.min(z.w * .28, 26), nx = Math.min(z2.w * .28, 26), ax = x + sx * 2 * Math.min(.5, sl) * (i % 2 ? -1 : 1), bx = x2 - nx * ((i + 1) % 2 ? -1 : 1); return [ax + (bx - ax) * e, y + (y2 - y) * e, near(z) * (1 - Math.sin(e * Math.PI) * .55), e < .5 ? z : z2]; }
  function start() { closeSheet(); X.setTool(null); sfx('tap'); trip = { t: 0, zoom: view.zoom }; $('trip').hidden = false; document.body.classList.add('trip'); }
  function stop() { if (!trip) return; trip = null; $('trip').hidden = true; document.body.classList.remove('trip'); view.fly = null; }
  function step(dt) { if (!trip) return; if (X.sheet || X.tool) return stop(); trip.t += dt; if (trip.t >= LEG * (pts.length - 1)) { stop(); openSheet('tour'); return; } const [x, y, z, q] = at(trip.t); view.fly = null; view.x = x; view.z = y; view.zoom = z; if (trip.q !== q.id) { trip.q = q.id; $('trip').innerHTML = `<b style="--z:${q.c}">${q.n}</b><span>${q.d}</span><small>화면을 누르면 끝납니다</small>`; } }
  addEventListener('pointerdown', e => { if (trip) { e.stopPropagation(); e.preventDefault(); stop(); } }, true);
  return { sheets, click, step, at, show, stop, get on() { return !!trip; }, LEG };
}
