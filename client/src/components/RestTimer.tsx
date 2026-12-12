import {useEffect,useState} from 'react';
import {Button} from '@/components/ui/button';
/** An explicitly started local clock. It never writes or completes training records. */
export default function RestTimer({compact=false}:{compact?:boolean}){
 const[duration,setDuration]=useState('60'),[remaining,setRemaining]=useState<number|null>(null),[deadline,setDeadline]=useState<number|null>(null),[finished,setFinished]=useState(false),[skipped,setSkipped]=useState(false);
 useEffect(()=>{
  if(deadline===null)return;
  const tick=()=>{const value=Math.max(0,deadline-Date.now());setRemaining(value);if(value===0){setDeadline(null);setFinished(true);}};
  tick();const id=window.setInterval(tick,1000);window.addEventListener('focus',tick);document.addEventListener('visibilitychange',tick);
  return()=>{window.clearInterval(id);window.removeEventListener('focus',tick);document.removeEventListener('visibilitychange',tick);};
 },[deadline]);
 const seconds=Number(duration),valid=duration.trim()!==''&&Number.isInteger(seconds)&&seconds>=1&&seconds<=3600;
 const active=remaining!==null&&!finished,total=Math.ceil((remaining??0)/1000),text=`${Math.floor(total/60)}:${String(total%60).padStart(2,'0')}`;
 const start=()=>{if(!valid)return;setFinished(false);setSkipped(false);setRemaining(seconds*1000);setDeadline(Date.now()+seconds*1000);};
 const reset=()=>{setDeadline(null);setRemaining(null);setFinished(false);setSkipped(false);};
 const adjust=(delta:number)=>{if(!active)return;const now=Date.now(),current=deadline===null?remaining!:Math.max(0,deadline-now),value=Math.max(0,Math.min(3600000,current+delta));setRemaining(value);if(value===0){setDeadline(null);setFinished(true);setSkipped(false);}else if(deadline!==null)setDeadline(now+value);};
 const skip=()=>{if(!active)return;setDeadline(null);setRemaining(0);setFinished(true);setSkipped(true);};
 const adjustments=active&&<div className="flex flex-wrap gap-2" aria-label="Adjust rest"><Button type="button" className="min-h-11" variant="outline" aria-label="Remove 15 seconds" onClick={()=>adjust(-15000)}>−15s</Button><Button type="button" className="min-h-11" variant="outline" aria-label="Add 15 seconds" disabled={total>=3600} onClick={()=>adjust(15000)}>+15s</Button></div>;
 const clock=<p role="timer" aria-live="off" aria-label="Rest time remaining" className="!text-4xl !leading-tight font-semibold tabular-nums">{remaining===null?'Not started':text}</p>;
 return <details data-rest-timer className={compact?"workspace-disclosure space-y-3 border-t pt-3 [color-scheme:light] dark:[color-scheme:dark]":"bloom-panel space-y-3"}><summary className="min-h-11 cursor-pointer">{compact?'Rest timer':'Rest timer (optional)'}</summary>
  <p className="panel-note">Set your rest. Mark completed sets yourself.</p>
  <div className="flex flex-wrap items-center gap-4">{clock}{adjustments}</div>
  <label className="block max-w-48">Rest duration (seconds)<input className="bloom-input w-full" type="number" min={1} max={3600} step={1} value={duration} disabled={active} onChange={event=>setDuration(event.target.value)}/></label>
  <div className="flex flex-wrap gap-2">{!active?<Button type="button" className="min-h-11" disabled={!valid} onClick={start}>Start timer</Button>:deadline!==null?<Button type="button" className="min-h-11" onClick={()=>{const value=Math.max(0,deadline-Date.now());setRemaining(value);setDeadline(null);if(value===0)setFinished(true);}}>Pause timer</Button>:<Button type="button" className="min-h-11" onClick={()=>{if(remaining!==null&&remaining>0)setDeadline(Date.now()+remaining);}}>Resume timer</Button>}
  {active&&<Button type="button" className="min-h-11" variant="outline" onClick={skip}>Skip rest</Button>}
  {remaining!==null&&<Button type="button" className="min-h-11" variant="outline" onClick={reset}>Reset timer</Button>}</div>
  {finished&&<p role="status">{skipped?'Rest timer skipped. Continue when you choose.':'Rest timer finished. Continue when you choose.'}</p>}
 </details>;
}
