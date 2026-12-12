import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {exerciseCatalogue,exerciseCatalogueVersion} from '../shared/exercise-catalogue';
import {eligibleExerciseDemonstration} from '../shared/exercise-demonstration';
import {exerciseDemonstrationProjection} from '../shared/visual-asset-registry';
import {fixture} from './fixtures/exercise-demonstration';

test('all current canonical pages have no approved media attachments',()=>{
 const registry=JSON.parse(readFileSync('docs/visual-assets/visual-asset-registry.json','utf8'));assert.deepEqual(exerciseDemonstrationProjection(registry),[]);for(const e of exerciseCatalogue)assert.equal(eligibleExerciseDemonstration(undefined,e.id),null);
});
test('eligible static attachment is identity-, version-, review- and license-bound; future kinds abstain',()=>{
 const id=exerciseCatalogue[0].id;assert.ok(eligibleExerciseDemonstration(fixture,id));assert.equal(eligibleExerciseDemonstration(fixture,exerciseCatalogue[1].id),null);
 for(const patch of[{reviewStatus:'pending'},{reviewStatus:'withdrawn'},{catalogueVersion:'wrong'},{kind:'video-loop'},{kind:'image-sequence'},{kind:'interactive-3d'},{license:{...fixture.license,redistributionApproved:false}},{perspectives:[{...fixture.perspectives[0],path:'https://example.invalid/a.svg'}]},{perspectives:[{...fixture.perspectives[0],alt:''}]},{perspectives:[fixture.perspectives[0],fixture.perspectives[0]]}])assert.equal(eligibleExerciseDemonstration({...fixture,...patch},id),null);
});
test('existing registry independently checks approval and delivery membership and generates a consumable descriptor',()=>{
 const registry=JSON.parse(readFileSync('docs/visual-assets/visual-asset-registry.json','utf8'));const asset=registry.assets[0];Object.assign(asset,{exerciseDemonstration:fixture,lifecycle:'Approved',ownerApproval:{approved:true},currentRendition:{id:'test-only',status:'quality-reviewed'},filePaths:fixture.perspectives.map(p=>p.path)});assert.equal(exerciseDemonstrationProjection(registry).length,1);assert.ok(eligibleExerciseDemonstration(exerciseDemonstrationProjection(registry)[0],exerciseCatalogue[0].id),'The generated descriptor must remain consumable by the runtime guard');
 for(const patch of[{ownerApproval:{approved:false}},{lifecycle:'Briefed'},{filePaths:[]},{currentRendition:{id:'test-only',status:'candidate'}}]){const copy=structuredClone(registry);Object.assign(copy.assets[0],patch);assert.deepEqual(exerciseDemonstrationProjection(copy),[]);}
});
