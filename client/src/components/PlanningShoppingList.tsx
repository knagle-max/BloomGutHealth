import {useEffect,useRef,useState} from 'react';
import type {WeeklyPlan} from '@shared/weekly-planner';
import {shoppingItemKey,shoppingRemaining,shoppingText,shoppingCategory,manualShoppingItemSchema,type ManualShoppingItem,type ShoppingCollected} from '@shared/planning-shopping';
import {foodMass} from '@shared/nutrition-display';
import {useExperience} from '@/lib/experience';
import {Button} from './ui/button';

/** Same plan projection, with visit-only collection observations. No second store. */
export default function PlanningShoppingList({items,collected,onCollected,onBack,manual,onManual}:{items:WeeklyPlan['shoppingList'];collected:ShoppingCollected;onCollected:(next:ShoppingCollected)=>void;onBack:()=>void;manual:ManualShoppingItem[];onManual:(next:ManualShoppingItem[])=>void}) {
 const {settings}=useExperience(),[hide,setHide]=useState(false),[message,setMessage]=useState('');
 const [extraName,setExtraName]=useState(''),[extraAmount,setExtraAmount]=useState(''),[extraError,setExtraError]=useState('');
 const extraInput=useRef<HTMLInputElement>(null);
 useEffect(()=>{document.getElementById("weekly-shopping-title")?.focus();},[]);
 const live=useRef(true);useEffect(()=>{live.current=true;return()=>{live.current=false;};},[]);
 const format=(g:number)=>settings.displayUnits.foodWeight==='g'&&g>=1000?`${g/1000} kg`:foodMass(g,settings.displayUnits.foodWeight),covered=items.filter(item=>shoppingRemaining(item,collected)===0).length+manual.filter(item=>item.collected).length;
 async function copy(){setMessage('');try{await navigator.clipboard.writeText(shoppingText(items,collected,format,manual));if(live.current)setMessage('List copied.');}catch{if(live.current)setMessage('Copy unavailable. Use Print list instead.');}}
 function print(){const prior=document.body.getAttribute('data-bloom-print');const cleanup=()=>{if(prior===null)document.body.removeAttribute('data-bloom-print');else document.body.setAttribute('data-bloom-print',prior);window.removeEventListener('afterprint',cleanup);};window.addEventListener('afterprint',cleanup,{once:true});document.body.setAttribute('data-bloom-print','shopping');try{window.print();}catch{cleanup();setMessage('Print unavailable. Use Copy list instead.');}}
 return <section className="weekly-shopping" aria-labelledby="weekly-shopping-title">
  <Button type="button" variant="ghost" onClick={onBack}>‹ Back to week</Button><div className="weekly-shopping-heading"><div><h2 id="weekly-shopping-title" tabIndex={-1}>Shopping list</h2><p>{items.length} ingredients{manual.length>0?` · ${manual.length} extras`:null} · {covered} covered</p></div></div>
  <div id="weekly-shopping-body" className="weekly-shopping-body">
   <p className="weekly-shopping-basis">Prepared amounts. Raw purchase quantities unavailable.</p>
   <p className="panel-note weekly-shopping-session">Match the preparation shown. Checklist lasts for this visit.</p>
   <label className="weekly-shopping-hide"><input type="checkbox" checked={hide} onChange={e=>setHide(e.target.checked)}/>Hide covered items</label>
   {['Produce','Protein foods','Grains & potatoes','Other ingredients'].map(group=>{const grouped=items.filter(item=>shoppingCategory(item.foodId)===group&&(!hide||shoppingRemaining(item,collected)>0));return grouped.length>0&&<section key={group} className="weekly-shopping-group"><h3>{group}</h3><ul className="weekly-shopping-items">{grouped.map(item=>{const key=shoppingItemKey(item),remaining=shoppingRemaining(item,collected),done=remaining===0;return <li key={key} data-covered={done}>
    <label><input type="checkbox" checked={done} aria-label={`Have enough ${item.name} in the listed preparation`} onChange={event=>{const next={...collected};if(event.target.checked)next[key]=item.grams;else delete next[key];onCollected(next);}}/><span><strong>{item.name}</strong><small>{done?'Covered':`${format(remaining)} remaining`}</small></span></label>
    <details><summary>Amount & source</summary><p>{format(item.grams)} planned · {item.preparation}</p><a className="text-link" href={item.sourceUrl} target="_blank" rel="noreferrer">Food composition source</a></details>
   </li>;})}</ul></section>;})}
   {manual.length>0&&<section className="weekly-shopping-group weekly-shopping-extras"><h3>Your extras</h3><ul className="weekly-shopping-items">{manual.filter(item=>!hide||!item.collected).map(item=><li key={item.id} data-covered={item.collected}>
    <label><input type="checkbox" checked={item.collected} aria-label={`Got ${item.name}`} onChange={event=>onManual(manual.map(row=>row.id===item.id?{...row,collected:event.target.checked}:row))}/><span><strong>{item.name}</strong><small>{item.collected?'Covered':item.amount||'Amount unspecified'}</small></span></label>
    <Button type="button" variant="ghost" aria-label={`Remove ${item.name}`} onClick={()=>onManual(manual.filter(row=>row.id!==item.id))}>Remove</Button>
   </li>)}</ul></section>}
   {hide&&covered===items.length+manual.length&&<p role="status">All listed amounts are covered.</p>}
   <details className="weekly-shopping-add"><summary>Add an item</summary><form aria-label="Add grocery item" onSubmit={event=>{event.preventDefault();if(manual.length>=100){setExtraError('Your list is full. Remove an extra before adding another.');return;}const parsed=manualShoppingItemSchema.safeParse({id:crypto.randomUUID(),name:extraName,amount:extraAmount,collected:false});if(!parsed.success){setExtraError(parsed.error.issues[0]?.message||'Check the item details.');extraInput.current?.focus();return;}onManual([...manual,parsed.data]);setExtraName('');setExtraAmount('');setExtraError('');extraInput.current?.focus();}}>
    <label>Item<input ref={extraInput} className="bloom-input" value={extraName} required maxLength={100} onChange={event=>setExtraName(event.target.value)}/></label>
    <label>Amount (optional)<input className="bloom-input" value={extraAmount} maxLength={80} placeholder="e.g. 2 rolls" onChange={event=>setExtraAmount(event.target.value)}/></label>
    <Button type="submit">Add item</Button>{extraError&&<p role="alert">{extraError}</p>}
   </form></details>
   <div className="weekly-shopping-actions"><Button type="button" onClick={copy}>Copy list</Button><Button type="button" variant="outline" onClick={print}>Print list</Button></div>
   {message&&<p role="status">{message}</p>}
  </div>
 </section>;
}
