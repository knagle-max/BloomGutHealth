import {availableProfileLoads,type EquipmentLoadProfile} from './equipment-access';
/** Adjacent source-listed masses, never a guessed increment or automatic snap. */
export function equipmentLoadNeighbours(profile:EquipmentLoadProfile,currentKg:number|null){
 const values=availableProfileLoads(profile);
 if(!values||currentKg===null||!Number.isFinite(currentKg)||currentKg<0)return{previous:null,next:null};
 return{previous:values.filter(n=>n<currentKg).at(-1)??null,next:values.find(n=>n>currentKg)??null};
}
