import {createHash} from 'node:crypto';
import {trainingSessionSchema} from '../shared/experience';
export class SessionCorrectionConflict extends Error{constructor(){super('This session changed. Your edits were not applied. Check the saved version.');}}
/** Full owned source, including fields hidden from older readers; not authorization. */
export function sessionSourceRevision(actor:string,record:{id:string;payload:unknown;updatedAt:string}){
 return createHash('sha256').update(JSON.stringify(['canonical-session-source-v1',actor,record.id,trainingSessionSchema.parse(record.payload),record.updatedAt])).digest('hex');
}
