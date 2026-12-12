import test from 'node:test';import assert from 'node:assert/strict';
import {shoppingItemKey,shoppingRemaining,shoppingText,shoppingCategory} from '../shared/planning-shopping';
const item={foodId:'synthetic-rice',name:'Rice, cooked',grams:300,preparation:'Cooked rice, no salt',sourceUrl:'https://example.org/reference',note:'Prepared weight'};
test('shopping observations preserve exact preparation/source identity and recorded quantity across plan changes',()=>{
 const key=shoppingItemKey(item),recorded={[key]:300};assert.equal(shoppingRemaining(item,recorded),0);assert.equal(shoppingRemaining({...item,grams:450},recorded),150);assert.equal(shoppingRemaining({...item,grams:200},recorded),0);
 assert.equal(shoppingRemaining({...item,preparation:'Dry rice'},recorded),300);assert.equal(shoppingRemaining({...item,sourceUrl:'https://example.org/new-source'},recorded),300);assert.equal(shoppingRemaining(item,{}),300);
 for(const invalid of [NaN,Infinity,-1])assert.equal(shoppingRemaining(item,{[key]:invalid}),300);
});
test('copy uses only grocery facts and retains prepared basis without invented purchase conversions',()=>{
 const text=shoppingText([item],{},g=>`${g} g`);assert.match(text,/300 g Rice, cooked/);assert.match(text,/Cooked rice, no salt/);assert.match(text,/Raw purchase quantities unavailable/);assert.doesNotMatch(text,/calories|genetic|target|diagnos|300 g dry/i);assert.match(shoppingText([item],{[shoppingItemKey(item)]:300},g=>`${g} g`),/Covered/);
});

test('source starch group is never mislabelled Produce and unknown foods are not guessed',()=>{
 for(const food of ['rice','quinoa','potato','sweetpotato','white-rice','millet','buckwheat','barley'])assert.equal(shoppingCategory(food),'Grains & potatoes');
 assert.equal(shoppingCategory('unsupported-food'),'Other ingredients');
});

test('manual grocery items retain explicit labels and unknown amounts without becoming recipe quantities',async()=>{
 const {manualShoppingItemSchema}=await import('../shared/planning-shopping');
 const extra=manualShoppingItemSchema.parse({id:'00000000-0000-4000-8000-000000000001',name:'  Kitchen towels  ',amount:'  2 rolls  ',collected:false});
 assert.equal(extra.name,'Kitchen towels');assert.equal(extra.amount,'2 rolls');assert.match(shoppingText([item],{},g=>`${g} g`,[extra]),/2 rolls Kitchen towels/);
 const unknown=manualShoppingItemSchema.parse({...extra,amount:''});assert.match(shoppingText([],{},g=>`${g} g`,[unknown]),/Amount unspecified Kitchen towels/);
 for(const value of [{...extra,name:' '},{...extra,amount:'2\nrolls'},{...extra,grams:100},{...extra,id:'display-name'}])assert.equal(manualShoppingItemSchema.safeParse(value).success,false);
 assert.equal(item.grams,300);
});
