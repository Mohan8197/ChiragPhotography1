import test from 'node:test';
import assert from 'node:assert/strict';
import { galleryQr } from '../lib/gallery/qr.ts';
import { uniqueIds, cleanText, MIME_EXT, MAX_BYTES, SLUG } from '../lib/gallery/shared.ts';
test('QR matrix, quiet zone supplied by renderer, finder, format and alignment',()=>{
 const q=galleryQr('https://chiragphotography.co.in/gallery/0123456789abcdef0123456789abcdef');
 assert.equal(q.length,37);assert(q.every(r=>r.length===37));
 assert.deepEqual(q[0].slice(0,7),Array(7).fill(true));
 assert.deepEqual(q[1].slice(0,7),[true,false,false,false,false,false,true]);
 assert(q[30][30]);assert(q[32][30]);assert(!q[31][30]);assert(q[29][8]);
 assert.equal(q[0][8],false);
 assert.throws(()=>galleryQr('a'.repeat(107)),/too long/);
 assert.notDeepEqual(q,galleryQr('https://chiragphotography.co.in/gallery/demo'));
});
test('selection validation deduplicates and rejects invalid input',()=>{
 const a='01234567-89ab-cdef-0123-456789abcdef';
 assert.deepEqual(uniqueIds([a,a]),[a]);
 assert.throws(()=>uniqueIds(['../file']));
 assert.throws(()=>uniqueIds('none'));
 assert.throws(()=>uniqueIds(Array(2001).fill(a)));
 assert.equal(cleanText('  hello  ',3),'hel');
 assert.equal(cleanText(42),'');
});
test('gallery identifiers and accepted media types are bounded',()=>{
 assert(SLUG.test('0123456789abcdef0123456789abcdef'));
 assert(!SLUG.test('demo'));assert(!SLUG.test('../secret'));
 assert.equal(MAX_BYTES,52428800);assert.equal(MIME_EXT['image/jpeg'],'jpg');assert.equal(MIME_EXT['text/html'],undefined);
});
