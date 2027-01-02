// 1.10 화면: 본부 창고 물건 판매(누르면 10개, 꾹 누르면 계속), 가진 돈 표시, 컨베이어 등급 바꾸기, 결합기가 필요한 자리 안내
import { ITEMS, BUILD, TECHS } from './data.js'; import { PRICE, LADDER, BUNDLE, sellRate, won } from './trade.js';
export const COIN = '<svg class="cn1" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#e3b341"/><circle cx="12" cy="12" r="7" fill="none" stroke="#8a6414" stroke-width="1.6"/><path d="M8 9l1.6 6L12 10l2.4 5L16 9" fill="none" stroke="#5c420c" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export const pay = (have, n) => n ? `<span class="cost ${have < n ? 'bad' : ''}" data-res="won" data-n="${n}">${COIN}${won(n)}</span>` : '';
export function setupShop(X) {
  const sh = document.getElementById('sheet'), S = () => X.sim, HOLD = 380; let q = null, raf = 0, skip = 0; const lab = document.createElement('div'); lab.id = 'sellf'; lab.hidden = true; document.body.append(lab);
  const bar = () => { const b = document.getElementById('wonv'); if (b) b.textContent = won(S().won); for (const k of q ? [q.k] : []) { const a = sh.querySelector(`[data-s=${k}]`); if (a) a.textContent = S().stock[k]; } };
  // ---- 꾹 눌러 팔기 ----
  const stop = () => { if (!q) return; const h = q; q = null; cancelAnimationFrame(raf); lab.hidden = true; h.b.classList.remove('on'); if (h.t) { skip = performance.now(); if (h.sum) { X.sfx('find'); X.save(true); } } };
  const say = (t, y) => { lab.textContent = t; lab.hidden = false; lab.style.transform = `translate(${Math.max(90, Math.min(innerWidth - 90, q.x))}px,${Math.max(40, q.y - 64)}px) translate(-50%,-50%)`; };
  const tick = now => { if (!q) return; raf = requestAnimationFrame(tick); const s = S(); if (!q.t) { if (now - q.t0 < HOLD) return; q.t = now; q.p = now; q.b.classList.add('on'); const r = s.reserve(q.k); q.keep = s.stock[q.k] > r ? r : 0; navigator.vibrate?.(12); }
    const sec = (now - q.t) / 1000, v = sellRate(sec); q.acc += v * Math.min(.25, (now - q.p) / 1000); q.p = now; const left = s.stock[q.k] - q.keep, n = Math.min(Math.floor(q.acc), left); if (n > 0) { q.acc -= n; q.sum += s.sell(q.k, n).won; bar(); if (now - q.sn > 130) { q.sn = now; X.sfx('get'); } }
    if (left - Math.max(0, n) <= 0) { q.acc = 0; say(q.keep ? `목표에 낼 ${q.keep}개는 남겼습니다. 더 팔려면 다시 누르세요` : `모두 팔았습니다. +${won(q.sum)}`); } else say(`초당 ${v.toLocaleString('ko-KR')}개, +${won(q.sum)}`); };
  sh.addEventListener('pointerdown', e => { const b = e.target.closest('[data-sell]'); if (!b || !e.isPrimary) return; stop(); q = { k: b.dataset.sell, b, id: e.pointerId, x: e.clientX, y: e.clientY, t0: performance.now(), t: 0, acc: 0, sum: 0, sn: 0 }; raf = requestAnimationFrame(tick); });
  sh.addEventListener('pointermove', e => { if (q && e.pointerId === q.id && !q.t && Math.hypot(e.clientX - q.x, e.clientY - q.y) > 9) stop(); });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (q && e.pointerId === q.id) stop(); }); addEventListener('blur', stop); document.addEventListener('visibilitychange', stop);
  sh.addEventListener('touchmove', e => { if (q?.t) e.preventDefault(); }, { passive: false }); sh.addEventListener('contextmenu', e => { if (e.target.closest('[data-sell]')) e.preventDefault(); });
  const pop = (b, w) => { const r = b.getBoundingClientRect(), d = document.createElement('div'); d.className = 'pop'; d.innerHTML = COIN; d.append('+' + won(w)); d.style.left = r.left + r.width / 2 - 34 + 'px'; d.style.top = r.top - 6 + 'px'; document.body.append(d); setTimeout(() => d.remove(), 850); };
  // ---- 컨베이어 ----
  const lineIds = e => X.pref.b1 ? [e.id] : S().lineOf(e), part = (ids, type, up) => { const t = LADDER.indexOf(type); return ids.filter(i => { const n = LADDER.indexOf(S().ents.get(i)?.type); return n >= 0 && (up ? n < t : n > t); }); };
  const techOf = t => Object.values(TECHS).find(T => T.builds?.includes(t))?.n;
  const jamOf = e => S().jams?.find(j => j.b === e || j.m === e);
  const costOf = c => Object.entries(c).filter(([, n]) => n).map(([k, n]) => n > 0 ? `<span class="cost ${S().stock[k] < n ? 'bad' : ''}" data-res="${k}" data-n="${n}">${X.img(k)}${n}</span>` : `<span class="cost gt">${X.img(k)}+${-n}</span>`).join('');
  // 이 칸과 이어진 줄에 놓인 자원: 종류별 묶음 수와 개수
  const tally = L => { const m = {}; for (const b of L) for (const i of b?.items || []) { const q = m[i.k] ||= [0, 0]; q[0]++; q[1] += i.n || 1; } return Object.entries(m).sort((a, b) => b[1][1] - a[1][1]); }, cnt = n => n.toLocaleString('ko-KR'), rows = L => L.map(([k, [b, n]]) => `<span class="need" data-res="${k}">${X.img(k)}<span>${ITEMS[k].n} <b>${cnt(b)}묶음</b>, 모두 ${cnt(n)}개</span></span>`).join('');
  const flow = e => { const s = S(), L = s.lineOf(e).map(i => s.ents.get(i)), A = tally(L), sum = A.reduce((a, [, q]) => a + q[1], 0), one = tally([e]); return [one.length ? rows(one) : '<span class="need">지금은 비어 있습니다</span>', A.length ? rows(A) : '<span class="need">흐르는 자원이 없습니다</span>', A.length ? `${A.length}종, 모두 ${cnt(sum)}개` : `${L.length}칸`]; };
  let down = false; sh.addEventListener('pointerdown', () => { down = true; }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => setTimeout(() => { down = false; }, 60)); // 누르는 동안에는 바꾸지 않아야 눌린다
  const live = () => { const a = document.getElementById('bt1'); if (!a || down) return; const e = S().ents.get(X.sheet?.id); if (!e || !e.items) return; const [x, y, t] = flow(e), b = document.getElementById('bt2'), c = document.getElementById('bt3'); if (a._h !== x) { a._h = x; a.innerHTML = x; } if (b._h !== y) { b._h = y; b.innerHTML = y; } c.textContent = t; };
  const U = {
    coin: COIN, pay,
    joinBox(e) { if (S().dirty) S().rebuild(); const j = jamOf(e); if (!j) return ''; const ok = S().builds.has('mrg'); return `<div class="fixb"><p>${j.m === e ? '이 줄은 다른 줄의 옆구리에 닿아 멈춰 있습니다.' : '옆에서 댄 줄이 합쳐지지 못하고 멈춰 있습니다.'} 줄과 줄은 <b>결합기</b>가 있어야 합쳐집니다.${ok ? '' : ` 티어 2 연구 "${TECHS.split.n}"를 마치면 지을 수 있습니다.`}</p>${ok ? `<button class="btn t" data-blt="join">만나는 칸에 결합기 놓기</button>` : ''}</div>`; },
    belt(e) {
      const s = S(), all = s.lineOf(e), ids = lineIds(e), up = s.beltNext(e.type, true), dn = s.beltNext(e.type, false), hi = LADDER[LADDER.indexOf(e.type) + 1]; const one = (to, u) => { const L = part(ids, to, u); return `<div class="bltw"><button class="btn ${u ? 't' : ''} bltb" data-blt="${u ? 'up' : 'dn'}"><b>${u ? '▲' : '▼'} ${BUILD[to].n}</b><small>${L.length}칸, 분당 ${BUILD[to].speed * 15}개</small></button><div class="needs cn2">${costOf(s.swapCost(L, to))}</div></div>`; };
      const F = flow(e); return `${U.joinBox(e)}<h3>이 칸에 있는 자원</h3><div class="needs bt" id="bt1">${F[0]}</div><h3>이어진 줄 ${all.length}칸에 흐르는 자원 <small id="bt3">${F[2]}</small></h3><div class="needs bt" id="bt2">${F[1]}</div><h3>등급 바꾸기 <small>지금 분당 ${BUILD[e.type].speed * 15}개</small></h3><div class="seg"><button data-blt="one" aria-pressed="${!!X.pref.b1}">이 칸만</button><button data-blt="all" aria-pressed="${!X.pref.b1}">이어진 줄 ${all.length}칸</button></div><div class="row bltr">${dn ? one(dn, false) : ''}${up ? one(up, true) : hi ? `<p>연구 "${techOf(hi)}"를 마치면 ${BUILD[hi].n}로 올릴 수 있습니다.</p>` : ''}</div>`; },
    bar: () => `<div class="wonbar">${COIN}<b id="wonv">${won(S().won)}</b><small>물건을 누르면 ${BUNDLE}개, 꾹 누르면 계속 팝니다</small></div>`,
    cell: (k, html) => PRICE[k] ? `<button class="cell sellc" data-sell="${k}">${html}<em>${won(Math.round(PRICE[k] * X.sim.fx.price * 10) / 10)}</em></button>` : `<div class="cell">${html}</div>`,
    refresh: () => { bar(); live(); },
    // 돈이 모자랄 때 본부 창고로 보내는 단추
    need: n => S().won >= n ? '' : `<div class="row"><button class="btn t" data-a="stock">본부 창고에서 물건 팔기 (${won(n - S().won)} 부족)</button></div>`,
    click(d) {
      const s = S();
      if (d.sell) { if (performance.now() - skip < 400) { skip = 0; return true; } const r = s.sell(d.sell, BUNDLE), b = sh.querySelector(`[data-sell=${d.sell}]`); if (!r.n) { X.sfx('no'); X.toast(`${ITEMS[d.sell].n} 재고가 없습니다`); return true; } X.sfx('get'); if (b) { pop(b, r.won); b.querySelector('[data-s]').textContent = s.stock[d.sell]; } bar(); return true; }
      if (!d.blt) return false; const e = s.ents.get(X.sheet?.id); if (!e) return true;
      if (d.blt === 'one' || d.blt === 'all') { X.pref.b1 = d.blt === 'one'; X.savePref(); X.redraw(); return true; }
      if (d.blt === 'join') { const j = jamOf(e); if (!j) { X.redraw(); return true; } const r = s.place('mrg', j.b.x, j.b.y, j.b.dir); if (r.err) { X.sfx('no'); X.toast(r.err); return true; } X.sfx('put'); X.toast('결합기를 놓았습니다. 이제 두 줄이 합쳐집니다', [{ rm: r.removed }, { add: r.id }]); X.closeSheet(); return true; }
      const up = d.blt === 'up', to = s.beltNext(e.type, up); if (!to) return true; const L = part(lineIds(e), to, up), r = s.swapBelts(L, to); if (!r.n) { X.sfx('no'); X.toast(r.lack ? `${ITEMS[r.lack].n} 부족` : '바꿀 칸이 없습니다'); return true; }
      X.sfx('put'); X.toast(r.lack ? `${ITEMS[r.lack].n}이 모자라 ${L.length}칸 가운데 ${r.n}칸만 바꿨습니다` : `${r.n}칸을 ${BUILD[to].n}로 바꿨습니다`, r.was); X.redraw(); return true; },
  };
  return U; }
