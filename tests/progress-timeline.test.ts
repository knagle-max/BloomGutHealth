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

const symptom=(id='observation')=>({id,kind:'localized-symptom',createdAt:'2026-12-02T09:00:00Z',updatedAt:'2026-12-02T10:00:00Z',payload:{version:1,lifecycleId:'00000000-0000-4000-8000-000000000001',revision:'00000000-0000-4000-8000-000000000002',previousRevision:null,type:'pain',location:{source:'bva-0087-0089-v1',view:'front',regionId:'front-head',laterality:'left'},observedAt:instant,timeZone:'UTC',onsetAt:null,severity:0,durationMinutes:null,ongoing:null,notes:'Synthetic private note excluded from timeline',source:'user-reported'}});
test('Localized observations project reported occurrence and original identity, not creation time, diagnoses or private notes',async()=>{
 const {symptomRegionChoices}=await import('../shared/localized-symptoms');const source=symptom();source.payload.location.regionId=symptomRegionChoices.front[0].id;const before=JSON.stringify(source);
 const result=projectProgressTimeline('a',view([]),view([source]),now);assert.equal(result.rows.length,1);const row=result.rows[0];assert.equal(row.kind,'symptom');assert.equal(row.at,instant);assert.equal(row.recordedAt,source.createdAt);assert.equal(row.sourceTimeZone,'UTC');assert.equal(row.minutes,null);assert.equal(row.observation?.severity,0);assert.match(row.title,/Pain.*left/i);assert.ok(row.title.includes(symptomRegionChoices.front[0].label));assert.equal(row.href,'/pain-preview?record=observation#history');assert.equal(JSON.stringify(source),before);assert.ok(!JSON.stringify(row).includes(source.payload.notes));
 const unknown={...source,payload:{...source.payload,severity:null,timeZone:null}};assert.equal(projectProgressTimeline('a',view([]),view([unknown]),now).rows[0].observation?.severity,null);
 const corrected={...source,payload:{...source.payload,type:'stiffness',severity:3}};assert.match(projectProgressTimeline('a',view([]),view([corrected]),now).rows[0].title,/Stiffness/);assert.equal(projectProgressTimeline('a',view([]),view([source,corrected]),now).withheld.conflict,1);assert.equal(projectProgressTimeline('a',view([]),view([]),now).rows.length,0);
 assert.equal(projectProgressTimeline('a',view([]),view([{...source,userId:'other'}]),now).rows.length,0);assert.equal(projectProgressTimeline('a',view([]),view([source],'other'),now).rows.length,0);assert.equal(projectProgressTimeline('a',view([]),view([source],'a',false),now).rows.length,0);
 for(const payload of [{...source.payload,observedAt:''},{...source.payload,location:{...source.payload.location,regionId:'invented'}},{...source.payload,severity:11}])assert.equal(projectProgressTimeline('a',view([]),view([{...source,payload}]),now).rows.length,0);
 assert.equal(projectProgressTimeline('a',view([]),view([{...source,payload:{...source.payload,observedAt:'2027-01-01T00:00:00Z'}}]),now).withheld.future,1);
});

const checkin=(date='2026-12-01',id='review')=>({id,kind:'checkin',createdAt:'2026-12-02T09:00:00Z',updatedAt:'2026-12-02T10:00:00Z',payload:{date,mode:'everyday',energy:0,hunger:3,digestion:6,sleepHours:0,soreness:null,adherence:2,focus:'Synthetic private focus',notes:'Synthetic private reflection',professionalReview:false}});
test('Check-ins reuse date-only sleep history without turning review dates into observation times or overnight intervals',()=>{
 const source=checkin(),before=JSON.stringify(source),result=projectProgressTimeline('a',view([]),view([source]),now);assert.equal(result.rows.length,1);const row=result.rows[0];assert.equal(row.kind,'checkin');assert.equal(row.precision,'date');assert.equal(row.at,'2026-12-01');assert.equal(row.timeBasis,'reported-review-date');assert.equal(row.sourceTimeZone,null);assert.equal(row.minutes,null);assert.deepEqual(row.checkin,{sleepHours:0,energy:0});assert.equal(row.href,'/weekly-review?checkin=review');assert.equal(row.recordedAt,source.createdAt);assert.ok(!JSON.stringify(row).includes(source.payload.notes));assert.ok(!JSON.stringify(row).includes(source.payload.focus));assert.equal(JSON.stringify(source),before);
 const changed={...source,payload:{...source.payload,sleepHours:7}};assert.equal(projectProgressTimeline('a',view([]),view([changed]),now).rows[0].checkin?.sleepHours,7);assert.equal(projectProgressTimeline('a',view([]),view([source,changed]),now).rows.length,0);assert.equal(projectProgressTimeline('a',view([]),view([]),now).rows.length,0);
 assert.equal(projectProgressTimeline('a',view([]),view([source],'other'),now).rows.length,0);assert.equal(projectProgressTimeline('a',view([]),view([{...source,userId:'other'}]),now).rows.length,0);assert.equal(projectProgressTimeline('a',view([]),view([source],'a',false),now).rows.length,0);
 assert.equal(projectProgressTimeline('a',view([]),view([checkin('2026-02-30')]),now).withheld.invalid,1);assert.equal(projectProgressTimeline('a',view([]),view([checkin('2027-01-01')]),now).withheld.future,1);
});
test('Date-only filtering and ordering preserve calendar dates west/east of UTC and across daylight saving boundaries',async()=>{
 const {timelinePeriod}=await import('../shared/progress-timeline'),originalZone=process.env.TZ;
 try{for(const zone of ['UTC','America/Los_Angeles','Pacific/Kiritimati']){process.env.TZ=zone;const clock=new Date('2026-12-02T00:30:00Z'),day=[clock.getFullYear(),String(clock.getMonth()+1).padStart(2,'0'),String(clock.getDate()).padStart(2,'0')].join('-');const source=checkin(day),r=projectProgressTimeline('a',view([]),view([source]),clock);assert.equal(r.rows[0].at,day);assert.equal(timelinePeriod(r.rows,7,clock).length,1);assert.equal(timelinePeriod(r.rows,'all',clock).length,1);assert.equal(projectProgressTimeline('a',view([]),view([checkin('2026-12-03')]),clock).rows.length,0);}
 process.env.TZ='America/Los_Angeles';const clock=new Date('2026-11-02T12:00:00-08:00'),r=projectProgressTimeline('a',view([]),view([checkin('2026-10-27','included'),checkin('2026-10-26','excluded')]),clock);assert.deepEqual(timelinePeriod(r.rows,7,clock).map(row=>row.sourceId),['included']);
 const mixed=projectProgressTimeline('a',view([food()]),view([checkin(),activity()]),now);assert.equal(mixed.rows[0].kind,'checkin');assert.equal(mixed.rows[0].at,'2026-12-01');assert.equal(mixed.rows[1].kind,'activity');
 }finally{if(originalZone===undefined)delete process.env.TZ;else process.env.TZ=originalZone;}
});

