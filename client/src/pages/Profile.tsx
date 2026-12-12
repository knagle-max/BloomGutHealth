import ProfileSummary from '@/components/ProfileSummary';
import {AlertDialog,AlertDialogContent,AlertDialogHeader,AlertDialogTitle,AlertDialogDescription,AlertDialogFooter,AlertDialogCancel,AlertDialogAction} from '@/components/ui/alert-dialog';
import '@/styles/profile-editorial.css';
import {profileSections,profileSectionForAnchor,type ProfileSectionId} from '@shared/profile-navigation';
import {UserRound,Heart,Utensils,SlidersHorizontal,Ruler,Link2,Shield,Settings,Info,ChevronRight,ArrowLeft} from 'lucide-react';
import ConditionSelector from '@/components/ConditionSelector';
import {ageInYear} from '@shared/profile-demographics';
import ReleaseElements from "@/components/ReleaseElements";
import MicrobiomeFoodPreferences from"@/components/MicrobiomeFoodPreferences";
import FoodRegionSettings from "@/components/FoodRegionSettings";
import {measurementUnitSuggestion} from "@shared/measurement-suggestions";
import {invalidatePlanningInputs} from "@/lib/planning-cache";
import ExperimentalSettings from "@/components/ExperimentalSettings";
import AccountErasure from "@/components/AccountErasure";
import AccountDataExport from "@/components/AccountDataExport";
import { ExperienceModeToggle, useExperience } from "@/lib/experience";
import { originalHeightEntry, originalMassEntry, formatHeightEntry, formatMassEntry, parseHeightEntry, parseMassEntry, switchHeightUnit, switchMassUnit, type HeightEntry, type MassEntry } from "@shared/measurement-entry";
import type { DisplayUnits } from "@shared/experience";
import ConnectionsOverview from "@/components/ConnectionsOverview";
import ExperienceDataControls from "@/components/ExperienceDataControls";
import { useEffect, useRef, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import DietaryPreferenceSummary from "@/components/DietaryPreferenceSummary";
import { Link } from "wouter";
const preferenceUnitLabel=(unit:string)=>({"ft-in":"ft + in","US-fl-oz":"US fl oz",C:"°C (Celsius)",F:"°F (Fahrenheit)"} as Record<string,string>)[unit]||unit;
interface ProfileProps {
  isDarkMode?: boolean;
  onToggleDarkMode?: () => void;
}
export default function Profile({
  isDarkMode = false,
  onToggleDarkMode,
}: ProfileProps) {
  const { user, logout } = useAuth();
  const signOut = useMutation({mutationFn:logout});
  const { patch, settings, saving: savingUnits, loading: loadingUnits, error: unitsError, ready: settingsReady } = useExperience();
  const units = settings.displayUnits;
  const unitSuggestion=measurementUnitSuggestion(typeof navigator!=="undefined"?navigator.language:undefined,settingsReady?settings.practical.region:undefined);
  const [heightEntry,setHeightEntry] = useState<HeightEntry>({unit:"cm",primary:"",inches:""});
  const [massEntry,setMassEntry] = useState<MassEntry>({unit:"kg",value:""});
  const [entryError,setEntryError] = useState("");
  const lastHydratedProfile = useRef<string | null>(null);
  const profile = useQuery<any>({ queryKey: ["/api/profile"] });
  const revisionValid=profile.data?.profileRevision===undefined||(typeof profile.data.profileRevision==="string"&&/^[a-f0-9]{64}$/.test(profile.data.profileRevision));
  const currentProfile=revisionValid&&!!profile.data&&profile.fetchStatus==="idle"&&!profile.isStale&&!profile.isError;
  const [dirty,setDirty]=useState(false);
  const [editingProfile,setEditingProfile]=useState(false),[discardProfile,setDiscardProfile]=useState(false);
  const sourceBasis=useRef<string|null>(null);
  const sourceRevision=useRef<string|null>(null);
  const profileBasis=(value:any)=>JSON.stringify([user?.id,value?.sex??null,value?.age??null,value?.birthYear??null,value?.heightCm??null,value?.weightKg??null,value?.activityLevel??null,value?.measurementSource?.revision??null]);
  const sourceChanged=dirty&&sourceBasis.current!==null&&!!profile.data&&profileBasis(profile.data)!==sourceBasis.current;
  useEffect(()=>{sourceBasis.current=null;sourceRevision.current=null;setDirty(false);setEditingProfile(false);setDiscardProfile(false);},[user?.id]);
  const [form, setForm] = useState({
    sex: "",
    age: "",
    birthYear: "",
    heightCm: "",
    weightKg: "",
    activityLevel: "",
  });
  useEffect(() => {
    if (profile.data&&!dirty) {
      sourceBasis.current=profileBasis(profile.data);
      sourceRevision.current=typeof profile.data.profileRevision==="string"&&/^[a-f0-9]{64}$/.test(profile.data.profileRevision)?profile.data.profileRevision:null;
      setForm({
        sex: profile.data.sex || "",
        age: profile.data.age?.toString() || "",
        birthYear: profile.data.birthYear?.toString() || "",
        heightCm: profile.data.heightCm?.toString() || "",
        weightKg: profile.data.weightKg?.toString() || "",
        activityLevel: profile.data.activityLevel || "",
      });
    }
  }, [profile.data,dirty]);
  const selectedUnits = units;
  const save = useMutation({
    mutationFn: async () => {
      const data = {
        sex: form.sex || null,
        age: form.birthYear?(ageInYear(Number(form.birthYear),new Date().getUTCFullYear())||null):form.age ? Number(form.age) : null,
        ...(profile.data?.birthYearSupported?{birthYear:form.birthYear?Number(form.birthYear):null}:{}),
        heightCm: heightParsed.kind==="valid" ? heightParsed.canonical : null,
        weightKg: massParsed.kind==="valid" ? massParsed.canonical : null,
        ...(["sedentary","light","moderate","active","very_active"].includes(form.activityLevel)?{activityLevel:form.activityLevel}:{}),
        ...(profile.data?.measurementSource?.available?{measurementSource:{version:1,expectedRevision:profile.data.measurementSource.revision,fields:{
          ...(originalHeightEntry(heightEntry)?{height:originalHeightEntry(heightEntry)}:{}),
          ...(originalMassEntry(massEntry)?{weight:originalMassEntry(massEntry)}:{}),
        }}}:{}),
      };
      const response=await apiRequest("PATCH", `/api/user/${user!.id}/profile`, data,sourceRevision.current?{"If-Match":`"${sourceRevision.current}"`}:undefined);
      if((await response.json())?.success!==true)throw Error("The profile save could not be confirmed. Your draft is retained.");
    },
    onSettled: async (_data,error) => {
      // A failed response can follow a committed write. Recheck authoritative
      // Profile/health-derived sources after either outcome, including age gates.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["/api/profile"] }),
        invalidatePlanningInputs(),
      ]);
      // Only an acknowledged save may adopt refreshed values automatically.
      if(!error){setDirty(false);setEditingProfile(false);window.location.hash="profile-personal";}
    },
  });
  // Convert drafts only after the shared preference has actually saved.
  // Do not reconstruct them from saved Profile values after a preference PATCH:
  // doing so silently discards unsaved measurements.
  useEffect(()=>{
    if (dirty || loadingUnits || profile.isLoading || !profile.data || !user) return;
    // Hydrate only when the account or *saved measurement* changes, not when
    // unrelated settings requests finish. This protects unsaved edits.
    const stamp = JSON.stringify([user.id, profile.data.heightCm ?? null, profile.data.weightKg ?? null]);
    if (lastHydratedProfile.current === stamp) return;
    lastHydratedProfile.current = stamp;
    setHeightEntry(formatHeightEntry(profile.data.heightCm ?? null,units.height));
    setMassEntry(formatMassEntry(profile.data.weightKg ?? null,units.bodyWeight));
  },[profile.data?.heightCm,profile.data?.weightKg,user?.id,loadingUnits,profile.isLoading,dirty]);
  useEffect(()=>{
    if(loadingUnits)return;
    setHeightEntry(old=>{const next=switchHeightUnit(old,units.height);return "unit" in next?next:old;});
    setMassEntry(old=>{const next=switchMassUnit(old,units.bodyWeight);return "unit" in next?next:old;});
  },[units.height,units.bodyWeight,loadingUnits]);
  const heightParsed=parseHeightEntry(heightEntry);
  const massParsed=parseMassEntry(massEntry);
  const incomplete=heightParsed.kind==="invalid"||heightParsed.kind==="incomplete"||
    massParsed.kind==="invalid"||massParsed.kind==="incomplete";
  const changeDisplayUnit = (key: keyof DisplayUnits, value: string) => {
    if(key==="height"){
      const changed=switchHeightUnit(heightEntry,value as DisplayUnits["height"]);
      if(!("unit" in changed)){setEntryError("Finish or clear the height before switching units.");return;}
    }
    if(key==="bodyWeight"){
      const changed=switchMassUnit(massEntry,value as DisplayUnits["bodyWeight"]);
      if(!("unit" in changed)){setEntryError("Finish or clear the weight before switching units.");return;}
    }
    setEntryError("");
    patch({displayUnits:{...selectedUnits,[key]:value} as DisplayUnits});
  };
  const [focusedSection,setFocusedSection]=useState<ProfileSectionId|null>(null);
  const profileHeading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{if(focusedSection!=='profile-personal'||!editingProfile)setDiscardProfile(false);},[focusedSection,editingProfile]);
  const selectedSection=profileSections.find(row=>row.id===focusedSection);
  const icons={user:UserRound,heart:Heart,food:Utensils,appearance:SlidersHorizontal,units:Ruler,connections:Link2,privacy:Shield,settings:Settings,about:Info};
  const openSection=(id:string)=>{
    const section=profileSectionForAnchor(id);setFocusedSection(section);if(section==='profile-personal')setEditingProfile(id==='nutrition-profile');
    requestAnimationFrame(()=>{
      if(!section){profileHeading.current?.focus({preventScroll:true});window.scrollTo({top:0});return;}
      const target=document.getElementById(id);if(!target)return;
      let parent:HTMLElement|null=target;while(parent){if(parent instanceof HTMLDetailsElement)parent.open=true;parent=parent.parentElement;}
      profileHeading.current?.focus({preventScroll:true});window.scrollTo({top:0});
    });
  };
  useEffect(()=>{const openHash=()=>openSection(window.location.hash.slice(1));openHash();window.addEventListener('hashchange',openHash);return()=>window.removeEventListener('hashchange',openHash);},[]);
  const originalEntryDetails=(<details><summary className="min-h-11 py-2 cursor-pointer focus-visible:outline focus-visible:outline-2">Original entries</summary>
          {profile.data?.measurementSource?.available?<><p className="panel-note">Original self-reported text and units are retained when entered here. Display conversions do not change them. Historical originals are not reconstructed.</p>
            <dl>{(["height","weight"]as const).map(key=>{const original=profile.data.measurementSource.fields[key];return <div key={key}><dt>{key==="height"?"Height":"Weight"}</dt><dd>{original?(key==="height"?(original.unit==="ft-in"?`${original.primary} ft ${original.inches.trim()?`${original.inches} in`:"(inches not entered)"}`:`${original.primary} ${original.unit}`):`${original.value} ${original.unit}`):"Original entry not retained"}</dd></div>;})}</dl></>:<p className="panel-note">Original-entry storage is unavailable on this deployment. Profile saves keep canonical measurements; original text and units cannot yet be retained.</p>}
        </details>);
  return (
    <main className={`science-page profile-workspace space-y-5${focusedSection?' has-focus':''}`}>
      <header className="science-heading profile-heading">
        {focusedSection&&<a className="profile-back text-link" href={focusedSection==='profile-personal'&&editingProfile?'#profile-personal':'#'}><ArrowLeft size={18} aria-hidden="true"/>{focusedSection==='profile-personal'&&editingProfile?'Personal profile':'Your Bloom'}</a>}
        <p className="eyebrow">YOUR BLOOM</p><h1 ref={profileHeading} tabIndex={-1}>{focusedSection==='profile-personal'&&editingProfile?'Edit profile':selectedSection?.title??'Make Bloom yours.'}</h1>
        {!(focusedSection==='profile-personal'&&editingProfile)&&<p>{focusedSection==='profile-personal'?'Help Bloom tailor your experience.':selectedSection?.description??'Your preferences, information and choices.'}</p>}
      </header>
      <div className="profile-landing" hidden={!!focusedSection}>
        <section hidden={!!focusedSection} className="profile-identity" aria-label="Your account"><div><h2>{user?.username??'Your account'}</h2><p>{settings.mode==='athlete'?'Athlete':'Everyday'} workspace</p></div><a href="#nutrition-profile" className="profile-edit-link">Edit profile</a></section>
        <nav aria-label="Profile settings" className="profile-groups">{Array.from(new Set(profileSections.map(row=>row.group))).map(group=><section key={group} aria-label={group}><h2>{group}</h2><div className="profile-link-list">{profileSections.filter(row=>row.group===group).map(row=>{const Icon=icons[row.icon];return <a key={row.id} className="profile-link-row" aria-current={focusedSection===row.id?'location':undefined} href={'#'+row.anchor}><Icon size={22} aria-hidden="true"/><span><strong>{row.title}</strong><small>{row.description}</small></span><ChevronRight size={18} aria-hidden="true"/></a>;})}{group==='Your information'&&<Link className="profile-link-row" href="/biology/reports"><Link2 size={22} aria-hidden="true"/><span><strong>Biological reports</strong><small>Bloodwork, microbiome and genetics</small></span><ChevronRight size={18} aria-hidden="true"/></Link>}</div></section>)}</nav>
      </div>
      <section hidden={!focusedSection} className="bloom-panel profile-settings-list profile-focused" aria-label={selectedSection?.title??'Profile editor'}>
      <details id="profile-personal" hidden={focusedSection!=='profile-personal'} open={focusedSection==='profile-personal'} className="profile-section workspace-disclosure"><summary><strong role="heading" aria-level={2}>Personal profile</strong></summary><div className="space-y-4 pt-4">
      {!editingProfile&&<>{profile.isError||!revisionValid?<div role="alert" className="bloom-panel"><p>Profile could not load. Saved values are unavailable.</p><Button type="button" onClick={()=>profile.refetch()}>Retry</Button></div>:!currentProfile||loadingUnits?<p role="status">Loading saved profile…</p>:<>{save.isSuccess&&!dirty&&<p role="status">Profile saved.</p>}<ProfileSummary source={profile.data} units={units} dirty={dirty} sourceDetails={originalEntryDetails} onEdit={()=>{setEditingProfile(true);window.location.hash='nutrition-profile';requestAnimationFrame(()=>profileHeading.current?.focus({preventScroll:true}));}}/></>}</>}
      <div hidden={!editingProfile} className="profile-edit-stage">
      <form
        id="nutrition-profile" className="bloom-panel profile-editor space-y-4"
        onFocusCapture={event=>{const field=event.target;if(!(field instanceof HTMLElement)||!field.matches('input,select,textarea,summary,button,a')||field.closest('.profile-edit-return'))return;const dock=event.currentTarget.querySelector<HTMLElement>('.profile-edit-return');if(!dock||getComputedStyle(dock).position!=='fixed')return;const box=field.getBoundingClientRect();if(box.bottom>dock.getBoundingClientRect().top-16||box.top<88)field.scrollIntoView({block:'center'});}}
        onSubmit={(e) => {
          e.preventDefault();
          if(!currentProfile||sourceChanged||save.isPending||incomplete||savingUnits||loadingUnits||profile.isLoading||profile.isError)return;
          save.mutate();
        }}
      >
        <fieldset disabled={save.isPending||loadingUnits||profile.isLoading} onChangeCapture={()=>setDirty(true)} className="space-y-4">
        <legend className="sr-only">Nutrition profile fields</legend>
        <h2>Nutrition profile</h2>

        {!revisionValid&&<p role="alert">Saved profile revision could not be verified. <Button type="button" variant="outline" onClick={()=>profile.refetch()}>Reload profile</Button></p>}
        {dirty&&!currentProfile&&!profile.isError&&revisionValid&&<p role="status">Checking current saved profile before saving…</p>}
        {sourceChanged&&<div role="alert" className="space-y-2"><p>Saved profile changed while you were editing. Your draft is still here. Load the latest saved profile to review before saving; this replaces your unsaved fields.</p><Button type="button" variant="outline" disabled={!currentProfile} onClick={()=>{lastHydratedProfile.current=null;setDirty(false);}}>Load latest saved profile</Button></div>}
        {profile.isLoading ? (
          <p>Loading profile…</p>
        ) : profile.isError ? (
          <p role="alert">
            Profile could not load.{" "}
            <Button type="button" onClick={() => profile.refetch()}>
              Retry
            </Button>
          </p>
        ) : (
          <>
            <div className="profile-basics-grid"><label className="block">Birth year
              <input className="bloom-input w-full" type="number" aria-label="Birth year" min={new Date().getUTCFullYear()-120} max={new Date().getUTCFullYear()} step="1" value={form.birthYear} disabled={!profile.data?.birthYearSupported} onChange={e=>setForm({...form,birthYear:e.target.value})}/>
              <span className="panel-note">Calendar-year age for historical results; your birthday isn’t collected.</span>
            </label>
            <label className="block">
              Sex for reference ranges
              <select
                className="bloom-input"
                aria-label="Sex used for reference ranges and energy equation"
                value={form.sex}
                onChange={(e) => setForm({ ...form, sex: e.target.value })}
              >
                <option value="">Not specified</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </label>
            <label hidden={!!form.birthYear} className="block">Age
              <input className="bloom-input w-full" type="number" aria-label="Age" min="1" max="120" readOnly={!!form.birthYear} value={form.birthYear?(ageInYear(Number(form.birthYear),new Date().getUTCFullYear())??''):form.age} onChange={e=>setForm({...form,age:e.target.value})}/>
            </label>

            <div className="space-y-2"><span className="font-medium">Height ({heightEntry.unit==="ft-in"?"feet + inches":heightEntry.unit})</span>
              <div className="flex gap-2">
                <input aria-label={heightEntry.unit==="ft-in"?"Height feet":"Height"} className="bloom-input w-full"
                  inputMode="decimal" value={heightEntry.primary}
                  onChange={e=>{setEntryError("");setHeightEntry({unit:heightEntry.unit,primary:e.target.value,inches:heightEntry.inches});}}/>
                {heightEntry.unit==="ft-in"&&<input aria-label="Height inches" className="bloom-input w-full"
                  inputMode="decimal" value={heightEntry.inches}
                  onChange={e=>{setEntryError("");setHeightEntry({unit:heightEntry.unit,primary:heightEntry.primary,inches:e.target.value});}}/>}
              </div>
            </div>
            <div className="space-y-2"><span className="font-medium">Body weight ({massEntry.unit})</span>
              <input aria-label="Body weight" className="bloom-input w-full" inputMode="decimal"
                value={massEntry.value} onChange={e=>{setEntryError("");setMassEntry({unit:massEntry.unit,value:e.target.value});}}/>
            </div>
            {(incomplete||entryError)&&<p role="alert">{entryError || "Finish the height and weight entries, or clear them before saving."}</p>}
            <label className="block">
              Activity level
              <select
                aria-label="Activity level"
                className="bloom-input"
                value={form.activityLevel}
                onChange={(e) =>
                  setForm({ ...form, activityLevel: e.target.value })
                }
              >
                <option value="" disabled>Not provided</option>
                {form.activityLevel&&!["sedentary","light","moderate","active","very_active"].includes(form.activityLevel)&&<option value={form.activityLevel}>Unsupported saved value</option>}
                {[
                  "sedentary",
                  "light",
                  "moderate",
                  "active",
                  "very_active",
                ].map((v) => (
                  <option key={v} value={v}>
                    {v.replace("_", " ")}
                  </option>
                ))}
              </select>
            </label>
            </div><p className="panel-note">These values support reference ranges and estimates, not measured metabolism.</p>
        {originalEntryDetails}
            <details><summary className="min-h-11">How estimates are used</summary><p className="panel-note">Complete adult Profile fields support formula estimates. Otherwise, the journal shows labelled example references. Sex is also used by supported energy equations.</p></details>
          </>
        )}

        {save.isError && <p role="alert">{save.error.message}</p>}
        </fieldset>
      <div className="profile-edit-return"><Button type="submit" aria-busy={save.isPending} className="min-h-11 h-auto whitespace-normal" disabled={!currentProfile||sourceChanged||save.isPending||incomplete||savingUnits||loadingUnits}>{save.isPending?'Saving…':'Save changes'}</Button><Button type="button" variant="outline" className="min-h-11 h-auto whitespace-normal" disabled={save.isPending} onClick={()=>{window.location.hash='profile-personal';}}>Back to profile</Button></div>{dirty&&<Button type="button" variant="ghost" className="min-h-11" disabled={save.isPending} onClick={()=>setDiscardProfile(true)}>Discard changes</Button>}
      </form>
      </div>
      <AlertDialog open={discardProfile} onOpenChange={setDiscardProfile}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Discard profile changes?</AlertDialogTitle><AlertDialogDescription>Return to your latest saved profile. Nothing else will change.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Keep editing</AlertDialogCancel><AlertDialogAction disabled={save.isPending||!currentProfile} onClick={()=>{lastHydratedProfile.current=null;setDirty(false);setDiscardProfile(false);save.reset();window.location.hash='profile-personal';}}>Discard changes</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
      </div></details>
      <details id="profile-account" hidden={focusedSection!=='profile-account'} open={focusedSection==='profile-account'} className="profile-section workspace-disclosure"><summary>Account</summary><div className="space-y-4 pt-4"><p>Signed in as {user?.username}</p>
<div className="flex flex-wrap gap-3">
        <Link className="text-link" href="/meal-planner">
          Meal planner
        </Link>
        <Link className="text-link" href="/progress">
          Recorded progress
        </Link>

        <Button variant="outline" disabled={signOut.isPending} onClick={() => signOut.mutate()}>
          {signOut.isPending ? "Logging out…" : "Log out"}
        </Button>
        {signOut.error && <p role="alert" className="panel-note">Sign-out could not be confirmed. Try again.</p>}
      </div>

      <ExperimentalSettings/>
      </div></details>
      <details id="profile-appearance" hidden={focusedSection!=='profile-appearance'} open={focusedSection==='profile-appearance'} className="profile-section workspace-disclosure"><summary>Appearance & mode</summary><div className="space-y-4"><h2>Your workspace</h2><ExperienceModeToggle disabled={dirty||save.isPending}/>{dirty&&<p className="panel-note">Finish your profile edit before switching workspace. <a className="text-link inline-flex min-h-11 items-center" href="#nutrition-profile">Return to profile</a></p>}{onToggleDarkMode&&<Button variant="outline" className="min-h-11" onClick={onToggleDarkMode}>{isDarkMode?'Use light theme':'Use dark theme'}</Button>}</div></details>
      <details hidden={focusedSection!=='profile-display-units'} open={focusedSection==='profile-display-units'} className="profile-section workspace-disclosure" id="profile-display-units"><summary><strong role="heading" aria-level={2}>Units & preferences</strong><span>Display units and food preferences</span></summary><div className="pt-4">            <fieldset className="space-y-3" id="measurement-units">
              <legend className="font-medium">Measurement units</legend>
              <p className="panel-note">Choose units independently. Saved profile measurements remain in canonical centimetres and kilograms; laboratory source units are not changed.</p>
              <p className="panel-note" data-testid="unit-suggestion">{unitSuggestion.region?`Starting suggestions use your saved food browsing region (${unitSuggestion.region}), which does not establish residence.`:unitSuggestion.locale?`Starting suggestions use browser language ${unitSuggestion.locale}, which does not establish where you live.`:"Browser region is unavailable; metric starting suggestions are provided."} Your saved choices are kept. Change any unit independently.</p>
              <div className="grid grid-cols-2 gap-3">
                {([
                  ["height","Height",["cm","m","ft-in"]],
                  ["bodyWeight","Body weight",["kg","lb"]],
                  ["circumference","Circumference",["cm","in"]],
                  ["hydration","Hydration",["mL","L","US-fl-oz"]],
                  ["temperature","Temperature",["C","F"]],
                  ["energy","Energy",["kcal","kJ"]],
                  ["foodWeight","Food weight",["g","oz"]],
                ] as const).map(([key,label,options])=><label className="block" key={key}>{label}
                  <select className="bloom-input w-full" aria-label={`${label} unit`} disabled={savingUnits||loadingUnits||!settingsReady} value={selectedUnits[key]} onChange={e=>changeDisplayUnit(key,e.target.value)}>
                    {options.map(option=><option key={option} value={option}>{preferenceUnitLabel(option)}</option>)}
                  </select>
                  <span className="text-xs text-muted-foreground">Suggested: {preferenceUnitLabel(unitSuggestion.units[key])}</span>
                </label>)}
              </div>
              <p className="panel-note">Unit preferences save automatically here. Completed measurement drafts convert after a successful save; unfinished drafts keep their labelled entry units.</p>
              {savingUnits&&<p role="status">Saving preferences…</p>}
              {unitsError&&<p role="alert">Saved preferences could not be checked or updated: {unitsError}</p>}
            </fieldset>
            </div></details>
      <details id="profile-food" hidden={focusedSection!=='profile-food'} open={focusedSection==='profile-food'} className="profile-section workspace-disclosure"><summary>Food preferences</summary><div><section id="food-preferences" className="profile-preference-section"><DietaryPreferenceSummary /><MicrobiomeFoodPreferences key={user?.id}/></section></div></details>

      <details id="health-profile" hidden={focusedSection!=='health-profile'} open={focusedSection==='health-profile'} className="profile-section workspace-disclosure"><summary><strong role="heading" aria-level={2}>Health Profile</strong><span>Medical conditions & health concerns</span></summary><div className="pt-4">{user&&<ConditionSelector key={user.id} actor={user.id} onSaved={invalidatePlanningInputs}/>}</div></details>
      <details id="connections" hidden={focusedSection!=='connections'} open={focusedSection==='connections'} className="profile-section workspace-disclosure"><summary><strong role="heading" aria-level={2}>Connected data</strong><span>Device availability and stored source records</span></summary><div className="pt-4"><ConnectionsOverview/></div></details>
      <details className="profile-section workspace-disclosure" id="privacy" hidden={focusedSection!=='privacy'} open={focusedSection==='privacy'} onToggle={e=>{if(e.target===e.currentTarget&&!e.currentTarget.open)e.currentTarget.querySelectorAll<HTMLDetailsElement>('details[open]').forEach(details=>details.open=false);}}><summary><strong role="heading" aria-level={2}>Privacy & export</strong><span>Review exports and account deletion</span></summary><div className="space-y-3 pt-4">
        <h2>Manage your account records</h2>
        <p>Download account records here. Separate deletion controls for training and biology remain available below.</p>
        <Link href="/biology/reports" className="text-link inline-flex min-h-11 items-center">Manage biological reports</Link>
        <AccountDataExport/><AccountErasure/><p className="panel-note">Backup, operational-log and vendor retention/removal remain separate from active account deletion and require operator/provider handling.</p>
      </div></details>
      <details id="advanced-settings" hidden={focusedSection!=='advanced-settings'} open={focusedSection==='advanced-settings'} className="profile-section workspace-disclosure"><summary><strong role="heading" aria-level={2}>Advanced</strong><span>Optional setup, training and authorized tools</span></summary><div className="space-y-4 pt-4">
      <details className="bloom-panel profile-section workspace-disclosure"><summary><strong role="heading" aria-level={2}>Food browsing & setup</strong><span>Region and optional Everyday setup</span></summary><div className="space-y-4 pt-4"><FoodRegionSettings/><section className="space-y-3"><h2>Your data & choices</h2><p>Review the privacy and export controls below, or revisit optional Everyday setup.</p><Button variant="outline" onClick={()=>patch({onboarding:{status:"not-started"},mode:"everyday"})}>Revisit Everyday setup</Button><img src="/brand/bloom-icon-monochrome.svg" width={32} height={32} alt="" /></section>
      </div></details>
      <details className="bloom-panel profile-section workspace-disclosure"><summary><strong role="heading" aria-level={2}>Training data controls</strong><span>Export or remove experience records</span></summary><div className="pt-4"><ExperienceDataControls/></div></details>
      </div></details>
      <details id="profile-about" hidden={focusedSection!=='profile-about'} open={focusedSection==='profile-about'} className="profile-section workspace-disclosure"><summary>About Bloom</summary><div><ReleaseElements/></div></details>
      </section>
    </main>
  );
}
