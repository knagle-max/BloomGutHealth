import test from 'node:test';
import assert from 'node:assert/strict';
import {supplementHistoryChoices} from '../shared/supplement-intake';
const at='2026-12-01T12:00:00Z',now=new Date('2026-12-04T12:00:00Z');
const label={source:'manual',id:'synthetic-label',name:'Synthetic label',brand:'Synthetic',servingDescription:'2 capsules',servingGrams:null,perServing:{vitamin_c_mg:20},url:null,retrievedAt:at,notes:[]};
const value={takenAt:at,confirmedAt:at,confirmedTaken:true,servings:3,label,mineralBasis:{iron_mg:'unknown',magnesium_mg:'unknown',zinc_mg:'unknown'},formulation:{labelVersion:'Synthetic previous version',batch:'Synthetic batch'}};
const record=(id='1'.repeat(64),userId='a')=>({id,userId,createdAt:at,updatedAt:at,kind:'supplement-intake',payload:{version:1,valueKind:'confirmed-supplement-consumption',intentId:'00000000-0000-4000-8000-000000000001',revision:'00000000-0000-4000-8000-000000000002',lifecycleId:'00000000-0000-4000-8000-000000000003',original:value,current:value,corrections:[]}});
test('history choices contain source identity and prior label only, never an intake command or previous dose',()=>{
 const rows=[record(),record('2'.repeat(64))],before=JSON.stringify(rows),choices=supplementHistoryChoices('a',rows,now);assert.equal(choices.length,1);assert.equal(choices[0].label.id,label.id);assert.equal(choices[0].sourceIntakeId,rows[0].id);assert.deepEqual(Object.keys(choices[0]).sort(),['label','sourceIntakeId']);assert.equal(JSON.stringify(rows),before);
});
test('history choices exclude wrong accounts, invalid/future sources and contradictory copies',()=>{
 assert.deepEqual(supplementHistoryChoices('a',[record(undefined,'b')],now),[]);assert.deepEqual(supplementHistoryChoices('',[record()],now),[]);
 const source=record(),future={...source,payload:{...source.payload,original:{...value,takenAt:'2027-01-01T12:00:00Z'},current:{...value,takenAt:'2027-01-01T12:00:00Z'}}};assert.deepEqual(supplementHistoryChoices('a',[future,{}],now),[]);
 const changed={...source,payload:{...source.payload,current:{...value,servings:5}}};assert.deepEqual(supplementHistoryChoices('a',[source,changed],now),[]);
});
