// 1.16: 홈 화면에 설치하는 앱일 때만 일한다(app/ 로 묶은 판의 <meta name="sf-app">). 파일을 휴대폰에 보관하고, 설치 방법과 새 버전을 알린다
export function setupApp(H) {
  const on = !!document.querySelector('meta[name="sf-app"]') && 'serviceWorker' in navigator; let ready = false, bad = false, next = null, ask = null, swap = false, lookT = Date.now();
  const inApp = () => navigator.standalone === true || ['standalone', 'fullscreen', 'minimal-ui'].some(m => matchMedia(`(display-mode: ${m})`).matches), ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
  const reg = async () => { try {
    const r = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }), see = w => { if (!w) return; const f = () => { if (w.state === 'installed' && navigator.serviceWorker.controller) { next = w; H.paint(); } if (w.state === 'activated') { ready = true; H.paint(); } if (w.state === 'redundant' && !ready) { bad = true; H.paint(); } }; w.addEventListener('statechange', f); f(); };
    see(r.installing); see(r.waiting); if (r.active) { ready = true; H.paint(); } r.addEventListener('updatefound', () => see(r.installing)); const look = () => navigator.onLine && r.update().catch(() => {}); if (r.active) look(); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - lookT > 6e5) { lookT = Date.now(); look(); } }); navigator.serviceWorker.ready.then(() => { ready = true; H.paint(); });
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (swap) location.reload(); }); 
  } catch { bad = true; H.paint(); } };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; H.paint(); }); addEventListener('appinstalled', () => { ask = null; H.paint(); });
  document.addEventListener('click', async e => { const k = e.target.closest?.('[data-ap]')?.dataset.ap; if (!k) return; H.sfx('tap'); if (k === 'inst' && ask) { const a = ask; ask = null; await a.prompt(); H.paint(); } if (k === 'new' && next) { await H.save(); swap = true; next.postMessage('go'); } });
  // 앱으로 열면 전체 화면. 안드로이드는 manifest가 위아래 막대를 숨기고, 숨기지 못한 기기는 첫 손짓에 다시 청한다. 아이폰은 시계 줄을 숨길 수 없어 그 아래까지 게임을 그린다
  const full = () => { if (inApp() && !ios && document.fullscreenEnabled && !document.fullscreenElement && !matchMedia('(display-mode: fullscreen)').matches) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); };
  if (on) { reg(); addEventListener('pointerup', full); }
  const state = () => bad ? '오프라인 준비에 실패했습니다. 인터넷에 연결한 뒤 다시 여세요.' : ready ? '오프라인 준비 완료. 비행기모드에서도 열립니다.' : '오프라인에 쓸 파일을 받는 중입니다. 잠시 기다려 주세요.';
  return { on, inApp, keep() { if (on) navigator.storage?.persist?.().catch(() => {}); }, state,
    html() { if (!on) return ''; const up = next ? '<button class="btn t" data-ap="new">새 버전으로 바꾸기</button>' : ''; if (inApp()) return `${up}<p class="ofl ${ready ? 'ok' : ''}">${state()}</p>`;
      return `${up}<div class="inst"><b>홈 화면에 설치하기</b>${ask ? '<p>설치하면 비행기모드에서도 할 수 있습니다.</p><button class="btn t" data-ap="inst">설치하기</button>' : ios ? '<ol><li>Safari에서 이 화면을 열고 공유 단추를 누릅니다.</li><li>"홈 화면에 추가"를 고릅니다. "웹 앱으로 열기"가 보이면 켭니다.</li><li>홈 화면의 아이콘으로 한 번 열어 "오프라인 준비 완료"를 확인합니다.</li></ol><p>아이폰은 Safari와 홈 화면 앱의 저장이 따로입니다. 공장은 앱에서 시작하거나 앱에서 불러오세요.</p>' : '<ol><li>크롬에서 이 화면을 열고 오른쪽 위 메뉴를 누릅니다.</li><li>"앱 설치" 또는 "홈 화면에 추가"를 고릅니다.</li><li>아이콘으로 열어 "오프라인 준비 완료"를 확인합니다.</li></ol>'}</div>`; } };
}
