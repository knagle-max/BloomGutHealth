# Bloom — First-Pass UI/UX Execution & Pre-Production Sign-Off
**ID:** UX-FIRSTPASS-20261203-R1 | **Date:** December 3, 2026
**Recipients:** Brand, Graphic Designer, Chief Architect, Codex, independent User Review
**Status:** Owner directive reproduced below; UX operational addendum for Brand concurrence and Architect incorporation. No code or release authorization is implied.

## Part A — Product Owner directive (verbatim)

Here is the revised direction, built around zero per-feature review gates, getting the UI/UX right on the first build, and a single final Brand & UX + Architect sign-off before production.
Directive: First-Pass UI/UX Execution & Pre-Production Sign-Off
1. Operating Model (No Per-Feature Gates)
 * No mid-stream review bottlenecks: Features do not pause for Brand & UX approval before or after every individual build.
 * Standing Brand & UX DNA in the Repo: Brand & UX defines the visual tokens, mode palettes (Everyday vs. Athlete), layout/density standards, copy rules, and asset conventions once in the repo (AGENTS.md / design tokens / reference components), and the Architect keeps them enforced automatically.
 * Right the First Time in Codex: Codex builds every feature directly against those standing rules so the UI ships clean, distinct, and production-grade on the initial pass.
 * One Final Pre-Production Gate: Brand & UX and the Architect conduct a single holistic review of the assembled application before production release—catching cross-screen polish, mode cohesion, and final asset swaps without slowing down feature velocity.
