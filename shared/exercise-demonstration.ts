import {z} from 'zod';
import {catalogueExercise,exerciseCatalogueVersion} from './exercise-catalogue';
const path=z.string().regex(/^\/(images|brand|science)\/[A-Za-z0-9_@./-]+$/).refine(s=>!s.split('/').includes('..'));
/** Attached to the existing canonical visual registry, never a separate store.
 * Movement variants already have distinct canonical catalogue identities. */
export const exerciseDemonstrationSchema=z.object({
 exerciseIds:z.array(z.string().min(1)).min(1),catalogueVersion:z.string().min(1),version:z.string().min(1),
 kind:z.enum(['image','svg-diagram','image-sequence','video-loop','interactive-3d']),
 reviewStatus:z.enum(['pending','approved','withdrawn']),
 provenance:z.string().min(1),license:z.object({identifier:z.string().min(1),evidence:z.string().min(1),redistributionApproved:z.boolean()}),
 perspectives:z.array(z.object({id:z.string().min(1),label:z.string().min(1),alt:z.string().trim().min(1),path,sha256:z.string().regex(/^[a-f0-9]{64}$/),width:z.number().int().positive().max(8192),height:z.number().int().positive().max(8192)})).min(1).max(8),
}).strict();
export type ExerciseDemonstration=z.infer<typeof exerciseDemonstrationSchema>;
/** This release supports inert static media only. Future renderers extend this
 * boundary without page changes. Unsupported kinds never fetch or autoplay. */
export function eligibleExerciseDemonstration(input:unknown,exerciseId:string):ExerciseDemonstration|null{
 const parsed=exerciseDemonstrationSchema.safeParse(input);if(!parsed.success)return null;const d=parsed.data;
 if(!catalogueExercise(exerciseId)||d.catalogueVersion!==exerciseCatalogueVersion||!d.exerciseIds.includes(exerciseId)||d.reviewStatus!=='approved'||!d.license.redistributionApproved||!['image','svg-diagram'].includes(d.kind))return null;
 if(new Set(d.perspectives.map(p=>p.id)).size!==d.perspectives.length)return null;
 if(d.perspectives.some(p=>!(d.kind==='svg-diagram'?/\.svg$/:/\.(png|webp|jpg|jpeg|avif)$/).test(p.path)))return null;
 return d;
}
