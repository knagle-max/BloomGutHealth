import {z} from 'zod';
/** Schemas for existing owned equipment sources; no independent inventory. */
export const bandEquipmentIds=['equipment.resistance-band','extra.mini-loop-band','extra.long-loop-band','extra.tube-handle-band','extra.assisted-pull-up-bands'] as const;
const bandText=z.string().trim().min(1).max(80).refine(v=>!/[\u0000-\u001f\u007f]/.test(v),'Use a plain label');
export const equipmentBandSchema=z.object({id:z.string().uuid(),revision:z.string().uuid(),equipmentId:z.string().refine(id=>(bandEquipmentIds as readonly string[]).includes(id)),name:bandText,level:bandText.optional(),manufacturer:bandText.optional(),product:bandText.optional(),colour:bandText.optional(),construction:bandText.optional(),quantity:z.number().int().min(0).max(1000).nullable()}).strict();
export type EquipmentBand=z.infer<typeof equipmentBandSchema>;
export const bandSnapshotSchema=equipmentBandSchema.omit({quantity:true});
export type BandSnapshot=z.infer<typeof bandSnapshotSchema>;
