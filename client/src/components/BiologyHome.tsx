import MuscleHistoryPanel from './MuscleHistoryPanel';
import { Link } from 'wouter';
import {ChevronRight} from 'lucide-react';
import EditorialMedia from './EditorialMedia';
import type {EditorialMediaSlot} from '@/content/editorial-media';
import type { PrecisionReport } from '@shared/precision-nutrition';
import type {GutReportInventory} from '@shared/biology-source-inventory';
/** Navigation and current source summaries only; no health score or ranking. */
export default function BiologyHome({report,gutReports,state=report?'current':'checking',onOpen}:{report?:PrecisionReport;gutReports?:GutReportInventory;state?:'current'|'checking'|'unavailable';onOpen:(tab:string)=>void}) {
  const current=state==='current'?report:undefined;
  const pending=current?.pendingLabs.length??0,sourceOnly=current?.sourceOnlyLabs.length??0;
  const results=(current?.labHistory.length??0)+pending+sourceOnly;
  const gutNote=!current?'':gutReports?gutReports.saved?`${gutReports.saved} saved ${gutReports.saved===1?'report':'reports'}${gutReports.awaitingReview?` · ${gutReports.awaitingReview} to review`:''}`:gutReports.awaitingReview?`${gutReports.awaitingReview} ${gutReports.awaitingReview===1?'report':'reports'} to review`:'Add your first report':current.microbiome.report?'Report added':'Review gut reports';
  const rows=[
    {key:'labs',label:'Bloodwork',note:!current?'':`${results?`${results} recorded ${results===1?'result':'results'}`:'Add your first result'}${pending?` · ${pending} unit${pending===1?'':'s'} to confirm`:''}${sourceOnly?` · ${sourceOnly} without an explanation`:''}`,tab:'labs',art:'biology-bloodwork'},
    {key:'gut',label:'Gut reports',note:gutNote,href:'/microbiome',art:'biology-gut'},
    {key:'genetics',label:'Genetics',note:!current?'':current.genetics.import?'Recorded calls & research context':'Explore genes or add a source',tab:'genetics',art:'biology-genetics'},
    {key:'measurements',label:'Measurements',note:!current?'':current.checkins.length?`${current.checkins.length} dated check-in${current.checkins.length===1?'':'s'}`:'Add your first measurement',tab:'progress',art:'biology-measurements'},
  ] satisfies Array<{key:string;label:string;note:string;tab?:string;href?:string;art:EditorialMediaSlot}>;
  return <section aria-label="Your health information" className="biology-home">
    <nav className="biology-domain-index" aria-label="Biology domains">{rows.map(row=><a key={row.key} href={`#biology-domain-${row.key}`} onClick={()=>document.getElementById(`biology-domain-${row.key}`)?.focus()}>{row.label}<ChevronRight size={16} aria-hidden="true"/></a>)}</nav>
    <div className="biology-panorama">
      <div className="biology-panorama-lead">
        <div className="biology-panorama-art"><EditorialMedia slot="biology" sizes="(max-width:599px) 94px, (max-width:991px) 130px, 380px" priority showCaption={false}/></div>
        <div className="biology-panorama-copy"><h2>A closer look at you.</h2><p>Explore your results and the science behind them.</p></div>
      </div>
      <div className="biology-record-ledger"><h2>Your biological records</h2>{rows.map(row=><article key={row.key} id={`biology-domain-${row.key}`} tabIndex={-1} aria-labelledby={`biology-domain-title-${row.key}`} className="biology-domain-row">
        <div className="biology-domain-copy"><h3 id={`biology-domain-title-${row.key}`}>{row.label}</h3>{row.note&&<p id={`biology-domain-note-${row.key}`}>{row.note}</p>}</div>
        <EditorialMedia slot={row.art} sizes="(max-width:350px) 82px, (max-width:599px) 110px, 200px" showCaption={false}/>
        {row.href?<Link className="biology-domain-open" href={row.href} aria-label={`Open ${row.label}`} aria-describedby={row.note?`biology-domain-note-${row.key}`:undefined}><ChevronRight size={22} aria-hidden="true"/></Link>:<button type="button" className="biology-domain-open" aria-label={`Open ${row.label}`} aria-describedby={row.note?`biology-domain-note-${row.key}`:undefined} onClick={()=>onOpen(row.tab!)}><ChevronRight size={22} aria-hidden="true"/></button>}
      </article>)}</div>
    </div>
    <nav className="biology-body-tools" aria-label="Muscle and symptom tools"><h2>Explore your body</h2><Link className="text-link" href="/body-map-preview">Muscle map</Link><Link className="text-link" href="/pain-preview">Pain &amp; discomfort</Link></nav>
    <details className="biology-muscle-history"><summary>Muscle history</summary><MuscleHistoryPanel/></details>
  </section>;
}
