import {useState,useEffect} from 'react';
import {Button} from '@/components/ui/button';
import {createRecipePortion,equalPortionIngredients,type RecipePortion} from '@shared/recipe-portion';
import type {Recipe,Ingredient} from '@shared/meal-intelligence';
import {recipeDisplayName} from '@/lib/recipe-display';
/** Only portion inputs live here; the existing meal form owns the applied draft. */
export default function RecipePortionEntry({recipe,disabled,onApply,onManual,applied=false}:{recipe:Recipe;disabled:boolean;applied?:boolean;onApply:(portion:RecipePortion,ingredients:Ingredient[])=>void;onManual:()=>void}){
 const [prepared,setPrepared]=useState(''),[consumed,setConsumed]=useState(''),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [expanded,setExpanded]=useState(true);useEffect(()=>{if(applied)setExpanded(false);},[applied]);
 const amountsValid=Number(prepared)>0&&Number(prepared)<=1000&&Number(consumed)>0&&Number(consumed)<=Number(prepared);
 const valid=amountsValid&&confirmed,share=amountsValid?Number(consumed)/Number(prepared):null;
 const allocated=share===null?[]:equalPortionIngredients(recipe,Number(prepared),Number(consumed));
 return <details open={expanded} onToggle={e=>{if(e.target===e.currentTarget)setExpanded(e.currentTarget.open);}} className="recipe-portion-disclosure"><summary hidden={!applied}>{applied?'Change recipe portion':'Recipe portion'}</summary><section className="recipe-portion-entry" aria-labelledby="recipe-portion-heading"><h2 id="recipe-portion-heading" className="sr-only">Portion eaten</h2><p className="recipe-portion-name">{recipeDisplayName(recipe.name)}</p><div className="recipe-portion-inputs"><label>Batch servings<input className="bloom-input w-full" type="number" min="0.01" max="1000" step="any" value={prepared} disabled={disabled||busy} onChange={e=>{setPrepared(e.target.value);setError('');}}/></label><label>Servings eaten<input className="bloom-input w-full" type="number" min="0.01" max="1000" step="any" value={consumed} disabled={disabled||busy} onChange={e=>{setConsumed(e.target.value);setError('');}}/></label></div>
 {share!==null?<div className="recipe-allocation-preview"><h2>{Number((share*100).toFixed(2))}% <span>of batch</span></h2><div className="recipe-share-track" aria-hidden="true"><span style={{width:`${share*100}%`}}/></div><ul aria-label="Your portion ingredients">{allocated.map((i,index)=><li key={index}><span>{i.name}</span><strong>{Number(i.grams!.toFixed(2))} g</strong></li>)}</ul></div>:<p className="recipe-portion-hint">Enter servings to preview your portion.</p>}
 <details><summary>Original batch amounts</summary><ul>{recipe.ingredients.map((i,index)=><li key={index}>{i.grams} g {i.name}</li>)}</ul></details>
 <label className="recipe-batch-confirm"><input type="checkbox" checked={confirmed} disabled={disabled||busy} onChange={e=>setConfirmed(e.target.checked)}/>My batch matches these amounts and was mixed evenly.</label>
 <p className="panel-note">Made changes or ate an uneven portion? Use your own food amounts.</p>
 <Button type="button" disabled={disabled||busy||!valid} onClick={async()=>{if(!valid||disabled)return;setBusy(true);setError('');try{const result=await createRecipePortion(recipe,Number(prepared),Number(consumed));onApply(result.portion,result.ingredients);}catch{setError('Check the batch and eaten servings before applying this portion.');}finally{setBusy(false);}}}>{busy?'Preparing portion…':'Review portion'}</Button><Button type="button" variant="ghost" disabled={disabled||busy} onClick={onManual}>Use my own amounts</Button>{error&&<p role="alert">{error}</p>}
 </section></details>;
}
