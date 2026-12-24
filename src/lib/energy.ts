// The arithmetic used on every page and in every tool. The public explanation is /how-we-calculate/: change both together.
export const SQUARE = 10; // one square on the site = 10 watt-hours
export const USABLE = 0.85; // share of a power station's label capacity that reaches the outlet
export const OVERHEAD = 10; // watts a power station uses for itself while its AC outlets are on

export const hours = (wh: number, watts: number, ac = true) => (wh * USABLE) / (watts + (ac ? OVERHEAD : 0));
export const needWh = (watts: number, h: number, ac = true) => ((watts + (ac ? OVERHEAD : 0)) * h) / USABLE;

/** Hours in words, always rounded down: a battery page should not promise more than the arithmetic. */
export function fmtHours(h: number): string {
  if (!isFinite(h) || h <= 0) return '0';
  if (h < 0.95) return `${Math.max(5, Math.floor((h * 60) / 5) * 5)} min`;
  if (h < 10) { const x = Math.max(1, Math.floor(h * 2 + 0.05) / 2); return `${x} ${x === 1 ? 'hour' : 'hours'}`; }
  if (h < 48) return `${Math.floor(h + 0.05)} hours`;
  const d = Math.floor((h / 24) * 2 + 0.02) / 2;
  return `${d} days`;
}
export const fmtWh = (wh: number) => (wh >= 10000 ? `${(wh / 1000).toLocaleString('en-US', { maximumFractionDigits: 1 })} kWh` : `${Math.round(wh).toLocaleString('en-US')} Wh`);
export const fmtNum = (n: number, d = 0) => n.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: 0 });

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
