import test from 'node:test';
import assert from 'node:assert/strict';
import {projectProgressTimeline} from '../shared/progress-timeline';
const instant='2026-12-01T12:00:00Z',now=new Date('2026-12-02T12:00:00Z');
const food=(id='same')=>({id,userId:'a',mealText:'Synthetic meal',loggedAt:instant,mealContext:{eatenAt:instant,timeZone:'UTC'}});
const activity=(id='same')=>({id,kind:'activity',createdAt:'2026-12-02T09:00:00Z',updatedAt:'2026-12-02T10:00:00Z',payload:{title:'Synthetic walk',startedAt:'2026-12-01T13:00:00Z',minutes:null,notes:'',source:'manual',timeZone:null}});
const view=(rows:unknown[],ownerId='a',available=true)=>({ownerId,available,rows});
test('Timeline preserves source identities, occurrence/recording clocks and explicit unknowns without source writes',()=>{
 const meals=[food()],records=[activity(),{id:'planned',kind:'session',payload:{status:'planned'}}],before=JSON.stringify([meals,records]);const r=projectProgressTimeline('a',view(meals),view(records),now);
 assert.deepEqual(r.rows.map(x=>x.key),['activity:same','food:same']);assert.equal(r.rows[0].recordedAt,'2026-12-02T09:00:00Z');assert.equal(r.rows[0].updatedAt,'2026-12-02T10:00:00Z');assert.equal(r.rows[0].minutes,null);assert.equal(r.rows[1].timeBasis,'reported-occurrence');assert.equal(r.rows[1].href,'/nutrition?meal=same');assert.equal(r.rows[0].href,'/activity?record=same');assert.equal(JSON.stringify([meals,records]),before);
 const legacy=projectProgressTimeline('a',view([{...food(),mealContext:null}]),view([]),now);assert.equal(legacy.rows[0].timeBasis,'recorded-timestamp');assert.equal(legacy.rows[0].sourceTimeZone,null);
});
test('Independent unavailable and wrong-owner sources never leak stale data or become a false empty/normal state',()=>{
 const r=projectProgressTimeline('a',view([food()],'b'),view([activity()]),now);assert.deepEqual(r.rows.map(x=>x.kind),['activity']);assert.equal(r.sources.food,'unavailable');assert.equal(projectProgressTimeline('a',view([food()],'a',false),view([]),now).rows.length,0);assert.equal(projectProgressTimeline('a',view([{...food(),userId:'b'}]),view([]),now).rows.length,0);
});
test('Corrections/deletions replace projections; ambiguous IDs, incomplete and future clocks abstain without fake time',()=>{
 const corrected={...activity(),payload:{...activity().payload,title:'Synthetic corrected walk',minutes:10}};assert.equal(projectProgressTimeline('a',view([]),view([corrected]),now).rows[0].minutes,10);assert.deepEqual(projectProgressTimeline('a',view([]),view([]),now).rows,[]);
 assert.equal(projectProgressTimeline('a',view([]),view([activity(),activity()]),now).rows.length,1);const conflict=projectProgressTimeline('a',view([]),view([activity(),corrected]),now);assert.equal(conflict.rows.length,0);assert.equal(conflict.withheld.conflict,1);
 const r=projectProgressTimeline('a',view([{...food('date-only'),loggedAt:'2026-12-01'},{...food('future'),loggedAt:'2027-01-01T12:00:00Z'}]),view([]),now);assert.equal(r.rows.length,0);assert.equal(r.withheld.invalid,1);assert.equal(r.withheld.future,1);
});

test('Timeline calendar filters preserve real gaps and current-time bounds rather than interpolating records',async()=>{
 const {timelinePeriod}=await import('../shared/progress-timeline');const rows=projectProgressTimeline('a',view([food()]),view([activity()]),now).rows;
 assert.equal(timelinePeriod(rows,7,now).length,2);assert.equal(timelinePeriod(rows,7,new Date('2027-01-01T12:00:00Z')).length,0);assert.equal(timelinePeriod(rows,'all',now).length,2);assert.deepEqual(timelinePeriod(rows,'all',new Date('2026-01-01T00:00:00Z')),[]);
});
