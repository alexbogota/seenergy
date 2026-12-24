import assert from 'node:assert/strict';
import { MARKER, verdict, describe, normalize, candidates } from './ftp-target.mjs';

assert.equal(verdict([]), 'empty');
assert.equal(verdict(['.', '..', 'cgi-bin', '.well-known', '.htaccess']), 'empty');
assert.equal(verdict(['index.html', MARKER]), 'ours');
assert.equal(verdict(['index.html', 'deals']), 'foreign');
assert.equal(verdict(['public_html', 'mail', 'etc']), 'foreign');
assert.match(describe(['public_html', 'mail']), /home folder/);
assert.match(describe(['index.php', 'wp-admin']), /another site/);
assert.match(describe(['cgi-bin', 'photos', 'x.zip']), /2 unknown/);
for (const d of ['', './', '/', ' . ']) assert.equal(normalize(d), './');
assert.equal(normalize('./seenergy.com//'), 'seenergy.com/');
assert.deepEqual(candidates(''), ['./', 'seenergy.com/', 'public_html/seenergy.com/']);
assert.deepEqual(candidates('seenergy.com'), ['seenergy.com/', './', 'public_html/seenergy.com/']);
console.log('ftp-target: all checks passed');
