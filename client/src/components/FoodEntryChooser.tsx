import EditorialMedia from "./EditorialMedia";
import { Barcode, Search, Utensils, Camera, ChevronRight } from 'lucide-react';
import CompanionHero from './CompanionHero';
import type { FoodEntryMethod, foodEntryMethods } from '@shared/food-entry';
/** Presentation only: the caller supplies the already permitted, ready methods. */
export default function FoodEntryChooser({ methods, onSelect, photoLabel, showMedia = true, compact = false, selected, disabled = false }: {
  methods: readonly (typeof foodEntryMethods)[number][];
  onSelect: (method: FoodEntryMethod) => void;
  photoLabel?: string;
  showMedia?: boolean;
  compact?:boolean;
  selected?:FoodEntryMethod|null;
  disabled?:boolean;
}) {
  const primary = methods.find(method => method.id === 'search') || methods.find(method=>method.id==='describe') || methods[0];
  if (!primary) return <p role="status">Food entry methods are unavailable. Your draft stays here.</p>;
  const icons = { barcode: Barcode, search: Search, describe: Utensils, restaurant: Utensils, photo: Camera };
  const order={describe:0,barcode:1,photo:2,restaurant:3,search:4};
  if(compact)return <nav className="food-capture-methods" aria-label="Food entry methods">{[...methods].sort((a,b)=>({search:0,describe:1,barcode:2,restaurant:3,photo:4}[a.id]-{search:0,describe:1,barcode:2,restaurant:3,photo:4}[b.id])).map(method=>{const Icon=icons[method.id];return <button key={method.id} type="button" disabled={disabled} aria-label={method.label} aria-pressed={selected===method.id} onClick={()=>onSelect(method.id)}><Icon size={20} aria-hidden="true"/><span>{({search:'Search',describe:'Describe',barcode:'Barcode',restaurant:'Restaurants',photo:'Photo'} as const)[method.id]}</span></button>;})}</nav>;

  return <div className="food-entry-chooser">
    <CompanionHero media={showMedia?<EditorialMedia slot="food" sizes="(max-width:767px) 100vw, 800px" />:undefined} className="food-entry-hero" headingId="food-entry-primary" eyebrow="YOUR NEXT ACTION" title={primary.label}
      reason={primary.description + ' Review the food and portion before saving.'}
      actions={<button type="button" className="hero-button" onClick={() => onSelect(primary.id)}>{primary.label}<ChevronRight size={18} aria-hidden="true"/></button>}/>
    <div className="food-entry-alternatives">{methods.filter(method => method.id !== primary.id).sort((a,b)=>order[a.id]-order[b.id]).map(method => {
      const Icon = icons[method.id], preview = method.id === 'photo' && photoLabel;
      return <button type="button" key={method.id} className={`food-entry-method ${preview ? 'development-feature' : ''}`} onClick={() => onSelect(method.id)}>
        <Icon size={22} aria-hidden="true"/><span><strong>{method.label}</strong><span className="food-entry-description">{preview ? 'Preview a synthetic image locally, then describe it.' : method.description}</span>{preview&&<span className="development-status">Development · {photoLabel}</span>}</span><ChevronRight size={18} aria-hidden="true"/>
      </button>;
    })}</div>
  </div>;
}
