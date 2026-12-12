import {Dialog,DialogTrigger,DialogContent,DialogHeader,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {X,Info} from 'lucide-react';
import DietaryReferenceDisclosure from './DietaryReferenceDisclosure';
import type {RecordedFoodRecord} from "@shared/nutrient-observations";
import {captureIngredientMassEntry} from "@shared/ingredient-mass-capture";
import IngredientMassEntry from "./IngredientMassEntry";
import NutrientDefinitionDisclosure from "./NutrientDefinitionDisclosure";
import {nutrientDefinitionSource,reviewedNutrientName} from "@shared/nutrient-definitions";
import { useExperience } from "@/lib/experience";
import { nutrientDisplay, foodMass, formatNutrientAmount } from "@shared/nutrition-display";
import FoodRelationshipLinks from "./FoodRelationshipLinks";
import ProductPicker from "./ProductPicker";
import { unmatchedFoods } from "@shared/nutrition-review";
import { useEffect, useState, type ReactNode } from "react";
import { MAX_MEAL_INGREDIENTS, type Ingredient } from "@shared/meal-intelligence";
import type { MealIntelligence } from "@shared/meal-intelligence";
export default function MealAnalysis({
  analysis,
  onRecalculate,
  pending = false,
  current = true,
  preview = false,
  disabled = false,
  onDraftChange,
  nutritionSummary,
  contextFields,
  confirmation,
  confirmationShortcut,
  contextValid=true,
  sourceContext,
  recordedMeal,
}: {
  analysis: MealIntelligence;
  nutritionSummary?: ReactNode;
  contextFields?:ReactNode;
  confirmation?:ReactNode;
  confirmationShortcut?:ReactNode;
  contextValid?:boolean;
  sourceContext?:ReactNode;
  recordedMeal?:RecordedFoodRecord;
  onRecalculate?: (ingredients: Ingredient[], options?:{keepItemFocus?:boolean}) => void;
  pending?: boolean;
  current?: boolean;
  preview?: boolean;
  disabled?: boolean;
  onDraftChange?: (dirty:boolean,ingredients?:Ingredient[])=>void;
}) {
  const { settings } = useExperience();
  const units = settings.displayUnits;
  const nutrientSource = nutrientDefinitionSource(analysis);
  const [rows,setRows]=useState(()=>analysis.ingredients.map(ingredient=>({key:crypto.randomUUID(),ingredient})));
  const [detailRow,setDetailRow]=useState<string|null>(null);
  const [hasEdits,setHasEdits]=useState(false);
  const ingredients=rows.map(row=>row.ingredient);
  // Confirmed corrections preserve request order. Keep row views/search drafts while adopting canonical source values.
  useEffect(()=>{setRows(previous=>analysis.ingredients.map((ingredient,index)=>({key:previous[index]?.key||crypto.randomUUID(),ingredient})));setHasEdits(false);onDraftChange?.(false);},[analysis]);
  const setEdits=(next:Ingredient[])=>{setRows(previous=>next.map((ingredient,index)=>({key:previous[index]?.key||crypto.randomUUID(),ingredient})));setHasEdits(true);onDraftChange?.(true,next);};
  const addIngredient=()=>{
    const key=crypto.randomUUID();
    setRows(previous=>previous.length>=MAX_MEAL_INGREDIENTS?previous:[...previous,{key,ingredient:{name:"",grams:null,preparation:"As described",assumption:"User-added food; review the source and amount."}}]);
    setDetailRow(key);
    setHasEdits(true);onDraftChange?.(true,[...ingredients,{name:"",grams:null,preparation:"As described",assumption:"User-added food; review the source and amount."}]);
    requestAnimationFrame(()=>document.querySelector<HTMLInputElement>(`[data-editor-row="${key}"] input[aria-label^="Food "]`)?.focus());
  };
  const removeFood=(index:number)=>{const key=rows[index].key;setRows(previous=>previous.filter(row=>row.key!==key));if(detailRow===key)setDetailRow(null);setHasEdits(true);onDraftChange?.(true,ingredients.filter((_,position)=>position!==index));};
  const missing = unmatchedFoods(analysis);
  const firstMissingIndex = ingredients.findIndex((i) => missing.some((m) => m.name === i.name && m.grams === i.grams));
  const DetailContainer=preview?"details":"div";
  const PortionGuidance=preview?"details":"div";
  const IngredientContainer=preview?"div":"details";
  const updateProductAmount=(index:number,raw:string)=>{const servings=Number(raw);setEdits(ingredients.map((v,i)=>i===index?{...v,grams:v.grams!==null&&v.product!.servings>0&&Number.isFinite(servings)&&servings>0?v.grams*servings/v.product!.servings:null,massEntry:undefined,product:{...v.product!,servings}}:v));};
  const updateHouseholdAmount=(index:number,raw:string)=>{const quantity=Number(raw),item=ingredients[index],measure=item.household?.measures.find(m=>m.label===item.household!.selected);setEdits(ingredients.map((v,i)=>i===index?{...v,massEntry:undefined,grams:measure&&quantity>0?Math.round(quantity*measure.grams*100)/100:null,household:{...v.household!,quantity:quantity>0?quantity:null},assumption:measure?`Estimated household portion: ${raw||'unknown'} × ${measure.label} (${measure.grams} g each); source size may differ from your food.`:'Household portion unavailable; review the source.'}:v));};
  const updateGramAmount=(index:number,raw:string)=>setEdits(ingredients.map((v,i)=>i===index?{...v,massEntry:captureIngredientMassEntry(raw,'g',raw?Number(raw):null),grams:raw?Number(raw):null,assumption:'User-edited portion; generic composition record may differ from product'}:v));
  const compactAmountEditor=(item:Ingredient,index:number)=>{const product=!!item.product,household=!!item.household?.selected;return <label className="review-food-amount">{product?'Servings':household?item.household!.selected!.replace(/^1\s+/,''):'Grams'}<input className="bloom-input w-full" type="number" min={product||household?'0.01':'0'} max={product?'100':household?undefined:'3000'} step="any" aria-label={product?'Label servings eaten':household?`Portion quantity ${index+1}`:`Grams ${index+1}`} value={product?item.product!.servings:household?item.household!.quantity??'':item.grams??''} onChange={e=>product?updateProductAmount(index,e.target.value):household?updateHouseholdAmount(index,e.target.value):updateGramAmount(index,e.target.value)}/></label>;};
  const amountEditor=(item:Ingredient,index:number)=>(item.product ? (
                  <label className="block review-food-amount">
                    Servings
                    <input
                      className="bloom-input w-full"
                      type="number"
                      aria-label="Label servings eaten"
                      min="0.01"
                      max="100"
                      step="any"
                      value={item.product.servings}
                      onChange={e=>updateProductAmount(index,e.target.value)}
                    />
                  </label>
                ) : (
                  <div className={`review-food-amount space-y-2${item.household?.measures.length?" review-food-household":""}`}>
                    {!!item.household?.measures.length&&<>
                      <label className="block">Portion unit
                        <select className="bloom-input w-full" aria-label={`Portion unit ${index+1}`} value={item.household.selected??"grams"} onChange={e=>{
                          const measure=item.household!.measures.find(m=>m.label===e.target.value);
                          const quantity=item.household!.quantity??1;
                          setEdits(ingredients.map((v,i)=>i===index?{...v,massEntry:undefined,grams:measure?Math.round(measure.grams*quantity*100)/100:v.grams,household:{...v.household!,selected:measure?.label??null,quantity:measure?quantity:null},assumption:measure?`Estimated household portion: ${quantity} × ${measure.label} (${measure.grams} g each); source size may differ from your food.`:v.assumption}:v));
                        }}><option value="grams">Grams</option>{item.household.measures.map(m=><option key={m.label} value={m.label}>{m.label}</option>)}</select>
                      </label>
                      {item.household.selected&&<>
                        <label className="block">Amount eaten<input className="bloom-input w-full" type="number" min="0.01" step="any" aria-label={`Portion quantity ${index+1}`} value={item.household.quantity??""} onChange={e=>updateHouseholdAmount(index,e.target.value)}/></label>
                        {item.household.quantity===null&&<p role="alert">Enter a positive number of portions.</p>}
                        <p className="panel-note">{item.household.measures.find(m=>m.label===item.household!.selected)?.grams} g per source portion · estimated total {item.grams===null?"unknown":foodMass(item.grams,units.foodWeight)}. Choose the size closest to yours.</p>
                      </>}
                    </>}
                  <label className={item.household?.selected?"hidden":"block"}>
                    Amount (g)
                    <input
                      className="bloom-input w-full"
                      type="number"
                      min="0"
                      max="3000"
                      step="any"
                      aria-label={`Grams ${index + 1}`}
                      value={item.grams ?? ""}
                      onChange={e=>updateGramAmount(index,e.target.value)}
                    />
                  </label>
                  </div>
                ));
  const advancedEditor=(item:Ingredient,index:number)=>(<>
            <IngredientMassEntry source={item.massEntry}/>
            {onRecalculate ? (
              <>
                <label className="block review-food-name">
                  Food
                  <input
                    className="bloom-input w-full"
                    aria-label={`Food ${index + 1}`}
                    disabled={!!item.product||!!item.catalogue}
                    maxLength={120}
                    value={item.name}
                    onChange={(e) =>
                      setEdits(
                        ingredients.map((v, i) =>
                          i === index
                            ? {
                                ...v,
                                name: e.target.value,
                                household:undefined,
                                assumption:
                                  "User-edited food; review database match",
                              }
                            : v,
                        ),
                      )
                    }
                  />
                </label>
                {amountEditor(item,index)}
                <details className="review-food-change"
                  open={
                    !analysis.foodMatches.some(
                      (m) => m.ingredient === item.name,
                    )
                  }
                >
                  <summary aria-label={`Change food for ${item.name}`}>
                    Change food
                  </summary>
                  <ProductPicker
                    initialGrams={item.grams}
                    initialQuery={item.name}
                    autoSearch={
                      index === firstMissingIndex
                    }
                    confirmLabel={preview?"Use product & update review":"Use product & update meal"}
                    pending={pending}
                    onPick={(product) => {
                      const updated = ingredients.map((v, i) => (i === index ? product : v));
                      setEdits(updated);
                      if(preview)setDetailRow(null);
                      onRecalculate(updated,{keepItemFocus:true});
                    }}
                  />
                </details>
                {!preview&&<button
                  type="button"
                  className="text-link"
                  aria-label={`Remove ${item.name}`}
                  disabled={pending}
                  onClick={()=>removeFood(index)}
                >
                  Remove
                </button>}
              </>
            ) : (
              <p>
                {item.name}:{" "}
                {item.grams === null ? "Amount unknown" : foodMass(item.grams, units.foodWeight)}
              </p>
            )}
            {preview&&!missing.some(m=>m.name===item.name)?<details className="review-food-notes"><summary>Source & portion notes</summary><p className="panel-note">{item.assumption}</p></details>:<p className="panel-note">{item.assumption}</p>}
  </>);
  const updateControl=(onRecalculate && (!preview||hasEdits||!current||pending) && (
          <button
            type="button"
            className={preview&&current&&!hasEdits?"text-link min-h-11":"hero-button"}
            disabled={
              pending || !contextValid ||
              !ingredients.length || ingredients.length>MAX_MEAL_INGREDIENTS ||
              ingredients.some(
                (i) =>
                  !i.name.trim() ||
                  !!i.household?.selected&&(i.household.quantity===null||i.grams===null) ||
                  !!i.product&&(!Number.isFinite(i.product.servings)||i.product.servings<=0||i.product.servings>100) ||
                  (i.grams !== null && (!(i.grams > 0) || i.grams > 3000)),
              )
            }
            onClick={() => onRecalculate(ingredients)}
          >
            {pending
              ? (preview?"Updating review…":"Recalculating…")
              : (preview?"Update meal review":"Save corrected portions & recalculate")}
          </button>
        ));
  const portionGuidance=(<PortionGuidance>{preview&&<summary>Portion guidance & limits</summary>}<p className="panel-note">
          Choose a household portion when available, or enter grams. Portion sizes are source estimates; saved label servings retain their printed basis.
          Working estimates, not measured intake. Check the amount you ate, meat
          cut, dressing and cooking fat. Unknown brand, salt and marinade can
          change nutrients substantially.
        </p></PortionGuidance>);
  const scienceDetails=(<DetailContainer hidden={!current} className="space-y-4">
      {preview&&<><summary>Nutrition coverage &amp; sources</summary>{sourceContext}{portionGuidance}<FoodRelationshipLinks names={analysis.ingredients.map(i=>i.name)}/><p className="panel-note">{analysis.provider} · {analysis.parser==="ai"?"AI ingredient interpretation":"Description-based interpretation"}</p></>}
      {analysis.clarificationQuestions.length > 0 && (
        <div>
          <h3>Improve this estimate</h3>
          <ul className="list-disc pl-5">
            {analysis.clarificationQuestions.map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ul>
          <p className="panel-note">
            Review the foods and amounts above, or edit the original meal
            description and {preview?"review again before saving.":"save again."}
          </p>
        </div>
      )}
      <details open>
        <summary>Macros, vitamins & minerals</summary>
        <div className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2" role="region" aria-label="Meal nutrient estimates and coverage" tabIndex={0}>
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="text-left p-2">Nutrient</th>
                <th className="text-left p-2">Estimate</th>
                <th className="text-left p-2">Coverage</th>
              </tr>
            </thead>
            <tbody>
              {analysis.nutrients.map((n) => (
                <tr key={n.key}>
                  <td className="p-2">{reviewedNutrientName(n.key,n.name,nutrientSource)}</td>
                  <td className="p-2">
                    {n.amount === null
                      ? "Unavailable"
                      : `${formatNutrientAmount(nutrientDisplay(n.key, n.amount, n.unit, units).amount)} ${nutrientDisplay(n.key, n.amount, n.unit, units).unit}`}
                  </td>
                  <td className="p-2">
                    {n.coverage === 1
                      ? "All matched items"
                      : n.coverage > 0
                        ? "Partial; not a meal total"
                        : "No value"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <NutrientDefinitionDisclosure analysis={analysis} recordedMeal={recordedMeal}/>
      <DietaryReferenceDisclosure recordedMeal={recordedMeal}/>
      {analysis.productDetails?.some(p=>p.labelSnapshot?.source==="manual"&&p.labelSnapshot.sourceNote)&&<details>
        <summary>Recorded source context</summary>
        {analysis.productDetails.filter(p=>p.labelSnapshot?.source==="manual"&&p.labelSnapshot.sourceNote).map((p,i)=><div key={i}><h3>{p.name}</h3><p className="panel-note break-words">{p.labelSnapshot!.sourceNote}</p></div>)}
        <p className="panel-note">Your context at the time of this entry, not independently verified provider or market information.</p>
      </details>}
      {analysis.productDetails?.some((p) => p.otherNutrients.length > 0) && (
        <details>
          <summary>Other supplement-label ingredients</summary>
          {analysis.productDetails.map((p, i) => (
            <div key={i}>
              <h3>
                {p.name} · {p.serving}
              </h3>
              {p.otherNutrients.map((n, j) => (
                <p key={j}>
                  {n.name}: {Number(n.amount.toFixed(3))} {n.unit}
                </p>
              ))}
            </div>
          ))}
          <p className="panel-note">
            Label ingredients are recorded separately. They are not added again
            to macro totals or treated as a recommended dose.
          </p>
        </details>
      )}
      {analysis.foodMatches.length > 0 && (
        <details>
          <summary>Review automatic database matches</summary>
          {analysis.foodMatches.map((m, i) => (
            <p key={i}>
              {m.ingredient} (
              {m.serving ||
                (m.grams === null ? "mass not supplied" : `${m.grams} g`)}
              ) →{" "}
              {m.url ? (
                <a
                  className="underline"
                  href={m.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {m.description}
                </a>
              ) : (
                <span>{m.description}</span>
              )}
              . Automatic match; check preparation and product.
            </p>
          ))}
        </details>
      )}
      {analysis.pathways.length ? (
        analysis.pathways.map((p) => (
          <article key={p.id} className="border-t pt-3">
            <h3>{p.substrate}</h3>
            <p>{p.microbialFunction}</p>
            <p className="text-sm">Microbes: {p.organisms.join(" · ")}</p>
            <p className="text-sm">Molecules: {p.molecules.join(" · ")}</p>
            <p className="panel-note">{p.relationship}</p>
          </article>
        ))
      ) : (
        <p>
          No supported food-pathway match in the current evidence catalogue.
          This does not mean the meal has no gut effects.
        </p>
      )}
      <details>
        <summary>Evidence & limits</summary>
        {analysis.sources.map((s) => (
          <p key={s.id}>
            <a
              className="underline"
              href={s.url}
              target="_blank"
              rel="noreferrer"
            >
              {s.authors}, {s.year}
            </a>{" "}
            — {s.design}. {s.limitation}
          </p>
        ))}
        {analysis.warnings.map((w, i) => (
          <p className="panel-note" key={i}>
            {w}
          </p>
        ))}
      </details>
      </DetailContainer>);
  return (
    <section className={preview?"space-y-4":"bloom-panel space-y-4"}>
      {!preview&&<h2>Nutrition & gut pathways</h2>}
      {hasEdits&&current&&<p role="status">Unsaved ingredient changes. Nutrition and food explanations shown here still describe your last confirmed {preview?"review":"saved meal"}.</p>}
      {current&&!preview&&<FoodRelationshipLinks names={analysis.ingredients.map(i=>i.name)}/>}
      {!current&&<p role="status">{preview?"This review needs updating. Your ingredient draft is retained; update the review before saving.":"Current nutrition analysis is not confirmed. Your portion draft is retained; retry the correction to confirm saved nutrition."}</p>}
      {!preview&&<p className="panel-note">
        {!current&&(preview?"Previous review: ":"Previous saved analysis: ")}{analysis.provider} ·{" "}
        {analysis.parser === "ai"
          ? "AI ingredient interpretation"
          : "Description-based interpretation"}
      </p>}
      {analysis.parserNotice && (
        <p className="bloom-panel text-sm" role="status">
          {analysis.parserNotice}
        </p>
      )}
      {missing.length > 0 && (
        <div className="border rounded-xl p-3 space-y-2" role="status">
          <h3>Choose a product to complete the nutrition</h3>
          <p>Recalculation could not match {missing.map((i) => i.name).join("; ")}. Review the search results below, choose the exact formula and confirm the amount you ate. {preview?"Choosing a product updates this review; save the meal only when ready.":"Confirming a product saves its nutrition immediately."}</p>
          <p className="panel-note">Powders, gummies, capsules and sugared or sugar-free versions can have different labels. A heaping spoon is an estimate; check your package serving.</p>
        </div>
      )}
      <div className={preview?"meal-review-layout":"space-y-4"}>
      {preview&&nutritionSummary&&<aside className="meal-review-nutrition" aria-label="Reviewed nutrition">{nutritionSummary}{scienceDetails}{confirmationShortcut}</aside>}
      <fieldset disabled={pending||disabled} className="min-w-0">
      {preview&&contextFields}
      <IngredientContainer open={preview?undefined:true}>
        {preview?<h2 className="review-foods-title">Foods &amp; portions</h2>:<summary>Review foods &amp; estimated portions</summary>}
        {!preview&&portionGuidance}
        {ingredients.map((item, index) => (
          <div className={`border-t py-3 space-y-2${preview?' review-food-row':''}`} key={rows[index].key} data-draft-row={rows[index].key} role="group" aria-label={`Ingredient ${index+1}`}>
            {preview&&<div className="review-food-heading">
             <Dialog open={detailRow===rows[index].key} onOpenChange={open=>setDetailRow(open?rows[index].key:null)}><DialogTrigger asChild><button type="button" className="review-food-identity" disabled={pending||disabled} aria-label={`Details for ${item.name||'new ingredient'}`}><strong>{(item.name||'New ingredient').split(',')[0]}</strong>{item.name.includes(',')&&<small>{item.name.slice(item.name.indexOf(',')+1).trim().replace(/NS as to cooking method/gi,'Preparation not specified')}</small>}{missing.some(m=>m.name===item.name)&&<small>Needs source review</small>}<Info size={14} aria-hidden="true"/></button></DialogTrigger><DialogContent className="review-food-dialog" data-editor-row={rows[index].key}><DialogHeader><DialogTitle>Food details</DialogTitle><DialogDescription>Review the food identity, source and preparation.</DialogDescription></DialogHeader><fieldset disabled={pending||disabled}>{advancedEditor(item,index)}</fieldset></DialogContent></Dialog>
             {onRecalculate?compactAmountEditor(item,index):<span>{item.grams===null?'Amount unknown':foodMass(item.grams,units.foodWeight)}</span>}
             {onRecalculate&&<button type="button" className="review-food-remove" aria-label={`Remove ${item.name}`} disabled={pending||disabled} onClick={()=>removeFood(index)}><X size={18} aria-hidden="true"/></button>}
            </div>}
            {!preview&&advancedEditor(item,index)}

          </div>
        ))}
        {onRecalculate&&<div className="flex flex-wrap items-center gap-x-3 gap-y-1"><button type="button" className="text-link min-h-[44px]" disabled={pending||ingredients.length>=MAX_MEAL_INGREDIENTS} onClick={addIngredient} aria-label="Add missing ingredient">+ Add food</button>{ingredients.length>=MAX_MEAL_INGREDIENTS&&<p role="status" className="panel-note">Ingredient limit reached ({MAX_MEAL_INGREDIENTS}).</p>}{!ingredients.length&&<p role="status">No ingredients in this draft. Add any foods that were missed, or delete the whole entry from your journal.</p>}</div>}
        {onRecalculate && !preview && <p className="panel-note">Reviewed corrections are remembered privately for this exact meal description. Manage or forget them in Saved meals.</p>}
        {!preview&&updateControl}
      </IngredientContainer>
      </fieldset>
      {preview&&<section className="meal-review-confirmation" aria-label="Confirm meal">{updateControl}{confirmation}</section>}
      {!preview&&nutritionSummary}
      </div>
      {!preview&&scienceDetails}
    </section>
  );
}
