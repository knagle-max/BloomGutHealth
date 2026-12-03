import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {equipmentIllustrationProjection} from '../shared/visual-asset-registry';
import {equipmentChoice} from '../shared/equipment-access';
const registry=JSON.parse(readFileSync(new URL('../docs/visual-assets/visual-asset-registry.json',import.meta.url),'utf8'));
test('original type illustrations bind existing canonical assets and equipment without inventory/load facts',()=>{
 const delivery=equipmentIllustrationProjection(registry);
 assert.deepEqual(delivery.map(d=>d.assetId),['BVA-0102','BVA-0103','BVA-0104']);
 for(const item of delivery){
  assert.ok(item.equipmentIds.every(id=>equipmentChoice(id)));
  assert.equal(item.usage,'representative-type-selector');
  const bytes=readFileSync(new URL('../client/public'+item.path,import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),item.sha256);
  assert.doesNotMatch(bytes.toString(),/<script|<foreignObject|\son\w+=/i);
  assert.equal('massKg' in item,false);assert.equal('inventory' in item,false);
 }
});
test('unapproved, retired or ambiguous equipment illustrations cannot enter generated delivery',()=>{
 const candidate=structuredClone(registry),source=candidate.assets.find((a:any)=>a.id==='BVA-0104');source.ownerApproval.approved=false;
 assert.equal(equipmentIllustrationProjection(candidate).length,2);
 source.ownerApproval.approved=true;source.lifecycle='Retired';assert.equal(equipmentIllustrationProjection(candidate).length,2);
 source.lifecycle='Integrated';source.equipmentIllustration.equipmentIds=['equipment.barbell'];assert.throws(()=>equipmentIllustrationProjection(candidate),/Ambiguous/);
 source.equipmentIllustration.equipmentIds=['equipment.dumbbell'];source.equipmentIllustration.path='/images/not-canonical.svg';assert.throws(()=>equipmentIllustrationProjection(candidate));
});
