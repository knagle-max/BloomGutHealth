import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import express from 'express';
import {PGlite} from '@electric-sql/pglite';
import {drizzle} from 'drizzle-orm/pglite';
import {and,eq} from 'drizzle-orm';
import {meals} from '../shared/schema';
import {recipes} from '../shared/meal-intelligence';
import {createRecipePortion} from '../shared/recipe-portion';
import {analyzeMeal} from '../server/meal-intelligence';
import {registerPlannerRoutes} from '../server/planner-routes';
import {insertMealWithReceipt} from '../server/meal-save';
import {mealNutritionSummary} from '../shared/nutrition-summary';
import {recordedNutritionPeriod} from '../server/nutrition-history';
test('recipe portion uses canonical review and one idempotent owned meal with frozen source and every ingredient',async()=>{
 const pg=new PGlite();await pg.exec('CREATE TABLE meals(id varchar PRIMARY KEY DEFAULT gen_random_uuid(),user_id varchar NOT NULL,meal_text text NOT NULL,meal_type text,logged_at timestamp NOT NULL DEFAULT now(),nutritional_data jsonb,meal_context jsonb,intelligence jsonb,total_calories real,total_protein real,total_carbs real,total_fat real)');
 const database=drizzle(pg);let analyses=0;
 const store:any={getMeal:async(id:string,owner:string)=>(await database.select().from(meals).where(and(eq(meals.id,id),eq(meals.userId,owner))))[0],getMeals:async(owner:string)=>database.select().from(meals).where(eq(meals.userId,owner)),insertMeal:(meal:any,receipt:any)=>insertMealWithReceipt(database as any,meal,receipt),getNutritionProducts:async()=>[],getExperienceRecords:async()=>[]};
 const analyzer:any=async(...args:Parameters<typeof analyzeMeal>)=>{analyses++;return analyzeMeal(...args);};
 const app=express();app.use(express.json());app.use((req,_res,next)=>{req.session={userId:req.get('x-fixture-user')}as any;next();});registerPlannerRoutes(app,(req,res,next)=>req.session.userId?next():res.sendStatus(401),store,analyzer);const server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));const base=`http://127.0.0.1:${(server.address()as any).port}`;
 try{
  const {portion,ingredients}=await createRecipePortion(recipes[0],4,1.5,[{ingredientIndex:0,grams:160},{ingredientIndex:1,grams:0}]),payload={mealText:'Synthetic consumed recipe portion',ingredients,aiConsent:false,mealType:'dinner',mealContext:{recipePortion:portion,eatenAt:new Date().toISOString(),timeZone:'UTC'}};
  const request=(path:string,body:any,extra:Record<string,string>={},owner='synthetic-recipe-owner')=>fetch(base+path,{method:'POST',headers:{'content-type':'application/json','x-fixture-user':owner,...extra},body:JSON.stringify(body)});
  const invalid=structuredClone(payload);invalid.ingredients[0].grams!+=1;assert.equal((await request('/api/meals/review',invalid)).status,400);assert.equal(analyses,0);assert.equal((await store.getMeals('synthetic-recipe-owner')).length,0);
  const review=await request('/api/meals/review',payload);assert.equal(review.status,200);const revision=review.headers.get('X-Bloom-Meal-Review')!,result=await review.json();assert.match(revision,/^[a-f0-9]{64}$/);assert.equal((await store.getMeals('synthetic-recipe-owner')).length,0);
  const command={...payload,ingredients:result.intelligence.ingredients,reviewed:true},headers={'If-Match':`"${revision}"`,'Idempotency-Key':randomUUID()};const response=await request('/api/meals/confirm',command,headers);assert.equal(response.status,200);const saved=await response.json();assert.equal(saved.intelligence.ingredients.length,ingredients.length);saved.intelligence.ingredients.forEach((i:any,n:number)=>assert.equal(i.grams,ingredients[n].grams));assert.deepEqual(saved.mealContext.recipePortion,portion);
  const replay=await request('/api/meals/confirm',command,headers);assert.equal(replay.status,200);assert.equal((await replay.json()).id,saved.id);assert.equal((await store.getMeals('synthetic-recipe-owner')).length,1);
  const period=recordedNutritionPeriod([saved]),summary=mealNutritionSummary([saved]);for(const k of ['calories','protein','carbs','fat'])assert.equal(period.totals[k],summary.totals[k]);
  const hidden=await fetch(base+'/api/meals/'+saved.id+'/composer',{headers:{'x-fixture-user':'synthetic-other-owner'}});assert.equal(hidden.status,404);
  const changed=structuredClone(command);changed.mealContext.recipePortion.consumedServings=2;changed.mealContext.recipePortion.allocationStatus='edited-portion';const conflict=await request('/api/meals/confirm',changed,headers);assert.equal(conflict.status,409);assert.equal((await store.getMeals('synthetic-recipe-owner')).length,1);
  const edited=structuredClone(payload);edited.mealContext.recipePortion.allocationStatus='edited-portion';edited.ingredients[0].grams!+=10;assert.equal((await request('/api/meals/review',edited)).status,200);
 }finally{server.closeAllConnections();await new Promise<void>(r=>server.close(()=>r()));await pg.close();}
});
