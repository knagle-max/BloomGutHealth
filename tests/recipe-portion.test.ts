import test from 'node:test';
import assert from 'node:assert/strict';
import {recipes,mealContextSchema} from '../shared/meal-intelligence';
import {createRecipePortion,recipePortionSchema,recipeSourceRevision,validRecipeAllocation,preserveRecipePortionContext} from '../shared/recipe-portion';
test('explicit 1.5 of 4 equal portions allocates every source ingredient without mutating the recipe',async()=>{
 const recipe=structuredClone(recipes[0]),before=JSON.stringify(recipe),result=await createRecipePortion(recipe,4,1.5);
 assert.equal(result.ingredients.length,recipe.ingredients.length);
 result.ingredients.forEach((i,n)=>assert.equal(i.grams,recipe.ingredients[n].grams*.375));
 assert.equal(JSON.stringify(recipe),before);assert.equal(await validRecipeAllocation(result.portion,result.ingredients),true);
 assert.equal(mealContextSchema.safeParse({recipePortion:result.portion}).success,true);
 const changed=structuredClone(result.ingredients);changed[0].grams!+=1;assert.equal(await validRecipeAllocation(result.portion,changed),false);
 assert.equal(await validRecipeAllocation({...result.portion,allocationStatus:'edited-portion'},changed),true);
});
test('unknown, impossible and nonfinite portion inputs are rejected; copied source content has a stable revision',async()=>{
 for(const [prepared,eaten]of [[0,1],[-1,1],[4,0],[4,5],[NaN,1],[4,Infinity]])await assert.rejects(()=>createRecipePortion(recipes[0],prepared,eaten));
 const {portion,ingredients}=await createRecipePortion(recipes[0],4,1.5);assert.equal(recipePortionSchema.safeParse({...portion,equalPortionsConfirmed:false}).success,false);
 const changed=structuredClone(portion);changed.recipe.ingredients[0].grams+=1;assert.notEqual(await recipeSourceRevision(changed.recipe),portion.sourceRevision);assert.equal(await validRecipeAllocation(changed,ingredients),false);
 const frozen=JSON.parse(JSON.stringify(portion));assert.equal(await recipeSourceRevision(frozen.recipe),portion.sourceRevision);assert.equal(await validRecipeAllocation(frozen,ingredients),true);
});

test('unaware corrections retain frozen recipe provenance without claiming exact allocation',async()=>{
 const {portion}=await createRecipePortion(recipes[0],4,1.5);
 const kept=preserveRecipePortionContext({recipePortion:portion},{portion:'specified'});
 assert.deepEqual(kept.recipePortion,{...portion,allocationStatus:'edited-portion'});
 assert.equal(preserveRecipePortionContext({recipePortion:portion},{recipePortion:portion}).recipePortion,portion);
});


test('actual batch quantities and explicit omissions allocate from the adjusted batch while preserving the original template',async()=>{
 const original=structuredClone(recipes[0]);
 const adjustments=[{ingredientIndex:0,grams:160},{ingredientIndex:1,grams:0}];
 const {portion,ingredients}=await createRecipePortion(original,4,1.5,adjustments);
 assert.deepEqual(portion.recipe.ingredients,original.ingredients);
 assert.deepEqual(portion.batchAdjustments,adjustments);
 assert.equal(ingredients.length,original.ingredients.length-1);
 assert.equal(ingredients[0].grams,60);
 assert.equal(ingredients.some(i=>i.name===original.ingredients[1].name),false);
 assert.equal(await validRecipeAllocation(portion,ingredients),true);
 assert.equal(await validRecipeAllocation(portion,(await createRecipePortion(original,4,1.5)).ingredients),false);
 for(const invalid of [[{ingredientIndex:99,grams:2}],[{ingredientIndex:0,grams:-1}],[{ingredientIndex:0,grams:1},{ingredientIndex:0,grams:2}],original.ingredients.map((_,ingredientIndex)=>({ingredientIndex,grams:0}))])await assert.rejects(()=>createRecipePortion(original,4,1.5,invalid));
});
