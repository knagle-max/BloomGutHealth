import {z} from 'zod';
import {localizedSymptomSchema,type LocalizedSymptom} from './localized-symptoms';
const receiptSchema=z.object({id:z.string().min(1).max(100).refine(id=>id===id.trim()&&!/[\u0000-\u001f\u007f]/.test(id)),kind:z.literal('localized-symptom'),payload:localizedSymptomSchema,createdAt:z.iso.datetime({offset:true}),updatedAt:z.iso.datetime({offset:true}),userId:z.string().optional(),accountScope:z.string().optional()}).passthrough();
/** HTTP success is not a save receipt. The canonical API omits redundant owner
 * fields; explicit foreign ownership is rejected, while accountFetch enforces
 * the active actor around the request and body read. Never log private payloads. */
export function validateLocalizedSymptomReceipt(input:unknown,command:{id?:string;payload:LocalizedSymptom},actor:string){
 const parsed=receiptSchema.safeParse(input),expected=localizedSymptomSchema.safeParse(command.payload);
 if(!actor.trim()||!parsed.success||!expected.success||command.id!==undefined&&parsed.data.id!==command.id||parsed.data.userId!==undefined&&parsed.data.userId!==actor||parsed.data.accountScope!==undefined&&parsed.data.accountScope!==actor||JSON.stringify(parsed.data.payload)!==JSON.stringify(expected.data))throw Error('The saved observation could not be verified.');
 return parsed.data;
}