2. Standing Brand & UX Standards (Baked Into Codex's Default Behavior)
A. Distinct Mode Character (Everyday vs. Athlete)
 * Shared Structural Backbone: Keep navigation hierarchy, spacing rhythm, card anatomy, and typography scale consistent across both modes so switching modes never forces the user to relearn the layout.
 * Everyday Mode (Calm & Restorative): Use low-strain, warm/sage-tinted surfaces and calm organic accents suited to daily meals, gut/symptom check-ins, and personal timelines.
 * Athlete Mode (Focused & Performance-Driven): Apply a distinct athletic accent, sharper active/selected states, and clear performance hierarchy (progression nudges, target/previous comparisons, PR/volume cues) while keeping surfaces uncluttered.
 * Token-Driven Execution: Drive all mode differences through semantic theme tokens (surface tint, primary/secondary accent, active border/highlight, badge tone)—never hardcoded per-screen colors.
B. Clean Layout, Low Density & Safe Zones
 * One Clear Focal Point per View/Card: Lead with the primary task (logging a set, adjusting load, reviewing a summary) instead of stacking equal-weight panels and repeated labels.
 * Compact Default Rows & Cards: Show essential values first (e.g., set index, reps, load, completion toggle) plus at most one quiet reference/target nudge. Do not repeat parent fields (exercise name, catalogue picker, row/unit indices) inside every individual row.
 * Progressive Disclosure by Default: Keep secondary options (Comparison & equipment, Set state & side, breakdowns, reference tables, assumptions) collapsed inside accordions, drawers, or secondary tabs.
 * Clear Action & Destructive Hierarchy: Group actions cleanly (1 primary button, secondary outlined/ghost buttons or overflow menu, and distinct danger-styled destructive actions separated from primary buttons). Never mix pill buttons with bare floating inline text links.
 * Strict Safe Zones & Header Alignment: Never let floating controls, close/download icons, or sticky bars overlap headers or disclosures, and never place labels across card border strokes.
C. Human Microcopy & Zero Diagnostic Clutter
 * Short, Natural Labels: Keep headings and buttons to 1–4 words and helper text to at most one concise sentence.
 * Ban Test & Empty-State Telemetry Copy: Never render fixture/test words ("synthetic", "mock"), legalistic disclaimers, or state narration ("Reps not recorded. Load not recorded. Completion not confirmed", "unchanged", "not inferred") in visible UI. Blank inputs and unchecked toggles already communicate an empty state.
D. Asset Placeholders & Canonical Registry Parity
 * Clean Placeholders When Needed: Whenever a visual asset (illustration, muscle/anatomy overlay, diagram, icon) is not yet available, render a properly sized, aspect-locked placeholder matching the slot and active mode theme—never a broken image or raw text dump.
 * Single Canonical Registry Entry: Add or update the corresponding entry in the canonical asset registry (asset ID, slot/category, placeholder vs. final status, path/reference, and notes) in the same commit/PR without creating duplicate entries.
3. Role Responsibilities
 * Brand & UX (Define Once + Final Pre-Prod Polish):
   * Deliver the standing Mode Token & UI Standard to the Architect (including Everyday vs. Athlete tokens, safe-zone/header rules, action hierarchy, banned copy patterns, and benchmark screens in the repo).
   * Skip per-feature approvals during active development; perform one comprehensive pre-production review across all screens and swap any remaining placeholder assets to final.
 * Architect (Enforce Automatically + Pre-Prod Verification):
   * Embed Brand & UX's standing rules into AGENTS.md, shared UI primitives, and semantic tokens so Codex applies them automatically on every feature without manual hand-holding.
   * Enforce canonical asset registry parity and any active baseline/governance holds.
   * Join the single pre-production gate to verify structural consistency, token usage, and production readiness.
 * Codex (Ship Production-Ready UI on Pass One):
   * Treat UI/UX quality as part of functional completion—never defer layout, mode styling, spacing, or copy cleanup to a later pass.
   * Reuse approved shells, primitives, and mode tokens; follow all safe-zone, density, and copy rules automatically; generate sized placeholders + canonical registry entries whenever visual assets are pending; and leave lightweight changelog notes only where placeholder assets or open pre-prod polish items exist.
4. Copy-Paste Directive (Send to Brand & UX & Architect)
> Directive — First-Pass UI/UX Standard & Single Pre-Production Gate: We are eliminating per-feature UI/UX review gates during active development. Brand & UX will provide the Architect with standing, repo-level rules for Everyday vs. Athlete mode tokens, layout/safe-zone hygiene, low-density progressive disclosure, button/destructive hierarchy, concise copy (banning test jargon and "not recorded / not confirmed" empty-state telemetry), and asset placeholder/registry standards. The Architect will bake these rules directly into Codex's instructions and shared primitives so Codex delivers clean, mode-accurate UI right on the first build, with a single holistic Brand & UX + Architect review before production release.
> 

### Subsequent owner clarification (verbatim)

I’ve found what Codex is currently producing is boring, scientific and has too much wording. This is to try and correct that.

## Part B — UX review and controlling interpretation

Agree with the operating model. The primary problem is experiential, not simply spacing or compliance. Bloom must feel like a premium consumer wellness product, not a laboratory portal, scientific report, admin console or generic SaaS dashboard. Science is the engine, not the default aesthetic. The owner reports blandness and excessive copy; this is owner feedback, not a fresh independent rendered audit. Preserve scientific rigor while changing its presentation. Production-quality first pass does not mean production-approved release.

This directive supersedes per-feature specialist approval, mandatory pre-build specialist deliverables, mandatory post-build specialist reviews and per-feature provisional handoff paperwork in UX-STEWARDSHIP-20261128-R2 and the earlier Page UX & Wireframe standing order. Retain their substantive design, accessibility, data and asset rules. Codex privately or in normal task planning sketches the initial layout and primary job; no separate document or approval is required. Optional consultation is nonblocking. No special per-feature screenshot dossier; reuse ordinary engineering checks and collect consolidated release evidence. No new per-feature gate by another name. Existing owner holds, security/privacy/legal/science restrictions, protected anatomy geometry and release authority remain; escalate genuine safety/authorization conflicts, not aesthetic questions. Architect reconciles conflicting historical instructions explicitly. One holistic review stage may include correction and recheck of affected items, not serial feature approvals.

## Part C — Standing Mode Token & UI Standard

### C1. Experience quality is part of functional completion
- Design from the user's task, not the database schema. Identify what should attract the eye in three seconds and what the user should do next. If all panels look equal, change composition, not just radius.
- Use editorial type, asymmetry where appropriate, purposeful illustration, generous but efficient whitespace, compact aligned numeric rows, meaningful interactive graphics and restrained feedback. Avoid endless bordered rectangles, nested cards, uppercase eyebrows on every section, badges for ordinary metadata, dense toolbars, scientific walls of text, and status/debug narration. A chart, anatomy selector or equipment visualization must serve a task; decoration alone does not justify a tall hero.
- Prefer an actual interactive surface over an explanation of how to use it. A single clearly labeled result or state plus a meaningful icon can replace a paragraph, but never remove units, material context or accessibility labels. Do not insert gratuitous art where precision or speed matters. No invented scores, simulated personal data, false completion, or ornamental progress bars. A premium visual must remain useful without motion or art.
- The first build must include responsive and theme-aware layout, meaningful empty/error states, canonical actions and readable copy. Do not ship a rough administrative scaffold with a promise to polish later. An unavailable final asset may use a registered fallback; it is not permission to postpone layout.

### C2. Shared backbone and distinct mode expression
| Semantic role | Everyday | Athlete |
|---|---|---|
| Surface | Warm off-white/sage, calm organic | Neutral/cool, focused, crisp hierarchy |
| Primary accent | Existing green family (historical reference #246B50) | Existing blue family (historical reference #2563A6) |
| Active selection | Quiet but clear contrast | Stronger focused highlight, clear selected equipment/load |
| Type | Same scale and family, readable | Same family/scale, tabular values for performance |
| Art | Botanical/biological editorial when relevant | Realistic modular equipment and anatomy when relevant |
| Feedback | Recorded activity, gentle confirmation | Actual sets, comparable previous values, valid PR/volume where supported |

Brand verifies actual canonical token names, colors and contrast at current HEAD; hex examples are historical references only, not hardcoded CSS or new palette approvals. Reuse semantic canvas/surface/elevated, text/muted, border, primary/accent, selected, focus, success, warning, danger tokens and existing mode/theme provider. Keep success/warning/danger distinct from mode; do not color higher load green or lower load red merely because it changed. Preserve dark/light, contrast, keyboard focus, forced colors and reduced motion. No new theme system. Everyday and Athlete share canonical data, navigation, spacing, components; Athlete exposes relevant extra performance controls, Everyday remains simple. Preserve any other supported workspace and role boundaries.

### C3. Viewport and safe zones (operational defaults)
Reference 390×844 mobile and 1440×900 desktop; test 320/390/768/1440, 200% zoom, keyboard, safe areas and supported themes/modes. Use 16–20 px mobile gutters, 16 px card padding (20–24 desktop), 4/8/12/16/20/24/32 spacing rhythm, 16 px body/input and ~14 px support. Targets ≥44×44 CSS px, visible focus. One primary workspace roughly 60–65% of viewport where appropriate; no fixed-height clipping or mandatory hero for forms/analysis. Compact header, one helper if necessary, task surface, primary action, then optional depth. Reserve actual header/footer/keyboard/nav/safe-area space; use flow/grid rather than absolute overlays. Card headings live inside padded header region, with separate 44 px action slot; title wraps without intersecting controls or border. Dialog/sheet dedicated header, scrollable body and footer; Escape/focus return; sticky controls cannot cover content. Desktop uses purposeful columns/master-detail, not stretched phone cards. Essential content may flow below fold at zoom or small height. No horizontal scrolling except deliberately bounded data/graphic surfaces with accessible alternatives.

### C4. Action hierarchy and density
One visually dominant eligible action per task state, e.g. Complete set, Save meal, Add report, Resume workout. Contextual action must match actual route and state; no unconditional food fallback or paused suggestion shown active. Secondary actions use consistent outlined/ghost/overflow controls; inline links only as contextual navigation outside primary action group. Separate destructive actions with precise Remove vs Delete, consequence confirmation or supported undo, never silently delete. Preserve single canonical persistence, retry, corrections, no duplicates. In rows show only essentials; labels in header, units once where unambiguous, optional previous/target nudge, no repeated exercise title or index labels. History, comparisons, settings, evidence and optional fields behind a clear disclosure; at most one interaction for essential context. Material caveats, consent, safety and correct interpretation must remain visible at point of use. Do not bury core task or mandated LDL education behind an accordion.

### C5. Copy: communicate, do not narrate the implementation
Owner's 1–4 word heading/button rule takes precedence over previous longer targets. Proposed budgets: title/heading ≤4 words (roughly 32–40 chars), button ≤4 words (~28 chars), chip/label ≤3 words (~24 chars), helper ≤1 sentence (target ≤15 words/~95 chars); contextual note ≤20 words when needed. These are default maxima not reasons to truncate names, localization, essential safety or accessible labels. Default view should have no explanatory paragraph stack. Delete duplicate text before shrinking type. Use clear verbs and natural domain terms; not slogans that obscure the task. No fixture/test terms, raw diagnostics, developer state flags, gratuitous disclaimers, or redundant “not recorded / not confirmed / unchanged / not inferred” narration. Blank optional inputs need no note. A material missing result still needs a concise honest label (e.g. “No result”, “Date unknown”, “Partial log”, “Couldn’t load. Try again.”); unknown is not zero, blank is not completed, suggestion is not action, research is not a personal measurement. Real consent, risks, limitations and necessary source attribution must be intelligible; keep full technical detail on demand, not erased. Examples:
| Reject | Prefer |
|---|---|
| Reps not recorded. Load not recorded. Completion not confirmed. | Reps [ ] · Weight (lb) [ ] · Complete set |
| Synthetic exercise observation — no inference performed | Bench press · 185 lb × 8 (only actual saved data) |
| Your personal microbiome-associated biological functional research dashboard | Gut reports · Browse organisms |
| No nutrition entries recorded for current temporal window. | Add a meal |
| This marker is a laboratory-observed analyte with complex multifactorial associations... | What is it? [plain-language reviewed explanation] |
| Historical value is unchanged, not inferred, not confirmed | Actual dated value, or omit redundant status |
Never remove meaningful assay differences, incomplete nutrition flags, reference limitations, or source identity to meet a word count.

### C6. Page-specific composition benchmarks (reference directions, not verified current renders)
| Route/domain | Desired experience and reference | Avoid |
|---|---|---|
| Today | Daily companion; one editorial next step, compact Eat/Move/Recover, recent journal; approved TODAY-UI direction, TodayFocus/CompanionHero/EditorialMedia | Research dashboard, hardcoded Add food, giant cards |
| Food | Fast canonical five-method capture, portion control, review/save; optional ruler | Multiple forms, calorie pressure, redundant labels |
| Athlete | Current exercise, last actual set, load/reps, complete set; realistic equipment optional/adaptive; equipment handoff UX-EQUIP-20261128-R1 | Three simultaneous selectors, fake RPE, diagnostic prose |
| Muscle / Pain | Interactive canonical front/back map, tap region, compact details; existing approved geometry | Unreviewed anatomy, diagnostic heatmaps, map buried under text |
| My Biology | Personal atlas with source destinations and reviewed system lenses | Technical reports all on landing |
| Bloodwork | Latest value and comparable chart first, then visible What is it? / Why does it matter?; LabExplorer/LabTrend | Lab portal aesthetic, all markers as tiles, hidden required education |
| Gut reports | Searchable organism list readily discoverable, portrait and plain-language profile; MicrobialProfile | Telemetry deck before discovery, invented diversity scores |
| Progress | One featured trend, period selection, compact meaningful changes; canonical trend components | Chart walls, unsupported composite score, false causation |
| Profile | Grouped preferences, permissions, connections and management | Developer flags or giant settings form |

Architect verifies actual current repo paths/components and frozen visual references once, replaces outdated pointers, and records what is benchmarked (specific pattern rather than entire screen). Prior proposals are not production acceptance. Do not blindly mirror existing bland interfaces. For Today, preserve Nov 10 canonical CTA/paused-state directive and subsequent approved asset direction. For exercise, reuse BVA-0102/0103 where applicable; Olympic vs standard hardware distinction is physical geometry, not merely plate finish; do not alter approved 44 baseline anatomical paths or promote unreviewed exercise associations. Retain existing canonical data flows and feature-specific requirements. No new schema/routes solely to satisfy illustrative concepts.

### C7. Asset placeholders and final art
Search canonical registry before creating; reuse approved art and icon primitives. One logical asset ID per intended asset, variants/revisions under existing schema. Record slot/category, path, aspect/dimensions, lifecycle/status, theme/size, provenance/rights, fingerprint as applicable, fallback, owner, notes in same change set. Register a needed placeholder without minting duplicate entries for final replacement; references/variants are not extra authoritative identities. Use aspect-locked neutral theme-aware art; no broken image, raw text dump, fictitious scientific morphology or unauthorized external images. Decorative art alt empty, meaningful art accessible name and text equivalent. Never portray unreviewed anatomical mapping as valid or placeholder as actual measurement. Existing source and scientific asset rules, geometry/identity/rights/security and owner holds prevail. Brand/Designer produce final assets; Codex integrates under Architect. At final review reconcile every pending slot: replace required placeholders with approved art; optional art may be removed or use an explicitly accepted neutral fallback, with owner/Architect disposition; no silently unresolved required asset. Verify canonical registry path at HEAD; do not create parallel registry.

## Part D — Architect execution block (copy into repo standing instructions)

> **Bloom consumer experience — mandatory first-pass execution.** Build every feature as a premium consumer wellness experience, not a scientific dashboard. Before coding, identify the single user job, focal interactive surface, default-visible essentials, action and disclosure hierarchy. Use standing Everyday/Athlete semantic tokens and approved shells, components, artwork and reference patterns. Design for 390×844 and 1440×900, 320 px reflow, 44 px touch targets, accessible keyboard/focus and safe header/footer clearances. Compose purposefully; do not stack generic bordered cards or narrate blank fields. Headings/buttons 1–4 words; helper at most one concise sentence. Keep scientific detail, assumptions, historical comparisons and optional inputs one deliberate interaction away except essential education, safety, consent or uncertainty. Prefer meaningful visual interaction and actual data over explanatory prose; never fabricate measurements or scores. One eligible dominant action; secondary controls consistent; destructive actions separate. Implement functional logic, visual quality, themes, responsive layout, copy and error states together. Reuse/register aspect-locked placeholders in the canonical asset registry in the same change set. Check the rendered result as part of ordinary engineering verification and fix obvious blandness, density and collisions in the same pass. No per-feature Brand/UX approvals, no mandatory provisional handoff or review checkpoint. Note only unresolved asset/polish items in normal changelog. Continue authorized development; retain all safety, data, asset, governance and release holds. One consolidated Brand & UX + Architect pre-production review; do not claim visual acceptance from tests alone.

Architect implements reusable token/component constraints, lint for hardcoded colors/duplicate asset IDs/unsafe SVG where appropriate, accessibility and responsive regression checks, source/persistence tests, and copy-pattern warnings scoped to user-visible copy (not source data, test fixtures, translations or safety notes). Automated checks cannot certify taste. Use normal PR evidence; no new process gate. A short open-item note only when needed: route, issue/asset ID, current fallback, expected final treatment, responsible owner. Resolve duplicates in existing backlog. No per-feature specialist paperwork.

## Part E — Single holistic pre-production review

Freeze exact candidate SHA/build, routes, authorized synthetic fixtures and release scope. Collect representative actual screenshots at 320/390/768/1440, applicable modes/light/dark, empty/populated/partial/error and active task states. Capture 200% reflow, keyboard/focus, accessibility and physical device evidence when available; distinguish simulated vs actual tests. Brand/Designer independently assess premium warmth, visual originality, intentional composition, typography, meaningful art, mode character and pending assets. UX assesses task clarity, speed, discoverability, copy, source truth, accessible controls and recovery. Architect reconciles structural/token reuse, registry parity, canonical data, holds and engineering evidence. Use one consolidated punch list and recheck affected corrections within same final stage. No repeated per-feature signoffs. Owner release authority and science/security/legal obligations remain intact.

| Check | Acceptance evidence |
|---|---|
| FP01 consumer feel | Real rendered screens judged distinctive and welcoming; not generic SaaS or lab portal |
| FP02 focal point | User can identify primary job/action in ~3 seconds (test target, not measured claim) |
| FP03 density | No prose wall, duplicate headers or equal-weight card stack; primary task accessible |
| FP04 copy | Natural labels, no test/debug narration; meaningful missingness retained |
| FP05 modes | Shared navigation and distinct semantic mode expression; both themes legible |
| FP06 safe zones | No overlaps/clipping at width, zoom, keyboard and safe area states |
| FP07 actions | One eligible primary, clear secondary/destructive and reliable undo/retry |
| FP08 disclosure | Optional depth accessible; essential information visible |
| FP09 real data | Units, time, source, missing vs zero, planned vs completed preserved |
| FP10 assets | Registry parity, no duplicates, approved art or documented safe fallback |
| FP11 interaction | Canonical save/edit/retry, no duplicated record or stale account state |
| FP12 accessibility | 44px targets, focus, labels, keyboard, contrast, motion alternatives |
| FP13 continuity | Feature-specific contracts preserved; no unapproved anatomy/science/data changes |
| FP14 cross-screen | Coherent identity and navigation without forcing uniform card layouts |
| FP15 release | Exact candidate, open issues, required approvals/holds recorded |

Record independent visual and UX outcomes PASS / CHANGES REQUIRED / NOT TESTED, engineering evidence separately. Final approval only under existing governance; no assertion of human/device tests without evidence. The owner's aesthetic concern is the headline evaluation criterion, not merely token conformity. Fix blandness before production even if engineering tests pass.

## Part F — Continuity and routing

Brand & UX: maintain this single standing standard with Designer; concise examples and actual reference components, not a feature approval queue. Architect: update AGENTS.md/UI guidelines and task defaults; explicitly mark November 28 procedural provisions superseded, preserve all substantive requirements; verify canonical tokens, registry and benchmark paths. Codex: execute autonomously in authorized scope, first-pass quality, normal testing, note outstanding assets/polish only. Successor agents must read owner directive and clarification verbatim, then this addendum; do not reinstate per-feature review gates. Share through /Bloom gut health/Agent Handoffs/. This handoff is not evidence that repo rules have been changed or Codex has adopted them.

References: Bloom_Unreviewed_Feature_Direction_Package_R2_2026-11-28.md; Bloom_User_Review_UX_Agent_Handoff.md; Bloom_Today_Brand_UX_Handoff_2026-11-26.md; Bloom_Brand_Bloodwork_Microbiome_UX_Handoff_2026-11-26.md; Bloom_My_Biology_Progress_Brand_UX_Handoff_2026-11-26.md; Bloom_UX_Exercise_Muscle_Pain_Page_Specification_2026-11-26.md; Bloom_Equipment_Load_Handoff_2026-11-28.zip. Prior Architect visual quality directive dated Nov 7 and owner-amended Today directive dated Nov 10 remain substantive references; review timing superseded by latest owner instruction subject to other active holds. No current repository or live visual audit performed for this policy revision. Brand concurrence and Architect incorporation pending. Operational spacing and copy targets are UX defaults, not independent new owner mandates.