import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID,createHash} from 'node:crypto';import {readFileSync} from 'node:fs';
import {equipmentAssemblyProjection} from '../shared/visual-asset-registry';import {equipmentAssemblyScene} from '../shared/equipment-assembly';import {equipmentId,equipmentProfileKey,type EquipmentLoadProfile} from '../shared/equipment-access';
const registry=JSON.parse(readFileSync(new URL('../docs/visual-assets/visual-asset-registry.json',import.meta.url),'utf8')),assets=equipmentAssemblyProjection(registry);
const profile=(unit:'kg'|'lb'='lb'):EquipmentLoadProfile=>({id:randomUUID(),hardwareRevision:randomUUID(),equipmentId:equipmentId('Barbell'),convention:'barbell-total',unit,loads:{kind:'bar-plates',bar:unit==='lb'?45:20,pairs:unit==='lb'?[45,25]:[20,10],hardware:'olympic-50mm',plateBore:'olympic-50mm'}});
test('dynamic profiles retain exact original bytes, shoulder anchors and mirror geometry',()=>{
 for(const assembly of assets)for(const file of assembly.role==='bar'?assembly.bars:assembly.plates)assert.equal(createHash('sha256').update(readFileSync('client/public'+file.path)).digest('hex'),file.sha256);
 const p=profile('kg'),scene=equipmentAssemblyScene(assets,p,80,'olympic-coloured');assert.equal(scene.status,'READY');if(scene.status!=='READY')return;
 assert.equal(scene.plates.length,4);assert.equal(scene.plates[0].x,242);assert.equal(scene.plates[1].x,958);assert.equal(scene.plates[2].x,242-scene.plates[0].width);assert.equal(scene.plates[3].x,958+scene.plates[1].width);assert.equal(scene.plates[0].y,300);
 const standard=profile('kg');if(standard.loads.kind==='bar-plates'){standard.loads.hardware='standard-1-inch';standard.loads.plateBore='standard-1-inch';for(const look of ['olympic-coloured','standard-iron-black']as const){const drawing=equipmentAssemblyScene(assets,standard,80,look);assert.equal(drawing.status,'READY');if(drawing.status==='READY')assert.match(drawing.bar.path,/standard-side-elevation\.svg$/);}}
 assert.equal(equipmentAssemblyScene(assets,p,60,'olympic-coloured').status,'READY');const fewer=equipmentAssemblyScene(assets,p,60,'olympic-coloured');if(fewer.status==='READY')assert.equal(fewer.plates.length,2);
 const iron=equipmentAssemblyScene(assets,p,80,'standard-iron-black');assert.equal(iron.status,'READY');if(iron.status==='READY'){assert.equal(iron.configuration.nativeTotal,80);assert.deepEqual(iron.configuration.pairs,scene.configuration.pairs);assert.notEqual(iron.plates[0].path,scene.plates[0].path);}
});
test('unknown, mismatched, unsupported and oversized drawing states keep numeric entry independent',()=>{
 const p=profile('kg');if(p.loads.kind!=='bar-plates')return;p.loads.hardware=null;assert.equal(equipmentAssemblyScene(assets,p,80,'olympic-coloured').status,'UNKNOWN_HARDWARE');p.loads.hardware='standard-1-inch';assert.equal(equipmentAssemblyScene(assets,p,80,'olympic-coloured').status,'MISMATCH');p.loads.hardware='olympic-50mm';assert.equal(equipmentAssemblyScene(assets,p,79,'olympic-coloured').status,'NO_EXACT_CONFIGURATION');p.loads.pairs=[7];assert.equal(equipmentAssemblyScene(assets,p,34,'olympic-coloured').status,'UNSUPPORTED_SIZE');p.loads.pairs=Array(10).fill(20);assert.equal(equipmentAssemblyScene(assets,p,420,'olympic-coloured').status,'REFERENCE_BOUNDS');
});
test('hardware revisions isolate historical comparison keys without changing permanent profile IDs',()=>{
 const p=profile(),before=equipmentProfileKey(p),copy={...p,hardwareRevision:randomUUID()};assert.notEqual(equipmentProfileKey(copy),before);assert.equal(copy.id,p.id);delete copy.hardwareRevision;assert.equal(equipmentProfileKey(copy),'equipment:'+p.id);
});

test('specialty and dumbbell equipment never inherit straight-bar geometry',()=>{
 for(const label of ['Dumbbell','Trap bar','Smith machine','EZ curl bar']){const p={...profile('kg'),equipmentId:equipmentId(label)};assert.equal(equipmentAssemblyScene(assets,p,80,'olympic-coloured').status,'UNSUPPORTED_EQUIPMENT');}
});
