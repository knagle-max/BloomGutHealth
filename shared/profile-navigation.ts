/** Presentation anchors for the existing /profile editors; no new records or destinations. */
export const profileSections=[
 {id:'profile-personal',anchor:'profile-personal',group:'About you',title:'Personal profile',description:'Age, measurements and activity',icon:'user'},
 {id:'health-profile',anchor:'health-profile',group:'About you',title:'Health profile',description:'Conditions and concerns',icon:'heart'},
 {id:'profile-food',anchor:'food-preferences',group:'About you',title:'Food preferences',description:'Dietary choices and safety context',icon:'food'},
 {id:'profile-appearance',anchor:'profile-appearance',group:'Your experience',title:'Appearance & mode',description:'Everyday, Athlete and visual appearance',icon:'appearance'},
 {id:'profile-display-units',anchor:'measurement-units',group:'Your experience',title:'Measurement units',description:'Independent display preferences',icon:'units'},
 {id:'advanced-settings',anchor:'advanced-settings',group:'Your experience',title:'More settings',description:'Food browsing, setup and training data',icon:'settings'},
 {id:'connections',anchor:'connections',group:'Your information',title:'Connected sources',description:'Device availability and stored observations',icon:'connections'},
 {id:'privacy',anchor:'privacy',group:'Your information',title:'Privacy & data',description:'Export, source management and account deletion',icon:'privacy'},
 {id:'profile-account',anchor:'profile-account',group:'Bloom',title:'Account',description:'Signed-in account and sign-out',icon:'user'},
 {id:'profile-about',anchor:'profile-about',group:'Bloom',title:'About Bloom',description:'Release and milestones',icon:'about'},
] as const;
export type ProfileSectionId=typeof profileSections[number]['id'];
export function profileSectionForAnchor(anchor:string):ProfileSectionId|null{if(anchor==='nutrition-profile')return 'profile-personal';return profileSections.find(row=>row.id===anchor||row.anchor===anchor)?.id??null;}
