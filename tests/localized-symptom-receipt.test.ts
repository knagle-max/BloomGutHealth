import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {validateLocalizedSymptomReceipt} from '../shared/localized-symptom-receipt';
import {localizedSymptomSchema,symptomRegionSource,symptomRegionChoices} from '../shared/localized-symptoms';
const payload=localizedSymptomSchema.parse({version:1,lifecycleId:randomUUID(),revision:randomUUID(),previousRevision:null,type:'soreness',location:{source:symptomRegionSource,view:'front',regionId:symptomRegionChoices.front[0].id,laterality:'unspecified'},observedAt:'2026-12-01T12:00:00Z',timeZone:'UTC',onsetAt:null,severity:0,durationMinutes:null,ongoing:null,notes:'Synthetic observation',source:'user-reported'});
const receipt={id:randomUUID(),kind:'localized-symptom',payload,createdAt:'2026-12-01T12:01:00Z',updatedAt:'2026-12-01T12:01:00Z'};
test('only a matching canonical symptom receipt may confirm the held create/correction',()=>{
 assert.equal(validateLocalizedSymptomReceipt(receipt,{payload},'a').id,receipt.id);
 assert.equal(validateLocalizedSymptomReceipt(receipt,{id:receipt.id,payload},'a').payload.severity,0);
 for(const bad of [{},null,{...receipt,kind:'activity'},{...receipt,id:''},{...receipt,payload:{...payload,severity:4}},{...receipt,payload:{...payload,revision:randomUUID()}},{...receipt,payload:{...payload,lifecycleId:randomUUID()}},{...receipt,payload:{...payload,durationMinutes:0}},{...receipt,userId:'b'},{...receipt,updatedAt:'invalid'}])assert.throws(()=>validateLocalizedSymptomReceipt(bad,{payload},'a'));
 assert.throws(()=>validateLocalizedSymptomReceipt(receipt,{id:randomUUID(),payload},'a'));
 assert.throws(()=>validateLocalizedSymptomReceipt(receipt,{payload},''));
});
