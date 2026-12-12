import EditorialMedia from "@/components/EditorialMedia";
import "@/styles/cookbook-editorial.css";
import MicrobiomeFoodPreferences,{MicrobiomeFoodReason}from"@/components/MicrobiomeFoodPreferences";
import type{MicrobiomeFoodTrace}from"@shared/microbiome-food-influence";
import {useAuth} from "@/lib/auth";
import {useSavedPreferences,preferenceValues,preferenceHeaders} from "@/lib/preferences-source";
import {invalidatePlanningInputs} from "@/lib/planning-cache";
import { recipeDisplayName } from "@/lib/recipe-display";
import { useExperience } from "@/lib/experience";
import { foodMass } from "@shared/nutrition-display";
import { recipePreparation } from "@shared/recipe-preparation";
import TodayPlanner from "@/components/TodayPlanner";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useEffect, useState, useRef } from "react";
import { Link,useSearch,useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { goals, pathways, evidenceSources } from "@shared/science-coach";
import {
  defaultPreferences,
  cohortResearch,
  type DietaryPreferences,
  type Recipe,
  type MealIntelligence,
} from "@shared/meal-intelligence";
import MealAnalysis from "@/components/MealAnalysis";
import WeeklyPlanner from "@/components/WeeklyPlanner";
export function DietaryPreferenceEditor() {
  const saved = useSavedPreferences();
  const [preferences, setPreferences] = useState(defaultPreferences);
  const [dirty,setDirty]=useState(false),sourceBasis=useRef<string|null>(null),sourceRevision=useRef<string|undefined>(undefined);
  const currentSource=!!saved.data&&saved.fetchStatus==="idle"&&!saved.isStale&&!saved.isError;
  const sourceChanged=dirty&&sourceBasis.current!==null&&!!saved.data&&JSON.stringify(saved.data)!==sourceBasis.current;
  const [dislikes, setDislikes] = useState("");
  const [softDislikes, setSoftDislikes] = useState("");
  const [extraGoals, setExtraGoals] = useState("");
  useEffect(() => {
    if (saved.data&&!dirty) {
      sourceBasis.current=JSON.stringify(saved.data);
      sourceRevision.current=saved.data.preferenceRevision;
      setPreferences(preferenceValues(saved.data));
      setDislikes(saved.data.dislikes.join(", "));
      setSoftDislikes((saved.data.softDislikes || []).join(", "));
      setExtraGoals(
        saved.data.goals
          .filter((g) => !goals.some((known) => known.id === g))
          .join(", "),
      );
    }
  }, [saved.data,dirty]);
  const save = useMutation({
    mutationFn: async () => {
      const body = {
        ...preferences,
        goals: [
          ...preferences.goals.filter((g) =>
            goals.some((known) => known.id === g),
          ),
          ...extraGoals
            .split(",")
            .map((g) => g.trim())
            .filter(Boolean),
        ],
        softDislikes: softDislikes.split(",").map(s => s.trim()).filter(Boolean),
        dislikes: dislikes
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      };
      return (await apiRequest("PUT", "/api/preferences", body,preferenceHeaders(sourceRevision.current))).json();
    },
    onSettled: async (_data,error) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["/api/preferences"] }),
        invalidatePlanningInputs(),
      ]);
      if(!error)setDirty(false);
    },
  });
  if (saved.isLoading) return <p role="status">Loading saved preferences…</p>;
  if (saved.isError)
    return (
      <p role="alert">
        Preferences could not load.{" "}
        <Button onClick={() => saved.refetch()}>Retry</Button>
      </p>
    );
  return (
    <form
      className="bloom-panel preference-editor space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if(!currentSource||sourceChanged||save.isPending||(!preferences.goals.length&&!extraGoals.trim()))return;
        save.mutate();
      }}
    >
      <fieldset disabled={save.isPending} onChangeCapture={()=>setDirty(true)} className="space-y-4">
      <legend className="sr-only">Food preference fields</legend>
      <h2>Your food preferences & goals</h2>
      {!currentSource&&<p role="status">Checking current saved preferences before saving…</p>}
      {sourceChanged&&<div role="alert" className="space-y-2"><p>Saved food preferences changed while you were editing. Your draft is still here. Load the latest saved preferences to review before saving; this replaces your unsaved fields.</p><Button type="button" variant="outline" disabled={!currentSource} onClick={()=>setDirty(false)}>Load latest saved preferences</Button></div>}
      <section className="preference-group" aria-labelledby="preference-restrictions"><div><p className="eyebrow">KEEP OUT</p><h3 id="preference-restrictions">Diet & ingredient restrictions</h3></div>
      <label className="block">
        Foods to avoid (comma separated)
        <input
          className="bloom-input w-full"
          value={dislikes}
          maxLength={1800}
          onChange={(e) => setDislikes(e.target.value)}
          placeholder="Seafood, mushrooms, olives"
        />
      </label>
      <p className="panel-note">
        These remain hard avoids, including your previously saved dislikes. Use category exclusions below for whole food groups. Record allergies separately in My Biology.
      </p>
      <label className="block">
        Dietary pattern
        <select
          className="bloom-input w-full"
          value={preferences.dietaryPattern}
          onChange={(e) =>
            setPreferences({
              ...preferences,
              dietaryPattern: e.target.value as any,
            })
          }
        >
          <option value="omnivore">Omnivore</option>
          <option value="vegetarian">Vegetarian</option>
          <option value="vegan">Vegan</option>
        </select>
      </label>
      <fieldset>
        <legend>Exclude ingredients</legend>
        <div className="flex flex-wrap gap-3">
          {[
            "seafood",
            "dairy",
            "gluten",
            "legumes",
            "alliums",
            "fermented",
            "nuts",
            "eggs",
            "soy",
            "meat",
          ].map((tag) => (
            <label key={tag}>
              <input
                type="checkbox"
                checked={preferences.exclusions.includes(tag as any)}
                onChange={(e) =>
                  setPreferences({
                    ...preferences,
                    exclusions: e.target.checked
                      ? [...preferences.exclusions, tag as any]
                      : preferences.exclusions.filter((t) => t !== tag),
                  })
                }
              />{" "}
              {tag}
            </label>
          ))}
        </div>
        <p className="panel-note">
          Recipe filters are not allergen certification. Verify product labels,
          ingredients and cross-contact.
        </p>
      </fieldset>
      <label className="block">
        <input
          type="checkbox"
          checked={preferences.sensitiveGut}
          onChange={(e) =>
            setPreferences({ ...preferences, sensitiveGut: e.target.checked })
          }
        />{" "}
        Sensitive gut: omit initial legume, allium and fermented-food recipes
      </label>
      <Link className="text-link" href="/precision?tab=overview&edit=goals">Review allergies & health restrictions in My Biology</Link></section>
      <section className="preference-group" aria-labelledby="preference-everyday"><div><p className="eyebrow">MAKE IT PRACTICAL</p><h3 id="preference-everyday">Taste, time & everyday preferences</h3></div>
      <label className="block">
        Foods you’d prefer less often (comma separated)
        <input className="bloom-input w-full" value={softDislikes} maxLength={1800} onChange={e => setSoftDislikes(e.target.value)} placeholder="Mushrooms, olives" />
      </label>
      <p className="panel-note">Taste preferences influence ordering. These foods can still appear; use Foods to avoid to exclude them.</p>
      <label className="block">
        Maximum cooking minutes
        <input
          className="bloom-input"
          type="number"
          min="5"
          max="180"
          value={preferences.cookingMinutes}
          onChange={(e) =>
            setPreferences({
              ...preferences,
              cookingMinutes: Number(e.target.value),
            })
          }
        />
      </label>
      <label className="block">
        Preferred cuisines / context
        <input
          className="bloom-input w-full"
          maxLength={300}
          value={preferences.cuisines}
          onChange={(e) =>
            setPreferences({ ...preferences, cuisines: e.target.value })
          }
        />
      </label>
      <p className="panel-note">
        Cuisine context is used for optional AI recipe ideas. Ingredient,
        pattern and time restrictions are checked independently of the AI.
      </p>
      </section>
      <section className="preference-group" aria-labelledby="preference-goals"><div><p className="eyebrow">YOUR DIRECTION</p><h3 id="preference-goals">Goals to plan around</h3></div>
      <label className="block">
        Additional goals (comma separated)
        <input
          className="bloom-input w-full"
          maxLength={1000}
          value={extraGoals}
          onChange={(e) => setExtraGoals(e.target.value)}
          placeholder="Improve meal variety, support glucose control"
        />
      </label>
      <p className="panel-note">
        General health has a sourced eating-pattern overview. Liver health, muscle-building and healthy-aging goals inform
        food-pattern matching. Unknown goals stay saved without a treatment
        claim.
      </p>
      <fieldset>
        <legend>Goals</legend>
        <div className="flex flex-wrap gap-3">
          {goals.map((g) => (
            <label key={g.id}>
              <input
                type="checkbox"
                checked={preferences.goals.includes(g.id)}
                onChange={(e) =>
                  setPreferences({
                    ...preferences,
                    goals: e.target.checked
                      ? [...preferences.goals, g.id]
                      : preferences.goals.filter((id) => id !== g.id),
                  })
                }
              />{" "}
              {g.label}
            </label>
          ))}
        </div>
      </fieldset>
      </section>
      <Button
        disabled={
          !currentSource || sourceChanged || save.isPending || (!preferences.goals.length && !extraGoals.trim())
        }
      >
        {save.isPending ? "Saving…" : "Save preferences"}
      </Button>
      {save.isSuccess && (
        <p role="status">Preferences saved to your account.</p>
      )}
      <p className="panel-note">
        Diet, exclusions, hard avoids, cooking time and sensitive-gut choices
        filter recipes. Softer taste preferences and supported goals influence ordering.
        Cuisine notes guide optional AI recipe suggestions after consent; local
        matching does not interpret arbitrary cuisine text.
      </p>
      {save.isError && <p role="alert">{save.error.message}</p>}
      </fieldset>
    </form>
  );
}
interface Plan {
  preferences: DietaryPreferences;
  suggestions: Array<
    Recipe & { matchedGoals: string[]; alreadyMentioned: boolean; warnings?: string[];microbiomeFood?:MicrobiomeFoodTrace }
  >;
  pathways: typeof pathways;
  sources: typeof evidenceSources;
  cohorts: typeof cohortResearch;
  note: string;
  recentMeals: number;
  cautions?:string[];
}
export default function MealPlanner() {
  const {user}=useAuth(),actor=useRef(user?.id),active=useRef(true),rankedPlan=useRef<Plan|null>(null);actor.current=user?.id;
  useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);
  const { settings,mode } = useExperience();
  const search=useSearch(),[,navigate]=useLocation();
  const plan = useQuery<Plan>({ queryKey: ["/api/meal-planner"] });
  const currentPlan = plan.fetchStatus === "idle" && !plan.isError&&!plan.isStale ? plan.data : undefined;
  const progress = useQuery<any>({ queryKey: ["/api/meal-planner/progress"] });
  const [selected, setSelected] = useState<string | null>(null);
  const [view,setView]=useState(new URLSearchParams(window.location.search).get("view")==="recipes"?"recipes":"today");
  const selectedRecipeId=new URLSearchParams(search).get('recipe');
  const activeRecipe=selectedRecipeId?currentPlan?.suggestions.find(recipe=>recipe.id===selectedRecipeId):undefined;
  const [recipeQuery,setRecipeQuery]=useState(""),[timeLimit,setTimeLimit]=useState("any");
  useEffect(()=>{const requested=new URLSearchParams(search).get("view");setView(mode==="athlete"?"recipes":requested==="recipes"||requested==="week"?requested:"today");},[search,mode]);
  const terms=recipeQuery.normalize('NFKC').trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const visibleRecipes=(currentPlan?.suggestions??[]).filter(recipe=>{const searchable=[recipeDisplayName(recipe.name),recipe.name,...recipe.ingredients.map(item=>item.name)].join(' ').normalize('NFKC').toLocaleLowerCase();return terms.every(term=>searchable.includes(term))&&(timeLimit==='any'||recipePreparation(recipe).minutes<=Number(timeLimit));});

  const [aiConsent, setConsent] = useState(false);
  const aiStatus=useQuery<{ai:{features?:{ingredientParsing:boolean;recipeRanking:boolean}}}>({queryKey:["/api/analysis/status"]});
  const analyze = useMutation({
    mutationFn: async (recipe: Recipe) =>
      (await (
        await apiRequest("POST", "/api/meals/analyze", {
          mealText: recipe.ingredients
            .map((i) => `${i.grams} g ${i.name.replaceAll(",", " ")}`)
            .join(", "),
          aiConsent,
        })
      ).json()) as { intelligence: MealIntelligence },
  });
  const [editingPreferences, setEditing] = useState(new URLSearchParams(window.location.search).get("preferences") === "1");
  const prioritize = useMutation({
    mutationFn: async (source:{basis:Plan;owner:string}) => {
      if(!active.current||actor.current!==source.owner)throw Error("Meal prioritization was interrupted. Review the current account.");
      return (await apiRequest("POST", "/api/meal-planner/prioritize", { aiConsent })).json();
    },
    onSuccess: (result,source) => {
      const state=queryClient.getQueryState(["/api/meal-planner"]);
      if(!active.current||actor.current!==source.owner||state?.fetchStatus!=="idle"||state.isInvalidated)return;
      if(queryClient.getQueryData<Plan>(["/api/meal-planner"])!==source.basis)return;
      rankedPlan.current=queryClient.setQueryData<Plan>(["/api/meal-planner"], {...source.basis,suggestions:result.suggestions}) ?? null;
    },
  });
  const relatedWorkspaces=<details className="planning-related-workspaces"><summary>Related workspaces</summary>        <div className="flex flex-wrap gap-3">
          <Link className="text-link" href="/insights">
            Evidence coach
          </Link>
          <Link className="text-link" href="/progress">
            Recorded progress
          </Link>
          <Link className="text-link" href="/profile">
            Profile
          </Link>
        </div></details>;
  return (
    <main className={`science-page meal-planner-workspace space-y-5 ${view==='recipes'?'cookbook-workspace':view==='week'?'weekly-planner-workspace':''}`}>
      {view==="recipes"&&<Link className="cookbook-back text-link" href={selectedRecipeId?'/meal-planner?view=recipes':'/nutrition'}>{selectedRecipeId?'‹ Cookbook':'‹ Food workspace'}</Link>}
      <div className={`science-heading${view==='week'&&!editingPreferences?' meal-planning-masthead':''}`}>
        {view==='week'&&!editingPreferences&&<EditorialMedia slot="food" sizes="(max-width:991px) 100vw,1100px" priority showCaption={false}/>}
        {view!=="recipes"&&<p className="eyebrow">{editingPreferences?"YOUR SHARED PREFERENCES":view==='week'?"MEAL PLANNING":"PERSONALIZED MEAL PLANNING"}</p>}
        <h1>{editingPreferences?"Food preferences":view==="recipes"?(activeRecipe?recipeDisplayName(activeRecipe.name):selectedRecipeId?"Recipe unavailable":"The Bloom Cookbook"):"Meal plans"}</h1>{view==="recipes"&&!selectedRecipeId&&<Button className="cookbook-preferences" variant="ghost" onClick={()=>setEditing(!editingPreferences)}>{editingPreferences?"Close preferences":"Preferences"}</Button>}
        <p>
          {editingPreferences?"Set what to leave out, what you enjoy and what you want help planning around.":view==="recipes"?(activeRecipe?`${recipePreparation(activeRecipe).minutes} minutes · Recipe and preparation`:selectedRecipeId?"Return to the current Cookbook to choose a recipe.":"Find something to cook, then log what you eat."):view==='week'?"Good food, thoughtfully planned.":"Find your next meal, plan your week, or explore recipes that fit your preferences."}
        </p>
        {view!=="recipes"&&view!=="week"&&relatedWorkspaces}
      </div>
      {view!=="recipes"&&(view!=="week"||editingPreferences)&&<Button variant="outline" onClick={() => setEditing(!editingPreferences)}>
        {editingPreferences ? "Close preferences" : "Edit saved preferences"}
      </Button>}
      {editingPreferences && <><DietaryPreferenceEditor /><MicrobiomeFoodPreferences key={`microfood:${user?.id}`}/></>}
      <Tabs value={view} onValueChange={next=>{setView(next);const url=new URL(window.location.href);if(next==='today')url.searchParams.delete('view');else url.searchParams.set('view',next);navigate(url.pathname+url.search,{replace:true});}} className="workspace-tabs" data-cookbook-mode={mode}>
        <TabsList className={view==='recipes'?'cookbook-planning-tabs':undefined} aria-label="Meal planning views">{mode!=="athlete"&&<><TabsTrigger value="today">Rest of today</TabsTrigger><TabsTrigger value="week">Weekly plan</TabsTrigger></>}<TabsTrigger value="recipes">Cookbook</TabsTrigger></TabsList>
        {mode!=="athlete"&&<><TabsContent value="today" forceMount><TodayPlanner onEditPreferences={() => setEditing(true)} /></TabsContent>
        <TabsContent value="week" forceMount><WeeklyPlanner onEditPreferences={()=>setEditing(true)}/>{relatedWorkspaces}</TabsContent></>}
        <TabsContent value="recipes" forceMount className="cookbook-view">
      {!selectedRecipeId&&<><div className="cookbook-search"><label>Search recipes<input className="bloom-input w-full" type="search" placeholder="Recipes or ingredients" value={recipeQuery} onChange={e=>setRecipeQuery(e.target.value)}/></label></div>
      <div className="cookbook-filter-tabs" role="group" aria-label="Preparation time">{[['any','All'],['30','30 min or less'],['60','60 min or less']].map(([value,label])=><button key={value} type="button" aria-pressed={timeLimit===value} onClick={()=>setTimeLimit(value)}>{label}</button>)}</div></>}

      {(plan.isPending || plan.fetchStatus !== "idle") && <p role="status">Checking recipes against your current preferences…</p>}
      {plan.isError && (
        <p role="alert">
          {plan.error.message}{" "}
          <Button disabled={plan.isFetching} onClick={() => plan.refetch()}>Retry</Button>
        </p>
      )}
      {currentPlan && (
        <>
          {Array.isArray(currentPlan.cautions)&&currentPlan.cautions.length?<div className="cookbook-safety">{currentPlan.cautions.map(note=><p key={note}>{note}</p>)}</div>:<p className="cookbook-safety">{currentPlan.note}</p>}
          {!currentPlan.suggestions.length && (
            <section className="bloom-panel">
              <h2>No supported recipes fit these choices yet.</h2>
              <p>
                Try changing your saved preferences. Your exclusions still apply.
              </p>
            </section>
          )}
          {!selectedRecipeId&&!!currentPlan.suggestions.length&&<h2 className="cookbook-library-heading">Recipe library <span role="status">{visibleRecipes.length} {visibleRecipes.length===1?'recipe':'recipes'}</span></h2>}
          {!selectedRecipeId&&!!currentPlan.suggestions.length&&!visibleRecipes.length&&<section className="cookbook-empty"><h2>No matching recipes</h2><p>Try another ingredient or preparation time.</p><Button type="button" variant="outline" onClick={()=>{setRecipeQuery('');setTimeLimit('any');}}>Clear filters</Button></section>}
          <div className={`cookbook-recipes-grid ${selectedRecipeId?'is-recipe-detail':''}`}>{(selectedRecipeId?activeRecipe?[activeRecipe]:[]:visibleRecipes).map((r) => (
            <article key={r.id} data-recipe-id={r.id} className="cookbook-recipe space-y-3">
              {!selectedRecipeId&&<><p className="cookbook-recipe-meta">
                {recipePreparation(r).minutes} minutes ·{" "}
                {r.alreadyMentioned ? "Familiar ingredients" : "Recipe idea"}
              </p>
              <h2>{recipeDisplayName(r.name)}</h2></>}
              {r.warnings?.map(warning => <p key={warning} className="cookbook-recipe-warning">{warning}</p>)}
              {!selectedRecipeId?<Button className="cookbook-view-recipe" type="button" variant="ghost" onClick={()=>{const url=new URL(window.location.href);url.searchParams.set('view','recipes');url.searchParams.set('recipe',r.id);navigate(url.pathname+url.search);window.scrollTo({top:0});}}>View recipe ›</Button>:<div className="cookbook-recipe-content">
              <details><summary>Why this recipe</summary><p>{r.rationale}</p><p className="panel-note">{r.matchedGoals.join(", ")}</p>{r.microbiomeFood&&<MicrobiomeFoodReason trace={r.microbiomeFood}/>}</details>
              <details open>
                <summary>Ingredients & method</summary>
                <ul className="list-disc pl-5">
                  {recipePreparation(r).shopping.map((i) => (
                    <li key={i.name}>
                      {i.estimated ? "Approximately " : ""}
                      {foodMass(i.grams, settings.displayUnits.foodWeight)} {i.name}
                    </li>
                  ))}
                </ul>
                <ol className="list-decimal pl-5">
                  {[...recipePreparation(r).instructions, ...r.steps].map(
                    (s, i) => (
                      <li key={i}>{s}</li>
                    ),
                  )}
                </ol>
                <p className="panel-note">{recipePreparation(r).note}</p>
                <a
                  className="text-link"
                  href={recipePreparation(r).source}
                  target="_blank"
                  rel="noreferrer"
                >
                  Cooking safety
                </a>
              </details>
              {plan
                .data!.pathways.filter((p) => r.pathwayIds.includes(p.id))
                .map((p) => (
                  <details key={p.id}>
                    <summary>
                      {p.substrate} → {p.molecules.join(", ")}
                    </summary>
                    <p>{p.microbialFunction}</p>
                    <p>{p.organisms.join("; ")}</p>
                    <p>{p.relationship}</p>
                    {plan
                      .data!.sources.filter((s) => p.sourceIds.includes(s.id))
                      .map((s) => (
                        <p key={s.id}>
                          <a
                            className="underline"
                            href={s.url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {s.authors}, {s.year}
                          </a>{" "}
                          · {s.limitation}
                        </p>
                      ))}
                  </details>
                ))}
              <div className="flex flex-wrap gap-3">
                <Button
                  disabled={analyze.isPending}
                  onClick={() => {
                    setSelected(r.id);
                    analyze.mutate(r);
                  }}
                >
                  Estimate nutrition
                </Button>
                <Link className="hero-button" href={`/log-meal?recipe=${r.id}`}>
                  Review consumed portion
                </Link>
              </div>
              {selected === r.id && analyze.isPending && (
                <p role="status">Looking up food composition…</p>
              )}
              {selected === r.id && analyze.isError && (
                <p role="alert">{analyze.error.message}</p>
              )}
              {selected === r.id && analyze.data && (
                <MealAnalysis analysis={analyze.data.intelligence} />
              )}
              </div>}
            </article>
          ))}</div>
          <details className="cookbook-secondary"><summary>Sources & meal planning</summary><p className="panel-note">{currentPlan.note} Based on {currentPlan.recentMeals} journal meals in the last 14 days.</p><nav aria-label="Related food workspaces"><Link className="text-link" href={mode==='athlete'?'/athlete/fueling':'/meal-planner'}>Meal planning</Link><Link className="text-link" href="/saved-meals">Saved meals</Link><Link className="text-link" href="/insights">Evidence coach</Link><Link className="text-link" href="/progress">Progress</Link><Link className="text-link" href="/profile">Profile</Link></nav>
          <details className="cookbook-sort"><summary>Sort & options</summary>
          {aiStatus.data?.ai?.features?.recipeRanking && <>
          <label className="block text-sm">
            <input
              type="checkbox"
              checked={aiConsent}
              onChange={(e) => setConsent(e.target.checked)}
            />{" "}
            Use optional AI for recipe prioritization and ingredient parsing.
            Sends recipe text and saved preferences to the configured AI
            provider; off by default.
          </label>
          </>}
          <div className="flex flex-wrap gap-3">
            <Button
              disabled={prioritize.isPending}
              onClick={() => {if(currentPlan&&user)prioritize.mutate({basis:currentPlan,owner:user.id});}}
            >
              {prioritize.isPending
                ? "Prioritizing…"
                : "Prioritize meals for my preferences"}
            </Button>
            {prioritize.data&&currentPlan===rankedPlan.current && (
              <p role="status" className="panel-note">
                {prioritize.data.aiStatus}
              </p>
            )}
            {prioritize.isError && (
              <p role="alert">{prioritize.error.message}</p>
            )}
          </div>
          </details>
          </details>
          {currentPlan.cohorts.length > 0 && (
            <section className="bloom-panel">
              <h2>Research population comparison</h2>
              {currentPlan.cohorts.map((c) => (
                <article key={c.id} className="my-4">
                  <h3>{c.name}</h3>
                  <p>{c.finding}</p>
                  <p>{c.comparison}</p>
                  <p className="panel-note">{c.foodStatus}</p>
                  <a
                    className="underline"
                    href={
                      currentPlan!.sources.find((s) => s.id === c.sourceId)?.url
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    Read study
                  </a>
                </article>
              ))}
              <Link className="text-link" href="/microbiome">
                Compare report data and explore prototype cohorts
              </Link>
            </section>
          )}
        </>
      )}
        </TabsContent>
      </Tabs>
      <details className="bloom-panel workspace-disclosure">
        <summary>Your four-week journal progress</summary>
        {progress.isLoading ? (
          <p>Loading progress…</p>
        ) : progress.isError ? (
          <p role="alert">
            Progress unavailable.{" "}
            <Button onClick={() => progress.refetch()}>Retry</Button>
          </p>
        ) : (
          progress.data && (
            <>
              <p className="panel-note">{progress.data.note}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {progress.data.weeks.map((w: any) => (
                  <div className="border rounded-lg p-3" key={w.start}>
                    <h3>Week of {new Date(w.start).toLocaleDateString()}</h3>
                    <p>
                      {w.meals} meals · {w.nutritionAvailable} with calories
                    </p>
                    {w.symptoms.map((s: any) => (
                      <p className="text-sm" key={s.key}>
                        {s.key}:{" "}
                        {s.average === null
                          ? "Not recorded"
                          : `${s.average.toFixed(1)}/10 (${s.entries} entries)`}
                      </p>
                    ))}
                  </div>
                ))}
              </div>
              <details className="mt-3">
                <summary>Possible recipe adherence matches</summary>
                {progress.data.adherence.map((a: any) => (
                  <p key={a.id}>
                    {a.name}: {a.possibleMatches} possible matches
                  </p>
                ))}
              </details>
            </>
          )
        )}
      </details>
    </main>
  );
}
