import {moveTrainingSet} from '@shared/training-set-order';
import SetOrderActions from './SetOrderActions';
import ExerciseCataloguePicker from './ExerciseCataloguePicker';
import ExerciseSetGuidance from './ExerciseSetGuidance';
import '@/styles/activity-set-preview.css';
import {useId,useLayoutEffect,useRef,useState} from 'react';
import {SetCompletionRow} from './ActivitySetEditor';
import {Check,Minus} from 'lucide-react';
import {activitySetSummary,activityCompletionSummary} from '@shared/activity-capture';
import {Button} from '@/components/ui/button';
import {kgToDisplay,displayToKg,type WeightUnit} from '@shared/display-units';
import type {ActualSets,TrainingSession} from '@shared/experience';
const shown=(value:number,unit:WeightUnit)=>Number(kgToDisplay(value,unit).toFixed(3));
export function RecordedSets({value,unit,loadOnly=false}:{value:ActualSets;unit:WeightUnit;loadOnly?:boolean}) {
 const groups:ActualSets['sets'][]=[];
 for(const set of value.sets){const last=groups.at(-1);if(last&&last[0].exercise===set.exercise)last.push(set);else groups.push([set]);}
 return <div className="space-y-3">{groups.map((sets,groupIndex)=><section key={groupIndex}><h4>{sets[0].exercise}</h4><p className="panel-note">{loadOnly?`${sets.filter(set=>set.completed).length} of ${sets.length} segments completed`:activitySetSummary(sets,unit)+' · '+activityCompletionSummary(sets)}</p><ol>{sets.map((set,index)=><li key={set.id||index} className={`activity-set-compact ${loadOnly?'activity-load-compact':''}`}><span className={`activity-set-toggle ${set.completed?'is-completed':''}`}><span className="activity-set-circle" aria-hidden="true">{set.completed?<Check size={15}/>:set.state==='cancelled'?<Minus size={15}/>:null}</span><span className="sr-only">{set.state==='cancelled'?'Cancelled':set.state==='planned'?'Planned':set.completed?'Completed':'Completion not confirmed'}</span></span><span>{index+1}</span>{!loadOnly&&<span>{set.reps===null?<span aria-label="Repetitions unknown">—</span>:`${set.reps} reps`}</span>}<span>{set.loadKg===null?<span aria-label="Load unknown">—</span>:`${shown(set.loadKg,set.loadUnit||unit)} ${set.loadUnit||unit}`}</span></li>)}</ol></section>)}</div>;
}
export default function TrainingSetsEditor({value,onChange,unit,history,before,historyReady,entryType="session",excludeRecordId,active=true}:{active?:boolean;value:ActualSets|undefined;onChange:(value:ActualSets)=>void;unit:WeightUnit;history?:TrainingSession[];before?:string;historyReady?:boolean;entryType?:"session"|"activity";excludeRecordId?:string}) {
 const legacyIds=useRef(new WeakMap<object,string>()),prefix=useId();
 const [editing,setEditing]=useState<Set<string>>(()=>new Set());
 const [focusedId,setFocusedId]=useState<string|null>(null);
 const focusAfterRender=useRef<(()=>void)|null>(null),invalidBatch=useRef(false);
 useLayoutEffect(()=>{const focus=focusAfterRender.current;focusAfterRender.current=null;focus?.();},[editing,value,focusedId]);
 // Assign legacy rows a stable draft identity without modifying the source object.
 const sets=(value?.sets||[]).map(set=>{if(set.id)return set;let id=legacyIds.current.get(set);if(!id){id=crypto.randomUUID();legacyIds.current.set(set,id);}return {...set,id};});
 const change=(id:string,patch:Partial<ActualSets['sets'][number]>)=>onChange({version:1,sets:sets.map(set=>set.id===id?{...set,...patch}:set)});
 const move=(id:string,direction:-1|1)=>{const draft={version:1 as const,sets},next=moveTrainingSet(draft,id,direction);if(next===draft)return false;onChange(next);return true;};
 const editorId=(id:string)=>`${prefix}-training-set-${id}`;
 const reveal=(id:string)=>setEditing(new Set([id]));
 const append=()=>{const id=crypto.randomUUID();focusAfterRender.current=()=>document.getElementById(editorId(id))?.querySelector('input')?.focus();setFocusedId(id);reveal(id);onChange({version:1,sets:[...sets,{id,exercise:'',reps:null,loadKg:null,loadUnit:unit,completed:false}]});};
 const exerciseKey=(name:string)=>name.trim().replace(/\s+/g,' ').toLocaleLowerCase('en');
 const focused=sets.some(set=>set.id===focusedId)?focusedId:null;
 const focusedExercise=focused?exerciseKey(sets.find(set=>set.id===focused)!.exercise):null;
 const focusSet=(id:string)=>{setFocusedId(id);reveal(id);focusAfterRender.current=()=>document.getElementById(editorId(id))?.querySelector<HTMLInputElement>('input[type="number"]')?.focus();};
 const complete=(set:typeof sets[number],index:number)=>{const completed=!set.completed;change(set.id!,{completed});const next=completed?sets.slice(index+1).find(row=>!row.completed&&row.state!=='planned'&&row.state!=='cancelled'):set;if(next?.id)focusSet(next.id);else{setFocusedId(null);setEditing(new Set());focusAfterRender.current=()=>document.getElementById(editorId(set.id!)+'-toggle')?.focus();}};
 const guidance=<>
  <p className="panel-note">Record each set yourself. Blank values stay unknown; completion is never inferred. Sets do not change {entryType==="activity"?"other records":"session status"}, estimate training load or alter nutrition targets.</p>
  {historyReady!==undefined&&<details><summary>About previous sets</summary><p className="panel-note">Previous includes completed activities and sessions before this entry. Confirmed exercise, equipment, load basis and side determine comparison. Legacy records remain references. Suggestions only edit draft targets; completion is always separate.</p></details>}
 </>;
 return <details className="space-y-3 training-sets-editor" onKeyDown={event=>{if(event.key==='Enter'&&!event.nativeEvent.isComposing&&event.target instanceof HTMLInputElement&&['number','text','search'].includes(event.target.type))event.preventDefault();}} onInvalidCapture={event=>{for(let node=(event.target as HTMLElement).parentElement;node;node=node.parentElement){if(node instanceof HTMLDetailsElement)node.open=true;if(node===event.currentTarget)break;}}}><summary>Actual exercise sets (optional)</summary>
  <p className="panel-note">Draft sets · Save this entry to record changes.</p>
  {!!sets.length&&<p aria-live="polite">{activityCompletionSummary(sets)}</p>}
  {focused&&<section className="training-set-focus space-y-2" aria-label="Focused set editor">
    <div className="flex flex-wrap justify-between items-center gap-2"><p className="font-semibold">Set {sets.findIndex(set=>set.id===focused)+1} of {sets.length}</p><Button type="button" variant="outline" onClick={()=>{setFocusedId(null);focusAfterRender.current=()=>document.getElementById(editorId(focused))?.parentElement?.querySelector<HTMLButtonElement>('.activity-set-edit')?.focus();}}>Show all sets</Button></div>
    <details><summary>Choose another set</summary><label className="block">Set<select className="bloom-input w-full" aria-label="Focused exercise set" value={focused} onChange={event=>focusSet(event.target.value)}>{sets.map((set,index)=><option key={set.id} value={set.id}>{index+1} · {set.exercise.trim()||'Unnamed exercise'}</option>)}</select></label></details>
  </section>}
  {sets.map((set,index)=>{
   const id=set.id!,number=index+1,open=editing.has(id),loadUnit=set.loadUnit||unit;
   const first=index===0||exerciseKey(sets[index-1].exercise)!==exerciseKey(set.exercise);
   let start=index;while(start>0&&exerciseKey(sets[start-1].exercise)===exerciseKey(set.exercise))start--;
   let end=index+1;while(end<sets.length&&exerciseKey(sets[end].exercise)===exerciseKey(set.exercise))end++;
   return <div key={id} data-training-set-id={id} className="activity-set-row" hidden={focusedExercise!==null&&exerciseKey(set.exercise)!==focusedExercise}>
    {(focusedExercise!==null?index===sets.findIndex(row=>exerciseKey(row.exercise)===focusedExercise):first)&&<div className="training-exercise-heading"><h4>{set.exercise.trim()||'Name this exercise'}</h4><p className="panel-note">{activitySetSummary(focusedExercise!==null?sets.filter(row=>exerciseKey(row.exercise)===focusedExercise):sets.slice(start,end),unit)}</p></div>}
    <SetCompletionRow set={set} number={number} unit={unit} open={open} editorId={editorId(id)} onToggle={()=>{if(open)setEditing(new Set());else focusSet(id);}} onCompletion={()=>complete(set,index)}/>
    <fieldset id={editorId(id)} hidden={!open} className="activity-set-detail space-y-3" onInvalidCapture={event=>{const input=event.target as HTMLInputElement;if(!invalidBatch.current){invalidBatch.current=true;setTimeout(()=>{invalidBatch.current=false;},0);focusAfterRender.current=()=>input.focus();setFocusedId(id);reveal(id);}}}><legend className="sr-only">Edit set {number}</legend>
     {!focused&&<Button type="button" variant="outline" onClick={()=>focusSet(id)}>Focus on this set</Button>}
     <label className="block">Exercise {number}<input className="bloom-input w-full" value={set.exercise} maxLength={120} required onChange={e=>change(id,{exercise:e.target.value,catalogueRef:undefined,loadContext:null})}/></label>
     <details><summary>Choose catalogue exercise</summary><ExerciseCataloguePicker active={active} actionLabel="Use exercise" onChoose={(choice,catalogueRef)=>change(id,{exercise:choice.name,catalogueRef,...(set.catalogueRef?.id!==catalogueRef.id?{loadContext:null}:{})})}/></details>
     <div className="activity-set-fields"><label>Reps {number}<input className="bloom-input w-full" type="number" min={0} max={1000} step={1} value={set.reps??''} onChange={e=>change(id,{reps:e.target.value===''?null:Number(e.target.value)})}/></label><label>Load {number} ({loadUnit})<input className="bloom-input w-full" type="number" min={0} max={kgToDisplay(2000,loadUnit)} step="any" value={set.loadKg===null?'':shown(set.loadKg,loadUnit)} onChange={e=>change(id,{loadKg:e.target.value===''?null:displayToKg(Number(e.target.value),loadUnit)})}/></label><label>Unit<select aria-label={`Training load unit ${number}`} className="bloom-input w-full" value={loadUnit} onChange={e=>change(id,{loadUnit:e.target.value as WeightUnit})}><option value="kg">kg</option><option value="lb">lb</option></select></label></div>
     {open&&<ExerciseSetGuidance active={active} key={id} set={set} ordinal={sets.slice(0,index).filter(row=>(set.catalogueRef?row.catalogueRef?.id===set.catalogueRef.id:row.exercise===set.exercise)&&(set.loadContext?.setRole!=='working'||row.loadContext?.setRole!=='warm-up')).length} before={before} excludeRecordId={excludeRecordId} onChange={patch=>change(id,patch)}/>}
     <details><summary>Set state & side</summary><label className="block">Set state<select aria-label={`Training set state ${number}`} className="bloom-input w-full" value={set.state||'described'} onChange={e=>change(id,{state:e.target.value as 'described'|'planned'|'cancelled',...(e.target.value!=='described'?{completed:false}:{})})}><option value="described">Described / reported</option><option value="planned">Planned</option><option value="cancelled">Cancelled</option></select></label><label className="block">Side<select aria-label={`Training set side ${number}`} className="bloom-input w-full" value={set.side||''} onChange={e=>change(id,{side:e.target.value?e.target.value as 'left'|'right'|'both':null})}><option value="">Not recorded</option><option value="left">Left</option><option value="right">Right</option><option value="both">Both</option></select></label></details>
     <SetOrderActions index={index} count={sets.length} onMove={direction=>move(id,direction)}/>
     <Button type="button" className="min-h-11" disabled={set.state==='planned'||set.state==='cancelled'} onClick={()=>complete(set,index)}>{set.completed?'Undo completion':'Complete set'}</Button>
     <Button type="button" variant="ghost" className="text-destructive hover:text-destructive" onClick={()=>{const next=sets[index+1]?.id||sets[index-1]?.id;if(focused===id){setFocusedId(next??null);if(next)reveal(next);}focusAfterRender.current=()=>{const root=next?document.getElementById(editorId(next))?.parentElement:document.getElementById(`${prefix}-add-set`);(root?.querySelector<HTMLButtonElement>('.activity-set-edit')||root)?.focus();};onChange({version:1,sets:sets.filter(old=>old.id!==id)});}}>Remove set {number}</Button>
    </fieldset>
   </div>;
  })}
  <details><summary>How sets are recorded</summary>{guidance}</details>
  <Button id={`${prefix}-add-set`} type="button" variant="outline" disabled={sets.length>=100} onClick={append}>Add actual set</Button>
 </details>;
}
