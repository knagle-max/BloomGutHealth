import {z} from 'zod';
import {productRefSchema} from './products';
/** Private selection/intention only. No dose, schedule, label verification or ingestion. */
export const supplementStackItemSchema=z.object({
 id:z.uuid(),product:productRefSchema.pick({source:true,id:true}).refine(p=>p.source!=='usda-local','Choose a product label'),
 name:z.string().trim().min(1).max(160),labelVersion:z.string().trim().min(1).max(160).nullable(),addedAt:z.iso.datetime({offset:true}),
}).strict();
export const supplementStackSchema=z.array(supplementStackItemSchema).max(40).superRefine((rows,ctx)=>{
 const ids=new Set<string>(),products=new Set<string>();for(const row of rows){const key=JSON.stringify([row.product.source,row.product.id,row.labelVersion]);if(ids.has(row.id)||products.has(key))ctx.addIssue({code:'custom',message:'This product and formulation are already saved'});ids.add(row.id);products.add(key);}
});
export type SupplementStackItem=z.infer<typeof supplementStackItemSchema>;
