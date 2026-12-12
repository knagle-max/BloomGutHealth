import type {ReactNode} from 'react';
import {profileSummaryRows} from '@shared/profile-summary';
import type {DisplayUnits} from '@shared/experience';
import {Button} from './ui/button';
export default function ProfileSummary({source,units,dirty,onEdit,sourceDetails}:{source:Record<string,unknown>;units:DisplayUnits;dirty:boolean;onEdit:()=>void;sourceDetails:ReactNode}){
 const rows=profileSummaryRows(source,units,new Date().getUTCFullYear());
 return <><section className="profile-read-panel bloom-panel" aria-label="Saved personal profile"><dl className="profile-read-values">{rows.map(row=><div key={row.key} className={['height','weight'].includes(row.key)?'profile-read-measurement':''}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}</dl>{sourceDetails}<div className="profile-read-actions"><Button className="min-h-11" type="button" onClick={onEdit}>{dirty?'Resume editing':'Edit profile'}</Button>{dirty&&<p className="panel-note">Your edits are kept in the editor.</p>}</div></section><p className="profile-read-note panel-note">Profile supports reference ranges and estimates, not measured metabolism. These values are not a dated measurement record.</p></>;
}
