import test from 'node:test';import assert from 'node:assert/strict';
import {recipes} from '../shared/meal-intelligence';import {createRecipePortion,validRecipeAllocation} from '../shared/recipe-portion';
import {makeRecipePortionTransfer,readRecipePortionTransfer} from '../shared/recipe-portion-handoff';
test('confirmed planning batch uses original recipe source and actual allocation with an owner-bound opaque navigation handle',async()=>{
 const recipe=recipes[0],adjustments=recipe.ingredients.map((i,ingredientIndex)=>({ingredientIndex,grams:i.grams*4}));const {portion,ingredients}=await createRecipePortion(recipe,4,1.5,adjustments,'copied-planning-template');
 assert.equal(portion.recipe.ingredients[0].grams,recipe.ingredients[0].grams);assert.equal(ingredients[0].grams,recipe.ingredients[0].grams*1.5);assert.equal(await validRecipeAllocation(portion,ingredients),true);
 const transfer=makeRecipePortionTransfer('synthetic-owner',portion,ingredients);assert.ok(transfer);const state={kind:'bloom-recipe-portion-v1',key:transfer.key};assert.equal(JSON.stringify(state).includes(recipe.name),false);
 assert.ok(readRecipePortionTransfer(state,transfer,'synthetic-owner'));assert.equal(readRecipePortionTransfer(state,transfer,'another-owner'),undefined);assert.equal(readRecipePortionTransfer({...state,key:'wrong'},transfer,'synthetic-owner'),undefined);assert.equal(readRecipePortionTransfer(state,null,'synthetic-owner'),undefined);
});
