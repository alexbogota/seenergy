// The arithmetic used on every page and in every tool. The public explanation is /how-we-calculate/: change both together.
import { nf, type Lang } from './i18n';
export const SQUARE = 10; // one square on the site = 10 watt-hours
export const USABLE = 0.85; // share of a power station's label capacity that reaches the outlet
export const OVERHEAD = 10; // watts a power station uses for itself while its AC outlets are on

export const hours = (wh: number, watts: number, ac = true) => (wh * USABLE) / (watts + (ac ? OVERHEAD : 0));
export const needWh = (watts: number, h: number, ac = true) => ((watts + (ac ? OVERHEAD : 0)) * h) / USABLE;

/** Hours in words, always rounded down: a battery page should not promise more than the arithmetic. */
export function fmtHours(h: number, lang: Lang = 'en'): string {
  const w = { en: ['min', 'hour', 'hours', 'days'], de: ['Min.', 'Stunde', 'Stunden', 'Tage'], es: ['min', 'hora', 'horas', 'días'] }[lang];
  const n = (x: number) => (lang === 'en' ? String(x) : String(x).replace('.', ','));
  if (!isFinite(h) || h <= 0) return '0';
  if (h < 0.95) return `${Math.max(5, Math.floor((h * 60) / 5) * 5)} ${w[0]}`;
  if (h < 10) { const x = Math.max(1, Math.floor(h * 2 + 0.05) / 2); return `${n(x)} ${x === 1 ? w[1] : w[2]}`; }
  if (h < 48) return `${Math.floor(h + 0.05)} ${w[2]}`;
  const d = Math.floor((h / 24) * 2 + 0.02) / 2;
  return `${n(d)} ${w[3]}`;
}
export const fmtWh = (wh: number, lang: Lang = 'en') => (wh >= 10000 ? `${nf(wh / 1000, 1, lang)} kWh` : `${nf(Math.round(wh), 0, lang)} Wh`);
export const fmtNum = nf;

/** SVG path of n squares, filled from the bottom row up, left to right. The last square is cut to the remaining fraction. */
export function squares(n: number, cols = 10, size = 12, gap = 2) {
  const pitch = size + gap;
  const full = Math.floor(n + 1e-6);
  const rest = n - full;
  const count = full + (rest > 0.04 ? 1 : 0);
  const rows = Math.max(1, Math.ceil(count / cols));
  const height = rows * pitch - gap;
  let d = '';
  for (let i = 0; i < count; i++) {
    const x = (i % cols) * pitch;
    const y = height - size - Math.floor(i / cols) * pitch;
    const w = i < full ? size : Math.max(2, Math.round(size * rest * 10) / 10);
    d += `M${x} ${y}h${w}v${size}h-${w}z`;
  }
  return { d, width: cols * pitch - gap, height, rows, count };
}

// Share of its solar output a home uses itself, by our simulation of a home with 2,500 kWh a year (scripts/calc-storage.mjs, data/storage.json).
// [kWh a year after the inverter, percent]. Upright panels spread their output more evenly over the year, so a home uses more of it.
// A home that needs four times as much behaves like this one with a quarter of the panels.
const UPRIGHT: [number, number][] = [[0, 98], [140, 93], [280, 85], [420, 76], [560, 67], [800, 64.5], [900, 60], [1100, 50.5], [1300, 47], [1600, 43.2], [1900, 39.5], [6000, 17]];
const TILTED: [number, number][] = [[0, 98], [140, 91], [280, 82], [420, 73], [560, 65], [730, 60], [830, 58], [920, 56.6], [1200, 51.8], [1400, 46.8], [1650, 43.5], [2000, 39], [2200, 37], [3000, 30], [6000, 18]];
export function ownShare(kwh: number, upright: boolean, use = 2500) {
  const S = upright ? UPRIGHT : TILTED, x = Math.min(5999, (Math.max(0, kwh) * 2500) / use), i = S.findIndex(([k]) => k > x) - 1, [a, p] = S[i], [b, q] = S[i + 1];
  return (p + ((q - p) * (x - a)) / (b - a)) / 100;
}
