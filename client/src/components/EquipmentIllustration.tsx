import {useState} from 'react';
import {equipmentChoice} from '@shared/equipment-access';
import {equipmentIllustrations} from '@/content/equipment-illustrations';
/** Representative type artwork only. The adjacent label names the equipment; shapes
 * never imply an owned item, configured hardware, mass or physical capacity. */
export default function EquipmentIllustration({equipmentId,view='icon'}:{equipmentId:string;view?:'icon'|'reference'}){
 const illustration=equipmentIllustrations.find(item=>(item.equipmentIds as readonly string[]).includes(equipmentId));
 const [failed,setFailed]=useState<string|null>(null);
 if(!illustration||failed===illustration.path)return view==='reference'?<p className="panel-note">Equipment image unavailable.</p>:null;
 if(view==='reference')return <figure data-equipment-reference={illustration.assetId} className="space-y-2"><img src={illustration.path} alt={`${equipmentChoice(equipmentId)?.label??'Equipment'} type reference`} className="h-56 w-full rounded-xl bg-muted p-3 object-contain dark:bg-muted-foreground sm:h-64" width={600} height={450} decoding="async" onError={()=>setFailed(illustration.path)}/><figcaption className="panel-note">Type reference, not a configured load.</figcaption></figure>;
 return <img data-equipment-illustration={illustration.assetId} src={illustration.path} alt="" aria-hidden="true" loading="lazy" decoding="async" width={72} height={56} className="h-14 w-[72px] shrink-0 rounded-md bg-muted p-1 object-contain dark:bg-muted-foreground" onError={()=>setFailed(illustration.path)}/>;
}
