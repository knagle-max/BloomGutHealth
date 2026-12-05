import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recordedFoodDays,recordedFoodPeriod } from '../shared/food-progress';

test('recorded food days retain zero, unknown and partial contributions without inventing missing days', () => {
  const day = new Date(2026, 9, 28, 12).toISOString();
  const rows = [{loggedAt: day, totalCalories: 420, totalProtein: 0}, {loggedAt: day, totalCalories: null, totalProtein: null}, {loggedAt: new Date(2026, 9, 26, 12), totalCalories: null, totalProtein: null}];
  const result = recordedFoodDays(rows);
  assert.deepEqual(result.map(r => r.day), ['2026-10-28', '2026-10-26']);
  assert.equal(result[0].totals.calories, 420);
  assert.equal(result[0].totals.protein, 0);
  assert.equal(result[0].coverage.calories.partial, true);
  assert.equal(result[1].totals.calories, null);
  assert.equal(result[0].meals, 2);
  assert.equal(rows[0].totalCalories, 420);
});

test('food progress uses current local day boundaries, latest seven and no synthetic empty history', () => {
  const rows = Array.from({length: 10}, (_, i) => ({loggedAt: new Date(2026, 9, i + 1, 0, 1), totalCalories: i}));
  const result = recordedFoodDays(rows);
  assert.equal(result.length, 7);
  assert.equal(result[0].day, '2026-10-10');
  assert.equal(result[6].day, '2026-10-04');
  assert.deepEqual(recordedFoodDays([]), []);
  assert.deepEqual(recordedFoodDays([{loggedAt: 'invalid'}]), []);
});

test('calendar period windows use local day boundaries and preserve gaps, unavailable values and actual zeros',()=>{
 const now=new Date(2026,10,6,12),meals=[{loggedAt:new Date(2026,10,6,23,59),totalCalories:0},{loggedAt:new Date(2026,9,31,0,0),totalCalories:null},{loggedAt:new Date(2026,9,30,23,59),totalCalories:120},{loggedAt:new Date(2026,9,10,0,0),totalCalories:5},{loggedAt:new Date(2026,9,9,23,59),totalCalories:9}];
 const week=recordedFoodPeriod(meals,7,now);assert.deepEqual(week.map(day=>day.day),['2026-11-06','2026-10-31']);assert.equal(week[0].totals.calories,0);assert.equal(week[1].totals.calories,null);assert.equal(recordedFoodPeriod(meals,28,now).length,4);assert.equal(recordedFoodPeriod(meals,'all',now).length,5);assert.deepEqual(recordedFoodPeriod(meals,7,new Date(2027,0,1)),[]);assert.equal(recordedFoodDays(meals,1).length,1);assert.equal(meals.length,5);
});

test('Overview changes require two complete source days per metric; partial, unknown and missing days are never normal or zero',async()=>{
 const {recordedFoodChanges}=await import('../shared/food-progress');
 const meals=[{id:'synthetic-a',loggedAt:'2026-11-28T12:00:00Z',totalCalories:100,totalProtein:0,totalCarbs:null,totalFat:5},{id:'synthetic-b',loggedAt:'2026-11-26T12:00:00Z',totalCalories:90,totalProtein:10,totalCarbs:20,totalFat:5}];
 const days=recordedFoodDays(meals);assert.deepEqual(recordedFoodChanges(days,'calories').map(c=>[c.metric,c.delta,c.latest.day,c.previous.day]),[['protein',-10,'2026-11-28','2026-11-26']]);
 assert.deepEqual(recordedFoodChanges(days.slice(0,1),'calories'),[]);assert.deepEqual(recordedFoodChanges([],'calories'),[]);
 const partial=recordedFoodDays([...meals,{id:'synthetic-c',loggedAt:'2026-11-28T13:00:00Z',totalProtein:null}]);assert.deepEqual(recordedFoodChanges(partial,'calories'),[]);
 assert.deepEqual(days[0].sourceIds,['synthetic-a']);assert.equal(meals[0].totalProtein,0);
});
