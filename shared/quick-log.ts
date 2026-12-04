/** Fixed canonical editors, not arbitrary URL redirects or a new event writer. */
export const quickLogPaths={food:'/log-meal',activity:'/activity',symptom:'/pain-preview',checkin:'/weekly-review',supplement:'/log-supplement'}as const;
export type QuickLogPath=typeof quickLogPaths[keyof typeof quickLogPaths];
export type QuickLogReturn='/'|'/athlete';
export function quickLogHref(kind:keyof typeof quickLogPaths,returnTo:QuickLogReturn){
 if(!Object.hasOwn(quickLogPaths,kind)||!['/','/athlete'].includes(returnTo))throw Error('Unsupported Quick Log destination');
 return quickLogPaths[kind]+'?'+new URLSearchParams({quickLog:'1',returnTo}).toString();
}
export function quickLogReturn(path:string,search:string):QuickLogReturn|null{
 if(!Object.values(quickLogPaths).includes(path as QuickLogPath))return null;
 const params=new URLSearchParams(search),target=params.get('returnTo');
 if(params.getAll('quickLog').length!==1||params.get('quickLog')!=='1'||params.getAll('returnTo').length!==1)return null;
 return target==='/'||target==='/athlete'?target:null;
}
