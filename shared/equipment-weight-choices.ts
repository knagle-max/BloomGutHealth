import {availableProfileLoads,equipmentId,type EquipmentLoadProfile} from './equipment-access';
import {displayToKg} from './display-units';
/** Exact saved per-bell inventory only. Illustrations cannot establish stock or a split. */
export function dumbbellWeightChoices(profile:EquipmentLoadProfile){
 if(profile.equipmentId!==equipmentId('Dumbbell')||profile.convention!=='per-dumbbell'||profile.loads.kind!=='fixed'||availableProfileLoads(profile)===null)return [];
 return [...profile.loads.values].sort((a,b)=>a-b).map(native=>({native,unit:profile.unit,loadKg:displayToKg(native,profile.unit)}));
}

import {pairedNativeConfigurations} from './paired-native-loads';
export function equipmentWeightChoices(profile:EquipmentLoadProfile){
 const fixed=dumbbellWeightChoices(profile);if(fixed.length)return fixed;
 const available=availableProfileLoads(profile),q=profile.loads;if(!available)return [];
 const bar=q.kind==='bar-plates'&&profile.equipmentId===equipmentId('Barbell')&&profile.convention==='barbell-total';
 const dumbbell=q.kind==='loadable-dumbbell'&&profile.equipmentId===equipmentId('Dumbbell')&&profile.convention==='per-dumbbell';
 if(!bar&&!dumbbell)return [];
 const base=q.kind==='bar-plates'?q.bar:q.kind==='loadable-dumbbell'?q.base:null;if(base===null)return [];
 return (pairedNativeConfigurations([base],q.pairs)??[]).map(row=>({native:row.nativeTotal,unit:profile.unit,loadKg:displayToKg(row.nativeTotal,profile.unit)})).filter(row=>available.includes(row.loadKg));
}
