import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {supplementaryEquipmentOptions,equipmentId,type EquipmentContext} from '../shared/equipment-access';
import {setLoadContextSchema,equipmentReferenceSignature} from '../shared/training-set-context';
test('support choices use available owned equipment without replacing resistance or inventing stock',()=>{
 const setup:EquipmentContext={id:randomUUID(),name:'Synthetic setup',reviewedAt:'2026-12-01T12:00:00Z',items:[{id:equipmentId('Weight bench'),availability:'usually'},{id:equipmentId('Exercise mat'),availability:'usually',quantity:1},{id:equipmentId('Squat rack'),availability:'usually',quantity:0},{id:equipmentId('Stability ball'),availability:'unknown'},{id:equipmentId('Dumbbell'),availability:'usually'},{id:equipmentId('Cable rope attachment'),availability:'usually'}],profiles:[],customEquipment:[]};
 const frozen=JSON.stringify(setup),choices=supplementaryEquipmentOptions(setup,'support');assert.deepEqual(choices.map(c=>c.equipmentId),[equipmentId('Weight bench'),equipmentId('Exercise mat')]);assert.equal(JSON.stringify(setup),frozen);
 const primary={version:1 as const,convention:'machine-stack' as const,equipmentKey:'synthetic-primary'},references=choices.map(c=>({role:'support' as const,equipmentKey:c.key,label:c.label,quantity:1}));
 const recorded=setLoadContextSchema.parse({...primary,equipmentReferences:references});assert.equal(recorded.equipmentKey,primary.equipmentKey);assert.equal(recorded.convention,primary.convention);assert.ok(!('loadKg' in recorded));
 assert.notEqual(equipmentReferenceSignature(recorded),equipmentReferenceSignature({...recorded,equipmentReferences:[]}));assert.notEqual(choices[0].key,supplementaryEquipmentOptions({...setup,id:randomUUID()},'support')[0].key);
 assert.equal(supplementaryEquipmentOptions(setup,'attachment')[0].key,`qualitative:${setup.id}:${equipmentId('Cable rope attachment')}`,'Existing recorded attachment identities are unchanged');assert.deepEqual(supplementaryEquipmentOptions(null,'support'),[]);
});
