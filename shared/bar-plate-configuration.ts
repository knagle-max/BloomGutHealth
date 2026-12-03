import {equipmentLoadProfileSchema,type EquipmentLoadProfile} from './equipment-access';
import {displayToKg,type WeightUnit} from './display-units';
export type BarPlateConfiguration={loadKg:number;nativeTotal:number;barNative:number;unit:WeightUnit;pairs:{index:number;massNative:number}[]};
type Status='EXACT'|'BETWEEN'|'BELOW_BAR'|'ABOVE_AVAILABLE'|'UNKNOWN_REQUEST'|'SOURCE_UNAVAILABLE'|'PRECISION_UNSUPPORTED'|'INVALID_REQUEST';
const scale=BigInt(1_000_000_000_000);
/** Native decimal arithmetic, not a denomination rounding rule. Unsupported
 * precision abstains; the original numeric writer remains unrestricted. */
function atoms(value:number):bigint|null{
 const [mantissa,exponent='0']=String(value).toLowerCase().split('e'),[whole,fraction='']=mantissa.split('.'),places=fraction.length-Number(exponent);
 if(places>12)return null;
 return BigInt(whole+fraction+'0'.repeat(12-places));
}
/** At most2^10 declared pair combinations. A pair is two plates of the stated
 * native mass; duplicate pairs retain their source indices. No fit/capacity or
 * effective resistance is inferred, and this calculation never writes a set. */
export function barPlateConfiguration(profile:EquipmentLoadProfile,requestedKg:number|null){
 const result=(status:Status,exact:BarPlateConfiguration|null=null,lower:BarPlateConfiguration|null=null,upper:BarPlateConfiguration|null=null)=>({status,requestedKg,exact,lower,upper});
 const parsed=equipmentLoadProfileSchema.safeParse(profile);
 if(!parsed.success||parsed.data.loads.kind!=='bar-plates'||parsed.data.loads.bar===null)return result('SOURCE_UNAVAILABLE');
 if(requestedKg!==null&&(!Number.isFinite(requestedKg)||requestedKg<0||requestedKg>2000))return result('INVALID_REQUEST');
 if(requestedKg===null)return result('UNKNOWN_REQUEST');
 const source=parsed.data,loads=source.loads as Extract<EquipmentLoadProfile['loads'],{kind:'bar-plates'}>,bar=loads.bar!,base=atoms(bar),pairs=loads.pairs.map(atoms);
 if(base===null||pairs.some(p=>p===null))return result('PRECISION_UNSUPPORTED');
 const states=new Map<bigint,number[]>([[base,[]]]);
 for(let index=0;index<pairs.length;index++)for(const[total,indices]of Array.from(states)){const next=total+BigInt(2)*pairs[index]!,candidate=[...indices,index],prior=states.get(next);if(!prior||candidate.length<prior.length)states.set(next,candidate);}
 const configurations:BarPlateConfiguration[]=[];
 for(const[total,indices]of Array.from(states)){const nativeTotal=Number(total)/Number(scale);if(atoms(nativeTotal)!==total)return result('PRECISION_UNSUPPORTED');configurations.push({loadKg:displayToKg(nativeTotal,source.unit),nativeTotal,barNative:bar,unit:source.unit,pairs:indices.map(index=>({index,massNative:loads.pairs[index]}))});}
 configurations.sort((a,b)=>a.loadKg-b.loadKg);
 const exact=configurations.find(c=>c.loadKg===requestedKg);if(exact)return result('EXACT',exact);
 const lower=configurations.filter(c=>c.loadKg<requestedKg).at(-1)??null,upper=configurations.find(c=>c.loadKg>requestedKg)??null;
 return result(!lower?'BELOW_BAR':!upper?'ABOVE_AVAILABLE':'BETWEEN',null,lower,upper);
}
