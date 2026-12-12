import test from 'node:test';import assert from 'node:assert/strict';
import {profileSectionForAnchor,profileSections} from '../shared/profile-navigation';
test('Existing profile links open their original editor without a new route or data store',()=>{
 for(const[id,section]of Object.entries({'nutrition-profile':'profile-personal','measurement-units':'profile-display-units','food-preferences':'profile-food','profile-account':'profile-account',privacy:'privacy',connections:'connections','advanced-settings':'advanced-settings','profile-display-units':'profile-display-units'}))assert.equal(profileSectionForAnchor(id),section);
 for(const row of profileSections)assert.equal(profileSectionForAnchor(row.id),row.id);
 for(const hash of['','__proto__','unknown','nutrition-profile?user=other'])assert.equal(profileSectionForAnchor(hash),null);
 assert.equal(new Set(profileSections.map(row=>row.id)).size,profileSections.length);
});
