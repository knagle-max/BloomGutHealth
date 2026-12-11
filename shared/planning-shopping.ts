import {z} from 'zod';
import {snapshotFoods} from './food-snapshot';
import type {WeeklyPlan} from './weekly-planner';
type Item=WeeklyPlan['shoppingList'][number];
/** View-only observations, never food intake or an inferred household inventory. */
export type ShoppingCollected=Record<string,number>;
const singleLine=(max:number)=>z.string().trim().max(max).refine(value=>!/[\x00-\x1f\x7f]/.test(value),'Use a single line.');
export const manualShoppingItemSchema=z.object({id:z.string().uuid(),name:singleLine(100).refine(value=>value.length>0,'Enter an item name.'),amount:singleLine(80),collected:z.boolean()}).strict();
export type ManualShoppingItem=z.infer<typeof manualShoppingItemSchema>;

export function shoppingCategory(foodId:string):string {
 const group=snapshotFoods.find(food=>food.id===foodId)?.group;
 return group==='vegetable'||group==='fruit'?'Produce':group==='protein'?'Protein foods':group==='grain'||group==='starch'?'Grains & potatoes':'Other ingredients';
}
export const shoppingItemKey=(item:Item)=>JSON.stringify([item.foodId,item.preparation,item.sourceUrl]);
export function shoppingRemaining(item:Item,collected:ShoppingCollected):number {
 const amount=collected[shoppingItemKey(item)];
 return Math.max(0,item.grams-(Number.isFinite(amount)&&amount>=0?amount:0));
}
/** Deliberately excludes plan targets, account context and biological reasoning. */
export function shoppingText(items:Item[],collected:ShoppingCollected,format:(grams:number)=>string,manual:ManualShoppingItem[]=[]):string {
 return ['Shopping list','Prepared amounts. Raw purchase quantities unavailable.',...items.map(item=>{
  const remaining=shoppingRemaining(item,collected);
  return `${remaining===0?'Covered':format(remaining)} ${item.name} — ${item.preparation} (plan: ${format(item.grams)})`;
 }),...(manual.length?['Your extras',...manual.map(item=>`${item.collected?'Covered':item.amount||'Amount unspecified'} ${item.name}${item.collected&&item.amount?` (${item.amount})`:''}`)]:[])].join('\n');
}
