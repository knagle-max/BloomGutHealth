import {loadableDumbbellConfiguration} from './loadable-dumbbell-configuration';
import {displayToKg} from './display-units';
import {z} from 'zod';
import {equipmentHardwareSchema,equipmentId,availableProfileLoads,type EquipmentLoadProfile} from './equipment-access';
import {barPlateConfiguration} from './bar-plate-configuration';
const path=z.string().regex(/^\/images\/equipment\/[A-Za-z0-9_@./-]+$/).refine(p=>!p.split('/').includes('..'));
const file=z.object({path,sha256:z.string().regex(/^[a-f0-9]{64}$/),hardware:equipmentHardwareSchema});
export const plateAppearanceSchema=z.enum(['olympic-coloured','standard-iron-black']);
export type PlateAppearance=z.infer<typeof plateAppearanceSchema>;
export const equipmentAssemblySchema=z.discriminatedUnion('role',[
 z.object({role:z.literal('bar'),sourceManifest:z.string(),viewBox:z.tuple([z.number(),z.number(),z.number().positive(),z.number().positive()]),axisY:z.number(),leftStop:z.number(),rightStop:z.number(),leftEnd:z.number(),rightEnd:z.number(),bars:z.array(file).min(1)}),
 z.object({role:z.literal('plates'),sourceManifest:z.string(),plates:z.array(file.extend({appearance:plateAppearanceSchema,unit:z.enum(['kg','lb']),nativeMass:z.number().positive(),width:z.number().positive(),height:z.number().positive()})).min(1)}),
 z.object({role:z.literal('fixed-dumbbells'),sourceManifest:z.string(),drawings:z.array(z.object({path,sha256:z.string().regex(/^[a-f0-9]{64}$/),massFixtureLb:z.number().positive()})).min(1)}),
 z.object({role:z.literal('loadable-dumbbells'),sourceManifest:z.string(),collarManifest:z.string(),handles:z.array(file.extend({viewBox:z.tuple([z.number(),z.number(),z.number().positive(),z.number().positive()]),axisY:z.number(),leftStop:z.number(),rightStop:z.number(),leftEnd:z.number(),rightEnd:z.number(),plateScale:z.number().positive()})).min(1),collars:z.array(file.extend({viewBox:z.tuple([z.number(),z.number(),z.number().positive(),z.number().positive()])})).min(1)}),
]);
export type EquipmentAssembly=z.infer<typeof equipmentAssemblySchema>;
/** Exact approved profiles, not product dimensions or capacity certification.
 * Each image is a separate SVG document, preserving source bytes/ID namespaces. */
export function equipmentAssemblyScene(assets:readonly EquipmentAssembly[],profile:EquipmentLoadProfile,loadKg:number|null,appearance:PlateAppearance){
 if(profile.equipmentId!==equipmentId('Barbell'))return{status:'UNSUPPORTED_EQUIPMENT' as const};
 const config=barPlateConfiguration(profile,loadKg),loads=profile.loads;
 if(loads.kind!=='bar-plates'||!loads.hardware||!loads.plateBore)return{status:'UNKNOWN_HARDWARE' as const};
 if(loads.hardware!==loads.plateBore)return{status:'MISMATCH' as const};
 if(!config.exact)return{status:'NO_EXACT_CONFIGURATION' as const};
 const stage=assets.find((a):a is Extract<EquipmentAssembly,{role:'bar'}>=>a.role==='bar'),library=assets.find((a):a is Extract<EquipmentAssembly,{role:'plates'}>=>a.role==='plates');
 const bar=stage?.bars.find(b=>b.hardware===loads.hardware);
 if(!stage||!library||!bar)return{status:'UNAVAILABLE' as const};
 let depth=0;const plates:{path:string;side:'left'|'right';x:number;y:number;width:number;height:number;sourceIndex:number}[]=[];
 const pairs=[...config.exact.pairs].sort((a,b)=>b.massNative-a.massNative||a.index-b.index);
 for(const pair of pairs){const module=library.plates.find(p=>p.hardware===loads.hardware&&p.appearance===appearance&&p.unit===profile.unit&&p.nativeMass===pair.massNative);if(!module)return{status:'UNSUPPORTED_SIZE' as const};
  plates.push({path:module.path,side:'left',x:stage.leftStop-depth,y:stage.axisY,width:module.width,height:module.height,sourceIndex:pair.index},{path:module.path,side:'right',x:stage.rightStop+depth,y:stage.axisY,width:module.width,height:module.height,sourceIndex:pair.index});depth+=module.width;
 }
 if(depth>stage.leftStop-stage.leftEnd||depth>stage.rightEnd-stage.rightStop)return{status:'REFERENCE_BOUNDS' as const};
 return{status:'READY' as const,stage,bar,plates,configuration:config.exact};
}

