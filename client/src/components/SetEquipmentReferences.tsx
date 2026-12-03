import React from 'react';
import type {EquipmentContext} from '@shared/equipment-access';
import {supplementaryEquipmentOptions} from '@shared/equipment-access';
import type {SetLoadContext} from '@shared/training-set-context';
import EquipmentIllustration from './EquipmentIllustration';
/** Supplementary source facts never replace the primary resistance identity. */
export default function SetEquipmentReferences({setup,value,disabled,onChange}:{setup:EquipmentContext|null|undefined;value:SetLoadContext['equipmentReferences'];disabled:boolean;onChange:(value:NonNullable<SetLoadContext['equipmentReferences']>)=>void}){
 if(!(['attachment','support'] as const).some(role=>supplementaryEquipmentOptions(setup,role).length||value?.some(r=>r.role===role)))return null;
 return <div className="space-y-3">{(['attachment','support'] as const).map(role=><ReferenceGroup key={role} role={role} setup={setup} value={value} disabled={disabled} onChange={onChange}/>)}</div>;
}
function ReferenceGroup({role,setup,value,disabled,onChange}:{role:'attachment'|'support';setup:EquipmentContext|null|undefined;value:SetLoadContext['equipmentReferences'];disabled:boolean;onChange:(value:NonNullable<SetLoadContext['equipmentReferences']>)=>void}){
 const owned=supplementaryEquipmentOptions(setup,role);
 const options=[...owned.map(o=>({...o,saved:false})),...(value??[]).filter(r=>r.role===role&&!owned.some(o=>o.key===r.equipmentKey)).map(r=>({key:r.equipmentKey,label:r.label,equipmentId:'',saved:true}))];
 if(!options.length)return null;
 const title=role==='attachment'?'Attachments':'Support equipment';
 return <fieldset className="space-y-2"><legend className="sr-only">{title}</legend><h4 className="font-semibold">{title}</h4><div className="flex flex-wrap gap-2">{options.map(option=>{const selected=value?.some(r=>r.role===role&&r.equipmentKey===option.key)??false;return <label key={option.key} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-background px-3 py-2"><input type="checkbox" className="h-5 w-5 accent-primary" checked={selected} disabled={disabled||!selected&&(value?.length??0)>=8} onChange={e=>onChange(e.target.checked?[...(value??[]),{role,equipmentKey:option.key,label:option.label,quantity:1}]:(value??[]).filter(r=>!(r.role===role&&r.equipmentKey===option.key)))}/>{option.equipmentId&&<EquipmentIllustration equipmentId={option.equipmentId}/>}<span>{option.label}{option.saved?' · Recorded reference':''}</span></label>;})}</div>{role==='attachment'&&<p className="panel-note">Keep the machine load above. Attachment fit is user-selected.</p>}</fieldset>;
}
