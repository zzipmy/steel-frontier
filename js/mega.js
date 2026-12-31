// 대규모 공장을 만든다. 성능 검증(bench.mjs)과 화면 점검에서 함께 쓴다. n = 생산 칸 수
import { Sim, W, H, ORES } from './sim.js'; import { BUILD, RECIPES, TECHS } from './data.js';
export function mega(n = 300, opt = {}) {
  const s = new (opt.Sim || Sim)(7, opt.diff || 'hard'); s.ore.fill(0); s.amt.fill(0); s.land.fill(0); s._pt = null; s.finds = []; if (!opt.nests) s.nests = []; s.makeFlow(); for (const b in BUILD) if (b !== 'hub' && !BUILD[b].junk) s.builds.add(b); for (const r in RECIPES) s.recipes.add(r); for (const t in TECHS) s.applyTech(t, true); s.over = true; const cost = {}; for (const k in s.stock) s.stock[k] = 1e7;
  const F = (x, y, k, w = 3) => { for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { s.ore[(y + j) * W + x + i] = k; s.amt[(y + j) * W + x + i] = 1e6; } }, P = (t, x, y, d = 0, r) => { const q = s.place(t, x, y, d); if (q.id && r) s.setRecipe(q.id, r); return q.id && s.ents.get(q.id); };
  // 한 칸(22x10): 굴착기 2 -> 고속 벨트 -> 초고압 용광로 2 -> 로봇팔 -> 벨트 -> 조립기 2 -> 로봇팔 -> 순환 벨트와 적재함
  const cols = Math.floor(Math.sqrt(n * 10 / 22)) || 1, w = cols * 22, rows = Math.ceil(n / cols), x0 = Math.max(4, 256 - (w >> 1)), y0 = Math.max(4, 256 - rows * 5); let made = 0;
  for (let i = 0; i < n; i++) { const x = x0 + (i % cols) * 22, y = y0 + (i / cols | 0) * 10; if (Math.abs(x + 11 - 256) < 26 && Math.abs(y + 5 - 256) < 18 || x + 22 > W - 4 || y + 10 > H - 4) continue; made++; const cu = i % 2, big = i % 3 === 0;
    F(x, y, cu ? 2 : 1); if (big) { P('miner2', x, y, 1); P('belt2', x + 3, y + 1, 1); } else { P('miner', x, y + 1, 1); P('belt2', x + 2, y + 1, 1); P('belt2', x + 3, y + 1, 1); } for (let k = 4; k < 8; k++) P('belt2', x + k, y + 1, 1); P('furnace2', x + 8, y + 1, 0, cu ? 'copper' : 'iron'); P('arm_fast', x + 10, y + 1, 1); for (let k = 11; k < 15; k++) P(i % 4 ? 'belt2' : 'belt3', x + k, y + 1, 1); P('asm2', x + 15, y, 0, cu ? 'wire' : 'bolt'); P('arm', x + 18, y + 1, 1); const L = P('chest', x + 19, y + 1); P('arm', x + 19, y + 2, 2);
    for (let k = 0; k < 18; k++) { P('belt', x + 1 + k, y + 4, 1); P('belt', x + 2 + k, y + 6, 3); } P('belt', x + 19, y + 4, 2); P('belt', x + 19, y + 5, 2); P('belt', x + 1, y + 6, 0); P('belt', x + 1, y + 5, 0); for (let k = 2; k < 18; k += 2) { P('arm', x + k, y + 5, k % 4 ? 2 : 0); }
    for (let k = 1; k < 19; k += 2) { const e = s.at(x + k, y + 4), g = s.at(x + k, y + 6); e?.items.push({ k: 'bolt', p: 0, o: 0, f: 3 }); g?.items.push({ k: 'wire', p: 0, o: 0, f: 1 }); }
    P('pole', x + 10, y + 3); P('pole', x + 5, y + 3); P('pole', x + 18, y + 3); P('wind', x, y + 7); P('solar', x + 3, y + 7); P('gen', x + 6, y + 7).inv.coal = 6; P('chem', x + 9, y + 7, 0, 'refine'); for (let k = 12; k < 16; k++) P('pipe', x + k, y + 8); P('tank', x + 16, y + 7); P(i % 2 ? 'batt' : 'scrub', x + 20, y + 7); P('lab', x + 20, y + 3); }
  s.rebuild(); for (const m of s.nets) m.free = 1e6; return { s, made };
}
export function siege(s, foes = 200) { // 본부 둘레 방어선과 사방에서 몰려오는 무리
  const c = 256; for (let a = 0; a < 40; a++) { const r = 20, x = Math.round(c + Math.cos(a / 40 * 6.283) * r), y = Math.round(c + Math.sin(a / 40 * 6.283) * r), id = s.place(a % 4 === 3 ? 'arc' : a % 8 === 1 ? 'repair' : 'turret', x, y).id; const e = s.ents.get(id); if (e?.type === 'turret') e.inv = { ammo2: 1e6 }; if (a % 4 === 0) s.place('pole2', x + 2, y + 1); }
  for (let a = 0; a < 190; a++) s.place('wall', Math.round(c + Math.cos(a / 190 * 6.283) * 25), Math.round(c + Math.sin(a / 190 * 6.283) * 25)); s.rebuild(); for (const m of s.nets) m.free = 1e6; topup(s, foes);
}
export function topup(s, n) { const K = ['scout', 'scout', 'ram', 'spit', 'siege']; while (s.foes.length < n) { const a = s.rand() * 6.283, r = 32 + s.rand() * 25; s.spawn(K[s.nextId % 5], 256 + Math.cos(a) * r, 256 + Math.sin(a) * r); } }
