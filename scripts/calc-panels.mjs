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
import { RATIO, DAY, CLEAR, GRAY, geometry, steps, onPanel } from './panel-model.mjs';

const cities = JSON.parse(readFileSync('data/cities.json', 'utf8')).cities;
const YEARS = 20;
const planes = { upright: [90, 0], uprightEast: [90, -90], uprightWest: [90, 90], tilted: [30, 0], tiltedEast: [30, -90], tiltedWest: [30, 90] };

// Countries where the inverter of a plug-in kit may send only so much into the outlet (watts).
const LIMIT = { DE: 800, AT: 800, GB: 800, ES: 800, CH: 600 }, SIZES = [800, 1000, 1200, 1400, 1600, 1800, 2000];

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
