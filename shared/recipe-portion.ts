import {z} from 'zod';
import type {Recipe,Ingredient} from './meal-intelligence';
/** Frozen recipe provenance inside the existing private meal, not a batch store.
 * The digest identifies copied content; it is not scientific review or a signature. */
export const recipeSourceSnapshotSchema=z.object({id:z.string().min(1).max(100),name:z.string().min(1).max(200),ingredients:z.array(z.object({name:z.string().min(1).max(120),grams:z.number().finite().positive().max(3000),tags:z.array(z.string().max(100)).max(50)}).strict()).min(1).max(20),steps:z.array(z.string().max(3000)).max(100),minutes:z.number().finite().positive().max(1440)}).strict();
export const recipePortionSchema=z.object({version:z.literal(1),source:z.literal('copied-curated-template'),sourceRevision:z.string().regex(/^[a-f0-9]{64}$/),recipe:recipeSourceSnapshotSchema,preparedServings:z.number().finite().positive().max(1000),consumedServings:z.number().finite().positive().max(1000),equalPortionsConfirmed:z.literal(true),batchIngredientsConfirmed:z.literal(true),allocationStatus:z.enum(['proportional','edited-portion'])}).strict().refine(v=>v.consumedServings<=v.preparedServings,'The consumed portion cannot exceed the prepared batch.');
export type RecipePortion=z.infer<typeof recipePortionSchema>;
export function recipeSourceSnapshot(recipe:Recipe){return recipeSourceSnapshotSchema.parse({id:recipe.id,name:recipe.name,ingredients:recipe.ingredients.map(i=>({name:i.name,grams:i.grams,tags:[...i.tags]})),steps:[...recipe.steps],minutes:recipe.minutes});}
export async function recipeSourceRevision(recipe:RecipePortion['recipe']){
 const value=recipeSourceSnapshotSchema.parse(recipe);
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)));
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
export function equalPortionIngredients(recipe:RecipePortion['recipe'],preparedServings:number,consumedServings:number):Ingredient[]{
 if(!Number.isFinite(preparedServings)||!Number.isFinite(consumedServings)||preparedServings<=0||consumedServings<=0||preparedServings>1000||consumedServings>preparedServings)throw Error('Choose a valid batch and consumed share.');
 const ratio=consumedServings/preparedServings;
 return recipe.ingredients.map(i=>({name:i.name,grams:i.grams*ratio,preparation:i.name,assumption:`User-confirmed ${consumedServings} of ${preparedServings} equal portions; recipe ${recipe.id}. Review actual ingredients and preparation.`}));
}
export function allocatedRecipeIngredients(portion:RecipePortion):Ingredient[]{
 const parsed=recipePortionSchema.parse(portion);return equalPortionIngredients(parsed.recipe,parsed.preparedServings,parsed.consumedServings);
}
export async function createRecipePortion(recipe:Recipe,preparedServings:number,consumedServings:number){
 const snapshot=recipeSourceSnapshot(recipe);
 const portion=recipePortionSchema.parse({version:1,source:'copied-curated-template',sourceRevision:await recipeSourceRevision(snapshot),recipe:snapshot,preparedServings,consumedServings,equalPortionsConfirmed:true,batchIngredientsConfirmed:true,allocationStatus:'proportional'});
 return {portion,ingredients:allocatedRecipeIngredients(portion)};
}
/** A proportional assertion must match every included consumed ingredient.
 * Canonical matching may resolve a copied name; gram allocation remains in source order.
 * Explicit later edits retain provenance but do not claim exact batch allocation. */
export async function validRecipeAllocation(portion:RecipePortion,ingredients:readonly Ingredient[]|undefined){
 const parsed=recipePortionSchema.safeParse(portion);if(!parsed.success||!ingredients?.length)return false;
 if(await recipeSourceRevision(parsed.data.recipe)!==parsed.data.sourceRevision)return false;
 if(parsed.data.allocationStatus==='edited-portion')return true;
 const expected=allocatedRecipeIngredients(parsed.data);
 return expected.length===ingredients.length&&expected.every((row,index)=>{const actual=ingredients[index];return actual.grams!==null&&Math.abs(actual.grams-row.grams!)<=1e-9*Math.max(1,row.grams!)&&!actual.product;});
}
/** Older correction clients must not erase the original recipe snapshot. Their
 * new actual foods are conservatively marked as independent portion edits. */
export function preserveRecipePortionContext<T extends object>(previous:unknown,next:T):T&{recipePortion?:unknown}{
 if('recipePortion' in next||!previous||typeof previous!=='object'||!('recipePortion' in previous))return next;
 const existing=(previous as {recipePortion:unknown}).recipePortion,parsed=recipePortionSchema.safeParse(existing);
 return {...next,recipePortion:parsed.success?{...parsed.data,allocationStatus:'edited-portion'}:existing};
}
