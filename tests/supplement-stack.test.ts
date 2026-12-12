import test from 'node:test';
import assert from 'node:assert/strict';
import {experienceSettingsSchema,settingsPatchSchema} from '../shared/experience';
import {supplementStackSchema} from '../shared/supplement-stack';
const item={id:'00000000-0000-4000-8000-000000000001',product:{source:'manual',id:'synthetic-label'},name:'Synthetic label',labelVersion:null,addedAt:'2026-12-11T12:00:00Z'};
test('Product intentions preserve identity without dose, consumption or inferred formulation',()=>{
 const stack=supplementStackSchema.parse([item]);assert.deepEqual(settingsPatchSchema.parse({supplementStack:stack}),{supplementStack:stack});assert.deepEqual(experienceSettingsSchema.parse({supplementStack:stack}).supplementStack,stack);
 assert.equal(experienceSettingsSchema.parse({}).supplementStack,undefined);
 for(const change of[{servings:1},{confirmedTaken:true},{status:'taken'}])assert.equal(supplementStackSchema.safeParse([{...item,...change}]).success,false);
 assert.equal(supplementStackSchema.safeParse([{...item,product:{...item.product,source:'usda-local'}}]).success,false);
 assert.equal(supplementStackSchema.safeParse([{...item,product:{...item.product,servings:1}}]).success,false);
 assert.equal(supplementStackSchema.safeParse([item,item]).success,false);
 assert.equal(supplementStackSchema.safeParse([item,{...item,id:'00000000-0000-4000-8000-000000000002'}]).success,false);
 assert.equal(supplementStackSchema.safeParse([{...item,labelVersion:'Printed revision A'}]).success,true);
});
