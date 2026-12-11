import {makeRecipePortionTransfer,type RecipePortionTransfer} from '@shared/recipe-portion-handoff';
import type {RecipePortion} from '@shared/recipe-portion';
import type {Ingredient} from '@shared/meal-intelligence';
import {createContext,useContext,useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {useLocation,useSearch} from 'wouter';
import {useAuth} from './auth';
import {quickLogReturn,type QuickLogPath,type QuickLogReturn} from '@shared/quick-log';
const CaptureActive=createContext(true),CaptureMode=createContext(false),CaptureReturn=createContext<QuickLogReturn|null>(null);
export const useQuickLogCaptureMode=()=>useContext(CaptureMode);
export const useQuickLogCaptureActive=()=>useContext(CaptureActive);
export const useQuickLogCaptureReturn=()=>useContext(CaptureReturn);
const Context=createContext<{recipeTransfer:RecipePortionTransfer|null;stageRecipe:(source:RecipePortion,ingredients:Ingredient[])=>string|undefined;consumeRecipe:(key:string)=>void;begin:()=>void;takeReturnFocus:()=>boolean;isFocusPaused:(key:string)=>boolean;setFocusPaused:(key:string,paused:boolean)=>void}>({recipeTransfer:null,stageRecipe:()=>undefined,consumeRecipe:()=>{},begin:()=>{},takeReturnFocus:()=>false,isFocusPaused:()=>false,setFocusPaused:()=>{}});
/** Account/tab presentation lifetime: focus and opaque source-reference pause keys.
 * One frozen unsaved recipe-portion transfer is allowed; no canonical record copies, event store, browser storage or writer. */
function Session({children,owner}:{children:ReactNode;owner?:string}){const [recipeTransfer,setRecipeTransfer]=useState<RecipePortionTransfer|null>(null);const transferRef=useRef<RecipePortionTransfer|null>(null);const live=useRef(true);useEffect(()=>{live.current=true;return()=>{live.current=false;transferRef.current=null;};},[]);const focus=useRef(false),[pausedFocus,setPausedFocus]=useState(()=>new Set<string>());return <Context.Provider value={{recipeTransfer,stageRecipe:(source,ingredients)=>{if(!live.current||transferRef.current)return undefined;const proposal=makeRecipePortionTransfer(owner,source,ingredients);if(!proposal)return undefined;transferRef.current=proposal;setRecipeTransfer(proposal);return proposal.key;},consumeRecipe:key=>{if(transferRef.current?.key!==key)return;transferRef.current=null;setRecipeTransfer(current=>current?.key===key?null:current);},isFocusPaused:key=>pausedFocus.has(key),setFocusPaused:(key,paused)=>setPausedFocus(previous=>{const next=new Set(previous);if(paused)next.add(key);else next.delete(key);return next;}),begin:()=>{focus.current=true;},takeReturnFocus:()=>{const value=focus.current;focus.current=false;return value;}}}>{children}</Context.Provider>;}
export function QuickLogSessionProvider({children}:{children:ReactNode}){const{user}=useAuth();return <Session key={user?.id??'anonymous'} owner={user?.id}>{children}</Session>;}
export const useQuickLogSession=()=>useContext(Context);
/** Retain at most the five ORIGINAL editor instances in this account/tab. The
 * hidden page is not an active route; reload/logout destroys its private draft.
 * Activity may opt in for direct visits too, preserving the same original editor. */
export function QuickLogCaptureRoute({path,children,retainOnVisit=false}:{path:QuickLogPath;children:ReactNode;retainOnVisit?:boolean}){
 const [location,navigate]=useLocation(),search=useSearch(),requested=location===path?quickLogReturn(path,search):null;
 const [retainedReturn,setRetainedReturn]=useState<QuickLogReturn|null>(null),[visited,setVisited]=useState(false),active=location===path;
 useEffect(()=>{if(active&&retainOnVisit)setVisited(true);},[active,retainOnVisit]);
 useEffect(()=>{if(active&&requested)setRetainedReturn(requested);},[active,requested]);
 const returnTo=requested??retainedReturn;
 if(!active&&!retainedReturn&&!(retainOnVisit&&visited))return null;
 return <CaptureActive.Provider value={active}><CaptureMode.Provider value={!!returnTo}><CaptureReturn.Provider value={returnTo}><div hidden={!active} data-quick-log-capture={path} data-quick-log-retained={returnTo?'true':undefined}>
  {returnTo&&<nav className="quick-log-return" aria-label="Quick Log return"><button type="button" className="text-link min-h-11" onClick={()=>navigate(returnTo)}>Return to Today</button><p className="panel-note">Your draft stays here until you reload or sign out.</p></nav>}
  {children}
 </div></CaptureReturn.Provider></CaptureMode.Provider></CaptureActive.Provider>;
}
export function useQuickLogReturnFocus(trigger:React.RefObject<HTMLButtonElement>){const session=useQuickLogSession();useLayoutEffect(()=>{if(!session.takeReturnFocus())return;const frame=requestAnimationFrame(()=>trigger.current?.focus());return()=>cancelAnimationFrame(frame);},[]);}
