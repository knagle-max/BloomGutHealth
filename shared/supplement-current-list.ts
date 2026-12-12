import {z} from 'zod';
/** Projection of saved self-report only; no label, schedule or ingestion assertion. */
export const supplementCurrentListSchema=z.object({userId:z.string().min(1),revision:z.string().regex(/^[a-f0-9]{64}$/),source:z.literal('self-reported-current-list'),entries:z.array(z.string().trim().min(1).max(200)).max(40)}).strict();
export function supplementStatementDescription(statement:string):{name:string;servingDescription:null}|null {
 const parsed=z.string().trim().min(1).max(160).safeParse(statement);
 return parsed.success?{name:parsed.data,servingDescription:null}:null;
}
