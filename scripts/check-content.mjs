// Quick look at the text files before a build: lengths of the fields that search engines and lists show.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
const files = [];
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : p.endsWith('.mdx') && files.push(p); } };
walk('src/content/pages'); walk('src/content/de'); walk('src/content/es');
let bad = 0;
const say = (m) => { bad++; console.log(m); };
for (const f of files) {
  const s = readFileSync(f, 'utf8');
  const get = (k) => (s.match(new RegExp(`^${k}: (.*)$`, 'm'))?.[1] ?? '').replace(/^"|"$/g, '');
  const len = (k, min, max) => { const n = get(k).length; if (n && (n < min || n > max)) say(`${f}: ${k} has ${n} characters (${min} to ${max})`); };
  len('description', 70, 175); len('line', 20, 150); len('seo', 20, 72); len('title', 10, 80);
  if (!get('description')) say(`${f}: no description`);
  if (/[—–]/.test(s.replace(/https?:\S+/g, ''))) say(`${f}: long dash in the text`);
}
// The number of cities and countries is written out in a few texts: it has to match the data.
const { cities } = JSON.parse(readFileSync('data/cities.json', 'utf8')), n = cities.length, lands = new Set(cities.map((c) => c.country)).size;
const all = []; (function deep(d) { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? deep(p) : /\.(mdx|astro|ts)$/.test(p) && all.push(p); } })('src');
for (const f of all) for (const m of readFileSync(f, 'utf8').matchAll(/\b(\d{2,3}) (cities|Städten?|ciudades)\b(?: (?:in|de) (\d+) (?:countries|Ländern|países))?/g)) {
  if (Number(m[1]) > 150 && Number(m[1]) !== n) say(`${f}: "${m[0]}", but there are ${n}`);
  if (m[3] && Number(m[3]) !== lands) say(`${f}: "${m[0]}", but there are ${lands} countries`);
}
console.log(`${files.length} content files, ${bad} remarks`);
