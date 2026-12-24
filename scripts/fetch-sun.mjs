// Sun data for every city in data/cities.json. Runs on GitHub (workflow "Sun data"), not at build time.
//
// 1. Daily solar energy on the ground since 1984, from NASA POWER (parameter ALLSKY_SFC_SW_DWN, kWh per m2 per day).
//    Saved as public/data/sun/<city>.json: { start, v } where v holds tenths of a kWh/m2, one number per day, -1 = no data.
//    The first run takes everything; later runs only refresh the last 150 days (NASA revises recent days).
// 2. Yearly and monthly output of 1 kW of panels from PVGIS (European Commission, Joint Research Centre):
//    upright (90 degrees, flat on a railing) and tilted (30 degrees), facing the equator, east and west.
//    Saved once per city in data/pv.json.
// Several cities are asked at the same time, and what has arrived is saved even if some fail.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const cities = JSON.parse(readFileSync('data/cities.json', 'utf8')).cities;
const DIR = 'public/data/sun';
const START = '1984-01-01';
const DAY = 86400000;
mkdirSync(DIR, { recursive: true });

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

async function sun(city) {
  const file = `${DIR}/${city.id}.json`;
  const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
  const t0 = Date.parse(START);
  const from = old ? Math.max(t0, t0 + (old.v.length - 150) * DAY) : t0;
  const to = Date.now() - 2 * DAY;
  const url = `https://power.larc.nasa.gov/api/temporal/daily/point?parameters=ALLSKY_SFC_SW_DWN&community=RE&longitude=${city.lon}&latitude=${city.lat}&start=${compact(iso(from))}&end=${compact(iso(to))}&format=JSON`;
  const days = (await getJson(url)).properties.parameter.ALLSKY_SFC_SW_DWN;
  const v = old ? old.v.slice() : [];
  for (const [key, x] of Object.entries(days)) {
    const i = Math.round((Date.parse(`${key.slice(0, 4)}-${key.slice(4, 6)}-${key.slice(6, 8)}`) - t0) / DAY);
    v[i] = x < 0 ? -1 : Math.round(x * 10);
  }
  for (let i = 0; i < v.length; i++) if (v[i] === undefined) v[i] = -1;
  while (v.length && v.at(-1) === -1) v.pop();
  writeFileSync(file, `{"id":"${city.id}","start":"${START}","v":[${v.join(',')}]}\n`);
  return iso(t0 + (v.length - 1) * DAY);
}

async function panel(city, angle, facing) {
  const aspect = facing === 'east' ? -90 : facing === 'west' ? 90 : city.lat < 0 ? 180 : 0;
  const url = `https://re.jrc.ec.europa.eu/api/v5_3/PVcalc?lat=${city.lat}&lon=${city.lon}&peakpower=1&loss=14&angle=${angle}&aspect=${aspect}&outputformat=json`;
  const j = await getJson(url, 3);
  return {
    year: Math.round(j.outputs.totals.fixed.E_y),
    months: j.outputs.monthly.fixed.map((m) => Math.round(m.E_m)),
    db: j.inputs.meteo_data.radiation_db,
    years: `${j.inputs.meteo_data.year_min}-${j.inputs.meteo_data.year_max}`,
  };
}

const pvFile = 'data/pv.json';
const pv = existsSync(pvFile) ? JSON.parse(readFileSync(pvFile, 'utf8')) : { cities: {} };
pv.note = 'Output in kWh of 1 kW of panels, 14% system loss, no shade. upright = 90 degrees, tilted = 30 degrees, facing the equator; East and West = facing that way. Source: PVGIS 5.3, European Commission.';

async function panels(city) {
  const p = pv.cities[city.id] ?? {};
  if (!p.upright) { const r = await panel(city, 90); p.upright = r.year; p.uprightMonths = r.months; p.db = r.db; p.years = r.years; }
  if (!p.tilted) { const r = await panel(city, 30); p.tilted = r.year; p.tiltedMonths = r.months; }
  if (!p.uprightEast) p.uprightEast = (await panel(city, 90, 'east')).year;
  if (!p.uprightWest) p.uprightWest = (await panel(city, 90, 'west')).year;
  if (!p.tiltedEast) p.tiltedEast = (await panel(city, 30, 'east')).year;
  if (!p.tiltedWest) p.tiltedWest = (await panel(city, 30, 'west')).year;
  pv.cities[city.id] = p;
}

const save = () => {
  const sorted = Object.fromEntries(cities.filter((c) => pv.cities[c.id]).map((c) => [c.id, pv.cities[c.id]]));
  writeFileSync(pvFile, `{\n"note": ${JSON.stringify(pv.note)},\n"cities": {\n${Object.entries(sorted).map(([k, v]) => `"${k}": ${JSON.stringify(v)}`).join(',\n')}\n}\n}\n`);
};
const t0 = Date.now();
const tooLate = () => Date.now() - t0 > 35 * 60000; // stop asking after 35 minutes, so that the rest is still saved
const queue = [...cities];
await Promise.all(Array.from({ length: 5 }, async () => {
  while (queue.length && !tooLate()) {
    const city = queue.shift();
    try { await panels(city); save(); } catch (e) { problems.push(`${city.id} (panels): ${e.message}`); }
    try { const last = await sun(city); console.log(`${city.id}: sun data to ${last}, 1 kW upright ${pv.cities[city.id]?.upright} kWh, tilted ${pv.cities[city.id]?.tilted} kWh a year (${Math.round((Date.now() - t0) / 1000)} s)`); }
    catch (e) { problems.push(`${city.id} (sun): ${e.message}`); }
  }
}));
for (const c of queue) problems.push(`${c.id}: no time left, next run`);
save();
for (const p of problems) console.log(`::warning title=Sun data::${p}`);
console.log(`${cities.length} cities, ${problems.length} problems`);
if (problems.length >= cities.length * 2) process.exit(1);
