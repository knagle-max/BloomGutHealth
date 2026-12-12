import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {equipmentGroups,equipmentChoices,equipmentId,equipmentAccessSchema,equipmentFit,rankEquipmentChoices,availableProfileLoads,nextAvailableProfileLoad} from '../shared/equipment-access';
import {exerciseCatalogue} from '../shared/exercise-catalogue';
const profile=(values=[10,20,30])=>({id:randomUUID(),equipmentId:equipmentId('Dumbbell'),convention:'per-dumbbell',unit:'lb',loads:{kind:'fixed',values}});
const context=(equipment=['Dumbbell'],profiles:any[]=[])=>({id:randomUUID(),name:'Synthetic Home',reviewedAt:'2026-11-28T12:00:00Z',items:equipment.map(label=>({id:equipmentId(label),availability:'usually'})),customEquipment:[],profiles});
test('every source-native equipment label resolves to one grouped stable choice; preferences remain non-exclusive by default',()=>{
 const labels=[...new Set(exerciseCatalogue.flatMap(e=>e.equipment))];assert.equal(labels.length,57);
 for(const label of labels)assert.equal(equipmentChoices.filter(c=>c.sourceLabels.includes(label)).length,1,label);
 assert.equal(new Set(equipmentChoices.map(c=>c.id)).size,equipmentChoices.length);assert.equal(equipmentGroups.length,9);
 const ctx=context();assert.equal(equipmentFit({equipment:['Dumbbell']},ctx).state,'listed');assert.equal(equipmentFit({equipment:['Dumbbell','Weight bench']},ctx).state,'other');assert.equal(equipmentFit({equipment:['Dumbbell']},null).state,'unknown');
});
test('known fixed equipment never invents the next available load; source units and load conventions stay distinct',()=>{
 const p=profile(),ctx=context(['Dumbbell'],[p]);const saved=equipmentAccessSchema.parse({version:1,defaultContextId:ctx.id,contexts:[ctx]});
 assert.deepEqual(saved.contexts[0].profiles[0].loads,{kind:'fixed',values:[10,20,30]});assert.equal(availableProfileLoads(saved.contexts[0].profiles[0])?.length,3);
 assert.equal(nextAvailableProfileLoad(saved.contexts[0].profiles[0],30*0.45359237),null);assert.equal(nextAvailableProfileLoad(saved.contexts[0].profiles[0],20*0.45359237),30*0.45359237);
});
test('adjustable and bar/plate sources keep unknowns, real increments, duplicate counts and explicit units',()=>{
 const p=profile();const range={...p,loads:{kind:'adjustable',min:10,max:30,step:5}};
 assert.deepEqual(availableProfileLoads(range as any)?.map(n=>Math.round(n/0.45359237)),[10,15,20,25,30]);
 assert.equal(availableProfileLoads({...range,loads:{...range.loads,step:null}}as any),null);
 assert.equal(availableProfileLoads({...range,loads:{...range.loads,step:7}}as any),null);
 const bar={...p,equipmentId:equipmentId('Barbell'),unit:'kg',convention:'barbell-total',loads:{kind:'bar-plates',bar:20,pairs:[1.25,2.5]}};
 assert.deepEqual(availableProfileLoads(bar as any),[20,22.5,25,27.5]);assert.equal(availableProfileLoads({...bar,loads:{...bar.loads,bar:null}}as any),null);
 const ctx=context(['Dumbbell'],[p]);assert.equal(equipmentAccessSchema.safeParse({version:1,defaultContextId:'00000000-0000-4000-8000-000000000000',contexts:[ctx]}).success,false);
 assert.equal(equipmentAccessSchema.safeParse({version:1,defaultContextId:ctx.id,contexts:[{...ctx,items:[...ctx.items,...ctx.items]}]}).success,false);
 assert.equal(equipmentFit({equipment:['Dumbbell']},{...ctx,items:[{id:equipmentId('Dumbbell'),availability:'unknown'}]}as any).state,'unknown');
 assert.equal(equipmentFit({equipment:['Dumbbell']},{...ctx,items:[{id:equipmentId('Dumbbell'),availability:'usually',quantity:0}]}as any).state,'other');
});

test('soft fit preserves all 553 identities; explicit strict filtering checks every requirement without modifying source',()=>{
 const ctx=context(['Bodyweight','Bodyweight / open space']);const before=JSON.stringify(exerciseCatalogue),ranked=rankEquipmentChoices(exerciseCatalogue,ctx);
 assert.equal(ranked.length,553);assert.deepEqual(new Set(ranked.map(e=>e.id)),new Set(exerciseCatalogue.map(e=>e.id)));
 const strict=rankEquipmentChoices(exerciseCatalogue,ctx,true);assert.ok(strict.length>0&&strict.length<553);assert.ok(strict.every(e=>equipmentFit(e,ctx).state==='listed'));assert.equal(JSON.stringify(exerciseCatalogue),before);
 const bar={...profile(),equipmentId:equipmentId('Barbell'),unit:'kg',convention:'barbell-total',loads:{kind:'bar-plates',bar:20,pairs:[5,5]}};assert.deepEqual(availableProfileLoads(bar as any),[20,30,40]);
});
