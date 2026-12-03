import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {canRecordQualitativeEquipment,qualitativeEquipmentOptions,equipmentId,type EquipmentContext} from '../shared/equipment-access';
import {setLoadContextSchema} from '../shared/training-set-context';
test('qualitative context uses owned identity without inventing resistance or availability',()=>{
 const context:EquipmentContext={id:randomUUID(),name:'Synthetic setup',reviewedAt:'2026-12-01T12:00:00Z',items:[{id:equipmentId('Resistance band'),availability:'usually'},{id:equipmentId('Cable rope attachment'),availability:'usually',quantity:1},{id:'extra.door-anchor',availability:'unknown'},{id:'extra.long-loop-band',availability:'usually',quantity:0}],profiles:[],customEquipment:[]};
 const original=JSON.stringify(context),options=qualitativeEquipmentOptions(context);assert.equal(options.length,2);assert.equal(JSON.stringify(context),original);assert.ok(options.every(o=>!('loadKg' in o)&&!('unit' in o)&&!('convention' in o)));
 for(const option of options)assert.ok(setLoadContextSchema.safeParse({version:1,equipmentKey:option.key,convention:'external-total'}).success);
 assert.notEqual(qualitativeEquipmentOptions({...context,id:randomUUID()})[0].key,options[0].key);assert.deepEqual(qualitativeEquipmentOptions(null),[]);
});

test('qualitative recording never replaces an established primary source',()=>{assert.equal(canRecordQualitativeEquipment({equipmentKey:'profile:synthetic-primary'}),false);assert.equal(canRecordQualitativeEquipment(null),true);assert.equal(canRecordQualitativeEquipment({equipmentKey:'qualitative:synthetic-owner:type'}),true);});
