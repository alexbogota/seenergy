// Safety check before every upload: finds the folder of seenergy.com on the hosting
// and makes sure we never upload into another site's folder (other sites live on the same hosting).
//
// A folder is accepted when it already holds our marker file (seenergy-site.txt, part of every build)
// or when it is empty apart from the hosting's own files (cgi-bin, .well-known, ...).
// Folders tried, in order: FTP_SERVER_DIR (GitHub variable, optional), ./ (the FTP account opens
// in the domain's own folder), seenergy.com/, public_html/seenergy.com/.
// If none is accepted, nothing is uploaded. The log is public, so it never prints file names.
//
// Needs FTP_SERVER, FTP_USERNAME, FTP_PASSWORD (GitHub secrets).
import { appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const MARKER = 'seenergy-site.txt';

// Files a fresh hosting folder may already have. Anything else means the folder belongs to something else.
const HOSTING_FILES = new Set([
  '.', '..', 'cgi-bin', '.well-known', '.htaccess', '.ftpquota', 'error_log', '.ftp-deploy-sync-state.json',
]);

// "ours": our site is already there. "empty": safe for a first upload. "foreign": something else lives there.
export function verdict(names) {
  if (names.includes(MARKER)) return 'ours';
  return names.every((n) => HOSTING_FILES.has(n)) ? 'empty' : 'foreign';
}

// Says what a refused folder looks like without printing its contents.
export function describe(names) {
  if (names.includes('public_html')) return 'the home folder of the whole hosting account';
  if (names.some((n) => /^index\.(html?|php)$/i.test(n))) return "another site's folder";
  return `a folder with ${names.filter((n) => !HOSTING_FILES.has(n)).length} unknown items`;
}

// "./", "", "/" all mean the folder the FTP login opens in. Everything else ends with one "/".
export function normalize(dir) {
  const d = String(dir ?? '').trim().replace(/^\.\/+/, '').replace(/\/+$/, '');
  return d === '' || d === '.' ? './' : `${d}/`;
}

export function candidates(wanted) {
  const list = [];
  if (wanted && wanted.trim()) list.push(normalize(wanted));
  for (const d of ['./', 'seenergy.com/', 'public_html/seenergy.com/']) if (!list.includes(d)) list.push(d);
  return list;
}

const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const fail = (text) => {
  console.log(`::error title=Upload stopped::${text}`);
  process.exit(1);
};

async function look() {
  const { Client } = await import('basic-ftp');
  const client = new Client(30_000);
  try {
    // Same TLS settings as the upload step (FTP-Deploy-Action, protocol ftps, security "loose").
    await client.access({
      host: process.env.FTP_SERVER,
      user: process.env.FTP_USERNAME,
      password: process.env.FTP_PASSWORD,
      port: 21,
      secure: true,
      secureOptions: { rejectUnauthorized: false },
    });
    const seen = [];
    for (const dir of candidates(process.env.FTP_SERVER_DIR)) {
      let names;
      try {
        names = (await client.list(dir === './' ? '' : dir)).map((f) => f.name);
      } catch {
        seen.push(`${dir} does not open`);
        continue;
      }
      const v = verdict(names);
      if (v !== 'foreign') return { dir, v };
      seen.push(`${dir} is ${describe(names)}`);
    }
    return { seen };
  } finally {
    client.close();
  }
}

async function main() {
  const missing = ['FTP_SERVER', 'FTP_USERNAME', 'FTP_PASSWORD'].filter((n) => !process.env[n]);
  if (missing.length) fail(`GitHub secrets are missing: ${missing.join(', ')}.`);

  // The hosting sometimes does not answer the first time, so a connection problem is tried three times.
  let found;
  for (let i = 1; i <= 3 && !found; i++) {
    try {
      found = await look();
    } catch (e) {
      const text = String(e.message).split('\n')[0];
      console.log(`Try ${i}: ${text}`);
      if (e.code === 530) fail('The hosting refused the login: check FTP_USERNAME (full login) and FTP_PASSWORD.');
      if (e.code === 'ENOTFOUND') fail('The server address was not found: check FTP_SERVER (only the address, without ftp://).');
      if (i === 3) fail(`Could not reach the hosting: ${text}`);
      await pause(30_000);
    }
  }
  if (!found.dir) fail(`No safe folder for seenergy.com, nothing was uploaded. ${found.seen.join('; ')}. Fix the Directory of the FTP account in cPanel.`);
  console.log(`Upload folder: ${found.dir} (${found.v === 'ours' ? 'our site is already there' : 'empty, first upload'})`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `dir=${found.dir}\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => fail(String(e.message).split('\n')[0]));
}
