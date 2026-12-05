import {Button} from '@/components/ui/button';
import {useState} from 'react';
import {Link} from 'wouter';
import {useAuth} from '@/lib/auth';
import {useLocalClock} from '@/lib/use-local-clock';
import {projectProgressTimeline,summarizeTrainingPeriod} from '@shared/progress-timeline';
import type {ExperienceRecord} from '@shared/experience';
export default function TrainingProgress({records,checking,error,onRetry}:{records:ExperienceRecord[]|undefined;checking:boolean;error:boolean;onRetry:()=>void}){
 const {user}=useAuth(),now=useLocalClock(),[period,setPeriod]=useState<7|28>(7);
 const result=projectProgressTimeline(user?.id??'',{ownerId:'',available:false,rows:[]},{ownerId:user?.id??'',available:!!records&&!checking&&!error,rows:records??[]},now),summary=summarizeTrainingPeriod(result.rows,period,now);
 return <section aria-label="Training overview" className="bloom-panel space-y-4">
  <div className="flex flex-wrap items-center justify-between gap-3"><h2>Your training</h2><div className="flex gap-2" role="group" aria-label="Training period">{([7,28]as const).map(days=><Button key={days} type="button" variant={period===days?'default':'outline'} aria-pressed={period===days} className="min-h-11 px-3" onClick={()=>setPeriod(days)}>{days} days</Button>)}</div></div>
  {error?<p role="alert">Training history is unavailable. <button className="text-link min-h-11" type="button" onClick={onRetry}>Retry training history</button></p>:checking?<p role="status">Checking training history…</p>:summary.sessions?<><p className="font-serif text-4xl"><strong className="font-serif text-4xl font-normal leading-none">{summary.minutes}</strong><span className="ml-2 text-base font-sans">reported minutes</span></p><p>{summary.sessions} completed {summary.sessions===1?'session':'sessions'} · {summary.days} recorded {summary.days===1?'day':'days'}</p><ol className="space-y-2">{summary.rows.slice(0,3).map(row=><li key={row.key}><Link href={row.href} className="text-link inline-flex min-h-11 items-center gap-2 flex-wrap"><span>{row.title}</span><span className="text-sm">· <time dateTime={row.at}>{new Date(row.at).toLocaleDateString()}</time> · {row.minutes} min</span></Link></li>)}</ol></>:<p>No completed sessions recorded in this period.</p>}
  <p className="panel-note">Past {period} calendar days through now, in your browser timezone. Unrecorded days are unknown.</p>
  <details><summary className="min-h-11 cursor-pointer">About these minutes</summary><p className="panel-note">Reported duration of sessions marked completed, not measured exercise time or a recovery estimate. Planned, cancelled and manual activity entries are excluded. Original session timezone was not recorded. Correct a session to update this view.</p></details>
  <Link className="text-link inline-flex min-h-11 items-center" href="/progress?view=overview&timeline=1&timelineSource=session">View training history</Link>
 </section>;
}
