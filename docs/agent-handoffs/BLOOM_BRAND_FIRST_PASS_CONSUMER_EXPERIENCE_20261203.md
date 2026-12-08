# Bloom — Brand Concurrence: First-Pass Consumer Experience and Final Pre-Production Review

**ID:** BRAND-FIRSTPASS-20261203-R1 | **Date:** 2026-12-03 | **Status:** BRAND CONCURS / STANDING QUALITY STANDARD; not production sign-off or permission to bypass safety, source, consent, rights or release controls.

**Direct source:** `Bloom_First_Pass_UIUX_Execution_Preproduction_2026-12-03.md` (`UX-FIRSTPASS-20261203-R1`) in `/Bloom gut health/Agent Handoffs/`. Read Parts A–F, including the original owner directive and the follow-up owner observation: **“I’ve found what Codex is currently producing is boring, scientific and has too much wording. This is to try and correct that.”** The source's FP01–FP15 pre-production review checks remain the named acceptance rubric. This document is Brand concurrence and implementation precision, not a substitute for the owner's verbatim source.

**Actual repository checked:** `knagle-max/BloomGutHealth` at `enhance/bloom-experience`: `AGENTS.md`, `NEXT_ACTIONS.md`, `design/visual-system/STANDING_UI_VISUAL_HIERARCHY_AND_TOKENS_20261126.md`, `SPECIALIST_HANDOFF.md`, previous November 28 provisional first-pass handoff, standing Architect→Codex document, `client/src/styles/bloom-visual-scoped.css`, and the canonical BVA asset registry. Static source review only: **not** a rendered app audit, independent user test or approval of actual screens.

## 1. The problem to fix, not a bureaucratic exercise

Codex's first-pass consumer interfaces have been perceived by the owner as **bland, science-heavy, wordy and administrative**. This is specific owner feedback, not evidence that every route is defective. Fix the *experience*, not simply the CSS.

**Brand bar:** Bloom = **organic intelligence + scientific precision + quiet luxury**. It should read as a distinctive premium consumer wellness experience. Science is the rigor and trust behind the scenes—not a default screen full of metrics, explanations, status flags and grey rectangles. A token-compliant UI can still be ugly; functional unit tests cannot certify visual taste.

- **Task-first hierarchy:** one unmistakable purpose and eligible action in the first viewport. A chart, plate selector, organism portrait, anatomy view or real diary row is a *working focal surface*; metadata and secondary settings are not.
- **Interesting but restrained composition:** editorial scale and contrast, purposeful asymmetry, optical whitespace, varied visual rhythm and recognizable approved images when relevant. Do **not** build a new giant hero, decorative dashboard illustration or unneeded asset just to avoid blankness.
- **Content density:** compact primary rows with aligned numbers and units; never stack equally prominent bordered cards, repeat parent titles on every line, pile up uppercase eyebrow labels, or make explanatory prose the main content. One main raised surface; supporting content flat/quiet.
- **Human, concise copy:** generally **1–4 words** for headings/buttons; one short helper sentence only when needed. Remove redundant “reps not recorded/load not recorded/completion not confirmed” telemetry for blank optional fields and debug/fixture language; preserve source meaning and legitimate missing-vs-zero, safety, consent, assay and uncertainty where material.
- **Strong interactive styling:** default, hover/focus, selected, active, disabled, saving/saved, error and destructive have visible contrast and noncolor cues. Controls should be obvious and satisfying, not bare text randomly floating around a card.
- **Distinct identities:** Everyday warm botanical/forest/sage, Athlete cool navy/blue and performance clarity; **same** nav, structural backbone, typography scale, safe-zone conventions and source data. Do not make Athlete a neon version of Everyday.

**Reject at ordinary implementation review:** generic SaaS card soup; card title crossing its border; modal close covering controls; three visually competing CTAs; copy that narrates database state; long paragraphs instead of an actual interaction; rainbow progress/PR risk cues; source-less user-health scores, fake physiology; images that displace the task; hardcoded prototype styling outside semantic tokens.

## 2. Latest owner's operating model takes precedence

**No per-feature Brand or UX approval gates.** Codex builds functional UI/UX quality together, without waiting for a designer for each feature or submitting a formal per-feature sign-off packet.

**Do not require** the November 28 provisional Page UX & Wireframe Specification as a standalone deliverable, the Provisional UI / Brand & UX Notes document, a pre-build specialist meeting or a mandatory bespoke screenshot dossier at each feature. Previous November 26/28 documents remain **substantive references** for layout, contrast, states, existing assets and data integrity; their formal per-feature paperwork/review obligations are superseded by the December 3 owner directive.

