// Household electricity prices in Europe, from Eurostat (dataset nrg_pc_204): homes that use 2,500 to 4,999 kWh a year,
// all taxes included, in the money of the country. Writes data/prices-europe.json. Runs in the workflow "Sun data".
// Eurostat publishes twice a year (around May and November). If the answer looks odd, the old file stays.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const FILE = 'data/prices-europe.json';
const q = new URLSearchParams({ format: 'JSON', lang: 'EN', product: '6000', nrg_cons: 'KWH2500-4999', unit: 'KWH', tax: 'I_TAX', currency: 'NAC', sinceTimePeriod: `${new Date().getUTCFullYear() - 2}-S1` });
const url = `https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nrg_pc_204?${q}`;
const res = await fetch(url, { signal: AbortSignal.timeout(60000), headers: { 'user-agent': 'seenergy.com data script' } });
if (!res.ok) { console.log(`::warning title=Prices::Eurostat answered ${res.status} ${(await res.text()).slice(0, 200)}`); process.exit(0); }
const d = await res.json();
const geo = d.dimension.geo.category.index, time = d.dimension.time.category.index, nt = Object.keys(time).length;
const times = Object.entries(time).sort((a, b) => b[1] - a[1]); // newest first
const prices = {};
for (const [g, gi] of Object.entries(geo)) {
  if (g.length !== 2) continue; // totals such as EU27_2020
  for (const [t, ti] of times) {
    const v = d.value[gi * nt + ti];
    if (v > 0) { prices[g === 'EL' ? 'GR' : g === 'UK' ? 'GB' : g] = { v: Math.round(v * 10000) / 10000, t }; break; }
  }
}
const n = Object.keys(prices).length;
if (n < 25 || !(prices.DE?.v > 0.1 && prices.DE.v < 1)) { console.log(`::warning title=Prices::Only ${n} countries, file not changed`); process.exit(0); }
const old = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')).prices : {};
if (JSON.stringify(old) === JSON.stringify(prices)) { console.log('No new prices.'); process.exit(0); }
const lines = Object.entries(prices).sort().map(([k, x]) => `    "${k}": ${JSON.stringify(x)}`).join(',\n');
writeFileSync(FILE, `{
  "note": "Household electricity price per kWh with all taxes, homes using 2,500 to 4,999 kWh a year, in the money of the country. v = price, t = half-year (S1 = January to June). Written by scripts/fetch-prices.mjs.",
  "source": "https://ec.europa.eu/eurostat/databrowser/view/nrg_pc_204/default/table",
  "checked": "${new Date().toISOString().slice(0, 10)}",
  "prices": {\n${lines}\n  }\n}\n`);
console.log(`${n} countries: ${Object.entries(prices).map(([k, x]) => `${k} ${x.v} (${x.t})`).join(', ')}`);
