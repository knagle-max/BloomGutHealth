import {analyzeMeal} from '../../server/meal-intelligence';
import {mealReviewRevision} from '../../server/meal-review-source';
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
test('Meal review presents current nutrition before editable foods, preserves dirty-state guards and focuses save without submitting',async()=>{
 const root=fileURLToPath(new URL('../../',import.meta.url)),publicRoot=resolve(root,'dist/public'),captures=await mkdtemp(join(tmpdir(),'bloom-food-review-r53-'));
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
     if(url.pathname==='/api/meals/review'){const payload=JSON.parse(request.postData()!);reviews.push(payload);const analysis=await analyzeMeal(payload.mealText,false,payload.ingredients);return route.fulfill({status:200,contentType:'application/json',headers:{'X-Bloom-Meal-Review':mealReviewRevision(actor,analysis)},body:JSON.stringify(analysis)});}
     else switch(url.pathname){case'/api/auth/me':body={user:{id:actor,username:actor}};break;case'/api/meals':case'/api/meals/'+actor:case'/api/products/saved':body=[];break;case'/api/analysis/status':body={ai:{features:{ingredientParsing:false,recipeRanking:false}}};break;case'/api/preferences':body=defaultPreferences;break;case'/api/profile':body={id:actor,age:null,birthYear:null,sex:null,profileRevision:'a'.repeat(64)};break;case'/api/capabilities':body={eligible:false,experimentalEnabled:false,developmentFeatures:[],experimentalEntries:[],featureAdministration:{canRead:false}};break;default:status=503;body={error:'Synthetic ancillary source unavailable'};}
     if(request.method()!=='GET'&&url.pathname!=='/api/meals/review')writes.push(url.pathname);return route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});}
    try{const file=resolve(publicRoot,'.'+url.pathname);if(!file.startsWith(publicRoot+'/'))return route.abort();const path=!extname(url.pathname)?resolve(publicRoot,'index.html'):file;return route.fulfill({contentType:mime[extname(path)]||'application/octet-stream',body:await readFile(path)});}catch{return route.fulfill({status:404,body:''});}
   });
   const page=await context.newPage();page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message));await page.goto('https://bloom.test/log-meal');await page.locator('#food-input').fill('100 g banana');await page.getByTestId('button-review-meal').click();const review=page.locator('.meal-review'),summary=review.getByRole('complementary',{name:'Reviewed nutrition'}),foods=review.locator('.meal-review-layout>fieldset'),save=page.getByTestId('button-save-meal');await summary.waitFor();assert.equal(await save.isEnabled(),true);const sb=await summary.boundingBox(),fb=await foods.boundingBox();assert.ok(width<1100?sb!.y<fb!.y:sb!.x>fb!.x,'Current summary precedes foods on mobile and sits alongside on desktop');assert.equal(await review.locator('details').filter({has:page.locator('summary',{hasText:/^Nutrition coverage & sources$/})}).getAttribute('open'),null);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);const row=review.locator('.review-food-heading').first(),bounds=await row.boundingBox();for(const part of await row.locator(':scope>button, :scope>label, :scope>.review-food-amount').all()){const rect=await part.boundingBox();assert.ok(rect!.x>=bounds!.x-1&&rect!.x+rect!.width<=bounds!.x+bounds!.width+1,'Source and edit labels remain inside the food row');}await page.screenshot({path:join(captures,`${width}-${mode}-${dark?'dark':'light'}-review.png`),animations:'disabled'});
   await review.getByRole('button',{name:'Go to confirmation ↓',exact:true}).focus();await page.keyboard.press('Enter');assert.equal(await save.evaluate(n=>n===document.activeElement),true);assert.equal(writes.length,0);assert.equal(reviews.length,1);
   await review.getByRole('spinbutton',{name:'Grams 1',exact:true}).fill('120');assert.equal(await summary.count(),0,'Edited totals are withheld until review recalculates');assert.equal(await save.isDisabled(),true);await review.getByRole('button',{name:'Update meal review',exact:true}).click();await summary.waitFor();assert.equal(await save.isEnabled(),true);assert.equal(reviews.length,2);assert.equal(reviews[1].ingredients[0].grams,120);assert.equal(reviews[1].mealText,'100 g banana');assert.equal(writes.length,0);const details=review.getByRole('button',{name:/^Details for/}).first();await details.focus();await page.keyboard.press('Enter');const dialog=page.getByRole('dialog',{name:'Food details',exact:true});await dialog.waitFor();assert.ok((await dialog.getByRole('textbox',{name:'Food 1',exact:true}).inputValue()).length>0);await page.keyboard.press('Escape');assert.equal(await details.evaluate(n=>n===document.activeElement),true);await page.emulateMedia({forcedColors:'active',reducedMotion:'reduce'});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);await context.close();
  }console.log('PASS contexts:',cases,'Synthetic captures:',captures);
 }finally{await browser?.close();if(server){server.closeAllConnections();await new Promise<void>(r=>server!.close(()=>r()));}await pg.close();if(prior===undefined)delete process.env.PRECISION_DATA_KEY;else process.env.PRECISION_DATA_KEY=prior;}
});
