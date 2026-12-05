const scale=BigInt(1_000_000_000_000);
export function nativeDecimalAtoms(value:number):bigint|null{
 if(!Number.isFinite(value)||value<0||value>5000)return null;
 const [mantissa,exponent='0']=String(value).toLowerCase().split('e'),[whole,fraction='']=mantissa.split('.'),places=fraction.length-Number(exponent);
 if(places>12)return null;
 return BigInt(whole+fraction+'0'.repeat(12-places));
}
export function nativeDecimalNumber(value:bigint){const number=Number(value)/Number(scale);return nativeDecimalAtoms(number)===value?number:null;}
/** Native decimal arithmetic only; unsupported precision abstains, not rounds. */
export function pairedNativeConfigurations(baseParts:readonly number[],pairs:readonly number[]){
 if(!baseParts.length||baseParts.length>4||pairs.length>10)return null;
 const baseAtoms=baseParts.map(nativeDecimalAtoms),pairAtoms=pairs.map(nativeDecimalAtoms);
 if(baseAtoms.some(n=>n===null)||pairAtoms.some(n=>n===null)||pairs.some(n=>n<=0))return null;
 const base=baseAtoms.reduce<bigint>((sum,n)=>sum+n!,BigInt(0));
 const states=new Map<bigint,number[]>([[base,[]]]);
 for(let index=0;index<pairAtoms.length;index++)for(const[total,indices]of Array.from(states)){const next=total+BigInt(2)*pairAtoms[index]!,candidate=[...indices,index],prior=states.get(next);if(!prior||candidate.length<prior.length)states.set(next,candidate);}
 const rows:{nativeTotal:number;pairIndices:number[]}[]=[];
 for(const[total,pairIndices]of Array.from(states)){const value=nativeDecimalNumber(total);if(value===null)return null;rows.push({nativeTotal:value,pairIndices});}
 return rows.sort((a,b)=>a.nativeTotal-b.nativeTotal);
}
