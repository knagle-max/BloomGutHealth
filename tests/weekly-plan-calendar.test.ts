import test from 'node:test';import assert from 'node:assert/strict';
import {weeklyRequestSchema,planningDayDate,buildWeeklyPlan} from '../shared/weekly-planner';
import {defaultPreferences} from '../shared/meal-intelligence';import {buildPrecisionReport,contextSchema} from '../shared/precision-nutrition';
const request=()=>weeklyRequestSchema.parse({days:2,targets:{calories:2200,protein:100,fiber:30,sodium:2300,saturatedFat:20}});
test('plan calendar dates require an explicit valid start and follow calendar days across month, leap and DST boundaries',()=>{
 assert.equal(planningDayDate(undefined,1),null);assert.equal(planningDayDate('2026-03-07',3),'2026-03-09');assert.equal(planningDayDate('2028-02-28',2),'2028-02-29');assert.equal(planningDayDate('2026-12-31',2),'2027-01-01');
 for(const date of ['2026-02-30','2026-13-01','2026-1-01','invalid'])assert.equal(weeklyRequestSchema.safeParse({...request(),startDate:date}).success,false);
 for(const day of [0,-1,1.5,8])assert.equal(planningDayDate('2026-12-07',day),null);
 assert.equal(weeklyRequestSchema.safeParse({...request(),startDate:'9999-12-31'}).success,false);
});
test('adding a calendar start preserves optimizer, personal nutrition and household shopping semantics; legacy dates stay absent',()=>{
 const old=request(),report=buildPrecisionReport([],contextSchema.parse({ageGroup:'adult',pregnancy:'no',safetyReviewed:true}),defaultPreferences,null),before=buildWeeklyPlan(old,defaultPreferences,report),after=buildWeeklyPlan({...old,startDate:'2026-12-07'},defaultPreferences,report);
 assert.equal('startDate' in before.request,false);assert.equal(after.request.startDate,'2026-12-07');assert.deepEqual(after.days,before.days);assert.deepEqual(after.shoppingList,before.shoppingList);assert.equal(after.checksPassed,before.checksPassed);
});