**Engineering still checks its work:** for a material UI change, Codex should visually inspect the real rendered surface as part of ordinary implementation QA, proportional to scope, and fix overlapping controls, low contrast, awkward density and unusable mobile structure **before calling engineering work complete**. This is not a new acceptance committee, document or per-feature review gate. If no browser inspection is available, report NOT TESTED rather than claiming verified polish.

**One holistic pre-production review:** freeze candidate SHA/build and use the source's **FP01–FP15** checklist across routes, representative states, 320/390/768/1440, Everyday/Athlete and dark/light, zoom, keyboard, real art/placeholder status, accessibility, actual tests, privacy/source requirements and cross-screen cohesion. Brand assesses visual originality and quality; UX assesses ease/clarity; Architect reconciles functional and source truth. One consolidated correction list and focused rechecks *within the same final stage*. Production release still requires any independent rights, scientific, security, legal and owner authorization applicable to the feature.

**Do not modify `NEXT_ACTIONS.md` merely to implement governance.** It remains the sole selector of authorized work; no parallel visual-rewrite sprint or automatic release.

## 3. Standing visual rules Codex should build into each task

| Role | Immediately applicable expectation |
|---|---|
| First fold | A person can see the job, result/input and **one** primary action; ~60–65% interactive workspace when appropriate, never a fixed-height trap |
| Mobile and desktop | Compose intentionally for 390×844 and 1440×900; reflow at 320, 768 and 200% text; don't simply stretch a phone card |
| Space/geometry | Existing semantic tokens; 16–20px mobile gutter, 16px internal, 20–24px desktop, rhythm 4/8/12/16/20/24/32px |
| Typography | 16px standard body/mobile input, ~14px support; editorial heading when appropriate; tabular numerals for actual performance |
| Actions | One primary eligible CTA; secondary ghost/outline/overflow; Cancel/back coherent; irreversible Delete separated and distinctly labelled |
| Touch/focus | ≥44×44px controls, visible focus, noncolor selected state; clear 44px close header slot; safe keyboard/footer insets |
| Panels | Canvas → one purpose-built interaction surface → quiet rows → contextual sheet; avoid repetitive full-width nested bordered cards |
| Disclosure | Optional historical, evidence, filter, method, source and settings one interaction away; **essential** safety/consent, true uncertainty and mandated LDL educational context remain visible |
| Copy | Remove unnecessary metadata and absent optional-field narration before reducing type size; retain real units, dates, original values and source limits |
| Modes | Use `--bv-*` semantic roles, existing base components and mode provider; no hardcoded UX historical Athlete blue; verify actual CSS cascade |
| Assets | Existing approved art/first-party icon → reuse; functional CSS/text fallback → no new artwork; new true original art → same-change canonical BVA registration |
| QA | Responsive, modes, focus, accurate save/error and source semantics verified as proportionate ordinary engineering work; final full-app visual evidence only at consolidated gate |

**Source-confirmed palette exemplars:** `--bv-canvas` Everyday Light `#F8F9F3`, Everyday Dark `#101C17`, Athlete Dark `#0F1B2E`; `--bv-porcelain` `#FFFEFA`, `#22382E`, `#182B45`; `--bv-brand` `#246B50`, `#A6DEBA`, `#81BEFF` respectively. Athlete Light and actual active selectors must be read from live computed styles, not fabricated from a screenshot; preserve existing `--bv-line`, `--bv-secondary`, `--bv-focus`, `--bv-mist` roles. No app-wide new design system.

## 4. Benchmark by interaction — avoid copying whole screens

- **Today / Act:** `TodayFocus` and `CompanionHero`; one eligibility-grounded next action, warm editorial purpose and concise Eat/Move/Recover.
- **My Biology / Understand:** existing four Biology doors/approved imagery and deliberate system discovery, not technical graph dumping.
- **Progress / Observe:** one featured date/metric chart, period and point inspection; honest change, not positive/negative judgment.
- **Bloodwork:** latest result → comparable trend → immediately visible **What is it?** and **Why does it matter?**, without a wall of clinical prose.
- **Microbiome:** approved organism portrait and directly accessible organism browsing; research vs user observations clearly separated.
- **Athlete / active workout:** reps/load/previous actual clear, compact, shared canonical draft and one Complete set; equipment visual expanded only if useful, no three simultaneous selector modes.
- **Muscle and Pain:** existing anatomical visuals/hit map, concise selection; don't alter protected path geometry, equate exercise association with activation, or treat discomfort as injury diagnosis.

