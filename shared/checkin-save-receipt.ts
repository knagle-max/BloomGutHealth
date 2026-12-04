import {z} from 'zod';
import {checkinSchema} from './experience';
import {checkinRecordSourceSchema} from './wellness-checkin-sources';
const sourceSchema=checkinRecordSourceSchema.extend({id:z.string().min(1).max(100).refine(id=>id===id.trim()&&!/[\u0000-\u001f\u007f]/.test(id)),userId:z.string().optional(),accountScope:z.string().optional()});
export type CheckinSavePayload=z.infer<typeof checkinSchema>;
/** The signed API session and accountFetch remain authoritative. Explicit
 * foreign ownership is rejected; never log a submitted or returned payload. */
function ownedSource(input:unknown,actor:string){const source=sourceSchema.parse(input);if(!actor.trim()||source.userId!==undefined&&source.userId!==actor||source.accountScope!==undefined&&source.accountScope!==actor)throw Error('This check-in source could not be confirmed for the current account.');return source;}
export function validateCheckinSaveReceipt(input:unknown,payload:CheckinSavePayload,actor:string,id?:string){
 const source=ownedSource(input,actor),expected=checkinSchema.parse(payload),{focusFeedback,...actual}=source.payload;
 // Feedback belongs to its separate existing action, not this form's save.
 if(expected.focusFeedback!==undefined||id!==undefined&&source.id!==id||JSON.stringify(actual)!==JSON.stringify(expected))throw Error('The saved check-in does not match this entry.');
 return source;
}
/** Read recovery identifies one original dated/mode source, never creates or
 * replays a write. A current match does not prove an earlier request executed. */
export function findCheckinSaveSource(input:unknown,payload:CheckinSavePayload,actor:string){
 const expected=checkinSchema.parse(payload),rows=z.array(z.unknown()).max(2000).parse(input).map(row=>ownedSource(row,actor)),candidates=rows.filter(row=>row.payload.date===expected.date&&row.payload.mode===expected.mode);
 if(candidates.length!==1)throw Error('A single saved check-in could not be confirmed.');return candidates[0];
}
