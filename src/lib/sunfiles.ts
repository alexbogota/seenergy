// Sun records at build time (in the browser: loadSun in sun.ts).
import { existsSync, readFileSync } from 'node:fs';
import { join, type SunFile } from './sun';
const cache = new Map<string, SunFile | null>();
export function readSun(id: string): SunFile | null {
  if (!cache.has(id)) {
    const p = `public/data/sun/${id}.json`, q = `public/data/sun/now/${id}.json`;
    const a: SunFile | null = existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null;
    cache.set(id, a && existsSync(q) ? join(a, JSON.parse(readFileSync(q, 'utf8'))) : a);
  }
  return cache.get(id)!;
}
