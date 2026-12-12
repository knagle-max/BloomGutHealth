import "@/styles/progress-ledger.css";
import CheckinOverview from '@/components/CheckinOverview';
import TrainingProgress from '@/components/TrainingProgress';
import SleepObservations from '@/components/SleepObservations';
import ProgressCompare from '@/components/ProgressCompare';
import ProgressTimeline from '@/components/ProgressTimeline';
import MuscleHistoryPanel from '@/components/MuscleHistoryPanel';
import RecordedIntakeSources from '@/components/RecordedIntakeSources';
import CheckinEntrySource from "@/components/CheckinEntrySource";
import {activityAmountText} from "@shared/activity-capture";
import ActivityWeekSummary from "@/components/ActivityWeekSummary";
import {Tabs, TabsList, TabsTrigger, TabsContent} from "@/components/ui/tabs";
import {activityTimeText} from "@shared/activity";
import FoodProgress from "@/components/FoodProgress";
import RoutineLabTiming from "@/components/RoutineLabTiming";
import { kgToDisplay, cmToHeight, quantityFromCanonical } from "@shared/display-units";
import { useExperienceRecords } from "@/lib/experience";
import DeviceObservations from "@/components/DeviceObservations";

import {useEffect,useState} from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation, useSearch } from "wouter";
import { useAuth } from "@/lib/auth";
import { useExperience } from "@/lib/experience";
import { WeeklyReviewPanel } from "@/components/WeeklyReview";
import type { PrecisionReport } from "@shared/precision-nutrition";
export default function Progress() {
  const [, navigate] = useLocation();
  const params = new URLSearchParams(useSearch());
  const requestedView = params.get("view"), requestedMarker=params.get("marker"),requestedGroup=params.get("group");
  const[sleepShown,setSleepShown]=useState(false);
  const compareShown=params.get('compare')==='1';
  const timelineOpen=params.get('timeline')==='1';
  const reviewHref=(tool:'timeline'|'compare')=>{const next=new URLSearchParams(params);next.set(tool,'1');return '/progress?'+next.toString();};
  const focusReview=(tool:'timeline'|'compare')=>requestAnimationFrame(()=>{const summary=document.getElementById(`progress-${tool}-summary`);summary?.focus();summary?.scrollIntoView({block:'start'});});
  useEffect(()=>{if(!compareShown||params.get('compareReturn'))return;const frame=focusReview('compare');return()=>cancelAnimationFrame(frame);},[compareShown,params.get('compareReturn')]);
  useEffect(()=>{if(!timelineOpen||params.get('timelineRow'))return;const frame=requestAnimationFrame(()=>{const summary=document.getElementById('progress-timeline-summary');summary?.focus();summary?.scrollIntoView({block:'start'});});return()=>cancelAnimationFrame(frame);},[timelineOpen]);
  const legacyLabLink=requestedGroup||requestedMarker;
  useEffect(()=>{if(!legacyLabLink)return;const next=new URLSearchParams();next.set('tab','labs');for(const name of ['group','marker','point','firstResult','secondResult']){const value=params.get(name);if(value)next.set(name,value);}navigate('/precision?'+next.toString(),{replace:true});},[legacyLabLink,params.toString(),navigate]);
  const selectedView = requestedView && ["overview", "nutrition", "activity", "biology"].includes(requestedView) ? requestedView : requestedMarker ? "biology" : undefined;
  const { user } = useAuth(),
    { mode, settings, loading } = useExperience(),
    profile = useQuery<{heightCm:number|null;weightKg:number|null}>({queryKey:["/api/profile"],enabled:!!user}),
    sessions = useExperienceRecords("hydration"),
    routines=useExperienceRecords(),
    report = useQuery<PrecisionReport>({
      queryKey: ["/api/precision"],
      enabled: !!user,
    });
  const checkingRoutines=routines.isPending||routines.fetchStatus!=="idle"||routines.isStale;
  const currentRoutines=!checkingRoutines&&!routines.isError?routines.data:undefined;
  const canRetryRoutines=routines.isError||routines.fetchStatus==="paused"||routines.isStale&&routines.fetchStatus==="idle";
  const currentReport=report.fetchStatus==="idle"&&!report.isError&&!report.isStale?report.data:undefined;
  const currentProfile=profile.fetchStatus==="idle"&&!profile.isError?profile.data:undefined;
  const currentHydration=sessions.fetchStatus==="idle"&&!sessions.isError?sessions.data:undefined;
  const checkingReport=report.isPending||report.fetchStatus!=="idle";
  const activeView=selectedView ?? (mode === "athlete" ? "activity" : "nutrition");
  useEffect(()=>{if(activeView!=='overview'||!user)return;const refresh=()=>void routines.refetch({cancelRefetch:false});refresh();window.addEventListener('focus',refresh);return()=>window.removeEventListener('focus',refresh);},[activeView,user?.id,routines.refetch]);
  return (
    <main className="science-page progress-workspace space-y-5">
      <header className="progress-ledger-heading">
        <div><h1>Progress</h1><p>Your records over time.</p></div>
        <Link className="text-link" href="/biology/reports">Manage reports</Link>
      </header>
      <nav className="progress-review-tools" aria-label="Progress tools"><Link href={reviewHref('timeline')} onClick={()=>focusReview('timeline')}>Timeline</Link><Link href={reviewHref('compare')} onClick={()=>focusReview('compare')}>Compare</Link></nav>
      <Tabs value={activeView} onValueChange={view => {const next=new URLSearchParams(params);next.set('view',view);navigate('/progress?'+next.toString());}} className="space-y-5">
        <TabsList aria-label="Progress view" className="progress-domain-tabs">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="nutrition">Nutrition</TabsTrigger>
          <TabsTrigger value="activity">{mode === "athlete" ? "Training" : "Activity"}</TabsTrigger>
          <TabsTrigger value="biology">Biology</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" forceMount className="progress-ledger-overview data-[state=inactive]:hidden"><FoodProgress overview/><TrainingProgress key={user?.id??'signed-out'} records={currentRoutines} checking={checkingRoutines} error={routines.isError} onRetry={()=>void routines.refetch()}/><CheckinOverview records={currentRoutines} checking={checkingRoutines} error={routines.isError} onRetry={()=>void routines.refetch()}/></TabsContent>
        <TabsContent value="nutrition" forceMount className="space-y-5 data-[state=inactive]:hidden">

          <FoodProgress />
          <RecordedIntakeSources key={JSON.stringify([params.get('nutrient'),params.get('sourceDate'),params.get('sourceZone')])} summaryLabel="Micronutrients" showCorrectionLinks active={activeView==='nutrition'} micronutrientsOnly defaultOpen={!!params.get('nutrient')} initialNutrientKey={params.get('nutrient')??undefined} initialDate={params.get('sourceDate')??undefined} initialTimeZone={params.get('sourceZone')??undefined}/>
        </TabsContent>
        <TabsContent value="activity" forceMount className="space-y-5 data-[state=inactive]:hidden">
      <section className="bloom-panel space-y-3"><h2>Recorded activity</h2><p className="panel-note">Latest five manual entries. Recorded duration does not estimate calories burned or a training target.</p>
       <MuscleHistoryPanel/>
       {currentRoutines&&<ActivityWeekSummary records={currentRoutines.flatMap(row=>row.kind==="activity"?[row]:[])}/>}
       {routines.isError?<p role="alert">Activity history could not load.</p>:checkingRoutines?<p role="status">Checking recorded activity…</p>:<>{currentRoutines?.some(row=>row.kind==="activity")?<ul className="space-y-3">{currentRoutines.flatMap(row=>row.kind==="activity"?[row]:[]).sort((a,b)=>Date.parse(b.payload.startedAt)-Date.parse(a.payload.startedAt)).slice(0,5).map(row=><li key={row.id}><h3>{row.payload.title}</h3>{row.payload.components&&row.payload.components.items.length>1&&<p>{row.payload.components.items.map(part=>part.title).join(" + ")}</p>}<p>{activityTimeText(row.payload)} · {activityAmountText(row.payload)}{row.payload.effort?` · ${row.payload.effort}`:""}</p></li>)}</ul>:<p>No manual activity entries yet.</p>}</>}
       {canRetryRoutines&&<button type="button" className="text-link min-h-11" disabled={routines.isFetching} onClick={()=>routines.refetch()}>Retry activity and training history</button>}
       <Link className="text-link" href="/activity">Log or correct activity</Link>
      </section>
      {mode === "athlete" && <section className="bloom-panel space-y-3">
        <h2>Recorded training</h2>
        <p className="panel-note">Latest five saved sessions, including planned and cancelled entries. Only explicitly completed sessions are labelled completed; duration does not establish recovery or performance.</p>
        {routines.isError ? <p role="alert">Training history could not load.</p> : checkingRoutines ? <p role="status">Checking recorded training…</p> : currentRoutines?.some(row => row.kind === "session") ? <ul className="space-y-3">{currentRoutines.flatMap(row => row.kind === "session" ? [row] : []).sort((a,b) => Date.parse(b.payload.startsAt)-Date.parse(a.payload.startsAt)).slice(0,5).map(row => <li key={row.id}><h3>{row.payload.title}</h3><p>{new Date(row.payload.startsAt).toLocaleString()} · {row.payload.minutes} minutes · {row.payload.status}</p></li>)}</ul> : <p>No saved training sessions yet.</p>}
        <Link className="text-link" href="/athlete#athlete-training-calendar">Review or correct training sessions</Link>
      </section>}
        </TabsContent>
        <TabsContent value="biology" forceMount className="space-y-5 data-[state=inactive]:hidden">
      <section className="bloom-panel space-y-3">
        <h2>Your dated observations</h2>
        <p>Use repeat measurements and check-ins to review what changed. A current Profile value is not a dated observation.</p>
        {checkingReport && <p role="status">Checking current dated observations…</p>}
        {report.isError && <p role="alert">Dated observations could not be checked. Your records are not treated as empty.</p>}
        {currentReport && (currentReport.checkins.length ? <ol className="space-y-3">
          {[...currentReport.checkins].sort((a,b)=>+new Date(b.measuredAt)-+new Date(a.measuredAt)).slice(0,5).map(c=>{
            const readings=[
              {label:"Weight",value:c.weightKg == null ? null : `${Number(kgToDisplay(c.weightKg,settings.displayUnits.bodyWeight).toFixed(2))} ${settings.displayUnits.bodyWeight}`},
              {label:"Waist",value:c.waistCm == null ? null : `${Number(quantityFromCanonical("circumference",c.waistCm,settings.displayUnits.circumference).toFixed(2))} ${settings.displayUnits.circumference}`},
              {label:"Body fat",value:c.bodyFatPercent == null ? null : `${c.bodyFatPercent}%`},
              {label:"Energy",value:c.energy == null ? null : `${c.energy}/10`},
              {label:"Adherence",value:c.adherencePercent == null ? null : `${c.adherencePercent}%`},
            ].filter(reading=>reading.value!==null);
            return <li className="precision-observation block progress-dated-observation" key={c.id}>
              <h3><time dateTime={c.measuredAt}>{new Date(c.measuredAt).toLocaleDateString()}</time></h3>
              {readings.length?<dl className="progress-observation-metrics">{readings.map(reading=><div key={reading.label}><dt>{reading.label}</dt><dd>{reading.value}</dd></div>)}</dl>:<p>No body measurements or goal ratings recorded in this check-in.</p>}
              {c.notes && <p className="panel-note">{c.notes}</p>}
              <CheckinEntrySource source={c.entrySource}/>
              <Link className="text-link" href={`/precision?tab=progress&observation=${encodeURIComponent(c.id)}`}>View recorded check-in</Link>
            </li>;
          })}
        </ol> : <p>No dated body observations yet. Record a measurement to establish a baseline; an empty history is not a measurement of zero.</p>)}
        <p className="panel-note">Latest five self-reported check-ins. Missing values remain unrecorded. Different methods, illness, training or medication changes can affect comparisons.</p>
        <div className="flex flex-wrap gap-3">
          <Link className="hero-button" href="/precision?tab=progress">Record a dated body measurement</Link>
          <Link className="text-link" href="/weekly-review">Review goals & weekly responses</Link>
        </div>
      </section>
      <section className="bloom-panel space-y-4">
        <h2>Bloodwork over time</h2>
        <p className="panel-note">
          Dated points show what was recorded. Assessing a clinical change needs compatible units, dates, laboratory methods and relevant fasting conditions. Entered results are not independently verified.
        </p>
        <p><Link className="text-link inline-flex min-h-11 items-center" href="/precision?tab=labs">Review bloodwork sources</Link></p>
        {checkingReport && (
          <p role="status">Checking current laboratory history…</p>
        )}
        {report.isError && <p role="alert">Laboratory history could not be checked. Previously loaded results are not shown as current.</p>}
        {(report.isError||report.fetchStatus==="paused")&&<button type="button" className="text-link" disabled={report.isFetching} onClick={()=>report.refetch()}>Retry Progress observations</button>}
        {currentReport&&!!currentReport.pendingLabs?.length&&<p className="panel-note">{currentReport.pendingLabs.length} result(s) need unit confirmation and are excluded from confirmed trends. <Link className="text-link inline-flex min-h-11 items-center" href="/precision?tab=labs">Review source units in Bloodwork</Link></p>}
        {currentReport&&!!currentReport.sourceOnlyLabs?.length&&<p className="panel-note">{currentReport.sourceOnlyLabs.length} source result(s) await marker identification. They remain available in Bloodwork and are excluded from confirmed trends.</p>}
        <p><Link className="hero-button inline-flex min-h-11 items-center" href="/precision?tab=labs">Explore illustrated bloodwork & charts</Link></p>
        {currentReport && !currentReport.trends.length && (
          <p>
            {(currentReport.pendingLabs?.length||currentReport.sourceOnlyLabs?.length)?"No confirmed numeric trends are available. Source records awaiting identification or unit review remain in Bloodwork.":"No dated laboratory results yet. Add a report's values to establish a baseline."}
          </p>
        )}
        {currentReport&&!loading&&currentRoutines?<RoutineLabTiming key={`${user?.id}:${mode}`} trends={currentReport.trends} records={currentRoutines} mode={mode}/>:<p role={routines.isError?"alert":"status"} className="panel-note">{routines.isError?'Routine trial dates could not be checked.':'Checking source data before comparing routine dates…'}</p>}
        {canRetryRoutines&&<button type="button" className="text-link min-h-11" disabled={routines.isFetching} onClick={()=>routines.refetch()}>Retry routine dates</button>}
        <Link className="text-link" href="/precision?tab=labs">
          Add or review laboratory results
        </Link>
      </section>
      <section className="bloom-panel space-y-3">
        <h2>Microbiome history</h2>
        <p>
          Use your gut reports to review reported organisms, scores, methods and
          missing measurements. Reports from different methods are not
          automatically comparable.
        </p>
        <Link className="text-link" href="/microbiome">
          Review my gut reports
        </Link>
        <Link className="text-link" href="/nutrition">
          Review food & symptom history
        </Link>
      </section>
      <DeviceObservations />
        </TabsContent>
      </Tabs>
      <details className="bloom-panel" onToggle={event=>{if(event.target===event.currentTarget&&event.currentTarget.open)setSleepShown(true);}}><summary id="progress-sleep-summary" className="min-h-11 cursor-pointer">Sleep observations</summary>{sleepShown&&<SleepObservations/>}</details>
      <details className="bloom-panel progress-ledger-review" open={compareShown} onToggle={event=>{if(event.target!==event.currentTarget||event.currentTarget.open===compareShown)return;const next=new URLSearchParams(params);if(event.currentTarget.open)next.set('compare','1');else next.delete('compare');navigate('/progress?'+next.toString(),{replace:true});}}><summary id="progress-compare-summary" className="min-h-11 cursor-pointer">Compare recorded days</summary>{compareShown&&<ProgressCompare/>}</details>
      <details className="bloom-panel workspace-disclosure progress-ledger-review" open={timelineOpen} onToggle={e=>{if(e.target!==e.currentTarget||e.currentTarget.open===timelineOpen)return;const next=new URLSearchParams(params);if(e.currentTarget.open)next.set('timeline','1');else next.delete('timeline');navigate('/progress?'+next.toString());}}><summary id="progress-timeline-summary" className="min-h-11" tabIndex={0}>Timeline</summary>{timelineOpen&&<ProgressTimeline key={user?.id}/>}</details>
      <details className="bloom-panel workspace-disclosure">
        <summary>Weekly responses, goals & experiments</summary>
        <WeeklyReviewPanel mode={mode} />
      </details>
      <details className="bloom-panel workspace-disclosure">
        <summary>Current Profile snapshot & shared display units</summary>
      <section className="bloom-panel space-y-3" aria-labelledby="progress-measurements">
        <h2 id="progress-measurements">Body measurements & units</h2>
        <p className="panel-note">Your unit choices are shared across Profile, Progress and Athlete. Changing a unit changes the display, not the original record. No measurement is invented from a missing record.</p>
        {(profile.isPending||profile.fetchStatus!=="idle")&&<p role="status">Loading saved profile measurements…</p>}
        {profile.isError&&<p role="alert">Saved profile measurements could not load. <button type="button" className="text-link" onClick={()=>profile.refetch()}>Retry Profile measurements</button></p>}
        {currentProfile&&<dl className="grid grid-cols-2 gap-3">
          <div><dt className="panel-note">Current profile height</dt><dd className="font-medium">{currentProfile.heightCm == null?"Not recorded":(()=>{
            const value=cmToHeight(currentProfile.heightCm,settings.displayUnits.height);
            return settings.displayUnits.height==="ft-in"?value.primary+" ft "+Number(value.inches.toFixed(1))+" in":Number(value.primary.toFixed(2))+" "+settings.displayUnits.height;
          })()}</dd></div>
          <div><dt className="panel-note">Current profile weight</dt><dd className="font-medium">{currentProfile.weightKg==null?"Not recorded":Number(kgToDisplay(currentProfile.weightKg,settings.displayUnits.bodyWeight).toFixed(1))+" "+settings.displayUnits.bodyWeight}</dd></div>
        </dl>}
        <p className="panel-note">Source: your latest saved nutrition Profile values; these are not dated weight-history entries. Athlete session weigh-ins and device measurements remain separately identified, so overlapping values are not silently merged.</p>
        {sessions.fetchStatus!=="idle"&&<p role="status">Checking current hydration observations…</p>}
        {sessions.isError&&<p role="alert">Hydration observations could not load. <button type="button" className="text-link" onClick={()=>sessions.refetch()}>Retry hydration observations</button></p>}
        {currentHydration&&<p className="panel-note">Athlete hydration observations recorded: {currentHydration.length}. These retain their original session dates and are not substituted for your current profile weight.</p>}
        <Link className="text-link" href="/profile#measurement-units">Edit measurements and display units in Profile</Link>
      </section>
      </details>
    </main>
  );
}
