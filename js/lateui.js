// 1.20 화면: 기술 지도, 적의 수도, 초대형 주문, 닫은 동안의 생산 알림
import { BUILD, ITEMS, RECIPES, TECHS, MILESTONES, TIER, START } from './data.js';
import { ORES } from './sim.js'; import { oreItem } from './tiers.js'; import { DEFS } from './war.js'; import { CAPT, LAST, SHELLED } from './capital.js'; import { BIG, AWAY } from './late.js';

const tierAt = lv => { let t = 1; TIER.forEach((x, i) => { if (lv >= x.at) t = i + 1; }); return t; };
// 티어마다 새로 열리는 것을 자료에서 바로 뽑는다. 게임의 수치가 바뀌면 저절로 따라간다
export function techMap(techTier) {
  const L = TIER.map((t, i) => ({ t: i + 1, goals: [], ores: [], builds: [], items: [], key: [], etc: [] })), B = {}, I = {}, O = {}, low = (m, k, t) => { m[k] = Math.min(m[k] ?? 99, t); };
  for (const o of START.ores) low(O, o, 1); for (const b of START.builds) low(B, b, 1); for (const r of START.recipes) for (const k in RECIPES[r].out) low(I, k, 1);
  MILESTONES.forEach((m, i) => { L[tierAt(i) - 1].goals.push({ i, m }); const t = tierAt(i + 1); for (const b of m.builds) low(B, b, t); for (const r of m.recipes) for (const k in RECIPES[r].out) low(I, k, t); });
  for (const t in TECHS) { const T = TECHS[t], n = techTier(t), big = T.ore || T.mk || T.builds || T.recipes || T.pay || T.quad; L[n - 1][big ? 'key' : 'etc'].push(t); for (const o of T.ore || []) low(O, o, n); for (const b of T.builds || []) low(B, b, n); for (const r of T.recipes || []) for (const k in RECIPES[r].out) low(I, k, n); }
  for (const o in O) L[O[o] - 1].ores.push(o); for (const b in B) if (BUILD[b]) L[B[b] - 1].builds.push(b); for (const k in I) if (!ITEMS[k].raw) L[I[k] - 1].items.push(k); return L;
}

