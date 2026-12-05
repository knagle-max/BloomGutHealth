import {completedExerciseHistory} from '../../shared/training-set-history';
import {exerciseProgression} from '../../shared/exercise-progression';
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

import {equipmentAccessHeader,equipmentAccessFormat,equipmentId,equipmentProfileKey} from '../../shared/equipment-access';
// Synthetic account data, real owned settings routes and disposable encrypted SQL.
test('qualitative owned bands and attachments stage explicit context without inferring numeric resistance',async()=>{
 const root=fileURLToPath(new URL('../../',import.meta.url)),publicRoot=resolve(root,'dist/public'),captures=await mkdtemp(join(tmpdir(),'bloom-qualitative-equipment-'));
 const prior=process.env.PRECISION_DATA_KEY;process.env.PRECISION_DATA_KEY=randomBytes(32).toString('base64');const pg=new PGlite();let server:ReturnType<ReturnType<typeof express>['listen']>|undefined;let browser:Awaited<ReturnType<typeof chromium.launch>>|undefined;
 try{
  await pg.exec('CREATE TABLE users(id varchar PRIMARY KEY);');await pg.exec(readFileSync(resolve(root,'migrations/0004_experience.sql'),'utf8'));const store=new ExperienceStorage(drizzle(pg)as any),actors=new Set<string>();
  const app=express();app.use(express.json());registerExperienceRoutes(app,((req:any,res:any,next:any)=>{const actor=req.get('x-fixture-user');if(!actors.has(actor))return res.sendStatus(401);req.session={userId:actor};next();})as any,store as any,{}as any);server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server!.once('listening',r));const api=`http://127.0.0.1:${(server.address()as any).port}`;
  browser=await chromium.launch({executablePath:process.env.BLOOM_BROWSER_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']});
  const mime:Record<string,string>={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.json':'application/json'};let cases=0;
  for(const[width,height]of[[390,844],[1440,900]])for(const[mode,dark]of[['everyday',false],['everyday',true],['athlete',false],['athlete',true]]as const){
   if(process.env.BLOOM_LOAD_EDITOR_SMOKE&&cases>0)continue;const actor='synthetic-equipment-'+cases++;actors.add(actor);await pg.query('INSERT INTO users(id) VALUES($1)',[actor]);const unit='kg',contextId=randomUUID();const inventory={version:1 as const,defaultContextId:contextId,contexts:[{id:contextId,name:'Synthetic owned setup',reviewedAt:'2026-12-01T12:00:00Z',items:[{id:equipmentId('Resistance band'),availability:'usually' as const},{id:equipmentId('Cable rope attachment'),availability:'usually' as const}],customEquipment:[],profiles:[]}]};await store.putExperienceSettings(actor,{mode,displayUnits:{bodyWeight:unit},equipmentAccess:inventory});
   const context=await browser.newContext({viewport:{width,height},colorScheme:dark?'dark':'light',forcedColors:process.env.BLOOM_LOAD_EDITOR_ACCESSIBILITY?'active':'none',reducedMotion:process.env.BLOOM_LOAD_EDITOR_ACCESSIBILITY?'reduce':'no-preference'}),errors:string[]=[];let failNextSave=cases===1;await context.addInitScript(d=>localStorage.setItem('theme',d?'dark':'light'),dark);
   await context.route('**/*',async route=>{
    const request=route.request(),url=new URL(request.url());if(url.origin!=='https://bloom.test')return route.abort();
    if(url.pathname.startsWith('/api/experience/records')||url.pathname==='/api/experience/settings'){
     if(url.pathname==='/api/experience/settings'&&request.method()==='PATCH'&&failNextSave){failNextSave=false;return route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Synthetic temporary settings outage'})});}const h=request.headers(),forward:Record<string,string>={'content-type':'application/json','x-fixture-user':actor};for(const key of ['x-bloom-set-fields','x-bloom-symptom-fields','x-bloom-settings-fields','x-bloom-equipment-fields','if-match'])if(h[key])forward[key]=h[key];
     const response=await fetch(api+url.pathname+url.search,{method:request.method(),headers:forward,...(request.postData()?{body:request.postData()!}:{})});const headers:Record<string,string>={};for(const key of ['etag','x-bloom-settings-revision','vary'])if(response.headers.has(key))headers[key]=response.headers.get(key)!;
     return route.fulfill({status:response.status,contentType:'application/json',headers,body:await response.text()});
    }
    if(url.pathname.startsWith('/api/')){let body:unknown,status=200;switch(url.pathname){case'/api/auth/me':body={user:{id:actor,username:actor}};break;case'/api/profile':body={id:actor,age:null,birthYear:null,sex:null,heightCm:null,weightKg:null,activityLevel:'moderate',profileRevision:'a'.repeat(64)};break;case'/api/preferences':body=defaultPreferences;break;case'/api/precision':body={...buildPrecisionReport([],contextSchema.parse({}),defaultPreferences,null),availableReports:[],gutReportInventory:[]};break;case'/api/capabilities':body={eligible:false,experimentalEnabled:false,developmentFeatures:[],experimentalEntries:[],featureAdministration:{canRead:false}};break;case'/api/health-sources':body={connections:[]};break;default:status=503;body={error:'Synthetic ancillary source unavailable'};}return route.fulfill({status,contentType:'application/json',headers:{'X-Bloom-Preferences-Revision':'a'.repeat(64)},body:JSON.stringify(body)});}
    const path=url.pathname==='/activity'?resolve(publicRoot,'index.html'):resolve(publicRoot,'.'+decodeURIComponent(url.pathname));assert.ok(path.startsWith(publicRoot+'/'));try{return route.fulfill({contentType:mime[extname(path)]||'application/octet-stream',body:await readFile(path)});}catch{return route.fulfill({status:404,body:'Missing local build asset'});}
   });
   const page=await context.newPage();page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message));await page.goto('https://bloom.test/activity',{waitUntil:'domcontentloaded'});const catalogue=page.getByRole('region',{name:'Shared exercise catalogue',exact:true});
   await catalogue.getByRole('searchbox',{name:'Search exercises',exact:true}).fill('Leg press');await catalogue.getByRole('button',{name:'View Leg press',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Log exercise',exact:true}).click();await page.getByRole('button',{name:'Add set',exact:true}).click();await page.getByRole('button',{name:'Add set',exact:true}).click();await page.getByRole('button',{name:/^Set 1,.*edit set$/}).click();const load=page.locator('input[aria-label="Load for set 1"]'),reps=page.locator('input[aria-label="Reps for set 1"]');await reps.fill('10');const guidance=page.getByRole('region',{name:'Previous and suggested set',exact:true}).first();await guidance.getByText('Comparison & equipment',{exact:true}).click();
   for(const [id,asset] of [[equipmentId('Resistance band'),'BVA-0110'],[equipmentId('Cable rope attachment'),'BVA-0107']]){
    await guidance.getByRole('combobox',{name:'Band or attachment',exact:true}).selectOption(`qualitative:${contextId}:${id}`);const basis=guidance.getByRole('combobox',{name:'Qualitative equipment load basis',exact:true});assert.equal(await basis.inputValue(),'');assert.equal(await guidance.getByRole('button',{name:'Apply set details',exact:true}).isDisabled(),true);assert.equal(await load.inputValue(),'');await basis.selectOption('external-total');await guidance.getByRole('button',{name:'Apply set details',exact:true}).click();assert.equal(await guidance.locator('[data-equipment-reference]').getAttribute('data-equipment-reference'),asset);assert.equal(await guidance.getByRole('button',{name:'Use target',exact:true}).count(),0);assert.equal(await guidance.getByRole('button',{name:'Adjust load',exact:true}).count(),0);await guidance.getByRole('combobox',{name:'Band or attachment',exact:true}).scrollIntoViewIfNeeded();await page.screenshot({path:join(captures,`${width}-${mode}-${dark?'dark':'light'}-${asset}.png`),animations:'disabled'});assert.equal(await load.inputValue(),'');assert.equal(await reps.inputValue(),'10');
   }
   await page.getByRole('button',{name:/^Set 1,.*edit set$/}).click();await page.getByRole('button',{name:/^Set 1,.*edit set$/}).click();if(!await guidance.locator('details').first().evaluate(e=>(e as HTMLDetailsElement).open))await guidance.getByText('Comparison & equipment',{exact:true}).click();assert.equal(await guidance.getByRole('combobox',{name:'Band or attachment',exact:true}).inputValue(),`qualitative:${contextId}:${equipmentId('Cable rope attachment')}`);assert.equal(await guidance.getByRole('combobox',{name:'Qualitative equipment load basis',exact:true}).inputValue(),'external-total');assert.equal(await page.locator('input[aria-label="Load for set 2"]').inputValue(),'');assert.equal(await page.locator('.activity-set-toggle[aria-pressed=true]').count(),0);assert.equal((await store.getExperienceRecords(actor,'activity')).length,0);assert.deepEqual((await store.getExperienceSettings(actor)).equipmentAccess,inventory);
   assert.deepEqual(errors,[]);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,JSON.stringify(await page.evaluate(()=>Array.from(document.querySelectorAll('*')).filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(-15).map(e=>({tag:e.tagName,cls:e.className,text:e.textContent?.slice(0,80),right:e.getBoundingClientRect().right})))));await context.close();
  }console.log('PASS contexts:',cases,'Synthetic screenshots:',captures);
 }finally{await browser?.close();if(server){server.closeAllConnections();await new Promise<void>(r=>server!.close(()=>r()));}await pg.close();if(prior===undefined)delete process.env.PRECISION_DATA_KEY;else process.env.PRECISION_DATA_KEY=prior;}
});
