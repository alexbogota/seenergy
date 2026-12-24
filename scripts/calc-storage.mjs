// How much of its own solar power a home uses, without and with a small battery. For the German and the Spanish page about storage.
// Writes data/storage.json. By hand: node scripts/calc-storage.mjs (in the workflow "Sun data" after calc-panels.mjs)
//
// The home uses 2,500 kWh a year: 110 W around the clock, lamps, TV and computers by the time of day (a quarter of the rest is not
// smooth), and short peaks of 1,500 W from stove, kettle and washing machine. Every half hour of the last 20 finished years is
// worked through. In each one the sun is out for a part of the time and hidden for the rest, and the peaks fall on both.
// The battery sits between the panels and the inverter, so it also takes what the 800 W inverter would cut off.
import { readFileSync, writeFileSync } from 'node:fs';
import { RATIO, DAY, CLEAR, GRAY, geometry, steps, onPanel } from './panel-model.mjs';
const cities = JSON.parse(readFileSync('data/cities.json', 'utf8')).cities, pv = JSON.parse(readFileSync('data/pv.json', 'utf8')).cities;
const YEARS = 20, AC = 800, USE = 2500, BASE = 110, PEAK = 1500, SMOOTH = 0.4; // SMOOTH: share of the rest that has no peaks
const ETA = 0.9; // once when charging, once when discharging
const IDLE = 5; // watts the battery electronics take all day
const hourly = [0.62, 0.52, 0.48, 0.46, 0.47, 0.55, 0.8, 1, 1.05, 1.02, 1.02, 1.15, 1.28, 1.15, 1.02, 0.98, 1.05, 1.25, 1.5, 1.65, 1.55, 1.35, 1.1, 0.85];
const mean = hourly.reduce((a, b) => a + b, 0) / 24;
const rest = (USE * 1000) / 8766 - BASE; // watts on average
// per half hour: smooth load in watts and the share of time a peak is on
const load = Array.from({ length: 48 }, (_, t) => { const k = hourly[t >> 1] / mean; return { w: BASE + rest * SMOOTH * k, g: (rest * (1 - SMOOTH) * k) / PEAK }; });

function year(c, plane, watts, wh) {
  const sun = JSON.parse(readFileSync(`public/data/sun/${c.id}.json`, 'utf8')), t0 = Date.parse(sun.start), end = new Date(t0 + (sun.v.length - 1) * DAY).getUTCFullYear();
  const [tilt, az] = { upright: [90, 0], tilted: [30, 0], tiltedEast: [30, -90] }[plane];
  const geo = Array.from({ length: 367 }, (_, n) => geometry(c.lat, Math.max(1, n))), st = geo.map((g) => steps(c.lat, g, tilt, az));
  const kw = watts / 1000, out = { made: 0, plain: 0, stored: 0, used: 0 };
  let soc = 0;
  // the mix of sunny and gray moments gives a slightly different yearly sum than the main sum in pv.json: scale it
  let raw = 0;
  const days = [];
  for (let i = 0; i < sun.v.length; i++) {
    const d = new Date(t0 + i * DAY), y = d.getUTCFullYear();
    if (y <= end - YEARS) continue;
    const n = Math.round((Date.UTC(y, d.getUTCMonth(), d.getUTCDate()) - Date.UTC(y, 0, 1)) / DAY) + 1, h = Math.max(0, sun.v[i]) / 10, g = geo[n];
    const k = g.h0 > 0.05 ? h / g.h0 : 0, f = Math.min(1, Math.max(0, (k - GRAY) / (CLEAR - GRAY)));
    const a = Array(48).fill(0), b = Array(48).fill(0);
    if (g.h0 > 0.05 && h > 0) {
      onPanel(Math.max(k, CLEAR) * g.h0, g, st[n], (e, t) => { a[t] = e * 2 * RATIO * 1000 * kw; }); // watts while the sun is out
      onPanel(Math.min(k, GRAY) * g.h0, g, st[n], (e, t) => { b[t] = e * 2 * RATIO * 1000 * kw; }); // and while it is hidden
    }
    for (let t = 0; t < 48; t++) raw += (f * a[t] + (1 - f) * b[t]) / 2000;
    days.push({ f, a, b });
  }
  const fix = (pv[c.id][plane] * kw * YEARS) / raw;
  for (const { f, a, b } of days) for (let t = 0; t < 48; t++) {
    const L = load[t];
    for (const [ps, p0] of [[f, a[t] * fix], [1 - f, b[t] * fix]]) for (const [pl, w] of [[L.g, L.w + PEAK], [1 - L.g, L.w]]) {
      const h = (ps * pl) / 2; // hours this mix lasts
      if (h <= 0) continue;
      out.made += (p0 * h) / 1000;
      const direct = Math.min(p0, w, AC);
      out.plain += (direct * h) / 1000;
      if (!wh) continue;
      const over = p0 - direct, want = Math.min(w, AC) - direct;
      const inn = Math.min(over * h * ETA, wh - soc); soc += inn;
      const give = Math.min(want * h, soc * ETA); soc -= give / ETA;
      out.stored += give / 1000;
    }
    soc = Math.max(0, soc - (wh ? IDLE / 2 : 0));
  }
  for (const k of Object.keys(out)) out[k] /= YEARS;
  return { made: Math.round(out.made), plain: Math.round(out.plain), more: Math.round(out.stored) };
}
const res = {};
for (const id of ['berlin', 'hamburg', 'cologne', 'munich', 'freiburg', 'madrid', 'barcelona', 'valencia', 'seville', 'bilbao']) {
  const c = cities.find((x) => x.id === id); res[id] = {};
  for (const [plane, watts] of [['upright', 800], ['tilted', 800], ['upright', 2000], ['tilted', 2000], ['tiltedEast', 2000]]) for (const wh of [1800]) res[id][`${plane}-${watts}`] = year(c, plane, watts, wh);
}
writeFileSync('data/storage.json', `${JSON.stringify({ note: 'kWh a year in a home that uses 2,500 kWh. made = what the panels could give, plain = used at once through an 800 W inverter, more = what a battery with 1.8 usable kWh adds. Written by scripts/calc-storage.mjs.', use: USE, usable: 1800, cities: res }, null, 1)}\n`);
for (const [k, v] of Object.entries(res)) console.log(k, JSON.stringify(v));
