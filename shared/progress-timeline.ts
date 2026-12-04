import {z} from 'zod';
import {localizedSymptomSchema,symptomRegionChoices} from './localized-symptoms';
import {activitySchema} from './experience';
import {recognizedMealTimeZone} from './meal-time';
export type TimelineSource={ownerId:string;available:boolean;rows:readonly unknown[]};
export type ProgressTimelineRow={key:string;sourceId:string;kind:'food'|'activity'|'symptom';title:string;at:string;timeBasis:'reported-occurrence'|'recorded-timestamp';sourceTimeZone:string|null;recordedAt:string|null;updatedAt:string|null;minutes:number|null;observation?:{severity:number|null};href:string};
const stamp=z.string().datetime({offset:true}),identity=z.string().trim().min(1).max(100);
const clock=(v:unknown)=>{const s=v instanceof Date&&Number.isFinite(+v)?v.toISOString():v;return stamp.safeParse(s).success?s as string:null;};
/** Display-only projection. A saved record is not a measured physiological event.
 * Envelopes must come from current owned API queries; no upload/creation clock is
 * silently substituted for an unknown reported occurrence. Unsupported kinds stay
 * in their domain views, and conflicting duplicate identities abstain. */
export function projectProgressTimeline(actorId:string,meals:TimelineSource,records:TimelineSource,now=new Date()){
 const sources={food:actorId&&meals.available&&meals.ownerId===actorId?'ready':'unavailable',activity:actorId&&records.available&&records.ownerId===actorId?'ready':'unavailable',symptom:actorId&&records.available&&records.ownerId===actorId?'ready':'unavailable'}as const;
 const withheld={invalid:0,future:0,conflict:0},entries=new Map<string,ProgressTimelineRow>(),conflicts=new Set<string>();
 const add=(row:ProgressTimelineRow)=>{if(!Number.isFinite(+now)||Date.parse(row.at)>+now){withheld.future++;return;}if(conflicts.has(row.key))return;const existing=entries.get(row.key);if(existing&&JSON.stringify(existing)!==JSON.stringify(row)){entries.delete(row.key);conflicts.add(row.key);withheld.conflict++;return;}entries.set(row.key,row);};
 if(sources.food==='ready')for(const raw of meals.rows){
  if(!raw||typeof raw!=='object'){withheld.invalid++;continue;}const m=raw as Record<string,unknown>,at=clock(m.loggedAt);
  if(!identity.safeParse(m.id).success||m.userId!==actorId||!at){withheld.invalid++;continue;}
  const context=m.mealContext&&typeof m.mealContext==='object'?m.mealContext as Record<string,unknown>:null,eaten=clock(context?.eatenAt),reported=!!eaten&&Date.parse(eaten)===Date.parse(at),id=m.id as string;
  add({key:'food:'+id,sourceId:id,kind:'food',title:typeof m.mealText==='string'&&m.mealText.trim()?m.mealText:'Saved meal record',at,timeBasis:reported?'reported-occurrence':'recorded-timestamp',sourceTimeZone:recognizedMealTimeZone(context?.timeZone)?context!.timeZone as string:null,recordedAt:null,updatedAt:null,minutes:null,href:'/nutrition?meal='+encodeURIComponent(id)});
 }
 if(sources.activity==='ready')for(const raw of records.rows){
  if(!raw||typeof raw!=='object')continue;const r=raw as Record<string,unknown>;if('userId'in r&&r.userId!==actorId){withheld.invalid++;continue;}if(r.kind==='localized-symptom'){
   const parsed=localizedSymptomSchema.safeParse(r.payload);if(!identity.safeParse(r.id).success||!parsed.success){withheld.invalid++;continue;}
   const a=parsed.data,id=r.id as string,region=symptomRegionChoices[a.location.view].find(region=>region.id===a.location.regionId)!;
   const side=a.location.laterality==='unspecified'?'':' · '+a.location.laterality[0].toUpperCase()+a.location.laterality.slice(1);
   add({key:'symptom:'+id,sourceId:id,kind:'symptom',title:a.type[0].toUpperCase()+a.type.slice(1)+' · '+region.label+side,at:a.observedAt,timeBasis:'reported-occurrence',sourceTimeZone:a.timeZone,recordedAt:clock(r.createdAt),updatedAt:clock(r.updatedAt),minutes:a.durationMinutes,observation:{severity:a.severity},href:'/pain-preview?record='+encodeURIComponent(id)+'#history'});continue;
  }
  if(r.kind!=='activity')continue;const activity=activitySchema.safeParse(r.payload);
  if(!identity.safeParse(r.id).success||!activity.success){withheld.invalid++;continue;}const a=activity.data,id=r.id as string;
  add({key:'activity:'+id,sourceId:id,kind:'activity',title:a.title,at:a.startedAt,timeBasis:'reported-occurrence',sourceTimeZone:a.timeZone,recordedAt:clock(r.createdAt),updatedAt:clock(r.updatedAt),minutes:a.minutes,href:'/activity?record='+encodeURIComponent(id)});
 }
 return{sources,withheld,rows:Array.from(entries.values()).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)||a.key.localeCompare(b.key))};
}
export function timelinePeriod(rows:readonly ProgressTimelineRow[],period:7|28|'all',now=new Date()){
 const start=period==='all'?-Infinity:+new Date(now.getFullYear(),now.getMonth(),now.getDate()-(period-1));return rows.filter(r=>Date.parse(r.at)>=start&&Date.parse(r.at)<=+now);
}
