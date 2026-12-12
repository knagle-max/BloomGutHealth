import {equipmentAssemblyFiles} from '../shared/equipment-assembly';
import {equipmentChoice} from '../shared/equipment-access';
import {createHash} from 'node:crypto';
import {readFile,writeFile,access} from 'node:fs/promises';
import {visualAssetRegistrySchema,editorialVisualProjection,exerciseDemonstrationProjection,equipmentIllustrationProjection,equipmentAssemblyProjection} from '../shared/visual-asset-registry';
const mode=process.argv[2];if(!['--write','--check'].includes(mode))throw Error('Use --write or --check');
const registry=visualAssetRegistrySchema.parse(JSON.parse(await readFile(new URL('../docs/visual-assets/visual-asset-registry.json',import.meta.url),'utf8')));
for(const asset of registry.assets)for(const path of asset.filePaths)await access(new URL('../client/public'+path,import.meta.url));
const projection=editorialVisualProjection(registry),text=`// Generated from docs/visual-assets/visual-asset-registry.json. Do not edit.\nimport type {EditorialMediaSlot} from './editorial-media';\nexport type BloomVisualAssetId=${projection.ids.map(id=>JSON.stringify(id)).join('|')};\nexport const editorialVisualAssetIds=${JSON.stringify(projection.bindings,null,2)} as const satisfies Record<EditorialMediaSlot,BloomVisualAssetId>;\n`;
const target=new URL('../client/src/content/visual-asset-ids.ts',import.meta.url);
if(mode==='--write')await writeFile(target,text);else if(await readFile(target,'utf8')!==text)throw Error('Visual ID delivery projection changed; review the master registry and regenerate');
const bound=registry.assets.filter(asset=>Object.values(projection.bindings).includes(asset.id));
console.log(`Visual registry: ${registry.assets.length} permanent IDs; ${bound.filter(asset=>asset.filePaths.length>0).length} existing media bindings and ${bound.filter(asset=>!asset.filePaths.length).length} reserved slots. All declared local files exist; reserved slots and lifecycle do not claim delivered artwork or independent review.`);

const demonstrations=exerciseDemonstrationProjection(registry);
const identities=new Set<string>();
for(const d of demonstrations){
 for(const id of d.exerciseIds){if(identities.has(id))throw Error('Ambiguous approved exercise demonstration: '+id);identities.add(id);}
 for(const p of d.perspectives){const bytes=await readFile(new URL('../client/public'+p.path,import.meta.url));if(createHash('sha256').update(bytes).digest('hex')!==p.sha256)throw Error('Exercise media checksum mismatch: '+p.path);}
}
const mediaTarget=new URL('../client/src/content/exercise-demonstrations.ts',import.meta.url);
const mediaText=`// Generated from the canonical visual asset registry. No independent attachments.\nimport type {ExerciseDemonstration} from '@shared/exercise-demonstration';\nexport const exerciseDemonstrations:readonly ExerciseDemonstration[]=${JSON.stringify(demonstrations,null,2)};\n`;
if(mode==='--write')await writeFile(mediaTarget,mediaText);else if(await readFile(mediaTarget,'utf8')!==mediaText)throw Error('Exercise demonstration projection is stale');

const equipment=equipmentIllustrationProjection(registry);
for(const illustration of equipment){if(illustration.equipmentIds.some(id=>!equipmentChoice(id)))throw Error('Unknown canonical equipment identity');const bytes=await readFile(new URL('../client/public'+illustration.path,import.meta.url));if(createHash('sha256').update(bytes).digest('hex')!==illustration.sha256)throw Error('Equipment original checksum mismatch: '+illustration.path);}
const equipmentTarget=new URL('../client/src/content/equipment-illustrations.ts',import.meta.url),equipmentText=`// Generated from the canonical visual asset registry. Representative types, never inventory or calibrated mass.\nexport const equipmentIllustrations=${JSON.stringify(equipment,null,2)} as const;\n`;
if(mode==='--write')await writeFile(equipmentTarget,equipmentText);else if(await readFile(equipmentTarget,'utf8')!==equipmentText)throw Error('Equipment illustration projection is stale');

const assemblies=equipmentAssemblyProjection(registry);
for(const assembly of assemblies)for(const file of equipmentAssemblyFiles(assembly)){const bytes=await readFile(new URL('../client/public'+file.path,import.meta.url));if(createHash('sha256').update(bytes).digest('hex')!==file.sha256)throw Error('Assembly source checksum mismatch');}
const assemblyTarget=new URL('../client/src/content/equipment-assemblies.ts',import.meta.url),assemblyText=`// Generated from the canonical visual asset registry. Representative source geometry, not physical fit.\nimport type {EquipmentAssembly} from '@shared/equipment-assembly';\nexport const equipmentAssemblies:readonly EquipmentAssembly[]=${JSON.stringify(assemblies,null,2)};\n`;
if(mode==='--write')await writeFile(assemblyTarget,assemblyText);else if(await readFile(assemblyTarget,'utf8')!==assemblyText)throw Error('Assembly delivery projection is stale');
