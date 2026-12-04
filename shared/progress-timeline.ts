import {supplementIntakeRecordSchema} from './supplement-intake';
import {z} from 'zod';
import {projectSleepHistory} from './checkin-sleep';
import {localizedSymptomSchema,symptomRegionChoices} from './localized-symptoms';
import {activitySchema,trainingSessionSchema} from './experience';
import {recognizedMealTimeZone} from './meal-time';
export type TimelineSource={ownerId:string;available:boolean;rows:readonly unknown[]};
export type ProgressTimelineRow={key:string;sourceId:string;kind:'food'|'activity'|'symptom'|'checkin'|'session'|'supplement';title:string;at:string;precision?:'date';timeBasis:'reported-occurrence'|'recorded-timestamp'|'reported-review-date';sourceTimeZone:string|null;recordedAt:string|null;updatedAt:string|null;minutes:number|null;supplement?:{servings:number|null;servingDescription:string|null;intakeId:string;revision:string;labelId:string|null;labelProvider:string|null;labelVersion:string|null;batch:string|null;confirmedAt:string};observation?:{severity:number|null};checkin?:{sleepHours:number;energy:number};href:string};
const stamp=z.string().datetime({offset:true}),identity=z.string().trim().min(1).max(100);
const clock=(v:unknown)=>{const s=v instanceof Date&&Number.isFinite(+v)?v.toISOString():v;return stamp.safeParse(s).success?s as string:null;};
const calendarDay=(date:Date)=>Number.isFinite(+date)?[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-'):'';
const rowDay=(row:ProgressTimelineRow)=>row.precision==='date'?row.at:calendarDay(new Date(row.at));
/** Display-only projection. A saved record is not a measured physiological event.
 * Envelopes must come from current owned API queries; no upload/creation clock is
 * silently substituted for an unknown reported occurrence. Unsupported kinds stay
 * in their domain views, and conflicting duplicate identities abstain. */
export function projectProgressTimeline(actorId:string,meals:TimelineSource,records:TimelineSource,now=new Date(),supplements?:TimelineSource){
 const recordReady=!!actorId&&records.available&&records.ownerId===actorId,checkins=projectSleepHistory(actorId,records.ownerId,recordReady?records.rows:[],calendarDay(now)),checkinRows=new Map(checkins.rows.map(row=>[row.id,row]));
 const sessionSources=new Map<string,string>();
 const sources={supplement:actorId&&supplements?.available&&supplements.ownerId===actorId?'ready':'unavailable',session:recordReady?'ready':'unavailable',food:actorId&&meals.available&&meals.ownerId===actorId?'ready':'unavailable',activity:actorId&&records.available&&records.ownerId===actorId?'ready':'unavailable',symptom:actorId&&records.available&&records.ownerId===actorId?'ready':'unavailable',checkin:recordReady&&checkins.ready?'ready':'unavailable'}as const;
 const withheld={invalid:recordReady?checkins.unsupported:0,future:recordReady?checkins.future:0,conflict:recordReady?checkins.conflicting:0},entries=new Map<string,ProgressTimelineRow>(),conflicts=new Set<string>();
 const add=(row:ProgressTimelineRow)=>{if(!Number.isFinite(+now)||(row.precision==='date'?row.at>calendarDay(now):Date.parse(row.at)>+now)){withheld.future++;return;}if(conflicts.has(row.key))return;const existing=entries.get(row.key);if(existing&&JSON.stringify(existing)!==JSON.stringify(row)){entries.delete(row.key);conflicts.add(row.key);withheld.conflict++;return;}entries.set(row.key,row);};
 if(sources.food==='ready')for(const raw of meals.rows){
  if(!raw||typeof raw!=='object'){withheld.invalid++;continue;}const m=raw as Record<string,unknown>,at=clock(m.loggedAt);
  if(!identity.safeParse(m.id).success||m.userId!==actorId||!at){withheld.invalid++;continue;}
  const context=m.mealContext&&typeof m.mealContext==='object'?m.mealContext as Record<string,unknown>:null,eaten=clock(context?.eatenAt),reported=!!eaten&&Date.parse(eaten)===Date.parse(at),id=m.id as string;
  add({key:'food:'+id,sourceId:id,kind:'food',title:typeof m.mealText==='string'&&m.mealText.trim()?m.mealText:'Saved meal record',at,timeBasis:reported?'reported-occurrence':'recorded-timestamp',sourceTimeZone:recognizedMealTimeZone(context?.timeZone)?context!.timeZone as string:null,recordedAt:null,updatedAt:null,minutes:null,href:'/nutrition?meal='+encodeURIComponent(id)});
 }
 if(sources.activity==='ready')for(const raw of records.rows){
  if(!raw||typeof raw!=='object')continue;const r=raw as Record<string,unknown>;if('userId'in r&&r.userId!==actorId){withheld.invalid++;continue;}if(r.kind==='checkin'){
   const a=checkinRows.get(r.id as string);if(sources.checkin!=='ready'||!a)continue;
   add({key:'checkin:'+a.id,sourceId:a.id,kind:'checkin',title:a.mode==='athlete'?'Athlete check-in':'Everyday check-in',at:a.date,precision:'date',timeBasis:'reported-review-date',sourceTimeZone:null,recordedAt:clock(r.createdAt),updatedAt:clock(r.updatedAt),minutes:null,checkin:{sleepHours:a.sleepHours,energy:a.energy},href:'/weekly-review?checkin='+encodeURIComponent(a.id)});continue;
  }
  if(r.kind==='localized-symptom'){
   const parsed=localizedSymptomSchema.safeParse(r.payload);if(!identity.safeParse(r.id).success||!parsed.success){withheld.invalid++;continue;}
   const a=parsed.data,id=r.id as string,region=symptomRegionChoices[a.location.view].find(region=>region.id===a.location.regionId)!;
   const side=a.location.laterality==='unspecified'?'':' · '+a.location.laterality[0].toUpperCase()+a.location.laterality.slice(1);
   add({key:'symptom:'+id,sourceId:id,kind:'symptom',title:a.type[0].toUpperCase()+a.type.slice(1)+' · '+region.label+side,at:a.observedAt,timeBasis:'reported-occurrence',sourceTimeZone:a.timeZone,recordedAt:clock(r.createdAt),updatedAt:clock(r.updatedAt),minutes:a.durationMinutes,observation:{severity:a.severity},href:'/pain-preview?record='+encodeURIComponent(id)+'#history'});continue;
  }
  if(r.kind==='session'){
   const parsed=trainingSessionSchema.safeParse(r.payload);if(!identity.safeParse(r.id).success||!parsed.success){withheld.invalid++;continue;}
   const a=parsed.data,id=r.id as string,key='session:'+id,signature=JSON.stringify(a),prior=sessionSources.get(id);
   if(prior!==undefined&&prior!==signature){entries.delete(key);if(!conflicts.has(key))withheld.conflict++;conflicts.add(key);}else sessionSources.set(id,signature);
   if(a.status!=='completed')continue;
   add({key,sourceId:id,kind:'session',title:a.title,at:a.startsAt,timeBasis:'reported-occurrence',sourceTimeZone:null,recordedAt:clock(r.createdAt),updatedAt:clock(r.updatedAt),minutes:a.minutes,href:'/athlete?session='+encodeURIComponent(id)});continue;
  }
  if(r.kind!=='activity')continue;const activity=activitySchema.safeParse(r.payload);
  if(!identity.safeParse(r.id).success||!activity.success){withheld.invalid++;continue;}const a=activity.data,id=r.id as string;
  add({key:'activity:'+id,sourceId:id,kind:'activity',title:a.title,at:a.startedAt,timeBasis:'reported-occurrence',sourceTimeZone:a.timeZone,recordedAt:clock(r.createdAt),updatedAt:clock(r.updatedAt),minutes:a.minutes,href:'/activity?record='+encodeURIComponent(id)});
 }
 if(sources.supplement==='ready')for(const raw of supplements!.rows){
  const parsed=supplementIntakeRecordSchema.safeParse(raw);if(!parsed.success||parsed.data.userId!==actorId){withheld.invalid++;continue;}
  const r=parsed.data,v=r.payload.current;
  if(Date.parse(v.takenAt)>Date.parse(v.confirmedAt)){withheld.invalid++;continue;}
  if(Date.parse(v.confirmedAt)>+now){withheld.future++;continue;}
  add({key:'supplement:'+r.id,sourceId:r.id,kind:'supplement',title:v.label?.name??v.unlabelled!.name,at:v.takenAt,timeBasis:'reported-occurrence',sourceTimeZone:null,recordedAt:r.createdAt,updatedAt:r.updatedAt,minutes:null,href:'/nutrition?intake='+encodeURIComponent(r.id)+'#supplement-intakes',supplement:{servings:v.servings,servingDescription:v.label?.servingDescription||v.unlabelled?.servingDescription||null,intakeId:r.payload.intentId,revision:r.payload.revision,labelId:v.label?.id??null,labelProvider:v.label?.source??null,labelVersion:v.formulation.labelVersion,batch:v.formulation.batch,confirmedAt:v.confirmedAt}});
 }
 return{sources,withheld,rows:Array.from(entries.values()).sort((a,b)=>{const day=rowDay(b).localeCompare(rowDay(a));if(day)return day;/* Date-only entries appear first within the day; no time order is asserted. */if(a.precision==='date'||b.precision==='date')return a.precision===b.precision?a.key.localeCompare(b.key):a.precision==='date'?-1:1;return Date.parse(b.at)-Date.parse(a.at)||a.key.localeCompare(b.key);})};
}
export function timelinePeriod(rows:readonly ProgressTimelineRow[],period:7|28|'all',now=new Date()){
 const start=period==='all'?-Infinity:+new Date(now.getFullYear(),now.getMonth(),now.getDate()-(period-1));return rows.filter(r=>r.precision==='date'?Number.isFinite(+now)&&r.at<=calendarDay(now)&&(period==='all'||r.at>=calendarDay(new Date(start))):Date.parse(r.at)>=start&&Date.parse(r.at)<=+now);
}

/** Summarize admitted source sessions only. An empty calendar day is not zero training. */
export function summarizeTrainingPeriod(rows:readonly ProgressTimelineRow[],period:7|28,now=new Date()){
 const sessions=timelinePeriod(rows,period,now).filter(row=>row.kind==='session');
 const known=sessions.filter(row=>row.minutes!==null);
 return{rows:sessions,sessions:sessions.length,days:new Set(sessions.map(row=>calendarDay(new Date(row.at)))).size,minutes:known.length?known.reduce((sum,row)=>sum+row.minutes!,0):null};
}
