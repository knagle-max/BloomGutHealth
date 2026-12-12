import {accountContextGuard,AccountContextChangedError} from "@/lib/request-actor";
import {useAuth} from "@/lib/auth";
import { useState, useEffect, useLayoutEffect, useRef, useId } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, ApiRequestError, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import {
  nutrientDefinitions,
  type Ingredient,
} from "@shared/meal-intelligence";
import { productResponseSchema, productListResponseSchema, productSearchResponseSchema, readProductResponse, productIngredient, replacementLabelAmount, privateLabelSaveCommandSchema,type PrivateLabelSaveCommand,type Product } from "@shared/products";
import { productMatchStatus, homePreparedQuery, isHomePreparedSource } from "@shared/product-search";
import BarcodeScanner from "./BarcodeScanner";
import { productSearchText, normalizeBarcode, canonicalBarcode, isBarcodeSearch } from "@shared/barcodes";
class LabelDraftError extends Error {}
type LabelAttempt={owner:string;signature:string;command:PrivateLabelSaveCommand};
export default function ProductPicker({
  onPick,
  initialQuery = "",
  initialKind = "all",
  autoSearch = false,
  confirmLabel = "Use selected product & amount",
  pending = false,
  servingsLabel = "Servings eaten",
  startScanner = false,
  active = true,
  showBarcode = true,
  initialGrams,
  lockKind = false,
  onDescribeIngredients,
  onSelectLabel,
}: {
  onPick: (i: Ingredient,source?:Product) => void;
  initialQuery?: string;
  initialKind?: "all"|"food"|"supplement";
  autoSearch?: boolean;
  confirmLabel?: string;
  pending?: boolean;
  servingsLabel?: string;
  startScanner?: boolean;
  active?: boolean;
  showBarcode?: boolean;
  initialGrams?:number|null;
  lockKind?:boolean;
  onDescribeIngredients?:()=>void;
  /** Identity only: selecting a label does not propose or consume any amount. */
  onSelectLabel?:(product:Product)=>void;
}) {
  const [query, setQuery] = useState(productSearchText(initialQuery)),
    [kind, setKind] = useState<"all" | "food" | "supplement">(initialKind),
    [variants, setVariants] = useState<Product[]>([]),
    [choice, setChoice] = useState<Product | null>(null),
    [servings, setServings] = useState(1),
    [manual, setManual] = useState(false),
    [error, setError] = useState("");
  const labelAttempt=useRef<LabelAttempt|null>(null),mounted=useRef(true);
  const[labelError,setLabelError]=useState(""),[labelUnknown,setLabelUnknown]=useState(false);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
  const [manualFields,setManualFields]=useState<string[]>([]),[manualField,setManualField]=useState("");
  const [amountReviewRequired,setAmountReviewRequired]=useState(false),[amountReviewed,setAmountReviewed]=useState(false);
  const [amountBasis,setAmountBasis]=useState(initialGrams);
  function initialiseAmount(product:Product|null){
    const amount=replacementLabelAmount(product?.servingGrams??null,initialGrams);
    setServings(amount.servings);setAmountReviewRequired(amount.requiresReview);setAmountReviewed(false);setAmountBasis(initialGrams);
  }
  function chooseProduct(product:Product|null){choiceOwner.current=user?.id;setChoice(product);initialiseAmount(product);}
  useEffect(()=>{if(choice&&!Object.is(amountBasis,initialGrams))initialiseAmount(choice);},[initialGrams,amountBasis,choice]);
  const started = useRef(false);
  const lookupEpoch=useRef(0);
  const {user}=useAuth();const actor=useRef(user?.id),choiceOwner=useRef(user?.id);actor.current=user?.id;
  useEffect(()=>()=>{lookupEpoch.current++;},[]);
  const resultId=useId();
  const [submittedQuery,setSubmittedQuery]=useState(initialQuery);
  const manualForm=useRef<HTMLFormElement>(null),pendingManualFocus=useRef<string|null>(null);
  // Focus at the same DOM commit that exposes the field. A delayed animation
  // callback can otherwise steal focus after typing has begun in another input.
  useLayoutEffect(()=>{const key=pendingManualFocus.current;if(!key)return;pendingManualFocus.current=null;manualForm.current?.querySelector<HTMLInputElement>(`input[name="${key}"]`)?.focus();},[manualFields]);
  useEffect(()=>{if(manual)manualForm.current?.querySelector<HTMLInputElement>('input[name="name"]')?.focus();},[manual]);
  const search = useMutation({
    mutationFn: async (override?:string)=>{
      accountContextGuard(user?.id??null)();resolve.reset();
      const submitted=override||query,epoch=++lookupEpoch.current,owner=user?.id;
      setSubmittedQuery(submitted);setVariants([]);chooseProduct(null);setError("");
      const response=await apiRequest("GET","/api/products/search?"+new URLSearchParams({q:submitted,kind}));
      return {...readProductResponse(productSearchResponseSchema,await response.json()),epoch,submitted,owner};
    },
    onSuccess:result=>{
      if(result.epoch!==lookupEpoch.current||result.owner!==actor.current)return;
      if(normalizeBarcode(result.submitted)&&result.products.length===1)resolve.mutate(result.products[0]);
    },
  });
  const searchResult=search.data?.epoch===lookupEpoch.current&&search.data.owner===user?.id?search.data:undefined;
  const resultQuery=searchResult?.query?.original||submittedQuery;
  const allPossible=!!searchResult?.products.length&&searchResult.products.every(p=>productMatchStatus(p,resultQuery)==="possible");
  const resolve = useMutation({
    mutationFn:async(p:Product)=>{
      const epoch=lookupEpoch.current,owner=user?.id;accountContextGuard(owner??null)();setVariants([]);chooseProduct(null);setError("");
      const response=await apiRequest("GET",`/api/products/${p.source}/${encodeURIComponent(p.id)}${p.source==='dsld'&&p.barcode?'?'+new URLSearchParams({barcode:p.barcode}):''}`);
      return {...readProductResponse(productListResponseSchema,await response.json()),epoch,owner};
    },
    onSuccess:result=>{
      if(result.epoch!==lookupEpoch.current||result.owner!==actor.current)return;
      setVariants(result.products);chooseProduct(result.products[0]||null);
      setError(result.products.length?"":"This source has no supported serving on this label. Enter your package label below.");
    },
  });
  const barcodeIntent=isBarcodeSearch(resultQuery||query);
  const barcodeUnresolved=barcodeIntent&&(search.isError||resolve.isError||!!error||!!searchResult&&!searchResult.products.length);
  const barcodeStatus=searchResult?.barcodeLookup?.status;
  const manualBarcode=normalizeBarcode(query)||(isBarcodeSearch(query)?query.trim().replace(/[\s-]/g,''):'');
  const saved=useQuery<Product[]>({queryKey:["/api/products/saved",user?.id],enabled:!!user,queryFn:async()=>{accountContextGuard(user?.id??null)();return readProductResponse(productResponseSchema.array(),await(await apiRequest("GET","/api/products/saved")).json());}});
  useEffect(()=>{if(autoSearch&&!started.current&&query.length>=2){started.current=true;search.mutate(undefined);}},[]);
  function submitLabel(form:HTMLFormElement){
    if(!user||labelFrozen)return;
    try{
      accountContextGuard(user.id)();
      const d = new FormData(form),
        perServing: Record<string, number> = {};
      for (const [key] of nutrientDefinitions) {
        const v = String(d.get(key) || "").trim();
        if (v !== "") perServing[key] = Number(v);
      }
      const activeName = String(d.get("activeName") || "").trim(),
        activeAmount = String(d.get("activeAmount") || "").trim();
      const input={
          name: String(d.get("name") || ""),
          ...(d.get("barcode") ? {barcode:String(d.get("barcode"))} : {}),
          brand: String(d.get("brand") || ""),
          ...(String(d.get("sourceNote")||"").trim()?{sourceNote:String(d.get("sourceNote")).trim()}:{}),
          servingDescription: String(d.get("servingDescription") || ""),
          servingGrams: d.get("servingGrams")
            ? Number(d.get("servingGrams"))
            : null,
          perServing,
          ...(activeName && activeAmount
            ? {
                otherNutrients: [
                  {
                    name: activeName,
                    amount: Number(activeAmount),
                    unit: String(d.get("activeUnit") || ""),
                  },
                ],
              }
            : {}),
        };

      const parsed=privateLabelSaveCommandSchema.safeParse({version:'private-label-save-v1',intentId:labelAttempt.current?.command.intentId??crypto.randomUUID(),label:input});
      if(!parsed.success)throw new LabelDraftError('Enter a label name, serving and at least one listed amount in the supported units.');
      const signature=JSON.stringify(parsed.data.label);
      if(!labelAttempt.current||labelAttempt.current.owner!==user.id||labelAttempt.current.signature!==signature)labelAttempt.current={owner:user.id,signature,command:{...parsed.data,intentId:crypto.randomUUID()}};
      setLabelError('');runLabelSave(labelAttempt.current);
    }catch(error){setLabelError(error instanceof Error?error.message:'Check the label details.');}
  }
  function runLabelSave(attempt:LabelAttempt){
    if(create.isPending)return;
    const epoch=++lookupEpoch.current;setVariants([]);chooseProduct(null);
    create.mutate({...attempt,epoch});
  }
  const create=useMutation({mutationFn:async(input:LabelAttempt&{epoch:number})=>{
    if(!mounted.current||actor.current!==input.owner)throw new LabelDraftError('Open this label in the current account before saving.');
    const assertCurrent=accountContextGuard(input.owner);assertCurrent();
    const response=await apiRequest('POST','/api/products',input.command);
    const product=readProductResponse(productResponseSchema,await response.json());assertCurrent();
    return{product,epoch:input.epoch,owner:input.owner};
  },onSuccess:({product:p,epoch,owner})=>{
    if(!mounted.current||epoch!==lookupEpoch.current||owner!==actor.current)return;
    try{accountContextGuard(owner)();}catch{return;}
    search.reset();resolve.reset();setError('');setLabelError('');setLabelUnknown(false);labelAttempt.current=null;
    chooseProduct(p);setVariants([p]);setManual(false);
  },onError:error=>{
    if(error instanceof ApiRequestError&&['LABEL_SAVE_DELETED','LABEL_SAVE_CONFLICT'].includes(error.code??''))setLabelUnknown(false);
    else if(!(error instanceof LabelDraftError)&&!(error instanceof AccountContextChangedError)&&(!(error instanceof ApiRequestError)||error.status>=500||error.status===408))setLabelUnknown(true);
  },onSettled:(_data,_error,input)=>{void queryClient.invalidateQueries({queryKey:['/api/products/saved',input.owner]});}});
  const labelUncertain=labelUnknown;
  const labelFrozen=create.isPending||labelUncertain;
  const labelTerminal=create.error instanceof ApiRequestError&&['LABEL_SAVE_DELETED','LABEL_SAVE_CONFLICT'].includes(create.error.code??'');
  const previousOwner=useRef(user?.id);
  useEffect(()=>{if(previousOwner.current===user?.id)return;previousOwner.current=user?.id;lookupEpoch.current++;setChoice(null);setVariants([]);setManual(false);setError("");setLabelError("");setLabelUnknown(false);labelAttempt.current=null;search.reset();resolve.reset();create.reset();},[user?.id]);
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const owner=user?.id;accountContextGuard(owner??null)();
      try { await apiRequest("DELETE", "/api/products/" + encodeURIComponent(id)); }
      // A retry may find an already-removed label after the first reply was lost.
      catch(cause) { if(!(cause instanceof ApiRequestError&&cause.status===404))throw cause; }
      return {id,owner};
    },
    onSuccess: ({id,owner}) => {
      if(owner!==actor.current)return;
      lookupEpoch.current++;search.reset();resolve.reset();
      setVariants(current=>current.filter(p=>!(p.source==="manual"&&p.id===id)));
      setChoice(current=>current?.source==="manual"&&current.id===id?null:current);
      void queryClient.invalidateQueries({ queryKey: ["/api/products/saved"] });
    },
  });
  if(previousOwner.current!==user?.id)return <p role="status">Checking label sources for the current account…</p>;
  if(onSelectLabel&&choice&&choiceOwner.current===user?.id)return <section className="space-y-4" aria-label="Selected supplement label"><div><h3>{choice.name}</h3>{choice.brand&&<p className="panel-note">{choice.brand}</p>}<p>Label serving · {choice.servingDescription||'Not supplied'}</p></div><p className="panel-note">Check the product and formulation against your package.</p><details><summary className="min-h-11">Label & source</summary><dl>{nutrientDefinitions.filter(([key])=>choice.perServing[key]!==undefined).map(([key,name,unit])=><div className="flex justify-between gap-3" key={key}><dt>{name}</dt><dd>{choice.perServing[key]} {unit}</dd></div>)}</dl>{choice.notes.map((note,index)=><p className="panel-note" key={index}>{note}</p>)}{choice.sourceNote&&<p>{choice.sourceNote}</p>}{choice.labelDeclarations?.map((row,index)=><p key={index}>{row.name}: {row.operator} {row.amount} {row.unit}</p>)}{choice.url&&<a className="text-link" href={choice.url} target="_blank" rel="noreferrer">View source label</a>}</details><div className="flex flex-wrap gap-3"><Button type="button" variant="outline" className="min-h-11" disabled={pending} onClick={()=>chooseProduct(null)}>Change label</Button><Button type="button" className="min-h-11" disabled={pending} onClick={()=>onSelectLabel(structuredClone(choice))}>{pending?'Saving…':confirmLabel}</Button></div></section>;
  return (
    <div className="space-y-3 border rounded-xl p-3 min-w-0 break-words [overflow-wrap:anywhere]">
      <h3>{initialKind==='supplement'?'Find your supplement':'Find a food or supplement'}</h3>
      {showBarcode&&initialKind!=="supplement"&&<BarcodeScanner active={active&&!remove.isPending&&!labelFrozen} startImmediately={startScanner} onScan={code=>{if(labelFrozen)return;setQuery(code);setChoice(null);setVariants([]);search.mutate(code);}}/>}
      <p className="panel-note">{initialKind==='supplement'?'Check the exact product and serving. Only your search goes to public product sources.':'Search by product name or barcode, then confirm the exact variant and serving. The search sends only this query to public product databases. No database covers every product; saved label entry is available below.'}</p>
      <div className="precision-grid">
        <label>
          Product name / barcode
          <input
            className="bloom-input w-full"
            maxLength={120}
            data-product-search
            value={query}
            disabled={labelFrozen}
            onChange={(e) => {lookupEpoch.current++;search.reset();resolve.reset();setError("");setQuery(e.target.value);setVariants([]);chooseProduct(null);}}
          />
        </label>
        {!lockKind&&<label>
          Search in
          <select
            aria-label="Search in"
            disabled={labelFrozen}
            className="bloom-input w-full"
            value={kind}
            onChange={(e) => {lookupEpoch.current++;setKind(e.target.value as any);setVariants([]);chooseProduct(null);}}
          >
            <option value="all">Foods & supplements</option>
            <option value="food">Foods</option>
            <option value="supplement">Supplement labels</option>
          </select>
        </label>}
      </div>
      <Button
        type="button"
        disabled={labelFrozen || query.trim().length < 2 || remove.isPending || search.isPending || resolve.isPending || create.isPending}
        onClick={() => search.mutate(undefined)}
      >
        {search.isPending ? "Searching…" : "Search products"}
      </Button>
      {showBarcode&&initialKind==="supplement"&&<BarcodeScanner active={active&&!remove.isPending&&!labelFrozen} startImmediately={startScanner} onScan={code=>{if(labelFrozen)return;setQuery(code);setChoice(null);setVariants([]);search.mutate(code);}}/>}
      {[(barcodeUnresolved?null:search.error), (barcodeUnresolved?null:resolve.error), (labelUncertain?null:create.error), remove.error, saved.error]
        .filter(Boolean)
        .map((e, i) => (
          <p role="alert" key={i}>
            {e!.message}
          </p>
        ))}
      {error&&!barcodeUnresolved && <p role="alert">{error}</p>}
      {barcodeUnresolved?<div className="report-context space-y-2"><p>{barcodeStatus==='invalid-barcode'?'Check the barcode length and check digit. You can correct it in your private label entry.':barcodeStatus==='provider-unavailable'||search.isError||resolve.isError||!!error?'Barcode verification could not complete. Keep the code and enter your package label.':barcodeStatus==='possible-not-verified'?'The checked sources did not provide a usable verified label for this barcode. Enter the label on your package.':'No exact source label was found for this barcode. You can save your own package label.'}</p>{!manual&&<Button type="button" variant="outline" onClick={()=>setManual(true)}>Save my package label</Button>}</div>:(searchResult && !search.error && !searchResult.products.some(p=>["usda-branded","off","manual","dsld"].includes(p.source)))&&<div className="report-context space-y-2">
        <p>No verified package match is available for “{query}”. A generic estimate is not the same product. You can still log the nutrition printed on your package; unlisted values stay unknown.</p>
        <Button type="button" variant="outline" onClick={()=>setManual(true)}>Enter package nutrition</Button>
      </div>}
      {searchResult && (
        <div>
          {barcodeIntent&&searchResult.warnings.length>0?<details><summary className="min-h-11 cursor-pointer">Source lookup details</summary>{searchResult.warnings.map((warning,index)=><p key={index} className="panel-note">{warning}</p>)}</details>:searchResult.warnings.map((s, i) => (
            <p className="panel-note" key={i}>
              {s}
            </p>
          ))}
          {onDescribeIngredients&&kind!=="supplement"&&(homePreparedQuery(resultQuery).requested||!searchResult.products.length)&&<div className="space-y-2">
            <p>For your own recipe, enter the individual foods and amounts. Existing meal details and selected products stay in your draft.</p>
            <Button type="button" variant="outline" disabled={pending} onClick={onDescribeIngredients}>Build from individual ingredients</Button>
          </div>}
          {!barcodeIntent&&!searchResult.products.length && (
            <p>
              No matching records found. Try the barcode, a different spelling,
              or enter the label below.
            </p>
          )}
          {allPossible&&<p className="panel-note">Possible matches for your search. Choose the product and variety on your package before confirming the amount.</p>}
          {!barcodeUnresolved&&<ul className="space-y-2 max-h-80 overflow-y-auto">
            {searchResult.products.map((p,index) => (
              <li key={p.source + p.id}>
                <Button
                  className="whitespace-normal h-auto text-left"
                  variant="outline"
                  type="button"
                  disabled={labelFrozen||remove.isPending||resolve.isPending||search.isPending}
                  aria-describedby={`${resultId}-result-${index}`}
                  onClick={() => resolve.mutate(p)}
                >
                  {p.name} · {p.brand} ·{" "}
                  {p.source === "dsld"
                    ? "NIH supplement label"
                    : p.source === "off"
                      ? "Open Food Facts"
                      : p.source === "usda-branded"
                        ? "USDA manufacturer label"
                      : p.source === "manual"
                        ? "Your saved label"
                        : isHomePreparedSource(p)?"USDA home-prepared food":"USDA generic food"}
                </Button>
                <p id={`${resultId}-result-${index}`} className="panel-note">
                  {productMatchStatus(p,resultQuery)==="barcode"&&<span>Matching barcode · </span>}
                  {!allPossible&&productMatchStatus(p,resultQuery)==="possible"&&<span>Possible match · </span>}
                  {p.servingDescription}{p.provenance?.marketCountry?` · ${p.provenance.marketCountry}`:""}
                  {p.perServing.calories!==undefined?` · ${Number(p.perServing.calories.toFixed(1))} kcal per source serving`:""}
                  {p.perServing.protein_g!==undefined?` · ${Number(p.perServing.protein_g.toFixed(1))} g protein per source serving`:""}
                  {p.source==='dsld'&&p.notes.filter(note=>/^(Label entered:|This label may be historical)/.test(note)).map((note,index)=><span className="block" key={index}>{note}</span>)}
                  <span className="sr-only"> Source record {p.id}.</span>
                </p>
              </li>
            ))}
          </ul>}
          <p className="panel-note">{searchResult.attribution}</p>
        </div>
      )}
      {resolve.isPending && <p role="status">Loading the product label…</p>}
      {choice && choiceOwner.current===user?.id && (
        <div className="space-y-3">
          <h4>
            {choice.name} · {choice.brand}
          </h4>
          <p className="panel-note">{choice.source==="usda-local"?(isHomePreparedSource(choice)?"USDA describes this source record as homemade. Recipe ingredients and amounts can differ; review the food and grams eaten, or build from individual ingredients.":"USDA generic estimate. Review the food, preparation and grams eaten. Recipes and cooking methods can differ."):"Confirm this exact product, variety, country and label serving against your package. A name match alone does not confirm the formulation."}</p>
          {variants.length > 1 && (
            <label>
              Label serving
              <select
                className="bloom-input w-full"
                value={choice.id}
                onChange={(e) => {
                  chooseProduct(variants.find((p) => p.id === e.target.value)!);
                }}
              >
                {variants.map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.servingDescription}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="block">
            {servingsLabel} · 1 serving = {choice.servingDescription}
            <input
              className="bloom-input w-full"
              type="number"
              min="0.01"
              max="100"
              step="any"
              value={servings}
              onChange={(e) => setServings(Number(e.target.value))}
            />
          </label>
          {choice.servingGrams !== null && (
            <label className="block">
              Or enter grams eaten
              <input
                className="bloom-input w-full"
                type="number"
                min="0.01"
                max="3000"
                step="any"
                value={Number((servings * choice.servingGrams).toFixed(2))}
                onChange={(e) =>
                  setServings(Number(e.target.value) / choice.servingGrams!)
                }
              />
            </label>
          )}
          <p className="panel-note">
            For a food shown per 100 g, 0.6 servings means 60 g. For capsules or
            scoops, use the labelled serving count. A heaping spoon can differ
            from a labelled rounded spoon.
          </p>
          {amountReviewRequired&&<div className="space-y-2"><p role="status">This label cannot automatically keep the previous recorded amount. Review the replacement serving count before applying it.</p><label className="block"><input type="checkbox" checked={amountReviewed} onChange={e=>setAmountReviewed(e.target.checked)}/>Use this reviewed serving count instead of the previous amount.</label></div>}
          <dl>
            {nutrientDefinitions
              .filter(([k]) => choice.perServing[k] !== undefined)
              .map(([k, name, unit]) => (
                <div className="flex justify-between gap-2" key={k}>
                  <dt>{name}</dt>
                  <dd>
                    {Number((choice.perServing[k] * servings).toFixed(2))}{" "}
                    {unit}
                  </dd>
                </div>
              ))}
          </dl>
          {choice.otherNutrients?.map((n, i) => (
            <p key={i}>
              {n.name}: {Number((n.amount * servings).toFixed(3))} {n.unit} ·
              label ingredient; not a macro target
            </p>
          ))}
          {choice.source==="manual"&&choice.sourceNote&&<details><summary>Your source context</summary><p className="panel-note break-words">{choice.sourceNote}</p></details>}
          {choice.notes.map((n, i) => (
            <p className="panel-note" key={i}>
              {n}
            </p>
          ))}
          {!!choice.labelDeclarations?.length&&<details><summary className="min-h-11 cursor-pointer">Original declared ingredient amounts</summary><p className="panel-note">Source label values for this serving, before app-unit conversion. Activity units and chemical names are preserved; missing forms stay unknown.</p><ul>{choice.labelDeclarations.map((row,index)=><li key={index}>{row.name}: {row.operator} {row.amount} {row.unit}</li>)}</ul></details>}
          {choice.provenance&&<details><summary>Source record & formulation</summary><p>Market country: {choice.provenance.marketCountry||"Not supplied; Canadian formulation is not confirmed"}</p><p>Source barcode: {choice.provenance.gtin||"Not supplied"}</p><p>Published: {choice.provenance.publishedDate||"Not supplied"} · Updated: {choice.provenance.modifiedDate||"Not supplied"}</p>{choice.provenance.ingredients&&<p>Source ingredients: {choice.provenance.ingredients}</p>}</details>}
          {choice.url && (
            <a
              className="text-link"
              href={choice.url}
              target="_blank"
              rel="noreferrer"
            >
              View source label
            </a>
          )}
          <Button
            className="whitespace-normal h-auto max-w-full"
            type="button"
            disabled={
              pending || labelFrozen || remove.isPending || search.isPending || resolve.isPending || !Object.is(amountBasis,initialGrams) || amountReviewRequired&&!amountReviewed || !Number.isFinite(servings) || servings <= 0 || servings > 100
            }
            onClick={() => {
              const ingredient=productIngredient(choice,servings);
              onPick({...ingredient,product:{...ingredient.product,query:searchResult?.query?.original||query}},structuredClone(choice));
              setChoice(null);
              setVariants([]);
            }}
          >
            {pending ? "Updating meal…" : confirmLabel}
          </Button>
        </div>
      )}
      <details>
        <summary>Your saved products ({saved.data?.length || 0})</summary>
        <p className="panel-note">Removing a reusable label keeps the original nutrition and source context in meals already saved with it.</p>
        {saved.data?.map((p) => (
          <div className="flex flex-wrap gap-2 py-2" key={p.id}>
            <Button
              className="whitespace-normal h-auto max-w-full text-left"
              type="button"
              variant="outline"
              disabled={labelFrozen||remove.isPending||search.isPending||resolve.isPending}
              onClick={() => {
                lookupEpoch.current++;setVariants([p]);
                chooseProduct(p);
              }}
            >
              {p.name}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="whitespace-normal h-auto max-w-full"
              disabled={labelFrozen||remove.isPending||search.isPending||resolve.isPending||pending}
              onClick={() => remove.mutate(p.id)}
            >
              Remove saved label
            </Button>
          </div>
        ))}
      </details>
      {(!barcodeUnresolved||manual)&&<Button
        className="whitespace-normal h-auto max-w-full"
        type="button"
        variant="outline"
        disabled={labelFrozen}
        onClick={() => setManual(!manual)}
      >
        {manual
          ? "Close label entry"
          : "Product missing? Enter and save its label"}
      </Button>}
      {manual && (
        <form
          ref={manualForm}
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            submitLabel(e.currentTarget);
          }}
        >
          {labelError&&<p role="alert">{labelError}</p>}
          {labelUncertain&&<div role="alert" className="space-y-2"><p>We could not confirm whether this label was saved. Your entries are held; retry this same save.</p><Button type="button" disabled={create.isPending} onClick={()=>{if(labelAttempt.current)runLabelSave(labelAttempt.current);}}>Retry this label save</Button></div>}
          {labelTerminal&&<Button type="button" variant="outline" onClick={()=>{labelAttempt.current=null;setLabelUnknown(false);create.reset();setLabelError('');}}>Start a new label entry</Button>}
          <fieldset className="space-y-3 min-w-0" disabled={labelFrozen}><legend className="sr-only">Private label details</legend>
          <p>
            Use the amounts per serving from your package or nutrition information
            you are recording yourself. Leave unlisted nutrients blank; enter 0
            only when the source says 0. This record stays private to your account
            and can be reused.
          </p>
          <div className="precision-grid">
            <label>
              Product name
              <input
                className="bloom-input w-full"
                name="name"
                maxLength={120}
                defaultValue={isBarcodeSearch(query) ? "" : query}
                required
              />
            </label>
            <label>Package barcode (optional)<input className="bloom-input w-full" name="barcode" inputMode="numeric" maxLength={14} defaultValue={manualBarcode}/></label>
            <label>
              Brand (optional)
              <input
                className="bloom-input w-full"
                name="brand"
                maxLength={100}
              />
            </label>
            <label>
              One serving, as labelled
              <input
                className="bloom-input w-full"
                name="servingDescription"
                maxLength={120}
                placeholder="2 capsules or 1 scoop"
                required
              />
            </label>
            <label>
              Grams per serving (if shown)
              <input
                className="bloom-input w-full"
                name="servingGrams"
                type="number"
                min="0.01"
                max="3000"
                step="any"
              />
            </label>
          </div>
          {kind==='supplement'&&<div className="space-y-2"><p>Add only amounts printed on your label. Other ingredients or activity units can be entered below.</p><label className="block">Label nutrient to add<select aria-label="Label nutrient to add" className="bloom-input w-full" value={manualField} onChange={event=>setManualField(event.target.value)}><option value="">Choose a nutrient</option>{nutrientDefinitions.filter(([key])=>!manualFields.includes(key)).map(([key,name,unit])=><option key={key} value={key}>{name} ({unit})</option>)}</select></label><Button type="button" variant="outline" disabled={!manualField} onClick={()=>{pendingManualFocus.current=manualField;setManualFields(fields=>[...fields,manualField]);setManualField("");}}>Add label nutrient</Button></div>}
          <div className="precision-grid">
            {nutrientDefinitions.map(([k, name, unit]) => (
              <label key={k} hidden={kind==='supplement'&&!manualFields.includes(k)} style={{display:kind==='supplement'&&!manualFields.includes(k)?'none':undefined}}>
                {name} per serving ({unit})
                <input
                  className="bloom-input w-full"
                  name={k}
                  type="number"
                  min="0"
                  max="100000"
                  step="any"
                />
              </label>
            ))}
          </div>
          <details>
            <summary>Country, variant & source context (optional)</summary>
            <label className="block">Source note (optional)<textarea className="bloom-input w-full" name="sourceNote" rows={2} maxLength={500} placeholder="Country, exact variant, source or date you checked"/></label>
            <p className="panel-note">Your note is not independently verified. It is saved with this private record and meals that use it.</p>
          </details>
          <details>
            <summary>Another supplement ingredient (optional)</summary>
            <label>
              Ingredient name
              <input
                className="bloom-input w-full"
                name="activeName"
                placeholder="For example creatine"
              />
            </label>
            <label>
              Amount per serving
              <input
                className="bloom-input w-full"
                name="activeAmount"
                type="number"
                min="0"
                max="100000"
                step="any"
              />
            </label>
            <label>
              Unit
              <input
                className="bloom-input w-full"
                name="activeUnit"
                placeholder="g, mg, CFU..."
              />
            </label>
          </details>
          <Button type="submit" disabled={create.isPending||remove.isPending}>
            {create.isPending ? "Saving label…" : "Save my product label"}
          </Button>
          </fieldset>
        </form>
      )}
      <p className="panel-note">
        <a
          className="text-link"
          href="https://world.openfoodfacts.org"
          target="_blank"
          rel="noreferrer"
        >
          Open Food Facts
        </a>{" "}
        ·{" "}
        <a
          className="text-link"
          href="https://opendatacommons.org/licenses/odbl/1-0/"
          target="_blank"
          rel="noreferrer"
        >
          ODbL attribution
        </a>{" "}
        ·{" "}
        <a
          className="text-link"
          href="https://dsld.od.nih.gov"
          target="_blank"
          rel="noreferrer"
        >
          NIH Dietary Supplement Label Database
        </a>
      </p>
    </div>
  );
}
