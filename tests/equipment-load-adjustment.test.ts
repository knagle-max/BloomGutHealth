import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';import {equipmentLoadNeighbours} from '../shared/equipment-load-adjustment';import {equipmentId,type EquipmentLoadProfile} from '../shared/equipment-access';
const profile:EquipmentLoadProfile={id:randomUUID(),equipmentId:equipmentId('Dumbbell'),unit:'kg',convention:'per-dumbbell',loads:{kind:'fixed',values:[5,7,12]}};
test('quick adjustment uses only exact listed neighbours and never snaps a requested load',()=>{const original=structuredClone(profile);assert.deepEqual(equipmentLoadNeighbours(profile,8),{previous:7,next:12});assert.deepEqual(equipmentLoadNeighbours(profile,7),{previous:5,next:12});assert.deepEqual(profile,original);});
test('unknown differs from recorded zero and unavailable increments are not invented',()=>{assert.deepEqual(equipmentLoadNeighbours(profile,null),{previous:null,next:null});assert.deepEqual(equipmentLoadNeighbours(profile,0),{previous:null,next:5});assert.deepEqual(equipmentLoadNeighbours({...profile,loads:{kind:'adjustable',min:0,max:20,step:null}},8),{previous:null,next:null});assert.deepEqual(equipmentLoadNeighbours(profile,NaN),{previous:null,next:null});});

import {customEquipmentStepAllowed,explicitEquipmentLoadStep} from '../shared/equipment-load-adjustment';import {displayToKg} from '../shared/display-units';
test('explicit decimal steps remain exact in native kg/lb and never alter inventory',()=>{
 assert.equal(explicitEquipmentLoadStep(0.1,0.2,'kg').add,0.3);
 for(const unit of ['kg','lb']as const){const start=displayToKg(35,unit),up=explicitEquipmentLoadStep(start,2.5,unit);assert.equal(up.add,displayToKg(37.5,unit));assert.equal(up.subtract,displayToKg(32.5,unit));assert.equal(explicitEquipmentLoadStep(up.add!,2.5,unit).subtract,start);}
 const unknown={...profile,loads:{kind:'fixed' as const,values:[]}},copy=structuredClone(unknown);assert.equal(customEquipmentStepAllowed(unknown),true);assert.equal(customEquipmentStepAllowed(profile),false);explicitEquipmentLoadStep(10,2.5,'kg');assert.deepEqual(unknown,copy);
});
test('missing, invalid and unsupported precision never seed zero, round, cross limits or override mismatched hardware',()=>{
 assert.equal(explicitEquipmentLoadStep(null,2.5,'kg').status,'UNKNOWN_LOAD');assert.equal(explicitEquipmentLoadStep(0,null,'kg').status,'STEP_REQUIRED');assert.equal(explicitEquipmentLoadStep(0,2.5,'kg').subtract,null);assert.equal(explicitEquipmentLoadStep(0,2.5,'kg').add,2.5);assert.equal(explicitEquipmentLoadStep(2000,2.5,'kg').add,null);
 for(const value of [0,-1,NaN,Infinity])assert.equal(explicitEquipmentLoadStep(10,value,'kg').status,'INVALID_STEP');assert.equal(explicitEquipmentLoadStep(10,1e-13,'kg').status,'PRECISION_UNSUPPORTED');assert.equal(explicitEquipmentLoadStep(0.1234567890123,0.1,'kg').status,'PRECISION_UNSUPPORTED');
 const mismatch={...profile,equipmentId:equipmentId('Barbell'),hardwareRevision:randomUUID(),convention:'barbell-total' as const,loads:{kind:'bar-plates' as const,bar:null,pairs:[5],hardware:'olympic-50mm' as const,plateBore:'standard-1-inch' as const}};assert.equal(customEquipmentStepAllowed(mismatch),false);
});
