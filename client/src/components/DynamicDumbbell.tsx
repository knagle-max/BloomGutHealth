import LoadableDumbbell from './LoadableDumbbell';
import {useCallback,useState} from 'react';
import {equipmentAssemblies} from '@/content/equipment-assemblies';
import {fixedDumbbellScene} from '@shared/equipment-assembly';
import {equipmentId,type EquipmentLoadProfile} from '@shared/equipment-access';
import {kgToDisplay,type WeightUnit} from '@shared/display-units';
export default function DynamicDumbbell({profile,loadKg,unit,expanded=false}:{profile:EquipmentLoadProfile;loadKg:number|null;unit:WeightUnit;expanded?:boolean}){
 const reveal=useCallback((node:HTMLDetailsElement|null)=>{if(node&&expanded)node.open=true;},[expanded]);
 const [failed,setFailed]=useState(false),scene=fixedDumbbellScene(equipmentAssemblies,profile,loadKg);
 if(profile.equipmentId!==equipmentId('Dumbbell'))return null;
 if(profile.loads.kind==='loadable-dumbbell')return <LoadableDumbbell key={profile.id+profile.hardwareRevision} profile={profile} loadKg={loadKg} expanded={expanded}/>;
 if(failed||scene.status!=='READY')return <p className="panel-note">{scene.status==='COMBINED_SPLIT_UNKNOWN'?'Combined load does not identify each dumbbell’s weight. Numeric entry remains available.':scene.status==='UNSUPPORTED_BASIS'?'Choose a confirmed per-dumbbell load basis for this reference.':'No matching dumbbell drawing. Numeric entry remains available.'}</p>;
 return <details ref={reveal} data-dynamic-dumbbell><summary className="min-h-11 cursor-pointer">Dumbbell reference</summary><p>{'Per dumbbell'}</p><p>{kgToDisplay(scene.perBellKg,unit)} {unit} per dumbbell</p><div className="max-w-xs">{Array.from({length:scene.count},(_,index)=><img key={index} src={scene.drawing.path} alt={`Representative fixed dumbbell, ${kgToDisplay(scene.perBellKg,unit)} ${unit}`} className="h-auto w-full rounded-xl bg-muted dark:bg-muted-foreground" width={600} height={450} loading="lazy" decoding="async" onError={()=>setFailed(true)}/>)}</div><p className="panel-note">Reference drawing; dimensions vary.</p></details>;
}
