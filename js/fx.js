// 1.7에서 더한 전투 효과: 탄피, 연사 불꽃, 총구 과열, 연기, 날아가는 총알, 파편, 그을음, 충격파, 화면 흔들림. render.js가 View에 붙인다. 계산에는 관여하지 않는다
const R = Math.random, CAP = 420, MARKS = 60;
export const Fx = {
  fxReset() { this.bits = []; this.marks = []; this.waves = []; this.rings = []; this.quake = 0; this.supReset?.(); },
  // 흩어지는 조각 하나. g = 떨어지는 힘, spin = 도는 빠르기, floor = 바닥에 닿으면 튀는 높이
  bit(k, x, y, z, vx, vy, vz, s, life, o = {}) { if (this.bits.length < CAP) this.bits.push({ k, x, y, z, vx, vy, vz, s, life, t: 0, a: R() * 6, g: 9, ...o }); },
  mark(x, y, r, life = 9) { if (!this.gfx.fx) return; if (this.marks.length >= (this.markCap || MARKS)) this.marks.shift(); this.marks.push({ x, y, r, life: this.markLife || life, t: 0, a: R() * 6 }); },
  wave(x, y, r, life = .45) { if (this.gfx.fx && this.waves.length < 24) this.waves.push({ x, y, r, life, t: 0 }); },
  rock(p, x, y) { if (!this.gfx.quake || x != null && Math.hypot(x - this.x, y - this.z) > this.w / this.zoom) return; this.quake = Math.min(.42, Math.max(this.quake, p)); },
  puffAt(x, y, z, t = 0, q = 1) { if (this.gfx.fx && this.puffs.length < 110) this.puffs.push({ x, y, z, t, q }); },
  // 연사하는 총구 하나. o = 총마다 상태를 담는 곳, ang = 겨눈 방향, dist = 표적까지, S = 크기, rate = 초당 발수, eject = 탄피가 나오는 쪽(1 오른쪽)
  gunFx(o, x, y, z, ang, dist, dt, on, { S = 1, rate = 16, eject = 1, hot = 1, back = 1.4, mute = 0 } = {}) {
    const Q = this.part, s = Math.sin(ang), c = Math.cos(ang); o.h = Math.max(0, Math.min(1, (o.h || 0) + dt * (on ? .42 * hot : -.3))); const rich = this.gfx.fx && this.zoom > 9;
    if (on) { o.n = (o.n || 0) + dt * rate; if (o.n > 3) o.n = 3; let fire = 0; while (o.n >= 1) { o.n--; fire = 1; const a = ang + (R() - .5) * .07; // 총알은 표적까지 날아간다
          this.bit('shot', x, y, z, Math.sin(a) * 46, -Math.max(0, y - .35) / Math.max(.05, dist / 46), Math.cos(a) * 46, 1.15 * S, Math.max(.03, dist / 46), { g: 0, dir: a, lit: 1 });
          if (rich) { const e = eject * (1.7 + R() * 1.5); this.bit('brass', x - s * back * S, y + .05, z - c * back * S, c * e - s * .4 + (R() - .5) * 1.8, 1.8 + R() * 2.6, -s * e - c * .4 + (R() - .5) * 1.8, S * (.9 + R() * .3), 1.1 + R() * .5, { spin: 14 + R() * 14, floor: 1 }); } }
      if (fire && !mute) this.onShot?.(x, z); const f = o.f = fire ? 1 : Math.max(0, (o.f || 0) - dt * 26); if (f > .15) { const L = (.75 + R() * .6) * S * (.5 + f * .5); Q.mzf.put(x, y, z, ang, L, 0, L); this.spinLast(Q.mzf, R() * 6.28); Q.spark.put(x + s * .15, y, z + c * .15, R() * 6, 2.2 * S * f); }
      if (rich && R() < dt * 16) this.bit('spark', x, y, z, s * (5 + R() * 7) + (R() - .5) * 5, 1 + R() * 3, c * (5 + R() * 7) + (R() - .5) * 5, .45 * S, .22 + R() * .15, { lit: 1 });
      if (rich && R() < dt * 13) { const tx = x + s * dist + (R() - .5) * .9, tz = z + c * dist + (R() - .5) * .9; for (let i = 0; i < 3; i++) this.bit(i ? 'clod' : 'spark', tx, .25, tz, (R() - .5) * 5 - s * 1.5, 2 + R() * 3, (R() - .5) * 5 - c * 1.5, i ? .5 + R() * .5 : .9, .35 + R() * .3, { spin: 8 }); }
      if (rich && R() < dt * 5) this.puffAt(x + s * .3, y + .1, z + c * .3, .5, .5 * S); }
    if (o.h > .3 && rich) { o.s = (o.s || 0) + dt * o.h * (on ? 5 : 8); if (o.s > 1) { o.s = 0; this.puffAt(x - s * .35 * S, y + .12, z - c * .35 * S, on ? .7 : .25, .42 * S); } } return o.h; },
  heat(k, h) { return h > .8 ? k + '2' : h > .5 ? k + '1' : h > .25 ? k + '0' : null; }, // 과열 단계: 검붉음, 주황, 노랑
  spinLast(p, r) { const A = p.mesh.instanceMatrix.array, o = (p.n - 1) * 16, c = Math.cos(r), n = Math.sin(r); for (let i = 0; i < 3; i++) { const u = A[o + i], v = A[o + 4 + i]; A[o + i] = u * c + v * n; A[o + 4 + i] = v * c - u * n; } }, // 길이 방향으로 돌린다
  // 큰 포의 발사: 불꽃, 앞뒤로 퍼지는 먼지, 충격파
  cannonFx(x, y, z, a, S = 1) { const s = Math.sin(a), c = Math.cos(a); this.rock(.2 * S, x, z); if (!this.gfx.fx) return; this.wave(x, z, 3.2 * S); for (let i = 0; i < 14; i++) { const e = (R() - .5) * .7, v = 3 + R() * 9; this.bit('spark', x, y, z, Math.sin(a + e) * v, 1 + R() * 3, Math.cos(a + e) * v, 1.1 * S, .3 + R() * .3, { lit: 1 }); } for (let i = 0; i < 9; i++) this.puffAt(x + s * i * .22 + (R() - .5) * .8, y + (R() - .5) * .5, z + c * i * .22 + (R() - .5) * .8, R() * .4); for (let i = 0; i < 8; i++) { const e = R() * 6.28; this.puffAt(x + Math.sin(e) * 1.6 * S - s * 2, .3, z + Math.cos(e) * 1.6 * S - c * 2, .3 + R() * .4); }
    this.bit('brass', x - s * 3.6, y, z - c * 3.6, c * 2.6, 3, -s * 2.6, 4 * S, 1.6, { spin: 9, floor: 1 }); },
  // 포탄이 떨어진 자리
  impact(x, y, s = 1, green) { this.blast(x, y, s * .8); this.rock(.13 * s, x, y); if (!this.gfx.fx) return; this.wave(x, y, 2.4 * s); this.mark(x, y, 1.25 * s); for (let i = 0; i < 9 * s; i++) { const a = R() * 6.28, v = 2 + R() * 5; this.bit(green ? 'acid' : 'clod', x, .3, y, Math.sin(a) * v, 3 + R() * 6, Math.cos(a) * v, green ? .5 + R() * .5 : .8 + R() * 1.2, .7 + R() * .5, { spin: 9, lit: green }); } },
  // 균수가 쓰러짐: 호박색 즙과 포자
  splat(x, y, s = 1) { this.boom(x, y, .6 * s); if (!this.gfx.fx || this.zoom < 8) return; for (let i = 0; i < 6; i++) { const a = R() * 6.28, v = 1.5 + R() * 3.5; this.bit(i % 2 ? 'goo' : 'clod', x, .4, y, Math.sin(a) * v, 2 + R() * 3.5, Math.cos(a) * v, (.7 + R() * .7) * s, .5 + R() * .4, { spin: 8 }); } this.mark(x, y, .5 * s, 5); },
  // 군락이나 포자 둥지가 터지며 무리를 쏟음
  burstFx(x, y, s = 1) { this.rock(.22 * s, x, y); this.wave(x, y, 5 * s, .6); this.wave(x, y, 3 * s, .4); if (!this.gfx.fx) return; for (let i = 0; i < 26 * s; i++) { const a = R() * 6.28, v = 2 + R() * 7 * s; this.bit(i % 3 === 0 ? 'clod' : i % 3 === 1 ? 'goo' : 'acid', x, .8 * s, y, Math.sin(a) * v, 3 + R() * 6, Math.cos(a) * v, .6 + R() * 1.1, .7 + R() * .6, { spin: 9 }); } for (let i = 0; i < 12 * s; i++) { const a = R() * 6.28; this.puffAt(x + Math.sin(a) * 2 * s, .4, y + Math.cos(a) * 2 * s, R() * .5); } },
  // 한 화면마다: 조각을 움직이고 그린다
  drawFx(dt) {
    const Q = this.part, on = this.gfx.fx; this.quake = Math.max(0, this.quake - dt * (this.quake > .2 ? 1.1 : .7));
    this.bits = this.bits.filter(b => (b.t += dt) < b.life); for (const b of this.bits) { b.vy -= b.g * dt * 1.6; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.floor && b.y < .06 && b.vy < 0) { b.y = .06; b.vy *= -.35; b.vx *= .5; b.vz *= .5; b.spin *= .4; } else if (b.y < .03 && b.g) b.y = .03; const f = Math.min(1, (b.life - b.t) * 5); if (b.k === 'shot') Q.shot.put(b.x, b.y, b.z, b.dir, b.s * 1.1, Math.atan2(-b.vy, 46)); else { b.a += (b.spin || 0) * dt; Q[b.k].put(b.x, b.y, b.z, b.a, b.s * f, b.a * 1.3); } }
    if (!on) return; this.marks = this.marks.filter(m => (m.t += dt) < m.life); for (const m of this.marks) { const u = Math.min(1, (m.life - m.t) / 2.5); this.soot.put(m.x, .035, m.y, m.a, m.r * (.4 + .6 * u)); }
    this.waves = this.waves.filter(w => (w.t += dt) < w.life); for (const w of this.waves) { const u = w.t / w.life; this.ringw.put(w.x, .155, w.y, 0, w.r * Math.sqrt(u)); } },
};
