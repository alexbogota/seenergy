// Checks the built site in dist/ before it goes online:
// title, description and one h1 on every page, alt texts, internal links and #anchors, no leftovers from writing.
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
const DIST = 'dist';
const pages = [];
(function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') && pages.push(p); } })(DIST);
const urlOf = (p) => '/' + p.slice(DIST.length + 1).replace(/index\.html$/, '').replace(/\.html$/, '');
const ids = new Map(), htmls = new Map();
for (const p of pages) { const h = readFileSync(p, 'utf8'); htmls.set(p, h); ids.set(urlOf(p), new Set([...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))); }
const errors = [], titles = new Map(), descs = new Map();
const linked = new Set(['/']);
for (const [p, h] of htmls) {
  const u = urlOf(p);
  if (u.startsWith('/go/')) continue;
  const title = h.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
  const desc = h.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '';
  if (title.length < 5) errors.push(`${u}: no title`);
  if (desc.length < 50) errors.push(`${u}: description missing or short`);
  if (titles.has(title)) errors.push(`${u}: same title as ${titles.get(title)}`); titles.set(title, u);
  if (descs.has(desc)) errors.push(`${u}: same description as ${descs.get(desc)}`); descs.set(desc, u);
  if ((h.match(/<h1[\s>]/g) || []).length !== 1) errors.push(`${u}: needs exactly one h1`);
  for (const m of h.matchAll(/<img\b[^>]*>/g)) if (!/\salt="[^"]*"/.test(m[0])) errors.push(`${u}: img without alt`);
  const text = h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ');
  for (const [re, what] of [[/\bundefined\b/, 'undefined'], [/\bNaN\b/, 'NaN'], [/\[object Object\]/, 'object'], [/\*\*[^*]+\*\*/, 'markdown stars'], [/\]\(\/?[a-z]/, 'markdown link'], [/lorem ipsum|\bTODO\b|\bFIXME\b/, 'leftover']]) if (re.test(text)) errors.push(`${u}: "${what}" in the text`);
  for (const m of h.matchAll(/<a\b[^>]*\shref="([^"]+)"/g)) {
    const href = m[1];
    if (/^(https?:|mailto:|tel:)/.test(href)) continue;
    const [path, hash] = href.split('#');
    const target = path === '' ? u : path;
    if (!ids.has(target) && !existsSync(join(DIST, target))) { errors.push(`${u}: broken link ${href}`); continue; }
    if (target.startsWith('/') && !target.endsWith('/') && ids.has(`${target}/`)) errors.push(`${u}: link without the last slash ${href}`);
    linked.add(target);
    if (hash && ids.has(target) && !ids.get(target).has(hash)) errors.push(`${u}: missing anchor ${href}`);
  }
}
// Search engines: once the site is open, a page is either in the sitemap or carries "noindex". Nothing in between.
const listed = new Set([...readFileSync(join(DIST, 'sitemap-0.xml'), 'utf8').matchAll(/<loc>https:\/\/seenergy\.com([^<]*)<\/loc>/g)].map((m) => m[1]));
const isClosed = (h) => /<meta name="robots" content="noindex/.test(h);
const siteOpen = !isClosed(htmls.get(join(DIST, 'index.html')));
let open = 0;
for (const [p, h] of htmls) {
  const u = urlOf(p);
  if (!isClosed(h)) open++;
  if (siteOpen && isClosed(h) && listed.has(u)) errors.push(`${u}: in the sitemap, but closed with noindex`);
  if (!isClosed(h) && !listed.has(u)) errors.push(`${u}: open to search engines, but not in the sitemap`);
}
for (const u of ids.keys()) if (!linked.has(u) && u !== '/404' && !u.startsWith('/go/')) errors.push(`${u}: no page links here`);
console.log(`${pages.length} pages checked, ${open} of them open to search engines`);
if (errors.length) { console.error([...new Set(errors)].join('\n')); process.exit(1); }
console.log('OK');
