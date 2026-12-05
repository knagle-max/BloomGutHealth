import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {bandsForEquipment,equipmentAccessSchema,equipmentContextSchema,equipmentId} from '../shared/equipment-access';
test('named bands retain nonnumeric identity, optional level and unknown quantity without colour equivalence',()=>{
 const band={id:randomUUID(),revision:randomUUID(),equipmentId:equipmentId('Resistance band'),name:'Home medium',level:'Medium',manufacturer:'Synthetic A',colour:'Blue',quantity:null};
 const context={id:randomUUID(),name:'Synthetic Home',reviewedAt:'2026-12-01T12:00:00Z',items:[{id:band.equipmentId,availability:'usually'}],profiles:[],customEquipment:[],bands:[band,{...band,id:randomUUID(),revision:randomUUID(),manufacturer:'Synthetic B'}]};
 const parsed=equipmentContextSchema.parse(context);assert.equal(parsed.bands?.length,2);assert.equal(parsed.bands?.[0].quantity,null);assert.notEqual(parsed.bands?.[0].id,parsed.bands?.[1].id);assert.ok(!('loadKg' in parsed.bands![0]));
 for(const bands of [[band,band],[{...band,name:''}],[{...band,quantity:-1}],[{...band,equipmentId:equipmentId('Dumbbell')}],[{...band,resistanceKg:10}]])assert.equal(equipmentContextSchema.safeParse({...context,bands}).success,false);
 assert.equal(equipmentContextSchema.safeParse({...context,items:[]}).success,false);assert.equal(equipmentContextSchema.parse({...context,bands:[{...band,quantity:0}]}).bands![0].quantity,0);assert.equal(equipmentAccessSchema.safeParse({version:1,defaultContextId:context.id,contexts:[context,{...context,id:randomUUID()}]}).success,false,'Do not duplicate stable band identities across setups');assert.equal(equipmentContextSchema.parse({...context,bands:undefined}).bands,undefined);
});

test('single, group, preset and clear membership edits prune only current inventory entries',()=>{const band={id:randomUUID(),revision:randomUUID(),equipmentId:equipmentId('Resistance band'),name:'Synthetic band',quantity:null},before=JSON.stringify(band);assert.deepEqual(bandsForEquipment([band],[{id:band.equipmentId}]),[band]);assert.deepEqual(bandsForEquipment([band],[]),[]);assert.deepEqual(bandsForEquipment([band],[{id:equipmentId('Dumbbell')}]),[]);assert.equal(bandsForEquipment(undefined,[]),undefined);assert.equal(JSON.stringify(band),before);});
