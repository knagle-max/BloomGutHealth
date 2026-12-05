import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {namedBandOptions,equipmentId,type EquipmentContext} from '../shared/equipment-access';
import {setLoadContextSchema,equipmentReferenceSignature,mergeSetLoadContexts} from '../shared/training-set-context';
test('named band options preserve frozen identity and source revision without manufacturing a weight',()=>{
 const band={id:randomUUID(),revision:randomUUID(),equipmentId:equipmentId('Resistance band'),name:'Synthetic medium',level:'Medium',quantity:null};
 const setup:EquipmentContext={id:randomUUID(),name:'Synthetic Home',reviewedAt:'2026-12-01T12:00:00Z',items:[{id:band.equipmentId,availability:'usually'}],bands:[band],profiles:[],customEquipment:[]};
 const option=namedBandOptions(setup)[0];assert.ok(option);assert.equal(option.band.name,band.name);assert.ok(!('quantity' in option.band));assert.ok(!('loadKg' in option));assert.ok(option.key.length<=120);
 const context=setLoadContextSchema.parse({version:1,convention:'external-total',equipmentKey:option.key,band:option.band});
 const row={id:randomUUID(),exercise:'Synthetic row',reps:10,loadKg:null,completed:true,loadContext:context},sets={version:1 as const,sets:[row]};
 const copy=mergeSetLoadContexts(sets,{version:1,sets:[{...row,loadContext:{version:1,convention:'external-total',equipmentKey:option.key}}]});assert.deepEqual(copy?.sets[0].loadContext?.band,option.band);
 band.name='Renamed';band.level='Heavy';band.revision=randomUUID();assert.equal(context.band?.name,'Synthetic medium');assert.equal(context.band?.level,'Medium');assert.notEqual(namedBandOptions(setup)[0].key,option.key);
 assert.deepEqual(namedBandOptions({...setup,bands:[{...band,quantity:0}]}),[]);assert.deepEqual(namedBandOptions({...setup,items:[{id:band.equipmentId,availability:'unknown'}]}),[]);assert.deepEqual(namedBandOptions(null),[]);
});

test('snapshot mismatch is rejected and semantic comparison ignores cosmetic metadata only',()=>{const band={id:randomUUID(),revision:randomUUID(),equipmentId:equipmentId('Resistance band'),name:'Synthetic light',level:'Light'},context={version:1,convention:'external-total',equipmentKey:`band:${randomUUID()}:${band.id}:${band.revision}`,band};assert.equal(setLoadContextSchema.safeParse({...context,equipmentKey:'wrong source'}).success,false);assert.equal(setLoadContextSchema.safeParse({...context,band:{...band,quantity:2}}).success,false);assert.equal(equipmentReferenceSignature(context),equipmentReferenceSignature({...context,band:{...band,name:'Renamed',colour:'Red'}}));assert.notEqual(equipmentReferenceSignature(context),equipmentReferenceSignature({...context,band:{...band,level:'Heavy'}}));});
