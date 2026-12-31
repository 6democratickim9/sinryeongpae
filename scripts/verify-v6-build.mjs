import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const hashes=JSON.parse(readFileSync('tests/v6-assets.json','utf8'));
for(const [path,hash] of Object.entries(hashes)){
 const target=path==='index.html'?'dist/index.html':path.replace(/^public\//,'dist/');
 assert.equal(createHash('sha256').update(readFileSync(target)).digest('hex'),hash,target);
}
const legacy=readFileSync('dist/legacy.html','utf8');
for(const [,asset] of legacy.matchAll(/(?:src|href)="\.\/(assets\/[^" ]+)"/g))assert(existsSync('dist/'+asset),asset);
assert(legacy.includes('assets/legacy-'));
console.log('Build verified: all 62 v6 files unchanged; legacy entry and bundles present.');
