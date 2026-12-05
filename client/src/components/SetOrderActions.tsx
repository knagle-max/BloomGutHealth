import {useLayoutEffect,useRef} from 'react';
import {ArrowUp,ArrowDown} from 'lucide-react';
import {Button} from './ui/button';
/** Shared presentation only. The parent's existing draft owns the mutation. */
export default function SetOrderActions({index,count,onMove,noun='set'}:{index:number;count:number;onMove:(direction:-1|1)=>boolean;noun?:'set'|'segment'}){
 const earlier=useRef<HTMLButtonElement>(null),later=useRef<HTMLButtonElement>(null),requested=useRef<-1|1|null>(null);
 useLayoutEffect(()=>{if(requested.current===null)return;const preferred=requested.current===-1?earlier.current:later.current,other=requested.current===-1?later.current:earlier.current;requested.current=null;(!preferred?.disabled?preferred:other)?.focus();},[index,count]);
 if(count<2)return null;
 const move=(direction:-1|1)=>{if(onMove(direction))requested.current=direction;};
 return <details className="space-y-2" data-set-order><summary className="min-h-11 cursor-pointer">{noun==='segment'?'Segment order':'Set order'}</summary><p role="status" aria-live="polite" className="panel-note">Position {index+1} of {count}</p><div className="flex flex-wrap gap-2" role="group" aria-label={`Order for ${noun} ${index+1}`}><Button ref={earlier} type="button" variant="outline" className="min-h-11 gap-2" disabled={index===0} aria-label={`Move ${noun} ${index+1} earlier`} onClick={()=>move(-1)}><ArrowUp size={16} aria-hidden="true"/>Earlier</Button><Button ref={later} type="button" variant="outline" className="min-h-11 gap-2" disabled={index===count-1} aria-label={`Move ${noun} ${index+1} later`} onClick={()=>move(1)}><ArrowDown size={16} aria-hidden="true"/>Later</Button></div></details>;
}
