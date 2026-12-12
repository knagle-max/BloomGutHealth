import "@/styles/athlete-home-editorial.css";
import CheckinSourceDetails from './CheckinSourceDetails';
import FoodSourceDetails from './FoodSourceDetails';
import MovementSourceDetails from './MovementSourceDetails';
import {useWellnessChoices} from '@/lib/wellness-choices';
import EditorialMedia from "./EditorialMedia";
import {localDate} from "@/lib/experience";
import {athleteBlockerMessage,type AthleteBlockerReason} from "@shared/athlete-eligibility";
import { Button } from "@/components/ui/button";
import { Link } from 'wouter';
import { CalendarDays, Utensils, Moon, Activity, ChevronRight } from 'lucide-react';
import type { ExperienceRecord } from '@shared/experience';
import type { buildAthleteDay } from '@shared/athlete';
import { athleteCalendarSummary } from '@shared/athlete-calendar';
import AnatomyRegionSelector from './AnatomyRegionSelector';
import CompanionHero from './CompanionHero';
function openSource(id: string, selector?: string) {
    const element = document.getElementById(id);
    if (!element)
        return;
    if (element instanceof HTMLDetailsElement)
        element.open = true;
    const focus = selector ? element.querySelector<HTMLElement>(selector) : element;
    if(focus&&!focus.matches('a[href],button,input,select,textarea,[tabindex]'))focus.tabIndex=-1;
    focus?.focus({ preventScroll: true });
    element.scrollIntoView({ block: 'start' });
}
export default function AthleteHome({ date, records, checking, unavailable, day, dayChecking=false,dayUnavailable, onRetryDay, retrying }: {
    date: string;
    records: ExperienceRecord[];
    checking: boolean;
    unavailable: boolean;
    day?: ReturnType<typeof buildAthleteDay>;
    dayChecking?:boolean;
    dayUnavailable: boolean;
    onRetryDay: () => void;
    retrying: boolean;
}) {
    const ready = !checking && !unavailable, calendar = athleteCalendarSummary(ready ? records : [], date), session = calendar.session;
    const sourceContext=useWellnessChoices({date,timezoneOffset:new Date().getTimezoneOffset()},ready&&calendar.validDate);
    const activities=ready&&calendar.validDate?records.filter(row=>row.kind==="activity"&&localDate(new Date(row.payload.startedAt))===date):undefined;
    const readableDate = calendar.validDate ? new Date(date + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'the selected date';
    const upcoming = session?.payload.status === 'planned' && Date.parse(session.payload.startsAt) >= Date.now();
    const title = !calendar.validDate ? 'Choose a plan date' : checking ? 'Your training calendar' : unavailable || calendar.unconfirmed && !session ? 'Review your saved calendar' : session ? session.payload.title : 'Build your training day';
    const label = !calendar.validDate ? 'Choose date' : !ready || calendar.unconfirmed && !session ? 'Open calendar' : session ? session.payload.status==='completed'?'Review session':'View session' : 'Plan a session';
    const reason = !calendar.validDate ? 'Choose a valid date to review your saved plan.' : checking ? 'Your current calendar is being checked. Saved source entries remain available below.' : unavailable ? 'Your schedule could not be checked. Review the saved entries or retry the calendar.' : session ? `${session.payload.minutes} min · ${session.payload.intensity} · ${new Date(session.payload.startsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · ${session.payload.status==='completed'?'Completed':'Planned'}` : calendar.unconfirmed ? 'Some saved session dates or durations need review; no training or rest state is inferred.' : `No plans for ${readableDate} yet.`;
    const act = () => !calendar.validDate ? openSource('athlete-plan-date') : !ready || calendar.unconfirmed && !session ? openSource('athlete-training-calendar') : session ? openSource('athlete-session-' + session.id) : openSource('athlete-add-session', 'input[name="title"]');
    const blockers:readonly AthleteBlockerReason[]=day?.blockers??(day?.blocked?["data_stale"]:[]);
    const cards = [
        {title:'Activity journal',detail:!calendar.validDate?'Choose a valid date':checking?'Checking source…':unavailable?'Current source unavailable':activities?.length?`${activities.length} reported ${activities.length===1?'entry':'entries'}`:'Not recorded',Icon:Activity,href:'/activity'},
        { title: 'Training calendar', detail: checking ? 'Checking source…' : unavailable ? 'Current source unavailable' : `${calendar.planned} planned · ${calendar.completed} completed`, Icon: CalendarDays, onClick: () => openSource('athlete-training-calendar') },
        { title: 'Fueling & meals', detail: dayChecking?'Checking targets…':dayUnavailable?'Targets unavailable':!day ? 'Current context not checked' : day.blocked ? blockers.includes('target_conflict')?'Energy and macro targets conflict':'Review the listed eligibility items' : day.partial ? 'Food estimates are incomplete' : 'Review your reference targets', Icon: Utensils, href: '/athlete/fueling?date=' + encodeURIComponent(date) },
        { title: 'Recovery check-in', detail: 'Your dated weekly observations', Icon: Moon, href: '/athlete/recovery' },
        { title: 'Recorded training', detail: !day ? 'Current context not checked' : day.loadEntries ? `${day.loadEntries} completed session(s) with RPE` : 'No completed RPE entry', Icon: Activity, onClick: () => openSource('athlete-load-context', 'summary') },
    ];
    return <>
  <div className="athlete-overview-layout">
  <CompanionHero editorial media={<EditorialMedia slot="athlete" sizes="(max-width:991px) 100vw, 760px" priority showCaption={false}/>} className="athlete-home-hero today-next-step" reasonBeforeActions headingId="athlete-home-action" icon="/brand/bloom-icon-athlete.svg" eyebrow={session?upcoming?"UP NEXT":session.payload.status==='completed'?"RECORDED SESSION":"SAVED PLAN":"YOUR TRAINING DAY"} title={title} reason={reason} actions={<><button type="button" className="hero-button" onClick={act}>{label}</button><button type="button" className="text-link" onClick={() => openSource('athlete-profile', 'input[name="sport"]')}>Adjust setup</button></>}>
   <details className="today-focus-evidence"><summary>Why this?</summary><p>A saved planned session is selected by its date, reported status and start time. This is a calendar action, not a readiness score, medical clearance or an inferred energy requirement.</p>{calendar.validDate&&<><CheckinSourceDetails sources={sourceContext.current?.checkinSources} loading={sourceContext.source.fetchStatus!=="idle"}/><FoodSourceDetails sources={sourceContext.current?.foodSources} date={date} loading={sourceContext.source.fetchStatus!=="idle"}/><MovementSourceDetails sources={sourceContext.current?.movementSources} date={date} loading={sourceContext.source.fetchStatus!=="idle"}/></>}</details>
  </CompanionHero>
  <section className="athlete-home-ledger" aria-labelledby="athlete-source-heading"><h2 id="athlete-source-heading">Your training sources</h2>
  <div className="athlete-source-context">
   {dayChecking&&<p role="status" className="panel-note">Checking your current athlete day…</p>}
   {dayUnavailable && <div role="alert" className="athlete-home-context-error" data-blocker-reason="source_unavailable"><p>Current fueling targets could not be checked. Numerical guidance is unavailable.</p><Button variant="outline" disabled={retrying} onClick={onRetryDay}>Retry athlete day</Button></div>}
   {day?.blocked && <div className="athlete-fueling-review" data-blocker-reasons={blockers.join(" ")}>
    <p className="panel-note">Personal fueling targets are unavailable. You can still record sessions.</p>
    {blockers.filter(reason=>["health_context_requires_review","target_conflict","unsupported_context","data_stale","source_unavailable"].includes(reason)).map(reason=><p className="panel-note" key={reason}>{athleteBlockerMessage[reason]}</p>)}
    {blockers.some(reason=>["profile_unreviewed","reference_mass_missing","targets_unconfirmed"].includes(reason))&&<details className="today-focus-evidence"><summary>Review fueling setup</summary><ul className="list-disc pl-5 space-y-2 py-2">{blockers.filter(reason=>["profile_unreviewed","reference_mass_missing","targets_unconfirmed"].includes(reason)).map(reason=><li key={reason}>{athleteBlockerMessage[reason]}</li>)}</ul></details>}
   </div>}
   {day?.partial && <p className="panel-note">Some logged nutrients are missing. Review matches before using remaining-fuel suggestions.</p>}
  </div>
  <nav className="athlete-home-links" aria-label="Your training sources">{cards.map(({ title, detail, Icon, href, onClick }) => {
            const content = <><Icon size={20} aria-hidden="true"/><span><strong>{title}</strong><small>{detail}</small></span><ChevronRight size={18} aria-hidden="true"/></>;
            return href ? <Link className="workspace-shortcut" key={title} href={href}>{content}</Link> : <button type="button" className="workspace-shortcut" key={title} onClick={onClick}>{content}</button>;
        })}</nav></section>
  </div>
  <section className="athlete-anatomy-preparation" aria-label="Anatomy and session preparation">
   <div className="athlete-home-anatomy"><h2>Explore your muscles</h2><p className="panel-note">Select a region to explore its anatomy.</p><AnatomyRegionSelector compact lockedLayer="muscles" mode="athlete"/><Link className="text-link" href="/body-map-preview">Open muscle view</Link></div>
   {session&&<section className="athlete-session-preparation" aria-labelledby="athlete-preparation-heading">
    <p className="eyebrow">{session.payload.status==='completed'?'SAVED PERFORMANCE':'WITHIN YOUR SAVED SESSION'}</p>
    <h2 id="athlete-preparation-heading">{session.payload.status==='completed'?'Session review':'Session preparation'}</h2>
    <h3>{session.payload.title}</h3>
    <dl><div><dt>Discipline</dt><dd>{({'strength-power':'Strength & power',endurance:'Endurance',team:'Team',mixed:'Mixed',skill:'Skill'} as const)[session.payload.discipline]}</dd></div><div><dt>Duration</dt><dd>{session.payload.minutes} min</dd></div><div><dt>Conditions</dt><dd>{session.payload.climate}</dd></div></dl>
    <p>Review exercises, equipment and comparable sets in your saved session.</p>
    <button type="button" className="text-link" onClick={()=>openSource('athlete-session-'+session.id)}>{session.payload.status==='completed'?'Review recorded sets':'Review session setup'}</button>
   </section>}
  </section>
  <nav className="athlete-record-tools" aria-label="Exercise and muscle tools">
    <Link className="text-link" href="/activity">Add activity</Link>
    <Link className="text-link" href="/body-map-preview">Muscle map</Link>
    <Link className="text-link" href="/pain-preview">Pain &amp; discomfort</Link>
    <button type="button" className="text-link" onClick={()=>openSource('athlete-muscle-history','summary')}>Muscle history</button>
  </nav>
 </>;
}
