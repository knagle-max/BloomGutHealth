import type { ReactNode } from 'react';
/** Shared presentation only; callers own source freshness and permitted actions. */
export default function CompanionHero({ title, eyebrow, reason, actions, children, media, headingId = 'today-action-title', className = '', reasonBeforeActions = false, icon = '/brand/bloom-icon-everyday.svg', editorial = false }: {
    editorial?: boolean;
    title: string;
    eyebrow: string;
    reason: string;
    actions: ReactNode;
    children?: ReactNode;
    media?: ReactNode;
    headingId?: string;
    className?: string;
    icon?: string;
    reasonBeforeActions?: boolean;
}) {
    const copy=<>  <div className="today-focus-heading"><div><p className="eyebrow">{eyebrow}</p><h2 id={headingId} tabIndex={-1}>{title}</h2></div><img src={icon} width={54} height={54} alt="" className="today-focus-mark"/></div>
  {reasonBeforeActions&&<p className="today-focus-reason">{reason}</p>}<div className="today-focus-actions">{actions}</div>{!reasonBeforeActions&&<p className="today-focus-reason">{reason}</p>}{children}</>;
    return <section className={`today-focus ${className}${editorial?' today-editorial':''}`} aria-labelledby={headingId} data-editorial-media={editorial&&!!media?'true':undefined}>
      {editorial?<>{media&&<div className="today-editorial-art">{media}</div>}<div className="today-editorial-copy">{copy}</div></>:<>{copy}{media&&<div className="bv-media-slot">{media}</div>}</>}
    </section>;
}
