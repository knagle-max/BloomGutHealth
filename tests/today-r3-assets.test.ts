import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {editorialMedia} from '../client/src/content/editorial-media';
import {visualAssetRegistrySchema} from '../shared/visual-asset-registry';
const root='design/bloom/wave1/r3-20261207/';
test('Today uses exact approved R3 landscape bytes under the existing unique BVA identity',()=>{
 const registry=visualAssetRegistrySchema.parse(JSON.parse(readFileSync('docs/visual-assets/visual-asset-registry.json','utf8'))),rows=registry.assets.filter(row=>row.id==='BVA-0001');assert.equal(rows.length,1);
 const manifest=JSON.parse(readFileSync(root+'ASSET-MANIFEST.json','utf8'));
 for(const size of[1200,1672]){const source=`everyday/assets/BVA-0001-today-desktop-${size}.webp`,path=`/images/editorial/heroes/bva-0001/BVA-0001-today-desktop-${size}.webp`,original=readFileSync(root+source),delivered=readFileSync('client/public'+path);assert.deepEqual(delivered,original);assert.equal(createHash('sha256').update(delivered).digest('hex'),manifest.files.find((x:any)=>x.path===source).sha256);assert.ok(rows[0].filePaths.includes(path));}
 assert.equal(editorialMedia.today.raster.src,'/images/editorial/heroes/bva-0001/BVA-0001-today-desktop-1200.webp');assert.ok(rows[0].filePaths.includes('/images/editorial/heroes/bloom-today-meadow.webp'));assert.equal(rows[0].integration.verified,false);
});
