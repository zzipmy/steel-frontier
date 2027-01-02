// 1.23의 화면: 본부의 전투 지원 창, 지도 위의 지원 단추, 긴급전투지원을 세 번 눌러 부르기
import { ITEMS, TPS } from './data.js'; import { SKILL, SUPMAX, AID, FEED, BOMB, coldT, domeT } from './support.js';
const $ = i => document.getElementById(i), SHORT = { strike: '포격', frost: '냉각', dome: '보호막' };
export const IG = { strike: '<path d="M5 3l7 7M9 2l2 4M3 8l4 2M12 11l3 3"/><circle cx="16" cy="16" r="5"/>', frost: '<path d="M12 2v20M3.500 7l17 10M20.500 7l-17 10M9 3.500L12 6l3-2.500M9 20.500L12 18l3 2.500"/>', dome: '<path d="M3 18a9 9 0 0118 0zM12 9v9M3 21h18M7 11l5 7 5-7"/>' };
export function setupSupport(X) {
  const S = () => X.sim, ic = p => `<svg viewBox="0 0 24 24" class="ig">${p}</svg>`, cost = c => Object.entries(c).map(([k, n]) => `<span class="cost ${S().stock[k] < n ? 'bad' : ''}" data-res="${k}" data-n="${n}">${X.img(k)}${n}</span>`).join(''), mm = t => { const s = Math.ceil(t / TPS); return s >= 60 ? `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}` : s + '초'; };
  let n3 = 0, t3 = 0, fl = -999; const taps = () => performance.now() - t3 < 2500 ? n3 : 0;
  // 긴급전투지원 단추의 두 줄: [큰 글자, 작은 글자, 누를 수 있는가]
  const aidTxt = () => { const s = S(), A = s.sup.aid, e = s.aidErr(), w = s.aidLeft(), n = taps(); return A ? A.go ? ['복귀 중', `지원 기체 ${s.aids.length}대`, 0] : [`지원 기체 ${s.aids.length}대`, mm(Math.max(0, A.end - s.tick)), 0] : w ? ['긴급전투지원', `${mm(w)} 뒤`, 0] : e ? ['긴급전투지원', s.mech && !s.mech.mk ? '공격 때 사용' : '기체 필요', 0] : n ? ['긴급전투지원', `${3 - n}번 더 누르기`, 1] : ['긴급전투지원', '세 번 누르기', 1]; };
  const aidBtn = (c = '') => { const [a, b, ok] = aidTxt(); return `<button class="axgo aidb ${c} ${ok ? '' : 'na'}" data-sp="aid"><span>${a}</span><small>${b}</small></button>`; };
  const info = k => { const s = S(), P = s.supPow(k); return k === 'strike' ? `둘레 ${s.supR(k).toFixed(1)}칸에 ${BOMB.n}발, 한 발에 피해 ${Math.round(s.strikeDmg())}` : k === 'frost' ? `둘레 ${s.supR(k).toFixed(1)}칸, ${(coldT(P) / TPS).toFixed(1)}초` : `둘레 ${s.supR(k).toFixed(1)}칸, ${(domeT(P) / TPS).toFixed(1)}초, 회복 ${Math.round(25 * P)}%`; };
  const sheets = {
    sup() {
      const s = S(); if (!s.supOn()) return X.hd('전투 지원', 'b_hub') + '<p>적의 공격이 시작되는 티어 2부터 쓸 수 있습니다.</p>';
      return X.hd('전투 지원', 'b_hub') + `<p>공장에서 만든 물건으로 싸움을 돕습니다. 공장이 커질수록 더 강하게, 더 자주 쓸 수 있습니다.</p>
<h3>긴급전투지원</h3>${aidBtn('wide')}<p>공격이 올 때 세 번 이어서 누르면 전투 기체 ${AID.k + s.fx.aidn}대가 캡슐로 떨어집니다. ${AID.sec / 60}분 동안 적이 오는 쪽으로 스스로 가서 싸우고, 시간이 끝나거나 공격이 멎으면 본부로 돌아와 사라집니다. 내 전투 기체의 종류와 강화를 그대로 따르며 공격력과 내구도는 ${AID.part * 100}%입니다. 적 기지는 공격하지 않습니다. 부른 뒤 ${AID.cd / 60}분이 지나면 다시 부를 수 있습니다.</p>
<h3>지원 기능 <small>가진 돈 <span id="wonv"></span></small></h3>${Object.entries(SKILL).map(([k, U]) => { const l = s.supLv(k), q = s.working('sup', k), full = l >= SUPMAX, c = full ? {} : s.supCost(k), w = full ? 0 : s.supPay(k), ok = !full && !q && s.won >= w && Object.keys(c).every(i => s.stock[i] >= c[i]); return `<div class="spc"><div class="utr" style="--u:#9fdcff">${ic(IG[k])}<span><b>${U.n} <em>${l}단계</em></b><small>${info(k)}. 대기 ${Math.round(s.skCd(k) / TPS)}초</small><small class="spu">한 번에 ${cost(U.c)}</small></span><button data-sp="use" data-sv="${k}"></button></div><button class="up6 ${ok ? 'ok' : ''}" data-sp="up" data-sv="${k}" ${full || q ? 'disabled' : ''}><span><b>강화</b><small>${full ? '끝까지 올렸습니다' : q ? `강화하는 중 <span data-spw="${k}"></span>` : `${U.u}, 대기시간 5% 감소`}</small></span><span class="uc">${full || q ? '' : cost(c) + X.shop.pay(s.won, w)}</span></button></div>`; }).join('')}<p>궤도 포격을 처음 맞은 적 기지는 곧바로 본부를 향해 무리를 보냅니다. 막을 준비를 하고 쏘세요.</p>
<h3>전투 보급</h3><p>켜 두면 전투 기체가 싸우는 동안에만 10초마다 창고의 물건을 쓰고 효과를 받습니다.</p>${Object.entries(FEED).map(([k, F]) => `<button class="up6 ${s.sup.on[k] ? 'ok' : ''}" data-sp="feed" data-sv="${k}" aria-pressed="${!!s.sup.on[k]}"><span><b>${F.n} <em>${s.sup.on[k] ? '켜짐' : '꺼짐'}</em></b><small>${F.d}</small></span><span class="uc">${cost(F.c)}</span></button>`).join('')}`; } };
  function aid() { const s = S(), e = s.aidErr(); if (e) { n3 = 0; X.sfx('no'); X.toast(e); return; } n3 = taps() + 1; t3 = performance.now(); navigator.vibrate?.(20 * n3); if (n3 < 3) { X.sfx('tap'); return tick(); } n3 = 0; const r = s.callAid(); if (r.err) { X.sfx('no'); return X.toast(r.err); } X.closeSheet(); tick(); }
  function use(k) { const s = S(); if (X.cmd === k) return X.setCmd(null); const e = s.skErr(k); if (e) { X.sfx('no'); return X.toast(e.startsWith('need:') ? `${SKILL[k].n}에 쓸 ${ITEMS[e.slice(5)].n}이 모자랍니다. ${SKILL[k].c[e.slice(5)]}개가 필요합니다`.replace(/([가-힣])이 모/, (m, c) => ((c.charCodeAt(0) - 44032) % 28 ? m : c + '가 모')) : e); } X.sfx('tap'); if (X.sheet) X.closeSheet(); X.setCmd(k); }
  function click(d) {
    if (!d.sp) return false; const s = S(), k = d.sv; switch (d.sp) { case 'open': X.openSheet('sup'); tick(); return true; case 'aid': aid(); return true; case 'use': use(k); return true;
      case 'feed': s.sup.on[k] = s.sup.on[k] ? 0 : 1; s.sup.no = 0; X.sfx('put'); X.redraw(); tick(); return true;
      case 'up': { const r = s.upSup(k); if (r.err) { X.sfx('no'); X.toast(r.err); } else { X.sfx('put'); X.toast(`${SKILL[k].n} 강화를 시작했습니다. ${r.sec}초 걸립니다`); X.redraw(); tick(); } return true; } } return true; }
  const tap = (k, x, y) => { const s = S(); if (s.ar || !SKILL[k]) return false; if (!s.cast(k, x, y)) { const e = s.skErr(k); X.sfx('no'); if (e) X.toast(e.startsWith('need:') ? '재료가 모자랍니다' : e); } return true; };
  function event(e) {
    const V = X.view, s = S(), C = 256.5; if (s.ar) return false; switch (e.t) {
      case 'scast': V.wave(e.x, e.y, e.r, e.k === 'strike' ? .9 : .6); if (e.k === 'frost') { V.coldFx(e.x, e.y, e.r); X.sfx('find'); } else X.sfx(e.k === 'dome' ? 'level' : 'warn'); navigator.vibrate?.(20); return true;
      case 'angry': V.burstFx(e.x + .5, e.y + .5, 1.6); X.sfx('warn'); navigator.vibrate?.([50, 60, 50]); X.toast(`포격을 맞은 ${X.side(e.x, e.y)} 기지가 본부로 무리 ${e.n}마리를 보냅니다`); return true;
      case 'aid': X.past.say('지원 기체 투하', 4); X.sfx('warn'); navigator.vibrate?.([40, 40, 40]); V.fly = [e.x, e.y]; return true;
      case 'aidLand': V.blast(e.x, e.y, 2.4); V.wave(e.x, e.y, 4, .6); V.rock?.(.25); X.sfx('boom'); navigator.vibrate?.(40); return true;
      case 'hubhurt': X.warn('적이 본부를 공격합니다. 전투 기체를 본부로 부르세요', C, C); navigator.vibrate?.([60, 60, 60]); return true;
      case 'hubhold': V.rock?.(.5); V.wave(C, C, 12, 1.2); X.sfx('warn'); navigator.vibrate?.([80, 60, 80, 60, 80]); X.past.say('본부가 무너지기 직전입니다', 4, 1); X.toast(S().aidErr?.() ? '비상 보호막이 10초 버팁니다. 급속 냉각과 포격으로 본부 둘레를 비우세요' : '비상 보호막이 10초 버팁니다. 지금 긴급전투지원을 부르세요'); return true;
      case 'aidBack': X.toast(e.why === 'time' ? '5분이 지나 지원 기체가 본부로 돌아갑니다' : '공격이 멎어 지원 기체가 본부로 돌아갑니다'); return true;
      case 'aidGone': V.wave(e.x, e.y, 3, .5); V.boom(e.x, e.y, 1.4); X.sfx('put'); return true; case 'aidDown': V.blast(e.x, e.y, 2); X.sfx('boom'); X.toast('지원 기체 한 대가 쓰러졌습니다'); return true;
      case 'flee': if (s.tick - fl > 400 || s.tick < fl) { fl = s.tick; X.toast('건물을 부순 적이 전리품을 안고 돌아갑니다'); } return true;
      case 'feedOut': X.sfx('no'); X.toast(`${FEED[e.k].n}에 쓸 물건이 떨어졌습니다`); return true;
      case 'work': if (e.k !== 'sup') return false; X.sfx('level'); X.toast(`${SKILL[e.id].n} ${s.supLv(e.id)}단계 강화를 마쳤습니다`); if (X.sheet?.k === 'sup') { X.redraw(); tick(); } return true; }
    return false; }
  const T = (e, t) => { if (e && e.textContent !== t) e.textContent = t; };
  function tick() {
    const s = S(), b = $('supb'), on = !s.ar && s.supOn() && !X.tool && !X.area && !X.sheet && $('build').hidden && !s.lost && (!X.cmd || SKILL[X.cmd]) && (s.foes.length > 0 || !!s.pend || !!s.hz.cur || !!s.sup.aid || X.holding());
    b.hidden = !on; for (const g of document.querySelectorAll('[data-sp=aid]')) { const [u, v, ok] = aidTxt(); T(g.children[0], u); T(g.children[1], v); g.classList.toggle('na', !ok); g.classList.toggle('on', taps() > 0); }
    if (on) { if (!b.firstChild) { b.innerHTML = aidBtn() + `<div class="axs">${Object.keys(SKILL).map(k => `<button data-sp="use" data-sv="${k}" aria-label="${SKILL[k].n}">${ic(IG[k])}<small></small><i></i></button>`).join('')}</div>`; } for (const e of b.lastChild.children) { const k = e.dataset.sv, n = s.skLeft(k), lack = s.skErr(k)?.startsWith('need:'); e.classList.toggle('cd', n > 0 || !!lack); e.classList.toggle('on', X.cmd === k); T(e.children[1], n ? String(Math.ceil(n / TPS)) : lack ? '재료' : SHORT[k]); e.children[2].style.height = Math.round(n / s.skCd(k) * 100) + '%'; } }
    if (X.sheet?.k === 'sup') { for (const e of document.querySelectorAll('#sheet [data-sp=use]')) { const k = e.dataset.sv, n = s.skLeft(k); T(e, n ? mm(n) : '사용'); } for (const e of document.querySelectorAll('[data-spw]')) { const q = s.working('sup', e.dataset.spw); T(e, q ? mm(q.left) : ''); } } }
  $('supb').onclick = e => { const d = e.target.closest('button')?.dataset; if (d) click(d); };
  const btn = () => S().ar ? '' : `<div class="row"><button class="btn t" data-sp="open">전투 지원</button></div>`;
  return { sheets, click, tap, event, tick, btn };
}
