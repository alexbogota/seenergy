// The sun on a panel, step by step. Used by calc-panels.mjs and calc-storage.mjs. The method is described in calc-panels.mjs.
export const RATIO = 0.78, DAY = 86400000;
export const CLEAR = 0.72, GRAY = 0.18; // clearness while the sun is out and while it is hidden
const ALBEDO = 0.2, SUN = 1.361, rad = Math.PI / 180;

export function geometry(lat, n) {
  const g = (2 * Math.PI * (n - 1)) / 365.2422;
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const ecc = 1.00011 + 0.034221 * Math.cos(g) + 0.00128 * Math.sin(g) + 0.000719 * Math.cos(2 * g) + 0.000077 * Math.sin(2 * g);
  const f = lat * rad;
  const ws = Math.acos(Math.min(1, Math.max(-1, -Math.tan(f) * Math.tan(dec))));
  const h0 = (24 / Math.PI) * SUN * ecc * (Math.cos(f) * Math.cos(dec) * Math.sin(ws) + ws * Math.sin(f) * Math.sin(dec));
  return { f, dec, ecc, ws, h0 };
}

// Factors that depend only on the day of the year and the panel: worked out once.
export function steps(lat, geo, tilt, az) {
  const { f, dec, ecc, ws } = geo;
  const b = tilt * rad, y = (lat < 0 && az === 0 ? 180 : az) * rad;
  const a1 = 0.409 + 0.5016 * Math.sin(ws - Math.PI / 3), b1 = 0.6609 - 0.4767 * Math.sin(ws - Math.PI / 3);
  const den = Math.sin(ws) - ws * Math.cos(ws);
  const out = [];
  for (let t = 0; t < 48; t++) {
    const w = ((t + 0.5) / 2 - 12) * 15 * rad;
    if (Math.abs(w) >= ws) continue;
    const rd = (Math.PI / 48) * ((Math.cos(w) - Math.cos(ws)) / den);
    const cz = Math.cos(f) * Math.cos(dec) * Math.cos(w) + Math.sin(f) * Math.sin(dec);
    const ci = Math.sin(dec) * Math.sin(f) * Math.cos(b) - Math.sin(dec) * Math.cos(f) * Math.sin(b) * Math.cos(y) + Math.cos(dec) * Math.cos(f) * Math.cos(b) * Math.cos(w)
      + Math.cos(dec) * Math.sin(f) * Math.sin(b) * Math.cos(y) * Math.cos(w) + Math.cos(dec) * Math.sin(b) * Math.sin(y) * Math.sin(w);
    const iam = ci > 0.02 ? Math.max(0, 1 - 0.05 * (1 / ci - 1)) : 0;
    out.push({ t, rd, rt: rd * (a1 + b1 * Math.cos(w)), i0: (SUN * ecc * Math.max(0, cz)) / 2, rb: (Math.max(0, ci) / Math.max(cz, 0.087)) * iam });
  }
  return { out, sky: (1 + Math.cos(b)) / 2, ground: (ALBEDO * (1 - Math.cos(b))) / 2, s3: Math.sin(b / 2) ** 3 };
}

const diffuse = (k, ws) => (ws <= 81.4 * rad
  ? k < 0.715 ? 1 - 0.2727 * k + 2.4495 * k ** 2 - 11.9514 * k ** 3 + 9.3879 * k ** 4 : 0.143
  : k < 0.722 ? 1 + 0.2832 * k - 2.5557 * k ** 2 + 0.8448 * k ** 3 : 0.175);

export function onPanel(h, geo, p, step) {
  if (h <= 0 || geo.h0 <= 0.05) return Math.max(0, h) * p.sky;
  const k = Math.min(0.8, h / geo.h0), hd = h * Math.min(1, Math.max(0.1, diffuse(k, geo.ws)));
  let sum = 0;
  for (const s of p.out) {
    const i = s.rt * h, id = Math.min(i, s.rd * hd), ib = i - id;
    const ai = s.i0 > 0.005 ? Math.min(0.9, ib / s.i0) : 0, fr = i > 0 ? Math.sqrt(ib / i) : 0;
    const e = (ib + id * ai) * s.rb + id * (1 - ai) * p.sky * (1 + fr * p.s3) + i * p.ground;
    sum += e;
    if (step) step(e, s.t);
  }
  return sum;
}
