// Opens every source the site cites and looks for the fact we took from it.
// In a page: sources: - { t: "Name", u: "https://...", q: "words or number that must be on that page" }
// Also reads data/laws.json, data/stations.json and data/prices.json (fields url and q).
// Runs on GitHub (workflow "Check sources"), weekly and by hand. It never fails the site: it only reports.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const jobs = new Map(); // url -> { where:Set, q:Set }
const add = (url, where, q) => { const j = jobs.get(url) ?? { where: new Set(), q: new Set() }; j.where.add(where); for (const x of [q].flat()) if (x) j.q.add(x); jobs.set(url, j); };
(function walk(d) {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) { walk(p); continue; }
    if (!p.endsWith('.mdx') && !p.endsWith('.astro')) continue;
    const s = readFileSync(p, 'utf8');
    const where = p.replace(/^src\/(content\/)?pages\//, '').replace(/\.(mdx|astro)$/, '');
    for (const m of s.matchAll(/\{ t: "(?:[^"\\]|\\.)*", u: "([^"]+)"(.*?)\}/g)) add(m[1], where, m[2].match(/q: "([^"]+)"/)?.[1]);
    for (const m of s.matchAll(/(?:href=|\]\()"?(https?:\/\/[^"\s)]+)/g)) add(m[1], where);
  }
})('src');
for (const [f, key] of [['data/laws.json', 'states'], ['data/stations.json', 'stations'], ['data/extra-sources.json', 'sources']]) {
  if (existsSync(f)) for (const x of JSON.parse(readFileSync(f, 'utf8'))[key]) add(x.url, f, x.q);
}
const only = process.argv[2]; // part of an address or of a file name, to test a few
const wide = Number(process.argv[3]) || 120; // letters shown before and after the fact
// These sites turn robots away or need a real browser. They are listed for a look by hand, not as a problem.
const byHand = ['cdc.gov', 'foodsafety.gov', 'fsis.usda.gov', 'fda.gov', 'ftc.gov', 'eia.gov', 'iea.org', 'science.org', 'ifas.ufl.edu', 'leginfo.legislature.ca.gov', 'lis.virginia.gov', 'le.utah.gov', 'gesetze-im-internet.de', 'schleswig-holstein.de', 'galaxus.at', 'sec.cl', 'faa.gov'];
const refuses = (u) => byHand.some((h) => new URL(u).hostname.endsWith(h));
const named = { nbsp: ' ', amp: '&', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', bdquo: '„', ndash: '–', mdash: '—', shy: '', auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', szlig: 'ß', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ', agrave: 'à', egrave: 'è', ccedil: 'ç', iquest: '¿', iexcl: '¡', ordm: 'º', ordf: 'ª', deg: '°', middot: '·', laquo: '«', raquo: '»', hellip: '…', sect: '§', euro: '€', quot: '"', lt: '<', gt: '>' };
const decode = (s) => s.replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&([a-zA-Z]+);/g, (m, n) => named[n] ?? m).replace(/\u00ad/g, '').replace(/\u00a0/g, ' ');
const text = (html) => decode(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
const norm = (s) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ');
const rows = [];
const list = [...jobs].filter(([u, j]) => !only || u.includes(only) || [...j.where].some((w) => w.includes(only)));
const one = async ([url, j]) => {
  const r = { url, where: [...j.where].join(', '), status: '', title: '', found: [] };
  try {
    const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(45000), headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36', accept: 'text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8', 'accept-language': 'en-US,en;q=0.9' } });
    r.status = String(res.status);
    const buf = Buffer.from(await res.arrayBuffer());
    let t = '';
    if (buf.subarray(0, 5).toString() === '%PDF-') {
      const f = `/tmp/src-${Math.random().toString(36).slice(2)}.pdf`;
      writeFileSync(f, buf);
      try { t = execFileSync('pdftotext', ['-q', f, '-'], { maxBuffer: 1 << 28 }).toString(); r.title = '(PDF)'; } catch { r.title = '(PDF, not readable)'; }
      t = t.replace(/\s+/g, ' ');
    } else {
      const h = buf.toString('utf8');
      r.title = text(h.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '').trim().slice(0, 90);
      t = text(h);
    }
    const low = norm(t);
    for (const q of j.q) {
      const at = []; // up to three places, so one can see the number in its sentence
      for (let i = low.indexOf(norm(q)); i >= 0 && at.length < 4; i = low.indexOf(norm(q), i + 200)) at.push(`…${t.slice(Math.max(0, i - wide), i + q.length + wide + 40).trim()}…`);
      r.found.push(at.length ? `ok "${q}": ${at.join(' | ')}` : `NOT FOUND "${q}"`);
    }
  } catch (e) { r.status = `ERROR ${e.cause?.code ?? e.name}`; }
  rows.push(r);
};
const queue = [...list];
await Promise.all(Array.from({ length: 8 }, async () => { while (queue.length) await one(queue.shift()); }));
// One more try for sites that were busy or slow.
const again = rows.filter((r) => (r.status === '429' || r.status.startsWith('ERROR')) && !refuses(r.url));
if (again.length) {
  await new Promise((f) => setTimeout(f, 30000));
  for (const r of again) { rows.splice(rows.indexOf(r), 1); await one([r.url, jobs.get(r.url)]); await new Promise((f) => setTimeout(f, 4000)); }
}
rows.sort((a, b) => a.where.localeCompare(b.where));
let bad = 0;
const hand = [];
for (const r of rows) {
  const problem = r.status !== '200' || r.found.some((x) => x.startsWith('NOT'));
  if (problem && refuses(r.url)) { hand.push(r); continue; }
  if (problem) { bad++; console.log(`::warning title=Source::${r.status} ${r.url} (${r.where}) ${r.found.filter((x) => x.startsWith('NOT')).join('; ')}`); }
  console.log(`${r.status}\t${r.url}\t${r.title}\t${r.where}`);
  for (const f of r.found) console.log(`\t${f}`);
}
console.log(`\nNot readable for a robot, look by hand now and then:`);
for (const r of hand) console.log(`${r.status}\t${r.url}\t${r.where}\t${[...jobs.get(r.url).q].join('; ')}`);
console.log(`\n${rows.length} sources, ${bad} to look at, ${hand.length} only by hand`);
