import test from 'node:test';
import assert from 'node:assert/strict';
import {checkinSchema} from '../shared/experience';
import {validateCheckinSaveReceipt,findCheckinSaveSource} from '../shared/checkin-save-receipt';
const payload=checkinSchema.parse({date:'2026-12-01',mode:'everyday',energy:0,hunger:3,digestion:6,sleepHours:0,soreness:null,adherence:2,focus:'Synthetic focus',notes:'Synthetic check-in',professionalReview:false});
const source={id:'synthetic-checkin',kind:'checkin',payload,createdAt:'2026-12-01T12:00:00Z',updatedAt:'2026-12-01T12:00:00Z'};
test('Check-in success requires the full canonical source and every submitted value, including zero and missing soreness',()=>{
 assert.equal(validateCheckinSaveReceipt(source,payload,'actor',source.id).payload.sleepHours,0);
 for(const bad of [{},null,{...source,id:''},{...source,kind:'activity'},{...source,payload:{...payload,date:'2026-12-02'}},{...source,payload:{...payload,mode:'athlete'}},{...source,payload:{...payload,sleepHours:7}},{...source,payload:{...payload,soreness:0}},{...source,payload:{...payload,notes:'Different synthetic entry'}},{...source,userId:'other'},{...source,accountScope:'other'},{...source,updatedAt:'unknown'}])assert.throws(()=>validateCheckinSaveReceipt(bad,payload,'actor'));
 assert.throws(()=>validateCheckinSaveReceipt(source,payload,'actor','different-id'));assert.throws(()=>validateCheckinSaveReceipt(source,payload,''));
});
test('Read recovery abstains on missing, partial, foreign or ambiguous sources and distinguishes finding from matching',()=>{
 assert.equal(findCheckinSaveSource([source],payload,'actor').id,source.id);
 for(const bad of [{},[],[source,source],[{...source,userId:'other'}],[{...source,payload:{...payload,date:'2026-12-02'}}],[{...source,payload:{date:payload.date,mode:payload.mode}}]])assert.throws(()=>findCheckinSaveSource(bad,payload,'actor'));
 const changed={...source,payload:{...payload,sleepHours:8}};assert.equal(findCheckinSaveSource([changed],payload,'actor').id,source.id);assert.throws(()=>validateCheckinSaveReceipt(changed,payload,'actor',source.id));
});

test('The separate source-governed focus response is retained without becoming part of a check-in save command',()=>{
 const feedback={version:1 as const,response:'liked' as const,focus:payload.focus,date:payload.date,mode:payload.mode,recordedAt:'2026-12-01T12:00:00Z',receiptHash:'a'.repeat(64),previousRevision:'b'.repeat(64)},withFeedback={...source,payload:{...payload,focusFeedback:feedback}};assert.deepEqual(validateCheckinSaveReceipt(withFeedback,payload,'actor').payload.focusFeedback,feedback);assert.throws(()=>validateCheckinSaveReceipt(withFeedback,withFeedback.payload,'actor'));
});
