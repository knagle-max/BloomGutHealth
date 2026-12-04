import {pairedNativeConfigurations} from './paired-native-loads';
import {z} from 'zod';
import {displayToKg} from './display-units';
import {setLoadContextSchema} from './training-set-context';
export const equipmentAccessHeader='X-Bloom-Equipment-Fields';
export const equipmentAccessFormat='equipment-access-v4';
/** Stable choice IDs are independent of presentation groups; source labels are
 * requirements, aliases only aid search and never establish interchangeability. */
export const equipmentId=(label:string)=>'equipment.'+label.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export const equipmentGroups=[
 {id:'bodyweight',name:'No equipment & bodyweight',labels:['Bodyweight','Bodyweight / open space','Wall'],extra:['Chair','Doorway clearance','Stable household support']},
 {id:'free-weights',name:'Dumbbells & free weights',labels:['Dumbbell','Kettlebell','Barbell','EZ curl bar','Trap bar','Weight plate','Landmine attachment'],extra:['Dumbbell handles','Collars','Fractional plates','Weighted mace','Weighted club']},
 {id:'benches-racks',name:'Benches, racks & platforms',labels:['Weight bench','Flat weight bench','Incline weight bench','Upright weight bench','Squat rack','Stable step or box','Step or sturdy platform','Plyometric box'],extra:['Adjustable bench','Decline bench','Power rack','Half rack','Squat stands','Safety arms','Lifting platform','Lifting blocks']},
 {id:'machines',name:'Cable & strength machines',labels:['Cable machine','Resistance machine','Lat pulldown machine','Leg extension machine','Lying leg curl machine','Smith machine','Cable rope attachment','Rope attachment','Seated row attachment','Straight-bar attachment'],extra:['Functional trainer','Pulley tower','Assisted pull-up / dip machine','Leg press','Hack squat','Chest press machine','Shoulder press machine','Pec deck','Seated leg curl','Calf raise machine','Abdominal machine','Glute machine','Row machine handle']},
 {id:'bands',name:'Bands, suspension & gymnastics',labels:['Resistance band','Suspension trainer','Gymnastic rings','Pull-up bar'],extra:['Mini-loop band','Long loop band','Tube / handle band','Door anchor','Dip bars','Parallettes','Push-up handles','Ab wheel','Gymnastics bar','Assisted pull-up bands']},
 {id:'conditioning',name:'Functional & conditioning',labels:['Medicine ball','Sandbag','Weighted vest','Rucksack','Weighted sled','Yoke','Jump rope','Stability ball'],extra:['Slam ball','Wall ball','Weighted backpack','Sled harness','Battle ropes','Agility ladder','Cones','Balance pad','Grip trainer','Farmer carry handles']},
 {id:'cardio',name:'Cardio & endurance equipment',labels:['Treadmill','Exercise bike','Air bike','Bicycle','Rowing machine','Elliptical trainer','Stair stepper','Ski ergometer'],extra:['Recumbent bike','Spin bike','Smart trainer','Walking pad','Curved treadmill','Pedal ergometer']},
 {id:'mobility',name:'Mobility & floor equipment',labels:['Exercise mat','Foam roller'],extra:['Yoga block','Yoga strap','Massage ball','Mobility stick','Stretching strap','Balance board','Yoga bolster']},
 {id:'sport',name:'Sport, swimming & outdoor access',labels:['Pool','Pool or open water','Skates','Skis','Kayak','Canoe','Paddleboard'],extra:['Running route','Track','Hill / stairs','Soccer equipment','Basketball equipment','Tennis / racquet gear','Swim fins','Kickboard','Ski poles','Cross-country ski kit','Rollerblades','Paddles']},
]as const;
const aliases:Record<string,string[]>={'Dumbbell':['dumbbells','free weights'],'Exercise bike':['stationary bike','cycling'],'Resistance band':['bands','elastic'],'Pull-up bar':['pullup','chin up bar'],'Weight bench':['bench'],'Cable machine':['cables','pulley'],'Barbell':['bar','olympic bar'],'Rucksack':['backpack']};
export const equipmentChoices=equipmentGroups.flatMap(group=>[...group.labels.map(label=>({id:equipmentId(label),label,groupId:group.id,sourceLabels:[label]as string[],aliases:aliases[label]??[]})),...group.extra.map(label=>({id:'extra.'+equipmentId(label).slice(10),label,groupId:group.id,sourceLabels:[]as string[],aliases:[]as string[]}))]);
const choices=new Map(equipmentChoices.map(c=>[c.id,c]));
export const equipmentChoice=(id:string)=>choices.get(id);
const choiceId=z.string().max(120).refine(id=>choices.has(id),'Choose equipment from the list');
const quantity=z.number().finite().min(0).max(5000);
export const equipmentHardwareSchema=z.enum(['olympic-50mm','standard-1-inch']);
export const equipmentHardwareLabels={'olympic-50mm':'Olympic — 50 mm','standard-1-inch':'Standard — 1 inch'} as const;
export const equipmentLoadProfileSchema=z.object({
 id:z.string().uuid(),hardwareRevision:z.string().uuid().optional(),name:z.string().trim().min(1).max(80).optional(),equipmentId:choiceId,convention:setLoadContextSchema.shape.convention,unit:z.enum(['kg','lb']),
 loads:z.discriminatedUnion('kind',[
  z.object({kind:z.literal('fixed'),values:z.array(quantity).max(500)}).strict(),
  z.object({kind:z.literal('adjustable'),min:quantity.nullable(),max:quantity.nullable(),step:quantity.nullable()}).strict(),
  z.object({kind:z.literal('loadable-dumbbell'),base:quantity.nullable(),collars:z.enum(['unknown','none','pair']),hardware:equipmentHardwareSchema.nullable().optional(),plateBore:equipmentHardwareSchema.nullable().optional(),pairs:z.array(quantity.positive()).max(10)}).strict(),
 z.object({kind:z.literal('bar-plates'),bar:quantity.nullable(),hardware:equipmentHardwareSchema.nullable().optional(),plateBore:equipmentHardwareSchema.nullable().optional(),pairs:z.array(quantity.positive()).max(10)}).strict(),
 ]),
}).strict().superRefine((p,ctx)=>{
 if(p.loads.kind==='loadable-dumbbell'&&!p.hardwareRevision)ctx.addIssue({code:'custom',message:'A loadable setup needs a source revision'});
 if(p.loads.kind==='bar-plates'&&(p.loads.hardware||p.loads.plateBore)&&!p.hardwareRevision)ctx.addIssue({code:'custom',message:'Hardware confirmation needs a source revision'});
 const q=p.loads,values=q.kind==='fixed'?q.values:q.kind==='adjustable'?[q.min,q.max,q.step]:q.kind==='bar-plates'?[q.bar,...q.pairs]:[q.base,...q.pairs];
 if(values.some(n=>n!==null&&displayToKg(n,p.unit)>2000))ctx.addIssue({code:'custom',message:'Check the load and unit'});
 if(q.kind==='loadable-dumbbell'){if(p.equipmentId!==equipmentId('Dumbbell')||!['per-dumbbell','combined-dumbbell'].includes(p.convention)||q.base!==null&&q.base<=0)ctx.addIssue({code:'custom',message:'Use a dumbbell basis and a known positive unloaded mass, or leave it unknown'});if(q.base!==null&&displayToKg(q.base+q.pairs.reduce((sum,n)=>sum+n*2,0),p.unit)>2000)ctx.addIssue({code:'custom',message:'Check total unloaded and plate mass'});}
 if(q.kind==='fixed'&&new Set(q.values).size!==q.values.length)ctx.addIssue({code:'custom',message:'List each available weight once'});
 if(q.kind==='adjustable'&&q.step!==null&&q.step<=0)ctx.addIssue({code:'custom',message:'Step must be positive'});
 if(q.kind==='adjustable'&&q.min!==null&&q.max!==null&&q.step!==null){const steps=(q.max-q.min)/q.step;if(steps<0||steps>499||Math.abs(steps-Math.round(steps))>1e-6)ctx.addIssue({code:'custom',message:'Check the range and step (up to 500 weights)'});}
 if(q.kind==='bar-plates'&&q.bar!==null&&displayToKg(q.bar+q.pairs.reduce((sum,n)=>sum+n*2,0),p.unit)>2000)ctx.addIssue({code:'custom',message:'Check total bar and plate loads'});
 if(q.kind==='bar-plates'&&(p.convention!=='barbell-total'||q.bar!==null&&q.bar<=0))ctx.addIssue({code:'custom',message:'Use total barbell load with a known positive bar weight'});
});
export type EquipmentLoadProfile=z.infer<typeof equipmentLoadProfileSchema>;
export const bandEquipmentIds=[equipmentId('Resistance band'),'extra.mini-loop-band','extra.long-loop-band','extra.tube-handle-band','extra.assisted-pull-up-bands'] as const;
const bandText=z.string().trim().min(1).max(80).refine(v=>!/[\u0000-\u001f\u007f]/.test(v),'Use a plain label');
export const equipmentBandSchema=z.object({id:z.string().uuid(),revision:z.string().uuid(),equipmentId:z.string().refine(id=>(bandEquipmentIds as readonly string[]).includes(id)),name:bandText,level:bandText.optional(),manufacturer:bandText.optional(),product:bandText.optional(),colour:bandText.optional(),construction:bandText.optional(),quantity:z.number().int().min(0).max(1000).nullable()}).strict();
export type EquipmentBand=z.infer<typeof equipmentBandSchema>;
export const equipmentContextSchema=z.object({
 id:z.string().uuid(),name:z.string().trim().min(1).max(40),reviewedAt:z.string().datetime({offset:true}),
 items:z.array(z.object({id:choiceId,availability:z.enum(['usually','sometimes','unknown']),quantity:z.number().int().min(0).max(1000).nullable().optional()}).strict()).max(250),
 bands:z.array(equipmentBandSchema).max(50).optional(),
 customEquipment:z.array(z.string().trim().min(1).max(120)).max(20),profiles:z.array(equipmentLoadProfileSchema).max(30),
}).strict().superRefine((c,ctx)=>{
 if(new Set(c.items.map(i=>i.id)).size!==c.items.length||new Set(c.profiles.map(p=>p.id)).size!==c.profiles.length)ctx.addIssue({code:'custom',message:'Keep equipment identities unique'});
 if(new Set(c.bands?.map(b=>b.id)).size!==(c.bands?.length??0)||c.bands?.some(b=>!c.items.some(i=>i.id===b.equipmentId)))ctx.addIssue({code:'custom',message:'Keep named bands unique and attached to selected band equipment'});
 if(c.profiles.some(p=>!c.items.some(i=>i.id===p.equipmentId)))ctx.addIssue({code:'custom',message:'A load profile needs selected equipment'});
});
export type EquipmentContext=z.infer<typeof equipmentContextSchema>;
export const equipmentAccessSchema=z.object({version:z.literal(1),defaultContextId:z.string().uuid().nullable(),contexts:z.array(equipmentContextSchema).max(10)}).strict().superRefine((a,ctx)=>{
 if(new Set(a.contexts.map(c=>c.id)).size!==a.contexts.length||new Set(a.contexts.flatMap(c=>c.profiles.map(p=>p.id))).size!==a.contexts.flatMap(c=>c.profiles).length)ctx.addIssue({code:'custom',message:'Keep setup and profile identities unique'});
 if(new Set(a.contexts.flatMap(c=>c.bands?.map(b=>b.id)??[])).size!==a.contexts.reduce((sum,c)=>sum+(c.bands?.length??0),0))ctx.addIssue({code:'custom',message:'Keep band identities unique across setups'});
 if(a.defaultContextId!==null&&!a.contexts.some(c=>c.id===a.defaultContextId))ctx.addIssue({code:'custom',message:'Choose an existing default setup'});
});
export type EquipmentAccess=z.infer<typeof equipmentAccessSchema>;
export function equipmentFit(exercise:{equipment:readonly string[]},context:EquipmentContext|null){
 if(!context||!exercise.equipment.length)return{state:'unknown' as const,missing:[...exercise.equipment]};
 const required=exercise.equipment;if(required.some(label=>!equipmentChoices.some(c=>c.sourceLabels.includes(label))))return{state:'unknown' as const,missing:[...required]};
 const declared=(label:string)=>context.items.filter(i=>i.quantity!==0&&equipmentChoice(i.id)?.sourceLabels.includes(label));
 const missing=required.filter(label=>!declared(label).length);
 if(missing.length)return{state:'other' as const,missing};
 return{state:required.every(label=>declared(label).some(i=>i.availability==='usually'))?'listed' as const:'unknown' as const,missing:[]};
}
export function rankEquipmentChoices<T extends{equipment:readonly string[]}>(items:readonly T[],context:EquipmentContext|null,strict=false){
 const score={listed:0,unknown:1,other:2};return items.map((item,index)=>({item,index,fit:equipmentFit(item,context)})).filter(row=>!strict||row.fit.state==='listed').sort((a,b)=>score[a.fit.state]-score[b.fit.state]||a.index-b.index).map(row=>row.item);
}
export function availableProfileLoads(profile:EquipmentLoadProfile):number[]|null{
 if(!equipmentLoadProfileSchema.safeParse(profile).success)return null;
 const q=profile.loads;let values:number[];
 if((q.kind==='bar-plates'||q.kind==='loadable-dumbbell')&&q.hardware&&q.plateBore&&q.hardware!==q.plateBore)return null;
 if(q.kind==='fixed'){if(!q.values.length)return null;values=q.values;}
 else if(q.kind==='adjustable'){if(q.min===null||q.max===null||q.step===null||q.step<=0)return null;const count=Math.round((q.max-q.min)/q.step);if(count<0||count>499)return null;values=Array.from({length:count+1},(_,i)=>Number((q.min!+i*q.step!).toFixed(8)));}
 else{const base=q.kind==='bar-plates'?q.bar:q.base;if(base===null||q.kind==='loadable-dumbbell'&&profile.convention!=='per-dumbbell')return null;const rows=pairedNativeConfigurations([base],q.pairs);if(!rows)return null;values=rows.map(row=>row.nativeTotal);}
 return Array.from(new Set(values.map(n=>displayToKg(n,profile.unit)))).filter(n=>n<=2000).sort((a,b)=>a-b);
}
export function nextAvailableProfileLoad(profile:EquipmentLoadProfile,currentKg:number){return availableProfileLoads(profile)?.find(n=>n>currentKg+1e-6)??null;}
export const equipmentProfileKey=(profile:EquipmentLoadProfile)=>'equipment:'+profile.id+(profile.hardwareRevision?'@'+profile.hardwareRevision:'');
export const equipmentPresets:Record<string,readonly string[]>={
 'No equipment':['Bodyweight','Bodyweight / open space'],
 'Home essentials':['Bodyweight','Bodyweight / open space','Exercise mat','Dumbbell','Resistance band'],
 'Dumbbells only':['Bodyweight','Dumbbell'],
 'Full gym':['Bodyweight','Dumbbell','Barbell','Weight bench','Flat weight bench','Incline weight bench','Upright weight bench','Squat rack','Cable machine','Resistance machine','Pull-up bar','Lat pulldown machine','Leg extension machine','Lying leg curl machine','Smith machine'],
 'Cardio equipment':['Treadmill','Exercise bike','Rowing machine'],
};

