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
