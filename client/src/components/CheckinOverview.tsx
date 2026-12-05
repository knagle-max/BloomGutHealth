import {Link} from 'wouter';
import {useAuth} from '@/lib/auth';
import {localDate} from '@/lib/experience';
import {useLocalClock} from '@/lib/use-local-clock';
import {latestCheckinSummaries} from '@shared/checkin-sleep';
import type {ExperienceRecord} from '@shared/experience';
const displayDate=(date:string)=>{const[year,month,day]=date.split('-').map(Number);return new Date(year,month-1,day).toLocaleDateString(undefined,{dateStyle:'medium'});};
export default function CheckinOverview({records,checking,error,onRetry}:{records:ExperienceRecord[]|undefined;checking:boolean;error:boolean;onRetry:()=>void}){
 const{user}=useAuth(),now=useLocalClock(),history=latestCheckinSummaries(user?.id??'',user?.id??'',records??[],localDate(now));
 return <section aria-label="Check-in overview" className="bloom-panel space-y-4"><h2>Sleep & energy</h2>
 {error?<p role="alert">Check-in history is unavailable. <button type="button" className="text-link min-h-11" onClick={onRetry}>Retry check-in summary</button></p>:checking?<p role="status">Checking your check-ins…</p>:!history.ready?<p role="alert">Check-ins could not be confirmed for this account.</p>:<>{history.latest.length?<div className="grid gap-5 sm:grid-cols-2">{history.latest.map(row=><article key={row.id} aria-label={(row.mode==='athlete'?'Athlete':'Everyday')+' check-in'} className="space-y-3"><p><time dateTime={row.date}>{displayDate(row.date)}</time> · {row.mode==='athlete'?'Athlete':'Everyday'}</p><dl className="grid grid-cols-2 gap-3"><div><dt className="panel-note">Reported sleep</dt><dd><strong className="font-serif text-3xl font-normal">{row.sleepHours}</strong> h</dd></div><div><dt className="panel-note">Reported energy</dt><dd><strong className="font-serif text-3xl font-normal">{row.energy}</strong> / 10</dd></div></dl><Link className="text-link inline-flex min-h-11 items-center" href={'/weekly-review?checkin='+encodeURIComponent(row.id)}>Open check-in</Link></article>)}</div>:<p>No eligible check-ins in loaded history.</p>}{history.ambiguous>0&&<p className="panel-note">Some check-in dates have conflicting sources. Review history before comparing them.</p>}</>}
 <p className="panel-note">Latest loaded entry for each mode. Unrecorded days are unknown.</p><details><summary className="min-h-11 cursor-pointer">About these entries</summary><p className="panel-note">Self-reported check-in dates, not overnight sleep intervals. Different modes remain separate; values are not averaged into a night or used to estimate recovery.</p></details>
 </section>;
}
