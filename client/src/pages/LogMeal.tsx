import {useQuickLogSession,useQuickLogCaptureActive} from '@/lib/quick-log-session';
import {readRecipePortionTransfer} from '@shared/recipe-portion-handoff';
import {validRecipeAllocation} from '@shared/recipe-portion';
import MealNutritionSummary from "@/components/MealNutritionSummary";
import {AlertDialog,AlertDialogContent,AlertDialogHeader,AlertDialogTitle,AlertDialogDescription,AlertDialogFooter,AlertDialogCancel,AlertDialogAction} from "@/components/ui/alert-dialog";
import RecipePortionEntry from "@/components/RecipePortionEntry";
import {recipePortionSchema,type RecipePortion} from "@shared/recipe-portion";
import "@/styles/food-editorial.css";
import {useHistoryState} from "wouter/use-browser-location";
import {readCatalogueMassHandoff} from "@shared/catalogue-mass-handoff";
import IngredientMassEntry from "@/components/IngredientMassEntry";
import {currentMealTimeZone,recordedMealTime} from "@shared/meal-time";
import SavedMealSource from "@/components/SavedMealSource";
import RecentMealSource from "@/components/RecentMealSource";
import {useReconnectRetry} from "@/lib/useReconnectRetry";
import {mealNutritionSummary} from "@shared/nutrition-summary";
import {refreshMealSources} from "@/lib/meal-cache";
import FoodEntryChooser from "@/components/FoodEntryChooser";
import {useCapabilities} from "@/lib/capabilities";
import DevelopmentPhotoPreview from "@/components/DevelopmentPhotoPreview";
import {useAuth} from "@/lib/auth";
import RestaurantEntry from "@/components/RestaurantEntry";
import FoodCapture from "@/components/FoodCapture";
import { useExperience } from "@/lib/experience";
import { energyAmount, foodMass, formatNutrientAmount } from "@shared/nutrition-display";
import {foodEntryMethods,availableFoodEntryMethods,resolveFoodEntryRoute,parseFoodEntryMethod,type FoodEntryMethod} from "@shared/food-entry";
import { SaveMealButton } from "@/components/SavedMeals";
import ProductPicker from "@/components/ProductPicker";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link,useSearch } from "wouter";
import { ArrowLeft, Utensils, CheckCircle2 } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import MealTypeSelector, { type MealType } from "@/components/MealTypeSelector";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, ApiRequestError } from "@/lib/queryClient";
import MealAnalysis from "@/components/MealAnalysis";
import {
  recipes,
  ingredientSchema,
  mealContextSchema,
  type Ingredient,
  type MealIntelligence,
} from "@shared/meal-intelligence";
import type { Meal } from "@shared/schema";

