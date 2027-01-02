// 1.21의 화면: 고장 난 중형 전투 기체의 수리 창, 함께/본체만/중형만 고르기, 세 대의 상태, 기지의 반격 알림
import { ITEMS, TPS } from './data.js';
import { MID, MIDCOST, CTR } from './mids.js';
const C = 256;

export function setupMid(X) {
  const S = () => X.sim, name = no => `중형 ${no + 1}호`, far = m => Math.round(Math.hypot(m.x - C, m.y - C)), sec = m => Math.max(0, Math.ceil((m.off - S().tick) / TPS)) + '초', pct = Math.round(MID.part * 100);
  let want = null; // 수리하러 기체를 보낸 곳
  const state = m => !m.st ? `고장, ${X.side(m.x, m.y)} ${far(m)}칸` : m.off ? m.mk ? `수리하는 중 ${sec(m)}` : `다시 일어나는 중 ${sec(m)}` : `${Math.ceil(m.hp)}/${S().mechStat(m).hp}`;
  const need = c => Object.entries(c).map(([k, n]) => `<span class="need ${S().stock[k] >= n ? 'ok' : 'bad'}" data-res="${k}" data-n="${n}">${X.img(k)}${ITEMS[k].n} ${S().stock[k]}/${n}</span>`).join('');
  const sheets = {
    mid() {
      const s = S(), m = s.mids.find(m => m.no === X.sheet.id); if (!m) return X.hd(MID.n); if (m.st) return X.hd(name(m.no), 'mgun0') + `<p>고친 기체입니다. 전투 기체 창에서 함께 움직입니다.</p><div class="row"><button class="btn t" data-pl="mech">전투 기체 창 열기</button></div>`;
      const c = MIDCOST[m.no], ok = Object.keys(c).every(k => s.stock[k] >= c[k]), near = s.midNear(m), M0 = s.mechs().length;
      return X.hd(`고장 난 ${name(m.no)}`, 'mgun0') + `<p>본부에서 ${X.side(m.x, m.y)}으로 ${far(m)}칸 떨어진 곳에 멈춰 선 ${MID.n}입니다. 재료로 한 번 고치면 우리 편이 되어 전투 기체와 함께 싸웁니다. 먼 곳의 기체일수록 더 고급 재료가 듭니다.</p><h3>고치는 데 필요한 재료</h3><div class="needs">${need(c)}</div>${near ? '' : `<p class="up">전투 기체가 곁에 있어야 고칠 수 있습니다. ${M0 ? '전투 기체를 보내면 도착했을 때 이 창이 다시 열립니다.' : s.mech ? '지금은 전투 기체가 움직일 수 없습니다.' : '목표 2를 이룬 뒤 전투 기체를 만드세요.'}</p>`}<div class="row">${near ? `<button class="btn t" data-mw="fix" ${ok ? '' : 'disabled'}>${ok ? `재료를 내고 고치기 (${MID.make}초)` : '재료가 부족합니다'}</button>` : `<button class="btn t" data-mw="go" ${M0 ? '' : 'disabled'}>전투 기체 보내기</button>`}</div>
<h3>고치면</h3><ul><li>중거리 기총을 쏩니다. 공격력은 기총형 전투 기체의 ${Math.round(MID.dmg * 100)}%입니다.</li><li>따로 강화할 수 없고 드론과 추가 무기도 없습니다. 그 대신 본체에 쌓은 강화 단계의 ${pct}%를 그대로 물려받습니다.</li><li>쓰러져도 ${S().fx.midt}초 뒤에 그 자리에서 스스로 일어납니다. 재료는 처음 한 번만 듭니다.</li><li>싸우지 않을 때는 1초에 내구도를 ${Math.round(MID.fix * 100)}%씩 고칩니다.</li></ul>`; },
  };
  // 전투 기체 창의 한 묶음: 누구에게 명령할지와 세 대의 상태
  const box = () => { const s = S(), L = s.mids; if (s.ar || !L.length || s.region && !s.midOn().length) return ''; const n = s.midOn().length; return (n ? `<div class="seg axh">${[['all', '함께'], ['main', '본체만'], ['mid', `중형 ${n}기만`]].map(([k, t]) => `<button data-mw="who" data-mv="${k}" aria-pressed="${s.who === k}">${t}</button>`).join('')}</div>` : '') + (n < 3 && !s.region ? `<p>지도에 고장 난 ${MID.n}가 ${3 - n}대 있습니다. 누르면 그 자리를 봅니다.</p>` : '') + `<div class="seg mds">${L.filter(m => m.st || !s.region).map(m => `<button data-mw="see" data-mv="${m.no}"><b>${name(m.no)}</b><small id="mds${m.no}">${state(m)}</small></button>`).join('')}</div>`; };
  const note = () => { const s = S(); return s.ar || !s.manMul() ? '' : `전투 기체로 치면 첫 공격과 내구도 50%, 25%에서 적이 ${s.ctrSize()}마리씩 쏟아집니다`; };
  // 지금 명령을 받을 수 있는 기체가 있는가
  const ready = () => { const s = S(); return s.ar ? null : s.team().some(m => !m.off && (!s.midOn().length || s.who === 'all' || (s.who === 'mid') === !!m.mid)); };
  function click(d) {
    if (!d.mw) return false; const s = S(), m = s.mids.find(m => m.no === X.sheet?.id);
    if (d.mw === 'who') { s.who = d.mv; X.redraw(); return true; }
    if (d.mw === 'see') { const q = s.mids[+d.mv]; if (!q) return true; X.closeSheet(); X.goTo(q.x, q.y + (q.st ? 0 : X.view.h * .2 / X.view.zoom)); if (!q.st) X.openSheet('mid', q.no); return true; }
    if (d.mw === 'go') { if (!s.sendMech(m.x, m.y + 3.6)) { X.sfx('no'); X.toast('지금은 전투 기체가 움직일 수 없습니다'); return true; } want = m.no; X.sfx('put'); X.closeSheet(); X.toast('전투 기체가 출발했습니다. 도착하면 고칠 수 있습니다'); return true; }
    if (d.mw === 'fix') { const r = s.fixMid(m.no); if (r.err) { X.sfx('no'); X.toast(r.err); X.redraw(); return true; } X.sfx('level'); X.closeSheet(); X.save(true); X.toast(`수리를 시작했습니다. ${MID.make}초 뒤에 일어납니다`); return true; }
    return true; }
  // 보낸 기체가 고장 난 기체 곁에 닿았다
  const arrived = (e, free) => { const s = S(), m = s.ar ? null : s.midAt(e.x, e.y, 5.5); if (!m) return false; X.sfx('find'); const open = want === m.no && free; want = null; if (open) X.openSheet('mid', m.no); else X.toast(`전투 기체가 고장 난 ${name(m.no)} 곁에 도착했습니다. 기체를 눌러 고치세요`); return true; };
  function event(e) {
    const V = X.view; switch (e.t) {
      case 'midUp': V.wave(e.x, e.y, e.first ? 5 : 3, .6); V.boom(e.x, e.y, e.first ? 2.4 : 1.4); X.sfx(e.first ? 'level' : 'put'); navigator.vibrate?.(e.first ? 50 : 15); X.toast(e.first ? `${name(e.no)}가 다시 움직입니다. 이제 전투 기체와 함께 명령을 받습니다` : `${name(e.no)}가 다시 일어났습니다`); if (X.sheet?.k === 'mech') X.redraw(); return true;
      case 'midDown': V.blast(e.x, e.y, 2.2); X.sfx('boom'); X.toast(`${name(e.no)}가 쓰러졌습니다. ${S().fx.midt}초 뒤에 스스로 일어납니다`); return true;
      case 'ctr': V.burstFx(e.x, e.y, 1.5); V.wave(e.x, e.y, 7, .8); X.sfx('warn'); navigator.vibrate?.(60); X.toast(`${e.s === 4 ? '군락의 반격' : `군락 내구도 ${e.s * 25}%, 다시 반격`}: 적 ${e.n}마리가 쏟아집니다`); return true;
      case 'ctrEnd': X.sfx('find'); X.toast(`${e.n}마리를 ${e.sec}초 만에 잡았습니다. ${e.m > e.was ? `다음 무리는 ${e.next}마리로 늘어납니다` : e.m < e.was ? `다음 무리는 ${e.next}마리로 줄어듭니다` : `다음 무리도 ${e.next}마리입니다`}${e.p > e.p0 ? '. 한 마리 한 마리도 더 강해집니다' : ''}`); return true; }
    return false; }
  const tick = () => { if (X.sheet?.k !== 'mech') return; for (const m of S().mids) { const e = document.getElementById('mds' + m.no), t = state(m); if (e && e.textContent !== t) e.textContent = t; } };
  const tags = (ax, bx, ay, by) => S().region || S().ar ? [] : S().mids.filter(m => m.x > ax && m.x < bx && m.y > ay && m.y < by && (!m.st || m.off)).map(m => ({ id: 'w' + m.no, x: m.x, y: m.y - 2, h: m.st ? name(m.no) : `고장 난 ${name(m.no)}`, c: 'tg' }));
  return { sheets, box, note, ready, click, arrived, event, tick, tags, name, max: Math.round(CTR.max * 100) };
}
