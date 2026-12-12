import React from 'react';
import test from 'node:test';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import SetEquipmentReferences from '../client/src/components/SetEquipmentReferences';
test('removed inventory does not erase frozen support facts or prevent an explicit correction',()=>{
 const references=[{role:'support' as const,equipmentKey:'synthetic-prior:bench',label:'Prior bench name',quantity:1},{role:'attachment' as const,equipmentKey:'synthetic-prior:rope',label:'Prior rope name',quantity:1}];
 const before=JSON.stringify(references),html=renderToStaticMarkup(<SetEquipmentReferences setup={null} value={references} disabled={false} onChange={()=>{throw Error('Rendering cannot save');}}/>);
 assert.match(html,/Prior bench name/);assert.match(html,/Prior rope name/);assert.match(html,/Recorded reference/);assert.equal((html.match(/checked=""/g)??[]).length,2);assert.doesNotMatch(html,/disabled=""/);assert.equal(JSON.stringify(references),before);
});

test('no supplementary inventory or recorded references adds no empty UI space',()=>{assert.equal(renderToStaticMarkup(<SetEquipmentReferences setup={null} value={undefined} disabled={false} onChange={()=>{}}/>),'');});
