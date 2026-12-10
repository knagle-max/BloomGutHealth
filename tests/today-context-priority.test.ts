import test from 'node:test';
import assert from 'node:assert/strict';
import {todayContextAction} from '../shared/today-focus';
const now=new Date('2026-12-10T12:00:00Z'),sessions=[{id:'synthetic-session',title:'Synthetic planned training',startsAt:'2026-12-10T15:00:00Z',status:'planned'}];
test('source-bound session review stays eligible without food and during food-only failures',()=>{
 for(const food of[{mealCount:0},{mealCount:0,loading:true},{mealCount:0,unavailable:true},{mealCount:2,missingNutritionCount:1}]){
  const action=todayContextAction({...food,now,sessions});assert.equal(action.href,'/athlete?session=synthetic-session');assert.match(action.reason,/planned/);assert.doesNotMatch(action.reason,/energy requirement|need.*fuel|calorie deficit/);
 }
});
test('no sourced candidate is a neutral outcome, never an automatic food prompt',()=>{
 for(const sessions of[undefined,[],[{...({id:'synthetic-session',title:'Synthetic'}),startsAt:'invalid',status:'planned'}],[{id:'synthetic-session',title:'Synthetic',startsAt:'2026-12-10T15:00:00Z',status:'completed'}]]){
  const action=todayContextAction({mealCount:0,now,sessions});assert.equal(action.href,null);assert.equal(action.kind,'neutral');
 }
});
