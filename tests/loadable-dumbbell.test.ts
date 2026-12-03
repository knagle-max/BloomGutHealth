import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';
import {equipmentId,equipmentLoadProfileSchema,availableProfileLoads,type EquipmentLoadProfile} from '../shared/equipment-access';
import {loadableDumbbellConfiguration} from '../shared/loadable-dumbbell-configuration';import {displayToKg} from '../shared/display-units';
const profile=(base:number|null=5):EquipmentLoadProfile=>({id:randomUUID(),hardwareRevision:randomUUID(),equipmentId:equipmentId('Dumbbell'),unit:'lb',convention:'per-dumbbell',loads:{kind:'loadable-dumbbell',base,collars:'unknown',hardware:'standard-1-inch',plateBore:'standard-1-inch',pairs:[5,2.5]}});
test('known unloaded assembly supports exact per-bell totals without imputing individual hardware masses',()=>{
 const p=profile();assert.equal(equipmentLoadProfileSchema.safeParse(p).success,true);assert.deepEqual(availableProfileLoads(p),[5,10,15,20].map(n=>displayToKg(n,'lb')));const c=loadableDumbbellConfiguration(p,displayToKg(20,'lb'));assert.equal(c.status,'EXACT');assert.equal(c.exact?.baseNative,5);assert.equal(c.exact?.pairs.length,2);assert.equal(c.exact?.nativeTotal,20);assert.equal('handleMass' in c,false);assert.equal('collarMass' in c,false);
});
test('unknown assembly and aggregate-only records never acquire a zero base or an equal split',()=>{
 assert.equal(availableProfileLoads(profile(null)),null);assert.equal(loadableDumbbellConfiguration(profile(null),displayToKg(15,'lb')).status,'SOURCE_UNAVAILABLE');const combined={...profile(),convention:'combined-dumbbell' as const};assert.equal(availableProfileLoads(combined),null);assert.equal(loadableDumbbellConfiguration(combined,displayToKg(30,'lb')).status,'COMBINED_SPLIT_UNKNOWN');assert.equal(equipmentLoadProfileSchema.safeParse(profile(0)).success,false);
});
test('known bore mismatch cannot supply available loads; impossible requests remain unchanged',()=>{
 const p=profile();if(p.loads.kind!=='loadable-dumbbell')return;p.loads.plateBore='olympic-50mm';assert.equal(availableProfileLoads(p),null);assert.equal(loadableDumbbellConfiguration(p,displayToKg(20,'lb')).status,'INCOMPATIBLE_HARDWARE');const unmatched=loadableDumbbellConfiguration(profile(),displayToKg(17,'lb'));assert.equal(unmatched.status,'BETWEEN');assert.equal(unmatched.requestedKg,displayToKg(17,'lb'));assert.equal(unmatched.lower?.nativeTotal,15);assert.equal(unmatched.upper?.nativeTotal,20);
});

import {readFileSync} from 'node:fs';
import {equipmentAssemblyProjection} from '../shared/visual-asset-registry';
import {loadableDumbbellScene} from '../shared/equipment-assembly';
const assets=equipmentAssemblyProjection(JSON.parse(readFileSync('docs/visual-assets/visual-asset-registry.json','utf8')));
test('exact approved handles mount symmetric source plates and only confirmed collars',()=>{
 const p=profile(),a=loadableDumbbellScene(assets,p,displayToKg(15,'lb'),'olympic-coloured');assert.equal(a.status,'READY');if(a.status!=='READY')return;
 assert.equal(a.mounted.length,2);assert.equal(a.collar,undefined);assert.equal(a.mounted[0].x,214);assert.equal(a.mounted[1].x,386);assert.equal(a.configuration.nativeTotal,15);
 if(p.loads.kind!=='loadable-dumbbell')return;p.loads.collars='pair';const b=loadableDumbbellScene(assets,p,displayToKg(20,'lb'),'standard-iron-black');assert.equal(b.status,'READY');if(b.status!=='READY')return;assert.equal(b.mounted.length,4);assert.ok(b.collar);assert.equal(b.mounted[2].x,214-b.mounted[0].width);assert.equal(b.mounted[3].x,386+b.mounted[1].width);assert.equal(b.configuration.baseNative,5);assert.equal(b.configuration.nativeTotal,20,'Collar mass is already within the known unloaded assembly');
});
test('loadable drawing abstains for unknown hardware, aggregate loads and unsupported native plates',()=>{
 const p=profile();if(p.loads.kind!=='loadable-dumbbell')return;p.loads.hardware=null;assert.equal(loadableDumbbellScene(assets,p,displayToKg(15,'lb'),'olympic-coloured').status,'UNKNOWN_HARDWARE');p.loads.hardware='standard-1-inch';assert.equal(loadableDumbbellScene(assets,{...p,convention:'combined-dumbbell'},displayToKg(15,'lb'),'olympic-coloured').status,'COMBINED_SPLIT_UNKNOWN');p.loads.pairs=[7];assert.equal(loadableDumbbellScene(assets,p,displayToKg(19,'lb'),'olympic-coloured').status,'UNSUPPORTED_SIZE');
});
