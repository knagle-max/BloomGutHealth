import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes,randomUUID} from 'node:crypto';
import express from 'express';
import {chromium} from 'playwright-core';
import {PGlite} from '@electric-sql/pglite';
import {drizzle} from 'drizzle-orm/pglite';
import {ExperienceStorage} from '../../server/experience-storage';
import {registerExperienceRoutes} from '../../server/experience-routes';
import {trainingSessionSchema,experienceSettingsSchema} from '../../shared/experience';
import {exerciseCatalogue,exerciseCatalogueVersion} from '../../shared/exercise-catalogue';
import {symptomRegionChoices} from '../../shared/localized-symptoms';
import {defaultPreferences} from '../../shared/meal-intelligence';
import {contextSchema,buildPrecisionReport} from '../../shared/precision-nutrition';
import {displayToKg} from '../../shared/display-units';

// Synthetic fixture authentication and disposable canonical SQL only. No private
// account, external network, medical advice, or hosted-acceptance claim.
test('invalid HTTP-success symptom receipts retain the unchanged request and recover from the exact canonical source',async()=>{
 const root=fileURLToPath(new URL('../../',import.meta.url)),publicRoot=resolve(root,'dist/public'),captures=await mkdtemp(join(tmpdir(),'bloom-symptom-receipt-'));
 const prior=process.env.PRECISION_DATA_KEY;process.env.PRECISION_DATA_KEY=randomBytes(32).toString('base64');const pg=new PGlite();let server:ReturnType<ReturnType<typeof express>['listen']>|undefined;let browser:Awaited<ReturnType<typeof chromium.launch>>|undefined;
 try{
  await pg.exec('CREATE TABLE users(id varchar PRIMARY KEY);');await pg.exec(readFileSync(resolve(root,'migrations/0004_experience.sql'),'utf8'));const store=new ExperienceStorage(drizzle(pg)as any),actors=new Set<string>();
  const app=express();app.use(express.json());registerExperienceRoutes(app,((req:any,res:any,next:any)=>{const actor=req.get('x-fixture-user');if(!actors.has(actor))return res.sendStatus(401);req.session={userId:actor};next();})as any,store as any,{}as any);server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server!.once('listening',r));const api=`http://127.0.0.1:${(server.address()as any).port}`;
  browser=await chromium.launch({executablePath:process.env.BLOOM_BROWSER_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']});
  const ref={id:exerciseCatalogue.find(e=>e.name==='Barbell bench press')!.id,version:exerciseCatalogueVersion,match:'selected' as const,confirmed:true},mime:Record<string,string>={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.json':'application/json'};
  let caseIndex=0;
  for(const[width,height]of(process.env.BLOOM_RECEIPT_WIDTHS??'320,390,1440').split(',').map(Number).map(width=>[width,width>=768?900:844]))for(const[mode,dark]of[['everyday',false],['everyday',true],['athlete',false],['athlete',true]]as const){
   const actor='synthetic-movement-'+caseIndex++;actors.add(actor);await pg.query('INSERT INTO users(id) VALUES($1)',[actor]);
   for(const date of ['2026-11-20','2026-11-21'])await store.createSession(actor,trainingSessionSchema.parse({title:'Synthetic strength session',startsAt:date+'T12:00:00Z',minutes:30,intensity:'moderate',discipline:'strength-power',status:'completed',actualSets:{version:1,sets:[{id:randomUUID(),exercise:'Barbell bench press',catalogueRef:ref,reps:12,loadKg:displayToKg(135,'lb'),loadUnit:'lb',completed:true,loadContext:{version:1,convention:'barbell-total',equipmentKey:'Synthetic rack A',setRole:'working',effortRpe:7}}]}}),randomUUID());
   let corrupt=true;const commands:string[]=[];const context=await browser.newContext({viewport:{width,height},colorScheme:dark?'dark':'light'}),writes:string[]=[],errors:string[]=[];
   await context.addInitScript(d=>localStorage.setItem('theme',d?'dark':'light'),dark);
   await context.route('**/*',async route=>{
    const request=route.request(),url=new URL(request.url());if(url.origin!=='https://bloom.test')return route.abort();
    if(url.pathname.startsWith('/api/experience/records')||url.pathname==='/api/experience/localized-symptom-context'){
     if(request.method()!=='GET')writes.push(request.method()+':'+url.pathname);
     const h=request.headers(),response=await fetch(api+url.pathname+url.search,{method:request.method(),headers:{'content-type':'application/json','x-fixture-user':actor,...(h['x-bloom-set-fields']?{'X-Bloom-Set-Fields':h['x-bloom-set-fields']}:{}) ,...(h['x-bloom-symptom-fields']?{'X-Bloom-Symptom-Fields':h['x-bloom-symptom-fields']}:{})},...(request.postData()?{body:request.postData()!}:{})});
     const text=await response.text();if(request.method()==='POST'&&url.pathname==='/api/experience/records'&&JSON.parse(request.postData()||'{}').kind==='localized-symptom'){commands.push(request.postData()!);if(corrupt&&response.ok){corrupt=false;const source=JSON.parse(text);const malformed=caseIndex%3===1?{ok:true}:caseIndex%3===2?{...source,payload:{...source.payload,severity:9}}:{...source,userId:'synthetic-foreign-owner'};return route.fulfill({status:response.status,contentType:'application/json',body:JSON.stringify(malformed)});}}return route.fulfill({status:response.status,contentType:'application/json',body:text});
    }
    if(url.pathname.startsWith('/api/')){let body:unknown,status=200;switch(url.pathname){case'/api/auth/me':body={user:{id:actor,username:actor}};break;case'/api/experience/settings':body=experienceSettingsSchema.parse({mode,displayUnits:{bodyWeight:'lb'}});break;case'/api/profile':body={id:actor,age:null,birthYear:null,sex:null,heightCm:null,weightKg:null,activityLevel:'moderate',profileRevision:'a'.repeat(64)};break;case'/api/preferences':body=defaultPreferences;break;case'/api/precision':body={...buildPrecisionReport([],contextSchema.parse({}),defaultPreferences,null),availableReports:[],gutReportInventory:[]};break;case'/api/capabilities':body={eligible:false,experimentalEnabled:false,developmentFeatures:[],experimentalEntries:[],featureAdministration:{canRead:false}};break;case'/api/health-sources':body={connections:[]};break;default:status=503;body={error:'Synthetic ancillary source unavailable'};}return route.fulfill({status,contentType:'application/json',headers:{'X-Bloom-Settings-Revision':'a'.repeat(64),'X-Bloom-Preferences-Revision':'a'.repeat(64)},body:JSON.stringify(body)});}
    const path=['/pain-preview','/activity'].includes(url.pathname)?resolve(publicRoot,'index.html'):resolve(publicRoot,'.'+decodeURIComponent(url.pathname));assert.ok(path.startsWith(publicRoot+'/'));try{return route.fulfill({contentType:mime[extname(path)]||'application/octet-stream',body:await readFile(path)});}catch{return route.fulfill({status:404,body:'Missing local build asset'});}
   });
   const pain=await context.newPage();pain.setDefaultTimeout(12000);pain.on('pageerror',e=>errors.push(e.message));await pain.goto('https://bloom.test/pain-preview');const active=pain.locator('[role=tabpanel][data-state=active]');await active.getByText('Browse regions',{exact:true}).click();await active.getByText('Choose a region from the list',{exact:true}).click();await active.locator('.anatomy-selector-regions').getByRole('button').filter({hasText:symptomRegionChoices.front[0].label}).first().click();const dialog=pain.getByRole('dialog');await dialog.getByRole('spinbutton',{name:'Severity (optional, 0–10)',exact:true}).fill('0');await dialog.getByRole('button',{name:'Save observation',exact:true}).click();await dialog.getByRole('alert').waitFor();assert.equal(await dialog.getByRole('spinbutton',{name:'Severity (optional, 0–10)',exact:true}).isDisabled(),true);await dialog.getByRole('button',{name:'Retry same observation',exact:true}).waitFor();assert.equal((await store.getExperienceRecords(actor,'localized-symptom')).length,1);assert.equal(await pain.locator('[data-muscle-target]').count(),0);await pain.screenshot({path:join(captures,`${width}-${mode}-${dark?'dark':'light'}-unverified.png`),animations:'disabled'});
   if(caseIndex%2){await dialog.getByRole('button',{name:'Retry same observation',exact:true}).click();await dialog.waitFor({state:'hidden'});assert.equal(commands.length,2);assert.equal(commands[0],commands[1]);}else{await dialog.getByRole('button',{name:'Check saved observation',exact:true}).click();assert.equal(commands.length,1);}
   await dialog.waitFor({state:'hidden'});await pain.getByRole('tab',{name:'History',exact:true}).waitFor();const saved=(await store.getExperienceRecords(actor,'localized-symptom'));assert.equal(saved.length,1);assert.equal(saved[0].kind,'localized-symptom');if(saved[0].kind==='localized-symptom')assert.equal(saved[0].payload.severity,0);assert.ok(writes.every(w=>w==='POST:/api/experience/records'));assert.deepEqual(errors,[]);assert.equal(await pain.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await pain.screenshot({path:join(captures,`${width}-${mode}-${dark?'dark':'light'}-verified.png`),animations:'disabled'});await context.close();

  }
  console.log('PASS cases:',caseIndex);console.log('PASS: owned malformed-success receipts retain exact request; retry/read recovery produces one canonical observation. Synthetic captures:',captures);
 }finally{await browser?.close();if(server){server.closeAllConnections();await new Promise<void>(r=>server!.close(()=>r()));}await pg.close();if(prior===undefined)delete process.env.PRECISION_DATA_KEY;else process.env.PRECISION_DATA_KEY=prior;}
});