/** User-owned options remain selectable without silently changing catalogue
 * requirements. An explicit extra choice is not a curated compatibility claim. */
export function equipmentProfilesForExercise(context:EquipmentContext|null|undefined,exercise:{equipment:readonly string[]}|null){
 const owned=context?.profiles.filter(p=>context.items.some(item=>item.id===p.equipmentId&&item.availability==='usually'&&item.quantity!==0))??[];
 const matches=(p:EquipmentLoadProfile)=>!exercise||!!equipmentChoice(p.equipmentId)?.sourceLabels.some(label=>exercise.equipment.includes(label));
 return{matched:owned.filter(matches),other:owned.filter(p=>!matches(p))};
}

/** Qualitative inventory identity only: no calibration, force, or load convention. */
export function qualitativeEquipmentOptions(context:EquipmentContext|null|undefined){
 const supported=new Set(['Resistance band','Cable rope attachment','Rope attachment','Seated row attachment','Straight-bar attachment'].map(equipmentId).concat(['extra.mini-loop-band','extra.long-loop-band','extra.tube-handle-band','extra.door-anchor','extra.assisted-pull-up-bands','extra.row-machine-handle']));
 return (context?.items??[]).filter(item=>supported.has(item.id)&&item.availability==='usually'&&item.quantity!==0).map(item=>({equipmentId:item.id,label:equipmentChoice(item.id)!.label,key:`qualitative:${context!.id}:${item.id}`}));
}

