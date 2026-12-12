import { mealNutritionSummary } from './nutrition-summary';

/** Group recorded instants in the viewer's current timezone, as in the journal. */
export function recordedFoodDays<T extends { loggedAt: Date | string; id?:string }>(meals: T[],maximumDays=7) {
  const days = new Map<string, T[]>();
  for (const meal of meals) {
    const instant = new Date(meal.loggedAt);
    if (!Number.isFinite(+instant)) continue;
    const day = `${instant.getFullYear()}-${String(instant.getMonth() + 1).padStart(2, '0')}-${String(instant.getDate()).padStart(2, '0')}`;
    days.set(day, [...(days.get(day) || []), meal]);
  }
  return Array.from(days.entries()).sort(([a], [b]) => b.localeCompare(a)).slice(0, maximumDays)
    .map(([day, rows]) => ({ day, meals: rows.length, sourceIds:Array.from(new Set(rows.flatMap(row=>typeof row.id==='string'&&row.id?[row.id]:[]))), ...mealNutritionSummary(rows) }));
}

/** Calendar windows use the same current local timezone as the saved-day grouping. */
export function recordedFoodPeriod<T extends{loggedAt:Date|string;id?:string}>(meals:T[],period:7|28|'all',now=new Date()){
 if(period==='all')return recordedFoodDays(meals,Infinity);
 const start=new Date(now.getFullYear(),now.getMonth(),now.getDate()-(period-1)),end=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);
 return recordedFoodDays(meals.filter(row=>{const time=+new Date(row.loggedAt);return time>=+start&&time<+end;}),period);
}

export type FoodProgressMetric='calories'|'protein'|'carbs'|'fat';
/** Differences of recorded totals only. Complete saved contributions do not
 * establish complete daily intake, adequacy or an individual's biological response.
 * Do not skip a partial latest day to manufacture an older comparison. */
export function recordedFoodChanges(days:ReturnType<typeof recordedFoodDays>,featured:FoodProgressMetric){
 const sorted=[...days].sort((a,b)=>b.day.localeCompare(a.day)),latest=sorted[0],previous=sorted[1];
 if(!latest||!previous||latest.day===previous.day)return[];
 return (['calories','protein','carbs','fat']as const).filter(metric=>metric!==featured).flatMap(metric=>{
  const a=latest.totals[metric],b=previous.totals[metric];
  if(a===null||b===null||!Number.isFinite(a)||!Number.isFinite(b)||latest.coverage[metric].partial||previous.coverage[metric].partial||a===b)return[];
  return[{metric,delta:a-b,latest:{day:latest.day,value:a,meals:latest.meals,sourceIds:latest.sourceIds},previous:{day:previous.day,value:b,meals:previous.meals,sourceIds:previous.sourceIds}}];
 }).slice(0,3);
}
