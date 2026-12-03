import {z} from 'zod';
import {equipmentHardwareSchema,equipmentId,type EquipmentLoadProfile} from './equipment-access';
import {barPlateConfiguration} from './bar-plate-configuration';
const path=z.string().regex(/^\/images\/equipment\/[A-Za-z0-9_@./-]+$/).refine(p=>!p.split('/').includes('..'));
const file=z.object({path,sha256:z.string().regex(/^[a-f0-9]{64}$/),hardware:equipmentHardwareSchema});
export const plateAppearanceSchema=z.enum(['olympic-coloured','standard-iron-black']);
export type PlateAppearance=z.infer<typeof plateAppearanceSchema>;
export const equipmentAssemblySchema=z.discriminatedUnion('role',[
 z.object({role:z.literal('bar'),sourceManifest:z.string(),viewBox:z.tuple([z.number(),z.number(),z.number().positive(),z.number().positive()]),axisY:z.number(),leftStop:z.number(),rightStop:z.number(),leftEnd:z.number(),rightEnd:z.number(),bars:z.array(file).min(1)}),
 z.object({role:z.literal('plates'),sourceManifest:z.string(),plates:z.array(file.extend({appearance:plateAppearanceSchema,unit:z.enum(['kg','lb']),nativeMass:z.number().positive(),width:z.number().positive(),height:z.number().positive()})).min(1)}),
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
