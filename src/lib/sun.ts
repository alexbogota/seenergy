// Drawing a sun from daily sunlight records. Used at build time and in the browser.
import type { Lang } from './i18n';
export interface SunFile { id: string; start: string; v: number[] } // v: tenths of kWh per m2 per day, -1 = no data
export const DAY = 86400000;
export const dayIndex = (file: { start: string }, iso: string) => Math.round((Date.parse(iso) - Date.parse(file.start)) / DAY);
export const isoAt = (file: { start: string }, i: number) => new Date(Date.parse(file.start) + i * DAY).toISOString().slice(0, 10);

/** The finished years and the current one are two files. This puts them together. */
export function join(a: SunFile, b: SunFile): SunFile {
  const at = dayIndex(a, b.start), v = a.v.slice(0, at);
  while (v.length < at) v.push(-1);
  return { id: a.id, start: a.start, v: v.concat(b.v) };
}
/** In the browser: all days of one city. */
export async function loadSun(id: string): Promise<SunFile> {
  const get = async (p: string): Promise<SunFile> => { const r = await fetch(p); if (!r.ok) throw new Error(`${p}: ${r.status}`); return r.json(); };
  const [a, b] = await Promise.all([get(`/data/sun/${id}.json`), get(`/data/sun/now/${id}.json`)]);
  return join(a, b);
}

/** Values (kWh/m2) from index i0 for n days. Missing days become null. */
export const slice = (file: SunFile, i0: number, n: number): (number | null)[] =>
  Array.from({ length: n }, (_, k) => { const x = file.v[i0 + k]; return x === undefined || x < 0 ? null : x / 10; });

export const mean = (a: (number | null)[]) => { const b = a.filter((x): x is number => x !== null); return b.reduce((s, x) => s + x, 0) / (b.length || 1); };

/** Average the values into groups (for example 7 days per ray). */
export function group(values: (number | null)[], size: number): (number | null)[] {
  const out: (number | null)[] = [];
  for (let i = 0; i < values.length; i += size) { const part = values.slice(i, i + size).filter((x): x is number => x !== null); out.push(part.length ? part.reduce((a, b) => a + b, 0) / part.length : null); }
  return out;
}

const f = (x: number) => Math.round(x * 100) / 100;

/** Geometry shared by all suns: centre 380, inner circle 112, 28 units for 1 kWh/m2. */
export const GEO = { cx: 380, cy: 380, r0: 112, k: 28, fill: 0.97, tip: 1 };

/** viewBox that fits the rays, so a winter side does not leave a hole on the page. */
export function fitBox(values: (number | null)[], o = GEO, pad = 6) {
  let x0 = o.cx - o.r0, x1 = o.cx + o.r0, y0 = o.cy - o.r0, y1 = o.cy + o.r0;
  values.forEach((v, i) => {
    if (v === null) return;
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / values.length, r = o.r0 + v * o.k, x = o.cx + r * Math.cos(a), y = o.cy + r * Math.sin(a);
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  });
  return `${f(x0 - pad)} ${f(y0 - pad)} ${f(x1 - x0 + 2 * pad)} ${f(y1 - y0 + 2 * pad)}`;
}

/** One path of tapered rays. Ray 0 points up, then clockwise. r0: inner radius, k: length of 1 kWh/m2, fill: share of the slot at the root. */
export function raysPath(values: (number | null)[], o: { cx: number; cy: number; r0: number; k: number; fill?: number; tip?: number }) {
  const n = values.length;
  const slot = (2 * Math.PI) / n;
  let d = '';
  values.forEach((v, i) => {
    if (v === null) return;
    const a = -Math.PI / 2 + i * slot;
    const r1 = o.r0 + v * o.k;
    const w0 = (slot * o.r0 * (o.fill ?? 0.9)) / 2;
    const w1 = w0 * (o.tip ?? 0.55);
    const c = Math.cos(a), s = Math.sin(a);
    const p = (r: number, w: number) => `${f(o.cx + r * c - w * s)} ${f(o.cy + r * s + w * c)}`;
    d += `M${p(o.r0, -w0)}L${p(r1, -w1)}L${p(r1, w1)}L${p(o.r0, w0)}Z`;
  });
  return d;
}

/** Hairline version: one line per ray, for tattoo, embroidery and engraving. */
export function linesPath(values: (number | null)[], o: { cx: number; cy: number; r0: number; k: number }) {
  const n = values.length;
  let d = '';
  values.forEach((v, i) => {
    if (v === null) return;
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const r1 = o.r0 + v * o.k;
    d += `M${f(o.cx + o.r0 * Math.cos(a))} ${f(o.cy + o.r0 * Math.sin(a))}L${f(o.cx + r1 * Math.cos(a))} ${f(o.cy + r1 * Math.sin(a))}`;
  });
  return d;
}

const loc = (lang: Lang) => (lang === 'de' ? 'de-DE' : 'en-US');
export const longDate = (iso: string, lang: Lang = 'en') => new Date(`${iso}T12:00:00Z`).toLocaleDateString(loc(lang), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const shortDate = (iso: string, lang: Lang = 'en') => new Date(`${iso}T12:00:00Z`).toLocaleDateString(loc(lang), { day: 'numeric', month: 'long', timeZone: 'UTC' });
