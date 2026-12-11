import {useEffect,useRef,useState} from 'react';
import {useAuth} from '@/lib/auth';
import {useExperience} from '@/lib/experience';
import {accountContextGuard} from '@/lib/request-actor';
import {apiRequest} from '@/lib/queryClient';
import {productListResponseSchema,type Product} from '@shared/products';
import {supplementStackSchema,type SupplementStackItem} from '@shared/supplement-stack';
import ProductPicker from './ProductPicker';
import {Button} from './ui/button';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from './ui/dialog';

/** A private intention references an existing label; the canonical intake recorder
 * still resolves/reviews its source and requires explicit actual confirmation. */
export default function SupplementStack({disabled,onLog}:{disabled:boolean;onLog:(label:Product,version:string|null)=>void}){
 const {user}=useAuth(),{settings,ready,saving,patchAsync}=useExperience();
 const [open,setOpen]=useState(false),[version,setVersion]=useState(''),[error,setError]=useState(''),[status,setStatus]=useState(''),[pending,setPending]=useState(false);
 const mounted=useRef(true),current=useRef({settings,ready,disabled,onLog});current.current={settings,ready,disabled,onLog};
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 const rows=settings.supplementStack??[],busy=pending||saving;
 async function update(next:SupplementStackItem[],message:string){
  if(!user||!ready||busy||disabled)return;const guard=accountContextGuard(user.id);setError('');setStatus('');setPending(true);
  try{guard();await patchAsync({supplementStack:supplementStackSchema.parse(next)});guard();if(!mounted.current)return;setOpen(false);setVersion('');setStatus(message);}catch{if(mounted.current)setError('This stack change could not be confirmed. Check the latest saved settings before trying again.');}finally{if(mounted.current)setPending(false);}
 }
 async function record(row:SupplementStackItem){
  if(!user||!ready||busy||disabled)return;const guard=accountContextGuard(user.id),signature=JSON.stringify(row);setError('');setStatus('');setPending(true);
  try{guard();const response=productListResponseSchema.parse(await(await apiRequest('GET',`/api/products/${row.product.source}/${encodeURIComponent(row.product.id)}`)).json());guard();if(!mounted.current)return;
   const latest=current.current;if(!latest.ready||latest.disabled||!latest.settings.supplementStack?.some(item=>JSON.stringify(item)===signature))throw Error('Source changed');
   const matches=response.products.filter(p=>p.source===row.product.source&&p.id===row.product.id);if(matches.length!==1)throw Error('Exact label unavailable');latest.onLog(matches[0],row.labelVersion);
  }catch{if(mounted.current)setError('This exact label is unavailable or the stack changed. Nothing was recorded. Retry, or use Record supplement taken in History with the label unavailable.');}finally{if(mounted.current)setPending(false);}
 }
 return <section aria-label="Saved supplement products" className="supplement-saved-products">
  <div className="supplement-stack-toolbar"><h3>Saved products</h3><Button className="min-h-11" disabled={!ready||busy||disabled||rows.length>=40} onClick={()=>{setError('');setVersion('');setOpen(true);}}>Add supplement</Button></div>
  {error&&<p role="alert">{error}</p>}{status&&<p role="status">{status}</p>}
  {!ready&&<p className="panel-note">Refresh your saved settings to use this stack.</p>}
  {!rows.length?<p className="panel-note">Keep your product labels here. Log each dose when you take it.</p>:<div className="supplement-current-list"><ul>{rows.map(row=><li key={row.id} className="supplement-current-row"><div><p>{row.name}</p>{row.labelVersion&&<p className="panel-note">Your label version: {row.labelVersion}</p>}<details><summary>Product details</summary><p className="panel-note">{row.product.source==='manual'?'Your private label':'Selected source: '+row.product.source}. Saving a product does not confirm its current formulation or record a dose.</p><Button variant="ghost" disabled={!ready||busy||disabled} className="min-h-11" onClick={()=>void update(rows.filter(item=>item.id!==row.id),'Removed from stack. Recorded intake is unchanged.')}>Remove from stack</Button></details></div><Button variant="outline" className="min-h-11" disabled={!ready||busy||disabled} onClick={()=>void record(row)}>Log taken</Button></li>)}</ul></div>}
  <Dialog open={open} onOpenChange={next=>{if(!busy)setOpen(next);}}><DialogContent className="supplement-stack-picker rounded-2xl p-5 sm:p-6 max-w-2xl max-h-[90dvh] overflow-y-auto" onInteractOutside={e=>{if(busy)e.preventDefault();}} onEscapeKeyDown={e=>{if(busy)e.preventDefault();}}><DialogHeader><DialogTitle>Add supplement</DialogTitle><DialogDescription>Save a product label. Nothing is recorded as taken.</DialogDescription></DialogHeader>
   {error&&<p role="alert">{error}</p>}<details><summary className="min-h-11">Label version</summary><label className="block">Version printed on your label, if known<input className="bloom-input w-full" maxLength={160} value={version} disabled={busy} onChange={e=>setVersion(e.target.value)}/></label></details>
   <ProductPicker initialKind="supplement" lockKind pending={busy} active={open} confirmLabel="Save to stack" onPick={()=>{}} onSelectLabel={product=>{if(product.source==='usda-local'||!product.name.trim()||product.name.length>160){setError('Choose a product label with a supported name.');return;}const row={id:crypto.randomUUID(),product:{source:product.source,id:product.id},name:product.name,labelVersion:version.trim()||null,addedAt:new Date().toISOString()};if(!supplementStackSchema.safeParse([...rows,row]).success){setError('This product and label version are already in your stack, or the stack is full.');return;}void update([...rows,row],'Saved to stack. No intake recorded.');}}/>
  </DialogContent></Dialog>
 </section>;
}
