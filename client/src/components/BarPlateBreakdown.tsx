import DynamicBarbell from './DynamicBarbell';
import {useLayoutEffect,useRef} from 'react';
import {barPlateConfiguration,type BarPlateConfiguration} from '@shared/bar-plate-configuration';
import type {EquipmentLoadProfile} from '@shared/equipment-access';
import {kgToDisplay,type WeightUnit} from '@shared/display-units';
import {Button} from './ui/button';
export default function BarPlateBreakdown({profile,loadKg,unit,completed,onAdopt,showDrawing=true}:{profile:EquipmentLoadProfile;loadKg:number|null;unit:WeightUnit;completed:boolean;showDrawing?:boolean;onAdopt:(kg:number)=>void}){
 const root=useRef<HTMLDetailsElement>(null),adopted=useRef(false);
 useLayoutEffect(()=>{if(adopted.current){adopted.current=false;root.current?.querySelector('summary')?.focus();}},[loadKg]);
 const result=barPlateConfiguration(profile,loadKg);
 const breakdown=(c:BarPlateConfiguration,announce=false)=><p role={announce?'status':undefined}>Bar {c.barNative} {c.unit} + each side {c.pairs.length?c.pairs.map(p=>p.massNative).join(' + '):'0'} {c.unit} = {c.nativeTotal} {c.unit} total</p>;
 return <details ref={root} className="space-y-2" data-bar-plate-breakdown><summary className="min-h-11 cursor-pointer">Bar &amp; plate breakdown</summary><p>Current draft: {loadKg===null?'Load unknown':`${kgToDisplay(loadKg,unit)} ${unit}`}</p>
 {result.exact?<>{showDrawing&&<DynamicBarbell key={profile.id+profile.hardwareRevision} profile={profile} loadKg={loadKg}/>}<p>Available configuration for this draft</p>{breakdown(result.exact,true)}</>:<><p>{result.status==='UNKNOWN_REQUEST'?'Enter a load to check your listed plate pairs.':result.status==='INCOMPATIBLE_HARDWARE'?'Declared bar and plate sizes do not match. Numeric entry remains available.':result.status==='SOURCE_UNAVAILABLE'?'Bar or plate details are unavailable.':result.status==='INVALID_REQUEST'?'Check the requested load. Your draft is unchanged.':result.status==='PRECISION_UNSUPPORTED'?'This configuration needs finer precision. Keep using numeric entry.':'No exact configuration in your listed plate pairs. Your draft is unchanged.'}</p><div className="space-y-2">{[result.lower,result.upper].filter((c):c is BarPlateConfiguration=>c!==null).map(c=><div key={c.nativeTotal}>{breakdown(c)}<Button type="button" variant="outline" className="min-h-11" disabled={completed} onClick={()=>{adopted.current=true;onAdopt(c.loadKg);}}>Use {c.nativeTotal} {c.unit} total</Button></div>)}</div></>}
 <p className="panel-note">Edits this draft only. Fit and collar mass unverified.</p></details>;
}
