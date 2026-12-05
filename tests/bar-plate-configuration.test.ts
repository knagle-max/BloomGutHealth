import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';
import {barPlateConfiguration} from '../shared/bar-plate-configuration';
import {displayToKg} from '../shared/display-units';import {equipmentId,type EquipmentLoadProfile} from '../shared/equipment-access';
const profile=(unit:'kg'|'lb'='kg',bar:number|null=20,pairs=[20,10]):EquipmentLoadProfile=>({id:randomUUID(),equipmentId:equipmentId('Barbell'),unit,convention:'barbell-total',loads:{kind:'bar-plates',bar,pairs}});
test('185lb and80kg retain native per-side counts and source total',()=>{
 for(const[p,target]of [[profile('lb',45,[45,25]),185],[profile(),80]]as const){const r=barPlateConfiguration(p,displayToKg(target,p.unit));assert.equal(r.status,'EXACT');assert.equal(r.exact?.nativeTotal,target);assert.equal(r.exact?.pairs.length,2);assert.equal(r.exact?.unit,p.unit);}
});
test('bounded non-greedy search uses each declared pair once and retains duplicate pairs',()=>{
 const p=profile('kg',10,[4,3,3]);const r=barPlateConfiguration(p,22);assert.equal(r.status,'EXACT');assert.deepEqual(r.exact?.pairs.map(x=>x.index),[1,2]);assert.equal(barPlateConfiguration(profile('kg',20,[5]),40).status,'ABOVE_AVAILABLE');assert.equal(barPlateConfiguration(profile('kg',20,[5,5]),40).exact?.pairs.length,2);
});
test('impossible, below-base, empty and missing requests never silently round or invent plates',()=>{
 const p=profile('kg',20,[10]);const r=barPlateConfiguration(p,35);assert.equal(r.status,'BETWEEN');assert.equal(r.lower?.nativeTotal,20);assert.equal(r.upper?.nativeTotal,40);assert.equal(r.exact,null);assert.equal(barPlateConfiguration(p,0).status,'BELOW_BAR');assert.equal(barPlateConfiguration(p,null).status,'UNKNOWN_REQUEST');assert.equal(barPlateConfiguration(profile('kg',20,[]),20).status,'EXACT');assert.equal(barPlateConfiguration(profile('kg',null),20).status,'SOURCE_UNAVAILABLE');assert.equal(barPlateConfiguration(p,NaN).status,'INVALID_REQUEST');assert.equal(barPlateConfiguration({...p,convention:'assistance'},20).status,'SOURCE_UNAVAILABLE');
});
test('decimal inventory stays exact within supported precision; excessive precision abstains',()=>{
 const p=profile('kg',0.1,[0.1]);assert.equal(barPlateConfiguration(p,0.3).exact?.nativeTotal,0.3);assert.equal(barPlateConfiguration(p,0.30000001).exact,null);assert.equal(barPlateConfiguration(profile('kg',20,[1e-13]),20).status,'PRECISION_UNSUPPORTED');
});
