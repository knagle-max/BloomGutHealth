import test from 'node:test';
import assert from 'node:assert/strict';
import {plannedMealReviewHref,planningRecipes} from '../shared/weekly-planner';
import {parseExplicitIngredients} from '../shared/meal-intelligence';
test('weekly meal selection transfers every exact personal prepared mass to canonical Food review, not household intake',()=>{
 const recipe=planningRecipes()[0],before=JSON.stringify(recipe),href=plannedMealReviewHref({recipe,portion:.75,slot:'dinner'});
 assert.ok(href);const url=new URL(href,'https://bloom.test');assert.equal(url.pathname,'/log-meal');assert.equal(url.searchParams.get('type'),'dinner');
 const ingredients=parseExplicitIngredients(url.searchParams.get('description')!);
 assert.equal(ingredients.length,recipe.ingredients.length);ingredients.forEach((i,n)=>assert.equal(i.grams,recipe.ingredients[n].grams*.75));
 assert.equal(url.searchParams.has('eatenAt'),false,'A relative planned day is not an actual consumption timestamp');assert.equal(url.searchParams.has('recipe'),false,'Weekly IDs do not masquerade as curated Cookbook identities');assert.equal(JSON.stringify(recipe),before);
});
test('incomplete planned ingredients cannot be silently dropped or turned into an actual portion',()=>{
 const recipe=planningRecipes()[0];for(const grams of [null,0,-1,Infinity])assert.equal(plannedMealReviewHref({recipe:{...recipe,ingredients:[{...recipe.ingredients[0],grams}]} as any,portion:1,slot:'lunch'}),null);
 for(const portion of [NaN,0,Infinity])assert.equal(plannedMealReviewHref({recipe,portion,slot:'lunch'}),null);
 assert.equal(plannedMealReviewHref({recipe,portion:1,slot:'unrecorded'}),null);
});
