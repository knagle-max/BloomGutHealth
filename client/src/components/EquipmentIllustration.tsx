import {useState} from 'react';
import {equipmentIllustrations} from '@/content/equipment-illustrations';
/** Type-selector artwork only. The adjacent label names the equipment; shapes
 * never imply an owned item, configured hardware, mass or physical capacity. */
export default function EquipmentIllustration({equipmentId}:{equipmentId:string}){
 const illustration=equipmentIllustrations.find(item=>(item.equipmentIds as readonly string[]).includes(equipmentId));
 const [failed,setFailed]=useState<string|null>(null);
 if(!illustration||failed===illustration.path)return null;
 return <img data-equipment-illustration={illustration.assetId} src={illustration.path} alt="" aria-hidden="true" loading="lazy" decoding="async" width={72} height={56} className="h-14 w-[72px] shrink-0 rounded-md bg-muted p-1 object-contain dark:bg-muted-foreground" onError={()=>setFailed(illustration.path)}/>;
}
