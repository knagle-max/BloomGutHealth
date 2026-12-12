import {energyAmount,formatNutrientAmount} from '@shared/nutrition-display';
import type {mealNutritionSummary} from '@shared/nutrition-summary';
/** Presentation of the canonical summary only: no second nutrient calculator. */
export default function MealNutritionSummary({summary,energyUnit}:{summary:ReturnType<typeof mealNutritionSummary>;energyUnit:'kcal'|'kJ'}){
 const calories=summary.totals.calories,known=(value:unknown):value is number=>typeof value==='number'&&Number.isFinite(value);
 return <section className="meal-nutrition-card" aria-label="Estimated nutrition"><p className="eyebrow">Estimated nutrition</p><p className="meal-energy"><strong>{known(calories)?energyAmount(calories,energyUnit):'Unknown'}</strong><span>{energyUnit}</span>{summary.coverage.calories?.partial&&<small>Partial</small>}</p><dl>{([['protein','Protein'],['carbs','Carbs'],['fat','Fat']]as const).map(([key,label])=><div key={key}><dt>{label}</dt><dd><strong>{known(summary.totals[key])?`${formatNutrientAmount(summary.totals[key]!)} g`:'Unknown'}</strong>{summary.coverage[key]?.partial&&<small>Partial</small>}</dd></div>)}</dl><p className="meal-estimate-note">Estimates. Missing values stay unknown.</p></section>;
}
