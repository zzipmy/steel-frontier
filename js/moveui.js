// 1.16: 저장 옮기기와 백업 화면. 시작 화면과 메뉴에서 함께 쓴다. 공장 세 칸과 도전과제, 설계도를 한 묶음으로 내보내고 불러온다
import * as Vault from './vault.js';
const $ = i => document.getElementById(i), day = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
export function setupMove(H) { // H: 저장 칸과 설정을 다루는 함수들(main.js)
  let st = {}, code = ''; const framed = () => self !== top; // 다른 페이지 안에서 열렸으면 파일로 내려받을 수 없다
  const paint = () => H.repaint();
  const row = n => { const b = st.b.slots[n], on = st.on[n]; return `<button class="dif" data-mv="tog" data-n="${n}" aria-pressed="${on}"><b>칸 ${n}${on ? '에 넣기' : '은 그대로 두기'}</b>${H.info(H.meta(b))}${H.store[n] ? `<br><small>지금 이 칸: ${H.info(H.store[n])}${on ? '. 바뀝니다' : ''}</small>` : ''}</button>`; };
  function html() {
    if (st.b) return `<p>불러올 것을 확인하세요. 누르면 넣을지 그대로 둘지 바뀝니다.</p>${Object.keys(st.b.slots).map(row).join('')}${st.b.v ? '<p>도전과제와 기록, 설정, 설계도는 지금 것과 합칩니다.</p>' : ''}<div class="row"><button class="btn t" data-mv="apply">불러오기</button><button class="btn" data-mv="cancel">취소</button></div>`;
    return `<p>공장 세 칸과 도전과제, 설정, 설계도를 한 묶음으로 옮깁니다. 다른 휴대폰이나 오프라인 앱에서 그대로 이어 할 수 있습니다.</p>${st.msg ? `<p class="mvm">${st.msg}</p>` : ''}<h3>내보내기</h3><div class="row">${framed() ? '' : '<button class="btn t" data-mv="file">파일로 저장</button>'}<button class="btn ${framed() ? 't' : ''}" data-mv="copy">코드 복사</button></div><h3>불러오기</h3><textarea id="code" aria-label="저장 코드" placeholder="복사한 코드를 여기에 붙여 넣으세요">${code}</textarea><div class="row"><button class="btn t" data-mv="read">붙인 코드 불러오기</button><button class="btn" data-mv="pick">파일에서 불러오기</button></div>${H.pref.undoMv?.length ? '<div class="row"><button class="btn" data-mv="undo">마지막 불러오기 되돌리기</button></div>' : ''}<input type="file" id="mvf" hidden>`;
  }
  async function make() { await H.save(); const slots = {}; for (const n of H.SLOTS) if (H.store[n]) slots[n] = H.store[n].data; const { gfx, undoMv, bkAt, ...pref } = H.pref; return Vault.bundle({ slots, pref, bp: H.plans() }); }
  const done = m => { H.pref.bkAt = Date.now(); H.savePref(); st = { msg: m }; paint(); };
  async function file() {
    const t = await make(), name = `강철개척지_저장_${day()}.txt`, f = new File([t], name, { type: 'text/plain' });
    if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches) try { await navigator.share({ files: [f] }); return done('파일을 내보냈습니다. "파일에 저장"을 고르면 이 휴대폰에 남습니다.'); } catch (e) { if (e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3); done(`${name} 파일로 저장했습니다.`);
  }
  async function copy() { const t = await make(); try { await navigator.clipboard.writeText(t); return done('코드를 복사했습니다. 옮길 곳의 "저장 옮기기"에 붙여 넣으세요.'); } catch {} const c = $('code'); if (!c) return; c.value = t; c.focus(); c.select(); H.toast('칸 안의 글자를 길게 눌러 모두 복사하세요'); }
  async function read(t) {
    try { const b = await Vault.parse(t); if (b.one) b.slots = { [H.slot() || H.SLOTS.find(n => !H.store[n]) || 1]: b.one }; st = { b, on: {} }; for (const n in b.slots) { const m = H.meta(b.slots[n]); if (!H.SLOTS.includes(+n)) { delete b.slots[n]; continue; } st.on[n] = !H.store[n] || !!b.one || m.at >= H.store[n].at; } code = ''; } catch (e) { code = t.length < 2e5 ? t.replace(/[&<]/g, c => c === '&' ? '&amp;' : '&lt;') : ''; st = { msg: H.esc(e.message || '읽을 수 없습니다') }; H.sfx('no'); } paint();
  }
  async function apply() {
    const b = st.b, on = Object.keys(b.slots).filter(n => st.on[n]), undo = []; H.leave(); // 지금 판이 덮어쓰지 않게 먼저 시작 화면으로
    for (const n of on) { if (H.store[n]) { await Vault.set(H.key(n) + '.old', H.store[n].data, Date.now(), true); undo.push(+n); } let ok = false, why = '저장할 공간이 모자랍니다'; try { ok = await H.put(+n, b.slots[n]); } catch (e) { why = `칸 ${n}: ${H.esc(e.message || '저장을 읽을 수 없습니다')}`; } if (!ok) { H.pref.undoMv = undo; st = { msg: why }; return paint(); } H.clear(+n); }
    if (b.v) H.merge(b); H.pref.undoMv = undo; H.savePref(); H.sfx('level'); st = { msg: on.length ? `칸 ${on.join(', ')}을 불러왔습니다.` : '도전과제와 설계도를 합쳤습니다.' }; paint();
  }
  async function undo() { H.leave(); for (const n of H.pref.undoMv || []) { const t = Vault.get(H.key(n) + '.old'); if (t) { await H.put(n, t); H.clear(n); } Vault.del(H.key(n) + '.old'); } H.pref.undoMv = null; H.savePref(); st = { msg: '불러오기 전으로 되돌렸습니다.' }; paint(); }
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-mv]'); if (!b) return; const k = b.dataset.mv; H.sfx('tap'); if (k === 'tog') { st.on[b.dataset.n] = !st.on[b.dataset.n]; paint(); } else if (k === 'cancel') { st = {}; paint(); } else if (k === 'read') read($('code').value); else if (k === 'pick') $('mvf').click(); else ({ file, copy, apply, undo })[k]?.(); });
  document.addEventListener('change', async e => { if (e.target.id === 'mvf' && e.target.files[0]) read(await e.target.files[0].text()); });
  return { html, reset() { st = {}; code = ''; } };
}
