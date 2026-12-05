import {equipmentLoadProfileSchema,equipmentId,type EquipmentLoadProfile} from './equipment-access';
import {pairedNativeConfigurations} from './paired-native-loads';
import {displayToKg,type WeightUnit} from './display-units';
export type LoadableDumbbellConfiguration={loadKg:number;nativeTotal:number;baseNative:number;unit:WeightUnit;pairs:{index:number;massNative:number}[]};
type Status='EXACT'|'BETWEEN'|'BELOW_BASE'|'ABOVE_AVAILABLE'|'UNKNOWN_REQUEST'|'SOURCE_UNAVAILABLE'|'COMBINED_SPLIT_UNKNOWN'|'PRECISION_UNSUPPORTED'|'INVALID_REQUEST'|'INCOMPATIBLE_HARDWARE';
/** One unloaded assembly includes its fitted hardware. This never imputes
 * separate handle/collar masses, a second dumbbell or an aggregate split. */
export function loadableDumbbellConfiguration(profile:EquipmentLoadProfile,requestedKg:number|null){
 const result=(status:Status,exact:LoadableDumbbellConfiguration|null=null,lower:LoadableDumbbellConfiguration|null=null,upper:LoadableDumbbellConfiguration|null=null)=>({status,requestedKg,exact,lower,upper});
 const p=equipmentLoadProfileSchema.safeParse(profile);
 if(!p.success||p.data.equipmentId!==equipmentId('Dumbbell')||p.data.loads.kind!=='loadable-dumbbell')return result('SOURCE_UNAVAILABLE');
 if(p.data.convention==='combined-dumbbell')return result('COMBINED_SPLIT_UNKNOWN');
 const source=p.data,q=source.loads as Extract<EquipmentLoadProfile['loads'],{kind:'loadable-dumbbell'}>;
 if(q.hardware&&q.plateBore&&q.hardware!==q.plateBore)return result('INCOMPATIBLE_HARDWARE');
 if(q.base===null)return result('SOURCE_UNAVAILABLE');
 if(requestedKg!==null&&(!Number.isFinite(requestedKg)||requestedKg<0||requestedKg>2000))return result('INVALID_REQUEST');
 if(requestedKg===null)return result('UNKNOWN_REQUEST');
 const rows=pairedNativeConfigurations([q.base],q.pairs);if(!rows)return result('PRECISION_UNSUPPORTED');
 const choices=rows.map(row=>({loadKg:displayToKg(row.nativeTotal,source.unit),nativeTotal:row.nativeTotal,baseNative:q.base!,unit:source.unit,pairs:row.pairIndices.map(index=>({index,massNative:q.pairs[index]}))}));
 const exact=choices.find(c=>c.loadKg===requestedKg);if(exact)return result('EXACT',exact);
 const lower=choices.filter(c=>c.loadKg<requestedKg).at(-1)??null,upper=choices.find(c=>c.loadKg>requestedKg)??null;
 return result(!lower?'BELOW_BASE':!upper?'ABOVE_AVAILABLE':'BETWEEN',null,lower,upper);
}
