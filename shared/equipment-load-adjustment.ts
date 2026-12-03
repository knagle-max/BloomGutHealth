import {availableProfileLoads,type EquipmentLoadProfile} from './equipment-access';
/** Adjacent source-listed masses, never a guessed increment or automatic snap. */
export function equipmentLoadNeighbours(profile:EquipmentLoadProfile,currentKg:number|null){
 const values=availableProfileLoads(profile);
 if(!values||currentKg===null||!Number.isFinite(currentKg)||currentKg<0)return{previous:null,next:null};
 return{previous:values.filter(n=>n<currentKg).at(-1)??null,next:values.find(n=>n>currentKg)??null};
}

import {equipmentLoadProfileSchema} from './equipment-access';
import {displayToKg,kgToDisplay,type WeightUnit} from './display-units';
import {nativeDecimalAtoms,nativeDecimalNumber} from './paired-native-loads';
export function customEquipmentStepAllowed(profile:EquipmentLoadProfile){
 if(!equipmentLoadProfileSchema.safeParse(profile).success||availableProfileLoads(profile)!==null)return false;
 const q=profile.loads;
 return !((q.kind==='bar-plates'||q.kind==='loadable-dumbbell')&&q.hardware&&q.plateBore&&q.hardware!==q.plateBore);
}
/** User arithmetic, not inventory or physical availability. Canonical conversion
 * noise may be removed only when the native decimal reproduces the exact kg. */
export function explicitEquipmentLoadStep(currentKg:number|null,stepNative:number|null,unit:WeightUnit){
 const result=(status:'READY'|'UNKNOWN_LOAD'|'INVALID_LOAD'|'STEP_REQUIRED'|'INVALID_STEP'|'PRECISION_UNSUPPORTED',subtract:number|null=null,add:number|null=null)=>({status,subtract,add});
 if(currentKg===null)return result('UNKNOWN_LOAD');
 if(!Number.isFinite(currentKg)||currentKg<0||currentKg>2000)return result('INVALID_LOAD');
 if(stepNative===null)return result('STEP_REQUIRED');
 if(!Number.isFinite(stepNative)||stepNative<=0||displayToKg(stepNative,unit)>2000)return result('INVALID_STEP');
 let currentNative=kgToDisplay(currentKg,unit),current=nativeDecimalAtoms(currentNative);
 if(current===null||displayToKg(currentNative,unit)!==currentKg){
  const compact=Number(currentNative.toPrecision(12));
  if(displayToKg(compact,unit)!==currentKg)return result('PRECISION_UNSUPPORTED');
  currentNative=compact;current=nativeDecimalAtoms(currentNative);
 }
 const step=nativeDecimalAtoms(stepNative);if(current===null||step===null)return result('PRECISION_UNSUPPORTED');
 const convert=(value:bigint)=>{if(value<BigInt(0))return null;const native=nativeDecimalNumber(value);if(native===null)return null;const kg=displayToKg(native,unit);return kg<=2000?kg:null;};
 return result('READY',convert(current-step),convert(current+step));
}