export default function LogMeal() {
  const { settings, ready: settingsReady } = useExperience();
  const {user}=useAuth();const incomingMassState=useHistoryState();
  const captureActive=useQuickLogCaptureActive(),portionSession=useQuickLogSession(),portionKey=useRef<string|null>(null),seenPortionKey=useRef<string|null>(null);
  if(readRecipePortionTransfer(incomingMassState,portionSession.recipeTransfer,user?.id))portionKey.current=incomingMassState.key;
  useEffect(()=>{if(incomingMassState?.kind==="bloom-catalogue-mass-v1"&&incomingMassState.owner!==user?.id)window.history.replaceState(null,"",window.location.href);},[incomingMassState,user?.id]);
  const search=useSearch();
  const params = new URLSearchParams(search);
  const editId=params.get("edit");
  const [editState,setEditState]=useState<{owner:string;id:string;revision:string;meal:Meal;localTime:string;displayType:MealType}|null>(null);
  const editSource=useQuery<{meal:Meal;revision:string}>({queryKey:["/api/meals",editId,"composer",user?.id],enabled:!!editId&&!!user,queryFn:async()=>(await apiRequest("GET",`/api/meals/${encodeURIComponent(editId!)}/composer`)).json()});
  const requestedType = params.get("type");
  const productQuery = (params.get("productQuery") || "").slice(0,120);
  const catalogueId=params.get("fdcId"),catalogueGrams=Number(params.get("grams"));
  const [catalogueEnabled,setCatalogueEnabled]=useState(!!catalogueId);
  const catalogueSelection=useQuery<{fdcId:number;description:string;grams:number}>({queryKey:["/api/biology/catalogue",catalogueId,catalogueGrams],enabled:catalogueEnabled&&/^\d+$/.test(catalogueId||"")&&catalogueGrams>0&&catalogueGrams<=3000,queryFn:async()=>(await apiRequest("GET",`/api/biology/catalogue/${catalogueId}?grams=${catalogueGrams}`)).json()});
  const incomingMassEntry=catalogueSelection.data?readCatalogueMassHandoff(incomingMassState,user?.id,catalogueSelection.data.fdcId,catalogueSelection.data.grams):undefined;
  const [mealType, setMealType] = useState<MealType>(
    ["breakfast", "lunch", "dinner", "snack"].includes(requestedType || "")
      ? (requestedType as MealType)
      : new Date().getHours() < 11
        ? "breakfast"
        : new Date().getHours() < 16
          ? "lunch"
          : "dinner",
  );
  const recipe = recipes.find(
    (r) => r.id === new URLSearchParams(window.location.search).get("recipe"),
  );
  const recipeDescription=recipe?recipe.ingredients.map(i=>`${i.grams} g ${i.name.replaceAll(","," ")}`).join(", "):"";
  const [description,setDescription]=useState(recipe?recipeDescription:(params.get("description")||"").slice(0,2000));
  const seenDescription=useRef(params.get('description')),[incomingDraftNotice,setIncomingDraftNotice]=useState('');
  const requestedDescription=params.get('description');
  useEffect(()=>{if(seenDescription.current===requestedDescription)return;seenDescription.current=requestedDescription;setIncomingDraftNotice(requestedDescription?'Your existing Food entry is retained. The newly selected portion was not applied.':'');},[requestedDescription]);
  const reviewConfirmationFocus=useRef(false);
  const recipeReviewIntent=useRef<{owner:string;description:string;sourceRevision:string}|null>(null);
  const [recipeReplacement,setRecipeReplacement]=useState<{owner:string;basis:string;source:RecipePortion;ingredients:Ingredient[]}|null>(null),[recipeNotice,setRecipeNotice]=useState('');
  const [recipeAllocation,setRecipeAllocation]=useState<{owner:string;source:RecipePortion;description:string}|null>(null),[recipeManual,setRecipeManual]=useState(false);
  const [mealTimeZone,setMealTimeZone]=useState<string|null>(currentMealTimeZone);
  const [eatenAt, setEatenAt] = useState(() => {
    const date = new Date();
    return new Date(+date - date.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
  });
  const [portion, setPortion] = useState<
    "small" | "medium" | "large" | "specified"
  >("specified");
  const [aiConsent, setAIConsent] = useState(false);
  const aiStatus=useQuery<{ai:{features?:{ingredientParsing:boolean;recipeRanking:boolean}}}>({queryKey:["/api/analysis/status"]});
  const [symptoms, setSymptoms] = useState<
    Record<"bloating" | "energy" | "comfort" | "clarity", number | null>
  >({ bloating: null, energy: null, comfort: null, clarity: null });
  const [products, setProducts] = useState<Ingredient[]>([]);
  const reviewedDraft=useRef<{owner:string;description:string;products:Ingredient[];ingredients:Ingredient[];catalogueKey:string;recipePortion?:RecipePortion}|null>(null);
  const [savedIngredients,setSavedIngredients]=useState<{owner:string;description:string;ingredients:Ingredient[]}|null>(null);
  const [toolsOpen,setToolsOpen]=useState(!!params.get("template")||!!params.get("method")||params.has("productQuery"));
  const [method,setMethod]=useState<FoodEntryMethod|null>(resolveFoodEntryRoute(params.get("method"))||(params.has("productQuery")?"search":"describe"));
  const capabilities=useCapabilities(),photoPreview=capabilities.photoPreview,photoAllowed=!!photoPreview;
  const publicMethods=availableFoodEntryMethods(capabilities.data?.foodEntry);
  const availableMethods=foodEntryMethods.filter(option=>publicMethods.some(item=>item.id===option.id)||option.id==='photo'&&photoAllowed);
  const methodSignature=availableMethods.map(option=>option.id).join(',');
  const [photoVisited,setPhotoVisited]=useState(false),[methodNotice,setMethodNotice]=useState('');
  const [pickerVisited,setPickerVisited]=useState(params.has("productQuery")||["barcode","search"].includes(params.get("method")||""));
  const [restaurant,setRestaurant]=useState(""),[market,setMarket]=useState("Canada"),[restaurantVisited,setRestaurantVisited]=useState(params.get("method")==="restaurant");
  const [marketTouched,setMarketTouched]=useState(false),marketInitialized=useRef(false);
  const chooserHeading=useRef<HTMLHeadingElement>(null);
  const changeMethod=(requested:FoodEntryMethod|null)=>{
    setMethodNotice("");setToolsOpen(true);
    const next=requested&&availableMethods.some(m=>m.id===requested)?requested:null;
    if(next==="photo")setPhotoVisited(true);
    if(next&&["barcode","search"].includes(next))setPickerVisited(true);
    const url=new URL(window.location.href);if(next)url.searchParams.set("method",next);else url.searchParams.delete("method");
    window.history.pushState(null,"",url.pathname+url.search);setMethod(next);
    requestAnimationFrame(()=>chooserHeading.current?.focus());
  };
  useEffect(()=>{const back=()=>{const value=new URLSearchParams(window.location.search).get('method'),candidate=value==='restaurant'?'describe':parseFoodEntryMethod(value);const next=candidate&&availableMethods.some(option=>option.id===candidate)?candidate:null;setMethod(next);if(next==='photo')setPhotoVisited(true);if(next&&['barcode','search'].includes(next))setPickerVisited(true);if(value==='photo'&&!next){const url=new URL(window.location.href);url.searchParams.delete('method');window.history.replaceState(null,'',url.pathname+url.search);requestAnimationFrame(()=>chooserHeading.current?.focus());}};window.addEventListener('popstate',back);return()=>window.removeEventListener('popstate',back);},[methodSignature]);
  useEffect(()=>{if(capabilities.isLoading)return;const url=new URL(window.location.href),incoming=url.searchParams.get('method');if(!photoAllowed)setPhotoVisited(false);if(incoming==='restaurant'){url.searchParams.set('method','describe');window.history.replaceState(null,'',url.pathname+url.search);}else if(incoming==='photo'){if(photoAllowed){setMethod('photo');setPhotoVisited(true);}else{if(method==='photo')setMethodNotice('This entry method is no longer available. Your meal draft is still here.');url.searchParams.delete('method');window.history.replaceState(null,'',url.pathname+url.search);setMethod(null);requestAnimationFrame(()=>chooserHeading.current?.focus());}}},[capabilities.isLoading,photoAllowed]);
  const recentMeals=useQuery<Meal[]>({queryKey:["/api/meals",user?.id],enabled:!!user&&method==="describe"&&restaurantVisited});
  const recentRestaurants=(recentMeals.data||[]).flatMap(meal=>{const context=(meal.mealContext as any)?.restaurantContext;return typeof context?.restaurant==="string"&&typeof context?.market==="string"?[{restaurant:context.restaurant,market:context.market}]:[];});
  const pickerActive=method==="barcode"||method==="search";
  const [savedMeal, setSavedMeal] = useState<Meal | null>(null);
  const { toast } = useToast();
  const actor=useRef(user?.id),mounted=useRef(false);actor.current=user?.id;
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
  const reviewHeading=useRef<HTMLHeadingElement>(null),savedHeading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{
    const source=editSource.data;
    if(editSource.fetchStatus!=="idle"||editSource.isError||editSource.isStale||!editId||!user||!source||source.meal.id!==editId||source.meal.userId!==user.id||editState?.owner===user.id&&editState.id===editId)return;
    if(!/^[a-f0-9]{64}$/.test(source.revision))return;
    const meal=source.meal,date=new Date(meal.loggedAt);if(!Number.isFinite(+date))return;
    const localTime=new Date(+date-date.getTimezoneOffset()*60000).toISOString().slice(0,16);
    const displayType=(["breakfast","lunch","dinner","snack"].includes(meal.mealType||"")?meal.mealType:"dinner") as MealType;
    const raw=(meal.mealContext||{}) as Record<string,unknown>;
    const context=mealContextSchema.safeParse(Object.fromEntries(Object.entries(raw).filter(([key])=>["eatenAt","timeZone","portion","symptoms","restaurantContext","recipePortion"].includes(key))));
    const ingredients=ingredientSchema.array().min(1).max(20).safeParse((meal.intelligence as MealIntelligence|null)?.ingredients);
    reviewedDraft.current=null;setDescription(meal.mealText);setMealType(displayType);setEatenAt(localTime);setMealTimeZone(context.success?context.data.timeZone??null:null);
    setRecipeAllocation(context.success&&context.data.recipePortion?{owner:user.id,source:context.data.recipePortion,description:meal.mealText}:null);
    setPortion(context.success?context.data.portion||"specified":"specified");setSymptoms(context.success&&context.data.symptoms?context.data.symptoms:{bloating:null,energy:null,comfort:null,clarity:null});
    setRestaurant(context.success?context.data.restaurantContext?.restaurant||"":"");setMarket(context.success?context.data.restaurantContext?.market||"Canada":"Canada");setRestaurantVisited(!!(context.success&&context.data.restaurantContext));setMarketTouched(true);marketInitialized.current=true;
    setSavedIngredients(ingredients.success?{owner:user.id,description:meal.mealText,ingredients:ingredients.data}:null);setProducts([]);setCatalogueEnabled(false);setReview(null);setReviewDirty(false);setReviewRejected(false);setAIConsent(false);setMethod("describe");setSavedMeal(null);
    setEditState({owner:user.id,id:editId,revision:source.revision,meal,localTime,displayType});
  },[editSource.data,editSource.fetchStatus,editSource.isError,editSource.isStale,editId,user?.id,editState?.owner,editState?.id]);

  useEffect(()=>{if(savedMeal?.id){savedHeading.current?.focus();savedHeading.current?.scrollIntoView({block:"start"});}},[savedMeal?.id]);
  const catalogueKey=JSON.stringify([catalogueEnabled,catalogueSelection.data?.fdcId,catalogueSelection.data?.grams,incomingMassEntry]);
  const cachedReview=reviewedDraft.current;
  const retainedReview=cachedReview&&cachedReview.owner===user?.id&&cachedReview.description===description&&cachedReview.catalogueKey===catalogueKey&&JSON.stringify(products.slice(0,cachedReview.products.length))===JSON.stringify(cachedReview.products)?cachedReview:null;
  const additionalProducts=retainedReview?products.slice(retainedReview.products.length):products;
  function draftPayload(ingredients?:Ingredient[]){
    const selected=catalogueEnabled?catalogueSelection.data:undefined;
    const catalogueItem:Ingredient|undefined=selected?{...(incomingMassEntry?{massEntry:incomingMassEntry}:{}),name:selected.description.slice(0,120),grams:selected.grams,preparation:selected.description.slice(0,120),assumption:"User-selected USDA record and portion",catalogue:{source:"usda-fndds",fdcId:selected.fdcId}}:undefined;
    const loaded=savedIngredients&&savedIngredients.owner===user?.id&&savedIngredients.description===description&&!catalogueEnabled?savedIngredients.ingredients:undefined;
    const recipeSource=retainedReview?.recipePortion??(recipeAllocation&&recipeAllocation.owner===user?.id?recipeAllocation.source:undefined);
    const complete=ingredients||(retainedReview?[...retainedReview.ingredients,...additionalProducts]:loaded?[...loaded,...products]:catalogueItem?[catalogueItem,...products]:undefined);
    return {mealText:selected?`${selected.grams} g ${selected.description}`:description.trim(),products,...(complete?{ingredients:complete}:{}),mealType:editState?.meal.mealType===null&&mealType===editState.displayType?undefined:mealType,aiConsent,mealContext:{eatenAt:editState&&eatenAt===editState.localTime?new Date(editState.meal.loggedAt).toISOString():new Date(eatenAt).toISOString(),timeZone:editState&&eatenAt!==editState.localTime?currentMealTimeZone():mealTimeZone,portion,symptoms,...(recipeSource?{recipePortion:{...recipeSource,allocationStatus:recipeAllocation&&(recipeAllocation.source.allocationStatus==='edited-portion'||description!==recipeAllocation.description)||products.length?"edited-portion" as const:recipeSource.allocationStatus}}:{}),...((restaurant.trim()||restaurantVisited)?{restaurantContext:{restaurant:restaurant.trim(),market:market.trim(),source:"user-entered-context" as const}}:{})}};
  }
  type ReviewPayload=ReturnType<typeof draftPayload>;
  type AnalysisResult={intelligence:MealIntelligence;nutritionalData:unknown[]};
  type ReviewSnapshot={payload:ReviewPayload;analysis:AnalysisResult;revision:string;basis:string;owner:string;target:{id:string;revision:string}|null};
  const basis=JSON.stringify([editState?.id,editState?.revision,user?.id,description,savedIngredients,products,catalogueEnabled,catalogueSelection.data?.fdcId,catalogueSelection.data?.grams,incomingMassEntry,mealType,eatenAt,portion,symptoms,restaurant,market,restaurantVisited,aiConsent,recipeAllocation]);
  const basisRef=useRef(basis);basisRef.current=basis;
  const [reviewEditing,setReviewEditing]=useState(false);
  const [review,setReview]=useState<ReviewSnapshot|null>(null),[reviewDirty,setReviewDirty]=useState(false),[reviewRejected,setReviewRejected]=useState(false);
  const sourceDraftIncomplete=reviewDirty&&!!retainedReview&&!ingredientSchema.array().min(1).max(20).safeParse(retainedReview.ingredients).success;
  const saveAttempt=useRef<{payload:string;revision:string;key:string;basis:string}|null>(null);
  const reviewMeal=useMutation({mutationFn:async(v:{payload:ReviewPayload;basis:string;owner:string;keepItemFocus?:boolean})=>{
    if(!mounted.current||actor.current!==v.owner)throw Error("The meal review was interrupted. Review the draft in the current account.");
    const target=editState?.owner===v.owner?{id:editState.id,revision:editState.revision}:null;
    const response=await apiRequest("POST","/api/meals/review",v.payload),revision=response.headers.get("X-Bloom-Meal-Review");
    if(!revision||!/^[a-f0-9]{64}$/.test(revision))throw Error("Meal review is unavailable. Your entry has not been saved; retry the review.");
    const analysis=await response.json() as AnalysisResult;
    if(!Array.isArray(analysis.intelligence?.ingredients)||!Array.isArray(analysis.nutritionalData))throw Error("Meal review could not be read. Your entry has not been saved.");
    return{...v,analysis,revision,target};
  },onSuccess:snapshot=>{if(!mounted.current||actor.current!==snapshot.owner||basisRef.current!==snapshot.basis)return;reviewedDraft.current={owner:snapshot.owner,description,products:[...products],ingredients:snapshot.analysis.intelligence.ingredients,catalogueKey,recipePortion:snapshot.payload.mealContext.recipePortion};reviewConfirmationFocus.current=!!review&&review.owner===snapshot.owner&&!reviewEditing&&!snapshot.keepItemFocus;setReview(snapshot);setReviewEditing(false);setReviewDirty(false);setReviewRejected(false);}});
  function confirmation(snapshot:ReviewSnapshot){return{...snapshot.payload,ingredients:snapshot.analysis.intelligence.ingredients,aiConsent:false,reviewed:true as const,...(snapshot.target?{expectedMealRevision:snapshot.target.revision}:{})};}
  const save=useMutation({mutationFn:async(v:{snapshot:ReviewSnapshot;payload:ReturnType<typeof confirmation>;key:string})=>{
    if(!mounted.current||actor.current!==v.snapshot.owner)throw Error("The meal save was interrupted. Review the entry in the current account.");
    const response=await apiRequest(v.snapshot.target?"PUT":"POST",v.snapshot.target?`/api/meals/${encodeURIComponent(v.snapshot.target.id)}/confirm`:"/api/meals/confirm",v.payload,{"Idempotency-Key":v.key,"If-Match":`"${v.snapshot.revision}"`});
    const meal=await response.json() as Meal;
    if(typeof meal.id!=="string")throw Error("The save response could not be read. Check your journal or retry this same entry.");
    return meal;
  },onSuccess:(meal,v)=>{
    if(!mounted.current||actor.current!==v.snapshot.owner||saveAttempt.current?.key!==v.key)return;
    saveAttempt.current=null;
    if(basisRef.current!==v.snapshot.basis){toast({title:"Previous entry saved",description:"Your newer draft is still here. Check the journal before logging it."});return;}
    reviewedDraft.current=null;setSavedMeal(meal);setReview(null);setReviewDirty(false);setReviewRejected(false);setDescription("");setProducts([]);setSavedIngredients(null);setRecipeAllocation(null);
    setPhotoVisited(false);setMethodNotice("");setRestaurant("");setMarket("Canada");setRestaurantVisited(false);setPickerVisited(false);changeMethod(null);setToolsOpen(false);window.history.replaceState(null,"","/log-meal");setCatalogueEnabled(false);
  },onError:error=>{if(error instanceof ApiRequestError&&error.status===409)setReviewRejected(true);},onSettled:refreshMealSources});
  const saveUnknown=save.isError&&(!(save.error instanceof ApiRequestError)||save.error.status>=500);
  const saveDeleted=save.isError&&save.error instanceof ApiRequestError&&save.error.code==='MEAL_SAVE_DELETED';
  const inputFrozen=save.isPending||reviewMeal.isPending||saveUnknown;
  const frozenDraft=useRef(false);frozenDraft.current=inputFrozen;
  function applyRecipePortion(source:RecipePortion,ingredients:Ingredient[],expectedOwner:string,expectedBasis:string){
    if(!user||!mounted.current||actor.current!==expectedOwner||expectedOwner!==user.id||frozenDraft.current||basisRef.current!==expectedBasis)return false;
    const text=`${source.consumedServings} of ${source.preparedServings} equal portions of ${source.recipe.name}`;
    reviewedDraft.current=null;recipeReviewIntent.current={owner:user.id,description:text,sourceRevision:source.sourceRevision};
    setDescription(text);setSavedIngredients({owner:user.id,description:text,ingredients});setRecipeAllocation({owner:user.id,source,description:text});setProducts([]);setCatalogueEnabled(false);setReview(null);setReviewDirty(false);setReviewRejected(false);setAIConsent(false);setRecipeNotice('');return true;
  }
  useEffect(()=>{setRecipeReplacement(null);setRecipeNotice('');},[user?.id]);
  useEffect(()=>{
    const proposal=readRecipePortionTransfer({kind:'bloom-recipe-portion-v1',key:portionKey.current},portionSession.recipeTransfer,user?.id);
    if(!captureActive||!proposal||proposal.key===seenPortionKey.current||inputFrozen||savedMeal||editId)return;
    let cancelled=false;const expectedBasis=basis;
    void(async()=>{if(!await validRecipeAllocation(proposal.source,proposal.ingredients)){if(!cancelled)setRecipeNotice('The batch source is unavailable. Review the actual foods directly.');return;}
      if(cancelled||!mounted.current||actor.current!==proposal.owner||basisRef.current!==expectedBasis||frozenDraft.current)return;
      const pristine=!description.trim()&&!products.length&&!savedIngredients&&!review&&!catalogueEnabled;
      if(pristine){if(!applyRecipePortion(proposal.source,proposal.ingredients,proposal.owner,expectedBasis))return;}
      else setRecipeReplacement({owner:proposal.owner,basis:expectedBasis,source:proposal.source,ingredients:proposal.ingredients});
      seenPortionKey.current=proposal.key;portionSession.consumeRecipe(proposal.key);
    })();return()=>{cancelled=true;};
  },[captureActive,incomingMassState,portionSession.recipeTransfer,user?.id,basis,inputFrozen,savedMeal,editId]);

  const recipeAwaitingPortion=!!recipe&&!editId&&!recipeManual&&!(recipeAllocation&&recipeAllocation.owner===user?.id)&&description===recipeDescription&&!products.length&&!catalogueEnabled;
  useEffect(()=>{
    const intent=recipeReviewIntent.current;if(!intent)return;recipeReviewIntent.current=null;
    if(!user||!mounted.current||actor.current!==intent.owner||intent.owner!==user.id||intent.description!==description||recipeAllocation?.source.sourceRevision!==intent.sourceRevision||frozenDraft.current||!Number.isFinite(Date.parse(eatenAt)))return;
    reviewMeal.mutate({payload:draftPayload(),basis,owner:user.id});
  },[basis,recipeAllocation,user?.id]);
  useEffect(()=>{marketInitialized.current=false;setMarketTouched(false);setMarket("Canada");},[user?.id]);
  useEffect(()=>{if(settingsReady&&!marketInitialized.current&&!marketTouched&&!inputFrozen&&!review){setMarket(settings.practical.region||"Canada");marketInitialized.current=true;}},[settingsReady,settings.practical.region,marketTouched,inputFrozen,review]);
  const sameReview=!!review&&review.basis===basis&&review.owner===user?.id;
  const reviewSurface=!!review&&review.owner===user?.id&&!reviewEditing;
  const reviewCurrent=sameReview&&!saveDeleted&&!reviewDirty&&!reviewRejected&&!reviewMeal.isPending&&!reviewMeal.isError;
  useLayoutEffect(()=>{if(!reviewSurface)return;reviewHeading.current?.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});},[reviewSurface]);
  useLayoutEffect(()=>{if(!reviewCurrent||!reviewSurface||!reviewConfirmationFocus.current)return;reviewConfirmationFocus.current=false;const button=document.querySelector<HTMLButtonElement>('[data-testid="button-save-meal"]');button?.focus({preventScroll:true});button?.scrollIntoView({block:'nearest'});},[reviewCurrent,reviewSurface]);
  const reconnect=useReconnectRetry({actorId:user?.id,attemptKey:save.variables?.key,eligible:saveUnknown&&sameReview&&saveAttempt.current?.key===save.variables?.key&&save.variables?.snapshot.owner===user?.id,retry:()=>{const attempt=save.variables;if(attempt&&mounted.current&&actor.current===attempt.snapshot.owner&&saveAttempt.current?.key===attempt.key)save.mutate(attempt);}});
  const previewNutrition=review?mealNutritionSummary([review.analysis]):null;
  const savedNutrition=savedMeal?mealNutritionSummary([savedMeal]):null;
  const recordedFoods=Array.isArray((savedMeal?.intelligence as MealIntelligence|undefined)?.ingredients)?(savedMeal!.intelligence as MealIntelligence).ingredients:[];
  const nutritionOverview=(summary:ReturnType<typeof mealNutritionSummary>)=><MealNutritionSummary summary={summary} energyUnit={settings.displayUnits.energy}/>;
  function confirmReview(){if(!review||!reviewCurrent||save.isPending)return;const payload=confirmation(review),serialized=JSON.stringify(payload);if(saveAttempt.current?.payload!==serialized||saveAttempt.current.revision!==review.revision)saveAttempt.current={payload:serialized,revision:review.revision,key:crypto.randomUUID(),basis:review.basis};save.mutate({snapshot:review,payload,key:saveAttempt.current.key});}
  if(editId&&(!editState||editState.owner!==user?.id||editState.id!==editId))return <main className="meal-page"><h1>Edit meal</h1>{editSource.isError?<><p role="alert">The saved meal could not load. Your journal entry has not changed.</p><Button onClick={()=>editSource.refetch()}>Retry meal details</Button></>:<p role="status">Loading the saved foods and portions…</p>}<Link href="/nutrition" className="text-link">Back to food journal</Link></main>;
  const hasFoodDraft=!!(description.trim()||products.length||catalogueEnabled||savedIngredients||editState||review);
  const methodChooser=<FoodEntryChooser compact methods={availableMethods} selected={method} disabled={inputFrozen||sourceDraftIncomplete} onSelect={next=>{setSavedMeal(null);changeMethod(next);}}/>;
  const confirmationFields=<>
    <p className="review-state" role="status">{saveUnknown?'Save not confirmed. Retry this same entry to check it without a duplicate.':save.isPending?'Saving…':reviewCurrent?'Ready to save.':'Review changes before saving.'}</p>
    {save.isError&&!saveUnknown&&!reviewRejected&&!saveDeleted&&<p role="alert">{save.error.message}</p>}
    {saveDeleted&&<><p role="alert">This meal was deleted. Your draft is retained.</p><Button type="button" variant="outline" onClick={()=>{saveAttempt.current=null;setReview(null);setReviewEditing(true);setReviewRejected(false);save.reset();}}>Start a new entry from this draft</Button></>}
        {reviewRejected&&!saveDeleted&&<><p role="alert">The source changed. Update the review before saving.</p>{editState&&<Button type="button" variant="outline" onClick={async()=>{const result=await editSource.refetch();if(result.isSuccess){setEditState(null);setReview(null);setReviewRejected(false);}}}>Reload saved meal (replace this draft)</Button>}</>}
        <Button type="button" className="w-full h-12" disabled={!reviewCurrent||save.isPending} onClick={confirmReview} data-testid="button-save-meal">{save.isPaused?"Waiting for connection…":save.isPending?"Saving your meal…":saveUnknown?"Retry saving my meal":editState?"Save changes":"Save meal"}</Button>
        {saveUnknown&&!reconnect.online&&<div className="space-y-2"><label className="flex items-start gap-2"><input type="checkbox" checked={reconnect.enabled} onChange={e=>reconnect.arm(e.target.checked)}/>Retry this reviewed save when the connection returns</label><p className="panel-note">Keep this page open. This option retains the same save for this account during this visit.</p></div>}        <Button type="button" variant="ghost" disabled={inputFrozen} onClick={()=>{setReviewEditing(true);requestAnimationFrame(()=>{const input=document.getElementById('food-input');input?.scrollIntoView({block:'center'});input?.focus();});}}>Edit description</Button>
  </>;
  const timeProvenance=<span className="block text-xs text-muted-foreground">{editState?`Shown in device local time. Original source time zone: ${mealTimeZone||"not recorded"}. Changing the date uses this device’s time zone.`:mealTimeZone?`Device time zone: ${mealTimeZone}`:"Device local time; source time zone unavailable."}</span>;
  const mealContextFields=<fieldset disabled={inputFrozen} className="meal-context-fields"><legend className="sr-only">Meal type and time</legend><MealTypeSelector compact={reviewSurface} selected={mealType} onChange={setMealType}/>
          <div className="review-meal-time">
            <label>
              Date & time
              <input
                className="bloom-input w-full"
                type="datetime-local"
                value={eatenAt}
                onChange={(e) => setEatenAt(e.target.value)}
                required
              />
              {!reviewSurface&&<details className="meal-time-provenance"><summary>Time zone</summary>{timeProvenance}</details>}
            </label>
          </div>
  </fieldset>;
  return (
    <main className={`meal-page bloom-food-editorial bloom-food-composer ${reviewSurface?'is-review':''} ${recipe&&!recipeManual&&!reviewSurface?'is-portion':''}`}>

      {incomingDraftNotice&&<p role="status" className="panel-note">{incomingDraftNotice}</p>}
      {incomingMassState?.kind==='bloom-recipe-portion-v1'&&seenPortionKey.current!==incomingMassState.key&&!readRecipePortionTransfer(incomingMassState,portionSession.recipeTransfer,user?.id)&&<p role="status">This batch proposal is no longer available. Return to the plan to review it again.</p>}
      {portionSession.recipeTransfer&&portionSession.recipeTransfer.owner===user?.id&&(inputFrozen||savedMeal||editId)&&<p role="status">Your batch portion is ready. Your existing Food entry is retained.</p>}
      {!reviewSurface&&<Link href="/nutrition" className="text-link food-workspace-back"><ArrowLeft size={16} /> Food workspace</Link>}
      {!reviewSurface&&<div className="meal-page-heading bloom-food-page-heading">
        <span className="panel-icon">
          <Utensils size={24} />
        </span>
        <h1>{editState?"Edit meal":reviewEditing?"Meal details":recipe&&!recipeManual&&!savedMeal?"Your portion":"Add food"}</h1>
        <p className="muted">
          {recipe&&!recipeManual&&!savedMeal?"Confirm how much of the actual batch you ate.":"Add foods, then review your portions."}
        </p>
      </div>}
      {savedMeal && (
        <section className="bloom-panel saved-meal bloom-food-confirmation" role="status">
          <h2 ref={savedHeading} tabIndex={-1} className="flex items-center gap-2">
            <CheckCircle2 size={20} /> Your meal is saved.
          </h2>
          {<><p className="my-3">{recordedFoods.length?`${recordedFoods.length} reviewed food entries recorded.`:'Your meal description is recorded.'}</p>
          <details className="confirmation-source"><summary>Saved foods & original description</summary><ul>{recordedFoods.map((food,index)=><li key={index}>{food.name} · {food.product?`${food.product.servings} labelled servings${food.grams===null?'':` · ${foodMass(food.grams,settings.displayUnits.foodWeight)}`}`:food.household?.selected?`${food.household.quantity??"?"} × ${food.household.selected.replace(/^1 /,"")} · estimated ${foodMass(food.grams,settings.displayUnits.foodWeight)}`:food.grams===null?'Amount unknown':foodMass(food.grams,settings.displayUnits.foodWeight)}<IngredientMassEntry source={food.massEntry}/></li>)}</ul><p className="panel-note">Original description: {savedMeal.mealText}</p></details></>}
          {recordedMealTime(savedMeal.loggedAt,savedMeal.mealContext)&&<p className="panel-note">Recorded meal time: {recordedMealTime(savedMeal.loggedAt,savedMeal.mealContext)}</p>}
          {recipePortionSchema.safeParse((savedMeal.mealContext as any)?.recipePortion).success&&<details><summary>Recipe portion source</summary><p>{(savedMeal.mealContext as any).recipePortion.recipe.name} · {(savedMeal.mealContext as any).recipePortion.consumedServings} of {(savedMeal.mealContext as any).recipePortion.preparedServings} equal servings · {(savedMeal.mealContext as any).recipePortion.allocationStatus==='edited-portion'?'Amounts adjusted after portioning':'Equal batch portions'}</p></details>}
          {savedNutrition&&nutritionOverview(savedNutrition)}
          {savedNutrition?.isPartial&&<p className="panel-note">Some nutrient values are unavailable. Any shown amounts are known contributions only.</p>}
          <div className="flex flex-wrap items-center gap-3 mt-4"><Link href="/" className="hero-button">View Today</Link><Button type="button" variant="outline" onClick={()=>{setSavedMeal(null);setEditState(null);changeMethod("describe");setToolsOpen(false);}}>Add another meal</Button></div>
          <Link href={`/nutrition?meal=${encodeURIComponent(savedMeal.id)}`} className="text-link mt-5">
            View your food journal{" "}
            <ArrowLeft size={16} className="rotate-180" />
          </Link>
        </section>
      )}
      {recipe&&!editId&&!savedMeal&&!recipeManual&&!reviewSurface&&<RecipePortionEntry key={`${user?.id}:${recipe.id}`} applied={!!recipeAllocation&&recipeAllocation.owner===user?.id} recipe={recipe} disabled={inputFrozen||!!recipeReplacement||!user} onApply={(source,ingredients)=>{
        if(!user||!mounted.current||actor.current!==user.id||frozenDraft.current||basisRef.current!==basis)return;
        const pristine=description===recipeDescription&&!products.length&&!savedIngredients&&!review;
        if(!pristine){setRecipeReplacement({owner:user.id,basis,source,ingredients});return;}
        applyRecipePortion(source,ingredients,user.id,basis);
      }} onManual={()=>{if(!user||!mounted.current||actor.current!==user.id||frozenDraft.current)return;if(recipeAllocation&&recipeAllocation.owner===user.id)setRecipeAllocation({...recipeAllocation,source:{...recipeAllocation.source,allocationStatus:"edited-portion"}});if(description===recipeDescription&&!products.length&&!review)setDescription('');setRecipeManual(true);requestAnimationFrame(()=>document.getElementById('food-input')?.focus());}}/>}
      {recipeNotice&&!savedMeal&&<p role="status">{recipeNotice}</p>}
      <AlertDialog open={captureActive&&!!recipeReplacement&&recipeReplacement.owner===user?.id} onOpenChange={open=>{if(!open)setRecipeReplacement(null);}}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Replace this draft?</AlertDialogTitle><AlertDialogDescription>Your current foods will be replaced with this recipe portion. Nothing is saved until you confirm the meal.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Keep draft</AlertDialogCancel><AlertDialogAction disabled={inputFrozen} onClick={()=>{const proposal=recipeReplacement;if(proposal&&!applyRecipePortion(proposal.source,proposal.ingredients,proposal.owner,proposal.basis))setRecipeNotice('Your draft changed. Review the portion again.');setRecipeReplacement(null);}}>Replace &amp; review</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
      {!savedMeal&&!reviewSurface&&!recipeAwaitingPortion&&!hasFoodDraft&&methodChooser}
      {!savedMeal&&!reviewSurface&&!recipeAwaitingPortion&&<form
        className="bloom-panel space-y-6 bloom-food-form"
        onSubmit={(e) => {
          e.preventDefault();
          if ((description.trim() || products.length || catalogueEnabled&&catalogueSelection.data) && !recipeAwaitingPortion && !inputFrozen && user && (!catalogueEnabled||!!catalogueSelection.data))
            reviewMeal.mutate({payload:draftPayload(),basis,owner:user.id});
        }}
      >
        <fieldset disabled={inputFrozen} className="space-y-6">
          <legend className="sr-only">Meal details</legend>
          <h2 className="sr-only">Meal details</h2>
          {savedIngredients&&<p className="panel-note">{savedIngredients.description===description?"Saved ingredient identities and portions are loaded. Use Review meal to adjust individual amounts before saving.":"The description changed. Review it again to identify the new foods; the saved ingredients will not be reused."}</p>}
          {(restaurant||restaurantVisited)&&<p className="panel-note">Restaurant context (entered by you): {restaurant||"restaurant not specified"} · {market||"market not specified"}. This context does not verify the nutrition source.</p>}
          {mealContextFields}
          <div className="space-y-2">
            {!catalogueEnabled&&<><Label htmlFor="food-input">What did you eat?</Label>
            <Textarea
              id="food-input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="For example: 2 slices of pepperoni pizza"
              className="min-h-32 text-base"
              maxLength={2000}
              required={!products.length&&!catalogueEnabled}
              data-testid="input-food-description"
            />
            <p className="text-xs text-muted-foreground">
              Use amounts you know, such as slices, cups or grams. Review before saving.
            </p></>}
          </div>
          <details className="workspace-disclosure">
            <summary>Optional details & symptom check-in</summary>
            <div className="space-y-5 pt-4">
            <label className="block">
              Portion context
              <select
                className="bloom-input w-full"
                value={portion}
                onChange={(e) => setPortion(e.target.value as any)}
              >
                <option value="specified">Amounts in description</option>
                <option value="small">Small</option>
                <option value="medium">Medium</option>
                <option value="large">Large</option>
              </select>
            </label>
          <p className="panel-note">
            Portion labels are saved as context; they do not automatically
            multiply nutrients. Common portions can be estimated; review and
            choose household portions or correct the calculated amounts in the review before saving.
          </p>
          <fieldset className="space-y-3">
            <legend>Optional symptom check-in</legend>
            {(["bloating", "energy", "comfort", "clarity"] as const).map(
              (key) => (
                <div key={key}>
                  <label>
                    <input
                      type="checkbox"
                      checked={symptoms[key] !== null}
                      onChange={(e) =>
                        setSymptoms({
                          ...symptoms,
                          [key]: e.target.checked ? 5 : null,
                        })
                      }
                    />{" "}
                    Record{" "}
                    {key === "comfort"
                      ? "digestive comfort"
                      : key === "clarity"
                        ? "mental clarity"
                        : key}
                  </label>
                  {symptoms[key] !== null && (
                    <label className="flex gap-3 items-center">
                      <input
                        aria-label={`${key} level`}
                        type="range"
                        min="0"
                        max="10"
                        value={symptoms[key]!}
                        onChange={(e) =>
                          setSymptoms({
                            ...symptoms,
                            [key]: Number(e.target.value),
                          })
                        }
                      />
                      <span>{symptoms[key]}/10</span>
                    </label>
                  )}
                </div>
              ),
            )}
          </fieldset>
          {aiStatus.data?.ai?.features?.ingredientParsing && <>
          <label className="block text-sm">
            <input
              type="checkbox"
              checked={aiConsent}
              onChange={(e) => setAIConsent(e.target.checked)}
            />{" "}
            Use optional AI ingredient parsing. Sends this meal description to
            the configured AI provider; nutrient numbers come from food
            databases.
          </label>
          </>}
            </div>
          </details>
          {save.isError && (
            <div role="alert" className="space-y-2">
              <p className="font-semibold">{saveUnknown?"We couldn’t confirm your meal was saved.":"Your meal could not be saved."}</p>
              <p>{save.error.message}</p>
              <p>{saveDeleted?"The deleted meal will stay deleted. You can use this draft to review and confirm a separate new entry.":saveUnknown?"Your details are locked while this page stays open. Retry this same reviewed entry to recover the save without a duplicate, or check your journal in case it arrived.":"Your details are retained. Review the current source again before confirming."}</p>
              {saveDeleted&&<Button type="button" variant="outline" onClick={()=>{saveAttempt.current=null;setReview(null);setReviewRejected(false);save.reset();requestAnimationFrame(()=>document.getElementById('food-input')?.focus());}}>Start a new entry from this draft</Button>}
              <Link href="/nutrition" className="text-link" target="_blank" rel="noopener">Check journal in a new tab</Link>
            </div>
          )}
          {reviewMeal.isError&&<p role="alert">{reviewMeal.error.message}</p>}
          {reviewMeal.isPaused&&<p role="status">Waiting for a connection to review this draft. Keep this page open.</p>}
          <Button className="w-full h-12" disabled={recipeAwaitingPortion||saveDeleted||(!description.trim()&&!products.length&&!(catalogueEnabled&&catalogueSelection.data))||(catalogueEnabled&&!catalogueSelection.data)||inputFrozen||!user} data-testid="button-review-meal">{reviewMeal.isPaused?"Waiting to review…":reviewMeal.isPending?"Reviewing meal…":"Review meal"}</Button>
        </fieldset>
      </form>}
      {!savedMeal&&!reviewSurface&&!recipeAwaitingPortion&&hasFoodDraft&&methodChooser}
      {!savedMeal&&!reviewSurface&&!recipeAwaitingPortion&&<details className="bloom-panel bloom-food-tools" open={toolsOpen} onToggle={event=>setToolsOpen(event.currentTarget.open)}><summary>Add food another way</summary>{sourceDraftIncomplete&&<p role="status">Finish the food name and amount fields before adding another source. Your ingredient draft is retained below.</p>}      <fieldset hidden={!!savedMeal} disabled={inputFrozen||sourceDraftIncomplete} className="space-y-3">
      <legend className="sr-only">Choose foods to log</legend>
      {params.get("template")&&<SavedMealSource id={params.get("template")!} servings={Number(params.get("servings")??1)} onLoad={(text,ingredients)=>{if(!user||inputFrozen)return;setDescription(text);setProducts([]);setCatalogueEnabled(false);setSavedIngredients({owner:user.id,description:text,ingredients});setReview(null);setReviewDirty(false);setReviewRejected(false);setSavedMeal(null);changeMethod("describe");requestAnimationFrame(()=>document.getElementById("food-input")?.focus());}}/>}
      <section className={`space-y-3 ${!method?"food-entry-selection":""}`}>
        <h2 ref={chooserHeading} tabIndex={-1} className={!method?"sr-only":undefined}>{method?foodEntryMethods.find(m=>m.id===method)?.label:"How would you like to add food?"}</h2>
        {method&&<Button type="button" className="max-w-full whitespace-normal h-auto min-h-11" variant="outline" onClick={()=>changeMethod(null)}>Change method / add another item</Button>}
        {<RecentMealSource disabled={inputFrozen||!!description.trim()||products.length>0||catalogueEnabled||!!savedIngredients} onLoad={(text,ingredients,context)=>{if(!user||inputFrozen||description.trim()||products.length||catalogueEnabled||savedIngredients)return;setDescription(text);setSavedIngredients({owner:user.id,description:text,ingredients});setReview(null);setReviewDirty(false);setReviewRejected(false);setSavedMeal(null);setRestaurant(context?.restaurant||"");setMarket(context?.market||"Canada");setRestaurantVisited(!!context);changeMethod("describe");requestAnimationFrame(()=>document.getElementById("food-input")?.focus());}}/>}

        <p className="panel-note">Selected items and your description stay in this draft. Save only when ready.</p>
        {methodNotice&&<p role="status">{methodNotice}</p>}
        {photoVisited&&photoPreview&&<div hidden={method!=='photo'}><DevelopmentPhotoPreview feature={photoPreview}/></div>}
        {method==="describe"&&<div className="space-y-3"><p>Type foods and amounts in the shared meal review below. Selected products are counted separately.</p><FoodCapture voiceOnly onDescription={text=>setDescription(current=>[current,text].filter(Boolean).join("; "))} onProduct={()=>{}}/></div>}
        {method==="describe"&&<div className="space-y-3"><Button type="button" className="max-w-full whitespace-normal h-auto min-h-11" variant="outline" aria-expanded={restaurantVisited} aria-controls="restaurant-context" onClick={()=>setRestaurantVisited(value=>!value)}>Log a restaurant meal</Button>{restaurantVisited&&<div id="restaurant-context" className="space-y-3"><p className="panel-note">Describe what you ate below. Restaurant names add context; menu item search is not available.</p><RestaurantEntry recent={recentRestaurants} name={restaurant} region={market} onName={setRestaurant} onRegion={value=>{setMarketTouched(true);setMarket(value);}}/><details><summary>Why?</summary><p>Names do not verify menu nutrition or allergens. Generic food matches are estimates. To use published nutrition, add it as a private label through Search foods; missing values stay unknown.</p></details></div>}</div>}

        {products.length>=10&&<p role="alert">This meal supports up to 10 labelled products. Save the meal or remove one before adding another.</p>}
        {pickerVisited&&<div hidden={!pickerActive}><ProductPicker initialKind="food" onDescribeIngredients={()=>{changeMethod("describe");requestAnimationFrame(()=>document.getElementById("food-input")?.focus());}} active={pickerActive} showBarcode={method==="barcode"} pending={products.length>=10} onPick={i=>{setProducts(v=>v.length>=10?v:[...v,i]);changeMethod(null);}} initialQuery={productQuery||description.slice(0,120)} autoSearch={!!productQuery}/></div>}
      </section>
      {additionalProducts.length > 0 && (
        <section className="space-y-3">
          <h2>Selected products</h2>
          <p>
            These products are counted separately. In the meal description,
            include only other foods to avoid counting the same product twice.
          </p>
          {additionalProducts.map((i, index) => (
            <p key={index}>
              {i.name} · {i.product!.servings} labelled serving(s){" "}
              <button
                type="button"
                className="text-link"
                onClick={() =>
                  setProducts((v) => v.filter((_, n) => n !== index+(retainedReview?.products.length||0)))
                }
              >
                Remove
              </button>
            </p>
          ))}
          <Button
            className="whitespace-normal h-auto max-w-full"
            type="button"
            variant="outline"
            onClick={() => setDescription("")}
          >
            Use selected products as the whole entry
          </Button>
        </section>
      )}
      {catalogueEnabled&&<section className="bloom-panel space-y-3"><h2>Selected catalogue food</h2>{catalogueSelection.isLoading&&<p role="status">Loading your selected food…</p>}{catalogueSelection.error&&<p role="alert">The selected record could not load. Return to Explore or describe the food manually.</p>}{catalogueSelection.data&&<p>{foodMass(catalogueSelection.data.grams, settings.displayUnits.foodWeight)} {catalogueSelection.data.description}. This exact USDA record will be used when you save.</p>}<Button type="button" variant="outline" onClick={()=>setCatalogueEnabled(false)}>Use a different food or description</Button></section>}
      <Link href="/saved-meals" className="text-link">Choose a saved meal</Link>
      </fieldset>
      </details>}
      {review&&reviewSurface&&<section className="bloom-panel space-y-4 meal-review bloom-food-review" aria-labelledby="meal-review-heading">
        <h1 id="meal-review-heading" ref={reviewHeading} tabIndex={-1}>Review meal</h1><p className="review-subtitle">Confirm foods, amounts and time.</p>


        {review.payload.mealContext.recipePortion&&<p className="panel-note">{review.payload.mealContext.recipePortion.consumedServings} of {review.payload.mealContext.recipePortion.preparedServings} batch servings. {review.payload.mealContext.recipePortion.allocationStatus==='edited-portion'?'Foods edited after portioning; actual reviewed amounts apply.':''}</p>}
        <MealAnalysis analysis={review.analysis.intelligence} nutritionSummary={reviewCurrent&&previewNutrition?nutritionOverview(previewNutrition):null} confirmationShortcut={reviewCurrent?<button type="button" className="text-link min-h-11" onClick={()=>{const save=document.querySelector<HTMLButtonElement>('[data-testid="button-save-meal"]');save?.focus();save?.scrollIntoView({block:"center"});}}>Go to confirmation ↓</button>:null} preview contextFields={mealContextFields} sourceContext={timeProvenance} confirmation={confirmationFields} contextValid={Number.isFinite(Date.parse(eatenAt))} onDraftChange={(dirty,ingredients)=>{setReviewDirty(dirty);if(dirty&&ingredients&&reviewedDraft.current?.owner===user?.id)reviewedDraft.current={...reviewedDraft.current,ingredients};}} onRecalculate={(ingredients,options)=>{if(inputFrozen||saveDeleted||!user||!Number.isFinite(Date.parse(eatenAt)))return;const payload=draftPayload(ingredients);if((reviewDirty||JSON.stringify(ingredients)!==JSON.stringify(review.analysis.intelligence.ingredients))&&payload.mealContext.recipePortion)payload.mealContext.recipePortion={...payload.mealContext.recipePortion,allocationStatus:"edited-portion"};reviewMeal.mutate({payload:{...payload,aiConsent:false},basis,owner:user.id,keepItemFocus:options?.keepItemFocus});}} pending={reviewMeal.isPending} disabled={save.isPending||saveUnknown||saveDeleted} current={reviewCurrent}/>

      </section>}
      {savedMeal && <SaveMealButton meal={savedMeal}/>}
      {savedMeal&&<Link className="text-link" href={`/log-meal?edit=${encodeURIComponent(savedMeal.id)}`} onClick={()=>{setEditState(null);setSavedMeal(null);}}>Edit this meal</Link>}
      {Boolean(savedMeal?.intelligence) && (
        <MealAnalysis
          key={savedMeal!.id}
          analysis={savedMeal!.intelligence as MealIntelligence}
        />
      )}
      <p className="panel-note text-center">
        Nutrition values are estimates from the nutrition provider.
      </p>
    </main>
  );
}
