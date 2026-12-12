import {readDietaryReferenceInputs,type DietaryReferenceInputs} from './dietary-reference-context';
import type {LabReferenceCorrectionCommand} from '../shared/lab-reference-correction';
import type {LabReportMetadataCommand} from '../shared/lab-report-metadata';
import type {LabSourceReview} from '../shared/lab-source-review';
import {LabResponseContextStorage} from './lab-response-context-storage';
import{getBiologicalReports,deleteBiologicalReports}from'./biological-report-management';
import type{BiologicalReportCategory,BiologicalReportSnapshot,BiologicalReportDelete}from'../shared/biological-report-management';
import type{MicrobiomeFoodControl,MicrobiomeFoodSource}from"../shared/microbiome-food-influence";
import type{LabSourceSummary}from"../shared/lab-history";
import type{GeneticSourceCommand,GeneticSourceSnapshot}from"../shared/genetic-source-selection";
import type{ViomeRelationshipCommand,ViomeRelationshipResult}from"../shared/report-management";
import {readProfileMeasurementSource} from "./profile-measurement-source";
import type {ProfileMeasurementWrite,ProfileMeasurementSource} from "../shared/profile-measurement-source";
import{PrivateProductStorage}from"./private-product-storage";
import { getOwnedSample,updateOwnedSample,getOwnedComposition,getOwnedAnalyses,insertOwnedComposition,insertOwnedAnalysis,type SampleUpdates } from "./report-records";
import { getOwnedMeal,getOwnedMealSaveRecord,getOwnedMeals,updateOwnedMeal,deleteOwnedMeal,type MealUpdates } from "./meal-records";
import {updateMealWithReview,type MealEditReceipt} from './meal-edit';
import {importStructuredReportWithReceipt,deleteOwnedMicrobiomeReport,changeOwnedViomeRelationship} from "./structured-report-storage";
import type {StructuredReport,ReportImportFields,ReportSaveResult} from "../shared/structured-report";
import type {LabDateChange} from "../shared/lab-date-correction";
import {updatePreferencesWithRevision} from "./preference-source";
import type {DietaryPreferences} from "../shared/meal-intelligence";
import {updateProfileWithRevision} from "./profile-source";
import { BiologyStorage } from "./biology-storage";
import { insertMealWithReceipt, type MealSaveReceipt } from "./meal-save";
import type { BiologicalRegistry } from "../shared/biological-model";
import { ExperienceStorage, type ExperienceStore } from "./experience-storage";
import {SupplementIntakeStorage} from './supplement-intake-storage';
import type { LabelInput, Product } from "../shared/products";
import {
  type User,
  type InsertUser,
  type UpdateUserProfile,
  type MicrobiomeSample,
  type InsertMicrobiomeSample,
  type BacterialComposition,
  type InsertBacterialComposition,
  type MlAnalysis,
  type InsertMlAnalysis,
  type Meal,
  type InsertMeal,
  users,
  microbiomeSamples,
  meals,
} from "@shared/schema";
import { db } from "./db";
import { PrecisionStorage } from "./precision-storage";
import type {
  PrecisionContext,
  PrecisionRecord,
} from "../shared/precision-nutrition";
import { eq, and, sql, desc } from "drizzle-orm";

export interface IStorage extends ExperienceStore {
  supplementIntakes?:SupplementIntakeStorage;
  labResponseContext?:Pick<LabResponseContextStorage,'history'|'view'|'prepare'|'save'|'deleteHistory'>;
  getBiologicalRegistry(): Promise<BiologicalRegistry>;
  getNutritionProducts(userId: string): Promise<Product[]>;
  insertNutritionProduct(userId: string, label: LabelInput,intentId?:string): Promise<Product>;
  deleteNutritionProduct(userId: string, id: string): Promise<boolean>;
  getDietaryReferenceInputs?(id:string):Promise<DietaryReferenceInputs>;
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserProfile(id: string, profile: UpdateUserProfile, expectedRevision?:string,measurementSource?:ProfileMeasurementWrite): Promise<void>;
  getProfileMeasurementSource(id:string,values:User):Promise<ProfileMeasurementSource>;
  updateUserPreferences?(id:string,preferences:DietaryPreferences,expectedRevision:string):Promise<void>;

