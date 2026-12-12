import {supplementStackSchema} from './supplement-stack';
import {equipmentAccessSchema} from './equipment-access';
import {exerciseCatalogueReferenceSchema} from './exercise-catalogue-reference';
import {setLoadContextSchema,setWorkoutGroupSchema,invalidWorkoutGroups} from './training-set-context';
import {localizedSymptomSchema} from './localized-symptoms';
import {athleteReferenceEntrySourceSchema,sessionEntrySourceSchema,hydrationEntrySourceSchema,athleteEntrySourceMatches} from "./athlete-entry-source";
import {restaurantRegions} from "./restaurant-entry";
import {labResponseContextSchema} from './lab-response-context';
import {supplementIntakeSchema} from './supplement-intake';
import { z } from "zod";
import { ingredientSchema } from "./meal-intelligence";
/** Opaque request invalidation only. This does not validate preferences,
 * clinical eligibility or consent and must never grant domain permissions. */
export const experienceLifecycleSchema=z.object({lifecycleId:z.uuid().transform(value=>value.toLowerCase()).optional()}).passthrough();
export const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v => !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0,10) === v, "Use a real calendar date");
/** A user choice is an intention, never evidence that food/exercise occurred. */
export const wellnessChoiceSchema=z.object({
 version:z.literal(1),valueKind:z.literal("user-choice"),intentId:z.string().uuid(),
 date:dateKey,timezoneOffset:z.number().int().min(-840).max(840),
 actionId:z.string().min(1).max(100),actionVersion:z.string().min(1).max(60),
 contextRevision:z.string().regex(/^[a-f0-9]{64}$/),evidenceVersion:z.string().regex(/^[a-f0-9]{64}$/),
 decisionRevision:z.string().regex(/^[a-f0-9]{64}$/),requestRevision:z.string().regex(/^[a-f0-9]{64}$/),
 lifecycleId:z.string().uuid(),choice:z.enum(["try","later","not-relevant","clear"]),
 chosenAt:z.string().datetime({offset:true}),
}).strict();
export type WellnessChoice=z.infer<typeof wellnessChoiceSchema>;
const optionalText = z.string().trim().max(1000).default("");
export const athleteProfileSchema = z.object({
  sport: z.string().trim().max(100).default(""),
  discipline: z.enum(["endurance", "strength-power", "team", "mixed", "skill"]).default("mixed"),
  level: z.enum(["recreational", "competitive", "professional", "olympic-paralympic"]).default("recreational"),
  weightKg: z.number().finite().min(30).max(250).nullable().default(null),
  entrySource:athleteReferenceEntrySourceSchema.optional(),
  massReference: z.object({
    source: z.enum(["manual", "profile-copy"]),
    recordedAt: z.string().datetime({offset:true}),
    profileWeightKg: z.number().finite().min(30).max(250).nullable(),
  }).strict().nullable().default(null),
  adult: z.boolean().default(false), pregnancyNo: z.boolean().default(false),
  healthReviewed: z.boolean().default(false), needsClinicalReview: z.boolean().default(false),
  trainingPhase: z.enum(["base", "build", "competition", "taper", "recovery"]).default("base"),
  gutTrained: z.boolean().default(false), proteinGkg: z.number().min(1.2).max(2).default(1.6),
  carbGkgMin: z.number().min(1).max(15).nullable().default(null), carbGkgMax: z.number().min(1).max(15).nullable().default(null),
  energyKcal: z.number().finite().int().min(1200).max(12000).nullable().default(null),
  targetsConfirmed: z.boolean().default(false), teamPlanNotes: optionalText,
  reviewDate: dateKey.nullable().default(null),
}).strict().refine(v=>(v.carbGkgMin===null&&v.carbGkgMax===null)||(v.carbGkgMin!==null&&v.carbGkgMax!==null&&v.carbGkgMin<=v.carbGkgMax), "Set both carbohydrate values with maximum at least minimum")
 .refine(v=>athleteEntrySourceMatches(v.entrySource,v),"Original entries must match Athlete reference values")
 .refine(v=>v.massReference===null || (v.weightKg!==null && (v.massReference.source==="manual"?v.massReference.profileWeightKg===null:v.massReference.profileWeightKg!==null&&Math.abs(v.massReference.profileWeightKg-v.weightKg)<0.00001)), "Reference mass provenance must match the saved reference");
