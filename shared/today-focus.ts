/** Journal completeness changes the next action, never a clinical priority. */
export function todayJournalAction({ mealCount, missingNutritionCount = 0, loading = false, unavailable = false }: {
  mealCount: number;
  missingNutritionCount?: number;
  loading?: boolean;
  unavailable?: boolean;
}) {
  if (loading || unavailable) return {
    href: "/log-meal",
    label: "Log a meal",
    reason: loading
      ? "Your journal is loading. You can still add a meal."
      : "Your journal could not load. You can still record food; your existing intake is unknown until the journal reconnects.",
  };
  if (!mealCount) return {
    href: "/log-meal",
    label: "Add food",
    reason: "Log a meal to see today’s nutrition. Unlogged intake is unknown.",
  };
  if (missingNutritionCount > 0) return {
    href: "/nutrition",
    label: "Review my meal estimates",
    reason: `${missingNutritionCount} logged meal(s) have incomplete energy estimates. Review matches and portions before relying on remaining-intake suggestions; missing values are not zero.`,
  };
  return {
    href: "/plan-day",
    label: "Choose my next meal",
    reason: "Suggestions use the meals you have logged today. Review portions and missing values.",
  };
}

/** Existing owned schedule navigation, not a nutrition/recovery recommendation.
 * Food completeness cannot suppress an independently current planned source. */
export function todayContextAction(input: Parameters<typeof todayJournalAction>[0] & {
  goal?: { mapping: string; sourceIds: string[] };
  sessions?: { id?:string; sourceRevision?:string; title:string; startsAt:string; status:string }[];
  now?: Date;
}) {
  const now=input.now||new Date();
  const plans=input.sessions?.filter(s=>{
    const start=new Date(s.startsAt);
    return typeof s.id==='string'&&s.id.trim()===s.id&&s.id.length>0&&s.id.length<=200&&s.status==='planned'&&Number.isFinite(+start)&&
      start.getFullYear()===now.getFullYear()&&start.getMonth()===now.getMonth()&&start.getDate()===now.getDate();
  })??[];
  const upcoming=plans.filter(s=>+new Date(s.startsAt)>=+now).sort((a,b)=>+new Date(a.startsAt)-+new Date(b.startsAt));
  const elapsed=plans.filter(s=>+new Date(s.startsAt)<+now).sort((a,b)=>+new Date(b.startsAt)-+new Date(a.startsAt));
  const session=upcoming[0]??elapsed[0];
  if(session)return {
    kind:'session' as const,title:'Your planned session',href:'/athlete?session='+encodeURIComponent(session.id!),label:'Review session',
    sourceKey:JSON.stringify([session.id,session.sourceRevision??session.startsAt]),
    reason:`“${session.title}” is planned today. Review its saved details; completion has not been confirmed.`,
  };
  return {kind:'neutral' as const,title:'Your day, your pace',href:null,label:null,sourceKey:'neutral',
    reason:'There is no suggested next step right now. Your tools are here whenever you need them.'};
}
