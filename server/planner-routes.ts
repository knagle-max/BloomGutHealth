import type {Ingredient} from "../shared/meal-intelligence";
import {validRecipeAllocation,preserveRecipePortionContext} from "../shared/recipe-portion";
import{applyMicrobiomeFoodInfluence}from"../shared/microbiome-food-influence";
import {preserveMealTimeZone} from "../shared/meal-time";
import {contextSchema} from "../shared/precision-nutrition";
import {checkedFoodPreferences} from "../shared/weekly-planner";
import {foodPreferenceMatches,intoleranceWarnings,tasteMatches} from "../shared/food-preference-policy";
import {mealReviewRevision} from "./meal-review-source";
import {preferenceRevision,PreferenceRevisionConflict} from "./preference-source";
import {meteredAIFeatures,aiExecutionContext} from "./metered-ai";
import { mlServiceTarget } from "./ml-service";
import { mealSaveReceipt, checkMealReceipt } from "./meal-save";
import {mealRecordRevision,mealEditReceipt,replayMealEdit,MealEditConflict} from './meal-edit';
import { memoryKey } from "../shared/experience";
import { registerProductRoutes } from "./products";
import type { Express, RequestHandler } from "express";
import { z } from "zod";
import {
  preferenceSchema,
  defaultPreferences,
  recommendMeals,
  cohortResearch,
  mealContextSchema,
  ingredientSchema,
  MAX_MEAL_INGREDIENTS,
  MealIngredientLimitError,
  recipes,
} from "../shared/meal-intelligence";
import { pathways, evidenceSources } from "../shared/science-coach";
import { analyzeMeal, nutritionTotals } from "./meal-intelligence";
import { prioritizeRecipes } from "./recipe-ranking";
import type { IStorage } from "./storage";
const requestSchema = z
  .object({
    mealText: z.string().trim().max(2000),
    products: z
      .array(
        ingredientSchema
          .strict()
          .refine((i) => !!i.product, "Select a product"),
      )
      .max(10)
      .optional(),
    mealType: z.enum(["breakfast", "lunch", "dinner", "snack"]).optional(),
    mealContext: mealContextSchema.optional(),
    aiConsent: z.boolean().default(false),
    ingredients: z.array(ingredientSchema.strict()).min(1).max(MAX_MEAL_INGREDIENTS).optional(),
  })
  .strict()
  .refine(
    (v) => !!v.mealText || !!v.products?.length,
    "Describe a food or select a product",
  );
