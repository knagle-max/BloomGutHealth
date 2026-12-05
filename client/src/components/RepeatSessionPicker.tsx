import {useState,useEffect,useRef} from 'react';
import type {ExperienceRecord,TrainingSession} from '@shared/experience';
import {Button} from './ui/button';
import {AlertDialog,AlertDialogContent,AlertDialogHeader,AlertDialogTitle,AlertDialogDescription,AlertDialogFooter,AlertDialogCancel,AlertDialogAction} from './ui/alert-dialog';
/** Select a canonical source; the existing session form owns the only editable draft. */
export default function RepeatSessionPicker({records,disabled,active,hasDraft,onRepeat}:{active:boolean;records?:ExperienceRecord[];disabled:boolean;hasDraft:()=>boolean;onRepeat:(session:TrainingSession)=>void}){
 const disclosure=useRef<HTMLDetailsElement>(null),[selected,setSelected]=useState(''),[confirm,setConfirm]=useState(false);
 const sources=(records||[]).flatMap(row=>row.kind==='session'?[row]:[]).sort((a,b)=>b.payload.startsAt.localeCompare(a.payload.startsAt));
 const source=sources.find(row=>row.id===selected);useEffect(()=>{if(!active||!source)setConfirm(false);},[active,source?.id]);
 if(!sources.length)return null;
 const apply=()=>{if(disabled||!source)return;onRepeat(source.payload);setSelected('');if(disclosure.current)disclosure.current.open=false;};
 return <details ref={disclosure} className="space-y-3"><summary className="min-h-11 cursor-pointer">Repeat a session</summary><label className="block">Saved session<select aria-label="Saved session" onInput={event=>event.stopPropagation()} className="bloom-input w-full" value={source?selected:''} disabled={disabled} onChange={event=>setSelected(event.target.value)}><option value="">Choose a session</option>{sources.map(row=><option key={row.id} value={row.id}>{row.payload.title} · {new Date(row.payload.startsAt).toLocaleDateString()}</option>)}</select></label><p className="panel-note">Copy targets into this draft, then review and save.</p><Button type="button" variant="outline" disabled={disabled||!source} onClick={()=>hasDraft()?setConfirm(true):apply()}>Use session</Button><AlertDialog open={active&&confirm} onOpenChange={setConfirm}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Replace this draft?</AlertDialogTitle><AlertDialogDescription>Your unsaved session will be replaced. Saved workouts stay unchanged.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel className="min-h-11">Keep editing</AlertDialogCancel><AlertDialogAction className="min-h-11" disabled={disabled||!source} onClick={apply}>Replace draft</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog></details>;
}
