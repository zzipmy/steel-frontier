// 1.13에서 더한 균수의 변종과 정예: 터지기, 나뉘기, 고치기, 북돋우기. 수치와 이름은 data.js의 ENEMY에 있다. sim.js가 Sim에 붙인다
import { BUILD, ENEMY } from './data.js';
export const NOBLE = { hp: 2.2, dmg: 1.5, size: 1.5, r: 6 }; // 정예: 둘레 6칸의 적이 20% 빨라진다
export const foeName = f => (f.el === 2 ? '정예 ' : '') + ENEMY[f.t].n;
export const Breed = {
  // 정예로 만든다
  ennoble(f) { f.el = 2; f.hp = Math.round(f.hp * NOBLE.hp); f.mh = f.hp; f.dm = +((f.dm || ENEMY[f.t].dmg) * NOBLE.dmg).toFixed(1); return f; },
  // 치유종은 1초마다 둘레의 적을 고치고, 정예는 둘레의 적을 빠르게 한다
  aura(f, E) { const T = this.tick; if ((T + f.id) % 20) return; const R = E.heal ? 5.5 : NOBLE.r; let n = 0; for (const o of this.prey()) { if (o === f || o.df || o.hp <= 0 || Math.hypot(o.x - f.x, o.y - f.y) > R) continue; if (f.el === 2) o.ral = T + 24; if (E.heal && o.t !== 'mend') { /* 저희끼리는 고치지 못한다: 둘만 남으면 끝나지 않는다 */ const m = o.mh || ENEMY[o.t].hp; if (o.hp < m) { o.hp = Math.min(m, o.hp + m * E.heal * (o.t === 'queen' ? .25 : 1)); n = 1; } } } if (n) f.hl = T; },
  // 폭발종: at = 닿아서 터짐(건물과 기체가 다친다). 총에 맞아 터지면 곁의 적이 다친다
  pop(f, at) {
    const E = ENEMY[f.t], R = E.boom, D = f.dm || E.dmg; if (f.bx) return; f.bx = 1; this.events.push({ t: 'blast', x: f.x, y: f.y, s: .9, p: 1 });
    if (!at) { const d = (f.mh || E.hp) * 1.2; for (const o of [...this.prey()]) if (o !== f && !o.df && o.hp > 0 && Math.hypot(o.x - f.x, o.y - f.y) < R) this.hit(o, d); return; }
    f.hp = 0; for (const m of this.mechs()) if (Math.hypot(m.x - f.x, m.y - f.y) < R + .8) this.mechHurt(D, null, m); const L = new Set(); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (i * i + j * j < R * R) { const e = this.at(Math.floor(f.x) + i, Math.floor(f.y) + j); if (e) L.add(e); } for (const e of L) if (e.hp > 0 && BUILD[e.type]) this.damage(e, D); },
  // 쓰러질 때 생기는 일
  lastAct(f) {
    const E = ENEMY[f.t]; if (E.boom) return this.pop(f); if (!E.kids) return; const G = this.guards.includes(f), hp = Math.max(1, Math.round((f.mh || E.hp) * .12));
    for (let i = 0; i < E.kids; i++) { const a = i * 2.1 + f.id, o = { id: this.nextId++, t: 'dart', x: f.x + Math.cos(a) * .9, y: f.y + Math.sin(a) * .9, hp, mh: hp, cd: 8, a: f.a, sk: 0, bn: this.tick }; if (f.dm) o.dm = +(f.dm * .4).toFixed(1); if (f.hz) o.hz = 1; if (f.sv) o.sv = f.sv; if (G) { o.hm = f.hm; this.guards.push(o); } else this.foes.push(o); } this._pk = -1; },
};
