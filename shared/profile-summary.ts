import {ageInYear} from './profile-demographics';
import {formatHeightEntry,formatMassEntry} from './measurement-entry';
import type {DisplayUnits} from './experience';
const amount=(value:string)=>Number(value).toLocaleString(undefined,{maximumFractionDigits:2});
/** Presentation only. Never reads an edit draft or writes rounded measurements. */
export function profileSummaryRows(source:Record<string,unknown>,units:Pick<DisplayUnits,'height'|'bodyWeight'>,year:number){
 const birth=source.birthYearSupported===true&&typeof source.birthYear==='number'?source.birthYear:null;
 const age=birth===null?null:ageInYear(birth,year);
 function measurement(value:unknown,kind:'height'|'weight'){
  if(value==null)return 'Not provided';if(typeof value!=='number'||!Number.isFinite(value)||value<=0)return 'Unavailable';
  if(kind==='height'){const entry=formatHeightEntry(value,units.height);if(entry.unit==='ft-in'){const inches=Number(Number(entry.inches).toFixed(2));return `${Number(entry.primary)+(inches>=12?1:0)} ft ${amount(String(inches>=12?0:inches))} in`;}return `${amount(entry.primary)} ${entry.unit}`;}
  const entry=formatMassEntry(value,units.bodyWeight);return `${amount(entry.value)} ${entry.unit}`;
 }
 const activity:{[key:string]:string}={sedentary:'Sedentary',light:'Light',moderate:'Moderate',active:'Active',very_active:'Very active'};
 return[
  {key:'birthYear',label:'Birth year',value:source.birthYearSupported===false?'Not available from this source':source.birthYear==null?'Not provided':age===null?'Unavailable':String(birth)},
  {key:'age',label:age===null?'Reported age':`Age in ${year}`,value:age!==null?String(age):source.age==null?'Not provided':typeof source.age==='number'&&Number.isInteger(source.age)&&source.age>=1&&source.age<=120?String(source.age):'Unavailable'},
  {key:'sex',label:'Sex for reference ranges',value:source.sex==null||source.sex===''?'Not provided':source.sex==='female'?'Female':source.sex==='male'?'Male':'Unavailable'},
  {key:'height',label:'Height',value:measurement(source.heightCm,'height')},{key:'weight',label:'Body weight',value:measurement(source.weightKg,'weight')},
  {key:'activity',label:'Usual activity',value:source.activityLevel==null||source.activityLevel===''?'Not provided':typeof source.activityLevel==='string'&&Object.hasOwn(activity,source.activityLevel)?activity[source.activityLevel]:'Unavailable'},
 ];
}
