import {z} from 'zod';
import {ingredientSchema,type Ingredient} from './meal-intelligence';
import {recipePortionSchema,type RecipePortion} from './recipe-portion';
const transferSchema=z.object({key:z.string().uuid(),owner:z.string().min(1).max(200),source:recipePortionSchema,ingredients:z.array(ingredientSchema).min(1).max(20)}).strict();
export type RecipePortionTransfer=z.infer<typeof transferSchema>;
/** One frozen, unsaved proposal in account/tab memory. History contains only its opaque handle. */
export function makeRecipePortionTransfer(owner:string|undefined,source:RecipePortion,ingredients:Ingredient[]):RecipePortionTransfer|undefined {
 const parsed=transferSchema.safeParse({key:crypto.randomUUID(),owner,source,ingredients});return parsed.success?parsed.data:undefined;
}
export function readRecipePortionTransfer(state:unknown,pending:unknown,owner:string|undefined):RecipePortionTransfer|undefined {
 const handle=z.object({kind:z.literal('bloom-recipe-portion-v1'),key:z.string().uuid()}).strict().safeParse(state),proposal=transferSchema.safeParse(pending);
 return handle.success&&proposal.success&&owner&&proposal.data.owner===owner&&handle.data.key===proposal.data.key?proposal.data:undefined;
}
