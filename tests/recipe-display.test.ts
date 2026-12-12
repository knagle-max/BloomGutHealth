import test from 'node:test';
import assert from 'node:assert/strict';
import {recipeDisplayName} from '../client/src/lib/recipe-display';
test('recipe display keeps natural conjunction spacing while source preparation names remain unchanged',()=>{
 const source='Tofu (raw) & cooled potato bowl';
 assert.equal(recipeDisplayName(source),'Tofu & cooled potato bowl');
 assert.equal(source,'Tofu (raw) & cooled potato bowl');
 assert.equal(recipeDisplayName('Rice (cooked), beans (drained)'),'Rice, beans');
});
