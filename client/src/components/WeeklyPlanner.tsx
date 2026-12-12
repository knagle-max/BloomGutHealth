import {useQuickLogSession} from '@/lib/quick-log-session';
import RecipePortionEntry from './RecipePortionEntry';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from './ui/dialog';
import PlanningShoppingList from "./PlanningShoppingList";
import type {ShoppingCollected,ManualShoppingItem} from "@shared/planning-shopping";
import {accountContextGuard} from "@/lib/request-actor";
import "@/styles/weekly-planner-editorial.css";
import {plannedMealReviewHref,planningDayDate,plannedPreparationServings} from "@shared/weekly-planner";
import{MicrobiomeFoodReason,useMicrobiomeFoodSetting}from'./MicrobiomeFoodPreferences';
import {quantityFromCanonical,quantityToCanonical} from "@shared/display-units";
import { recipeDisplayName } from "@/lib/recipe-display";
import { useExperience } from "@/lib/experience";
import { energyAmount, foodMass, nutrientDisplay } from "@shared/nutrition-display";
import { recipePreparation } from "@shared/recipe-preparation";
import MetaboliteResearch from "./MetaboliteResearch";
import { useEffect,useState,useRef } from "react";
import { Link,useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import type {
  PlannedMeal,
  WeeklyPlan,
  WeeklyRequest,
  PlanningRecipe,
} from "@shared/weekly-planner";
import type { PrecisionRecord } from "@shared/precision-nutrition";
const defaults: WeeklyRequest = {
  name: "My weekly plan",
  days: 7,
  householdServings: 1,
  targets: {
    calories: 2200,
    protein: 100,
    fiber: 30,
    fiberMaximum: 45,
    sodium: 2300,
    saturatedFat: 20,
  },
  customRecipes: [],
  nutrientTargets: {},
  locked: {},
};
const targetFields = [
  ["calories", "Energy (kcal)", 1200, 4500],
  ["protein", "Protein minimum (g)", 40, 250],
  ["fiber", "Fiber minimum (g)", 10, 60],
  ["fiberMaximum", "Fiber maximum (g)", 15, 80],
  ["sodium", "Sodium maximum (mg)", 1000, 4000],
  ["saturatedFat", "Saturated fat maximum (g)", 5, 40],
] as const;
const rounded = (v: number | null | undefined) =>
  v == null ? "Unavailable" : Math.round(v * 10) / 10;
export default function WeeklyPlanner({onEditPreferences}:{onEditPreferences?:()=>void}) {
  const { settings } = useExperience();
  const session=useQuickLogSession(),[,navigate]=useLocation();
  const [batchEntry,setBatchEntry]=useState<{owner:string;meal:PlannedMeal;yield:number}|null>(null),[batchError,setBatchError]=useState('');
  const foodSetting=useMicrobiomeFoodSetting();
  const actor=useRef(foodSetting.user?.id);actor.current=foodSetting.user?.id;
  const live=useRef(true);useEffect(()=>{live.current=true;return()=>{live.current=false;};},[]);
  const ownedRequest=async(method:string,path:string,body?:unknown,headers?:Record<string,string>,expectedOwner?:string)=>{const owner=expectedOwner??actor.current;if(!owner||owner!==actor.current)throw Error('Sign in before planning in this account.');const guard=accountContextGuard(owner);const response=await apiRequest(method,path,body,headers);const value=await response.json();guard();if(!live.current||actor.current!==owner)throw Error('The account changed. Reopen planning.');return value;};
  const [formOwner,setFormOwner]=useState(foodSetting.user?.id);
  const ownedMutation=async(method:string,path:string,body:unknown,headers?:Record<string,string>)=>{if(formOwner!==actor.current)throw Error('Reopen planning in the current account.');const owner=actor.current;const value=await ownedRequest(method,path,body,headers);return{owner,value};};
  const units = settings.displayUnits;
  const [request, setRequest] = useState<WeeklyRequest>(defaults);
  const [display, setDisplay] = useState<WeeklyPlan | null>(null);
  const [message, setMessage] = useState("");
  const [collected,setCollected]=useState<ShoppingCollected>({});
  const [shoppingOpen,setShoppingOpen]=useState(false);
  const [manualShopping,setManualShopping]=useState<ManualShoppingItem[]>([]);
  const [settingsOpen,setSettingsOpen]=useState(true),[selectedDay,setSelectedDay]=useState(1);
  const settingsChanged=!!display&&JSON.stringify(request)!==JSON.stringify(display.request);
  const activeDay=display?.days.find(d=>d.day===selectedDay)??display?.days[0];
  const dayLabel=(day:number,short=false)=>{const date=planningDayDate(display?.request.startDate,day);return date?new Intl.DateTimeFormat(undefined,{weekday:short?'short':'long',day:'numeric',month:short?undefined:'short',timeZone:'UTC'}).format(new Date(date+'T00:00:00Z')):`Day ${day}`;};
  const historicalOutput = (display as (WeeklyPlan & {historicalOutput?:{withheld:boolean;recordedMeals:number}}) | null)?.historicalOutput;
  const [historicalSavedAt, setHistoricalSavedAt] = useState<string | null>(null);
  useEffect(()=>{
    if(!display||historicalSavedAt)return;
    const proof=display.inputGuard?.microbiomeFood,data=foodSetting.query.data;
    if(proof&&(foodSetting.query.fetchStatus!=='idle'||foodSetting.query.isError||foodSetting.query.isStale||!data||proof.settingRevision!==data.revision||proof.reportId!==(data.control.enabled?data.source?.id||null:null)||proof.reportRevision!==(data.control.enabled?data.source?.revision||null:null))||!proof&&data?.control.enabled&&data.source){setDisplay(null);setMessage('Report food preferences or source changed. Rebuild and review the plan before saving.');}
  },[display,historicalSavedAt,foodSetting.query.data,foodSetting.query.fetchStatus,foodSetting.query.isError,foodSetting.query.isStale]);
  const [aiConsent, setAIConsent] = useState(false),
    [recipeRequest, setRecipeRequest] = useState("");
  const saved = useQuery<PrecisionRecord[]>({
    queryKey: ["/api/precision/weekly-plans",foodSetting.user?.id],enabled:!!foodSetting.user,queryFn:()=>ownedRequest("GET","/api/precision/weekly-plans",undefined,undefined,foodSetting.user?.id),
  });
  const menu = useQuery<{
    recipes: PlanningRecipe[];
    unknownAllergies: string[];
  }>({ queryKey: ["/api/precision/planning-recipes",foodSetting.user?.id],enabled:!!foodSetting.user,queryFn:()=>ownedRequest("GET","/api/precision/planning-recipes",undefined,undefined,foodSetting.user?.id) });
  const providers = useQuery<any>({ queryKey: ["/api/analysis/status"] });
  const build = useMutation({
    mutationFn: (r:WeeklyRequest)=>ownedMutation("POST","/api/precision/weekly-plans/preview",r),
    onSuccess: ({owner,value}) => {
      if(!live.current||actor.current!==owner)return;const p=value as WeeklyPlan;
      setHistoricalSavedAt(null);
      setSettingsOpen(false);
      setShoppingOpen(false);
      setDisplay(p);
      setRequest(p.request);
      setMessage(
        "",
      );
    },
  });
  const save = useMutation({
    mutationFn:()=>ownedMutation("POST","/api/precision/weekly-plans/save",display!.request,display!.inputGuard?.microbiomeFood?{'X-Bloom-Plan-Food-Source':JSON.stringify(display!.inputGuard.microbiomeFood),'X-Bloom-Plan-Actor':actor.current!}:undefined),
    onSuccess: ({owner}) => {
      if(!live.current||actor.current!==owner)return;
      setMessage(
        "Plan saved.",
      );
      queryClient.invalidateQueries({
        queryKey: ["/api/precision/weekly-plans"],
      });
      queryClient.invalidateQueries({ queryKey: ["/api/precision"] });
    },
  });
  const ideas = useMutation({
    mutationFn:()=>ownedMutation("POST","/api/precision/recipe-ideas",{aiConsent,instruction:recipeRequest}),
    onSuccess: ({owner,value:r}) => {
      if(!live.current||actor.current!==owner)return;
      setRequest((current) => ({
        ...current,
        customRecipes: r.recipes,
        locked: {},
      }));
      setMessage(r.note + " Generate a new weekly plan to include them.");
    },
  });
  useEffect(()=>{setFormOwner(foodSetting.user?.id);setBatchEntry(null);setBatchError('');setCollected({});setManualShopping([]);setShoppingOpen(false);setDisplay(null);setRequest(defaults);setHistoricalSavedAt(null);setSettingsOpen(true);setSelectedDay(1);setMessage('');setAIConsent(false);setRecipeRequest('');build.reset();save.reset();ideas.reset();},[foodSetting.user?.id]);
  const busy = build.isPending || save.isPending || ideas.isPending;
  function swap(day: number, slot: string, recipeId: string, portion: number, yieldChoice?:string) {
    if (!display) return;
    const locked: WeeklyRequest["locked"] = {};
    for (const d of display.days)
      for (const m of d.meals)
        locked[`d${d.day - 1}-${m.slot}`] = {
          recipeId: m.recipeId,
          portion: m.portion,
        };
    locked[`d${day - 1}-${slot}`] = { recipeId, portion };
    let preparationServings=display.request.preparationServings;
    if(yieldChoice!==undefined){preparationServings={...preparationServings};const key=`d${day-1}-${slot}`;if(yieldChoice==='')delete preparationServings[key];else preparationServings[key]=Number(yieldChoice);}
    build.mutate({ ...display.request, ...(preparationServings?{preparationServings}:{}),locked });
  }
  if(formOwner!==foodSetting.user?.id)return <section role="status">Checking the current account…</section>;
  return (
    <section className="weekly-planner space-y-5 [&_button]:max-w-full [&_button]:whitespace-normal [&_button]:h-auto" aria-labelledby="weekly-title">
      <div className="weekly-plan-toolbar"><h2 id="weekly-title">{display?.name??"Plan your week"}</h2><Button type="button" variant="ghost" aria-expanded={settingsOpen} aria-controls="weekly-plan-settings" onClick={()=>setSettingsOpen(value=>!value)}>Plan settings</Button></div>
      {message&&<p role="status">{message}</p>}
      <details id="weekly-plan-settings" className="weekly-plan-settings" open={settingsOpen} onToggle={event=>{if(event.target===event.currentTarget)setSettingsOpen(event.currentTarget.open);}}><summary>Plan settings</summary><div className="space-y-4">
        <p>
          Use your saved preferences and review the targets for this plan.
        </p>
        <Link href="/precision" className="text-link">
          Set up genetics, bloodwork, allergies & health context →
        </Link>
        {onEditPreferences&&<Button type="button" variant="outline" onClick={onEditPreferences}>Food preferences</Button>}
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            setMessage("");
            build.mutate({ ...request,...(request.preparationServings?{preparationServings:Object.fromEntries(Object.entries(request.preparationServings).filter(([key])=>Number(key[1])<request.days))}:{}), locked: {} });
          }}
        ><fieldset disabled={busy} className="space-y-4 min-w-0">
          <legend className="sr-only">Plan configuration</legend>
          <label className="block">Start date (optional)<input type="date" className="bloom-input w-full" value={request.startDate??''} onChange={event=>{const {startDate,...rest}=request;setRequest(event.target.value?{...rest,startDate:event.target.value}:rest);}}/></label>
          <label className="block">
            Plan name
            <input
              className="bloom-input w-full"
              value={request.name}
              maxLength={100}
              required
              onChange={(e) => setRequest({ ...request, name: e.target.value })}
            />
          </label>
          <p className="panel-note">
            Starting values are editable examples, not calculated personal
            requirements. Confirm suitable targets with your nutrition
            professional where needed. Automated planning currently requires a
            reviewed adult profile and does not provide condition-specific diets
            or medication interaction screening.
          </p>
          <p className="panel-note">Energy entry, plan estimates and shopping quantities use your saved display units. Other targets use the nutrient units shown.</p>
          <div className="precision-grid">
            {targetFields.map(([key, label, min, max]) => (
              <label className="block" key={key}>
                {key === "calories" ? `Energy (${settings.displayUnits.energy})` : label}
                <input
                  type="number"
                  className="bloom-input w-full"
                  required
                  step="any"
                  min={key === "calories" ? quantityFromCanonical("energy", min, settings.displayUnits.energy) : min}
                  max={key === "calories" ? quantityFromCanonical("energy", max, settings.displayUnits.energy) : max}
                  value={key === "calories" ? quantityFromCanonical("energy", request.targets[key], settings.displayUnits.energy) : request.targets[key]}
                  onChange={(e) =>
                    setRequest({
                      ...request,
                      targets: {
                        ...request.targets,
                        [key]: key === "calories" ? quantityToCanonical("energy", Number(e.target.value), settings.displayUnits.energy) : Number(e.target.value),
                      },
                    })
                  }
                />
              </label>
            ))}
          </div>
          <details>
            <summary>Additional nutrient targets (optional)</summary>
            <p className="panel-note">
              Set only requirements relevant to your plan. These are
              user-entered constraints; the app does not derive personal
              micronutrient requirements from genetics.
            </p>
            {[
              ["vitamin_b12_ug", "Vitamin B12 (µg)"],
              ["vitamin_d_ug", "Vitamin D (µg)"],
              ["calcium_mg", "Calcium (mg)"],
              ["iron_mg", "Iron (mg)"],
              ["folate_ug", "Folate (µg)"],
              ["magnesium_mg", "Magnesium (mg)"],
              ["potassium_mg", "Potassium (mg)"],
            ].map(([key, label]) => (
              <label className="block" key={key}>
                {label} minimum
                <input
                  type="number"
                  className="bloom-input w-full"
                  min={0}
                  max={100000}
                  value={request.nutrientTargets[key]?.min ?? ""}
                  placeholder="Not constrained"
                  onChange={(e) => {
                    const nutrientTargets = { ...request.nutrientTargets };
                    if (e.target.value === "") delete nutrientTargets[key];
                    else
                      nutrientTargets[key] = {
                        min: Number(e.target.value),
                        max: null,
                      };
                    setRequest({ ...request, nutrientTargets });
                  }}
                />
              </label>
            ))}
          </details>
          <div className="precision-grid">
            <label>
              Days
              <input
                type="number"
                className="bloom-input w-full"
                min={1}
                max={7}
                required
                value={request.days}
                onChange={(e) =>
                  setRequest({ ...request, days: Number(e.target.value) })
                }
              />
            </label>
            <label>
              Household servings
              <input
                type="number"
                className="bloom-input w-full"
                min={1}
                max={8}
                required
                value={request.householdServings}
                onChange={(e) =>
                  setRequest({
                    ...request,
                    householdServings: Number(e.target.value),
                  })
                }
              />
            </label>
          </div>
          <Button disabled={busy}>
            {build.isPending ? "Balancing meals…" : "Generate a weekly plan"}
          </Button>
        </fieldset></form>
        {providers.data?.ai?.features?.recipeGeneration && <>
        <details>
          <summary>Optional AI recipe ideas</summary>
          <p>
            Generate new ingredient combinations from the sourced catalogue.
            Nutrition and safety checks remain enforced by the planner.
          </p>
          <label className="block">
            What would you like?
            <input
              className="bloom-input w-full"
              maxLength={500}
              value={recipeRequest}
              onChange={(e) => setRecipeRequest(e.target.value)}
              placeholder="Warm breakfasts and simple soups"
            />
          </label>
          <label className="block">
            <input
              type="checkbox"
              checked={aiConsent}
              onChange={(e) => setAIConsent(e.target.checked)}
            />{" "}
            Send my food preferences, allergy exclusions and recipe request to
            the configured AI provider. Genetic calls and blood results are not
            sent.
          </label>
          <Button
            variant="outline"
            disabled={busy || !aiConsent || !providers.data?.ai.configured}
            onClick={() => ideas.mutate()}
          >
            {ideas.isPending
              ? "Creating recipe ideas…"
              : "Generate additional recipe ideas"}
          </Button>
          {!providers.data?.ai.configured && (
            <p className="panel-note">
              Requires a configured AI provider key and model. Structured
              recipes work without it.
            </p>
          )}
          {ideas.isError && <p role="alert">{ideas.error.message}</p>}
          {request.customRecipes.length > 0 && (
            <p>
              {request.customRecipes.length} additional combinations ready for
              your next plan.
            </p>
          )}
        </details>
        </>}
        {providers.data && (
          <details>
            <summary>Analysis connections</summary>
            <ul className="list-disc pl-5">
              <li>
                AI parsing and prioritization:{" "}
                {providers.data.ai.configured
                  ? "configured; live provider response not verified"
                  : "not configured"}
              </li>
              <li>
                Live nutrition lookup:{" "}
                {providers.data.nutrition.liveLookupConfigured
                  ? "configured"
                  : "not configured"}
                . Sourced offline planning catalogue is available.
              </li>
              <li>
                Microbial flux simulation: not implemented. The network supplies
                cited mechanisms.
              </li>
            </ul>
          </details>
        )}
        {providers.isError && (
          <p role="alert">Provider status could not load.</p>
        )}
        {(build.isError || save.isError) && (
          <p role="alert">{build.error?.message || save.error?.message}</p>
        )}
      </div></details>
      {(build.isError||save.isError)&&!settingsOpen&&<p role="alert">{build.error?.message||save.error?.message}</p>}
      {settingsChanged&&<p role="status">Settings changed. Rebuild the plan before saving.</p>}

      {display && (
        shoppingOpen?<PlanningShoppingList key={foodSetting.user?.id} items={display.shoppingList} collected={collected} onCollected={setCollected} manual={manualShopping} onManual={setManualShopping} onBack={()=>{setShoppingOpen(false);requestAnimationFrame(()=>document.getElementById('weekly-shop-open')?.focus());}}/>:<>
          <section className="weekly-plan-status space-y-3">
            <h3 className="sr-only">Plan status</h3>
            <p className="panel-note">Record actual portions in Food.</p>
            {historicalSavedAt && <div role="note" className="panel-note">
              <p>Saved snapshot · {new Date(historicalSavedAt).toLocaleDateString()}</p>
              <p>{historicalOutput?.withheld ? `${historicalOutput.recordedMeals} historical meal suggestions are withheld. Original targets and recorded context remain available; rebuild to review current choices.` : "Saved estimates only. Rebuild to check current health context, preferences and sources before using this plan."}</p>
              <Button variant="outline" disabled={busy} onClick={() => build.mutate(display.request)}>Rebuild with current inputs</Button>
            </div>}
            {!historicalSavedAt&&<p role="status">
              {display.status === "feasible"
                ? "Your selected nutrient targets are met."
                : display.status === "blocked"
                  ? "Your profile needs review before automated planning."
                  : "Some targets could not be met. Restrictions were preserved."}
            </p>}
            {display.blocks.map((b) => (
              <p key={b}>{b}</p>
            ))}
            <Button variant="outline"
              disabled={busy || settingsChanged || !!historicalSavedAt || !display.checksPassed}
              onClick={() => save.mutate()}
            >
              {save.isPending ? "Saving…" : "Save plan"}
            </Button>
          </section>
          {display.shoppingList.length>0&&<Button id="weekly-shop-open" variant="outline" onClick={()=>{setSettingsOpen(false);setShoppingOpen(true);}}>Shopping list · {display.shoppingList.length} ingredients</Button>}
          {display.days.length>0&&<nav className="weekly-day-picker" aria-label="Planned days">{Array.from({length:display.request.days},(_,i)=>i+1).map(day=>{const available=display.days.some(d=>d.day===day);return <button type="button" key={day} disabled={!available} aria-label={`${dayLabel(day)} · ${available?'Planned':'Unavailable'}`} aria-pressed={activeDay?.day===day} onClick={()=>setSelectedDay(day)}><span>{dayLabel(day,true)}</span><small>{available?'Planned':'Unavailable'}</small></button>;})}</nav>}
          {display.days.filter(d=>d.day===activeDay?.day).map((d) => (
            <details
              className="weekly-day-canvas space-y-4"
              key={d.day}
              open
            >
              <summary className="weekly-day-heading"><span>{dayLabel(d.day)}</span><small>{d.meals.length} planned meals{d.checks.some(c=>!c.passed)?' · Review targets':''}</small></summary>
              {d.microbiomeFood&&<MicrobiomeFoodReason trace={d.microbiomeFood}/>}

              {d.meals.map((m) => (
                <article
                  className="weekly-plan-meal rounded-xl border p-4 space-y-3 min-w-0"
                  key={m.slot}
                >
                  <p className="eyebrow">{m.slot}</p>
                  <h3>{recipeDisplayName(m.recipe.name)}</h3>
                  <p>
                    {energyAmount(m.nutrients.calories, units.energy)} {units.energy} ·{" "}
                    {rounded(m.nutrients.protein_g)} g protein · {m.portion} ×
                    base portion
                  </p>
                  {plannedMealReviewHref(m)?<Link className="hero-button inline-flex min-h-11 items-center" href={plannedMealReviewHref(m)!}>Review actual portion</Link>:<p role="status">Review unavailable. Check the planned ingredient amounts.</p>}
                  <Button type="button" variant="ghost" disabled={busy||settingsChanged||!foodSetting.user} onClick={()=>{if(foodSetting.user){setBatchError('');setBatchEntry({owner:foodSetting.user.id,meal:m,yield:plannedPreparationServings(display.request,d.day,m)});}}}>From a batch</Button>
                  <details className="weekly-meal-details"><summary>Meal details</summary><div className="space-y-3">
                  <p>{plannedPreparationServings(display.request,d.day,m)} planned standard portions · your intended portion {m.portion} ×</p>
                  <details>
                    <summary>Preparation, recipe & evidence</summary>
                    <ul className="list-disc pl-5">
                      {m.recipe.ingredients.map((i) => (
                        <li key={i.name}>
                          {foodMass(i.grams==null?null:i.grams * plannedPreparationServings(display.request,d.day,m), units.foodWeight)} {i.name}
                        </li>
                      ))}
                    </ul>
                    <ol className="list-decimal pl-5">
                      {[
                        ...recipePreparation(m.recipe).instructions,
                        ...m.recipe.steps,
                      ].map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ol>
                    <p className="panel-note">
                      Planned amounts match each food’s named preparation. Raw and cooked weights are not interchangeable. Confirm the actual batch and portion when logging; cooking times and yields can vary.
                    </p>
                    <a
                      className="text-link"
                      href={recipePreparation(m.recipe).source}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Cooking safety
                    </a>
                  </details>
                  <details>
                    <summary>
                      Why this meal suits you & nutrient details
                    </summary>
                    {m.reasons.map((r) => (
                      <p key={r}>{r}</p>
                    ))}
                    {m.pathways.map((p) => (
                      <p key={p.id}>
                        {p.substrate} → {p.molecules.join(", ")}.{" "}
                        {p.relationship}
                      </p>
                    ))}
                    <dl>
                      {display.nutrientDefinitions.map((n) => {
                        const value = nutrientDisplay(n.key, m.nutrients[n.key], n.unit, units);
                        return (
                        <div className="flex justify-between gap-3" key={n.key}>
                          <dt>{n.name}</dt>
                          <dd>
                            {rounded(value.amount)}{" "}
                            {value.amount === null ? "" : value.unit}
                          </dd>
                        </div>
                        );
                })}
                    </dl>
                  </details>
                  </div></details>
                  <details className="weekly-meal-adjust"><summary>Adjust meal</summary><div className="space-y-3"><fieldset disabled={busy||settingsChanged} className="space-y-3 min-w-0"><legend className="sr-only">Adjust planned meal</legend>
                  <label className="block">
                    Swap meal
                    <select
                      className="bloom-input w-full max-w-full"
                      aria-label={`Day ${d.day} ${m.slot} recipe`}
                      value={m.recipeId}
                      disabled={busy || !menu.data}
                      onChange={(e) =>
                        swap(d.day, m.slot, e.target.value, m.portion)
                      }
                    >
                      {[
                        ...(menu.data?.recipes || []),
                        ...(m.recipeId.startsWith("custom-") ? [m.recipe] : []),
                      ]
                        .filter((r) => r.mealType === m.recipe.mealType)
                        .map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                    </select>
                  </label>
                  <div className="weekly-yield-control" role="group" aria-label={`Day ${d.day} ${m.slot} recipe yield`}>
                    <div><span>Recipe yield</span><small>Standard portions</small></div><div className="weekly-yield-stepper">
                      <Button type="button" variant="outline" aria-label={`Decrease day ${d.day} ${m.slot} recipe yield`} disabled={busy||Math.ceil(plannedPreparationServings(display.request,d.day,m))-1<Math.ceil(m.portion)} onClick={()=>swap(d.day,m.slot,m.recipeId,m.portion,String(Math.ceil(plannedPreparationServings(display.request,d.day,m))-1))}>−</Button>
                      <output aria-label={`Day ${d.day} ${m.slot} yield count`}>{plannedPreparationServings(display.request,d.day,m)}</output>
                      <Button type="button" variant="outline" aria-label={`Increase day ${d.day} ${m.slot} recipe yield`} disabled={busy||plannedPreparationServings(display.request,d.day,m)>=16} onClick={()=>swap(d.day,m.slot,m.recipeId,m.portion,String(Math.floor(plannedPreparationServings(display.request,d.day,m))+1))}>+</Button>
                    </div>
                  </div>
                  {display.request.preparationServings?.[`d${d.day-1}-${m.slot}`]!==undefined&&<Button type="button" variant="ghost" disabled={busy} onClick={()=>swap(d.day,m.slot,m.recipeId,m.portion,'')}>Use household plan</Button>}
                  <p className="panel-note">Recipe yield changes shopping, not your personal target. One standard portion uses the listed recipe amounts.</p>
                  <label className="block">
                    Your intended portion
                    <select
                      className="bloom-input"
                      aria-label={`Day ${d.day} ${m.slot} portion`}
                      value={m.portion}
                      disabled={busy}
                      onChange={(e) =>
                        swap(d.day, m.slot, m.recipeId, Number(e.target.value))
                      }
                    >
                      {[0.5, 0.75, 1, 1.25, 1.5, 2].map((p) => (
                        <option key={p} value={p} disabled={display.request.preparationServings?.[`d${d.day-1}-${m.slot}`]!==undefined&&p>plannedPreparationServings(display.request,d.day,m)}>
                          {p} ×
                        </option>
                      ))}
                    </select>
                  </label>

                  </fieldset></div></details>
                </article>
              ))}
              <details className="weekly-daily-checks" open={d.checks.some(c=>!c.passed)}><summary>Daily checks</summary><p>{energyAmount(d.nutrients.calories,units.energy)} {units.energy} · {rounded(d.nutrients.protein_g)} g protein</p>
              <ul className="list-disc pl-5">
                {d.checks.map((c) => {
                  const unit = c.key === "calories" ? "kcal" : "";
                  const value = nutrientDisplay(c.key, c.value, unit, units);
                  const min = nutrientDisplay(c.key, c.min, unit, units);
                  const max = nutrientDisplay(c.key, c.max, unit, units);
                  return (
                  <li key={c.key}>
                    {c.passed ? "✓" : "Needs review"} {c.label}{c.key === "calories" ? ` (${units.energy})` : ""}:{" "}
                    {rounded(value.amount)}
                    {min.amount !== null ? ` (minimum ${rounded(min.amount)})` : ""}
                    {max.amount !== null ? ` (maximum ${rounded(max.amount)})` : ""}
                  </li>
                  );
                })}
              </ul></details>
            </details>
          ))}
            <details className="weekly-plan-coverage"><summary>Plan coverage & limits</summary>
            <p className="panel-note">
              {display.catalogue.eligibleRecipes} eligible recipes from{" "}
              {display.catalogue.foods} sourced ingredients. Energy may vary
              within 10% of your target. No nutrient is silently filled with
              zero.
            </p>

            {display.limitations.map((l) => (
              <p className="panel-note" key={l}>
                {l}
              </p>
            ))}</details>
          <details className="weekly-plan-context"><summary>Why these meals?</summary><section className="space-y-3">
            <h2>{historicalOutput?.withheld ? "Recorded source context" : historicalSavedAt ? "Recorded reasoning at save time" : "Why this plan for you?"}</h2>
            <p>
              Laboratory flags provide context for food-pattern priorities; they
              are not diagnoses. Genetic pathways are educational context; they do not rank meals,
              set portions or prescribe a supplement or nutrient limit.
            </p>
            {display.biologicalEvidence.labPriorities.length ? (
              display.biologicalEvidence.labPriorities.map((l) => (
                <p key={l.id}>
                  {l.marker}: {l.value} {l.unit} · {l.flag} ·{" "}
                  {l.date.slice(0, 10)}
                </p>
              ))
            ) : (
              <p>
                No recent flagged laboratory measurements were available. Your
                targets and preferences still guide planning.
              </p>
            )}
            {display.biologicalEvidence.geneticContext.map((g) => (
              <details key={g.rsid}>
                <summary>
                  {g.rsid} · {g.pathway}
                </summary>
                <p>{g.interpretation}</p>
                <p className="panel-note">{g.limitation}</p>
              </details>
            ))}
            {display.biologicalEvidence.pathwayContext.map((p) => (
              <details key={p.id}>
                <summary>
                  {p.substrate} → {p.molecules.join(", ")}
                </summary>
                <p>{p.interpretation}</p>
                <p>
                  Report matches:{" "}
                  {p.reportedParticipants
                    .map((t) => `${t.name} (${t.abundance}%)`)
                    .join(", ") || "None available; absence is not inferred."}
                </p>
                {display.biologicalEvidence.network.sources
                  .filter((s) => p.sourceIds.includes(s.id))
                  .map((s) => (
                    <p key={s.id}>
                      <a
                        className="text-link"
                        href={s.url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {s.title}
                      </a>
                    </p>
                  ))}
              </details>
            ))}
          </section></details>
        </>
      )}
      <Dialog open={!!batchEntry&&batchEntry.owner===foodSetting.user?.id} onOpenChange={open=>{if(!open)setBatchEntry(null);}}><DialogContent className="weekly-batch-dialog" onInteractOutside={event=>event.preventDefault()}><DialogHeader><DialogTitle>Your portion</DialogTitle><DialogDescription>Confirm the batch you made and the portion you ate.</DialogDescription></DialogHeader>{batchEntry&&<><p className="panel-note">Plan: {batchEntry.yield} standard portions. Confirm your actual batch below.</p><RecipePortionEntry recipe={batchEntry.meal.recipe} batchScale={batchEntry.yield} sourceKind="copied-planning-template" disabled={false} onManual={()=>{if(actor.current!==batchEntry.owner||!live.current)return;const slot=batchEntry.meal.slot;setBatchEntry(null);navigate('/log-meal?type='+slot+'&method=describe');}} onApply={(source,ingredients)=>{if(actor.current!==batchEntry.owner||!live.current)return;const key=session.stageRecipe(source,ingredients);if(!key){setBatchError('Finish your current Food entry, then try this batch again.');return;}const slot=batchEntry.meal.slot;setBatchEntry(null);navigate('/log-meal?type='+slot,{state:{kind:'bloom-recipe-portion-v1',key}});}}/>{batchError&&<p role="alert">{batchError}</p>}</>}</DialogContent></Dialog>
      {!shoppingOpen&&<section className="bloom-panel space-y-3">
        <h2>Saved weekly plans</h2>
        {saved.isLoading && <p role="status">Loading saved plans…</p>}
        {saved.isError && <p role="alert">Saved plans could not load.</p>}
        {saved.data?.length === 0 && <p>Your saved plans will appear here.</p>}
        {saved.data?.map((p) => (
          <div className="flex flex-wrap gap-3 items-center" key={p.id}>
            <span>
              {(p.payload as WeeklyPlan).name} ·{" "}
              {new Date(p.createdAt).toLocaleDateString()}
            </span>
            <Button
              variant="outline"
              onClick={() => {
                setSettingsOpen(false);
                setShoppingOpen(false);
                setHistoricalSavedAt(new Date(p.createdAt).toISOString());
                setDisplay(p.payload as WeeklyPlan);
                setRequest((p.payload as WeeklyPlan).request);
                setMessage(
                  "",
                );
              }}
            >
              Open saved plan
            </Button>
          </div>
        ))}
        <Link href="/precision" className="text-link">
          Track adherence, symptoms and repeat measurements →
        </Link>
      </section>}
    </section>
  );
}
