// 걸음: 1초에 20번 바뀌는 자리를 화면 프레임 사이로 고르게 잇고, 다리를 흔드는 폭은 빠르기를 천천히 따라간다
export function gait(m, T, al, dt) {
  const V = m._mv ||= { t: T, x: m.x, y: m.y, dx: 0, dy: 0, sw: 0 }, x0 = m.rx ??= m.x, y0 = m.ry ??= m.y;
  if (V.t !== T) { const n = Math.max(1, T - V.t); V.dx = (m.x - V.x) / n; V.dy = (m.y - V.y) / n; V.t = T; V.x = m.x; V.y = m.y; }
  if (Math.hypot(m.x - x0, m.y - y0) > 8) { m.rx = m.x; m.ry = m.y; V.dx = V.dy = 0; return [0, 0]; }
  const k = 1 - Math.exp(-dt * 24), b = 1 - Math.min(1, al); m.rx += (m.x - V.dx * b - m.rx) * k; m.ry += (m.y - V.dy * b - m.ry) * k;
  V.sw += (Math.min(1, Math.hypot(V.dx, V.dy) * 10) - V.sw) * Math.min(1, dt * 7); return [Math.hypot(m.rx - x0, m.ry - y0), V.sw]; }