export function equipmentAssemblyFiles(a:EquipmentAssembly){return a.role==='bar'?a.bars:a.role==='plates'?a.plates:a.role==='fixed-dumbbells'?a.drawings:[...a.handles,...a.collars];}
/** Representative fixed-head art is not identification of a commercial model. */
export function fixedDumbbellScene(assets:readonly EquipmentAssembly[],profile:EquipmentLoadProfile,loadKg:number|null){
 if(profile.equipmentId!==equipmentId('Dumbbell'))return{status:'UNSUPPORTED_EQUIPMENT' as const};
 if(profile.loads.kind!=='fixed')return{status:'UNSUPPORTED_FORMAT' as const};
 if(profile.convention==='combined-dumbbell')return{status:'COMBINED_SPLIT_UNKNOWN' as const};
 if(!['per-dumbbell','combined-dumbbell'].includes(profile.convention))return{status:'UNSUPPORTED_BASIS' as const};
 if(loadKg===null||!Number.isFinite(loadKg)||!availableProfileLoads(profile)?.includes(loadKg))return{status:'UNAVAILABLE_LOAD' as const};
 const count=1,perBellKg=loadKg;
 const library=assets.find((a):a is Extract<EquipmentAssembly,{role:'fixed-dumbbells'}>=>a.role==='fixed-dumbbells'),drawing=library?.drawings.find(d=>displayToKg(d.massFixtureLb,'lb')===perBellKg);
 if(!drawing)return{status:'UNSUPPORTED_SIZE' as const};
 return{status:'READY' as const,drawing,count,perBellKg,loadKg};
}

export function loadableDumbbellScene(assets:readonly EquipmentAssembly[],profile:EquipmentLoadProfile,loadKg:number|null,appearance:PlateAppearance){
 if(profile.equipmentId!==equipmentId('Dumbbell')||profile.loads.kind!=='loadable-dumbbell')return{status:'UNSUPPORTED_EQUIPMENT' as const};
 const q=profile.loads;if(!q.hardware||!q.plateBore)return{status:'UNKNOWN_HARDWARE' as const};if(q.hardware!==q.plateBore)return{status:'MISMATCH' as const};
 const config=loadableDumbbellConfiguration(profile,loadKg);if(!config.exact)return{status:config.status};
 const library=assets.find((a):a is Extract<EquipmentAssembly,{role:'loadable-dumbbells'}>=>a.role==='loadable-dumbbells'),plates=assets.find((a):a is Extract<EquipmentAssembly,{role:'plates'}>=>a.role==='plates'),handle=library?.handles.find(h=>h.hardware===q.hardware),collar=q.collars==='pair'?library?.collars.find(c=>c.hardware===q.hardware):undefined;
 if(!library||!plates||!handle||q.collars==='pair'&&!collar)return{status:'UNAVAILABLE' as const};
 const mounted:{path:string;side:'left'|'right';sourceIndex:number;x:number;y:number;width:number;height:number}[]=[];let depth=0;
 for(const pair of [...config.exact.pairs].sort((a,b)=>b.massNative-a.massNative||a.index-b.index)){
  const module=plates.plates.find(p=>p.hardware===q.hardware&&p.appearance===appearance&&p.unit===profile.unit&&p.nativeMass===pair.massNative);if(!module)return{status:'UNSUPPORTED_SIZE' as const};
  const width=module.width*handle.plateScale,height=module.height*handle.plateScale;if(height/2>Math.min(handle.axisY-handle.viewBox[1],handle.viewBox[1]+handle.viewBox[3]-handle.axisY))return{status:'REFERENCE_BOUNDS' as const};
  mounted.push({path:module.path,side:'left',sourceIndex:pair.index,x:handle.leftStop-depth,y:handle.axisY,width,height},{path:module.path,side:'right',sourceIndex:pair.index,x:handle.rightStop+depth,y:handle.axisY,width,height});depth+=width;
 }
 if(depth+(collar?.viewBox[2]??0)>Math.min(handle.leftStop-handle.leftEnd,handle.rightEnd-handle.rightStop))return{status:'REFERENCE_BOUNDS' as const};
 return{status:'READY' as const,handle,mounted,collar,depth,collarState:q.collars,configuration:config.exact};
}
