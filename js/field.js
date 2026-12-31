// 1.5에서 더한 체계: 숲과 공해, 막힌 설비 찾기, 플레이 일지, 주간 도전. sim.js가 Sim에 붙인다
import { BUILD, ITEMS, POL, WOOD, TPS } from './data.js';
import { W, H, DX, DY, PW, kind, noise } from './sim.js';
const PC = POL.cell, isBelt = t => kind(t) === 'belt';
const r5 = v => Math.round(v * 1e5) / 1e5; // 저장했다 불러와도 똑같이 이어지도록 다섯 자리로 맞춘다
export const Field = {
  // ---- 숲: 공해 칸(8x8)마다 우거진 정도 wood와 싱싱한 정도 leaf가 있다. 씨앗에서 정해지므로 저장은 달라진 칸만 한다 ----
  plantWood() {
    const N = PW * PW, n = noise(this.seed + 311), c = PW / 2, w = this.wood = new Float32Array(N); this.leaf = new Float32Array(N).fill(1); this.grown = new Float32Array(N); this.wild0 = w.slice(); this.eaten = 0; if (this.region === 1) return; // 고원에는 숲이 없다
    for (let y = 0; y < PW; y++) for (let x = 0; x < PW; x++) { const v = n(x / 5.5, y / 5.5) * .7 + n(x / 2.2 + 40, y / 2.2) * .3, near = Math.min(1, Math.max(0, (Math.hypot(x - c, y - c) - 1.5) / 3)); let free = 0; for (let j = 1; j < PC; j += 2) for (let i = 1; i < PC; i += 2) if (!this.land[(y * PC + j) * W + x * PC + i]) free++; w[y * PW + x] = Math.max(0, Math.min(1, (v - .5) * 3.6)) * near * free / 16; } this.wild0 = w.slice(); },
  soil(k) { const S = this._soil ||= []; if (S[k] == null) { let f = 0; for (let b = 1; b < PC; b += 2) for (let a = 1; a < PC; a += 2) if (!this.land[((k / PW | 0) * PC + b) * W + k % PW * PC + a]) f++; S[k] = f / 16; } return S[k]; }, // 칸에서 나무를 심을 수 있는 땅의 비율
  woodAt(x, y) { return this.wood[(y / PC | 0) * PW + (x / PC | 0)]; },
  stepWood() { // 2초마다: 숲이 공해를 빨아들이고, 짙은 공해에는 시들고, 맑아지면 천천히 살아난다
    const p = this.pol, w = this.wood, l = this.leaf, N = w.length; let sum = 0; for (let i = 0; i < N; i++) { if (!w[i]) continue; const v = p[i], a = v * WOOD.soak * w[i] * l[i]; if (a) { p[i] = v - a; sum += a; } const o = l[i], q = v > WOOD.hurt ? o - (v - WOOD.hurt) * WOOD.wilt : v < WOOD.hurt * .7 && o < 1 ? o + WOOD.heal : o; if (q !== o) { l[i] = r5(Math.max(.05, Math.min(1, q))); if ((l[i] * 6 | 0) !== (o * 6 | 0)) this.rev++; } }
    this.eaten = sum * 30; for (const e of this.nurses || []) if (!e.brk) { const c = this.pcell(e), x = c % PW, y = c / PW | 0, R = WOOD.range; let todo = 0; for (let j = Math.max(0, y - R); j <= Math.min(PW - 1, y + R); j++) for (let i = Math.max(0, x - R); i <= Math.min(PW - 1, x + R); i++) { if (Math.hypot(i - x, j - y) > R + .3) continue; const k = j * PW + i, cap = WOOD.max * this.soil(k); if (l[k] < 1) { l[k] = r5(Math.min(1, l[k] + WOOD.nurse)); todo++; } if (w[k] < cap) { const o = w[k]; this.grown[k] = r5(this.grown[k] + Math.min(WOOD.plant, cap - o + 1e-4)); w[k] = this.wild0[k] + this.grown[k]; todo++; if ((w[k] * 6 | 0) !== (o * 6 | 0)) this.rev++; } } e.busy = todo > 0; e.st = todo ? 'run' : 'grown'; } },
  woodNear(e) { const c = this.pcell(e), x = c % PW, y = c / PW | 0, R = WOOD.range; let n = 0, w = 0, l = 0, a = 0; for (let j = Math.max(0, y - R); j <= Math.min(PW - 1, y + R); j++) for (let i = Math.max(0, x - R); i <= Math.min(PW - 1, x + R); i++) { const k = j * PW + i; if (Math.hypot(i - x, j - y) > R + .3 || !this.soil(k)) continue; n++; w += this.wood[k]; l += this.wood[k] * this.leaf[k]; a += this.pol[k] * WOOD.soak * this.wood[k] * this.leaf[k] * 30; } return [n, n ? w / n : 0, w ? l / w : 1, a]; }, // 묘목장 둘레: 칸 수, 우거짐, 싱싱함, 분당 흡수
  // 달라진 칸만 [칸, 싱싱함, 심은 양]으로 적는다
  packWood() { const o = []; for (let i = 0; i < this.wood.length; i++) if (this.wood[i] && this.leaf[i] < 1 || this.grown[i]) o.push(i, r5(this.leaf[i]), r5(this.grown[i])); return o; },
  unpackWood(d) { for (let i = 0; i < (d || []).length; i += 3) { const k = d[i]; this.leaf[k] = d[i + 1]; this.grown[k] = d[i + 2]; this.wood[k] = this.wild0[k] + this.grown[k]; } },

  // ---- 막힌 설비: 완성품이 가득 찼는데 바로 옆 컨베이어로 꺼내 줄 로봇팔이 없다. 고칠 수 있으면 로봇팔 자리를 돌려준다 ----
  noArm(e) {
    if (!e || kind(e.type) !== 'craft' || e.brk || e.was || !Object.keys(e.outv || {}).some(k => e.outv[k] > 0 && !ITEMS[k].fl)) return null; const s = BUILD[e.type].s, side = []; for (let d = 0; d < 4; d++) for (let i = 0; i < s; i++) side.push([d === 1 ? e.x + s : d === 3 ? e.x - 1 : e.x + i, d === 2 ? e.y + s : d === 0 ? e.y - 1 : e.y + i, d]);
    let best = null; for (const [x, y, d] of side) { const n = this.at(x, y); if (!n) continue; if (kind(n.type) === 'arm') { if (n.dir === d) return null; continue; } if (!isBelt(n.type) || n.dir !== d) continue; const t = this.at(x + DX[d], y + DY[d]); if (!t || !(isBelt(t.type) && t.dir !== (d + 2) % 4 || this.takes(t, d))) continue; if ([1, 3].some(k => { const f = (d + k) % 4; return this.fedAt(x, y, f); })) continue; /* 옆에서 들어오는 줄이 있으면 그 줄은 건드리지 않는다 */ best ||= { id: e.id, x, y, dir: d, belt: n.id }; }
    return best; },
  fedAt(x, y, d) { const a = this.at(x - DX[d], y - DY[d]), b = this.at(x - DX[d] * 2, y - DY[d] * 2), arm = (n, r) => n && kind(n.type) === 'arm' && !n.was && n.dir === d && BUILD[n.type].reach1 === r; return this.sends(a, x, y, d) || arm(a, 1) || arm(b, 2); }, // (x,y)로 d 방향으로 물건을 넣는 이웃이 있는가. 로봇팔도 센다
  stuck() { for (const e of this.others || []) { const q = this.noArm(e); if (q) return q; } return null; },
  // 컨베이어 첫 칸을 로봇팔로 바꾼다. 되돌리기용으로 지운 컨베이어를 함께 돌려준다
  armFix(q) { const b = this.ents.get(q.belt), k = this.afford('arm'); if (!b) return { err: '컨베이어가 없습니다' }; if (k) return { err: '로봇팔을 지을 재료가 부족합니다' }; const removed = this.snap(b); this.remove(b.id); const r = this.place('arm', q.x, q.y, q.dir); if (r.err) { this.place(removed.type, removed.x, removed.y, removed.dir); return r; } return { id: r.id, removed }; },

  // ---- 플레이 일지: 목표, 첫 공격, 멈춰 있던 때를 스스로 적는다. 다음 조정의 근거이자 플레이어의 기록 ----
  newDiary() { return { from: this.total?.() || 0, g: {}, q: [], c: [], m: {}, lv: this.level, sig: '', at: this.total?.() || 0 }; },
  stepDiary() {
    const D = this.diary ||= this.newDiary(), t = this.total(); while (D.lv < this.level) D.g[++D.lv] = t; if (this.wave && !D.a) D.a = t; if (this.cnt.nest && !D.n) D.n = t; for (const k in this.trait) if (!D.c.some(c => c[1] === k)) D.c.push([t, k]);
    const s = [this.nextId, this.level, this.techs.size, this.tech, Object.values(this.given).reduce((a, b) => a + b, 0), this.hand.length > 0].join(); if (s !== D.sig) { D.sig = s; if (t - D.at >= WOOD.idle * 60 * TPS) { D.q.push([D.at, t - D.at]); if (D.q.length > 40) D.q.splice(D.q.indexOf(D.q.reduce((a, b) => b[1] < a[1] ? b : a)), 1); } D.at = t; } },
  noteGame(id, ok) { const D = this.diary ||= this.newDiary(), m = D.m[id] ||= [0, 0]; m[ok ? 0 : 1]++; },
};
