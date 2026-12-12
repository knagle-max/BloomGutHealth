import{useEffect,useRef,useState}from'react';
import {Button} from './ui/button';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'wouter';
import type { Meal } from '@shared/schema';
import { recordedFoodPeriod,recordedFoodChanges } from '@shared/food-progress';
import { energyAmount, formatNutrientAmount,nutrientDisplay } from '@shared/nutrition-display';
import { useAuth } from '@/lib/auth';
import { useExperience } from '@/lib/experience';

export default function FoodProgress({overview=false}:{overview?:boolean}) {
  const { user } = useAuth();
  const plot=useRef<SVGSVGElement|null>(null),[plotWidth,setPlotWidth]=useState(340);

  const[period,setPeriod]=useState<7|28|'all'>(7),[metric,setMetric]=useState<'calories'|'protein'|'carbs'|'fat'>('calories');
  const { settings } = useExperience();
  const history = useQuery<Meal[]>({ queryKey: ['/api/meals', user?.id], enabled: !!user });
  const checking = history.isPending || history.fetchStatus !== 'idle';
  const days = !checking && !history.isError && history.data ? recordedFoodPeriod(history.data,period) : undefined;
  const labels={calories:'Logged energy',protein:'Logged protein',carbs:'Logged carbohydrate',fat:'Logged fat'},unit=metric==='calories'?settings.displayUnits.energy:'g';
  const points=days?.slice().reverse().flatMap(day=>{const raw=day.totals[metric];return raw===null?[]:[{day:day.day,value:metric==='calories'?nutrientDisplay('calories',raw,'kcal',{energy:settings.displayUnits.energy}).amount!:raw,partial:day.coverage[metric].partial}];})||[];
  const values=points.map(point=>Number(point.value)),maximum=Math.max(1,...values)*1.1,first=points.length?Date.parse(points[0].day+'T12:00:00Z'):0,span=points.length?Date.parse(points[points.length-1].day+'T12:00:00Z')-first:0;
  // Layout projection only; source totals and calendar spacing remain canonical.
  const plotAvailable=!!days?.length&&points.length>0;
  useEffect(()=>{const node=plot.current;if(!node||typeof ResizeObserver==='undefined')return;const observer=new ResizeObserver(entries=>{const width=entries[0]?.contentRect.width;if(width>0)setPlotWidth(Math.max(120,Math.round(width)));});observer.observe(node);return()=>observer.disconnect();},[plotAvailable]);
  const latest=points.at(-1),changes=overview&&days?recordedFoodChanges(days,metric):[];
  const headingId=overview?'food-overview-heading':'food-progress-heading';
  const sourceDay=latest?days?.find(day=>day.day===latest.day):undefined;
  const sourceLink=(ids:readonly string[])=>ids[0]?`/nutrition?meal=${encodeURIComponent(ids[0])}`:'/nutrition';
  return <section className={`bloom-panel space-y-3 ${overview?'food-progress-overview':''}`} aria-labelledby={headingId}>
    <h2 id={headingId}>{overview?'Your recorded changes':'Recorded food over time'}</h2>
    <div className="food-progress-controls grid gap-2"><label className="block min-w-0">Show<select className="bloom-input w-full min-h-11" aria-label="Food progress metric" value={metric} onChange={e=>setMetric(e.target.value as typeof metric)}>{([["calories","Energy"],["protein","Protein"],["carbs","Carbs"],["fat","Fat"]]as const).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label><div role="group" aria-label="Food progress period" className="grid grid-cols-3 gap-1">{([7,28,'all']as const).map(value=><Button key={value} type="button" variant={period===value?'default':'outline'} className="min-h-11 px-2" aria-pressed={period===value} aria-label={value==='all'?'All recorded dates':`Last ${value} days`} onClick={()=>setPeriod(value)}>{value==='all'?'All':`${value}d`}</Button>)}</div></div>
    <div className={overview?'food-overview-layout':''}><div className="min-w-0 space-y-3">
    {overview&&latest&&<header role="group" className="space-y-1" aria-label="Featured recorded amount"><p className="panel-note">Latest known logged estimate{latest.partial?' · partial nutrition':''}</p><p className="food-overview-value tabular-nums">{formatNutrientAmount(latest.value)} <span>{unit}</span></p><p><time dateTime={latest.day}>{latest.day}</time> · {sourceDay?.meals} saved {sourceDay?.meals===1?'meal':'meals'}</p>{days?.[0]?.day!==latest.day&&<p className="panel-note">A newer recorded day has no known amount for this metric.</p>}</header>}
    {days&&days.length>0&&<section aria-label="Logged nutrition trend" className="space-y-2">{points.length?<><p className="food-progress-scale tabular-nums" data-food-chart-scale>Plot scale: 0–{formatNutrientAmount(maximum)} {unit}</p><svg ref={plot} className="w-full food-progress-plot" viewBox={`0 0 ${plotWidth} 185`} role="img" aria-label={`${labels[metric]}, ${points.length} recorded day(s), ${unit}. ${points.filter(point=>point.partial).length} day(s) have partial nutrition. Points are not joined across missing days; daily source totals are available below.`}><line x1="42" x2={plotWidth-18} y1="170" y2="170" stroke="currentColor"/><line x1="42" x2="42" y1="20" y2="170" stroke="currentColor"/>{points.map(point=>{const x=42+(span?(Date.parse(point.day+'T12:00:00Z')-first)/span:0.5)*(plotWidth-60),y=170-Number(point.value)/maximum*150;return <g key={point.day}><circle data-recorded-day={point.day} data-recorded-value={point.value} cx={x} cy={y} r="5" fill={point.partial?'none':'currentColor'} stroke="currentColor" strokeWidth="2"/><title>{point.day}: {formatNutrientAmount(point.value)} {unit}{point.partial?' · partial nutrition':''}</title>{point.partial&&<text x={x-3} y={Math.max(12,y-10)} fontSize="10" fill="currentColor">P</text>}</g>})}</svg><div className="flex justify-between flex-wrap gap-x-4 gap-y-1 text-sm tabular-nums" aria-label="Recorded date range"><time dateTime={points[0].day}>{points[0].day}</time>{points.length>1&&<time dateTime={points.at(-1)!.day}>{points.at(-1)!.day}</time>}</div><p className="panel-note">{unit} from saved meals · P marks partial nutrition.{points.length===1?' One recorded day establishes a point, not a trend.':''}</p></>:<p>No known {labels[metric].toLowerCase()} amounts for these recorded days. Unknown values remain unavailable.</p>}</section>}

    {overview&&!!sourceDay?.sourceIds.length&&<Link className="text-link inline-flex min-h-11 items-center" href={sourceLink(sourceDay.sourceIds)}>{sourceDay.sourceIds.length===1?'Open meal record':`Open first of ${sourceDay.sourceIds.length} meal records`}</Link>}
    <p className="panel-note">Saved amounts in your current timezone, not a complete measure of intake. Missing days and unknown amounts are not plotted as zero.</p>
    {checking && <p role="status">Checking recorded food…</p>}
    {history.isError && <p role="alert">Recorded food could not load. <button type="button" className="text-link" onClick={() => history.refetch()}>Retry recorded food</button></p>}
    {days && (days.length ? <details><summary className="min-h-11 py-2 cursor-pointer focus-visible:outline focus-visible:outline-2">Daily totals &amp; saved meal counts ({days.length} recorded days)</summary><ol className="food-progress-days">{days.map(day => <li key={day.day} data-food-source-day={day.day} className="precision-observation block food-progress-day">
      <div className="food-progress-day-heading"><h3><time dateTime={day.day}>{new Date(`${day.day}T12:00:00`).toLocaleDateString()}</time></h3>
      <p>{day.meals} saved {day.meals === 1 ? 'meal' : 'meals'}</p></div>
      <dl className="food-progress-values">{([
        ['calories', 'Energy', settings.displayUnits.energy], ['protein', 'Protein', 'g'],
        ['carbs', 'Carbohydrate', 'g'], ['fat', 'Fat', 'g'],
      ] as const).map(([key, label, unit]) => <div key={key}><dt>{label}</dt><dd>
        {day.totals[key] == null ? 'Unavailable' : `${key === 'calories' ? energyAmount(day.totals[key], settings.displayUnits.energy) : formatNutrientAmount(day.totals[key])} ${unit}`}
        {day.coverage[key].partial && day.totals[key] != null ? ' · partial' : ''}
      </dd></div>)}</dl>
      {!!day.sourceIds.length&&<details><summary className="min-h-11 cursor-pointer">Source meal records</summary><ul>{day.sourceIds.map((id,index)=><li key={id}><Link className="text-link inline-flex min-h-11 items-center" href={`/nutrition?meal=${encodeURIComponent(id)}`}>Open saved meal {index+1}</Link></li>)}</ul></details>}
    </li>)}</ol></details> : history.data?.length?<p>No saved meals in this period. <button type="button" className="text-link min-h-11" onClick={()=>setPeriod('all')}>Show all recorded dates</button></p>:<p>No saved meals yet. Log a meal to start your food history.</p>)}
    </div>{overview&&<aside className="food-overview-changes min-w-0 space-y-3" aria-label="Other recorded changes"><h3>Other recorded changes</h3><p className="panel-note">Between the latest two recorded days. Saved totals are not complete intake or a biological response.</p>{checking?<p role="status">Checking recorded changes…</p>:history.isError?<p>Changes are unavailable until source history loads.</p>:changes.length?<ul className="divide-y">{changes.map(change=>{const u=change.metric==='calories'?settings.displayUnits.energy:'g',delta=change.metric==='calories'?nutrientDisplay('calories',Math.abs(change.delta),'kcal',{energy:settings.displayUnits.energy}).amount!:Math.abs(change.delta);return <li className="py-3 space-y-1" key={change.metric}><button type="button" className="text-link min-h-11 text-left font-semibold" onClick={()=>{setMetric(change.metric);requestAnimationFrame(()=>document.getElementById(headingId)?.parentElement?.querySelector<HTMLSelectElement>('select')?.focus());}}>Show {labels[change.metric].toLowerCase()}</button><p>{formatNutrientAmount(delta)} {u} {change.delta>0?'more':'less'} logged</p><p className="panel-note"><time dateTime={change.previous.day}>{change.previous.day}</time> → <time dateTime={change.latest.day}>{change.latest.day}</time></p><Link className="text-link inline-flex min-h-11 items-center" href={sourceLink(change.latest.sourceIds)}>Open latest source meal</Link></li>;})}</ul>:<p>No qualified differences to show. Two recorded days with known amounts for all saved meals are needed.</p>}</aside>}</div>
    <div className="flex flex-wrap gap-3"><Link className="text-link" href="/log-meal">Log food</Link><Link className="text-link" href="/nutrition">Review or correct food journal</Link></div>
  </section>;
}