  getMicrobiomeSample(id: string,userId:string): Promise<MicrobiomeSample | undefined>;
  insertMicrobiomeSample(
    sample: InsertMicrobiomeSample,
  ): Promise<MicrobiomeSample>;
  updateMicrobiomeSample(
    id: string,
    updates: SampleUpdates,
    userId:string,
  ): Promise<void>;
  getUserSamples(userId: string): Promise<MicrobiomeSample[]>;
  importStructuredReport?(userId:string,report:StructuredReport,fields:ReportImportFields,filename:string|null,key:string,reuseExistingReportId?:string):Promise<ReportSaveResult>;
  changeViomeRelationship?(userId:string,id:string,command:ViomeRelationshipCommand,expectedRevision:string):Promise<ViomeRelationshipResult>;
  deleteMicrobiomeReport?(userId:string,id:string,expectedRevision?:string):Promise<boolean>;

  getBacterialComposition(sampleId: string,userId:string): Promise<BacterialComposition[]>;
  insertBacterialComposition(
    composition: InsertBacterialComposition,
    userId:string,
  ): Promise<void>;




  getMlAnalyses(sampleId: string,userId:string): Promise<MlAnalysis[]>;
  insertMlAnalysis(analysis: InsertMlAnalysis,userId:string): Promise<string>;


  getMeal(id: string,userId:string): Promise<Meal | undefined>;
  /** Internal recovery read including spent intents; never expose directly. */
  getMealSaveRecord?(id:string,userId:string):Promise<Meal|undefined>;
  getMeals(userId: string): Promise<Meal[]>;
  insertMeal(meal: InsertMeal, receipt?: MealSaveReceipt): Promise<Meal>;
  updateMeal(id: string, updates: MealUpdates,userId:string): Promise<Meal|undefined>;
  updateReviewedMeal?(id:string,userId:string,revision:string,updates:MealUpdates,receipt:MealEditReceipt):Promise<Meal|undefined>;
  deleteMeal(id: string,userId:string): Promise<void>;

