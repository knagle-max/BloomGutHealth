import {useRef,useState} from 'react';
import {findCheckinSaveSource,validateCheckinSaveReceipt,type CheckinSavePayload} from '@shared/checkin-save-receipt';
import {checkinSchema} from '@shared/experience';
import {accountContextGuard} from './request-actor';
import {apiRequest} from './queryClient';
import {refreshExperience} from './experience';
/** One existing check-in writer. Uncertain upserts must be read, not blindly
 * replayed: another edit may already have replaced the same dated/mode entry. */
export function useCheckinSave(actor:string){
 const attempt=useRef<CheckinSavePayload|null>(null),lock=useRef(false);
 const[busy,setBusy]=useState(false),[held,setHeld]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState(''),[sourceId,setSourceId]=useState<string|null>(null);
 async function run(payload?:CheckinSavePayload){
  if(lock.current||payload&&attempt.current)return;
  let assertCurrent:()=>void;try{assertCurrent=accountContextGuard(actor);}catch{return;}lock.current=true;setBusy(true);setError('');setMessage('');
  try{
   if(payload){attempt.current=structuredClone(checkinSchema.parse(payload));setSourceId(null);}
   const submitted=attempt.current;if(!submitted)throw Error('Review the entry before saving.');setHeld(true);
   const candidate=payload?validateCheckinSaveReceipt(await(await apiRequest('POST','/api/experience/records',{kind:'checkin',payload:submitted})).json(),submitted,actor):findCheckinSaveSource(await(await apiRequest('GET','/api/experience/records?kind=checkin')).json(),submitted,actor);
   assertCurrent();setSourceId(candidate.id);
   // Independently retrieve the original source before displaying confirmation.
   validateCheckinSaveReceipt(await(await apiRequest('GET','/api/experience/checkins/'+encodeURIComponent(candidate.id)+'/source')).json(),submitted,actor,candidate.id);
   assertCurrent();attempt.current=null;setHeld(false);setMessage(payload?'Check-in saved.':'Your saved check-in matches this entry.');refreshExperience();
  }catch{
   try{assertCurrent();}catch{return;}
   setError('Save not confirmed. Your draft is kept. Check the saved entry before editing again.');setHeld(!!attempt.current);refreshExperience();
  }finally{lock.current=false;setBusy(false);}
 }
 return{busy,held,error,message,sourceId,save:(payload:CheckinSavePayload)=>run(payload),check:()=>run(),clearMessage:()=>{if(!attempt.current){setMessage('');setSourceId(null);}},edit:()=>{if(lock.current||!window.confirm('Edit this draft? Review the saved check-in first; a later save may replace it.'))return;attempt.current=null;setHeld(false);setError('');setMessage('');}};
}
