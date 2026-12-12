import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {equipmentIllustrationProjection} from '../shared/visual-asset-registry';
import {equipmentChoice} from '../shared/equipment-access';
const registry=JSON.parse(readFileSync(new URL('../docs/visual-assets/visual-asset-registry.json',import.meta.url),'utf8'));
test('original type illustrations bind existing canonical assets and equipment without inventory/load facts',()=>{
 const delivery=equipmentIllustrationProjection(registry);
 assert.deepEqual([...new Set(delivery.map(d=>d.assetId))],Array.from({length:10},(_,index)=>'BVA-'+String(index+102).padStart(4,'0')));
 assert.equal(delivery.length,18);
 for(const item of delivery){
  assert.ok(item.equipmentIds.every(id=>equipmentChoice(id)));
  assert.equal(item.usage,'representative-type-selector');
  const bytes=readFileSync(new URL('../client/public'+item.path,import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),item.sha256);
  assert.doesNotMatch(bytes.toString(),/<script|<foreignObject|<!ENTITY|\son\w+=|(?:href|xlink:href)=[\"'](?!#)/i);
  assert.equal('massKg' in item,false);assert.equal('inventory' in item,false);
 }
});
test('unapproved, retired or ambiguous equipment illustrations cannot enter generated delivery',()=>{
 const candidate=structuredClone(registry),source=candidate.assets.find((a:any)=>a.id==='BVA-0104');source.ownerApproval.approved=false;
 assert.equal(equipmentIllustrationProjection(candidate).length,equipmentIllustrationProjection(registry).length-1);
 source.ownerApproval.approved=true;source.lifecycle='Retired';assert.equal(equipmentIllustrationProjection(candidate).length,equipmentIllustrationProjection(registry).length-1);
 source.lifecycle='Integrated';source.equipmentIllustration.equipmentIds=['equipment.barbell'];assert.throws(()=>equipmentIllustrationProjection(candidate),/Ambiguous/);
 source.equipmentIllustration.equipmentIds=['equipment.dumbbell'];source.equipmentIllustration.path='/images/not-canonical.svg';assert.throws(()=>equipmentIllustrationProjection(candidate));
});

test('multi-view families keep exact apparatus identity and one permanent family, not one generic image for unrelated equipment',()=>{
 const delivery=equipmentIllustrationProjection(registry),find=(id:string)=>delivery.find(d=>d.equipmentIds.includes(id))!;
 assert.match(find('extra.leg-press').path,/leg-unloaded\.svg$/);assert.match(find('extra.chest-press-machine').path,/chest-unloaded\.svg$/);
 for(const [id,file] of [['equipment.ez-curl-bar','ez-unloaded.svg'],['equipment.trap-bar','trap-unloaded.svg'],['equipment.smith-machine','smith-unloaded.svg'],['equipment.landmine-attachment','landmine-unloaded.svg']]){assert.equal(find(id).assetId,'BVA-0111');assert.ok(find(id).path.endsWith('/'+file));}
 assert.equal(find('equipment.lat-pulldown-machine'),undefined,'An attachment image cannot masquerade as a whole machine');
 assert.equal(find('equipment.cable-machine'),undefined,'Fixed-load tower QA compositions cannot masquerade as a configured machine');
 assert.match(find('equipment.cable-rope-attachment').path,/rope\.svg$/);
 const candidate=structuredClone(registry),specialty=candidate.assets.find((a:any)=>a.id==='BVA-0111');specialty.ownerApproval.approved=false;assert.equal(equipmentIllustrationProjection(candidate).length,delivery.length-4);
 specialty.ownerApproval.approved=true;specialty.equipmentIllustrations[1].equipmentIds=specialty.equipmentIllustrations[0].equipmentIds;assert.throws(()=>equipmentIllustrationProjection(candidate),/Ambiguous/);
});
