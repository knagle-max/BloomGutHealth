import {createContext,useContext,useState,type ReactNode} from 'react';
import type {EquipmentAccess,EquipmentContext} from '@shared/equipment-access';
const Context=createContext<{context:EquipmentContext|null;access:EquipmentAccess|null;ready:boolean;selectedId:string|null;select:(id:string|null)=>void}>({context:null,access:null,ready:false,selectedId:null,select:()=>{}});
/** UI session selection only. Saved defaults and historical records are untouched. */
export function EquipmentScopeProvider({access,ready,children}:{access:EquipmentAccess|null|undefined;ready:boolean;children:ReactNode}){
 const [selected,setSelected]=useState<string|null|undefined>(undefined),selectedId=selected===undefined?access?.defaultContextId??null:selected;
 const current=ready?access?.contexts.find(c=>c.id===selectedId)??null:null;
 return <Context.Provider value={{context:current,access:access??null,ready,selectedId,select:setSelected}}>{children}</Context.Provider>;
}
export const useEquipmentScope=()=>useContext(Context);