export type AthleteProfile = z.infer<typeof athleteProfileSchema>;
export const practicalPreferencesSchema = z.object({
  region: z.enum(restaurantRegions).nullable().optional(),
  minutes: z.number().int().min(5).max(180).default(30),
  budget: z.enum(["economical", "flexible"]).default("economical"),
  household: z.number().int().min(1).max(8).default(1),
  pantry: z.array(z.string().trim().min(1).max(100)).max(100).default([]),
  equipment: z.array(z.enum(["stove", "oven", "microwave", "none"])).max(4).default(["stove", "oven"]),
}).strict();
export const onboardingSchema = z.object({status:z.enum(["not-started","skipped","complete"]).default("not-started")}).strict();
// Display preferences are independent and account-scoped in encrypted settings.
// They never change canonical clinical values or source laboratory units.
export const displayUnitsSchema = z.object({
  height: z.enum(["cm","m","ft-in"]).default("cm"),
  bodyWeight: z.enum(["kg","lb"]).default("kg"),
  circumference: z.enum(["cm","in"]).default("cm"),
  hydration: z.enum(["mL","L","US-fl-oz"]).default("mL"),
  temperature: z.enum(["C","F"]).default("C"),
  energy: z.enum(["kcal","kJ"]).default("kcal"),
  foodWeight: z.enum(["g","oz"]).default("g"),
}).strict();
export type DisplayUnits = z.infer<typeof displayUnitsSchema>;

