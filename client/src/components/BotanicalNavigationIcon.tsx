import React from "react";
/** Primary-shell glyphs from the Botanical Scientific navigation handoff.
 * Biology retains the original wordmark's dot/leaf/vein paths; other glyphs
 * implement the documented editable vector direction, not screenshot traces. */
export default function BotanicalNavigationIcon({route,size=24}:{route:string;size?:number}) {
 const common={width:size,height:size,'aria-hidden':true as const,focusable:false as const,className:'botanical-navigation-icon'};
 if(route==='/precision')return <svg {...common} viewBox="22 8 90 104" fill="currentColor" data-navigation-glyph="biology"><circle cx="64" cy="19" r="11"/><path d="M58 101C31 88 22 62 27 32c22 3 38 18 42 41-3 13-6 21-11 28Z"/><path d="M69 104C60 65 80 35 111 29c0 35-15 61-42 75Z"/><path d="M64 109C67 84 81 63 99 46" fill="none" stroke="var(--navigation-glyph-cutout,hsl(var(--card)))" strokeWidth="5" strokeLinecap="round"/></svg>;
 const glyph=route==='/'?'today':route==='/nutrition'?'food':route==='/explore'?'explore':route==='/progress'?'progress':null;
 if(!glyph)return null;
 return <svg {...common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" data-navigation-glyph={glyph}>
 {glyph==='today'&&<path d="M5 19h14M6 15a6 6 0 0 1 12 0M12 3v3M4 7l2 2M20 7l-2 2M2 14h2M20 14h2"/>}
 {glyph==='food'&&<><path d="M3 12h18c-1 6-4 9-9 9s-8-3-9-9Z"/><path d="M12 12C5 10 4 5 6 2c5 0 7 4 6 10M12 12c0-6 3-9 8-9 1 5-2 8-8 9"/></>}
 {glyph==='explore'&&<><circle cx="12" cy="12" r="9.5"/><path d="m16.5 7.5-3 6-6 3 3-6Z"/></>}
 {glyph==='progress'&&<path d="M3 18c3-4 5-7 8-5s5 3 10-7M16 6l5-1 1 5M3 21h19"/>}
 </svg>;
}
export const hasBotanicalNavigationGlyph=(route:string)=>['/','/nutrition','/precision','/explore','/progress'].includes(route);
