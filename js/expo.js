// 미리 돌려 둔 큰 연습 공장을 연다. 압축을 풀 수 없는 브라우저에서는 그 자리에서 새로 짓는다
import { Sim } from './sim.js'; let raw = null;
export async function text() { if (raw) return raw; const { default: b } = await import('./expodata.js'); const u = Uint8Array.from(atob(b), c => c.charCodeAt(0)); return raw = await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); }
export async function expo() { try { return Sim.load(JSON.parse(await text())); } catch { const { practice } = await import('./demo.js'), s = practice(5); for (let i = 0; i < 400; i++) s.step(); return s; } }
