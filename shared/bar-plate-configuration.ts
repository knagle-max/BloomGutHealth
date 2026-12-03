import {pairedNativeConfigurations} from './paired-native-loads';
import {equipmentLoadProfileSchema,type EquipmentLoadProfile} from './equipment-access';
import {displayToKg,type WeightUnit} from './display-units';
export type BarPlateConfiguration={loadKg:number;nativeTotal:number;barNative:number;unit:WeightUnit;pairs:{index:number;massNative:number}[]};
type Status='EXACT'|'BETWEEN'|'BELOW_BAR'|'ABOVE_AVAILABLE'|'UNKNOWN_REQUEST'|'SOURCE_UNAVAILABLE'|'PRECISION_UNSUPPORTED'|'INVALID_REQUEST'|'INCOMPATIBLE_HARDWARE';
/** At most2^10 declared pair combinations. A pair is two plates of the stated
 * native mass; duplicate pairs retain their source indices. No fit/capacity or
 * effective resistance is inferred, and this calculation never writes a set. */
export function barPlateConfiguration(profile:EquipmentLoadProfile,requestedKg:number|null){
 const result=(status:Status,exact:BarPlateConfiguration|null=null,lower:BarPlateConfiguration|null=null,upper:BarPlateConfiguration|null=null)=>({status,requestedKg,exact,lower,upper});
 const parsed=equipmentLoadProfileSchema.safeParse(profile);
 if(!parsed.success||parsed.data.loads.kind!=='bar-plates'||parsed.data.loads.bar===null)return result('SOURCE_UNAVAILABLE');
 if(parsed.data.loads.hardware&&parsed.data.loads.plateBore&&parsed.data.loads.hardware!==parsed.data.loads.plateBore)return result('INCOMPATIBLE_HARDWARE');
 if(requestedKg!==null&&(!Number.isFinite(requestedKg)||requestedKg<0||requestedKg>2000))return result('INVALID_REQUEST');
 if(requestedKg===null)return result('UNKNOWN_REQUEST');
 const source=parsed.data,loads=source.loads as Extract<EquipmentLoadProfile['loads'],{kind:'bar-plates'}>,bar=loads.bar!,rows=pairedNativeConfigurations([bar],loads.pairs);
 if(!rows)return result('PRECISION_UNSUPPORTED');
 const configurations:BarPlateConfiguration[]=rows.map(row=>({loadKg:displayToKg(row.nativeTotal,source.unit),nativeTotal:row.nativeTotal,barNative:bar,unit:source.unit,pairs:row.pairIndices.map(index=>({index,massNative:loads.pairs[index]}))}));
 configurations.sort((a,b)=>a.loadKg-b.loadKg);
 const exact=configurations.find(c=>c.loadKg===requestedKg);if(exact)return result('EXACT',exact);
 const lower=configurations.filter(c=>c.loadKg<requestedKg).at(-1)??null,upper=configurations.find(c=>c.loadKg>requestedKg)??null;
 return result(!lower?'BELOW_BAR':!upper?'ABOVE_AVAILABLE':'BETWEEN',null,lower,upper);
}
