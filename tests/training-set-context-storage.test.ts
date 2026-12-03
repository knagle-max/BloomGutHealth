import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {randomBytes,randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import {drizzle} from 'drizzle-orm/pglite';
import {ExperienceStorage} from '../server/experience-storage';
import {registerExperienceRoutes} from '../server/experience-routes';
import {activitySchema,trainingSessionSchema} from '../shared/experience';
import {experienceRecords} from '../shared/schema';
import {encryptPrecision} from '../server/precision-crypto';
import {activityRoutinePlanSchema} from '../shared/experience';
import {activityProjection} from '../shared/activity-capture';
import {setContextHeader,setContextVersion} from '../shared/training-set-context';

for(const qualitative of [false,true])test(`encrypted ${qualitative?'qualitative':'numeric'} set context survives corrections, old clients, export and account isolation`,async()=>{
 const oldKey=process.env.PRECISION_DATA_KEY;process.env.PRECISION_DATA_KEY=randomBytes(32).toString('base64');
 const pg=new PGlite();let server:ReturnType<ReturnType<typeof express>['listen']>|undefined;
 try{
  await pg.exec("CREATE TABLE users(id varchar PRIMARY KEY);INSERT INTO users VALUES('a'),('b');");
  await pg.exec(readFileSync(new URL('../migrations/0004_experience.sql',import.meta.url),'utf8'));
  const store=new ExperienceStorage(drizzle(pg)as any);
  const context={version:1 as const,convention:qualitative?'external-total' as const:'per-dumbbell' as const,equipmentKey:qualitative?`qualitative:${randomUUID()}:equipment.resistance-band`:'Synthetic adjustable pair',setRole:'working' as const,effortRpe:7,...(!qualitative?{equipmentReferences:[{role:'attachment' as const,equipmentKey:'synthetic-gym:rope',label:'Synthetic rope',quantity:1},{role:'support' as const,equipmentKey:'synthetic-gym:bench',label:'Synthetic bench',quantity:1}]}:{})};
  const set={id:randomUUID(),exercise:'Bench press',reps:8,loadKg:qualitative?null:20,completed:true,loadContext:context};
  const base={title:'Synthetic strength session',startsAt:'2026-10-27T12:00:00Z',minutes:30,intensity:'moderate',discipline:'strength-power'};
  const saved=await store.createSession('a',trainingSessionSchema.parse({...base,actualSets:{version:1,sets:[set]}}),randomUUID());
  const app=express();app.use(express.json());registerExperienceRoutes(app,((req:any,res:any,next:any)=>{req.session={userId:req.get('x-user')};return req.session.userId?next():res.sendStatus(401);})as any,store as any,{}as any);
  server=app.listen(0,'127.0.0.1');await new Promise<void>(resolve=>server!.once('listening',resolve));
  const origin=`http://127.0.0.1:${(server.address()as any).port}/api/experience`;
  const request=async(path:string,method='GET',body?:unknown,user='a',aware=false)=>{
   const response=await fetch(origin+path,{method,headers:{'content-type':'application/json','x-user':user,...(aware?{[setContextHeader]:setContextVersion}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
   return{status:response.status,vary:response.headers.get('vary'),body:await response.json()as any};
  };
  const legacy=await request('/records?kind=session');assert.equal(legacy.status,200);assert.match(legacy.vary!,/X-Bloom-Set-Fields/i);assert.equal(legacy.body[0].payload.actualSets.sets[0].loadContext,undefined);
  const v1=await fetch(origin+'/records?kind=session',{headers:{'x-user':'a',[setContextHeader]:'load-context-v1'}});assert.equal((await v1.json()as any)[0].payload.actualSets.sets[0].loadContext,undefined,'Older strict load-context clients receive a compatible projection');
  const v2=await fetch(origin+'/records?kind=session',{headers:{'x-user':'a',[setContextHeader]:'load-context-v2'}});assert.equal((await v2.json()as any)[0].payload.actualSets.sets[0].loadContext,undefined,'v2 strict readers cannot receive new reference fields');
  const aware=await request('/records?kind=session','GET',undefined,'a',true);assert.deepEqual(aware.body[0].payload.actualSets.sets[0].loadContext,context);assert.equal(aware.body[0].payload.actualSets.sets[0].loadKg,qualitative?null:20);
  if(!qualitative){
   const corrected={...context,equipmentReferences:context.equipmentReferences!.map(r=>({...r,label:'Corrected rope',quantity:2}))};
   const change=await request('/records/'+saved.id,'PUT',{kind:'session',payload:{...aware.body[0].payload,actualSets:{version:1,sets:[{...set,loadContext:corrected}]}}},'a',true);assert.equal(change.status,200);assert.deepEqual(change.body.payload.actualSets.sets[0].loadContext,corrected);assert.equal(change.body.payload.actualSets.sets[0].loadKg,20);assert.equal(change.body.payload.actualSets.sets[0].completed,true);assert.equal(change.body.payload.actualSets.sets[0].id,set.id);
   assert.equal((await request('/records/'+saved.id,'PUT',{kind:'session',payload:{...aware.body[0].payload,actualSets:{version:1,sets:[set]}}},'a',true)).status,200);
  }
  const edit={kind:'session',payload:{...legacy.body[0].payload,minutes:35,actualSets:{version:1,sets:[{...legacy.body[0].payload.actualSets.sets[0],reps:9}]}}};
  const updated=await request('/records/'+saved.id,'PUT',edit);assert.equal(updated.status,200);assert.equal(updated.body.payload.actualSets.sets[0].loadContext,undefined);
  const source=()=>store.getExperienceRecords('a','session');
  assert.deepEqual((await source())[0].payload.actualSets?.sets[0].loadContext,context);
  assert.equal((await source())[0].payload.actualSets?.sets[0].reps,9);
  const exported=await request('/export');assert.deepEqual(exported.body.records[0].payload.actualSets.sets[0].loadContext,context);
  assert.deepEqual((await request('/records','GET',undefined,'b',true)).body,[]);
  assert.equal((await request('/records/'+saved.id,'PUT',edit,'b',true)).status,404);
  const raw=await pg.query('SELECT encrypted_payload FROM experience_records');assert.doesNotMatch(JSON.stringify(raw.rows),/Synthetic adjustable|qualitative:|Bench press|loadContext/);
  const noId={...set,id:undefined};assert.equal((await request('/records/'+saved.id,'PUT',{kind:'session',payload:{...base,actualSets:{version:1,sets:[noId]}}},'a',true)).status,400);
  const clear=await request('/records/'+saved.id,'PUT',{...edit,payload:{...edit.payload,actualSets:{version:1,sets:[{...set,loadContext:null}]}}},'a',true);assert.equal(clear.status,200);assert.equal((await source())[0].payload.actualSets?.sets[0].loadContext,null);
  await store.updateExperienceRecord('a',saved.id,{kind:'session',payload:trainingSessionSchema.parse({...base,actualSets:{version:1,sets:[set]}})});
  const changed=await request('/records/'+saved.id,'PUT',{...edit,payload:{...edit.payload,actualSets:{version:1,sets:[{...legacy.body[0].payload.actualSets.sets[0],exercise:'Squat'}]}}},'a',true);assert.equal(changed.status,200);assert.equal((await source())[0].payload.actualSets?.sets[0].loadContext,undefined);
  const parts=[{id:randomUUID(),title:'Bench press',activityId:'strength',match:'reported' as const,minutes:null,distanceM:null,actualSets:{version:1 as const,sets:[set]}}];
  const activity=await store.createActivity('a',activitySchema.parse({...activityProjection(parts),startedAt:base.startsAt,components:{version:1,items:parts}}),randomUUID());
  const oldActivity=(await request('/records?kind=activity')).body[0];
  const compound=await request('/records/'+activity.id,'PUT',{kind:'activity',payload:{...oldActivity.payload,notes:'Synthetic unaware edit'}});assert.equal(compound.status,200);
  const storedActivity=(await store.getExperienceRecords('a','activity'))[0];
  assert.deepEqual(storedActivity.payload.components?.items[0].actualSets?.sets[0].loadContext,context);
  assert.deepEqual(storedActivity.payload.actualSets?.sets[0].loadContext,context);
  const {components,...aggregateOnly}=oldActivity.payload;
  const unawareAggregate=await request('/records/'+activity.id,'PUT',{kind:'activity',payload:{...aggregateOnly,notes:'Synthetic legacy aggregate edit'}});assert.equal(unawareAggregate.status,200,'Stripped metadata must not cause false component-review conflicts');
  const explicitClear={...oldActivity.payload,components:{...components,items:components.items.map((part:any)=>({...part,actualSets:{...part.actualSets,sets:part.actualSets.sets.map((row:any)=>({...row,loadContext:null}))}}))}};
  assert.equal((await request('/records/'+activity.id,'PUT',{kind:'activity',payload:explicitClear},'a',true)).status,200);
  assert.equal((await store.getExperienceRecords('a','activity'))[0].payload.actualSets?.sets[0].loadContext,null);
  const plan=activityRoutinePlanSchema.parse({version:1,revision:randomUUID(),name:'Synthetic routine',components:{version:1,items:parts.map(part=>({...part,actualSets:{version:1,sets:[{...set,loadContext:{...context,effortRpe:null},completed:false,state:'planned'}]}}))},weekdays:[1],timeZone:'UTC',effectiveFrom:'2026-10-01',effectiveTo:null,preferredTime:null,paused:false,stepTarget:null});
  const routineActual=activitySchema.parse({...activityProjection(parts),components:{version:1,items:parts},startedAt:base.startsAt,routineSource:{routineId:'synthetic-routine',revision:plan.revision,localDate:'2026-10-27',scheduledDate:'2026-10-27',occurrenceRevision:null,timeZone:'UTC',confirmedPerformed:true,timestampBasis:'log-time',planSnapshot:plan}});
  await drizzle(pg).insert(experienceRecords).values({id:'synthetic-routine-actual',userId:'a',kind:'activity',encryptedPayload:encryptPrecision(routineActual,'a')});
  const oldRoutine=(await request('/records?kind=activity')).body.find((record:any)=>record.id==='synthetic-routine-actual');
  const routineEdit=await request('/records/synthetic-routine-actual','PUT',{kind:'activity',payload:{...oldRoutine.payload,notes:'Synthetic old-reader routine edit'}});assert.equal(routineEdit.status,200,'Unaware plan snapshots preserve immutable source context without false conflict');
  const retained=(await store.getExperienceRecords('a','activity')).find(record=>record.id==='synthetic-routine-actual');assert.deepEqual(retained?.payload.routineSource?.planSnapshot.components.items[0].actualSets?.sets[0].loadContext,{...context,effortRpe:null});
  const empty=await request('/records/'+saved.id,'PUT',{kind:'session',payload:{...base,actualSets:{version:1,sets:[]}}},'a',true);assert.equal(empty.status,200);assert.deepEqual((await source())[0].payload.actualSets?.sets,[]);
 }finally{if(server){server.closeAllConnections();await new Promise<void>(resolve=>server!.close(()=>resolve()));}await pg.close();if(oldKey===undefined)delete process.env.PRECISION_DATA_KEY;else process.env.PRECISION_DATA_KEY=oldKey;}
});
