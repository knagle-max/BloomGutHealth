import {randomUUID} from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes} from 'node:crypto';
import express from 'express';
import {chromium} from 'playwright-core';
import {PGlite} from '@electric-sql/pglite';
import {drizzle} from 'drizzle-orm/pglite';
import {ExperienceStorage} from '../../server/experience-storage';
import {registerExperienceRoutes} from '../../server/experience-routes';
import {defaultPreferences} from '../../shared/meal-intelligence';
import {contextSchema,buildPrecisionReport} from '../../shared/precision-nutrition';

// Synthetic accounts, original rendered editors and real disposable owned HTTP/SQL.
test('Food capture exposes ready methods, preserves the active draft and retains canonical review failure',async()=>{
 const root=fileURLToPath(new URL('../../',import.meta.url)),publicRoot=resolve(root,'dist/public'),captures=await mkdtemp(join(tmpdir(),'bloom-food-capture-r53-'));
 const prior=process.env.PRECISION_DATA_KEY;process.env.PRECISION_DATA_KEY=randomBytes(32).toString('base64');const pg=new PGlite();let server:ReturnType<ReturnType<typeof express>['listen']>|undefined;let browser:Awaited<ReturnType<typeof chromium.launch>>|undefined;
 try{
  await pg.exec('CREATE TABLE users(id varchar PRIMARY KEY);');await pg.exec(readFileSync(resolve(root,'migrations/0004_experience.sql'),'utf8'));const store=new ExperienceStorage(drizzle(pg)as any),actors=new Set<string>();const app=express();app.use(express.json());registerExperienceRoutes(app,((req:any,res:any,next:any)=>{const actor=req.get('x-fixture-user');if(!actors.has(actor))return res.sendStatus(401);req.session={userId:actor};next();})as any,store as any,{}as any);server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server!.once('listening',r));const api=`http://127.0.0.1:${(server.address()as any).port}`;
  browser=await chromium.launch({executablePath:process.env.BLOOM_BROWSER_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']});let cases=0;
  for(const[width,height]of(process.env.BLOOM_QUICK_LOG_WIDTHS??'320,390,768,1440').split(',').map(Number).map(width=>[width,width>=768?900:844]))for(const[mode,dark]of[['everyday',false],['everyday',true],['athlete',false],['athlete',true]]as const){
   const owner='synthetic-quick-'+cases++,other=owner+'-other';for(const actor of [owner,other]){actors.add(actor);await pg.query('INSERT INTO users(id) VALUES($1)',[actor]);await store.putExperienceSettings(actor,{mode});}

   let actor=owner;const errors:string[]=[],writes:string[]=[],reviews:any[]=[];
   const context=await browser.newContext({viewport:{width,height},colorScheme:dark?'dark':'light'});await context.addInitScript("localStorage.setItem('theme','"+(dark?"dark":"light")+"');window.__cameraCalls=0;Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:function(){window.__cameraCalls++;return Promise.reject(new Error('Unexpected camera activation'));}});");
   const mime:Record<string,string>={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.json':'application/json'};
   await context.route('**/*',async route=>{const request=route.request(),url=new URL(request.url());if(url.origin!=='https://bloom.test')return route.abort();
    if(url.pathname.startsWith('/api/experience/')){if(request.method()!=='GET')writes.push(url.pathname);const response=await fetch(api+url.pathname+url.search,{method:request.method(),headers:{'content-type':'application/json','x-fixture-user':actor},...(request.postData()?{body:request.postData()!}:{})});return route.fulfill({status:response.status,contentType:'application/json',body:await response.text()});}
    if(url.pathname.startsWith('/api/')){let body:unknown,status=200;
     if(url.pathname==='/api/meals/review'){reviews.push(JSON.parse(request.postData()!));status=503;body={error:'Synthetic review source unavailable'};}
     else switch(url.pathname){case'/api/auth/me':body={user:{id:actor,username:actor}};break;case'/api/meals':case'/api/meals/'+actor:case'/api/products/saved':body=[];break;case'/api/analysis/status':body={ai:{features:{ingredientParsing:false,recipeRanking:false}}};break;case'/api/preferences':body=defaultPreferences;break;case'/api/profile':body={id:actor,age:null,birthYear:null,sex:null,profileRevision:'a'.repeat(64)};break;case'/api/capabilities':body={eligible:false,experimentalEnabled:false,developmentFeatures:[],experimentalEntries:[],featureAdministration:{canRead:false}};break;default:status=503;body={error:'Synthetic ancillary source unavailable'};}
     if(request.method()!=='GET'&&url.pathname!=='/api/meals/review')writes.push(url.pathname);return route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});}
    try{const file=resolve(publicRoot,'.'+url.pathname);if(!file.startsWith(publicRoot+'/'))return route.abort();const path=!extname(url.pathname)?resolve(publicRoot,'index.html'):file;return route.fulfill({contentType:mime[extname(path)]||'application/octet-stream',body:await readFile(path)});}catch{return route.fulfill({status:404,body:''});}
   });
   const page=await context.newPage();page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message));await page.goto('https://bloom.test/log-meal');const methods=page.getByRole('navigation',{name:'Food entry methods',exact:true}),input=page.locator('#food-input'),form=page.locator('.bloom-food-form');await input.waitFor();assert.equal(await methods.getByRole('button').count(),3);assert.equal(await methods.getByRole('button',{name:'Take/upload photo',exact:true}).count(),0);const navbox=await methods.boundingBox(),formbox=await form.boundingBox();assert.ok(navbox!.y<formbox!.y,'Ready methods are immediately reachable on an empty draft');for(const button of await methods.getByRole('button').all())assert.ok((await button.boundingBox())!.height>=44);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await page.screenshot({path:join(captures,`${width}-${mode}-${dark?'dark':'light'}-empty.png`),animations:'disabled'});
   await input.fill('2 slices of pepperoni pizza');assert.equal(await input.inputValue(),'2 slices of pepperoni pizza');assert.ok((await methods.boundingBox())!.y>(await form.boundingBox())!.y,'An active draft remains above capture alternatives');await page.screenshot({path:join(captures,`${width}-${mode}-${dark?'dark':'light'}-draft.png`),animations:'disabled'});
   await methods.getByRole('button',{name:'Search foods',exact:true}).focus();await page.keyboard.press('Enter');assert.equal(await methods.getByRole('button',{name:'Search foods',exact:true}).getAttribute('aria-pressed'),'true');assert.ok(page.url().includes('method=search'));assert.equal(await input.inputValue(),'2 slices of pepperoni pizza');await methods.getByRole('button',{name:'Scan barcode',exact:true}).click();assert.equal(await methods.getByRole('button',{name:'Scan barcode',exact:true}).getAttribute('aria-pressed'),'true');assert.equal(await input.inputValue(),'2 slices of pepperoni pizza');await methods.getByRole('button',{name:'Describe what I ate',exact:true}).click();assert.equal(await methods.getByRole('button',{name:'Describe what I ate',exact:true}).getAttribute('aria-pressed'),'true');assert.equal(reviews.length,0);assert.equal(writes.length,0);
   await page.getByTestId('button-review-meal').click();await page.getByRole('alert').filter({hasText:'Synthetic review source unavailable'}).waitFor();assert.equal(reviews.length,1);assert.equal(reviews[0].mealText,'2 slices of pepperoni pizza');assert.equal(await input.inputValue(),'2 slices of pepperoni pizza');assert.equal(writes.length,0);assert.equal(await page.getByTestId('button-save-meal').count(),0);await page.emulateMedia({forcedColors:'active',reducedMotion:'reduce'});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.equal(await page.evaluate(()=>((window as any).__cameraCalls)),0);assert.deepEqual(errors,[]);await context.close();
  }console.log('PASS contexts:',cases,'Synthetic captures:',captures);
 }finally{await browser?.close();if(server){server.closeAllConnections();await new Promise<void>(r=>server!.close(()=>r()));}await pg.close();if(prior===undefined)delete process.env.PRECISION_DATA_KEY;else process.env.PRECISION_DATA_KEY=prior;}
});
