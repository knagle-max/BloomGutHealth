import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';
import {dumbbellWeightChoices} from '../shared/equipment-weight-choices';import {equipmentId,type EquipmentLoadProfile} from '../shared/equipment-access';import {displayToKg} from '../shared/display-units';
const profile:EquipmentLoadProfile={id:randomUUID(),equipmentId:equipmentId('Dumbbell'),unit:'lb',convention:'per-dumbbell',loads:{kind:'fixed',values:[35,20,30]}};
test('visual choices preserve all exact inventory masses including unsupported artwork, without mutation',()=>{const before=structuredClone(profile),choices=dumbbellWeightChoices(profile);assert.deepEqual(choices.map(c=>c.native),[20,30,35]);assert.equal(choices[2].loadKg,displayToKg(35,'lb'));assert.deepEqual(profile,before);});
test('unknown, aggregate and different equipment never become individual dumbbell choices',()=>{assert.deepEqual(dumbbellWeightChoices({...profile,convention:'combined-dumbbell'}),[]);assert.deepEqual(dumbbellWeightChoices({...profile,equipmentId:equipmentId('Barbell')}),[]);assert.deepEqual(dumbbellWeightChoices({...profile,loads:{kind:'fixed',values:[]}}),[]);assert.deepEqual(dumbbellWeightChoices({...profile,loads:{kind:'adjustable',min:null,max:20,step:null}}),[]);});

import {equipmentWeightChoices} from '../shared/equipment-weight-choices';
test('bar and loadable choices retain native exact configurations and distinct load bases',()=>{
 const bar:EquipmentLoadProfile={...profile,hardwareRevision:randomUUID(),equipmentId:equipmentId('Barbell'),convention:'barbell-total',loads:{kind:'bar-plates',bar:45,pairs:[45,25],hardware:'olympic-50mm',plateBore:'olympic-50mm'}};
 assert.deepEqual(equipmentWeightChoices(bar).map(c=>c.native),[45,95,135,185]);
 const bell:EquipmentLoadProfile={...profile,hardwareRevision:randomUUID(),loads:{kind:'loadable-dumbbell',base:5,collars:'unknown',pairs:[5,2.5],hardware:'standard-1-inch',plateBore:'standard-1-inch'}};assert.deepEqual(equipmentWeightChoices(bell).map(c=>c.native),[5,10,15,20]);assert.deepEqual(equipmentWeightChoices({...bell,convention:'combined-dumbbell'}),[]);if(bell.loads.kind==='loadable-dumbbell'){bell.loads.base=null;assert.deepEqual(equipmentWeightChoices(bell),[]);}
});
