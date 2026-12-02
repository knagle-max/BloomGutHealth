import {useState} from 'react';
import {eligibleExerciseDemonstration} from '@shared/exercise-demonstration';
import {exerciseDemonstrations} from '@/content/exercise-demonstrations';
/** No fetch, lazy import, reserved slot or player when no approved binding exists. */
export default function ExerciseDemonstration({exerciseId}:{exerciseId:string}){
 const matches=exerciseDemonstrations.filter(d=>eligibleExerciseDemonstration(d,exerciseId));
 if(matches.length!==1)return null;
 const d=matches[0];return <StaticDemonstration key={exerciseId+':'+d.version} media={d}/>;
}
function StaticDemonstration({media}:{media:NonNullable<ReturnType<typeof eligibleExerciseDemonstration>>}){
 const [selected,setSelected]=useState(0),[failed,setFailed]=useState(false);
 if(failed)return null;const perspective=media.perspectives[selected];
 return <figure className="exercise-demonstration" aria-label="Exercise demonstration">
  <img key={perspective.path} src={perspective.path} alt={perspective.alt} width={perspective.width} height={perspective.height} loading="lazy" decoding="async" onError={()=>setFailed(true)}/>
  {media.perspectives.length>1&&<div role="group" aria-label="Demonstration perspective">{media.perspectives.map((p,i)=><button type="button" key={p.id} aria-pressed={selected===i} onClick={()=>setSelected(i)}>{p.label}</button>)}</div>}
 </figure>;
}
