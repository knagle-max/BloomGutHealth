import {useRef,useState} from 'react';
import {Link} from 'wouter';
import {Plus,Utensils,Dumbbell,ChevronRight} from 'lucide-react';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from './ui/dialog';
import {useExperience} from '@/lib/experience';
import {useQuickLogSession,useQuickLogReturnFocus} from '@/lib/quick-log-session';
import {quickLogHref} from '@shared/quick-log';
export default function QuickLog(){
 const{mode}=useExperience(),session=useQuickLogSession(),[open,setOpen]=useState(false),trigger=useRef<HTMLButtonElement>(null);useQuickLogReturnFocus(trigger);
 const actions=[{kind:'food' as const,label:mode==='athlete'?'Nutrition':'Food',detail:'Describe, review and log a meal',Icon:Utensils},{kind:'activity' as const,label:mode==='athlete'?'Workout / movement':'Movement',detail:'Review actual activity or exercise',Icon:Dumbbell}];
 if(mode==='athlete')actions.reverse();
 return <><button type="button" id="today-quick-log" ref={trigger} className="text-link inline-flex min-h-11 items-center gap-2" onClick={()=>setOpen(true)}><Plus size={18} aria-hidden="true"/>Quick log</button>
  <Dialog open={open} onOpenChange={setOpen}><DialogContent className="quick-log-dialog" onCloseAutoFocus={e=>{e.preventDefault();if(trigger.current?.isConnected)trigger.current.focus();}}><DialogHeader><DialogTitle>Quick log</DialogTitle><DialogDescription>Choose an entry. Review and save in its editor.</DialogDescription></DialogHeader><ul className="divide-y">{actions.map(({kind,label,detail,Icon})=><li key={kind}><Link className="quick-log-action" href={quickLogHref(kind,mode==='athlete'?'/athlete':'/')} onClick={()=>{session.begin();setOpen(false);}}><Icon size={22} aria-hidden="true"/><span><strong>{label}</strong><small>{detail}</small></span><ChevronRight size={20} aria-hidden="true"/></Link></li>)}</ul><p className="panel-note">Nothing is recorded until you save.</p></DialogContent></Dialog>
 </>;
}
