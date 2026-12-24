// What 1 kW of solar panels makes in each city, worked out from the daily sunlight records in public/data/sun/.
// Writes data/pv.json. Runs in the workflow "Sun data" after fetch-sun.mjs, and by hand: node scripts/calc-panels.mjs
//
// Method (textbook: Duffie and Beckman, Solar Engineering of Thermal Processes):
// 1. For every day: clearness = sunlight at the ground / sunlight above the atmosphere. From it, the diffuse share (Erbs, daily form).
// 2. Spread the day over half-hour steps (Collares-Pereira and Rabl for the total, Liu and Jordan for the diffuse part).
// 3. Turn each step onto the panel (HDKR sky model, ground reflects 20%), with less light getting in at flat angles.
// 4. Output = light on the panel x 0.78. The missing 22% are heat, cables, inverter, dirt and uneven cells.
// Averages over the last 20 finished years: one kind of satellite record, and close to today's sunlight.
//
// Checked on December 24, 2026 against PVWatts 8.5 (National Laboratory of the Rockies, 14% losses), kWh a year from 1 kW:
// New York tilted 1312, upright 831; Phoenix tilted 1791, upright 1066. Ours: 1257, 865, 1841, 1111, so -4% to +4%.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const cities = JSON.parse(readFileSync('data/cities.json', 'utf8')).cities;
const YEARS = 20, RATIO = 0.78, ALBEDO = 0.2, SUN = 1.361, rad = Math.PI / 180;
const DAY = 86400000;
const planes = { upright: [90, 0], uprightEast: [90, -90], uprightWest: [90, 90], tilted: [30, 0], tiltedEast: [30, -90], tiltedWest: [30, 90] };

function geometry(lat, n) {
  const g = (2 * Math.PI * (n - 1)) / 365.2422;
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const ecc = 1.00011 + 0.034221 * Math.cos(g) + 0.00128 * Math.sin(g) + 0.000719 * Math.cos(2 * g) + 0.000077 * Math.sin(2 * g);
  const f = lat * rad;
  const ws = Math.acos(Math.min(1, Math.max(-1, -Math.tan(f) * Math.tan(dec))));
  const h0 = (24 / Math.PI) * SUN * ecc * (Math.cos(f) * Math.cos(dec) * Math.sin(ws) + ws * Math.sin(f) * Math.sin(dec));
  return { f, dec, ecc, ws, h0 };
}

// Factors that depend only on the day of the year and the panel: worked out once.
function steps(lat, geo, tilt, az) {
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
    out.push({ rd, rt: rd * (a1 + b1 * Math.cos(w)), i0: (SUN * ecc * Math.max(0, cz)) / 2, rb: (Math.max(0, ci) / Math.max(cz, 0.087)) * iam });
  }
  return { out, sky: (1 + Math.cos(b)) / 2, ground: (ALBEDO * (1 - Math.cos(b))) / 2, s3: Math.sin(b / 2) ** 3 };
}

// Countries where the inverter of a plug-in kit may send only so much into the outlet (watts).
const LIMIT = { DE: 800, AT: 800, GB: 800, CH: 600 }, SIZES = [800, 1000, 1200, 1400, 1600, 1800, 2000];
const CLEAR = 0.72, GRAY = 0.18; // clearness while the sun is out and while it is hidden

const diffuse = (k, ws) => (ws <= 81.4 * rad
  ? k < 0.715 ? 1 - 0.2727 * k + 2.4495 * k ** 2 - 11.9514 * k ** 3 + 9.3879 * k ** 4 : 0.143
  : k < 0.722 ? 1 + 0.2832 * k - 2.5557 * k ** 2 + 0.8448 * k ** 3 : 0.175);

function onPanel(h, geo, p, step) {
  if (h <= 0 || geo.h0 <= 0.05) return Math.max(0, h) * p.sky;
  const k = Math.min(0.8, h / geo.h0), hd = h * Math.min(1, Math.max(0.1, diffuse(k, geo.ws)));
  let sum = 0;
  for (const s of p.out) {
    const i = s.rt * h, id = Math.min(i, s.rd * hd), ib = i - id;
    const ai = s.i0 > 0.005 ? Math.min(0.9, ib / s.i0) : 0, fr = i > 0 ? Math.sqrt(ib / i) : 0;
    const e = (ib + id * ai) * s.rb + id * (1 - ai) * p.sky * (1 + fr * p.s3) + i * p.ground;
    sum += e;
    if (step) step(e);
  }
  return sum;
}

