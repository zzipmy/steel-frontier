// 설계도 보관함: 고른 영역에 이름을 붙여 두고 다른 지도에서도 놓는다. 화면과 무관한 부분만 둔다
import { condable } from './sim.js'; import { BUILD, ITEMS, RECIPES } from './data.js';
export const MAXP = 40, MAXS = 40;
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
// 다른 사람이 준 코드일 수 있으므로 아는 값만 골라 담는다
export function clean(p) {
  if (!p || !Array.isArray(p.l) || !int(p.w, 1, MAXS) || !int(p.h, 1, MAXS)) return null; const l = [], used = new Set();
  for (const o of p.l.slice(0, MAXS * MAXS)) {
    const b = Object.hasOwn(BUILD, o?.type) && BUILD[o.type]; if (!b || b.fixed || b.junk || !int(o.x, 0, p.w - b.s) || !int(o.y, 0, p.h - b.s)) continue; const c = []; for (let j = 0; j < b.s; j++) for (let i = 0; i < b.s; i++) c.push((o.y + j) * 64 + o.x + i); if (c.some(k => used.has(k))) continue; c.forEach(k => used.add(k));
    const q = { type: o.type, x: o.x, y: o.y, dir: int(o.dir, 0, 3) ? o.dir : 0 }; if (Object.hasOwn(RECIPES, o.recipe) && RECIPES[o.recipe].by === b.by) q.recipe = o.recipe; if (Object.hasOwn(ITEMS, o.flt) && !ITEMS[o.flt].fl) q.flt = o.flt; if (int(o.fdir, 0, 3)) q.fdir = o.fdir; if (int(o.pri, -1, 3)) q.pri = o.pri; if (int(o.bm, 1, 2)) q.bm = o.bm; if (int(o.lim, 1, 1e5)) q.lim = o.lim; if (['station', 'dport'].includes(o.type) && ['load', 'drop'].includes(o.sm)) q.sm = o.sm; if (o.cond && condable(o.type) && Object.hasOwn(ITEMS, o.cond.k) && ['<', '>'].includes(o.cond.op) && int(o.cond.n, 1, 1e6)) { q.cond = { k: o.cond.k, op: o.cond.op, n: o.cond.n }; const B = o.cond.b; if (B && Object.hasOwn(ITEMS, B.k) && ['<', '>'].includes(B.op) && int(B.n, 1, 1e6)) { q.cond.j = o.cond.j === 'or' ? 'or' : 'and'; q.cond.b = { k: B.k, op: B.op, n: B.n }; } }
    if (Array.isArray(o.mods)) { const m = o.mods.filter(k => Object.hasOwn(ITEMS, k) && ITEMS[k].mod).slice(0, b.slots || 0); if (m.length) q.mods = m; } l.push(q);
  }
  if (!l.length) return null; return { id: /^[a-z0-9]{4,20}$/.test(p.id) ? p.id : newId(), n: String(p.n || '이름 없는 설계도').slice(0, 24), at: Number.isFinite(p.at) ? p.at : 0, w: p.w, h: p.h, l };
}
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
// 빈 가장자리를 잘라 낸다
export function trim(bp) { let x0 = 99, y0 = 99, x1 = 0, y1 = 0; for (const o of bp.l) { const s = BUILD[o.type].s; x0 = Math.min(x0, o.x); y0 = Math.min(y0, o.y); x1 = Math.max(x1, o.x + s); y1 = Math.max(y1, o.y + s); } return { w: x1 - x0, h: y1 - y0, l: bp.l.map(o => ({ ...structuredClone(o), x: o.x - x0, y: o.y - y0 })) }; }
// 처음 이름: 만드는 물건에서 따온다
export function autoName(bp, L) { const c = {}; for (const o of bp.l) if (o.recipe) c[o.recipe] = (c[o.recipe] || 0) + 1; const t = Object.keys(c).sort((a, b) => c[b] - c[a]).slice(0, 2).map(r => RECIPES[r].n).join(', '), base = (t || BUILD[bp.l[0].type].n) + ' 줄'; let n = base, i = 2; while (L.some(p => p.n === n)) n = `${base} ${i++}`; return n.slice(0, 24); }
// 두 기기의 보관함을 합친다. 같은 설계도는 나중에 고친 쪽, 지운 것은 지운 시각이 더 늦으면 지운다
export function merge(a, b) { const del = { ...(a.del || {}) }; for (const k in b.del || {}) del[k] = Math.max(del[k] || 0, b.del[k]); const m = new Map(); for (const p of [...(a.l || []), ...(b.l || [])]) { const o = m.get(p.id); if (!o || p.at > o.at) m.set(p.id, p); } return { l: [...m.values()].filter(p => !(del[p.id] >= p.at)).sort((x, y) => y.at - x.at).slice(0, MAXP), del: Object.fromEntries(Object.entries(del).sort((x, y) => y[1] - x[1]).slice(0, 100)) }; }
const COL = { logi: '#8fa0a6', prod: '#d98a52', power: '#e0c25a', fluid: '#5fb0b8', def: '#c9695a' };
export function thumb(bp, size = 96) { const c = document.createElement('canvas'), k = Math.max(1, Math.floor(size * 2 / Math.max(bp.w, bp.h))), ox = size - bp.w * k / 2, oy = size - bp.h * k / 2; c.width = c.height = size * 2; const g = c.getContext('2d'); g.fillStyle = '#1b2022'; g.fillRect(0, 0, size * 2, size * 2); const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  for (const o of bp.l) { const b = BUILD[o.type], s = b.s * k, x = ox + o.x * k, y = oy + o.y * k; g.fillStyle = COL[b.cat] || '#8fa0a6'; g.globalAlpha = b.k === 'belt' ? .55 : 1; g.fillRect(x + .5, y + .5, s - 1, s - 1); g.globalAlpha = 1; if (b.rot && k > 5) { const cx = x + s / 2, cy = y + s / 2, r = k * .3; g.fillStyle = '#1b2022'; g.beginPath(); g.moveTo(cx + DX[o.dir] * r, cy + DY[o.dir] * r); g.lineTo(cx - DX[o.dir] * r * .6 + DY[o.dir] * r, cy - DY[o.dir] * r * .6 - DX[o.dir] * r); g.lineTo(cx - DX[o.dir] * r * .6 - DY[o.dir] * r, cy - DY[o.dir] * r * .6 + DX[o.dir] * r); g.fill(); } } return c.toDataURL(); }
