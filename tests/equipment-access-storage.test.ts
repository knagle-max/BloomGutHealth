import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {randomBytes,randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import {drizzle} from 'drizzle-orm/pglite';
import {ExperienceStorage} from '../server/experience-storage';
import {registerExperienceRoutes} from '../server/experience-routes';
import {equipmentAccessHeader,equipmentAccessFormat,equipmentId} from '../shared/equipment-access';
test('equipment settings round-trip through owned encrypted CAS storage without legacy loss or cross-account disclosure',async()=>{
 const prior=process.env.PRECISION_DATA_KEY;process.env.PRECISION_DATA_KEY=randomBytes(32).toString('base64');const pg=new PGlite();let server:ReturnType<ReturnType<typeof express>['listen']>|undefined;
 try{
  await pg.exec("CREATE TABLE users(id varchar PRIMARY KEY);INSERT INTO users VALUES('a'),('b');");await pg.exec(readFileSync(new URL('../migrations/0004_experience.sql',import.meta.url),'utf8'));const store=new ExperienceStorage(drizzle(pg)as any);
  const app=express();app.use(express.json());registerExperienceRoutes(app,((req:any,res:any,next:any)=>{req.session={userId:req.get('x-user')};return ['a','b'].includes(req.session.userId)?next():res.sendStatus(401);})as any,store as any,{}as any);server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server!.once('listening',r));const origin=`http://127.0.0.1:${(server.address()as any).port}/api/experience`;
  const request=async(path:string,method='GET',body?:unknown,user='a',aware=true,etag?:string)=>{const response=await fetch(origin+path,{method,headers:{'content-type':'application/json','x-user':user,...(aware?{[equipmentAccessHeader]:equipmentAccessFormat}:{}),...(etag?{'If-Match':etag}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});return{status:response.status,etag:response.headers.get('etag')!,vary:response.headers.get('vary'),body:await response.json().catch(()=>null)as any};};
  const id=randomUUID(),profileId=randomUUID(),inventory={version:1,defaultContextId:id,contexts:[{id,name:'Synthetic Home',reviewedAt:'2026-11-28T10:00:00Z',items:[{id:equipmentId('Dumbbell'),availability:'usually',quantity:2}],customEquipment:[],profiles:[{id:profileId,name:'Synthetic fixed pair',equipmentId:equipmentId('Dumbbell'),convention:'per-dumbbell',unit:'lb',loads:{kind:'fixed',values:[10,20,30]}}]}]};
  const original=await request('/settings');assert.equal(original.body.equipmentAccess,undefined);const saved=await request('/settings','PATCH',{equipmentAccess:inventory},'a',true,original.etag);assert.equal(saved.status,200);assert.deepEqual(saved.body.equipmentAccess,inventory);assert.notEqual(saved.etag,original.etag);assert.match(saved.vary!,/X-Bloom-Equipment-Fields/i);
  assert.equal((await request('/settings','PATCH',{equipmentAccess:null},'a',true,original.etag)).status,409);
  assert.equal((await request('/settings','GET',undefined,'a',false)).body.equipmentAccess,undefined);assert.equal((await request('/settings','GET',undefined,'b')).body.equipmentAccess,undefined);
  const legacy=await request('/settings','PATCH',{mode:'athlete'},'a',false,saved.etag);assert.equal(legacy.status,200);assert.equal(legacy.body.equipmentAccess,undefined);assert.deepEqual((await request('/settings')).body.equipmentAccess,inventory,'An unaware writer preserves the new field');
  const exported=await request('/export');assert.deepEqual(exported.body.settings.equipmentAccess,inventory);assert.equal((await store.getExperienceRecords('a')).length,0);
  const invalid=structuredClone(inventory);invalid.contexts[0].items[0].id='equipment.unsupported';assert.equal((await request('/settings','PATCH',{equipmentAccess:invalid})).status,400);assert.deepEqual((await request('/settings')).body.equipmentAccess,inventory);
  const raw=await pg.query('SELECT encrypted_payload FROM experience_settings');assert.doesNotMatch(JSON.stringify(raw.rows),/Synthetic Home|Synthetic fixed pair|per-dumbbell/);
  const removed=await request('/settings','PATCH',{equipmentAccess:null},'a',true,legacy.etag);assert.equal(removed.status,200);assert.equal(removed.body.equipmentAccess,null);assert.equal((await request('/settings','GET',undefined,'b')).body.mode,'everyday');
 }finally{if(server){server.closeAllConnections();await new Promise<void>(r=>server!.close(()=>r()));}await pg.close();if(prior===undefined)delete process.env.PRECISION_DATA_KEY;else process.env.PRECISION_DATA_KEY=prior;}
});
