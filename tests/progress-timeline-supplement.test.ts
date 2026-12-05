import test from 'node:test';
import assert from 'node:assert/strict';
import {projectProgressTimeline} from '../shared/progress-timeline';
const at='2026-12-01T12:00:00Z',now=new Date('2026-12-02T12:00:00Z');
const value={takenAt:at,confirmedAt:at,confirmedTaken:true as const,servings:null,label:null,unlabelled:{name:'Synthetic supplement',servingDescription:'capsule'},mineralBasis:{iron_mg:'unknown',magnesium_mg:'unknown',zinc_mg:'unknown'},formulation:{labelVersion:'Synthetic version',batch:null}};
const record={id:'c'.repeat(64),userId:'a',kind:'supplement-intake',createdAt:at,updatedAt:at,payload:{version:1,valueKind:'confirmed-supplement-consumption',intentId:'00000000-0000-4000-8000-000000000001',revision:'00000000-0000-4000-8000-000000000002',lifecycleId:'00000000-0000-4000-8000-000000000003',original:value,current:value,corrections:[]}};
const envelope=(rows:unknown[],ownerId='a',available=true)=>({ownerId,available,rows});
const project=(rows:unknown[],owner='a',available=true)=>projectProgressTimeline('a',envelope([]),envelope([]),now,envelope(rows,owner,available));
test('Confirmed intake projects one current event, unknown amount and source identities without inventing label nutrition',()=>{
 const before=JSON.stringify(record),r=project([record]);assert.equal(r.rows.length,1);const row=r.rows[0];assert.equal(row.kind,'supplement');assert.equal(row.at,at);assert.equal(row.sourceTimeZone,null);assert.equal(row.minutes,null);assert.equal(row.supplement?.servings,null);assert.equal(row.supplement?.revision,record.payload.revision);assert.equal(row.supplement?.labelVersion,'Synthetic version');assert.equal(row.href,'/nutrition?intake='+record.id+'#supplement-intakes');assert.equal(JSON.stringify(record),before);assert.ok(!JSON.stringify(row).includes('mineralBasis'));
});
test('Intake corrections replace rather than multiply events; unavailable, foreign, future and unconfirmed facts abstain',()=>{
 const revision='00000000-0000-4000-8000-000000000004',changedAt='2026-12-02T10:00:00Z',current={...value,servings:3,confirmedAt:changedAt},corrected={...record,updatedAt:changedAt,payload:{...record.payload,revision,current,corrections:[{revision,changedAt,value:current}]}};
 assert.equal(project([corrected]).rows.length,1);assert.equal(project([corrected]).rows[0].supplement?.servings,3);assert.equal(project([record,corrected]).rows.length,0);assert.equal(project([]).rows.length,0);assert.equal(project([record],'b').rows.length,0);assert.equal(project([{...record,userId:'b'}]).rows.length,0);assert.equal(project([record],'a',false).rows.length,0);
 for(const invalid of[{...value,confirmedTaken:false},{...value,takenAt:'2026-12-02T11:00:00Z'}, {...value,takenAt:'2027-01-01T00:00:00Z',confirmedAt:'2027-01-01T00:00:00Z'}])assert.equal(project([{...record,payload:{...record.payload,original:invalid,current:invalid}}]).rows.length,0);
});
