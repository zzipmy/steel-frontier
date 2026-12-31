// 1.16: 저장 보관함. 작은 것은 전처럼 localStorage에 바로 쓰고, 넘치는 큰 공장은 압축해 IndexedDB에 둔다. 인터넷은 쓰지 않는다
// 같은 저장이 두 곳에 있으면 더 새것(at)을 쓴다. 화면과 관계없는 부분이라 시험에서 바로 부를 수 있다
const DB = 'steelfrontier', ST = 'kv', GAP = 60000; let db = null; const over = {}, last = {}, busy = {}, next = {};
const gz = async t => globalThis.CompressionStream ? new Uint8Array(await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()) : t, un = async b => typeof b === 'string' ? b : new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); // 보관함에는 글자로 바꾸지 않고 압축한 그대로 둔다
export async function zip(t) { const b = await gz(t); if (typeof b === 'string') return t; let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return 'gz:' + btoa(s); }
export async function unzip(t) { if (!t.startsWith('gz:')) return t; return un(Uint8Array.from(atob(t.slice(3)), c => c.charCodeAt(0))); }
const ls = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } }, del(k) { try { localStorage.removeItem(k); } catch {} } };
const ask = (mode, f) => new Promise((ok, no) => { const t = db.transaction(ST, mode), r = f(t.objectStore(ST)); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); });
const atOf = t => { try { return JSON.parse(t).at || 0; } catch { return -1; } };
// 처음에 한 번. 보관함을 열고, localStorage보다 새것이 있으면 꺼내 둔다
export async function open() {
  try {
    db = await new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error); }); db.onclose = () => { db = null; }; db.onversionchange = () => { db.close(); db = null; };
    const keys = await ask('readonly', s => s.getAllKeys()); await Promise.all(keys.map(async k => { try { const r = await ask('readonly', s => s.get(k)); last[k] = Date.now(); const t = ls.get(k); if (r && r.at > (t ? atOf(t) : -1)) over[k] = await un(r.z); } catch {} }));
  } catch { db = null; }
  return !!db;
}
export const get = k => over[k] ?? ls.get(k);
async function push(k, txt, at) { if (!db) return false; next[k] = { txt, at }; if (busy[k]) return busy[k]; return busy[k] = (async () => { let ok = true; try { while (next[k]) { const n = next[k]; next[k] = null; const z = await gz(n.txt); await ask('readwrite', s => s.put({ z, at: n.at }, k)); } last[k] = Date.now(); } catch { ok = false; } busy[k] = null; return ok; })(); }
// 저장한다. 어느 곳에도 남기지 못하면 false. force가 아니면 보관함에는 1분에 한 번만 옮긴다
export function set(k, txt, at = Date.now(), force) {
  if (ls.set(k, txt)) { delete over[k]; if (db && (force || Date.now() - (last[k] || 0) > GAP)) { last[k] = Date.now(); push(k, txt, at); } return Promise.resolve(true); }
  over[k] = txt; return push(k, txt, at).then(ok => { if (ok && over[k] != null) ls.del(k); return ok; }); // 넘치면 보관함에 넣은 뒤에 옛것을 지운다
}
export function del(k) { delete over[k]; next[k] = null; ls.del(k); if (db) Promise.resolve(busy[k]).then(() => ask('readwrite', s => s.delete(k))).catch(() => {}); }
export const idle = () => Promise.all(Object.values(busy)); // 쓰던 것이 끝날 때까지

// ---------- 한 번에 옮기는 묶음: 저장 세 칸, 도전과제와 기록, 설정, 설계도 ----------
export const APP = 'steelfrontier';
export const bundle = async o => zip(JSON.stringify({ app: APP, v: 1, at: Date.now(), ...o }));
// 묶음이나 예전 코드(공장 하나)를 읽는다. 아니면 던진다
export async function parse(code) {
  let t = String(code).replace(/^\uFEFF/, '').trim(); if (!t) throw Error('불러올 코드나 파일이 비어 있습니다'); let d;
  try { if (t.startsWith('gz:')) t = await unzip('gz:' + t.slice(3).replace(/\s+/g, '')); else if (t[0] !== '{') t = decodeURIComponent(escape(atob(t.replace(/\s+/g, '')))); d = JSON.parse(t); } catch { throw Error('코드가 올바르지 않습니다. 처음부터 끝까지 모두 복사했는지 확인하세요'); }
  if (d?.app === APP && d.slots) return d; if (d?.ents && d.v) return { app: APP, v: 0, at: d.at || 0, one: t, slots: {} }; throw Error('이 게임의 저장이 아닙니다');
}
// 기록은 좋은 쪽만 남긴다. 나머지 설정은 가져온 것을 쓰되 그래픽은 이 기기의 것을 둔다
export function joinPref(cur, add = {}) { const o = { ...cur, ...add, gfx: cur.gfx }; for (const k of ['ach', 'scen']) { const m = { ...(cur[k] || {}) }; for (const i in add[k] || {}) m[i] = Math.min(m[i] ?? 9e15, add[k][i]); if (Object.keys(m).length) o[k] = m; } o.seen = [...new Set([...(cur.seen || []), ...(add.seen || [])])]; return o; }
