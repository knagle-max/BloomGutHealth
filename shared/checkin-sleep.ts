import {z} from 'zod';
import {checkinSchema,dateKey} from './experience';
export const sleepCorrectionSchema=z.object({sleepHours:z.number().finite().min(0).max(24),sourceRevision:z.string().regex(/^[a-f0-9]{64}$/)}).strict();
export type SleepCorrection=z.infer<typeof sleepCorrectionSchema>;
export const checkinSleepViewSchema=z.object({id:z.string().min(1),accountScope:z.string().min(1),date:dateKey,mode:z.enum(['everyday','athlete']),sleepHours:z.number().finite().min(0).max(24),revision:z.string().regex(/^[a-f0-9]{64}$/),createdAt:z.iso.datetime({offset:true}),updatedAt:z.iso.datetime({offset:true})}).strict();
export type CheckinSleepView=z.infer<typeof checkinSleepViewSchema>;
export const sleepCorrectionReceiptSchema=checkinSleepViewSchema.extend({requestKey:z.string().regex(/^[a-f0-9]{64}$/),requestedRevision:z.string().regex(/^[a-f0-9]{64}$/),changed:z.boolean()});
/** Content-bound key; absolute field assignment requires no second receipt store.
 * A verified current target is not proof that an earlier request executed. */
export async function sleepCorrectionKey(id:string,command:SleepCorrection){const bytes=new TextEncoder().encode(JSON.stringify(['checkin-sleep-correction-v1',id,command.sourceRevision,command.sleepHours]));return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(n=>n.toString(16).padStart(2,'0')).join('');}
/** Existing canonical check-ins only. Date-only observations stay date-only. */
export function projectSleepHistory(actor:string,ownerId:string,records:readonly unknown[],through:string){
 const ready=!!actor&&actor===ownerId&&dateKey.safeParse(through).success&&!records.some(r=>r&&typeof r==='object'&&'userId'in r&&r.userId!==actor);
 const rows=new Map<string,{id:string;date:string;mode:'everyday'|'athlete';sleepHours:number;energy:number;soreness:number|null}>(),seen=new Map<string,string>(),conflicts=new Set<string>();let unsupported=0,future=0;
 if(ready)for(const raw of records){if(!raw||typeof raw!=='object'||!('kind'in raw)||raw.kind!=='checkin')continue;const r=raw as Record<string,unknown>,p=checkinSchema.safeParse(r.payload);if(typeof r.id!=='string'||!r.id||r.id.length>100||!p.success){unsupported++;continue;}
 const signature=JSON.stringify(r),previous=seen.get(r.id);if(previous!==undefined&&previous!==signature){rows.delete(r.id);conflicts.add(r.id);continue;}seen.set(r.id,signature);if(conflicts.has(r.id))continue;if(p.data.date>through){future++;continue;}const{date,mode,sleepHours,energy,soreness}=p.data;rows.set(r.id,{id:r.id,date,mode,sleepHours,energy,soreness});}
 return{ready,limited:records.length>=2000,unsupported,future,conflicting:conflicts.size,rows:Array.from(rows.values()).sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id))};
}

/** Latest loaded check-in for each mode. Separate reviews are never averaged into a night. */
export function latestCheckinSummaries(actor:string,ownerId:string,records:readonly unknown[],through:string){
 const history=projectSleepHistory(actor,ownerId,records,through);let ambiguous=0;
 const latest=(['everyday','athlete']as const).flatMap(mode=>{
  const rows=history.rows.filter(row=>row.mode===mode),date=rows[0]?.date,candidates=rows.filter(row=>row.date===date);
  if(candidates.length>1){ambiguous++;return[];}return candidates;
 });
 return{...history,latest,ambiguous};
}
