import {useQuickLogCaptureActive} from '@/lib/quick-log-session';
import {AlertDialog,AlertDialogContent,AlertDialogHeader,AlertDialogTitle,AlertDialogDescription,AlertDialogFooter,AlertDialogCancel,AlertDialogAction} from '@/components/ui/alert-dialog';
import RestTimer from '@/components/RestTimer';
import {canRecordCarriedLoad} from '@shared/activity-carried-load';
import {customCatalogueChoices} from '@shared/exercise-catalogue';
import ExerciseCataloguePicker from '@/components/ExerciseCataloguePicker';
import ActivityRoutines from '@/components/ActivityRoutines';
import {activityTimeText} from '@shared/activity';
import {activityChoices,describeActivityParts,activityParts,repeatActivityParts,activityProjection,activityAmountText,unresolvedActivityLoads,defaultActivityLoadUnits,canonicalActivityParts,type ActivityDraftComponent} from '@shared/activity-capture';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {Link,useSearch} from 'wouter';
import {useAuth} from '@/lib/auth';
import {apiRequest,ApiRequestError} from '@/lib/queryClient';
import {refreshExperience,useExperience,useExperienceRecords} from '@/lib/experience';
import {Button} from '@/components/ui/button';
import ActivityReview from '@/components/ActivityReview';
import {RecordedSets} from '@/components/TrainingSetsEditor';
import {activitySchema,type Activity,type ExperienceRecord} from '@shared/experience';
const localStamp=(date=new Date())=>new Date(+date-date.getTimezoneOffset()*60000).toISOString().slice(0,16);
const zone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone||null;
type Draft={when:string;effort:string;notes:string};
const fresh=():Draft=>({when:localStamp(),effort:'',notes:''});
type Row=Extract<ExperienceRecord,{kind:'activity'}>;
type Attempt={payload:Activity;id?:string;key:string};
function ActivityWorkspace(){
 const captureActive=useQuickLogCaptureActive(),[discardOpen,setDiscardOpen]=useState(false);
 useEffect(()=>{if(!captureActive){setDiscardOpen(false);setRemoveId(null);}},[captureActive]);
 const {mode,settings,ready:settingsReady}=useExperience(),records=useExperienceRecords('activity');
 const requestedRecord=new URLSearchParams(useSearch()).get('record'),historyFocus=useRef<string|null>(null);
 const [routineSetup,setRoutineSetup]=useState<Row>();
 const [method,setMethod]=useState<'describe'|'select'|'repeat'>('select'),[description,setDescription]=useState(''),[composerOpen,setComposerOpen]=useState(true);
 const [parts,setParts]=useState<ActivityDraftComponent[]>([]),[capture,setCapture]=useState<Activity['capture']>(),[reviewKey,setReviewKey]=useState(0);
 const [draft,setDraft]=useState(fresh),[editing,setEditing]=useState<Row|null>(null),[held,setHeld]=useState<Attempt|null>(null),[pending,setPending]=useState(false),[definite,setDefinite]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState(''),[removeId,setRemoveId]=useState<string|null>(null);
 useEffect(()=>{if(settingsReady)setParts(items=>defaultActivityLoadUnits(items,settings.displayUnits.bodyWeight));},[settingsReady,settings.displayUnits.bodyWeight]);
 const active=useRef(true),busy=useRef(false);
 useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);
 const wasActive=useRef(captureActive);
 useEffect(()=>{if(captureActive&&!wasActive.current)void records.refetch();wasActive.current=captureActive;},[captureActive]);
 const ready=records.fetchStatus==='idle'&&!records.isError&&!records.isStale&&!!records.data;
 const rows=ready?records.data!.flatMap(row=>row.kind==='activity'?[row]:[]).sort((a,b)=>Date.parse(b.payload.startedAt)-Date.parse(a.payload.startedAt)):[];
 useEffect(()=>{if(!captureActive)return;if(!requestedRecord){historyFocus.current=null;return;}if(!ready||historyFocus.current===requestedRecord||!rows.some(row=>row.id===requestedRecord))return;const frame=requestAnimationFrame(()=>{const source=document.getElementById('activity-source-'+requestedRecord);if(source?.getClientRects().length){source.focus();source.scrollIntoView({block:'center'});historyFocus.current=requestedRecord;}});return()=>cancelAnimationFrame(frame);},[requestedRecord,ready,records.data,captureActive]);
 const correctionCurrent=!editing||ready&&rows.some(row=>row.id===editing.id&&row.updatedAt===editing.updatedAt);
 const locked=pending||!!held,unreviewed=method==='describe'&&composerOpen&&!editing&&description!==(capture?.description||'');
 const change=(key:keyof Draft,value:string)=>setDraft(current=>({...current,[key]:value}));
 const focusReviewRequested=useRef(false),focusComposerRequested=useRef(false);
 const composer=useRef<HTMLDetailsElement>(null),reviewOrigin=useRef<HTMLElement|null>(null);
 useLayoutEffect(()=>{
  if(!captureActive||!composerOpen||!focusComposerRequested.current)return;
  focusComposerRequested.current=false;
  const origin=reviewOrigin.current;
  if(origin?.isConnected&&composer.current?.contains(origin))origin.focus();
  else composer.current?.querySelector<HTMLElement>('input[type="search"],textarea,button,summary')?.focus();
 },[composerOpen,captureActive]);
 useLayoutEffect(()=>{if(captureActive&&focusReviewRequested.current){focusReviewRequested.current=false;const control=Array.from(document.querySelectorAll<HTMLElement>('.activity-review-row[open] .activity-set-detail:not([hidden]) input[type="number"],.activity-review-row[open]>.space-y-3>.precision-grid input,.activity-review-row[open] button[data-add-set]')).find(node=>node.getClientRects().length>0);if(control){control.focus();control.scrollIntoView({block:'center'});}else document.getElementById('activity-review-heading')?.focus();}},[reviewKey]);
 function reset(){focusReviewRequested.current=false;focusComposerRequested.current=false;reviewOrigin.current=null;setDraft(fresh());setParts([]);setCapture(undefined);setDescription('');setComposerOpen(true);setReviewKey(value=>value+1);}
 function review(items:ActivityDraftComponent[],source:NonNullable<Activity['capture']>){const origin=document.activeElement;if(origin instanceof HTMLElement&&composer.current?.contains(origin))reviewOrigin.current=origin;focusReviewRequested.current=true;setParts(settingsReady?defaultActivityLoadUnits(items,settings.displayUnits.bodyWeight):items);setCapture(source);setComposerOpen(false);setError('');setMessage('');setReviewKey(value=>value+1);}
 function describe(){try{review(describeActivityParts(description,()=>crypto.randomUUID(),customCatalogueChoices(settings.exerciseCatalogue.custom)),{version:1,method:'describe',description,activityId:'other',interpretation:'rule-suggestion'});}catch(e){setError((e as Error).message);}}
 function select(id:typeof activityChoices[number]['id']){const choice=activityChoices.find(choice=>choice.id===id)!;review([{id:crypto.randomUUID(),title:choice.label,activityId:id,match:id==='other'?'unclassified':'reported',minutes:null,distanceM:null,...(id==='strength'?{actualSets:{version:1 as const,sets:[]}}:{})}],{version:1,method:'select',description:choice.label,activityId:id,interpretation:'user-selected'});}
 function repeat(row:Row){const items=repeatActivityParts(row.payload);setDraft(fresh());review(items,{version:1,method:'repeat',description:row.payload.capture?.description||row.payload.title,activityId:row.payload.capture?.activityId||'other',interpretation:'user-selected'});}
 async function save(attempt:Attempt){
  if(!captureActive||busy.current||!active.current)return;busy.current=true;setPending(true);setHeld(attempt);setDefinite(false);setError('');setMessage('');
  try{
   const response=await apiRequest(attempt.id?'PUT':'POST',attempt.id?`/api/experience/records/${attempt.id}`:'/api/experience/activities',attempt.id?{kind:'activity',payload:attempt.payload}:attempt.payload,attempt.id?undefined:{'Idempotency-Key':attempt.key});
   const body=await response.json(),parsed=activitySchema.safeParse(body.payload);
   if(body.kind!=='activity'||typeof body.id!=='string'||(attempt.id?body.id!==attempt.id:!/^activity_[a-f0-9]{64}$/.test(body.id))||!parsed.success||JSON.stringify(parsed.data)!==JSON.stringify(attempt.payload))throw Error('The activity save could not be confirmed. Retry this same entry or check your history.');
   if(!active.current)return;setHeld(null);setEditing(null);reset();setMessage(attempt.id?'Activity updated.':'Activity saved.');
  }catch(e){if(active.current){setDefinite(e instanceof ApiRequestError&&e.status>=400&&e.status<500);setError((e as Error).message);}}
  finally{busy.current=false;if(active.current){setPending(false);refreshExperience();}}
 }
 function submit(e:React.FormEvent){e.preventDefault();if(!captureActive||locked||!correctionCurrent||unreviewed||!parts.length||!capture)return;setError('');if(unresolvedActivityLoads(parts)){setError('Confirm a unit for each reported load, or clear that load before saving.');return;}try{
  const canonical=canonicalActivityParts(parts);
  const unchangedTime=editing&&draft.when===localStamp(new Date(editing.payload.startedAt));
  const payload=activitySchema.parse({...activityProjection(canonical),components:{version:1,items:canonical},capture:{...capture,activityId:parts.length===1?parts[0].activityId:'other'},startedAt:unchangedTime?editing.payload.startedAt:new Date(draft.when).toISOString(),timeZone:unchangedTime?editing.payload.timeZone:zone(),effort:draft.effort||null,source:'manual',notes:draft.notes});
  void save({payload,key:crypto.randomUUID(),...(editing?{id:editing.id}:{})});
 }catch{setError('Check activity names, date, amounts and set identities. Leave unknown quantities blank.');}}
 function edit(row:Row){setEditing(row);setDraft({when:localStamp(new Date(row.payload.startedAt)),effort:row.payload.effort||'',notes:row.payload.notes});review(activityParts(row.payload),row.payload.capture||{version:1,method:'select',description:row.payload.title,activityId:'other',interpretation:'user-selected'});}
 async function remove(id:string){if(!captureActive||busy.current)return;busy.current=true;setPending(true);setError('');try{await apiRequest('DELETE',`/api/experience/records/${id}`);if(!active.current)return;setRemoveId(null);if(editing?.id===id){setEditing(null);reset();}setMessage('Activity deleted.');refreshExperience();}catch(e){if(active.current)setError((e as Error).message);}finally{busy.current=false;if(active.current){setPending(false);refreshExperience();}}}
 return <main className="science-page activity-workspace space-y-5"><div className="science-heading"><div className="activity-title-row"><h1 id="activity-review-heading" tabIndex={-1}>{capture?"Review your activity":"Activity log"}</h1><Link className="text-link" href="/body-map-preview">Body map</Link></div><p>{capture?(parts.length?capture.method==="describe"&&parts.every(part=>part.match!=="unclassified")?`Basic matching · ${parts.length} ${parts.length===1?"activity":"activities"} to review`:`${parts.length} activity row(s) to review`:"No activities in this draft. Add another activity to continue."):"Describe, select or repeat. Review once, then save."}</p></div>
  <details ref={composer} hidden={!composerOpen&&!!capture} open={composerOpen} onToggle={e=>{if(e.target===e.currentTarget)setComposerOpen(e.currentTarget.open);}} className="bloom-panel space-y-4 workspace-disclosure" aria-label="Choose activity entry"><summary>Log an activity</summary>
   <fieldset disabled={locked||!!editing} className="space-y-3"><div className="flex flex-wrap gap-2">{(['describe','select','repeat'] as const).map(value=><Button type="button" key={value} variant={method===value?'default':'outline'} aria-pressed={method===value} onClick={()=>setMethod(value)}>{({describe:'Describe',select:'Select',repeat:'Repeat'})[value]}</Button>)}</div>
    {method==='describe'&&<><label className="block">Describe your activity<textarea aria-label="Describe your activity" className="bloom-input w-full" value={description} aria-describedby="activity-description-limit" onChange={e=>setDescription(e.target.value)}/></label><p id="activity-description-limit" className="panel-note">{description.length.toLocaleString()} / 2,000 characters · up to 20 activities per entry. Longer text stays in your draft until you split it.</p><Button type="button" disabled={!description.trim()} onClick={describe}>Review description</Button><p className="panel-note">Basic matching on this device; no AI model or external provider is used. Reviewing again replaces the current rows; Back alone keeps your edits.</p></>}
    {method==='select'&&<ExerciseCataloguePicker active={captureActive} onChoose={(choice,catalogueRef)=>{const strength=['Resistance training','Core & stability','Plyometric & power','Carry & loaded locomotion'].includes(choice.category);review([{id:crypto.randomUUID(),title:choice.name,catalogueRef,activityId:strength?'strength':'other',match:'reported',minutes:null,distanceM:null,...(strength?{actualSets:{version:1 as const,sets:[]}}:{})}],{version:1,method:'select',description:choice.name,activityId:strength?'strength':'other',interpretation:'user-selected'});}}/>}
    {method==='select'&&<div className="flex flex-wrap gap-2">{activityChoices.map(choice=><Button type="button" variant="outline" key={choice.id} onClick={()=>select(choice.id)}>{choice.label}</Button>)}</div>}
    {method==='repeat'&&<div className="space-y-3">{!ready?<p>Current history is unavailable. Use Select activity, or retry when connected.</p>:rows.length?rows.slice(0,5).map(row=><Button type="button" variant="outline" className="max-w-full whitespace-normal h-auto min-h-11 text-left justify-start" key={row.id} onClick={()=>repeat(row)}>Repeat {row.payload.title}</Button>):<p>No saved activities to repeat yet.</p>}</div>}
   </fieldset>
  </details>
  {capture&&<section className="bloom-panel activity-review space-y-4">
   {!editing&&<Button type="button" variant="ghost" disabled={locked} onClick={()=>{focusComposerRequested.current=true;setComposerOpen(true);}}>Back to methods</Button>}
   {!editing&&<Button type="button" variant="ghost" disabled={locked} onClick={()=>setDiscardOpen(true)}>Discard draft</Button>}
   <AlertDialog open={captureActive&&discardOpen} onOpenChange={setDiscardOpen}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Discard this activity?</AlertDialogTitle><AlertDialogDescription>Your unsaved activity and rest timer will be cleared. Saved activities stay unchanged.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel className="min-h-11">Keep editing</AlertDialogCancel><AlertDialogAction className="min-h-11" disabled={locked} onClick={()=>{if(!locked&&captureActive){setDiscardOpen(false);reset();}}}>Discard draft</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
   <form className="space-y-4" onSubmit={submit} onInvalidCapture={event=>{for(let node=(event.target as HTMLElement).parentElement;node&&node!==event.currentTarget;node=node.parentElement)if(node instanceof HTMLDetailsElement)node.open=true;}}><fieldset disabled={locked} className="space-y-4">
    <details className="activity-source-disclosure"><summary>Description &amp; timing</summary><label className="block activity-source-description">Original description<textarea aria-label="Original description" rows={3} className="bloom-input w-full" maxLength={2000} value={capture.reviewedDescription??capture.description} onChange={e=>setCapture(current=>current?{...current,reviewedDescription:e.target.value}:current)}/></label>
    <p className="panel-note">Description edits keep reviewed rows; they do not silently change amounts. Your first source text stays recorded.</p>
    <label className="block">{editing?.payload.routineSource?"Recorded time (activity start unknown)":"When did you start?"}<input aria-label={editing?.payload.routineSource?"Recorded time (activity start unknown)":"When did you start?"} className="bloom-input w-full" type="datetime-local" value={draft.when} max={localStamp()} onChange={e=>change('when',e.target.value)} required/></label></details>
    <ActivityReview active={captureActive} before={draft.when} excludeRecordId={editing?.id} plannedReferences={!!editing?.payload.routineSource} sourceText={capture.description} key={reviewKey} items={parts} onChange={setParts} unit={settings.displayUnits.bodyWeight} details={<details><summary>Review details & assumptions</summary><p className="panel-note">Calories not estimated. No heart rate, muscle effect or recovery score is inferred. Suggested identity is not a verified exercise match. Quantities are reported; missing fields remain unknown.</p><p className="break-words whitespace-pre-wrap">First source text: {capture.description}</p><p>Capture: {({describe:'Described by you',select:'Selected by you',repeat:'Repeated from your history'})[capture.method]}.</p><label className="block">How did it feel?<select aria-label="How did it feel?" className="bloom-input w-full" value={draft.effort} onChange={e=>change('effort',e.target.value)}><option value="">Not recorded</option><option value="easy">Easy</option><option value="moderate">Moderate</option><option value="hard">Hard</option></select></label><label className="block">Notes<textarea className="bloom-input w-full" maxLength={1000} value={draft.notes} onChange={e=>change('notes',e.target.value)}/></label></details>}/>
    {unreviewed&&<p role="status">Review the latest description before saving.</p>}
    {editing&&!correctionCurrent&&<p role="status">{ready?'The saved activity changed. Cancel this correction to review it; your edits are kept.':'Check saved activity before correcting it.'} {!ready&&<Button type="button" variant="outline" className="min-h-11" disabled={records.isFetching} onClick={()=>{void records.refetch();}}>Refresh saved activity</Button>}</p>}
    <Button type="submit" disabled={unreviewed||!parts.length||!correctionCurrent}>{pending?'Saving activity…':editing?'Save activity correction':'Save activity'}</Button>{editing&&<Button type="button" variant="outline" onClick={()=>{setEditing(null);reset();}}>Cancel correction</Button>}
   </fieldset></form>
   {parts.some(part=>part.actualSets&&!canRecordCarriedLoad(part))&&<RestTimer key={`${mode}:${reviewKey}`} compact/>}
  </section>}
  {held&&!pending&&<p role="status">Save not confirmed. Your draft stays in this tab until reload or sign-out. Retry the same entry or check history.</p>}
  {held&&!pending&&(definite?<Button type="button" variant="outline" onClick={()=>{setHeld(null);setError('');}}>Review details</Button>:<Button type="button" onClick={()=>void save(held)}>Retry same activity</Button>)}
  {error&&<p role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
  <ActivityRoutines allowSetup source={routineSetup} onSourceConsumed={()=>setRoutineSetup(undefined)}/>
  <div className="flex flex-wrap gap-4"><Link className="text-link" href="/">Back to Today</Link><Link className="text-link" href="/progress?view=activity">Review Progress</Link></div>
  <section hidden={!!capture&&!held&&!requestedRecord} className="bloom-panel space-y-4"><h2>Your activity history</h2>{requestedRecord&&ready&&!rows.some(row=>row.id===requestedRecord)&&<p role="status">That activity is not in the current owned history.</p>}{!ready&&(records.isError?<p role="alert">Activity history could not load. <button type="button" className="text-link" onClick={()=>records.refetch()}>Retry activity history</button></p>:<p role="status">Checking current activity history…</p>)}
   {ready&&!rows.length&&<p>No manual activity entries yet.</p>}{rows.map(row=><article id={'activity-source-'+row.id} tabIndex={-1} className="precision-observation block space-y-2" key={row.id}><h3 className="break-words">{row.payload.title}</h3><Button type="button" variant="outline" disabled={locked} onClick={()=>setRoutineSetup(row)}>Save as routine · {row.payload.title}</Button><p><time dateTime={row.payload.startedAt}>{activityTimeText(row.payload)}</time> · {activityAmountText(row.payload)}{row.payload.effort?` · ${row.payload.effort}`:''}</p>
    {row.payload.routineSource&&<details><summary>Original routine plan</summary><p>{row.payload.routineSource.planSnapshot.name} · plan version {row.payload.routineSource.revision}</p><p>Originally scheduled {row.payload.routineSource.scheduledDate}; explicitly recorded for {row.payload.routineSource.localDate} in {row.payload.routineSource.timeZone}.</p><p>Plan target: {row.payload.routineSource.planSnapshot.stepTarget?.min??'minimum not supplied'}–{row.payload.routineSource.planSnapshot.stepTarget?.max??'maximum not supplied'} steps. This is separate from actual steps; target attainment is not inferred.</p><p>Activity explicitly acknowledged. Individual set completion remains separate. The saved plan snapshot stays available if its future schedule changes or is removed.</p></details>}
    {row.payload.components&&(row.payload.components.items.length>1||row.payload.components.items.some(part=>part.actualSets))&&<ul className="space-y-2">{row.payload.components.items.map(part=><li key={part.id}>{row.payload.components!.items.length>1&&<><strong>{part.title}</strong> · {part.minutes===null?'Duration not recorded':`${part.minutes} minutes`}</>}{part.actualSets&&<details><summary>{part.actualSets.sets.length} {canRecordCarriedLoad(part)?'carried segments':'recorded set rows'}</summary><RecordedSets loadOnly={canRecordCarriedLoad(part)} value={part.actualSets} unit={settings.displayUnits.bodyWeight}/></details>}</li>)}</ul>}
    {row.payload.capture&&<details><summary>Original description & source</summary><p className="break-words whitespace-pre-wrap">{row.payload.capture.description}</p>{row.payload.capture.reviewedDescription!==undefined&&<p>Reviewed description: {row.payload.capture.reviewedDescription}</p>}<p>Manual entry · {({describe:'Described by you',select:'Selected by you',repeat:'Repeated from your history'})[row.payload.capture.method]} · {row.payload.timeZone||'Time zone not recorded'}</p></details>}
    <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" disabled={locked} onClick={()=>edit(row)}>Correct activity</Button><Button type="button" variant="outline" disabled={locked} onClick={()=>setRemoveId(row.id)}>Delete</Button>{removeId===row.id&&<><Button type="button" disabled={locked} onClick={()=>void remove(row.id)}>Delete activity</Button><Button type="button" variant="outline" disabled={locked} onClick={()=>setRemoveId(null)}>Keep activity</Button></>}</div></article>)}
  </section>
 </main>;
}
export default function ActivityLog(){const{user}=useAuth();return user?<ActivityWorkspace key={user.id}/>:null;}
