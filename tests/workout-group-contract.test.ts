import test from 'node:test';
import assert from 'node:assert/strict';
import {actualSetsSchema} from '../shared/experience';
import {mergeSetLoadContexts,legacySetContextView} from '../shared/training-set-context';
const group='10000000-0000-4000-8000-000000000001',a='20000000-0000-4000-8000-000000000001',b='20000000-0000-4000-8000-000000000002';
const set=(id:string,exercise:string,slot:1|2)=>({id,exercise,reps:slot===1?0:null,loadKg:null,loadUnit:'lb' as const,completed:slot===1,workoutGroup:{id:group,kind:'superset' as const,slot}});
const source=()=>({version:1 as const,sets:[set(a,'Synthetic press',1),set(b,'Synthetic row',2)]});
test('superset metadata uses stable existing children and ordered exercise slots without changing performance',()=>{
 const value=source();assert.deepEqual(actualSetsSchema.parse(value),value);
 for(const bad of[{...value,sets:[value.sets[0]]},{...value,sets:[value.sets[0],{...value.sets[1],id:a}]},{...value,sets:[value.sets[0],{...value.sets[1],exercise:value.sets[0].exercise}]},{...value,sets:[{...value.sets[0],id:undefined},value.sets[1]]}])assert.equal(actualSetsSchema.safeParse(bad).success,false);
});
test('unaware corrections preserve groups only through unchanged stable identities; deletion and identity changes dissolve incomplete groups',()=>{
 const previous=actualSetsSchema.parse(source()),before=JSON.stringify(previous),old={version:1 as const,sets:previous.sets.map(({workoutGroup,...set})=>({...set,reps:12}))};
 const merged=mergeSetLoadContexts(previous,old)!;assert.deepEqual(merged.sets.map(x=>x.workoutGroup),previous.sets.map(x=>x.workoutGroup));assert.equal(merged.sets[0].completed,true);assert.equal(merged.sets[1].loadKg,null);
 assert.equal(mergeSetLoadContexts(previous,{...old,sets:[old.sets[0]]})!.sets[0].workoutGroup,null);
 const changed={...old,sets:old.sets.map((set,i)=>i?{...set,exercise:'Synthetic changed exercise'}:set)};assert.equal(mergeSetLoadContexts(previous,changed)!.sets[0].workoutGroup,null);
 assert.deepEqual(mergeSetLoadContexts(previous,{...old,sets:old.sets.map(set=>({...set,workoutGroup:null}))})!.sets.map(x=>x.workoutGroup),[null,null]);assert.equal(JSON.stringify(previous),before);
});
test('group-unaware views preserve load context and full exports; separate capability does not mutate originals',()=>{
 const actualSets=actualSetsSchema.parse(source()),record={kind:'session',payload:{actualSets}},before=JSON.stringify(record),view=legacySetContextView(record,'workoutGroup');
 assert.equal(view.payload.actualSets.sets[0].workoutGroup,undefined);assert.equal(JSON.stringify(record),before);const exported={format:'bloom-experience-v1',records:[record]};assert.equal(legacySetContextView(exported,'workoutGroup'),exported);
});
