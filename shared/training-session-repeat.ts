import {trainingSessionSchema,type TrainingSession} from './experience';
import {freshSetLoadContext} from './training-set-context';
/** A reviewed new occurrence may reuse targets and equipment, never performed facts. */
export function repeatTrainingSession(source:TrainingSession,startsAt:string,id=()=>crypto.randomUUID()):TrainingSession{
 return trainingSessionSchema.parse({title:source.title,startsAt,minutes:source.minutes,intensity:source.intensity,discipline:source.discipline,climate:source.climate,status:'planned',rpe:null,carbsG:null,fluidMl:null,gutComfort:null,performance:'',notes:'',...(source.actualSets?{actualSets:{version:1,sets:source.actualSets.sets.map(set=>({...set,id:id(),...(set.catalogueRef?{catalogueRef:{...set.catalogueRef}}:{}),loadContext:freshSetLoadContext(set.loadContext),completed:false,state:'described'}))}}:{})});
}
