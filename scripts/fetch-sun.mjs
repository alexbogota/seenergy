// Sun data for every city in data/cities.json. Runs on GitHub (workflow "Sun data"), not at build time.
//
// Daily solar energy on the ground since 1984, from NASA POWER (parameter ALLSKY_SFC_SW_DWN, kWh per m2 per day).
// Two files for each city, so that a weekly update changes only a small one:
//   public/data/sun/<city>.json       all finished years, written once
//   public/data/sun/now/<city>.json   everything after them, refreshed every week (NASA revises recent days)
// Both: { start, v } where v holds tenths of a kWh/m2, one number per day, -1 = no data. In July the year before moves into the first file.
// What a panel makes is worked out from these files afterwards: scripts/calc-panels.mjs.
// Several cities are asked at the same time, and what has arrived is saved even if some fail.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const cities = JSON.parse(readFileSync('data/cities.json', 'utf8')).cities;
const DIR = 'public/data/sun';
const START = '1984-01-01';
const DAY = 86400000;
mkdirSync(`${DIR}/now`, { recursive: true });

const now = new Date();
const lastFull = now.getUTCFullYear() - (now.getUTCMonth() >= 6 ? 1 : 2); // a year is final half a year later
const NOW = `${lastFull + 1}-01-01`;
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const compact = (d) => d.replaceAll('-', '');
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const problems = [];

async function getJson(url, tries = 4) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(120000), headers: { 'user-agent': 'seenergy.com data script' } });
      if (!r.ok) throw new Error(`HTTP ${r.status} ${(await r.text()).slice(0, 160)}`);
      return await r.json();
    } catch (e) {
      if (i >= tries) throw e;
      await pause(5000 * i);
    }
  }
}

const read = (file) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null);
const write = (file, id, start, v) => writeFileSync(file, `{"id":"${id}","start":"${start}","v":[${v.join(',')}]}\n`);
const T0 = Date.parse(START), split = Math.round((Date.parse(NOW) - T0) / DAY); // number of days in the finished years

async function sun(city) {
  const file = `${DIR}/${city.id}.json`, recent = `${DIR}/now/${city.id}.json`;
  const old = read(file), young = read(recent);
  const v = old ? old.v.slice() : [];
  if (young) { const at = Math.round((Date.parse(young.start) - T0) / DAY); young.v.forEach((x, i) => { v[at + i] = x; }); }
  // New city: everything. Known city: the days after the finished years.
  const from = v.length >= split ? T0 + split * DAY : T0;
  const to = Date.now() - 2 * DAY;
  if (to > from) {
    const url = `https://power.larc.nasa.gov/api/temporal/daily/point?parameters=ALLSKY_SFC_SW_DWN&community=RE&longitude=${city.lon}&latitude=${city.lat}&start=${compact(iso(from))}&end=${compact(iso(to))}&format=JSON`;
    const days = (await getJson(url)).properties.parameter.ALLSKY_SFC_SW_DWN;
    for (const [key, x] of Object.entries(days)) {
      const i = Math.round((Date.parse(`${key.slice(0, 4)}-${key.slice(4, 6)}-${key.slice(6, 8)}`) - T0) / DAY);
      v[i] = x < 0 ? -1 : Math.round(x * 10);
    }
  }
  for (let i = 0; i < v.length; i++) if (v[i] === undefined) v[i] = -1;
  while (v.length && v.at(-1) === -1) v.pop();
  if (!old || old.v.length !== split) write(file, city.id, START, v.slice(0, split));
  write(recent, city.id, NOW, v.slice(split));
  return iso(T0 + (v.length - 1) * DAY);
}

const t0 = Date.now();
const tooLate = () => Date.now() - t0 > 35 * 60000; // stop asking after 35 minutes, so that the rest is still saved
const queue = [...cities];
await Promise.all(Array.from({ length: 5 }, async () => {
  while (queue.length && !tooLate()) {
    const city = queue.shift();
    try { const last = await sun(city); console.log(`${city.id}: ${last} (${Math.round((Date.now() - t0) / 1000)} s)`); }
    catch (e) { problems.push(`${city.id} (sun): ${e.message}`); }
  }
}));
for (const c of queue) problems.push(`${c.id}: no time left, next run`);
for (const p of problems) console.log(`::warning title=Sun data::${p}`);
console.log(`${cities.length} cities, ${problems.length} problems`);
if (problems.length >= cities.length / 2) process.exit(1);
