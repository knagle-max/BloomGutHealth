import {useState} from 'react';
import {equipmentAssemblies} from '@/content/equipment-assemblies';
import {equipmentAssemblyScene,loadableDumbbellScene} from '@shared/equipment-assembly';
import type {EquipmentLoadProfile} from '@shared/equipment-access';
/** Passive previews use the same exact scene calculations as the full drawing. */
export default function EquipmentAssemblyThumbnail({profile,loadKg}:{profile:EquipmentLoadProfile;loadKg:number}){
 const[failed,setFailed]=useState(false);if(failed)return null;
 const scene=profile.loads.kind==='bar-plates'?equipmentAssemblyScene(equipmentAssemblies,profile,loadKg,'olympic-coloured'):loadableDumbbellScene(equipmentAssemblies,profile,loadKg,'olympic-coloured');if(scene.status!=='READY')return null;
 const stage='stage'in scene?scene.stage:scene.handle,base='bar'in scene?scene.bar:scene.handle,plates='plates'in scene?scene.plates:scene.mounted;
 return <svg aria-hidden="true" viewBox={stage.viewBox.join(' ')} className="h-20 w-full rounded bg-muted dark:bg-muted-foreground" data-configuration-thumbnail={scene.configuration.nativeTotal}><image href={base.path} x={stage.viewBox[0]} y={stage.viewBox[1]} width={stage.viewBox[2]} height={stage.viewBox[3]} onError={()=>setFailed(true)}/>{plates.map(p=><g key={`${p.side}-${p.sourceIndex}`} transform={`translate(${p.x} ${p.y}) scale(${p.side==='left'?-1:1} 1)`}><image href={p.path} x={0} y={-p.height/2} width={p.width} height={p.height} onError={()=>setFailed(true)}/></g>)}{'collar'in scene&&scene.collar&&(['left','right']as const).map(side=><g key={side} transform={`translate(${side==='left'?scene.handle.leftStop-scene.depth:scene.handle.rightStop+scene.depth} ${scene.handle.axisY}) scale(${side==='left'?-1:1} 1)`}><image href={scene.collar!.path} x={scene.collar!.viewBox[0]} y={scene.collar!.viewBox[1]} width={scene.collar!.viewBox[2]} height={scene.collar!.viewBox[3]} onError={()=>setFailed(true)}/></g>)}</svg>;
}
