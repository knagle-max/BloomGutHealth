import {useQuickLogSession} from '@/lib/quick-log-session';
import CheckinSourceDetails from './CheckinSourceDetails';
import FoodSourceDetails from './FoodSourceDetails';
import EditorialMedia from "./EditorialMedia";
import {useEffect,useRef} from "react";
import {useAuth} from "@/lib/auth";
import CompanionHero from "./CompanionHero";
import {useQuery} from "@tanstack/react-query";
import {Link} from "wouter";
import type {WellnessContext} from "@shared/wellness-context";
import {apiRequest} from "@/lib/queryClient";
import {todayContextAction} from "@shared/today-focus";
import {localDate,useExperienceRecords} from "@/lib/experience";
import {useWellnessChoices} from "@/lib/wellness-choices";
import WellnessChoiceDetails from "./WellnessChoiceDetails";
import MovementSourceDetails from "./MovementSourceDetails";
export default function TodayFocus({now,mealCount=0,missingNutritionCount=0,loading=false,journalError=false}:{now?:Date;mealCount?:number;missingNutritionCount?:number;loading?:boolean;journalError?:boolean}){
 const{user}=useAuth(),{isFocusPaused,setFocusPaused}=useQuickLogSession(),pendingFocus=useRef(false),current=now||new Date();
 const report=useQuery<WellnessContext>({queryKey:["/api/precision/wellness-context",user?.id],enabled:!!user,queryFn:async()=>{
  const value=await(await apiRequest("GET","/api/precision/wellness-context")).json();
  if(value.accountScope!==user?.id||value.version!=="wellness-context-2026-11-07.1"||!Array.isArray(value.goals)||!Array.isArray(value.sources))throw Error("Your saved goal context could not be confirmed.");
  return value;
 }});
 const goal=report.fetchStatus==="idle"&&!report.isError&&!report.isStale?report.data?.goals.find(g=>g.id!=="unmapped"):undefined;
 const sessions=useExperienceRecords("session");
 const action=todayContextAction({now:current,mealCount,missingNutritionCount,loading,unavailable:journalError,goal,sessions:sessions.fetchStatus==="idle"&&!sessions.isError&&!sessions.isStale?sessions.data?.flatMap(r=>r.kind==="session"?[{...r.payload,id:r.id,sourceRevision:r.sourceRevision}]:[]):undefined});
 const sessionAction=action.kind==='session';
 const choices=useWellnessChoices({date:localDate(current),timezoneOffset:current.getTimezoneOffset()},true);
 // Each candidate uses its own server admission. Meal absence/failure is not a
 // global eligibility or freshness signal for unrelated domains.
 const view=choices.current;
 const selected=!sessionAction&&view?.dateCurrent&&view.choiceHistoryComplete!==false?view.actions.find(a=>a.action.id===view.primaryActionId&&a.eligible&&a.choice?.choice!=='later'&&a.choice?.choice!=='not-relevant'):undefined;
 const proposed=selected&&(selected.action.id!=='record-usual-meal'||selected.choice?.choice==='try')?selected:undefined;
 const actionKey=JSON.stringify([user?.id,localDate(current),proposed?[proposed.action.id,proposed.decisionRevision]:action.sourceKey]),paused=isFocusPaused(actionKey);
 useEffect(()=>{if(pendingFocus.current){pendingFocus.current=false;document.getElementById('today-action-title')?.focus();}},[actionKey,paused]);
 useEffect(()=>{const refresh=()=>{if(document.visibilityState!=='visible')return;void sessions.refetch({cancelRefetch:false});void choices.source.refetch({cancelRefetch:false});void report.refetch({cancelRefetch:false});};window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);return()=>{window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);};},[sessions.refetch,choices.source.refetch,report.refetch]);
 const chosen=proposed?.choice?.choice==='try';
 const title=paused?'Suggestion paused':proposed?proposed.action.title:action.title;
 const reason=paused?'Paused for this visit. Bring it back when you are ready.':proposed?proposed.action.description:action.reason;
 return <CompanionHero editorial className="today-next-step" reasonBeforeActions media={<EditorialMedia slot="today" sizes="(max-width:991px) 100vw, 620px" priority />} title={title} eyebrow={proposed?"WHAT YOU CAN TRY":"TODAY’S FOCUS"} reason={reason} actions={<>
  {paused?<button type="button" className="hero-button" onClick={()=>{pendingFocus.current=true;setFocusPaused(actionKey,false);}}>Show suggestion</button>:proposed?(chosen?<Link className="hero-button" href={proposed.action.href}>{proposed.action.linkLabel}</Link>:<button type="button" className="hero-button" disabled={choices.busy||choices.waiting||!choices.sourceReady} onClick={()=>choices.choose(proposed.action.id,'try',true)}>Try this</button>):action.href?<Link className="hero-button" href={action.href}>{action.label}</Link>:null}
  {!paused&&!proposed&&sessionAction&&<button type="button" className="text-link" onClick={()=>{pendingFocus.current=true;setFocusPaused(actionKey,true);}}>Skip for now</button>}
  <Link className="text-link" href="/precision?tab=overview&edit=goals">Adjust</Link>
 </>}>
  <WellnessChoiceDetails controller={choices} selected={paused?undefined:proposed} showAlternatives={!!proposed&&!paused&&!sessionAction}/>
  {choices.source.isError&&<p role="alert" className="panel-note">Suggestions could not load. You can still log independently. <button type="button" className="text-link" disabled={choices.source.isFetching} onClick={()=>{void choices.source.refetch();document.getElementById("today-action-title")?.focus();}}>Retry suggestions</button></p>}
  {report.error&&<p role="alert" className="panel-note">Your saved focus could not load. Manual logging remains available. <button type="button" className="text-link" disabled={report.isFetching} onClick={()=>{void report.refetch();document.getElementById("today-action-title")?.focus();}}>Retry saved focus</button></p>}
  {sessions.isError&&<p className="panel-note">Training schedule unavailable. Saved sessions are not used for this focus.</p>}
  <details className="today-focus-evidence"><summary>Why this?</summary>
   {proposed?<>
    <h3>{proposed.action.title}</h3><p className="panel-note">{proposed.reason}</p><p className="panel-note">{proposed.action.limitation}</p>
    {choices.current?.sources.filter(s=>proposed.action.sourceIds.includes(s.id)).map(s=><p key={s.id} className="panel-note"><a className="text-link" href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a> — {s.limitation}</p>)}
   </>:<>
    {goal&&<h3>{goal.mapping}</h3>}
    <p className="panel-note">{goal?.actions[0]||"Only current, eligible context can supply a suggested next step. No suggestion does not establish that your day is complete."}</p>
    {goal&&<div className="space-y-2">{report.data?.sources.filter(s=>goal.sourceIds.includes(s.id)).map(s=><p key={s.id} className="panel-note"><a className="text-link" href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a> — {s.limitation}</p>)}</div>}
   </>}
   <CheckinSourceDetails sources={choices.current?.checkinSources} loading={choices.source.fetchStatus!=="idle"}/>
   <FoodSourceDetails sources={choices.current?.foodSources} date={choices.current?.day.date??localDate(current)} loading={choices.source.fetchStatus!=="idle"}/>
   <MovementSourceDetails sources={choices.current?.movementSources} date={choices.current?.day.date??localDate(current)} loading={choices.source.fetchStatus!=="idle"}/>
   <div className="flex flex-wrap gap-4"><Link className="text-link" href={mealCount?"/log-meal":"/plan-day"}>{mealCount?"Log another meal":"Plan meals"}</Link><Link className="text-link" href="/explore">Explore why foods matter</Link><Link className="text-link" href="/progress">Review my progress</Link></div>
  </details>
 </CompanionHero>;
}