export const exerciseCataloguePreferencesSchema=z.object({favourites:z.array(z.string().min(1).max(100)).max(1000).default([]),custom:z.array(z.object({id:z.string().uuid(),name:z.string().trim().min(1).max(120),aliases:z.array(z.string().trim().min(1).max(120)).max(20).default([]),category:z.string().trim().min(1).max(100),equipment:z.array(z.string().trim().min(1).max(100)).max(20).default([])}).strict()).max(500).default([])}).strict();
export {exerciseCatalogueReferenceSchema} from './exercise-catalogue-reference';
export const experienceSettingsSchema = z.object({
  supplementStack:supplementStackSchema.optional(),
  equipmentAccess:equipmentAccessSchema.nullable().optional(),
  exerciseCatalogue:exerciseCataloguePreferencesSchema.prefault({}),
  lifecycleId:z.string().uuid().optional(), // Server-owned generation; never an entitlement.
  mode: z.enum(["everyday", "athlete"]).default("everyday"),
  onboarding: onboardingSchema.prefault({}),
  displayUnits: displayUnitsSchema.prefault({}),
  athlete: athleteProfileSchema.prefault({}), practical: practicalPreferencesSchema.prefault({}),
}).strict();
export type ExperienceSettings = z.infer<typeof experienceSettingsSchema>;
export const settingsPatchSchema = z.object({
  supplementStack:supplementStackSchema.optional(),
  equipmentAccess:equipmentAccessSchema.nullable().optional(),
  exerciseCatalogue:exerciseCataloguePreferencesSchema.optional(),
  athleteReviewFor:z.object({base:z.string().max(1024).optional(),targets:z.string().max(1024).optional(),health:z.string().max(1024).optional()}).strict().optional(),
  onboarding: onboardingSchema.optional(),
  displayUnits: displayUnitsSchema.optional(),
  mode: z.enum(["everyday", "athlete"]).optional(), athlete: athleteProfileSchema.optional(), practical: practicalPreferencesSchema.optional(),
}).strict().refine(v => Object.keys(v).length > 0).refine(v=>!v.athleteReviewFor||!!v.athlete,"Review acknowledgement requires the corresponding Athlete inputs");
export type ExperienceSettingsPatch=z.infer<typeof settingsPatchSchema>;
/** Optional manual observations; absence is not a completed or zero-load workout. */
export const actualSetsSchema = z.object({
  version: z.literal(1),
  sets: z.array(z.object({
    workoutGroup:setWorkoutGroupSchema.nullable().optional(),
    loadContext:setLoadContextSchema.nullable().optional(),
    catalogueRef:exerciseCatalogueReferenceSchema.optional(),
    exercise: z.string().trim().min(1).max(120),
    reps: z.number().int().min(0).max(1000).nullable(),
    loadKg: z.number().finite().min(0).max(2000).nullable(),
    completed: z.boolean(),bodyweight:z.literal(true).optional(),reportedBout:z.literal(true).optional(),
    id:z.string().uuid().optional(),loadUnit:z.enum(['kg','lb']).optional(),
    state:z.enum(['described','planned','cancelled']).optional(),side:z.enum(['left','right','both']).nullable().optional(),
  }).strict().refine(set=>!set.loadContext||!!set.id,'Load context requires a stable set identity')).max(100),
}).strict().superRefine((value,ctx)=>{if(invalidWorkoutGroups(value.sets).size)ctx.addIssue({code:'custom',path:['sets'],message:'A superset needs two distinct exercise slots with unique stable set identities'});});
export type ActualSets = z.infer<typeof actualSetsSchema>;
const actualStepsFields={steps:z.number().int().nonnegative().safe().nullable().optional(),stepScope:z.enum(['session','whole-day']).nullable().optional()};
const validStepsScope=(value:{steps?:number|null;stepScope?:'session'|'whole-day'|null})=>value.steps==null||value.stepScope!=null;
export const activityComponentSchema=z.object({
 catalogueRef:exerciseCatalogueReferenceSchema.optional(),
 ...actualStepsFields,
 id:z.string().uuid(),title:z.string().trim().min(1).max(120),
 activityId:z.enum(['walk','run','cycle','swim','garden','strength','other']),
 match:z.enum(['suggested','reported','unclassified']),minutes:z.number().int().min(1).max(1440).nullable(),
 distanceM:z.number().finite().nonnegative().max(1000000).nullable(),actualSets:actualSetsSchema.optional(),
 sourceSpan:z.object({start:z.number().int().min(0).max(2000),end:z.number().int().min(1).max(2000)}).strict().refine(span=>span.end>span.start).optional(),
}).strict().refine(validStepsScope,'Choose whether actual steps cover this session or the whole day').refine(part=>!part.actualSets||part.actualSets.sets.every(set=>!!set.id),'Each activity set needs a stable identity');
export const activityComponentsSchema=z.object({version:z.literal(1),items:z.array(activityComponentSchema).min(1).max(20)}).strict().superRefine((value,ctx)=>{
 const ids=value.items.flatMap(part=>[part.id,...(part.actualSets?.sets.map(set=>set.id!)||[])]);
 if(new Set(ids).size!==ids.length)ctx.addIssue({code:'custom',message:'Activity and set identities must be unique'});
 const sets=value.items.flatMap(part=>part.actualSets?.sets||[]);
 if(sets.length>100||sets.some(set=>set.completed&&(set.state==='planned'||set.state==='cancelled')))ctx.addIssue({code:'custom',message:'Review set count and explicit completion states'});
});
export type ActivityComponent=z.infer<typeof activityComponentSchema>;
/** A reusable plan has no actual step counts or performed sets. */
export const activityRoutinePlanSchema=z.object({
 version:z.literal(1),revision:z.string().uuid(),name:z.string().trim().min(1).max(120),
 components:activityComponentsSchema,
 weekdays:z.array(z.number().int().min(0).max(6)).min(1).max(7).refine(days=>new Set(days).size===days.length),
 timeZone:z.string().min(1).max(100).refine(zone=>{try{new Intl.DateTimeFormat('en',{timeZone:zone});return true;}catch{return false;}},'Choose a recognized time zone'),
 effectiveFrom:dateKey,effectiveTo:dateKey.nullable(),preferredTime:z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/).nullable(),paused:z.boolean(),
 stepTarget:z.object({min:z.number().int().nonnegative().safe().nullable(),max:z.number().int().nonnegative().safe().nullable()}).strict().nullable(),
}).strict().superRefine((plan,ctx)=>{
 if(plan.effectiveTo&&plan.effectiveTo<plan.effectiveFrom)ctx.addIssue({code:'custom',path:['effectiveTo'],message:'End date precedes the start date'});
 if(plan.stepTarget?.min!=null&&plan.stepTarget.max!=null&&plan.stepTarget.max<plan.stepTarget.min)ctx.addIssue({code:'custom',path:['stepTarget'],message:'Check target minimum and maximum'});
 for(const part of plan.components.items)if(part.steps!=null||part.actualSets?.sets.some(set=>set.completed||set.state!=='planned'||set.loadContext?.effortRpe!=null))ctx.addIssue({code:'custom',path:['components'],message:'Routine templates hold plans, never actual counts or performed sets'});
});
export type ActivityRoutinePlan=z.infer<typeof activityRoutinePlanSchema>;
export const routineOccurrenceOverrideSchema=z.object({revision:z.string().uuid(),state:z.enum(['skipped','rescheduled']),toDate:dateKey.nullable()}).strict().refine(value=>value.state==='rescheduled'?value.toDate!==null:value.toDate===null);
export type RoutineOccurrenceOverride=z.infer<typeof routineOccurrenceOverrideSchema>;
export const activityRoutineSchema=z.object({priorPlans:z.array(activityRoutinePlanSchema).max(100).default([]),occurrenceOverrides:z.record(dateKey,routineOccurrenceOverrideSchema).refine(rows=>Object.keys(rows).length<=2000).default({}),plan:activityRoutinePlanSchema,sourceActivityId:z.string().min(1).max(100).nullable(),acknowledgedOccurrences:z.record(dateKey,z.object({activityId:z.string().min(1).max(100),revision:z.string().uuid(),receiptHash:z.string().regex(/^[a-f0-9]{64}$/)}).strict()).refine(rows=>Object.keys(rows).length<=2000)}).strict();
export type ActivityRoutine=z.infer<typeof activityRoutineSchema>;
export const activityRoutineSourceSchema=z.object({routineId:z.string().min(1).max(100),revision:z.string().uuid(),localDate:dateKey,scheduledDate:dateKey,occurrenceRevision:z.string().uuid().nullable(),timeZone:z.string().min(1).max(100),confirmedPerformed:z.literal(true),timestampBasis:z.literal('log-time'),planSnapshot:activityRoutinePlanSchema}).strict();
export const activitySchema=z.object({
 routineSource:activityRoutineSourceSchema.optional(),
 ...actualStepsFields,
 title:z.string().trim().min(1).max(120),startedAt:z.string().datetime({offset:true}),
 minutes:z.number().int().min(1).max(1440).nullable(),effort:z.enum(["easy","moderate","hard"]).nullable().default(null),
 source:z.literal("manual").default("manual"),
 timeZone:z.string().min(1).max(100).refine(value=>{try{new Intl.DateTimeFormat("en",{timeZone:value});return true;}catch{return false;}},"Choose a recognized time zone").nullable().default(null),
 notes:optionalText,
 distanceM:z.number().finite().nonnegative().max(1000000).nullable().optional(),
 actualSets:actualSetsSchema.optional(),
 components:activityComponentsSchema.optional(),
 capture:z.object({version:z.literal(1),method:z.enum(['describe','select','repeat']),description:z.string().min(1).max(2000).refine(value=>value.trim().length>0),activityId:z.enum(['walk','run','cycle','swim','garden','strength','other']),interpretation:z.enum(['rule-suggestion','user-selected','unclassified']),reviewedDescription:z.string().max(2000).optional()}).strict().optional(),
}).strict().refine(validStepsScope,'Choose whether actual steps cover this session or the whole day').superRefine((activity,ctx)=>{if(activity.capture)for(const part of activity.components?.items||[])if(part.sourceSpan&&part.sourceSpan.end>activity.capture.description.length)ctx.addIssue({code:'custom',message:'Source wording must reference the recorded original description.'});});
export type Activity=z.infer<typeof activitySchema>;
export const trainingSessionSchema = z.object({
  title: z.string().trim().min(1).max(120), startsAt: z.string().datetime({offset:true}),
  minutes: z.number().int().min(1).max(600), intensity: z.enum(["easy", "moderate", "hard", "competition"]),
  discipline: z.enum(["endurance", "strength-power", "team", "mixed", "skill"]),
  status: z.enum(["planned", "completed", "cancelled"]).default("planned"),
  climate: z.enum(["cool", "temperate", "hot"]).default("temperate"),
  rpe: z.number().int().min(1).max(10).nullable().default(null),
  carbsG: z.number().finite().min(0).max(1200).nullable().default(null),
  fluidMl: z.number().finite().min(0).max(15000).nullable().default(null),
  gutComfort: z.number().int().min(0).max(10).nullable().default(null),
  performance: optionalText, notes: optionalText,
  actualSets: actualSetsSchema.optional(),
  entrySource:sessionEntrySourceSchema.optional(),
}).strict().refine(v=>athleteEntrySourceMatches(v.entrySource,v),"Original entries must match session values");
export type TrainingSession = z.infer<typeof trainingSessionSchema>;
export const hydrationSchema = z.object({
  date: dateKey, minutes: z.number().min(10).max(600),
  preKg: z.number().finite().min(30).max(250), postKg: z.number().finite().min(30).max(250),
  drankMl: z.number().finite().min(0).max(15000), urineMl: z.number().finite().min(0).max(5000).default(0),
  climate: z.enum(["cool", "temperate", "hot"]),
  sweatSodiumMgL: z.number().min(100).max(2500).nullable().default(null), testSource: optionalText,
  entrySource:hydrationEntrySourceSchema.optional(),
}).strict().refine(v=>athleteEntrySourceMatches(v.entrySource,v),"Original entries must match hydration values").refine(v => v.sweatSodiumMgL === null || !!v.testSource, "Record the source of measured sweat sodium");
export const focusFeedbackResponses=["liked","disliked","intolerant","not-applicable","helped","no-benefit"] as const;
export const focusFeedbackSchema=z.object({
 version:z.literal(1),response:z.enum(focusFeedbackResponses).nullable(),
 focus:z.string().trim().min(1).max(200),date:dateKey,mode:z.enum(["everyday","athlete"]),recordedAt:z.string().datetime({offset:true}),
 receiptHash:z.string().regex(/^[a-f0-9]{64}$/),previousRevision:z.string().regex(/^[a-f0-9]{64}$/),
}).strict();
export type FocusFeedback=z.infer<typeof focusFeedbackSchema>;
export const focusFeedbackRequestSchema=z.object({response:z.enum(focusFeedbackResponses).nullable(),sourceRevision:z.string().regex(/^[a-f0-9]{64}$/)}).strict();
export type FocusFeedbackRequest=z.infer<typeof focusFeedbackRequestSchema>;
export const checkinFeedbackViewSchema=z.object({source:z.object({id:z.string().min(1),date:dateKey,mode:z.enum(["everyday","athlete"]),focus:z.string().max(200)}).strict(),feedback:focusFeedbackSchema.omit({receiptHash:true,previousRevision:true}).nullable(),revision:z.string().regex(/^[a-f0-9]{64}$/)}).strict();
export type CheckinFeedbackView=z.infer<typeof checkinFeedbackViewSchema>;
export const checkinSchema = z.object({
  date: dateKey, mode: z.enum(["everyday", "athlete"]),
  energy: z.number().int().min(0).max(10), hunger: z.number().int().min(0).max(10),
  digestion: z.number().int().min(0).max(10), sleepHours: z.number().min(0).max(24),
  soreness: z.number().int().min(0).max(10).nullable().default(null),
  adherence: z.number().int().min(0).max(7),
  focus: z.string().trim().max(200).default(""), notes: optionalText,
  professionalReview: z.boolean().default(false),
  focusFeedback:focusFeedbackSchema.optional(),
}).strict();
export const experimentSchema = z.object({
  mode: z.enum(["everyday", "athlete"]), title: z.string().trim().min(1).max(160),
  startsOn: dateKey, endsOn: dateKey, action: z.string().trim().min(1).max(1000),
  outcome: z.string().trim().min(1).max(300), rationale: optionalText,
  status: z.enum(["planned", "active", "completed"]).default("planned"), reflection: optionalText,
  design: z.object({
    baselineStartsOn: dateKey, baselineEndsOn: dateKey,
    metricUnit: z.string().trim().min(1).max(50), measurementMethod: z.string().trim().min(1).max(300),
    expectedDirection: z.enum(["increase", "decrease", "observe"]),
    confoundersToTrack: z.string().trim().min(1).max(1000),
  }).strict().nullable().default(null),
  observations: z.array(z.object({
    date: dateKey, value: z.number().finite().min(-1e9).max(1e9),
    adherence: z.number().int().min(0).max(100).nullable(),
    confounders: z.string().trim().max(1000),
  }).strict()).max(180).default([]),
}).strict().refine(v => v.endsOn >= v.startsOn && (Date.parse(v.endsOn)-Date.parse(v.startsOn))/86400000 <= 90, "Choose an experiment of 0–90 days").superRefine((v,ctx)=>{
  if (!v.design && v.observations.length) ctx.addIssue({code:"custom",message:"Define a measurement method and baseline before entering observations"});
  if(v.design) {
    if(v.design.baselineStartsOn > v.design.baselineEndsOn || v.design.baselineEndsOn >= v.startsOn || Date.parse(v.design.baselineEndsOn)-Date.parse(v.design.baselineStartsOn)>90*86400000)
      ctx.addIssue({code:"custom",message:"Choose a baseline of at most 90 days ending before the intervention"});
    if(new Set(v.observations.map(o=>o.date)).size !== v.observations.length || v.observations.some(o=>!(o.date>=v.design!.baselineStartsOn&&o.date<=v.design!.baselineEndsOn)&&!(o.date>=v.startsOn&&o.date<=v.endsOn)))
      ctx.addIssue({code:"custom",message:"Use one observation per day within the baseline or intervention period"});
  }
});
export const experimentVersionSchema=z.object({
 id:z.string().min(1),recordId:z.string().min(1),sourceCreatedAt:z.string().datetime(),sourceUpdatedAt:z.string().datetime(),supersededAt:z.string().datetime(),payload:experimentSchema,
}).strict();
export const experimentHistorySchema=z.object({status:z.enum(["available","not-provisioned"]),versions:z.array(experimentVersionSchema)}).strict();
export type ExperimentHistory=z.infer<typeof experimentHistorySchema>;
export const competitionSchema = z.object({
  name: z.string().trim().min(1).max(120), startsAt: z.string().datetime({offset:true}),
  minutes: z.number().int().min(1).max(600), travel: optionalText, access: optionalText,
  familiarFoods: z.array(z.string().trim().min(1).max(120)).max(20).default([]),
  checklist: z.array(z.enum(["food-rehearsed", "fluid-rehearsed", "aid-stations", "travel-food", "batch-check", "medication-check", "team-review"])).max(7).default([]), notes: optionalText,
}).strict();
export const supplementReviewSchema = z.object({
  name: z.string().trim().min(1).max(160), purpose: optionalText,
  ingredients: z.array(z.string().trim().min(1).max(100)).max(40).default([]),
  batch: z.string().trim().max(100).default(""), certification: z.enum(["unknown", "nsf", "informed-sport", "other"]).default("unknown"),
  certificateUrl: z.union([z.literal(""), z.string().url().max(1500).refine(u => new URL(u).protocol === "https:")]).default(""),
  checkedOn: dateKey.nullable().default(null), reviewer: optionalText, notes: optionalText,
}).strict();
export const templateSchema = z.object({
  name: z.string().trim().min(1).max(120), mealText: z.string().trim().max(2000),
  ingredients: z.array(ingredientSchema.strict()).min(1).max(20),
  sourceMealId: z.string().max(100).nullable().default(null),
}).strict();
export const memorySchema = z.object({
  key: z.string().trim().min(1).max(2000), ingredients: z.array(ingredientSchema.strict()).min(1).max(20),
}).strict();
export const experienceEntrySchema = z.discriminatedUnion("kind", [
  z.object({kind:z.literal("localized-symptom"),payload:localizedSymptomSchema}).strict(),
  z.object({kind:z.literal('supplement-intake'),payload:supplementIntakeSchema}).strict(),
  z.object({kind:z.literal('lab-response-context'),payload:labResponseContextSchema}).strict(),
  z.object({kind:z.literal("activity-routine"),payload:activityRoutineSchema}).strict(),
  z.object({kind:z.literal("wellness-choice"),payload:wellnessChoiceSchema}).strict(),
  z.object({kind:z.literal("activity"),payload:activitySchema}).strict(),
  z.object({kind:z.literal("session"), payload:trainingSessionSchema}).strict(),
  z.object({kind:z.literal("hydration"), payload:hydrationSchema}).strict(),
  z.object({kind:z.literal("checkin"), payload:checkinSchema}).strict(),
  z.object({kind:z.literal("experiment"), payload:experimentSchema}).strict(),
  z.object({kind:z.literal("competition"), payload:competitionSchema}).strict(),
  z.object({kind:z.literal("supplement-review"), payload:supplementReviewSchema}).strict(),
  z.object({kind:z.literal("meal-template"), payload:templateSchema}).strict(),
  z.object({kind:z.literal("food-memory"), payload:memorySchema}).strict(),
]);
export type ExperienceEntry = z.infer<typeof experienceEntrySchema>;
export type ExperienceRecord = ExperienceEntry & { id:string; createdAt:string; updatedAt:string; sourceRevision?:string };
export const memoryKey = (s:string) => s.toLowerCase().replace(/\s+/g," ").trim();
