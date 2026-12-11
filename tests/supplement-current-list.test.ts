import test from 'node:test';import assert from 'node:assert/strict';
import {supplementStatementDescription} from '../shared/supplement-current-list';
test('current supplement statements are literal unverified names, not parsed labels or doses',()=>{
 assert.deepEqual(supplementStatementDescription('Magnesium — 200 mg daily'),{name:'Magnesium — 200 mg daily',servingDescription:null});
 assert.equal(supplementStatementDescription('x'.repeat(161)),null);assert.equal(supplementStatementDescription(''),null);
});
