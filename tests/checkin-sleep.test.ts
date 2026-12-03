import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {PGlite} from '@electric-sql/pglite';
import {drizzle} from 'drizzle-orm/pglite';
import {readFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {ExperienceStorage} from '../server/experience-storage';
import {registerExperienceRoutes} from '../server/experience-routes';
import {collectPrivateInvestigationSnapshot} from '../server/biological-investigation-snapshot';
import {weeklyReview} from '../shared/practical-planner';
import {sleepCorrectionKey,projectSleepHistory} from '../shared/checkin-sleep';
import {checkinSchema} from '../shared/experience';
const payload=checkinSchema.parse({date:'2026-12-01',mode:'everyday',energy:5,hunger:3,digestion:8,sleepHours:7,adherence:4,focus:'Synthetic focus',notes:'Synthetic note'});
async function fixture(){const prior=process.env.PRECISION_DATA_KEY;process.env.PRECISION_DATA_KEY=randomBytes(32).toString('base64');const pg=new PGlite();await pg.exec("CREATE TABLE users(id varchar PRIMARY KEY);INSERT INTO users VALUES('a'),('b');");await pg.exec(readFileSync('migrations/0004_experience.sql','utf8'));const store=new ExperienceStorage(drizzle(pg)as any);return{store,close:async()=>{await pg.close();if(prior===undefined)delete process.env.PRECISION_DATA_KEY;else process.env.PRECISION_DATA_KEY=prior;}};}
test('sleep correction preserves owned answers and safely retries; weekly and private source projections follow the correction',async()=>{
 const f=await fixture(),{store}=f;try{const record=await store.insertExperienceRecord('a',{kind:'checkin',payload});
 const snapshot=()=>collectPrivateInvestigationSnapshot({actor:'a',purpose:'personal-wellness',window:{date:'2026-12-01',timeZone:'UTC'},authorize:async()=>true,store:{getUser:async()=>({id:'a'}),getPrecisionContext:async()=>({}),getPrecisionRecords:async()=>[],getMeals:async()=>[],getExperienceRecords:(actor:string,kind:any)=>store.getExperienceRecords(actor,kind)}as any});
 const before=await snapshot();assert.equal(before.facts.find(v=>'metric'in v&&v.metric==='sleepHours')?.amount,7);
 const initial=(await store.getCheckinSleep('a',record.id))!;assert.equal(await store.getCheckinSleep('b',record.id),null);
 const command={sleepHours:0,sourceRevision:initial.revision},key=await sleepCorrectionKey(record.id,command),saved=await store.putCheckinSleep('a',record.id,command,key);assert.equal(saved!.sleepHours,0);const timestamp=(await store.getCheckinRecord('a',record.id))!.updatedAt;
 assert.equal((await store.putCheckinSleep('a',record.id,command,key))!.changed,false);assert.equal((await store.getCheckinRecord('a',record.id))!.updatedAt,timestamp);assert.deepEqual((await store.getCheckinRecord('a',record.id))!.payload,{...payload,sleepHours:0});
 const after=await snapshot();assert.notEqual(after.sourceEpoch,before.sourceEpoch);assert.equal(after.facts.find(v=>'metric'in v&&v.metric==='sleepHours')?.amount,0);assert.equal(after.externalTransferPermitted,false);assert.equal(weeklyReview(await store.getExperienceRecords('a'),'everyday','2026-12-01').metrics.find(m=>m.key==='sleepHours')?.current,0);
 const current=(await store.getCheckinSleep('a',record.id))!;await store.updateExperienceRecord('a',record.id,{kind:'checkin',payload:{...payload,sleepHours:0,energy:9,notes:'New synthetic note'}});
 const stale={sleepHours:8,sourceRevision:current.revision};await assert.rejects(store.putCheckinSleep('a',record.id,stale,await sleepCorrectionKey(record.id,stale)));
 const fresh=(await store.getCheckinSleep('a',record.id))!,change={sleepHours:8,sourceRevision:fresh.revision};await store.putCheckinSleep('a',record.id,change,await sleepCorrectionKey(record.id,change));await assert.rejects(store.putCheckinSleep('a',record.id,command,key));assert.equal((await store.getCheckinRecord('a',record.id))!.payload.notes,'New synthetic note');assert.equal((await store.getCheckinRecord('a',record.id))!.payload.energy,9);
 assert.equal(await store.putCheckinSleep('b',record.id,command,key),null);assert.equal((await store.getExperienceRecords('a','checkin')).length,1);await store.deleteExperienceRecord('a',record.id);assert.equal(await store.getCheckinSleep('a',record.id),null);
 }finally{await f.close();}
});
test('date-only sleep history retains explicit zero and separate modes, with invalid, missing, future and foreign sources withheld',()=>{
 const row={id:'one',kind:'checkin',payload:{...payload,sleepHours:0,energy:0}},result=projectSleepHistory('a','a',[row,row,{id:'two',kind:'checkin',payload:{...payload,mode:'athlete'}},{id:'future',kind:'checkin',payload:{...payload,date:'2026-12-04'}},{id:'missing',kind:'checkin',payload:{...payload,sleepHours:null}}],'2026-12-03');assert.equal(result.rows.length,2);assert.equal(result.rows[0].sleepHours,0);assert.equal(result.rows[0].energy,0);assert.equal(result.rows[0].soreness,null);assert.equal(result.future,1);assert.equal(result.unsupported,1);
 assert.equal(projectSleepHistory('a','b',[row],'2026-12-03').rows.length,0);assert.equal(projectSleepHistory('a','a',[{...row,userId:'b'}],'2026-12-03').ready,false);assert.equal(projectSleepHistory('a','a',[row,{...row,payload:{...payload,sleepHours:9}}],'2026-12-03').rows.length,0);
});
test('sleep HTTP API rejects unauthenticated, foreign, extra-field, invalid-range and mismatched-key writes; verified retries are no-ops',async()=>{
 const f=await fixture(),{store}=f;let server:any;try{const row=await store.insertExperienceRecord('a',{kind:'checkin',payload}),app=express();app.use(express.json());registerExperienceRoutes(app,((req:any,res:any,next:any)=>{const actor=req.get('x-synthetic-actor');if(!actor)return res.sendStatus(401);req.session={userId:actor};next();})as any,store as any,{}as any);server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));const url=`http://127.0.0.1:${server.address().port}/api/experience/checkins/${row.id}/sleep`;
 const request=async(method:string,body?:unknown,key?:string,actor='a')=>{const r=await fetch(url,{method,headers:{'content-type':'application/json',...(actor?{'x-synthetic-actor':actor}:{}),...(key?{'Idempotency-Key':key}:{})},...(body?{body:JSON.stringify(body)}:{})});return{status:r.status,body:await r.json().catch(()=>null)};};
 assert.equal((await request('GET',undefined,undefined,'')).status,401);assert.equal((await request('GET',undefined,undefined,'b')).status,404);const initial=(await request('GET')).body,command={sleepHours:6.5,sourceRevision:initial.revision},key=await sleepCorrectionKey(row.id,command);
 assert.equal((await request('PUT',command)).status,400);assert.equal((await request('PUT',{...command,notes:'Do not overwrite'},key)).status,400);assert.equal((await request('PUT',{...command,sleepHours:25},key)).status,400);assert.equal((await request('PUT',command,key,'b')).status,404);
 const saved=await request('PUT',command,key);assert.equal(saved.status,200);assert.equal(saved.body.requestKey,key);assert.equal(saved.body.sleepHours,6.5);assert.equal((await request('PUT',command,key)).body.changed,false);assert.equal((await request('PUT',{sleepHours:8,sourceRevision:saved.body.revision},key)).status,409);
 const adapter=store.putCheckinSleep;(store as any).putCheckinSleep=undefined;assert.equal((await request('PUT',command,key)).status,503);store.putCheckinSleep=adapter;await store.deleteExperienceRecord('a',row.id);assert.equal((await request('PUT',command,key)).status,404);
 }finally{if(server){server.closeAllConnections();await new Promise<void>(r=>server.close(()=>r()));}await f.close();}
});
