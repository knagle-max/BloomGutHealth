import {availableProfileLoads,equipmentId,type EquipmentLoadProfile} from './equipment-access';
import {displayToKg} from './display-units';
/** Exact saved per-bell inventory only. Illustrations cannot establish stock or a split. */
export function dumbbellWeightChoices(profile:EquipmentLoadProfile){
 if(profile.equipmentId!==equipmentId('Dumbbell')||profile.convention!=='per-dumbbell'||profile.loads.kind!=='fixed'||availableProfileLoads(profile)===null)return [];
 return [...profile.loads.values].sort((a,b)=>a-b).map(native=>({native,unit:profile.unit,loadKg:displayToKg(native,profile.unit)}));
}
