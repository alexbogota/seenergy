// Quick look at the text files before a build: lengths of the fields that search engines and lists show.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
const files = [];
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : p.endsWith('.mdx') && files.push(p); } };
walk('src/content/pages'); walk('src/content/de');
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
console.log(`${files.length} content files, ${bad} remarks`);
