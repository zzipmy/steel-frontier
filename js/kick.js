// 1.27 첫머리: 가까운 철광석에 남은 무너진 설비(풍력 발전소, 전신주, 굴착기, 전기 용광로 둘)가 저절로 수리되고,
// 전기 용광로 하나는 컨베이어로, 하나는 로봇팔로 재료를 받는 모습을 보여 준 뒤 첫 안내로 넘어간다. 시각은 틱으로 세어 저장해도 이어진다
import { BUILD } from './data.js';
const C = 256.5, DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
export const KICK = { fix: 36, gap: 15, belt: 124, arm: 214, both: 304, end: 420 }; // 틱. 1초는 20틱
const outOf = (x, y, d) => [[x, y - 1], [x + 2, y], [x + 1, y + 2], [x - 1, y + 1]][d]; // 2x2 굴착기가 내놓는 칸
// 컨베이어가 시작하는 칸에서 앞으로 a, 옆으로 b 만큼 간 자리의 왼쪽 위 칸
const rect = (o, d, m, a, b, s) => { const X = [], Y = []; for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) { X.push(o[0] + DX[d] * (a + i) - DY[d] * m * (b + j)); Y.push(o[1] + DY[d] * (a + i) + DX[d] * m * (b + j)); } return [Math.min(...X), Math.min(...Y)]; };
export const Kick = {
  // 한 자리의 배치. m은 둘째 전기 용광로를 둘 쪽(1 또는 -1), more는 첫 안내에서 굴착기를 하나 더 놓을 자리(비워 둔다)
  kickAt(x, y, d, m) { const o = outOf(x, y, d), at = (t, a, b, q = d) => [t, ...rect(o, d, m, a, b, BUILD[t].s), q]; return { fix: [at('wind', 1, -3), at('pole', 2, -1), ['miner', x, y, d], at('furnace', 5, -1), at('furnace', 3, 2)], belt: [0, 1, 2, 3, 4].map(i => at('belt', i, 0)), arm: at('arm', 3, 1, (d + (m > 0 ? 1 : 3)) % 4), more: at('miner', 0, 1, (d + (m > 0 ? 3 : 1)) % 4) }; },
  // 본부에 가장 가까운 철광석에서 알맞은 자리를 찾아 무너진 설비를 놓는다
  kickoff() {
    const P = this.patches().filter(p => p.k === 'iron_ore').sort((a, b) => Math.hypot((a.x0 + a.x1) / 2 - C, (a.y0 + a.y1) / 2 - C) - Math.hypot((b.x0 + b.x1) / 2 - C, (b.y0 + b.y1) / 2 - C)).slice(0, 2); let best = null, bv = 1e9;
    for (const p of P) { for (let y = p.y0; y < p.y1 - 1; y++) for (let x = p.x0; x < p.x1 - 1; x++) { const u = this.oreUnder(x, y); if (!u || u.n < 4 || u.k !== 'iron_ore') continue; for (let d = 0; d < 4; d++) for (const m of [1, -1]) { const L = this.kickAt(x, y, d, m), A = [...L.fix, ...L.belt, L.arm, L.more]; let v = 0, ok = (this.oreUnder(L.more[1], L.more[2])?.n || 0) > 2;
      for (const [t, i, j] of A) { if (this.check(t, i, j)) { ok = false; break; } const s = BUILD[t].s / 2, h = Math.hypot(i + s - C, j + s - C); if (h < 5.5 || t === 'wind' && Math.max(Math.abs(i + 1 - C), Math.abs(j + 1 - C)) < 9.5) { ok = false; break; } /* 풍력 발전소가 본부의 전기 범위에 들면 본부 쪽에만 이어진다 */ v += h * .1; if (t !== 'miner' && t !== 'belt') v += (this.oreUnder(i, j, t)?.n || 0) * .5; } if (ok && v < bv) { bv = v; best = L; } } } if (best) break; }
    if (!best) return false; const w = best.fix.map(([t, x, y, d]) => this.add('wreck' + BUILD[t].s, x, y, d, { was: t }).id); this.kick = { t0: this.tick, i: 0, L: best, w, f: [] }; this.dirty = true; this.rev++; return true; },
  kickT() { return this.kick ? this.tick - this.kick.t0 : 0; },
  // 글이 바뀌는 네 대목. 끝났으면 4
  kickStage() { const k = this.kick, t = this.kickT(); return !k || k.end ? 4 : t < KICK.belt ? 0 : t < KICK.arm ? 1 : t < KICK.both ? 2 : 3; },
  // 놓을 것의 차례: 무너진 설비 다섯, 컨베이어 다섯 칸, 로봇팔
  stepKick(all) {
    const k = this.kick; if (!k || k.end) return; const N = k.L.fix.length, M = N + k.L.belt.length, due = i => i < N ? KICK.fix + i * KICK.gap : i < M ? KICK.belt + (i - N) * 5 : KICK.arm;
    while (k.i <= M && (all || this.kickT() >= due(k.i))) { const i = k.i++, [t, x, y, d] = i < N ? k.L.fix[i] : i < M ? k.L.belt[i - N] : k.L.arm; if (i < N) { const e = this.ents.get(k.w[i]); if (!e || !e.was) continue; this.remove(e.id, true, true); } if (this.check(t, x, y)) continue;
      const e = this.add(t, x, y, d); if (t === 'miner') e.ore = this.oreUnder(x, y); if (t === 'belt') e.items = [200, 130, 60].map(p => ({ k: 'iron_ore', p, o: p, f: -1 })); /* 줄에 남아 있던 광석. 바로 두 곳에 들어가는 모습이 보인다 */ if (t === 'furnace') { this.setRecipe(e.id, 'iron'); k.f.push(e.id); } this.dirty = true; this.rev++; this.events.push({ t: 'kick', x: x + BUILD[t].s / 2, y: y + BUILD[t].s / 2, s: BUILD[t].s, b: i < N }); }
    if (all || this.kickT() >= KICK.end) k.end = 1; },
};
