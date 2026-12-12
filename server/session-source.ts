import {createHash} from 'node:crypto';
import {trainingSessionSchema} from '../shared/experience';
export class SessionCorrectionConflict extends Error{constructor(){super('This session changed. Your change was not applied. Check the saved version.');}}
export class SessionRevisionRequired extends Error{constructor(){super('Refresh the app and review the saved session before changing it. Nothing was changed.');}}
/** Full owned source, including fields hidden from older readers; not authorization. */
export function sessionSourceRevision(actor:string,record:{id:string;payload:unknown;updatedAt:string}){
 return createHash('sha256').update(JSON.stringify(['canonical-session-source-v1',actor,record.id,trainingSessionSchema.parse(record.payload),record.updatedAt])).digest('hex');
}