// What a small inverter cuts off depends on the moments of full sun, not on the average of the day. So a day is taken
// apart into sunny and gray moments that add up to the sunlight on record, and only then the limit is applied.
function cutDay(h, geo, p, max, out) {
  if (h <= 0 || geo.h0 <= 0.05) return;
  const k = h / geo.h0, f = Math.min(1, Math.max(0, (k - GRAY) / (CLEAR - GRAY)));
  for (const [part, kk] of [[f, Math.max(k, CLEAR)], [1 - f, Math.min(k, GRAY)]]) {
    if (part <= 0) continue;
    onPanel(kk * geo.h0, geo, p, (e) => { out.all += part * e; SIZES.forEach((w, j) => { out.kept[j] += part * Math.min(e, max / (w * 2 * RATIO)); }); }); // half an hour: power = energy x 2
  }
}

const result = {}, clip = {};
for (const c of cities) {
  const file = `public/data/sun/${c.id}.json`;
  if (!existsSync(file)) { console.log(`${c.id}: no sun data yet`); continue; }
  const sun = JSON.parse(readFileSync(file, 'utf8')); // the finished years; the current one does not count here
  const t0 = Date.parse(sun.start);
  const last = new Date(t0 + (sun.v.length - 1) * DAY);
  const endYear = last.getUTCMonth() === 11 && last.getUTCDate() === 31 ? last.getUTCFullYear() : last.getUTCFullYear() - 1;
  const geo = Array.from({ length: 367 }, (_, n) => geometry(c.lat, Math.max(1, n)));
  const r = {};
  for (const [name, [tilt, az]] of Object.entries(planes)) {
    const st = geo.map((g) => steps(c.lat, g, tilt, az));
    const sum = Array(12).fill(0), cnt = Array(12).fill(0);
    const max = az !== 90 && LIMIT[c.country], cut = { all: 0, kept: SIZES.map(() => 0) };
    for (let i = 0; i < sun.v.length; i++) {
      if (sun.v[i] < 0) continue;
      const d = new Date(t0 + i * DAY), y = d.getUTCFullYear();
      if (y > endYear) break;
      if (y <= endYear - YEARS) continue;
      const n = Math.round((Date.UTC(y, d.getUTCMonth(), d.getUTCDate()) - Date.UTC(y, 0, 1)) / DAY) + 1;
      sum[d.getUTCMonth()] += onPanel(sun.v[i] / 10, geo[n], st[n]); cnt[d.getUTCMonth()]++;
      if (max) cutDay(sun.v[i] / 10, geo[n], st[n], max, cut);
    }
    if (max) (clip[c.id] ??= {})[name] = cut.kept.map((x) => Math.round((x / cut.all) * 1000) / 1000);
    const days = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    const months = sum.map((s, m) => (s / cnt[m]) * days[m] * RATIO);
    r[name] = Math.round(months.reduce((a, b) => a + b, 0));
    if (az === 0) r[`${name}Months`] = months.map((m) => Math.round(m));
  }
  r.years = `${endYear - YEARS + 1}-${endYear}`;
  result[c.id] = r;
}
const note = 'kWh a year (and by month) from 1 kW of panels without shade, worked out from NASA POWER daily sunlight by scripts/calc-panels.mjs. upright = 90 degrees, tilted = 30 degrees, facing the equator; East and West = facing that way.';
writeFileSync('data/pv.json', `{\n"note": ${JSON.stringify(note)},\n"cities": {\n${Object.entries(result).map(([k, v]) => `"${k}": ${JSON.stringify(v)}`).join(',\n')}\n}\n}\n`);
const clipNote = 'Share of the yearly output that gets through an inverter of 800 W (Switzerland: 600 W) when more panels hang on it. sizes = watts of panel. Our estimate, see cutDay in scripts/calc-panels.mjs.';
writeFileSync('data/clip.json', `{\n"note": ${JSON.stringify(clipNote)},\n"limits": ${JSON.stringify(LIMIT)},\n"sizes": ${JSON.stringify(SIZES)},\n"cities": {\n${Object.entries(clip).map(([k, v]) => `"${k}": ${JSON.stringify(v)}`).join(',\n')}\n}\n}\n`);
for (const id of ['new-york', 'phoenix', 'los-angeles', 'seattle', 'miami', 'london', 'berlin', 'sydney']) if (result[id]) console.log(id.padEnd(12), ...Object.keys(planes).map((p) => `${p} ${result[id][p]}`));
console.log(`${Object.keys(result).length} cities`);
