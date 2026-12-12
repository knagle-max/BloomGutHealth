import {createHash} from 'node:crypto';
import {checkinSleepViewSchema} from '../shared/checkin-sleep';
import type {CheckinRecordSource} from '../shared/wellness-checkin-sources';
export class SleepCorrectionConflict extends Error{constructor(){super('This check-in changed. Review its current sleep entry before correcting it.');}}
export function checkinSleepView(actor:string,record:CheckinRecordSource){return checkinSleepViewSchema.parse({id:record.id,accountScope:actor,date:record.payload.date,mode:record.payload.mode,sleepHours:record.payload.sleepHours,createdAt:record.createdAt,updatedAt:record.updatedAt,revision:createHash('sha256').update(JSON.stringify(['checkin-sleep-source-v1',actor,record.id,record.payload,record.updatedAt])).digest('hex')});}