  getConditionContext?: PrecisionStorage["getConditionContext"];
  putConditionContext?: PrecisionStorage["putConditionContext"];
  getInvestigationSharing?: PrecisionStorage["getInvestigationSharing"];
  putInvestigationSharing?: PrecisionStorage["putInvestigationSharing"];
  getCheckinSource?: PrecisionStorage["getCheckinSource"];
  insertGiCheckin?: PrecisionStorage["insertGiCheckin"];
  updateGiCheckin?: PrecisionStorage["updateGiCheckin"];
  getPrecisionContextSource?: PrecisionStorage["getPrecisionContextSource"];
  getPrecisionContext(userId: string): Promise<unknown>;
  putPrecisionContext(userId: string, context: PrecisionContext, expectedRevision?:string): Promise<void>;
  getPrecisionRecords(userId: string): Promise<PrecisionRecord[]>;
  insertPrecisionRecord(
    userId: string,
    kind: string,
    payload: unknown,
    saveKey?: string,
  ): Promise<PrecisionRecord>;
  insertReviewedLab?(userId:string,payload:unknown,saveKey:string,reviewedMatches:readonly string[]):Promise<PrecisionRecord>;
  reviewLabSource?(userId:string,sourceId:string,input:LabSourceReview,saveKey:string):Promise<PrecisionRecord>;
  correctLabDate?(userId:string, sourceId:string, input:LabDateChange, saveKey:string):Promise<PrecisionRecord>;
  getGeneticSources?(userId:string):Promise<GeneticSourceSnapshot>;
  changeGeneticSource?(userId:string,command:GeneticSourceCommand):Promise<GeneticSourceSnapshot>;
  getMicrobiomeFood?(userId:string):Promise<{control:MicrobiomeFoodControl;revision:string;sources:MicrobiomeFoodSource[];source:MicrobiomeFoodSource|null}>;
  putMicrobiomeFood?(userId:string,input:MicrobiomeFoodControl,expected:string):Promise<unknown>;
  getBiologicalReports?(userId:string,category:BiologicalReportCategory):Promise<BiologicalReportSnapshot>;
  deleteBiologicalReports?(userId:string,input:BiologicalReportDelete):Promise<{success:true;state:"deleted"|"not-present"}>;
  getLabSources?(userId:string):Promise<LabSourceSummary[]>;
  saveLabReferenceCorrection?(userId:string,sourceId:string,input:LabReferenceCorrectionCommand,key:string):Promise<LabSourceSummary>;
  saveLabReportMetadata?(userId:string,sourceId:string,input:LabReportMetadataCommand,key:string):Promise<LabSourceSummary>;
  deleteLabSource?(userId:string,id:string,revision:string):Promise<void>;
  deleteLabEntry?(userId: string, id: string): Promise<void>;
  deletePrecisionRecord(userId: string, id: string): Promise<boolean>;
  clearPrecisionData(userId: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  getDietaryReferenceInputs(id:string){return readDietaryReferenceInputs(db,id);}
  readonly supplementIntakes=new SupplementIntakeStorage(db);
  readonly labResponseContext=new LabResponseContextStorage(db);
  private biology = new BiologyStorage(db);
  getBiologicalRegistry(){return this.biology.getBiologicalRegistry();}
  // Inactive unscoped prediction/cohort accessors are intentionally not part of this application interface.
  // Synthetic examples are served by demo-routes; construction never seeds account data.

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  getProfileMeasurementSource(id:string,values:User){return readProfileMeasurementSource(db,id,values);}

  async updateUserProfile(
    id: string,
    profile: UpdateUserProfile,
    expectedRevision?:string,
    measurementSource?:ProfileMeasurementWrite,
  ): Promise<void> {
    await updateProfileWithRevision(db,id,profile,expectedRevision,measurementSource);
  }

  async updateUserPreferences(id:string,preferences:DietaryPreferences,expectedRevision:string):Promise<void>{
    await updatePreferencesWithRevision(db,id,preferences,expectedRevision);
  }

  getMicrobiomeSample(id:string,userId:string) { return getOwnedSample(db,id,userId); }

  importStructuredReport(userId:string,report:StructuredReport,fields:ReportImportFields,filename:string|null,key:string,reuseExistingReportId?:string){return importStructuredReportWithReceipt(db,userId,report,fields,filename,key,reuseExistingReportId);}
  changeViomeRelationship(userId:string,id:string,command:ViomeRelationshipCommand,expectedRevision:string){return changeOwnedViomeRelationship(db,userId,id,command,expectedRevision);}
  deleteMicrobiomeReport(userId:string,id:string,expectedRevision?:string){return deleteOwnedMicrobiomeReport(db,userId,id,expectedRevision);}

  async insertMicrobiomeSample(
    sample: InsertMicrobiomeSample,
  ): Promise<MicrobiomeSample> {
    const [newSample] = await db
      .insert(microbiomeSamples)
      .values(sample)
      .returning();
    return newSample;
  }

  updateMicrobiomeSample(id:string,updates:SampleUpdates,userId:string) { return updateOwnedSample(db,id,updates,userId); }

  async getUserSamples(userId: string): Promise<MicrobiomeSample[]> {
    return await db
      .select()
      .from(microbiomeSamples)
      .where(eq(microbiomeSamples.userId, userId));
  }

  getBacterialComposition(sampleId:string,userId:string) { return getOwnedComposition(db,sampleId,userId); }

  insertBacterialComposition(composition:InsertBacterialComposition,userId:string) { return insertOwnedComposition(db,composition,userId); }

  getMlAnalyses(sampleId:string,userId:string) { return getOwnedAnalyses(db,sampleId,userId); }

  insertMlAnalysis(analysis:InsertMlAnalysis,userId:string) { return insertOwnedAnalysis(db,analysis,userId); }

  getMeal(id:string,userId:string) { return getOwnedMeal(db,id,userId); }
  getMealSaveRecord(id:string,userId:string) { return getOwnedMealSaveRecord(db,id,userId); }

  async getMeals(userId: string): Promise<Meal[]> {
    return getOwnedMeals(db,userId);
  }

  async insertMeal(meal: InsertMeal, receipt?: MealSaveReceipt): Promise<Meal> {
    return insertMealWithReceipt(db, meal, receipt);
  }

  updateMeal(id:string,updates:MealUpdates,userId:string) { return updateOwnedMeal(db,id,updates,userId); }
  updateReviewedMeal(id:string,userId:string,revision:string,updates:MealUpdates,receipt:MealEditReceipt) {return updateMealWithReview(db,id,userId,revision,updates,receipt);}
  deleteMeal(id:string,userId:string) { return deleteOwnedMeal(db,id,userId); }

  private readonly experience = new ExperienceStorage(db);
  ensureExperienceLifecycle = (id:string) => this.experience.ensureExperienceLifecycle(id);
  getExperienceSettings: ExperienceStore["getExperienceSettings"] = (id) => this.experience.getExperienceSettings(id);
  putExperienceSettings: ExperienceStore["putExperienceSettings"] = (id,p) => this.experience.putExperienceSettings(id,p);
  putExperienceSettingsIfCurrent = (id:string,p:Parameters<ExperienceStore["putExperienceSettings"]>[1],revision:string) => this.experience.putExperienceSettingsIfCurrent(id,p,revision);
  getCheckinSleep(...args:Parameters<ExperienceStorage["getCheckinSleep"]>){return this.experience.getCheckinSleep(...args);}
  putCheckinSleep(...args:Parameters<ExperienceStorage["putCheckinSleep"]>){return this.experience.putCheckinSleep(...args);}
  getCheckinRecord(userId:string,id:string){return this.experience.getCheckinRecord(userId,id);}
  getCheckinFeedback(userId:string,id:string){return this.experience.getCheckinFeedback(userId,id);}
  createActivity(...args:Parameters<ExperienceStorage["createActivity"]>){return this.experience.createActivity(...args);}
  createActivityRoutine(...args:Parameters<ExperienceStorage["createActivityRoutine"]>){return this.experience.createActivityRoutine(...args);}
  updateActivityRoutine(...args:Parameters<ExperienceStorage["updateActivityRoutine"]>){return this.experience.updateActivityRoutine(...args);}
  changeRoutineOccurrence(...args:Parameters<ExperienceStorage["changeRoutineOccurrence"]>){return this.experience.changeRoutineOccurrence(...args);}
  createSession(...args:Parameters<ExperienceStorage["createSession"]>){return this.experience.createSession(...args);}
  putCheckinFeedback(...args:Parameters<ExperienceStorage["putCheckinFeedback"]>){return this.experience.putCheckinFeedback(...args);}
  exportExperience = (id:string) => this.experience.exportExperience(id);
  getExperimentHistory = (id:string,recordId?:string) => this.experience.getExperimentHistory(id,recordId);
  getWellnessActionView(...args:Parameters<ExperienceStorage["getWellnessActionView"]>){return this.experience.getWellnessActionView(...args);}
  createWellnessChoice(...args:Parameters<ExperienceStorage["createWellnessChoice"]>){return this.experience.createWellnessChoice(...args);}
  deleteWellnessChoiceHistory(...args:Parameters<ExperienceStorage["deleteWellnessChoiceHistory"]>){return this.experience.deleteWellnessChoiceHistory(...args);}
  getExperienceRecords: ExperienceStore["getExperienceRecords"] = (id,kind) => this.experience.getExperienceRecords(id,kind);
  insertExperienceRecord: ExperienceStore["insertExperienceRecord"] = (id,p) => this.experience.insertExperienceRecord(id,p);
  updateExperienceRecord: ExperienceStore["updateExperienceRecord"] = (id,r,p,revision) => this.experience.updateExperienceRecord(id,r,p,revision);
  deleteExperienceRecord: ExperienceStore["deleteExperienceRecord"] = (id,r,condition) => this.experience.deleteExperienceRecord(id,r,condition);
  clearExperienceData: ExperienceStore["clearExperienceData"] = (id) => this.experience.clearExperienceData(id);
  private readonly precision = new PrecisionStorage(db);
  getConditionContext: PrecisionStorage["getConditionContext"] = (...args) => this.precision.getConditionContext(...args);
  putConditionContext: PrecisionStorage["putConditionContext"] = (...args) => this.precision.putConditionContext(...args);
  getInvestigationSharing: PrecisionStorage["getInvestigationSharing"] = (...args) => this.precision.getInvestigationSharing(...args);
  putInvestigationSharing: PrecisionStorage["putInvestigationSharing"] = (...args) => this.precision.putInvestigationSharing(...args);
  getCheckinSource: PrecisionStorage["getCheckinSource"] = (...args) => this.precision.getCheckinSource(...args);
  insertGiCheckin: PrecisionStorage["insertGiCheckin"] = (...args) => this.precision.insertGiCheckin(...args);
  updateGiCheckin: PrecisionStorage["updateGiCheckin"] = (...args) => this.precision.updateGiCheckin(...args);
  getPrecisionContextSource: PrecisionStorage["getPrecisionContextSource"] = (...args) => this.precision.getPrecisionContextSource(...args);
  getPrecisionContext(userId: string) {
    return this.precision.getPrecisionContext(userId);
  }
  putPrecisionContext(userId: string, context: PrecisionContext, expectedRevision?:string) {
    return this.precision.putPrecisionContext(userId, context,expectedRevision);
  }
  private readonly privateProducts=new PrivateProductStorage(db);
  getNutritionProducts(userId:string){return this.privateProducts.getNutritionProducts(userId);}
  insertNutritionProduct(userId:string,label:LabelInput,intentId?:string){return this.privateProducts.insertNutritionProduct(userId,label,intentId); }
  deleteNutritionProduct(userId:string,id:string){return this.privateProducts.deleteNutritionProduct(userId,id);}
  getPrecisionRecords(userId: string) {
    return this.precision.getPrecisionRecords(userId);
  }
  insertPrecisionRecord(userId: string, kind: string, payload: unknown, saveKey?: string) {
    return this.precision.insertPrecisionRecord(userId, kind, payload, saveKey);
  }
  insertReviewedLab(userId:string,payload:unknown,saveKey:string,reviewedMatches:readonly string[]){
    return this.precision.insertReviewedLab(userId,payload,saveKey,reviewedMatches);
  }
  reviewLabSource(userId:string,sourceId:string,input:LabSourceReview,saveKey:string){return this.precision.reviewLabSource(userId,sourceId,input,saveKey);}
  correctLabDate(userId:string, sourceId:string, input:LabDateChange, saveKey:string) {
    return this.precision.correctLabDate(userId,sourceId,input,saveKey);
  }
  getGeneticSources(userId:string){return this.precision.getGeneticSources(userId);}
  changeGeneticSource(userId:string,command:GeneticSourceCommand){return this.precision.changeGeneticSource(userId,command);}
  getMicrobiomeFood(userId:string){return this.precision.getMicrobiomeFood(userId);}
  putMicrobiomeFood(userId:string,input:MicrobiomeFoodControl,expected:string){return this.precision.putMicrobiomeFood(userId,input,expected);}
  getBiologicalReports(userId:string,category:BiologicalReportCategory){return getBiologicalReports(db,userId,category);}
  deleteBiologicalReports(userId:string,input:BiologicalReportDelete){return deleteBiologicalReports(db,userId,input);}
  getLabSources(userId:string){return this.precision.getLabSources(userId);}
  saveLabReferenceCorrection(...args:Parameters<PrecisionStorage["saveLabReferenceCorrection"]>){return this.precision.saveLabReferenceCorrection(...args);}
  saveLabReportMetadata(...args:Parameters<PrecisionStorage["saveLabReportMetadata"]>){return this.precision.saveLabReportMetadata(...args);}
  deleteLabSource(userId:string,id:string,revision:string){return this.precision.deleteLabSource(userId,id,revision);}
  deleteLabEntry(userId: string, id: string) {
    return this.precision.deleteLabEntry(userId, id);
  }
  deletePrecisionRecord(userId: string, id: string) {
    return this.precision.deletePrecisionRecord(userId, id);
  }
  clearPrecisionData(userId: string) {
    return this.precision.clearPrecisionData(userId);
  }


}

export const storage = new DatabaseStorage();