These are model *patterns*, not proof the currently shipped components have passed Brand QA.

## 5. Asset assessment: do NOT commission new art for a policy change

**Canonical registry**: `docs/visual-assets/visual-asset-registry.json`. At review it holds **111 BVA entries**, BVA-0001..0111; ten apparatus families BVA-0102..0111 carry local integration entries. Many productionStatus paragraphs still contain obsolete `PLACEHOLDER_ONLY_NOT_ARTWORK` wording even though paths now exist. **These contradictions warrant a future scoped intake/status reconciliation during the selected art/RC task, not recreating artwork or resetting integration.** All equipment `integration.verified=false`; do not imply final physical/rights/visual acceptance.

Source-specific note: the updated equipment work identifies **Olympic 50mm vs true standard 1-inch hardware geometries**; the previous cosmetic-only "Standard" reading is insufficient when physically different bars are selected. Preserve user-visible Olympic coloured / standard-plate appearance choice **and** verified hardware bore compatibility as distinct fields/controls; don't mutate saved source loads when appearance changes.

**New design work for this standing directive:** **NONE**—it defines how existing UI is implemented and evaluated. Brand/Designer may furnish corrected token usage and a few annotated actual screen examples **only if the Architect presents a demonstrated deficiency**, not a speculative design backlog. Missing original art requires proof of a real slot and approved use; generic icon/CSS/chart/placeholder needs no BVA ID.

## 6. Architect execution block — canonical short instruction

> **Bloom first-pass consumer experience (Dec 3 owner direction):** Build every authorized consumer feature as an intentional premium wellness interface on the first pass, not a database/admin/scientific screen. Use existing Everyday/Athlete semantic design tokens, approved art, shared components and the right one-task interaction benchmark. One obvious purpose and primary action, compact real values, clean safe zones, concise 1–4 word labels, useful visual interaction and progressive optional detail. Avoid nested boxes, verbose missing-field narration, competing CTAs, diagnostic jargon, unverified biological scores and dummy data. Make responsive behavior, accessible controls, light/dark, states and real persistence part of the feature implementation. New original art requires canonical BVA identity and safe fallback only when truly needed. **No per-feature Brand/UX review or mandatory provisional paperwork/screenshot dossier.** Perform proportionate ordinary engineering visual checks, then conduct **one holistic Brand & UX + Architect review of the frozen assembled app before production**. Existing science/privacy/rights/source/release gates and `NEXT_ACTIONS.md` remain authoritative.

## 7. Successor continuity and exact governance edits

Architect / Codex must treat this Dec 3 document and original UX source `UX-FIRSTPASS-20261203-R1` as **latest procedural precedence** over November 26/28 per-feature requirements in existing documents. Preserve older content for audit and exact substantive rules but explicitly annotate it as superseded **in procedure only**. Brand designer keeps evergreen visual tokens and a small benchmark example library (current actual build captures when available); no speculative batch of new drawings.

**Independent final outcomes:** `ENGINEERING TESTED`, `BRAND VISUAL REVIEW`, `UX USABILITY REVIEW`, `SCIENCE/RIGHTS/SECURITY` and `OWNER CONSUMER RELEASE AUTHORIZATION` must remain separate. Final gate is one consolidated review stage; corrections and retesting occur there until authorized.

**Current implementation:** documentation only. No application UI change, screenshot capture, new original art, BVA mutation, release action, or official final sign-off is asserted.


## 8. Settled Wave 1 design references — December 7 owner handoff

The owner has directed that Today, My Biology and Athlete Home R3 be finalized and available for Codex. See [BLOOM-WAVE1-R3-20261207](BLOOM_WAVE1_R3_CODEX_HANDOFF_20261207.md) and the [repository design quick start](../../design/bloom/wave1/r3-20261207/REPOSITORY-README.md). These are concrete editorial reference layouts, approved artwork derivatives, connected interaction references and verification evidence for relevant existing implementation work. Preserve the Dec 3 first-pass consumer standard, scoped scientific/rights/privacy/consent requirements and single assembled-app review. Use the single NEXT_ACTIONS.md selector, not a new design queue. No runtime/deployment authorization or automatic maturity promotion. Athlete exact artwork is available in the mounted reference; mounted browser render QA remains outstanding.
