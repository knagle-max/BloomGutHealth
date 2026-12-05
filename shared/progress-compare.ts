import {projectProgressTimeline,timelinePeriod,type TimelineSource} from './progress-timeline';
import type {Meal} from './schema';
import {recordedFoodDays} from './food-progress';
/** Descriptive juxtaposition only. Calendar grouping is the browser's viewing
 * zone, never evidence of ingestion time, complete intake or causal response. */
export function projectProgressCompare(actor:string,food:TimelineSource,activity:TimelineSource,period:7|28,now=new Date(),activityKind:'activity'|'session'='activity'){
 const scopedActivity={...activity,available:activity.available&&!activity.rows.some(r=>r&&typeof r==='object'&&'userId'in r&&r.userId!==actor)};
 const timeline=projectProgressTimeline(actor,food,scopedActivity,now),rows=timelinePeriod(timeline.rows,period,now);
 const foodIds=new Set(rows.filter(r=>r.kind==='food').map(r=>r.sourceId));
 const unique=new Map<string,Meal>(),conflicts=new Set<string>();
 for(const raw of food.rows){if(!raw||typeof raw!=='object'||!('id'in raw)||!foodIds.has(raw.id as string))continue;const row=raw as Meal,old=unique.get(row.id);if(old&&JSON.stringify(old)!==JSON.stringify(row)){conflicts.add(row.id);unique.delete(row.id);}else if(!conflicts.has(row.id))unique.set(row.id,row);}
 const days=recordedFoodDays(Array.from(unique.values()),Infinity);
 const group=new Map<string,{day:string;food:(typeof days)[number]|undefined;activity:typeof rows}>(days.map(day=>[day.day,{day:day.day,food:day,activity:[] as typeof rows}]));
 for(const row of rows.filter(r=>r.kind===activityKind)){
  const d=new Date(row.at),day=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  if(!group.has(day))group.set(day,{day,food:undefined,activity:[]});group.get(day)!.activity.push(row);
 }
 return{sources:timeline.sources,withheld:{...timeline.withheld,conflict:timeline.withheld.conflict+conflicts.size},rows:Array.from(group.values()).sort((a,b)=>b.day.localeCompare(a.day)).map(row=>{
  const known=row.activity.filter(a=>a.minutes!==null);return{...row,minutes:known.length?known.reduce((sum,a)=>sum+a.minutes!,0):null,missingDurations:row.activity.length-known.length};
 })};
}
