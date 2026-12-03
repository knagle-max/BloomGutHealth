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
test('bar/plate alternatives explicitly edit the canonical draft without rounding, completion or saving',async()=>{
 const root=fileURLToPath(new URL('../../',import.meta.url)),publicRoot=resolve(root,'dist/public'),captures=await mkdtemp(join(tmpdir(),'bloom-bar-plate-'));
 const prior=process.env.PRECISION_DATA_KEY;process.env.PRECISION_DATA_KEY=randomBytes(32).toString('base64');const pg=new PGlite();let server:ReturnType<ReturnType<typeof express>['listen']>|undefined;let browser:Awaited<ReturnType<typeof chromium.launch>>|undefined;
 try{
  await pg.exec('CREATE TABLE users(id varchar PRIMARY KEY);');await pg.exec(readFileSync(resolve(root,'migrations/0004_experience.sql'),'utf8'));const store=new ExperienceStorage(drizzle(pg)as any),actors=new Set<string>();
  const app=express();app.use(express.json());registerExperienceRoutes(app,((req:any,res:any,next:any)=>{const actor=req.get('x-fixture-user');if(!actors.has(actor))return res.sendStatus(401);req.session={userId:actor};next();})as any,store as any,{}as any);server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server!.once('listening',r));const api=`http://127.0.0.1:${(server.address()as any).port}`;
  browser=await chromium.launch({executablePath:process.env.BLOOM_BROWSER_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']});
  const mime:Record<string,string>={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.json':'application/json'};let cases=0;
  for(const[width,height]of[[320,844],[390,844],[1440,900]])for(const[mode,dark]of[['everyday',false],['everyday',true],['athlete',false],['athlete',true]]as const){
   const actor='synthetic-equipment-'+cases++;actors.add(actor);await pg.query('INSERT INTO users(id) VALUES($1)',[actor]);const profileId=randomUUID(),contextId=randomUUID();await store.putExperienceSettings(actor,{mode,displayUnits:{bodyWeight:'lb'},equipmentAccess:{version:1,defaultContextId:contextId,contexts:[{id:contextId,name:'Synthetic bar setup',reviewedAt:'2026-12-01T12:00:00Z',items:[{id:equipmentId('Barbell'),availability:'usually'}],customEquipment:[],profiles:[{id:profileId,name:'Synthetic bar',equipmentId:equipmentId('Barbell'),unit:'lb',convention:'barbell-total',loads:{kind:'bar-plates',bar:45,pairs:[45,25]}}]}]}});
   const context=await browser.newContext({viewport:{width,height},colorScheme:dark?'dark':'light'}),errors:string[]=[];let failNextSave=cases===1;await context.addInitScript(d=>localStorage.setItem('theme',d?'dark':'light'),dark);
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
   const page=await context.newPage();page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message));await page.goto('https://bloom.test/activity');const catalogue=page.getByRole('region',{name:'Shared exercise catalogue',exact:true});
   await catalogue.getByRole('searchbox',{name:'Search exercises',exact:true}).fill('Barbell bench press');await catalogue.getByRole('button',{name:'View Barbell bench press',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Log exercise',exact:true}).click();await page.getByRole('button',{name:'Add set',exact:true}).click();const load=page.getByRole('spinbutton',{name:'Load for set 1',exact:true}),reps=page.getByRole('spinbutton',{name:'Reps for set 1',exact:true});await load.fill('180');await reps.fill('10');const guidance=page.getByRole('region',{name:'Previous and suggested set',exact:true});await guidance.getByText('Comparison & equipment',{exact:true}).click();await guidance.getByRole('combobox',{name:'Equipment profile for this set',exact:true}).selectOption(profileId);const breakdown=guidance.locator('[data-bar-plate-breakdown]');await breakdown.locator('summary').click();await breakdown.getByText(/No exact configuration/).waitFor();assert.equal(await load.inputValue(),'180');assert.equal(await page.locator('.activity-set-toggle[aria-pressed=true]').count(),0);await breakdown.scrollIntoViewIfNeeded();await page.screenshot({path:join(captures,`${width}-${mode}-${dark?'dark':'light'}-alternatives.png`),animations:'disabled'});await breakdown.getByRole('button',{name:'Use 185 lb total',exact:true}).focus();await page.keyboard.press('Enter');await breakdown.getByText('Available configuration for this draft',{exact:true}).waitFor();await breakdown.getByText('Bar 45 lb + each side 45 + 25 lb = 185 lb total',{exact:true}).waitFor();assert.equal(await load.inputValue(),'185');assert.equal(await breakdown.locator('summary').evaluate(n=>n===document.activeElement),true,'Adoption returns keyboard focus after its button disappears');assert.equal(await reps.inputValue(),'10');assert.equal(await page.locator('.activity-set-toggle[aria-pressed=true]').count(),0);assert.equal((await store.getExperienceRecords(actor,'activity')).length,0);await page.screenshot({path:join(captures,`${width}-${mode}-${dark?'dark':'light'}-exact.png`),animations:'disabled'});await load.fill('0');await breakdown.getByText(/No exact configuration/).waitFor();assert.equal(await load.inputValue(),'0');await load.fill('');await breakdown.getByText('Enter a load to check your listed plate pairs.',{exact:true}).waitFor();assert.equal(await load.inputValue(),'');assert.deepEqual(errors,[]);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await context.close();
  }console.log('PASS contexts:',cases,'Synthetic screenshots:',captures);
 }finally{await browser?.close();if(server){server.closeAllConnections();await new Promise<void>(r=>server!.close(()=>r()));}await pg.close();if(prior===undefined)delete process.env.PRECISION_DATA_KEY;else process.env.PRECISION_DATA_KEY=prior;}
});