/** Until multi-role recording is available, never replace an established primary
 * source with a qualitative attachment/type reference. */
export function canRecordQualitativeEquipment(context:{equipmentKey:string}|null|undefined){return !context||context.equipmentKey.startsWith('qualitative:');}

/** Functional roles are explicit source references, not a compatibility or force
 * model. Keep published attachment keys unchanged for historical comparison. */
export function supplementaryEquipmentOptions(context:EquipmentContext|null|undefined,role:'attachment'|'support'){
 if(role==='attachment')return qualitativeEquipmentOptions(context).filter(o=>['equipment.cable-rope-attachment','equipment.rope-attachment','equipment.seated-row-attachment','equipment.straight-bar-attachment','extra.row-machine-handle'].includes(o.equipmentId));
 const additional=new Set(['Exercise mat','Stability ball'].map(equipmentId).concat(['extra.yoga-block','extra.balance-pad','extra.yoga-bolster']));
 return (context?.items??[]).filter(item=>item.availability==='usually'&&item.quantity!==0&&(equipmentChoice(item.id)?.groupId==='benches-racks'||additional.has(item.id))).map(item=>({equipmentId:item.id,label:equipmentChoice(item.id)!.label,key:`support:${context!.id}:${item.id}`}));
}

/** Inventory edits may remove current entries, never historical set snapshots. */
export function bandsForEquipment(bands:EquipmentBand[]|undefined,items:readonly {id:string}[]){return bands?.filter(b=>items.some(i=>i.id===b.equipmentId));}
