import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {moveTrainingSet} from '../shared/training-set-order';
import {actualSetsSchema} from '../shared/experience';
import {mergeSetLoadContexts} from '../shared/training-set-context';
const fixture=()=>actualSetsSchema.parse({version:1,sets:[{id:randomUUID(),exercise:'Synthetic bench press',reps:0,loadKg:0,loadUnit:'kg',completed:true,side:'left',loadContext:{version:1,convention:'barbell-total',equipmentKey:'Synthetic rack',setRole:'working',effortRpe:7}},{id:randomUUID(),exercise:'Synthetic squat',reps:10,loadKg:35,loadUnit:'lb',state:'planned',completed:false,side:null,loadContext:{version:1,convention:'external-total',equipmentKey:'Synthetic machine',equipmentReferences:[{role:'support',equipmentKey:'synthetic-bench',label:'Synthetic bench',quantity:1}],effortRpe:null}},{id:randomUUID(),exercise:'Synthetic bench press',reps:null,loadKg:null,loadUnit:'kg',state:'cancelled',completed:false}]});
test('A move changes only order, keeping every stable child, source context and explicit unknown/zero/status fact',()=>{
 const value=fixture(),before=JSON.stringify(value);for(const row of value.sets)Object.freeze(row);Object.freeze(value.sets);Object.freeze(value);
 const result=moveTrainingSet(value,value.sets[2].id!, -1);assert.notEqual(result,value);assert.deepEqual(result.sets.map(row=>row.id),[value.sets[0].id,value.sets[2].id,value.sets[1].id]);for(const row of result.sets)assert.equal(row,value.sets.find(original=>original.id===row.id));assert.equal(JSON.stringify(value),before);assert.equal(result.sets[0].reps,0);assert.equal(result.sets[1].reps,null);assert.equal(result.sets[2].state,'planned');assert.deepEqual(actualSetsSchema.parse(result),result);
 const restored=moveTrainingSet(result,value.sets[2].id!,1);assert.deepEqual(restored,value);assert.deepEqual(mergeSetLoadContexts(value,result),result);
});
test('Missing/ambiguous identities, invalid moves and boundaries never retarget another set or dirty the draft',()=>{
 const value=fixture();for(const [id,offset] of [[value.sets[0].id,-1],[value.sets[2].id,1],['absent',1],[value.sets[1].id,0],[value.sets[1].id,2]] as const)assert.equal(moveTrainingSet(value,id!,offset as -1|1),value);
 const legacy={...value,sets:[{...value.sets[0],id:undefined},...value.sets.slice(1)]};assert.equal(moveTrainingSet(legacy,value.sets[1].id!, -1),legacy);const duplicate={...value,sets:[value.sets[0],{...value.sets[1],id:value.sets[0].id}]};assert.equal(moveTrainingSet(duplicate,value.sets[0].id!,1),duplicate);
});
