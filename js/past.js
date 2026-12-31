// 1.9의 화면: 재건 창(되찾은 정도와 대군 부르기), 대군과 싸우는 동안의 표시와 자막, 한 번 눌러 답하기. main.js가 X로 넘기는 것만 쓴다
import { TPS } from './data.js';
import { REWON, HORDE, ASK, CALL } from './horde.js';
import { mechSum } from './mech.js';
const $ = i => document.getElementById(i), KO = ['위', '오른쪽 위', '오른쪽', '오른쪽 아래', '아래', '왼쪽 아래', '왼쪽', '왼쪽 위'];
export function setupPast(X) {
  const mm = t => { const s = Math.max(0, Math.ceil(t / TPS)); return `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; }, card = n => n ? `<span class="need">특성 카드 ${n}장</span>` : '', rw = (r, n) => X.rwHtml(r).replace(/<\/div>$/, card(n) + '</div>');
  const sides = at => [...new Set(at.map(p => KO[Math.round((Math.atan2(p.x - 256, 256 - p.y) / 6.2832 * 8 + 8)) % 8]))];
  const guns = s => [...(s.turrets || []), ...s.acts.filter(e => ['arc', 'beam', 'cannon'].includes(e.type))].filter((e, i, L) => L.indexOf(e) === i && !['noammo', 'nopower', 'noshell', 'broken'].includes(e.st)).length; // 쏠 수 있는 것만 센다
  const sheets = { past() {
    const s = X.sim, z = s.hz; let h = X.hd('재건') + X.qSeg('past'); if (!s.story()) return h + '<p>연습 지도와 도전 지도에는 재건 기록이 없습니다.</p>';
    const L = s.past(), p = s.region ? z.best : Math.max(z.best, s.pastPct(L)), g = REWON[z.st];
    h += `<div class="rb0"><b>${p}%</b><span>무너지기 전 공장의 ${p}%를 되찾았습니다</span></div><div class="pr big"><i style="width:${p}%"></i>${REWON.map((r, i) => r.p < 100 ? `<u class="${i < z.st ? 'on' : ''}" style="left:${r.p}%"></u>` : '').join('')}</div>`;
    h += g ? `<p>${g.p}%가 되면 받는 보상</p>${rw(g.rw, g.card)}` : '<p>옛 공장을 모두 되찾았습니다.</p>'; h += hordeHtml(); if (s.region) return h + '<p>재건은 처음 떨어진 지역의 공장만 셉니다.</p>';
    return h + `<h3>옛 공장에 있던 것</h3>${L.map(o => `<div class="rb"><img src="${X.IC[o.k === 'mech' ? 'mech0' : 'b_' + o.ic] || X.IC.b_turret}" alt=""><span><b>${o.nm}<small>${o.v}/${o.n}${o.u || ''}</small></b><i><u class="${o.r >= 1 ? 'on' : ''}" style="width:${o.r * 100}%"></u></i></span></div>`).join('')}<p>한 번 되찾은 만큼은 건물을 철거하거나 잃어도 줄지 않습니다. 등급이 높은 설비도 한 대로 셉니다.</p>`; } };
  function hordeHtml() {
    const s = X.sim, z = s.hz, q = s.hordeCan(), i = s.hordeNo(), done = HORDE.slice(0, z.w).map(h => `<div class="ms done"><b>${h.n}<small>물리쳤습니다</small></b></div>`).join(''), T = '<h3>대군의 귀환</h3>';
    if (i < 0) return T + done + '<p>공장을 무너뜨린 대군을 모두 물리쳤습니다. 이 땅은 다시 우리 것입니다.</p>'; const h = HORDE[i], g = guns(s), m = s.mech ? mechSum(s.mech) : 0, ok = (a, b) => `<span class="need ${a >= b ? 'ok' : ''}">`;
    return T + done + `<div class="ms hz"><b>${h.n}<small>${i + 1}/${HORDE.length}</small></b><p>${h.d}</p>${q.lock ? `<p class="up">${q.err}. 지금은 목표 ${s.level}까지 이뤘습니다.</p>` : `<div class="needs"><span class="need">약 ${s.hordeSize(h) + h.queen}마리</span><span class="need">${h.q}번에 나누어</span><span class="need">${h.dir < 8 ? h.dir + '방향' : '사방'}</span></div><p>권하는 준비 (지금/권장)</p><div class="needs">${ok(g, h.sug.gun)}쏠 수 있는 포탑과 방어탑 ${g}/${h.sug.gun}</span>${ok(m, h.sug.mech)}기체 강화 ${m}/${h.sug.mech}단계</span></div>`}<p>이기면 받는 것</p>${rw(h.rw, h.card)}<p>부르면 ${CALL}초 뒤에 옵니다. 이기면 부서진 건물을 재료 없이 다시 짓습니다. 본부가 무너지기 직전이 되면 대군이 물러나고, 게임은 끝나지 않습니다.</p><div class="row"><button class="btn p" data-hz="call" ${q.err ? 'disabled' : ''}>${q.cd ? `<span id="hzcd">${mm(q.cd)}</span> 뒤에 다시 부를 수 있습니다` : z.cur ? '싸우는 중' : q.lock ? '아직 부를 수 없습니다' : q.err ? q.err : `${h.n} 부르기`}</button></div></div>`; }
  // 싸우는 동안 위쪽에 보이는 줄. 의뢰 알림 자리를 빌린다
  function chip() { const s = X.sim, c = s.hz.cur; if (!c) return null; const h = HORDE[c.i], wait = c.q === 0; return { hot: !wait, h: `<img src="${X.IC[h.queen ? 'queen' : 'ram']}" alt=""><span>${c.run ? `${h.n} 물러나는 중` : wait ? `${h.n} 도착까지` : `${h.n} ${c.q}/${h.q} 남은 적 ${s.hordeLeft()}`}</span><small>${c.run ? '' : wait ? mm(c.t - s.tick) : c.q < h.q ? `다음 ${mm(c.t - s.tick)}` : '마지막 무리'}</small>` }; }

  // ---- 자막. 누르는 데 끼어들지 않는다 ----
  let capT = 0; function say(t, sec = 4.5, war) { const b = $('intro'); if (!b.hidden && !b.classList.contains('cap')) return; b.className = 'cap' + (war ? ' war' : ''); b.hidden = false; $('introT').textContent = t; requestAnimationFrame(() => $('introT').classList.add('on')); clearTimeout(capT); capT = setTimeout(() => { $('introT').classList.remove('on'); capT = setTimeout(() => { if (b.classList.contains('cap')) { b.hidden = true; b.className = ''; } }, 500); }, sec * 1000); }
  function hush() { clearTimeout(capT); const b = $('intro'); if (b.classList.contains('cap')) { b.hidden = true; b.className = ''; $('introT').classList.remove('on'); } $('ask').hidden = true; ask = null; }

  // ---- 한 번 눌러 답하기 ----
  let ask = null;
  function drawAsk(dt) { const b = $('ask'); if (!ask) { b.hidden = true; return; } const busy = !!X.sheet || !!X.tool || !!X.area || !!X.cmd || !$('build').hidden || !$('alert').hidden || !!X.sim.foes.length || X.busy(); b.hidden = busy; if (busy) return; if ((ask.t -= dt) <= 0) { ask = null; b.hidden = true; return; } const A = ASK[ask.k]; X.set(b, `<b>${A.q}</b><button data-av="x" aria-label="닫기">×</button><div>${A.a.map((t, i) => `<button data-av="${i}">${t}</button>`).join('')}</div>`); }
  $('ask').onclick = e => { const v = e.target.closest('[data-av]')?.dataset.av; if (!v || !ask) return; const k = ask.k; ask = null; $('ask').hidden = true; X.sfx('tap'); if (v === 'x') return; const r = X.sim.answer(k, +v); X.save(true); X.toast(r.d ? k === 'war' ? r.d > 0 ? '다음 적부터 조금 더 강해집니다' : '다음 적부터 조금 더 약해집니다' : r.d > 0 ? '다음 수리부터 한 단계 어려워집니다' : '다음 수리부터 한 단계 쉬워집니다' : '답을 일지에 적었습니다'); };
  const wantAsk = k => { if (X.pref.ask !== false) ask = { k, t: 25 }; };

  function event(e) {
    const s = X.sim, h = HORDE[e.i]; switch (e.t) {
      case 'past': X.sfx('level'); X.toast(`옛 공장의 ${e.p}%를 되찾았습니다. 보상 ${X.rwText(e.rw)}${e.card ? `, 특성 카드 ${e.card}장` : ''}`); return true;
      case 'hopen': X.toast(`이제 ${X.jo(h.n, '을', '를')} 부를 수 있습니다. 왼쪽 위 목표를 누르고 "재건"에서 준비를 확인하세요`); return true;
      case 'hcall': X.warn(`${h.n}: ${sides(e.at).length > 3 ? '사방' : sides(e.at).join(', ')}에서 옵니다. ${CALL}초 뒤 도착합니다`, e.at[0].x, e.at[0].y); say(e.i === 2 ? '그날의 대군이 돌아옵니다' : `${X.jo(h.n, '이', '가')} 돌아옵니다`, 5, 1); X.view.rock(.25); navigator.vibrate?.([60, 80, 60]); return true;
      case 'hpulse': X.view.rock(.15); X.sfx('warn'); if (e.q === 1) say('끝까지 지켜 내세요', 3, 1); else if (e.q === e.all) say('마지막 무리입니다', 3, 1); return true;
      case 'hwon': X.save(true); X.sfx('level'); setTimeout(() => X.sfx('level'), 350); X.view.rock(.3); X.view.wave(256.5, 256.5, 16, 1.4); say(e.i === 2 ? '이번에는 지켜 냈습니다. 이 땅은 다시 우리 것입니다' : `${X.jo(h.n, '을', '를')} 물리쳤습니다`, e.i === 2 ? 8 : 5); X.toast(`${mm(e.sec * TPS)} 만에 물리쳤습니다. 보상 ${X.rwText(h.rw)}, 특성 카드 ${h.card}장${e.n ? `. 부서진 건물 ${e.n}개를 다시 짓습니다` : ''}`); return true;
      case 'hflee': X.view.rock(.4); X.view.wave(256.5, 256.5, 14, 1.2); X.sfx('boom'); say('본부만은 지켜 냈습니다. 대군이 물러갑니다', 6); X.toast(`방어를 더한 뒤 5분 뒤에 다시 부를 수 있습니다${e.n ? `. 부서진 건물 ${e.n}개를 절반 값으로 다시 짓습니다` : ''}`); return true;
      case 'fade': for (let i = 0; i < 3; i++) X.view.puffAt(e.x + Math.random() - .5, .5, e.y + Math.random() - .5, .2); return true;
      case 'ask': wantAsk(e.k); return true; } return false; }
  function tick() { const s = X.sim; if ($('intro').classList.contains('cap')) $('intro').style.visibility = X.sheet ? 'hidden' : ''; else $('intro').style.visibility = ''; if (X.sheet?.k === 'past' && !s.hz.cur && $('hzcd')) { const q = s.hz.cd - s.tick; if (q <= 0) X.redraw(); else $('hzcd').textContent = mm(q); } drawAsk(.2); }
  const click = d => { if (d.hz !== 'call') return false; if (X.sim.hordeCan().err) return true; X.backup(); X.sim.callHorde(); X.closeSheet(); X.save(true); return true; };
  // 습격 경보에 더할 방향: 아직 도착하지 않은 무리가 올 자리
  const packs = () => { const c = X.sim.hz.cur; return c && c.q === 0 ? c.at.slice(0, 4) : []; };
  return { sheets, chip, event, tick, click, packs, hush, say };
}
