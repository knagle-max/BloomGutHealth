import {equipmentAssemblySchema,equipmentAssemblyFiles} from './equipment-assembly';
import {z} from 'zod';
import {exerciseDemonstrationSchema,eligibleExerciseDemonstration} from './exercise-demonstration';

export const visualAssetIdSchema=z.string().regex(/^BVA-[0-9]{4}$/);
export const visualAssetLifecycleSchema=z.enum(['Identified','Briefed','Approved for Production','Generated','Design Reviewed','Scientific Reviewed','Approved','Integrated','Visually Verified','Retired']);
export const equipmentIllustrationSchema=z.object({equipmentIds:z.array(z.string().regex(/^(?:equipment|extra)\.[a-z0-9-]+$/)).min(1),path:z.string().regex(/^\/images\/equipment\/[A-Za-z0-9_@./-]+$/).refine(path=>!path.split('/').includes('..')),sha256:z.string().regex(/^[a-f0-9]{64}$/),sourceArchiveSha256:z.string().regex(/^[a-f0-9]{64}$/),sourcePath:z.string().min(1),usage:z.literal('representative-type-selector')}).strict();
const localAssetPath=z.string().regex(/^\/(?:images|brand|science)\/[A-Za-z0-9_@./-]+$/).refine(path=>!path.split('/').includes('..'),'Asset paths cannot escape public artwork');
export const visualAssetRegistrySchema=z.object({
 schemaVersion:z.literal('1.0.0'),
 assets:z.array(z.object({equipmentAssembly:equipmentAssemblySchema.optional(),equipmentAssemblies:z.array(equipmentAssemblySchema).min(1).optional(),equipmentIllustration:equipmentIllustrationSchema.optional(),equipmentIllustrations:z.array(equipmentIllustrationSchema).min(1).optional(),exerciseDemonstration:exerciseDemonstrationSchema.optional(),id:visualAssetIdSchema,name:z.string().min(1),route:z.string().min(1),component:z.string().min(1),purpose:z.string().min(1),category:z.string().min(1),mode:z.array(z.string().min(1)).min(1),lifecycle:visualAssetLifecycleSchema,ownerApproval:z.object({approved:z.boolean()}).passthrough().optional(),currentRendition:z.object({id:z.string().min(1),status:z.enum(['candidate','rejected','quality-reviewed'])}).passthrough().optional(),filePaths:z.array(localAssetPath),sourceRelation:z.object({existingRegistry:z.string().nullable(),existingSlot:z.string().nullable()}).passthrough(),integration:z.object({verified:z.boolean()}).passthrough()}).passthrough()),
 retiredAssetIds:z.array(visualAssetIdSchema),
}).passthrough().superRefine((registry,ctx)=>{
 const ids=new Set<string>(),slots=new Set<string>(),retired=new Set(registry.retiredAssetIds);
 registry.assets.forEach((asset,index)=>{
  if(ids.has(asset.id))ctx.addIssue({code:'custom',path:['assets',index,'id'],message:'Permanent visual IDs must be unique'});ids.add(asset.id);
  if(retired.has(asset.id)&&asset.lifecycle!=='Retired')ctx.addIssue({code:'custom',path:['assets',index,'lifecycle'],message:'Retired IDs cannot be reused'});
  // Owner approval is historical evidence, not a development publication gate.
  // Reject the actual current rendition, never its permanent scene requirement.
  if((asset.filePaths.length>0||asset.lifecycle==='Integrated'||asset.lifecycle==='Visually Verified'||asset.integration.verified)&&asset.currentRendition?.status==='rejected')ctx.addIssue({code:'custom',path:['assets',index,'currentRendition'],message:'A rejected current rendition cannot be published or integrated'});
  if((asset.lifecycle==='Integrated'||asset.lifecycle==='Visually Verified'||asset.integration.verified)&&asset.filePaths.length===0)ctx.addIssue({code:'custom',path:['assets',index,'filePaths'],message:'Integration requires local first-party artwork'});
  if(asset.sourceRelation.existingRegistry==='client/src/content/editorial-media.ts'&&asset.sourceRelation.existingSlot){
   const slot=asset.sourceRelation.existingSlot;if(slots.has(slot))ctx.addIssue({code:'custom',path:['assets',index,'sourceRelation'],message:'An editorial slot must have one authoritative visual ID'});slots.add(slot);
  }
 });
});
export type VisualAssetRegistry=z.infer<typeof visualAssetRegistrySchema>;

/** Build projection only. The full planning/prompts registry is never bundled
 * into the client. This is a delivery binding, not a second production registry. */
export function editorialVisualProjection(input:unknown){
 const registry=visualAssetRegistrySchema.parse(input);
 const bindings=Object.fromEntries(registry.assets.filter(asset=>asset.lifecycle!=='Retired'&&asset.sourceRelation.existingRegistry==='client/src/content/editorial-media.ts'&&asset.sourceRelation.existingSlot).map(asset=>[asset.sourceRelation.existingSlot!,asset.id]));
 return{ids:registry.assets.filter(asset=>asset.lifecycle!=='Retired').map(asset=>asset.id),bindings};
}

/** Derived delivery list only; owner approval is required for demonstrations.
 * Existing editorial publication rules are unchanged. No current attachments. */
export function exerciseDemonstrationProjection(input:unknown){
 const registry=visualAssetRegistrySchema.parse(input);
 return registry.assets.flatMap(asset=>{
  const d=asset.exerciseDemonstration;
  if(!d||!asset.ownerApproval?.approved||asset.currentRendition?.status!=='quality-reviewed'||!['Approved','Integrated','Visually Verified'].includes(asset.lifecycle)||!d.perspectives.every(p=>asset.filePaths.includes(p.path)))return [];
  return d.exerciseIds.every(id=>eligibleExerciseDemonstration(d,id))?[d]:[];
 });
}

/** Generated first-party delivery only; this is not inventory or load metadata. */
export function equipmentIllustrationProjection(input:unknown){
 const registry=visualAssetRegistrySchema.parse(input),seen=new Set<string>();
 return registry.assets.flatMap(asset=>{
  const illustrations=[...(asset.equipmentIllustration?[asset.equipmentIllustration]:[]),...(asset.equipmentIllustrations??[])];
  if(!asset.ownerApproval?.approved||asset.currentRendition?.status!=='quality-reviewed'||!['Approved','Integrated','Visually Verified'].includes(asset.lifecycle))return [];
  return illustrations.map(illustration=>{
   if(!asset.filePaths.includes(illustration.path))throw Error('Equipment illustration missing canonical file binding');
   for(const id of illustration.equipmentIds){if(seen.has(id))throw Error('Ambiguous equipment illustration');seen.add(id);}
   return {assetId:asset.id,...illustration};
  });
 });
}

export function equipmentAssemblyProjection(input:unknown){
 const registry=visualAssetRegistrySchema.parse(input),roles=new Set<string>();
 return registry.assets.flatMap(asset=>{
  if(!asset.ownerApproval?.approved||asset.currentRendition?.status!=='quality-reviewed'||!['Approved','Integrated','Visually Verified'].includes(asset.lifecycle))return [];
  return [...(asset.equipmentAssembly?[asset.equipmentAssembly]:[]),...(asset.equipmentAssemblies??[])].map(assembly=>{
   if(roles.has(assembly.role))throw Error('Ambiguous equipment assembly role');roles.add(assembly.role);
   if(equipmentAssemblyFiles(assembly).some(file=>!asset.filePaths.includes(file.path)))throw Error('Assembly file missing canonical asset binding');return assembly;
  });
 });
}
