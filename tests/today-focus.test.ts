import test from "node:test";
import assert from "node:assert/strict";
import { todayJournalAction } from "../shared/today-focus";

test("empty, complete and incomplete journals choose useful distinct next actions", () => {
  assert.equal(todayJournalAction({mealCount:0}).label, "Add food");
  assert.equal(todayJournalAction({mealCount:2}).href, "/plan-day");
  const partial = todayJournalAction({mealCount:2,missingNutritionCount:1});
  assert.equal(partial.href, "/nutrition");
  assert.match(partial.reason, /1 logged meal/);
  assert.match(partial.reason, /missing values are not zero/);
});

test("loading and failed requests never imply the user has no logged food", () => {
  for (const input of [{mealCount:0,loading:true},{mealCount:0,unavailable:true},{mealCount:2,missingNutritionCount:1,unavailable:true}]) {
    const action = todayJournalAction(input);
    assert.equal(action.label, "Log a meal");
    assert.equal(action.href, "/log-meal");
    assert.doesNotMatch(action.reason, /first meal|1 logged meal/);
  }
});

import { todayContextAction } from "../shared/today-focus";
test("Today reviews source-bound planned training independently from journal completeness",()=>{
 const now=new Date('2026-10-23T12:00:00Z'),sessions=[
 {id:'cancelled',title:'Cancelled',startsAt:'2026-10-23T13:00:00Z',status:'cancelled'},
 {id:'completed',title:'Done',startsAt:'2026-10-23T14:00:00Z',status:'completed'},
 {id:'later',title:'Later',startsAt:'2026-10-23T18:00:00Z',status:'planned'},
 {id:'next',title:'Next',startsAt:'2026-10-23T15:00:00Z',status:'planned'},
 {id:'tomorrow',title:'Tomorrow',startsAt:'2026-10-24T15:00:00Z',status:'planned'},
 {id:'invalid',title:'Invalid',startsAt:'invalid',status:'planned'}];
 for(const food of[{mealCount:0},{mealCount:2},{mealCount:2,loading:true},{mealCount:2,unavailable:true},{mealCount:2,missingNutritionCount:1}]){const action=todayContextAction({...food,now,sessions});assert.equal(action.href,'/athlete?session=next');assert.match(action.reason,/Next/);assert.match(action.reason,/completion has not been confirmed/);assert.doesNotMatch(action.reason,/fuel requirement|calorie deficit/);}
 const elapsed=todayContextAction({mealCount:0,now:new Date('2026-10-23T19:00:00Z'),sessions});assert.equal(elapsed.href,'/athlete?session=later');
});
test("a goal or missing schedule alone never manufactures a primary food action",()=>{
 const goal={mapping:'Protein distribution',sourceIds:['goal-protein']};
 for(const context of[{goal},{goal:{...goal,sourceIds:[]}},{sessions:[]},{}]){const action=todayContextAction({mealCount:1,...context});assert.equal(action.kind,'neutral');assert.equal(action.href,null);}
});
