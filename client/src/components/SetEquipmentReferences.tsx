import type {EquipmentContext} from '@shared/equipment-access';
import {qualitativeEquipmentOptions} from '@shared/equipment-access';
import type {SetLoadContext} from '@shared/training-set-context';
import EquipmentIllustration from './EquipmentIllustration';
/** Supplementary source facts never replace the primary resistance identity. */
export default function SetEquipmentReferences({setup,value,disabled,onChange}:{setup:EquipmentContext|null|undefined;value:SetLoadContext['equipmentReferences'];disabled:boolean;onChange:(value:NonNullable<SetLoadContext['equipmentReferences']>)=>void}){
 const owned=qualitativeEquipmentOptions(setup).filter(o=>['equipment.cable-rope-attachment','equipment.rope-attachment','equipment.seated-row-attachment','equipment.straight-bar-attachment','extra.row-machine-handle'].includes(o.equipmentId));
 const options=[...owned.map(o=>({...o,saved:false})),...(value??[]).filter(r=>r.role==='attachment'&&!owned.some(o=>o.key===r.equipmentKey)).map(r=>({key:r.equipmentKey,label:r.label,equipmentId:'',saved:true}))];
 if(!options.length)return null;
 return <fieldset className="space-y-2"><legend className="sr-only">Attachments</legend><h4 className="font-semibold">Attachments</h4><div className="flex flex-wrap gap-2">{options.map(option=>{const selected=value?.some(r=>r.role==='attachment'&&r.equipmentKey===option.key)??false;return <label key={option.key} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-background px-3 py-2"><input type="checkbox" className="h-5 w-5 accent-primary" checked={selected} disabled={disabled||!selected&&(value?.length??0)>=8} onChange={e=>onChange(e.target.checked?[...(value??[]),{role:'attachment',equipmentKey:option.key,label:option.label,quantity:1}]:(value??[]).filter(r=>!(r.role==='attachment'&&r.equipmentKey===option.key)))}/>{option.equipmentId&&<EquipmentIllustration equipmentId={option.equipmentId}/>}<span>{option.label}{option.saved?' · Recorded reference':''}</span></label>;})}</div><p className="panel-note">Keep the machine load above. Attachment fit is user-selected.</p></fieldset>;
}