// The explicit marker makes older strict servers reject new reviewed saves rather
// than silently ignore a precondition header during a mixed-version deployment.
const saveRequestSchema=requestSchema.safeExtend({reviewed:z.literal(true).optional()});
async function reviewIngredients(storage:IStorage,userId:string,input:z.infer<typeof requestSchema>){
 if(input.ingredients||input.products?.length||!storage.getExperienceRecords)return input.ingredients;
 const remembered=(await storage.getExperienceRecords(userId,"food-memory")).find(r=>r.kind==="food-memory"&&r.payload.key===memoryKey(input.mealText));
 return remembered?.kind==="food-memory"?remembered.payload.ingredients:undefined;
}
export function registerPlannerRoutes(
  app: Express,
  requireAuth: RequestHandler,
  storage: IStorage,
  analyzer = analyzeMeal,
) {
  registerProductRoutes(app, requireAuth, storage);
  const limited = new Map<string, { at: number; count: number }>();
  app.get("/api/analysis/status", requireAuth, (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    let serviceConfigured=false;
    try{mlServiceTarget("/api/ml/analyze");serviceConfigured=true;}catch{}
    const features=meteredAIFeatures(req.session.userId!);
    const configured=Object.values(features).some(Boolean);
    res.json({
      ai: {
        configured,
        features,
        model: configured ? process.env.OPENAI_SCIENCE_MODEL || null : null,
        tested: false,
      },
      nutrition: {
        liveLookupConfigured: !!process.env.USDA_FDC_API_KEY,
        alternateProviderConfigured: !!process.env.API_NINJAS_KEY,
        offlinePlanningCatalogue: true,
        offlineJournalCatalogue: true,
        offlineJournalFoodCount: 5431,
      },
      microbiome: {
        serviceConfigured,
        validatedFluxModel: false,
      },
      note: "Configured does not mean a provider call has succeeded. Offline planning uses a sourced food snapshot; biological pathways are evidence-linked hypotheses, not simulated metabolite quantities.",
    });
  });
  const limit: RequestHandler = (req, res, next) => {
    const now = Date.now();
    for (const [id, v] of Array.from(limited))
      if (now - v.at > 60000) limited.delete(id);
    const id = req.session.userId!;
    const entry = limited.get(id) || { at: now, count: 0 };
    if (entry.count >= 6)
      return void res
        .status(429)
        .json({ error: "Please wait a minute before another analysis." });
    entry.count++;
    limited.set(id, entry);
    next();
  };
  app.get("/api/preferences", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.session.userId!);
      const saved = preferenceSchema.safeParse(user?.dietaryPreferences);
      const revision=preferenceRevision(req.session.userId!,user?.dietaryPreferences);
      res.setHeader("Cache-Control","no-store");res.setHeader("ETag",`"${revision}"`);res.setHeader("X-Bloom-Preferences-Revision",revision);
      res.json(saved.success ? saved.data : defaultPreferences);
    } catch {
      res.status(503).json({ error: "Preferences could not load." });
    }
  });
  app.put("/api/preferences", requireAuth, async (req, res) => {
    res.setHeader("Cache-Control","no-store");
    const match=req.get("If-Match");
    if(match!==undefined&&!/^"[a-f0-9]{64}"$/.test(match))return res.status(400).json({error:"Invalid preferences revision"});
    const parsed = preferenceSchema.safeParse(req.body);
    if (!parsed.success)
      return res.status(400).json({ error: "Invalid preferences" });
    try {
      if(match!==undefined){
        if(!storage.updateUserPreferences)return res.status(503).json({error:"Versioned preference updates are unavailable."});
        await storage.updateUserPreferences(req.session.userId!,parsed.data,match.slice(1,-1));
      }else await storage.updateUserProfile(req.session.userId!,{dietaryPreferences:parsed.data});
      res.json(parsed.data);
    } catch(error) {
      if(error instanceof PreferenceRevisionConflict)return res.status(409).json({error:error.message});
      res.status(503).json({ error: "Preferences could not save." });
    }
  });
  app.post(
    "/api/meal-planner/prioritize",
    requireAuth,
    limit,
    async (req, res) => {
      if (
        !z.object({ aiConsent: z.boolean() }).strict().safeParse(req.body)
          .success
      )
        return res.status(400).json({ error: "Choose AI consent." });
      try {
        const user = await storage.getUser(req.session.userId!);
        const saved = preferenceSchema.safeParse(user?.dietaryPreferences);
        const preferences = saved.success ? saved.data : defaultPreferences;
        const context=contextSchema.parse((await storage.getPrecisionContext(req.session.userId!))??{}),checked=checkedFoodPreferences(preferences,context.allergies);
        if(checked.unknownAllergies.length)return res.status(409).json({error:"Review unrecognized allergy entries in My Biology before prioritizing meals."});
        const meals = await storage.getMeals(req.session.userId!);
        const recent = meals.filter(
          (m) =>
            +new Date(m.loggedAt) >= Date.now() - 14 * 86400000 &&
            +new Date(m.loggedAt) <= Date.now(),
        );
        const prioritized = await prioritizeRecipes(
            recommendMeals(
              checked.preferences,
              recent.map((m) => m.mealText),
            ).filter(recipe=>!foodPreferenceMatches(recipe.ingredients,context.allergies).length),
            preferences,
            req.body.aiConsent,
            aiExecutionContext(req.session.userId!, req.body.aiConsent),
          );
        const influence=storage.getMicrobiomeFood?await storage.getMicrobiomeFood(req.session.userId!):null;
        const ranked=applyMicrobiomeFoodInfluence(prioritized.suggestions,influence?.control,influence?.source||null,recipe=>JSON.stringify([recipe.matchedGoals.slice().sort(),tasteMatches(recipe.ingredients,preferences.softDislikes).length]));
        res.json({...prioritized,suggestions:ranked.map(recipe=>({...recipe,warnings:intoleranceWarnings(recipe.ingredients,context.intolerances)}))});
      } catch {
        res.status(503).json({ error: "Meal prioritization unavailable." });
      }
    },
  );
  app.get("/api/meal-planner", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.session.userId!);
      const saved = preferenceSchema.safeParse(user?.dietaryPreferences);
      const preferences = saved.success ? saved.data : defaultPreferences;
      const context=contextSchema.parse((await storage.getPrecisionContext(req.session.userId!))??{}),checked=checkedFoodPreferences(preferences,context.allergies);
      const meals = await storage.getMeals(req.session.userId!);
      const recent = meals.filter(
        (m) =>
          +new Date(m.loggedAt) >= Date.now() - 14 * 86400000 &&
          +new Date(m.loggedAt) <= Date.now(),
      );
      const suggestions = checked.unknownAllergies.length?[]:recommendMeals(
        checked.preferences,
        recent.map((m) => m.mealText),
      ).filter(recipe=>!foodPreferenceMatches(recipe.ingredients,context.allergies).length);
      const influence=storage.getMicrobiomeFood?await storage.getMicrobiomeFood(req.session.userId!):null;
      const ranked=applyMicrobiomeFoodInfluence(suggestions,influence?.control,influence?.source||null,recipe=>JSON.stringify([recipe.matchedGoals.slice().sort(),tasteMatches(recipe.ingredients,preferences.softDislikes).length]));
      const ids = new Set(suggestions.flatMap((r) => r.pathwayIds));
      res.json({
        preferences,
        suggestions: ranked.map(recipe=>({...recipe,warnings:intoleranceWarnings(recipe.ingredients,context.intolerances)})),
        pathways: pathways.filter((p) => ids.has(p.id)),
        sources: evidenceSources,
        cohorts: cohortResearch.filter((c) =>
          preferences.goals.includes(c.id as any),
        ),
        recentMeals: recent.length,
        cautions:checked.unknownAllergies.length?["Some recorded allergies could not be matched. Review My Biology before choosing recipes."]:["Check ingredients, labels and cross-contact. Recipe filters are not allergen certification."],
        note: (checked.unknownAllergies.length?"Suggestions are withheld because some recorded allergies cannot be matched. Review My Biology. ":"Recorded allergy restrictions were applied. Check exact ingredients, labels and cross-contact; filters are not allergen certification. ")+"Curated complete recipes ranked by supported goals and recent food mentions. Recipes are practical translations, not trial-tested interventions. AI ingredient parsing is optional when analyzing meals; this planner does not yet generate unrestricted recipes.",
      });
    } catch {
      res.status(503).json({ error: "Meal plan could not load." });
    }
  });
  async function validRecipeContext(input:{mealContext?:z.infer<typeof mealContextSchema>;ingredients?:Ingredient[];products?:Ingredient[]}){
    const portion=input.mealContext?.recipePortion;
    return !portion||((portion.allocationStatus==='edited-portion'||!input.products?.length)&&await validRecipeAllocation(portion,input.ingredients));
  }
  const handleMealReview=(complete=false):RequestHandler=>async(req,res)=>{
    const p = requestSchema.safeParse(req.body);
    if (!p.success)
      return res
        .status(400)
        .json({ error: "Invalid meal description or context." });
    if(!await validRecipeContext(p.data))return res.status(400).json({error:"Review the recipe portion and its ingredient amounts."});
    try {
      const result=await analyzer(p.data.mealText,p.data.aiConsent,await reviewIngredients(storage,req.session.userId!,p.data),{userId:req.session.userId!,store:storage,products:complete&&p.data.ingredients?[]:p.data.products});
      res.setHeader("Cache-Control","no-store");res.setHeader("X-Bloom-Meal-Review",mealReviewRevision(req.session.userId!,result));
      res.json(result);
    } catch (error) {
      if(error instanceof MealIngredientLimitError)return res.status(400).json({error:error.message});
      res
        .status(503)
        .json({ error: "Analysis unavailable. Your entry has not been saved. Retry the review." });
    }
    };
  app.post("/api/meals/analyze",requireAuth,limit,handleMealReview());
  app.post("/api/meals/review",requireAuth,limit,handleMealReview(true));
  // Register before the legacy /api/meals handlers. Existing clients remain compatible.
  const handleMealSave=(complete=false):RequestHandler=>async(req,res)=>{
    res.setHeader("Cache-Control","no-store");
    const match=req.get("If-Match");
    if(match!==undefined&&!/^"[a-f0-9]{64}"$/.test(match))return res.status(400).json({error:"Invalid meal review reference."});
    const key = req.get("Idempotency-Key");
    if (key && !z.string().uuid().safeParse(key).success)
      return res.status(400).json({ error: "Invalid meal save reference." });
    const p = saveRequestSchema.safeParse(req.body);
    if (!p.success)
      return res
        .status(400)
        .json({ error: "Invalid meal description or context." });
    if(complete&&(!p.data.reviewed||!p.data.ingredients))return res.status(400).json({error:"Review the complete ingredient list before saving."});
    if(p.data.reviewed&&match===undefined)return res.status(400).json({error:"Review the meal before confirming this save."});
    try {
      const receipt = key ? mealSaveReceipt(req.session.userId!, key, match===undefined?p.data:{...p.data,reviewRevision:match.slice(1,-1),...(complete?{completeIngredients:true}:{})}) : undefined;
      if (receipt) {
        const previous = await (storage.getMealSaveRecord ?? storage.getMeal).call(storage,receipt.id,req.session.userId!);
        if (previous) {
          if (previous.userId !== req.session.userId!) throw new Error("MEAL_SAVE_CONFLICT");
          return res.json(checkMealReceipt(previous, receipt));
        }
      }
      if(!await validRecipeContext(p.data))return res.status(400).json({error:"Review the recipe portion and its ingredient amounts."});
      // A completed-save replay needs no analysis and must remain recoverable
      // even when the account's analysis budget has been consumed.
      let withinLimit = false;
      limit(req, res, () => { withinLimit = true; });
      if (!withinLimit) return;
      const result = await analyzer(
        p.data.mealText,
        p.data.aiConsent,
        await reviewIngredients(storage,req.session.userId!,p.data),
        {
          userId: req.session.userId!,
          store: storage,
          products: complete ? [] : p.data.products,
        },
      );
      if(match!==undefined&&mealReviewRevision(req.session.userId!,result)!==match.slice(1,-1))return res.status(409).json({error:"Meal nutrition or its source changed. Review the meal again before saving."});
      const meal = await storage.insertMeal({
        userId: req.session.userId!,
        mealText: [
          p.data.mealText,
          ...(p.data.products || []).map(
            (i) => `${i.product!.servings} serving(s) ${i.name}`,
          ),
        ]
          .filter(Boolean)
          .join("; "),
        mealType: p.data.mealType,
        mealContext: p.data.mealContext,
        intelligence: result.intelligence,
        nutritionalData: result.nutritionalData,
        ...nutritionTotals(result.nutritionalData),
        ...(p.data.mealContext?.eatenAt
          ? { loggedAt: new Date(p.data.mealContext.eatenAt) }
          : {}),
      } as any, receipt);
      res.json(meal);
    } catch (error) {
      if(error instanceof Error && error.message==='MEAL_SAVE_DELETED')
        return res.status(409).json({error:'This meal was deleted. Start a new entry if you want to log it again.',code:'MEAL_SAVE_DELETED'});
      if(error instanceof MealIngredientLimitError)return res.status(400).json({error:error.message});
      if (error instanceof Error && error.message === "MEAL_SAVE_CONFLICT")
        return res.status(409).json({ error: "This save reference was already used for different meal details. Check your journal before saving again." });
      res.status(503).json({ error: "Meal could not save. Please retry." });
    }
    };
  app.post("/api/meals",requireAuth,handleMealSave());
  app.post("/api/meals/confirm",requireAuth,handleMealSave(true));
  app.get('/api/meals/:mealId/composer',requireAuth,async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    try{
      const meal=await storage.getMeal(req.params.mealId,req.session.userId!);
      if(!meal||meal.userId!==req.session.userId)return res.status(404).json({error:'Meal not found in your account.'});
      res.json({meal,revision:mealRecordRevision(meal)});
    }catch{res.status(503).json({error:'Meal details could not load. Retry before editing.'});}
  });
  const editRequestSchema=saveRequestSchema.safeExtend({reviewed:z.literal(true),ingredients:z.array(ingredientSchema.strict()).min(1).max(MAX_MEAL_INGREDIENTS),expectedMealRevision:z.string().regex(/^[a-f0-9]{64}$/)});
  app.put('/api/meals/:mealId/confirm',requireAuth,async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    const match=req.get('If-Match'),key=req.get('Idempotency-Key'),parsed=editRequestSchema.safeParse(req.body);
    if(!match||!/^"[a-f0-9]{64}"$/.test(match)||!key||!z.string().uuid().safeParse(key).success||!parsed.success)return res.status(400).json({error:'Review the complete meal and its latest saved details before confirming changes.'});
    if(!await validRecipeContext(parsed.data))return res.status(400).json({error:'Review the recipe portion and its ingredient amounts.'});
    if(!storage.updateReviewedMeal)return res.status(503).json({error:'Reviewed meal updates are unavailable. Your changes have not been saved.'});
    try{
      const userId=req.session.userId!,id=req.params.mealId,p=parsed.data;
      const receipt=mealEditReceipt(userId,id,key,{...p,reviewRevision:match.slice(1,-1)});
      const current=await storage.getMeal(id,userId);
      if(!current||current.userId!==userId)return res.status(404).json({error:'Meal not found in your account.'});
      const replay=replayMealEdit(current,receipt);if(replay)return res.json(replay);
      if(mealRecordRevision(current)!==p.expectedMealRevision)throw new MealEditConflict();
      let allowed=false;limit(req,res,()=>{allowed=true;});if(!allowed)return;
      const result=await analyzer(p.mealText,p.aiConsent,p.ingredients,{userId,store:storage,products:[]});
      if(mealReviewRevision(userId,result)!==match.slice(1,-1))return res.status(409).json({error:'Meal nutrition or its source changed. Review the meal again before saving.'});
      const updated=await storage.updateReviewedMeal(id,userId,p.expectedMealRevision,{
        mealText:[p.mealText,...(p.products||[]).map(i=>`${i.product!.servings} serving(s) ${i.name}`)].filter(Boolean).join("; "),
        ...(p.mealType!==undefined?{mealType:p.mealType}:{}),
        ...(p.mealContext?{mealContext:preserveRecipePortionContext(current.mealContext,preserveMealTimeZone(current.mealContext,p.mealContext,current.loggedAt))}:{}),
        ...(p.mealContext?.eatenAt?{loggedAt:new Date(p.mealContext.eatenAt)}:{}),
        intelligence:result.intelligence,nutritionalData:result.nutritionalData,...nutritionTotals(result.nutritionalData),
      },receipt);
      if(!updated)return res.status(404).json({error:'Meal not found in your account.'});
      res.json(updated);
    }catch(error){
      if(error instanceof MealEditConflict)return res.status(409).json({error:error.message});
      if(error instanceof MealIngredientLimitError)return res.status(400).json({error:error.message});
      res.status(503).json({error:'Meal changes could not save. Retry the same changes to check their receipt.'});
    }
  });
  app.put("/api/meals/:mealId", requireAuth, limit, async (req, res) => {
    const p = requestSchema.safeParse(req.body);
    if (!p.success)
      return res
        .status(400)
        .json({ error: "Invalid meal description or context." });
    if(!await validRecipeContext(p.data))return res.status(400).json({error:"Review the recipe portion and its ingredient amounts."});
    try {
      const meal = await storage.getMeal(req.params.mealId,req.session.userId!);
      if (!meal) return res.status(404).json({ error: "Meal not found" });
      if (meal.userId !== req.session.userId)
        return res.status(403).json({ error: "Access denied" });
      // A journal description may predate reviewed identity/portion corrections.
      // Updating only metadata must not reparse that text or overwrite a newer
      // nutrition snapshot with fields read before a concurrent correction.
      const metadata = {
        ...(p.data.mealType !== undefined ? {mealType:p.data.mealType} : {}),
        ...(p.data.mealContext ? {mealContext:{...preserveRecipePortionContext(meal.mealContext,preserveMealTimeZone(meal.mealContext,p.data.mealContext,meal.loggedAt)),...((meal.mealContext as any)?._saveReceipt?{_saveReceipt:(meal.mealContext as any)._saveReceipt}:{})}} : {}),
        ...(p.data.mealContext?.eatenAt ? {loggedAt:new Date(p.data.mealContext.eatenAt)} : {}),
      };
      if(p.data.mealText===meal.mealText&&p.data.ingredients===undefined&&p.data.products===undefined){
        if(!Object.keys(metadata).length)return res.json(meal);
        const updated=await storage.updateMeal(meal.id,metadata,req.session.userId!);
        if(!updated)return res.status(404).json({error:"Meal not found in your account."});
        return res.json(updated);
      }
      const result = await analyzer(
        p.data.mealText,
        p.data.aiConsent,
        p.data.ingredients,
        {
          userId: req.session.userId!,
          store: storage,
          products: p.data.products,
        },
      );
      const updatedMeal = await storage.updateMeal(meal.id, {
          mealText: [
            p.data.mealText,
            ...(p.data.products || []).map(
              (i) => `${i.product!.servings} serving(s) ${i.name}`,
            ),
          ]
            .filter(Boolean)
            .join("; "),
          ...metadata,
          intelligence: result.intelligence,
          nutritionalData: result.nutritionalData,
          ...nutritionTotals(result.nutritionalData),
        },req.session.userId!);
      if (!updatedMeal) return res.status(404).json({error:"Meal not found in your account."});
      if (p.data.ingredients?.length && storage.insertExperienceRecord) {
        try { await storage.insertExperienceRecord(req.session.userId!, {kind:"food-memory",payload:{key:memoryKey(p.data.mealText),ingredients:result.intelligence.ingredients}}); }
        catch { /* A remembered shortcut must never prevent an otherwise saved correction. */ }
      }
      res.json(updatedMeal);
    } catch (error) {
      if(error instanceof MealIngredientLimitError)return res.status(400).json({error:error.message});
      res.status(503).json({ error: "Meal could not update." });
    }
  });
  app.get("/api/meal-planner/progress", requireAuth, async (req, res) => {
    try {
      const meals = await storage.getMeals(req.session.userId!);
      const cutoff = Date.now() - 28 * 86400000;
      const recent = meals.filter(
        (m) =>
          +new Date(m.loggedAt) >= cutoff &&
          +new Date(m.loggedAt) <= Date.now(),
      );
      res.json({
        weeks: Array.from({ length: 4 }, (_, index) => {
          const start = cutoff + index * 7 * 86400000;
          const entries = recent.filter(
            (m) =>
              +new Date(m.loggedAt) >= start &&
              +new Date(m.loggedAt) < start + 7 * 86400000,
          );
          return {
            start: new Date(start).toISOString(),
            meals: entries.length,
            nutritionAvailable: entries.filter((m) => m.totalCalories !== null)
              .length,
            symptoms: ["bloating", "energy", "comfort", "clarity"].map(
              (key) => {
                const values = entries
                  .map((m) => (m.mealContext as any)?.symptoms?.[key])
                  .filter((v) => typeof v === "number");
                return {
                  key,
                  average: values.length
                    ? values.reduce((n, v) => n + v, 0) / values.length
                    : null,
                  entries: values.length,
                };
              },
            ),
          };
        }),
        adherence: recipes.map((r) => ({
          id: r.id,
          name: r.name,
          possibleMatches: recent.filter((m) =>
            r.ingredients.every((i) =>
              i.name
                .toLowerCase()
                .split(" ")
                .filter((w) => w.length > 3)
                .some((w) => m.mealText.toLowerCase().includes(w)),
            ),
          ).length,
        })),
        note: "Food matches are approximate and do not prove a recipe was followed. Symptom trends are observations, not evidence of causation.",
      });
    } catch {
      res.status(503).json({ error: "Progress could not load." });
    }
  });
}
