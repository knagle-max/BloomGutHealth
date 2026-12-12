import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {exerciseCatalogue,exerciseCatalogueVersion} from '../shared/exercise-catalogue';
import {canRecordCarriedLoad,carriedLoadSet} from '../shared/activity-carried-load';
import {activityProjection,canonicalActivityParts,repeatActivityParts,activityAmountText} from '../shared/activity-capture';
import {activitySchema} from '../shared/experience';
const exercise=exerciseCatalogue.find(row=>row.name==='Weighted-vest walking')!,ref={id:exercise.id,version:exerciseCatalogueVersion,match:'selected' as const,confirmed:true};
const part={id:randomUUID(),title:exercise.name,catalogueRef:ref,activityId:'other' as const,match:'reported' as const,minutes:30,distanceM:2000};
test('Explicit carried-load recording reuses canonical set identities without inventing reps, mass, completion or owned inventory',()=>{
 assert.equal(canRecordCarriedLoad(part),true);assert.equal(canRecordCarriedLoad({...part,catalogueRef:undefined}),false);const before=JSON.stringify(part),id=randomUUID(),set=carriedLoadSet(part,'lb',id);assert.equal(set.id,id);assert.equal(set.reps,null);assert.equal(set.loadKg,null);assert.equal(set.completed,false);assert.equal(set.loadContext?.convention,'external-total');assert.equal(set.loadContext?.equipmentKey,'equipment.weighted-vest');assert.equal(JSON.stringify(part),before);
 const draft={...part,actualSets:{version:1 as const,sets:[set]}},items=canonicalActivityParts([draft]),saved=activitySchema.parse({...activityProjection(items),components:{version:1,items},startedAt:'2026-12-01T12:00:00Z',notes:''});assert.match(activityAmountText(saved),/1 carried segment/);assert.equal(saved.minutes,30);assert.equal(saved.distanceM,2000);assert.equal(saved.actualSets?.sets[0].loadKg,null);assert.equal(saved.components?.items[0].actualSets?.sets[0].id,id);
 const repeated=repeatActivityParts({...saved,actualSets:{version:1,sets:[{...set,completed:true}]},components:{version:1,items:[{...draft,actualSets:{version:1,sets:[{...set,completed:true}]}}]}});assert.notEqual(repeated[0].actualSets?.sets[0].id,id);assert.equal(repeated[0].actualSets?.sets[0].completed,false);assert.equal(repeated[0].minutes,30);
 assert.equal(canRecordCarriedLoad({...draft,actualSets:{version:1,sets:[{...set,reps:10}]}}),false,'Legacy repetitions remain available in the full editor');assert.equal(canRecordCarriedLoad({...draft,actualSets:{version:1,sets:[{...set,loadContext:{...set.loadContext!,convention:'assistance'}}]}}),false);
});