export function setupLate(X) {
  const clock = (...a) => X.clock(...a), num = n => Math.round(n).toLocaleString('ko-KR'), img = X.img, hd = X.hd; let at = 0, pick = null;
  const long = s => s < 5400 ? `${Math.round(s / 60)}분` : (m => `${m / 60 | 0}시간${m % 60 ? ` ${m % 60}분` : ''}`)(Math.round(s / 60));
  // ---- 기술 지도 ----
  const cell = (k, ic, n, on, sub = '') => `<button class="cell tmc ${on ? 'on' : ''} ${pick === k ? 'sel' : ''}" data-tm="${k}"><img src="${ic}" alt="">${n}<small>${on ? sub || '열림' : '잠김'}</small></button>${pick === k ? about() : ''}`;
  const techPic = t => { const T = TECHS[t]; return X.techIc(t) && X.IC[X.techIc(t)] || T.builds && X.IC['b_' + T.builds[0]] || T.recipes && X.IC[Object.keys(RECIPES[T.recipes[0]].out)[0]] || X.IC.b_lab; };
  const list = o => Object.entries(o).map(([k, n]) => `<span class="need">${img(k)}${ITEMS[k].n} ${n}</span>`).join('');
  function about() { // 고른 것의 설명
    if (!pick) return ''; const [w, k] = pick.split(':'), s = X.sim; let n, d, x = '';
    if (w === 'b') { n = BUILD[k].n; d = BUILD[k].d; x = `<div class="needs">${list(BUILD[k].cost || {})}</div>`; const m = MILESTONES.findIndex(m => m.builds.includes(k)), t = Object.keys(TECHS).find(t => TECHS[t].builds?.includes(k)); d += m >= 0 ? ` 목표 ${m + 1}을 이루면 지을 수 있습니다.` : t ? ` "${TECHS[t].n}" 연구로 열립니다.` : ' 처음부터 지을 수 있습니다.'; }
    if (w === 't') { n = TECHS[k].n; d = TECHS[k].d; x = `<div class="needs">${TECHS[k].need.map(q => `<span class="need">${img(q)}${ITEMS[q].n} ${TECHS[k].u}</span>`).join('')}</div>`; if (TECHS[k].pre) d += ` 먼저 할 연구: ${TECHS[k].pre.map(p => TECHS[p].n).join(', ')}.`; }
    if (w === 'o') { const q = oreItem(ORES.indexOf(k) + 1), rich = k.endsWith('_rich'), t = Object.keys(TECHS).find(t => TECHS[t].ore?.includes(k)), red = ['titan_ore', 'steam'].includes(k); n = (rich ? '짙은 ' : '') + ITEMS[q].n; d = `${red ? '적색 고원에서 납니다.' : rich ? '본부에서 먼 곳에 있고 군락이 지킵니다. 같은 시간에 더 많이 캡니다.' : '지도에서 광맥을 찾아 굴착기를 놓습니다.'} ${t ? `"${TECHS[t].n}" 연구를 마치면 지도에 나타납니다.` : '처음부터 보입니다.'}`; const use = Object.values(RECIPES).filter(r => !r.alt && r.in[q]).map(r => r.n); if (use.length) d += ` 쓰는 곳: ${use.join(', ')}.`; }
    if (w === 'i') { const r = Object.values(RECIPES).find(r => !r.alt && r.out[k]), use = Object.values(RECIPES).filter(r => !r.alt && r.in[k]).map(r => r.n); n = ITEMS[k].n; d = `${BUILD[r.by].n}에서 만듭니다. 걸리는 시간 ${r.t}초, 한 번에 ${r.out[k]}개.${use.length ? ` 쓰는 곳: ${use.join(', ')}.` : ''}`; x = `<div class="needs">${list(r.in)}</div>`; }
    return `<div class="tmd"><b>${n}</b><p>${d}</p>${x}</div>`; }
  function tmap() {
    const s = X.sim, now = s.tier(), t = at || now, L = techMap(X.techTier)[t - 1], T = TIER[t - 1], free = s.D().free; const sec = (n, a, h) => a.length ? `<h3>${n} <small class="tmn">${a.length}가지</small></h3><div class="grid tmf">${h}</div>` : '', P = (w, a) => a.map(k => w + ':' + k);
    return hd('기술 지도', 'b_lab') + `<div class="seg tmt">${TIER.map((q, i) => `<button data-tq="${i + 1}" aria-pressed="${t === i + 1}" class="${i + 1 <= now ? 'got' : ''}">${i + 1}<small>${q.n}</small></button>`).join('')}</div><p><b class="tmh">티어 ${t} ${T.n}</b> ${free ? '' : t < now ? '지나온 티어입니다.' : t === now ? '지금 티어입니다.' : `목표 ${T.at}을 이루면 올라갑니다.`} ${T.d}</p>`
      + `<div class="tmg">${L.goals.map(({ i, m }) => `<div class="${i < s.level ? 'done' : i === s.level ? 'cur' : ''}"><b>목표 ${i + 1} ${m.n}</b><span>${Object.entries(m.need).map(([k, n]) => `${img(k)}${num(n)}`).join(' ')}</span></div>`).join('')}</div>`
      + sec('새 건물', P('b', L.builds), L.builds.map(b => cell('b:' + b, X.IC['b_' + b] || X.IC.b_pole, BUILD[b].n, s.builds.has(b))).join(''))
      + sec('주요 연구', P('t', L.key), L.key.map(k => cell('t:' + k, techPic(k), TECHS[k].n, s.techs.has(k), '연구 완료')).join(''))
      + sec('새 자원', P('o', L.ores), L.ores.map(o => { const q = oreItem(ORES.indexOf(o) + 1); return cell('o:' + o, X.IC[q], (o.endsWith('_rich') ? '짙은 ' : '') + ITEMS[q].n, s.known.has(o), '보임'); }).join(''))
      + sec('새 생산물', P('i', L.items), L.items.map(k => cell('i:' + k, X.IC[k], ITEMS[k].n, Object.keys(RECIPES).some(r => !RECIPES[r].alt && RECIPES[r].out[k] && s.recipes.has(r)), '만들 수 있음')).join(''))
      + (L.etc.length ? `<h3>그 밖의 연구 <small class="tmn">${L.etc.length}가지</small></h3><p>${L.etc.map(k => `${s.techs.has(k) ? '✓ ' : ''}${TECHS[k].n}`).join(', ')}</p>` : '') + `<p>칸을 누르면 여는 방법과 재료가 나옵니다.</p>${s.builds.has('lab') ? '<div class="row"><button class="btn t" data-a="tech">연구 창 열기</button></div>' : ''}`; }

  // ---- 적의 수도 ----
  const pct = n => n < 1 && n > 0 ? '1' : Math.round(n) + '', bar = (v, c = '') => `<div class="pr big ${c}"><i style="width:${Math.max(0, Math.min(100, v))}%"></i></div>`;
  function capRow() { const s = X.sim, c = s.capInfo?.(); if (!s.hasCap()) return ''; if (!c) return s.cnt.cap ? `<h3>적의 수도</h3><div class="ms done"><b>적의 수도를 무너뜨렸습니다<small>${clock(s.cnt.capT || 0)}</small></b></div>` : ''; return `<h3>마지막 적</h3><div class="ms cap0"><b><span>적의 수도</span><small>티어 ${c.t} 요새</small></b><p>${c.open ? '이제 껍질을 뚫을 수 있습니다.' : `티어 ${LAST}에 올라야 껍질을 뚫을 수 있습니다.`} 거느린 군락 ${c.col}곳.</p>${bar(c.hp / c.m * 100, 'foe')}<div class="row"><button class="btn" data-a="capital">자세히 보기</button></div></div>`; }
  function capital() { const s = X.sim, n = s.capital(), c = s.capInfo(); if (!c) return hd('적의 수도') + `<p>${s.cnt.cap ? '적의 수도를 무너뜨렸습니다. 더는 세력이 넓어지지 않습니다.' : '이 지역에는 적의 수도가 없습니다.'}</p>`; const q = {}; for (const d of n.d || []) q[d.t] = (q[d.t] || 0) + 1; const R = CAPT[c.t], N = c.next;
    return hd('적의 수도', 'queen') + `<p>지도 오른쪽 위 끝에 있는 균수의 요새입니다. 우리 티어가 오를 때마다 함께 자라고, 거느린 군락을 이 공장 쪽으로 늘려 갑니다.</p><div class="ms cap0"><b><span>티어 ${c.t} 요새</span><small>${num(c.hp)}/${num(c.m)}</small></b>${bar(c.hp / c.m * 100, 'foe')}<div class="needs"><span class="need">지키는 무리 ${c.men}마리</span><span class="need">거느린 군락 ${c.col}곳</span>${Object.keys(DEFS).filter(t => q[t]).map(t => `<span class="need">${DEFS[t].n} ${q[t]}</span>`).join('')}</div></div>`
      + (c.open ? `<h3>무너뜨리는 법</h3><ul><li>껍질이 약해져 피해가 그대로 들어갑니다. ${X.mid.note() ? X.mid.note() + '. ' : ''}떠나 있는 동안 내구도는 아주 천천히, 방어 건물은 3분에 하나씩 되살아납니다.</li><li>전투 기체 강화 60단계쯤이면 여러 번 오가며 무너뜨릴 수 있습니다. 지금 강화는 ${s.mech ? X.mechSum(s.mech) : 0}단계입니다.</li><li>70칸 안에 장거리 포대를 여러 대 세우면 안전한 곳에서 조금씩 깎습니다. 포격 피해는 15%만 들어가고, 맞은 적이 몰려오니 포탑을 함께 세우세요.</li><li>무너뜨리면 세력 확장이 멈추고 공격 규모가 40% 줄며, 훈장 30개와 CPU 5개, 10만원을 받습니다.</li></ul>` : `<h3>지금은 무너지지 않습니다</h3><p>살아 있는 껍질이 피해의 ${100 - SHELLED * 100}%를 막고, 내구도는 절반 아래로 내려가지 않습니다. 티어 ${LAST}에 오르면 껍질을 뚫는 법을 알게 됩니다. 그때까지 공장과 전투 기체를 키우고, 다가오는 군락을 어릴 때 없애세요.</p>${N ? `<p>다음 티어가 되면 내구도 ${num(N.hp / R.hp * c.m)}, 거느리는 군락은 많으면 ${N.col}곳으로 늘어납니다.</p>` : ''}`)
      + `<div class="row"><button class="btn t" data-a="capgo">그곳 보기</button></div>`; }

  // ---- 초대형 주문 ----
  function big(m) { const s = X.sim, left = s.bigLeft(), e = Object.entries(m.need).map(([k, n]) => { const h = Math.min(n, (s.given[k] || 0) + s.stock[k]), v = s.rate(k) - s.rateU(k); return `<div class="bgo" data-bk="${k}"><b>${img(k)}${ITEMS[k].n}<small>${num(h)}/${num(n)}</small></b>${bar(h / n * 100, h >= n ? 'ok' : '')}<p>${h >= n ? '모두 모였습니다' : v > .05 ? `지금 1분에 ${num(v)}개씩 남습니다. 약 ${long((n - h) / v * 60)} 걸립니다` : '지금은 남는 양이 없습니다. 생산 줄을 늘리세요'}</p></div>`; }).join('');
    return hd(m.n, 'gate') + X.qSeg('goal') + `<p><b class="tmh">초대형 주문 ${m.big}번째</b> ${m.d}</p>${e}<p>${left > 0 ? `<b style="color:var(--ink)">${clock(left)}</b> 안에 채우면 훈장이 두 배입니다. 늦어도 주문은 그대로 남습니다.` : '기한은 지났지만 채우면 보상을 받습니다.'}</p><h3>보상</h3>${X.rwHtml({ medal: m.medal * (left > 0 ? 2 : 1), cpu: left > 0 ? 3 : 2, kit: 3 })}<p>돈 ${num(20000 + (m.big - 1) * 5000)}원</p><div class="row"><button class="btn t" data-a="give">지금 있는 만큼 납품</button></div>` + capRow() + `<h3>다음 주문</h3><p>${[1, 2, 3].map(i => BIG[(m.big - 1 + i) % BIG.length].n).join(', ')}. 지금까지 ${s.cnt.big || 0}건을 마쳤습니다.</p>`; }
  const bigTag = m => { const l = X.sim.bigLeft(); return `주문 ${m.big}${l > 0 ? `, ${Math.ceil(l / 1200)}분` : ''}`; };

  // ---- 닫은 동안의 생산 ----
  let back = null;
  const gotText = (g, n) => Object.entries(g).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${ITEMS[k].n} ${num(v)}개`).join(', ');
  function resume(s, since) { const sec = (Date.now() - since) / 1000, r = since > 0 ? s.restWork(sec) : null; if (!r) return false; const any = Object.keys(r.got).length; back = r; if (!any) { if (sec > 600) X.toast('닫혀 있는 동안 늘어난 물건이 없습니다. 닫기 전 몇 분 동안 쓰고 남은 생산이 있어야 이어집니다'); return false; } if (sec < 300 || X.busy() || s !== X.sim) X.toast(`닫혀 있던 ${long(r.sec)} 동안 ${gotText(r.got, 3)}를 더 만들었습니다`); else X.openSheet('away'); return true; }
  function away() { const r = back; if (!r) return hd('돌아오셨습니다') + '<p>기록이 없습니다.</p>'; const L = Object.entries(r.got).sort((a, b) => b[1] - a[1]); return hd('돌아오셨습니다', 'b_hub') + `<p>게임이 닫혀 있던 <b style="color:var(--ink)">${long(r.real)}</b> 동안 공장이 평소의 ${Math.round((AWAY.rate + X.sim.fx.away) * 100)}% 속도로 돌았습니다. 아래 물건이 본부 창고에 들어와 있습니다.${r.cut ? ` 한 번에 ${AWAY.max / 3600}시간까지만 셉니다.` : ''}</p><div class="grid">${L.map(([k, n]) => `<div class="cell">${img(k)}<strong>+${num(n)}</strong>${ITEMS[k].n}${r.full.includes(k) ? '<small class="mxn">최대</small>' : ''}</div>`).join('')}</div>${r.full.length ? `<p>한 번에 얻는 양은 물건마다 티어 1은 ${num(AWAY.cap[1])}개, 티어 2와 3은 ${AWAY.cap[2]}개, 티어 4부터는 ${AWAY.cap[4]}개까지입니다.</p>` : ''}<p>닫기 전 ${AWAY.span}분 동안 만든 양에서 쓴 양을 뺀 값으로 셈했습니다. 닫혀 있는 동안에는 공격과 고장이 없습니다. 이 기능은 메뉴의 설정에서 끌 수 있습니다.</p><div class="row"><button class="btn t" data-a="close">계속하기</button></div>`; }

  // ---- 끝낸 뒤의 알림 ----
  let won = null; const bigwin = () => { const e = won; if (!e) return hd('초대형 주문') + '<p>완수한 주문이 없습니다.</p>'; return hd('초대형 주문 완수', 'gate') + `<p><b class="tmh">${e.m.n}</b> ${e.fast ? '기한 안에 채워 훈장을 두 배로 받았습니다.' : '주문을 채웠습니다.'}</p>${X.rwHtml(e.rw)}<p>돈 ${num(e.won)}원</p><h3>다음 주문: ${X.sim.goal().n}</h3><div class="needs">${list(X.sim.goal().need)}</div><div class="row"><button class="btn t" data-a="goal">다음 주문 보기</button></div>`; };
  const capwin = () => { const s = X.sim; return hd('적의 수도가 무너졌습니다', 'queen') + `<p>${clock(s.total())} 만에 이 땅의 가장 큰 적을 물리쳤습니다. 세력 확장이 멈추고, 이제부터 공격 규모가 40% 줄어듭니다.</p>${X.rwHtml({ medal: 30, cpu: 5, kit: 5 })}<p>돈 100,000원과 특성 카드 두 번도 받았습니다.</p><p>${s.bigOn() ? '초대형 주문이 이어집니다.' : '항성 관문을 완성하면 초대형 주문이 이어집니다.'}</p><div class="row"><button class="btn t" data-a="close">계속하기</button></div>`; };
  function show(k, e) { if (X.busy()) return X.toast(k === 'bigwin' ? `초대형 주문을 완수했습니다: ${e.m.n}` : '적의 수도를 무너뜨렸습니다'); if (k === 'bigwin') won = e; X.openSheet(k); }
  function event(e) {
    const V = X.view;
    if (e.t === 'capUp') { if (!document.getElementById('alert').hidden) { X.toast(`적의 수도가 티어 ${e.n} 요새로 자랐습니다`); return true; } /* 먼저 온 알림은 가리지 않는다 */ X.warn(`적의 수도가 티어 ${e.n} 요새로 자랐습니다${e.n >= LAST ? '. 이제 껍질을 뚫을 수 있습니다' : ''}. 여기를 누르면 보여 줍니다`, e.x, e.y); return true; }
    if (e.t === 'grow' && e.c) { V.ground(e.x, e.y); X.warn(`적의 수도가 세력을 넓혔습니다. ${X.side(e.x, e.y)}에 새 군락이 자라고 있습니다`, e.x, e.y); return true; }
    if (e.t === 'nest' && e.big === 2) { V.boom(e.x, e.y, 9); V.blast(e.x + .5, e.y + .5, 8); for (let i = 0; i < 8; i++) V.burstFx(e.x + .5 + Math.cos(i * .785) * 6, e.y + .5 + Math.sin(i * .785) * 6, 1.4); for (const d of e.d || []) V.burstFx(d[0], d[1], .6); V.ground(e.x, e.y); V.rock(.9); X.sfx('boom'); return true; }
    if (e.t === 'capDead') { X.save(true); X.sound.fanfare?.(); setTimeout(() => show('capwin', e), 1600); return true; }
    if (e.t === 'big') { X.save(true); X.sfx('level'); show('bigwin', e); return true; }
    return false; }
  function click(d) {
    if (d.tq) { at = +d.tq; pick = null; X.redraw(); return true; } if (d.tm) { pick = pick === d.tm ? null : d.tm; X.redraw(); return true; }
    if (d.a === 'tmap') { at = 0; pick = null; X.openSheet('tmap'); return true; } if (d.a === 'capital') { X.openSheet('capital'); return true; }
    if (d.a === 'capgo') { const n = X.sim.capital(); X.closeSheet(); if (n) X.goTo(n.x, n.y); return true; } return false; }
  function tick() { const s = X.sim, m = s.goal(); if (X.sheet?.k !== 'goal' || !m?.big) return; for (const q of document.querySelectorAll('[data-bk]')) { const k = q.dataset.bk, n = m.need[k]; if (!n) continue; const h = Math.min(n, (s.given[k] || 0) + s.stock[k]); q.querySelector('small').textContent = `${num(h)}/${num(n)}`; q.querySelector('.pr i').style.width = h / n * 100 + '%'; } }
  return { tick, sheets: { tmap, capital, away, bigwin, capwin }, event, click, big, bigTag, capRow, resume, note() { const s = X.sim; if (s.newCap) { delete s.newCap; const n = s.capital(); if (n) X.warn('지도 오른쪽 위 끝에서 적의 수도를 발견했습니다. 여기를 누르면 보여 줍니다', n.x, n.y); } } };
}
