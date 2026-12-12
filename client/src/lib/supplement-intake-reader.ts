import {apiRequest} from './queryClient';
import {accountContextGuard} from './request-actor';
import {supplementIntakePageSchema,supplementIntakeRecordSchema} from '@shared/supplement-intake';
export const supplementIntakePath='/api/experience/supplement-intakes';
/** Reuse the dedicated private reader, including protocol and owner checks. */
export async function readSupplementIntakePage(owner:string,offset:number,signal?:AbortSignal){
 const current=accountContextGuard(owner);current();
 if(!Number.isInteger(offset)||offset<0||offset>10000)throw Error('Choose a valid intake page.');
 const response=await apiRequest('GET',`${supplementIntakePath}?offset=${offset}&limit=25`,undefined,undefined,signal);
 if(response.headers.get('X-Bloom-Supplement-Reader')!=='supplement-intake-v1')throw Error('Supplement records are unavailable in this app version. Retry after the update.');
 const result=supplementIntakePageSchema.parse(await response.json());current();
 if(result.userId!==owner||result.records.some(row=>row.userId!==owner)||result.offset!==offset||result.limit!==25||result.records.length>25)throw Error('Supplement records could not be verified for this account.');return result;
}
export async function readSupplementIntakeRecord(owner:string,id:string,signal?:AbortSignal){
 const current=accountContextGuard(owner);current();if(!/^[a-f0-9]{64}$/.test(id))throw Error('Choose a valid intake entry.');
 const record=supplementIntakeRecordSchema.parse(await(await apiRequest('GET',supplementIntakePath+'/'+id,undefined,undefined,signal)).json());current();
 if(record.userId!==owner||record.id!==id)throw Error('This intake could not be verified for this account.');return record;
}
