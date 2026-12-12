import test from 'node:test';
import assert from 'node:assert/strict';
import {trainingSessionSchema} from '../shared/experience';
import {validateSessionCorrectionReceipt,classifySessionCorrectionSource} from '../shared/session-correction-receipt';
const payload=trainingSessionSchema.parse({title:'Synthetic correction',startsAt:'2026-12-01T12:00:00Z',minutes:30,status:'completed',intensity:'moderate',discipline:'strength-power'});
const attempt={id:'synthetic-session',expectedRevision:'a'.repeat(64),payload};
const receipt={id:attempt.id,kind:'session',payload,createdAt:'2026-12-01T12:00:00Z',updatedAt:'2026-12-02T12:00:00Z',sourceRevision:'b'.repeat(64)};
test('session correction success requires exact canonical payload, identity and a changed revision',()=>{
 assert.deepEqual(validateSessionCorrectionReceipt(attempt,receipt),receipt);
 for(const bad of [{}, {...receipt,id:'other'}, {...receipt,kind:'activity'}, {...receipt,sourceRevision:attempt.expectedRevision}, {...receipt,sourceRevision:undefined}, {...receipt,updatedAt:'invalid'}, {...receipt,payload:{...payload,minutes:31}}])assert.throws(()=>validateSessionCorrectionReceipt(attempt,bad));
});
test('read recovery distinguishes unchanged, matching current, different and missing without claiming execution',()=>{
 assert.equal(classifySessionCorrectionSource(attempt,{...receipt,sourceRevision:attempt.expectedRevision}),'unchanged');
 assert.equal(classifySessionCorrectionSource(attempt,receipt),'matching');
 assert.equal(classifySessionCorrectionSource(attempt,{...receipt,payload:{...payload,minutes:31}}),'different');
 assert.equal(classifySessionCorrectionSource(attempt,null),'missing');
 assert.throws(()=>classifySessionCorrectionSource(attempt,{...receipt,id:'other'}));
});

test('receipt verification preserves child identity, explicit completion, units and unknown versus zero',()=>{
 const sets=trainingSessionSchema.parse({...payload,actualSets:{version:1,sets:[{id:'00000000-0000-4000-8000-000000000001',exercise:'Synthetic squat',reps:null,loadKg:0,loadUnit:'lb',completed:false}]}});
 const a={...attempt,payload:sets},r={...receipt,payload:sets};assert.doesNotThrow(()=>validateSessionCorrectionReceipt(a,r));
 for(const patch of [{reps:0},{loadKg:null},{loadUnit:'kg'},{completed:true},{id:'00000000-0000-4000-8000-000000000002'}]){const changed={...r,payload:{...sets,actualSets:{version:1,sets:[{...sets.actualSets!.sets[0],...patch}]}}};assert.throws(()=>validateSessionCorrectionReceipt(a,changed));}
});