const session=(id='session-source',status='completed')=>({id,kind:'session',createdAt:'2026-12-02T09:00:00Z',updatedAt:'2026-12-02T10:00:00Z',payload:{title:'Synthetic training',startsAt:instant,minutes:35,intensity:'moderate',discipline:'strength-power',status,notes:'Synthetic private session note',rpe:null}});
test('Completed training sessions project their original occurrence and source identity, not plans or inferred set completion',()=>{
 const source=session(),before=JSON.stringify(source),result=projectProgressTimeline('a',view([]),view([source,session('plan','planned'),session('cancel','cancelled')]),now);assert.equal(result.rows.length,1);const row=result.rows[0];assert.equal(projectProgressTimeline('a',view([]),view([source,session('session-source','planned')]),now).rows.length,0);assert.equal(row.kind,'session');assert.equal(row.key,'session:session-source');assert.equal(row.at,instant);assert.equal(row.minutes,35);assert.equal(row.sourceTimeZone,null);assert.equal(row.timeBasis,'reported-occurrence');assert.equal(row.href,'/athlete?session=session-source');assert.equal(row.recordedAt,source.createdAt);assert.equal(row.updatedAt,source.updatedAt);assert.ok(!JSON.stringify(row).includes(source.payload.notes));assert.equal(JSON.stringify(source),before);
});
test('Training timeline updates abstain on invalid/future/conflicting sources and never expose a different account',()=>{
 const source=session(),changed={...source,payload:{...source.payload,title:'Synthetic correction',minutes:45}};assert.equal(projectProgressTimeline('a',view([]),view([changed]),now).rows[0].minutes,45);assert.equal(projectProgressTimeline('a',view([]),view([source,changed]),now).withheld.conflict,1);assert.equal(projectProgressTimeline('a',view([]),view([]),now).rows.length,0);assert.equal(projectProgressTimeline('a',view([]),view([source],'b'),now).rows.length,0);assert.equal(projectProgressTimeline('a',view([]),view([{...source,userId:'b'}]),now).rows.length,0);assert.equal(projectProgressTimeline('a',view([]),view([source],'a',false),now).rows.length,0);
 const future={...source,payload:{...source.payload,startsAt:'2027-01-01T00:00:00Z'}};assert.equal(projectProgressTimeline('a',view([]),view([future]),now).withheld.future,1);for(const payload of[{...source.payload,startsAt:''},{...source.payload,minutes:null},{...source.payload,status:'unknown'}])assert.equal(projectProgressTimeline('a',view([]),view([{...source,payload}]),now).rows.length,0);
});

test('Training overview totals only admitted completed sessions in the chosen calendar window, never manual activity or missing days',async()=>{
 const {summarizeTrainingPeriod}=await import('../shared/progress-timeline');
 const rows=projectProgressTimeline('a',view([]),view([session(),session('second'),session('plan','planned'),activity(),{...session('older'),payload:{...session().payload,startsAt:'2026-11-10T12:00:00Z'}}]),now).rows;
 const summary=summarizeTrainingPeriod(rows,7,now);assert.equal(summary.sessions,2);assert.equal(summary.minutes,70);assert.equal(summary.days,1);assert.equal(summary.rows.length,2);
 assert.equal(summarizeTrainingPeriod(rows,28,now).minutes,105);assert.equal(summarizeTrainingPeriod([],7,now).minutes,null);assert.equal(summarizeTrainingPeriod(rows,7,new Date('2027-01-01T00:00:00Z')).minutes,null);
 const corrected=projectProgressTimeline('a',view([]),view([{...session(),payload:{...session().payload,minutes:40}}]),now).rows;assert.equal(summarizeTrainingPeriod(corrected,7,now).minutes,40);
});
