import test from 'node:test';import assert from 'node:assert/strict';
import {buildWeeklyPlan,weeklyRequestSchema,plannedMealReviewHref,plannedPreparationServings} from '../shared/weekly-planner';
import {buildPrecisionReport,contextSchema} from '../shared/precision-nutrition';import {defaultPreferences} from '../shared/meal-intelligence';
const report=()=>buildPrecisionReport([],contextSchema.parse({ageGroup:'adult',pregnancy:'no',safetyReviewed:true}),defaultPreferences,null);
const input=()=>weeklyRequestSchema.parse({days:1,householdServings:4,targets:{calories:2200,protein:100,fiber:30,sodium:2300,saturatedFat:20}});
test('explicit meal preparation yield changes only shopping, not personal portions, nutrition, or actual-review amounts',()=>{
 const before=buildWeeklyPlan(input(),defaultPreferences,report()),meal=before.days[0].meals[0],key=`d0-${meal.slot}`;
 const after=buildWeeklyPlan(weeklyRequestSchema.parse({...input(),preparationServings:{[key]:4}}),defaultPreferences,report());
 assert.deepEqual(after.days,before.days);assert.equal(after.checksPassed,before.checksPassed);assert.equal(plannedMealReviewHref(after.days[0].meals[0]),plannedMealReviewHref(meal));
 for(const row of after.shoppingList){const expected=after.days.flatMap(day=>day.meals).reduce((total,m)=>total+m.recipe.foodIngredients.filter(i=>i.foodId===row.foodId).reduce((n,i)=>n+i.grams*(m.slot===meal.slot?4:m.portion*4),0),0);assert.equal(row.grams,Math.round(expected));}
 assert.equal('preparationServings' in before.request,false);assert.equal(plannedPreparationServings(after.request,1,{slot:meal.slot,portion:0.5}),4);assert.equal(plannedPreparationServings(after.request,1,{slot:meal.slot,portion:2}),4);
});
test('yield overrides reject unknown slots, out-of-plan days and invalid quantities; inadequate preparation cannot pass checked save',()=>{
 for(const preparationServings of [{'d1-breakfast':4},{'d0-other':4},{'d0-breakfast':0},{'d0-breakfast':17},{'d0-breakfast':1.5}])assert.equal(weeklyRequestSchema.safeParse({...input(),preparationServings}).success,false);
 const before=buildWeeklyPlan(input(),defaultPreferences,report()),locked=Object.fromEntries(before.days[0].meals.map(m=>[`d0-${m.slot}`,{recipeId:m.recipeId,portion:m.slot==='breakfast'?2:m.portion}]));
 const small=buildWeeklyPlan(weeklyRequestSchema.parse({...input(),locked,preparationServings:{'d0-breakfast':1}}),defaultPreferences,report());assert.equal(small.checksPassed,false);assert.ok(small.blocks.some(message=>message.includes('recipe yield')));
});
