import {z} from 'zod';
import {trainingSessionSchema,type TrainingSession} from './experience';
export type SessionCorrectionAttempt={id:string;expectedRevision:string;payload:TrainingSession};
const sourceSchema=z.object({id:z.string(),kind:z.literal('session'),payload:trainingSessionSchema,createdAt:z.string().datetime(),updatedAt:z.string().datetime(),sourceRevision:z.string().regex(/^[a-f0-9]{64}$/)});
export class SessionCorrectionUnconfirmed extends Error{constructor(){super('The save could not be confirmed. Your edits are kept.');}}
function readSource(attempt:SessionCorrectionAttempt,raw:unknown){const parsed=sourceSchema.safeParse(raw);if(!parsed.success||parsed.data.id!==attempt.id)throw new SessionCorrectionUnconfirmed();return parsed.data;}
function samePayload(attempt:SessionCorrectionAttempt,payload:TrainingSession){return JSON.stringify(trainingSessionSchema.parse(attempt.payload))===JSON.stringify(payload);}
/** Receipt validates this update, not just an HTTP success or a matching display title. */
export function validateSessionCorrectionReceipt(attempt:SessionCorrectionAttempt,raw:unknown){const source=readSource(attempt,raw);if(source.sourceRevision===attempt.expectedRevision||!samePayload(attempt,source.payload))throw new SessionCorrectionUnconfirmed();return source;}
/** A fresh matching source is current state, never proof of which request wrote it. */
export function classifySessionCorrectionSource(attempt:SessionCorrectionAttempt,raw:unknown):'unchanged'|'matching'|'different'|'missing'{if(raw===null)return'missing';const source=readSource(attempt,raw);if(source.sourceRevision===attempt.expectedRevision)return'unchanged';return samePayload(attempt,source.payload)?'matching':'different';}
