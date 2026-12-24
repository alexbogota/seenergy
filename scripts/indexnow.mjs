// Tells Bing and the other search engines that use IndexNow which pages are new or changed since the last upload.
// Only pages from the sitemap without "noindex" are named, so a closed page is never announced.
// It compares the text of every page with the last time (.indexnow/hashes.json, kept between runs by actions/cache).
// The key file public/<key>.txt is public on purpose: with it the search engines check that the message comes from this site.
// Google does not take part in IndexNow. It reads the sitemap by itself.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const SITE = 'https://seenergy.com';
const store = '.indexnow/hashes.json';
const dry = process.argv.includes('--dry'); // only count, send nothing
const keyFile = readdirSync('public').find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) { console.log('IndexNow: no key file in public/'); process.exit(0); }
const key = keyFile.slice(0, -4);
const urls = [...readFileSync('dist/sitemap-0.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const now = {};
for (const url of urls) {
  const html = readFileSync(`dist${url.slice(SITE.length)}index.html`, 'utf8');
  if (/<meta name="robots" content="noindex/.test(html)) continue;
  // Title, description and the page itself. Menus, footers and file names of styles may change without news for a reader.
  const head = [html.match(/<title>[^<]*<\/title>/)?.[0], html.match(/<meta name="description"[^>]*>/)?.[0]].join('');
  const main = (html.match(/<main[\s\S]*<\/main>/)?.[0] ?? html).replace(/\/_astro\/[^"' )]+/g, '').replace(/<script[\s\S]*?<\/script>/g, '');
  now[url] = createHash('sha1').update(head + main).digest('hex');
}
const before = existsSync(store) ? JSON.parse(readFileSync(store, 'utf8')) : {};
const changed = Object.keys(now).filter((u) => before[u] !== now[u]);
console.log(`IndexNow: ${Object.keys(now).length} open pages, ${changed.length} new or changed`);
if (dry || !changed.length) process.exit(0);
// The search engines fetch the key file from the live site: look first that it is there.
const live = await fetch(`${SITE}/${keyFile}`).then(async (r) => r.status === 200 && (await r.text()).trim() === key).catch(() => false);
if (!live) { console.log('::warning title=IndexNow::the key file is not on the live site yet, nothing sent'); process.exit(0); }
const answer = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: new URL(SITE).host, key, keyLocation: `${SITE}/${keyFile}`, urlList: changed }),
});
// Remember the pages only when they were accepted, so a refused message is sent again next time.
if (answer.status === 200 || answer.status === 202) {
  mkdirSync('.indexnow', { recursive: true });
  writeFileSync(store, JSON.stringify(now));
  console.log(`::notice title=IndexNow::${changed.length} pages announced, answer ${answer.status}`);
} else console.log(`::warning title=IndexNow::answer ${answer.status} ${(await answer.text().catch(() => '')).slice(0, 200)}`);
