import {catalogueExercise,exerciseCatalogueVersion} from './exercise-catalogue';
import {equipmentId} from './equipment-access';
import type {ActivityDraftComponent,ActivityDraftSet} from './activity-capture';
/** Exact catalogue equipment supports a descriptive mass field, not ownership,
 * an effective-force calculation or a physiological progression model. */
export function canRecordCarriedLoad(part:Pick<ActivityDraftComponent,'catalogueRef'|'actualSets'>){
 const exercise=part.catalogueRef?.version===exerciseCatalogueVersion?catalogueExercise(part.catalogueRef.id):null;
 return !!exercise&&exercise.category==='Cardiovascular / aerobic'&&exercise.equipment.includes('Weighted vest')&&!part.actualSets?.sets.some(set=>set.reps!==null||set.bodyweight||set.loadContext&&set.loadContext.convention!=='external-total');
}
export const carriedWeightContext=()=>({version:1 as const,convention:'external-total' as const,equipmentKey:equipmentId('Weighted vest'),setRole:null,effortRpe:null});
/** Only an explicit Add action creates a pending observation; no performed set,
 * resistance value or owned equipment instance is inferred from discovery. */
export function carriedLoadSet(part:ActivityDraftComponent,unit:'kg'|'lb',id:string):ActivityDraftSet{
 if(!canRecordCarriedLoad(part))throw Error('Use the full set editor for this exercise.');
 return{id,exercise:part.title,catalogueRef:part.catalogueRef,reps:null,loadKg:null,loadUnit:unit,completed:false,loadContext:carriedWeightContext()};
}
