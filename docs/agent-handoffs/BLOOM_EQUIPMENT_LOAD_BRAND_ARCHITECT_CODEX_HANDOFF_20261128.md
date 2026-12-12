# Bloom — Equipment-Aware Load Setting: Brand Review & Architect/Codex Handoff

**ID:** BRAND-EQUIP-20261128-R1 · **Date:** 2026-11-28 · **Status:** BRAND-CONCUR WITH TARGETED AMENDMENTS / DESIGN ASSET REQUESTS REGISTERED — NO IMPLEMENTATION OR FINAL ARTWORK APPROVAL.
**Sources directly inspected:** Library `Bloom_Equipment_Load_UX_Handoff_2026-11-28.md` (UX-EQUIP-20261128-R1, 178 lines); `Bloom_Equipment_Asset_Requests_2026-11-28.csv` (12 requested keys); `Bloom_Equipment_Load_Handoff_2026-11-28.zip` including original 74KB Gemini HTML, amended 19KB HTML, README, `load-math.js`, tests and `SHA256SUMS`. Exact ZIP members passed their provided SHA256 checks in this review. The original HTML is a transcription, **not** independently verified against Gemini external sharing. No production browser, source asset graphics or physical device reviewed.
**Current repo (read):** `knagle-max/BloomGutHealth`, `enhance/bloom-experience`; `client/src/components/TrainingSetsEditor.tsx`, `ActivitySetEditor.tsx`, `shared/training-set-history.ts`, WTI-A02/EPG architect contract, `AGENTS.md`, `NEXT_ACTIONS.md`, `docs/visual-assets/visual-asset-registry.json`, `design/visual-system/ASSET_REQUEST_REGISTRY.md`. The active queue is WTI-A02/EPG: this handoff **must not alter work priority or introduce an unselected equipment feature sprint.**
**Art source:** [EQUIPMENT_LOAD_MODULAR_ART_BRIEF_20261128.md](../../design/visual-system/EQUIPMENT_LOAD_MODULAR_ART_BRIEF_20261128.md); now registered BVA-0102..0104 in the canonical registry. **These are requests, not real final assets.**

## 1. Brand approval with explicit owner amendment

**Approve Mode 2 as the signature expanded equipment visualization, Mode 3 direct numeric entry/previous-set chips as the default speed path, and Mode 1 as an optional, exact-input-alternative precision control.** They should operate one current-set draft. They should NOT be three equally prominent cards. Preserve canonical save, actual vs proposed, exact load convention/equipment identity, real historical comparable sets and Athlete/Everyday mode differences.

**NEW OWNER REQUIREMENT (controlling): user can select the plate visual style** within the expanded equipment mode:
- `Olympic (coloured)`
- `Standard (iron/black)`

This is a **visible labelled two-option segmented control**, not a default inferred from kilograms/pounds. Selecting the style must repaint the **same actual plates/bar/configuration/total load**, with consistent original measured units, labels and identity. The choice is cosmetic **only if both representations are faithful to the selected physically compatible equipment**. Do NOT let a style toggle silently change bar bore, diameter, plate type, numeric load, count, available inventory, selected original previous set, saved actual set or source comparability. A physically different 1-inch standard-bore plate and Olympic 2-inch sleeve are **hardware**, and require a separate user-confirmed equipment choice and validated fit; the word Standard here is a *display look*, not proof of 1-inch hardware. If the user's meaning of standard is a true 1-inch plate system, implement it as an equipment profile, with truthful apparatus geometry, while retaining a separate visual-style control where supported.

**Mode preference behaviour:** numeric always immediately accessible. Plate style visible only for applicable plate equipment; can be remembered as a display preference when explicitly chosen and stored with account isolation if such preference storage is authorized. It does not replace the source record's verified equipment identity. Unsupported colour assignments in imperial inventories must use explicit numeric labels and neutral/dataset-correct colours rather than borrowing metric International Weightlifting Federation colours as a fake weight standard. Never rely on hue alone.

## 2. Design asset decision and design-repository intake

The full UX CSV requested EQ-ART-01..12. **Prune to genuine first-pass modular art needs**; register only persistent original art work required by Mode 2's desired premium render:

| Canonical BVA | Original UX key | Request | Priority | Registered state |
|---|---|---|---|---|
| **BVA-0102** | EQ-ART-01 | Generic layered straight bar, sleeves, collars | P1 | Briefed, no files or integration |
| **BVA-0103** | EQ-ART-02 | One modular plate family with BOTH Olympic coloured and Standard iron/black appearance modules | P1 | Briefed, no files or integration |
| **BVA-0104** | EQ-ART-03 | Fixed hex / modular adjustable dumbbell art | P1 | Briefed, no files or integration |

**Art brief** at `design/visual-system/EQUIPMENT_LOAD_MODULAR_ART_BRIEF_20261128.md`: premium realistic unbranded 2.5D, metal/rubber physical materials, consistent perspective and mounting anchors, separate editable face/edge layers, Figma or layered SVG masters, neutral theme-adaptable backing, source hashes, commercial provenance, no baked-in numerical facts or logos, stable aspect ratio (bar 2:1, plate module 1:1, dumbbell 4:3), mobile/desktop reviewed compositions, no static image for every possible plate arrangement.

**Do NOT commission now**: EQ-ART-04 stack, 05 plate-loaded, 06 cable, 07 kettlebell, 08 vest, 09 band/assistance, 10 specialty—defer until actual approved UI needs justify original art, continue honest numeric fallback. EQ-ART-11 ruler/keypad/chip styling = app controls/CSS, **not an original image asset**. EQ-ART-12 fallback = aspect-ratio-stable stage and existing icon/text, **not an original image commission**. No false BVA registrations for these.
**Registry:** `docs/visual-assets/visual-asset-registry.json` is canonical; 104 BVA identities following this intake (formerly 101), with BVA-0102..0104 `Briefed` and `PLACEHOLDER_ONLY_NOT_ARTWORK`. No actual original artwork generated, imported or source-hash-approved, and no new runtime media path claimed. `design/visual-system/ASSET_REQUEST_REGISTRY.md` is a separate older onboarding request list, **not** a second canonical BVA authority.

## 3. Implementation-specific requirements Codex must reconcile

1. **One canonical editable draft**: direct numeric, previous set chip, equipment plate composition and optional ruler share the same mass/load basis/reps/effort state; switching method preserves exact values, unconfirmed draft and keyboard focus. No parallel local log/data engine.
2. **Mass/precision:** owner-entered original unit/mass and canonical storage remain intact, display-only conversion with disclosed rounding; no repeated conversion drift. Load basis explicit: total barbell, per dumbbell and number used, indicated machine stack, vest-added external, bodyweight/assistance, etc. Current `loadContext` is source-specific and must not be silently changed.
3. **Exact bounded inventory:** 45 lb bar + (45+25 lb per side) yields 185 lb. Native 20 kg bar + (20+10 kg per side) yields 80 kg. Use bounded exact search (non-greedy when needed), verified counts, measured/known bar mass and applicable collar conventions. Target below bar invalid for physical configuration; if impossible, give upper/lower alternatives **with user adoption required**, plus accurately labelled manual observed load (not forbidden from recording actual).
4. **Plate looks:** style changes *never* change #3 results, verified plate availability or source fields. Compare both rendering variants side by side in design QA, then only the selected one in consumer UI. Explicit numeric per-side breakdown and accessible count unaffected when art absent.
5. **History and proposed progression:** `TrainingSetsEditor` and `shared/training-set-history.ts` already have previous completed set affordance/context. The current WTI-A02 task adds actual compatible history and conservative voluntary targets. Use real source and identity/loaded convention; do not copy historical effort or set completion when adopting previous reps/load; no fabricated default RPE.
6. **User flow:** active Athlete set entry is compact by default, with previous actual set, weight/reps input, optional equipment visualization expansion and one completed-set action after persistence. In planner the action means **Apply planned load**; never “Complete set”. Everyday does not acquire obligatory set-load apparatus. Quick-entry remains fully usable without art, inventory or preference setup.
7. **Apparatus truth:** indicated machine stack is NOT handle resistance. Plate-loaded/Smith/landmine/base vest require actual manufacturer or user-specified info; bands aren't exact force; bodyweight doesn't auto imply new external load. No fabricated physical capacity safety claim.
8. **Lifecycle:** planned, proposed, previewed, edited, saved actual, cancelled, undone, deleted all distinct; no status expressed purely as colour, no equal-weight Delete next to Save. Preserve account/user ownership, no retry double-save or historical mutation after profile change.
9. **Prototype isolation:** reviewed ZIP demo is synthetically populated, local in-memory only. Its native `load-math.js` demonstrates bounded exact search and passed reference tests but is NOT the Bloom canonical precision/validation library. Do not paste demo CSS/global UI, seeded history, DOM regeneration, fake logos or storage into React. UX source's C01–C19 remain implementation review checklist and T01–T20 remain unexecuted production acceptance.
10. **No override of authorizations:** the current selected EPG slice has priority and no Render/public/production deployment, protected anatomical paths, medical-risk interpretations or new schema migrations without normal authority.

## 4. UI Visual & Design Token Specification — load selector

Current opt-in premium roles in `client/src/styles/bloom-visual-scoped.css`: Everyday Light canvas `#F8F9F3`, raised surface `#FFFEFA`, primary text `#173E32`, accent `#246B50`; Everyday Dark canvas `#101C17`, raised `#22382E`, ink `#EFF6EE`, accent `#A6DEBA`; Athlete Dark canvas `#0F1B2E`, raised `#182B45`, ink `#F1F6FF`, accent `#81BEFF`. Athlete Light uses CSS mode/cascade overrides; **compute exact effective values in mounted app**. Reuse existing `--bv-canvas`, `--bv-porcelain`, `--bv-paper`, `--bv-brand`, `--bv-secondary`, `--bv-line`, `--bv-focus`, `--bv-mist` with component-scoped semantic aliases, not a hardcoded prototype palette.

| Role | Proposed paint-layer measurements and styling |
|---|---|
| Exercise name/current set | 22px / 600 / 1.2; supporting actual set count and apparatus identity 14px / 500 / 1.45 |
| Previous compatible set | 14px labels, 15–16px/600 value/date, linked source inspect; last actual ≠ proposed |
| Weight/repetitions | 16px input text, at least 48px high, numeric value 20px tabular; load basis visible near unit |
| Main Complete set / Apply load | 48px min hit/visual height, 14px radius, 16px horizontal pad, 14–16px semibold; one primary by state |
| Equipment visualization stage | 2:1 proportional art within a gentle raised surface, 12px stage internal breathing room, 16px rounded, 1px quiet border at most |
| Plate appearance selector | **44px minimum effective touch targets**, 2 segmented options, selected check/indicator and text; keyboard focus-visible 3px/offset; at 320 wrap or full-width stacked, no clip |
| Plate labels/breakdown | 14px/500 secondary, native unit and explicit /side visible; full description even if rendered art abbreviates count |
| Step and previous chips | 34–36px visual where compact but 44px effective hit; gap 8px, selected outline + check; no stale chip after edit |
| Equipment selector sheet | 24px exposed radius, own header/close 44px, scrollable content, safe-area footer, focus restore, clear old vs new load-basis warning |
| General rhythm | 4/8/12/16/20/24/32px spacing; mobile page gutters 16–20px; inner 16px, desktop 20–24px. No double card stacks. |
| States | default, hover, focus, selected look, ineligible/incompatible, unavailable inventory, exact config, alternative offered, accepted alternative, manual actual, saving, error, saved; selection never proves completion |
| Motion | 120–180ms subtle appearance crossfade only if no misleading interim plate count; reduced motion instant; no dramatic spinning barbell or plates |

### Contrast & data hierarchy
Canvas → one editor/workbench surface → optional inset equipment stage → selection sheet. Keep source/current set primary. Both realistic plate looks need distinct separation from Everyday and Athlete backgrounds without pretending a plate is selected only by colour. Include readable numeric plate label, bar/plate count and per-side totals as live DOM outside raster. Aim WCAG AA 4.5:1 normal text, 3:1 non-text controls/focus and visible independent keyboard focus; verify actual computed style. No labelling weights only by hue or shrink-wrapped plate numbers to tiny unreadable pixels.

## 5. Designer handoff acceptance

**Deliver only genuinely needed original components** (BVA-0102/0103/0104) with editable layers, plates face/edge anchor manifests, coherent perspective, true modular z-order and separate Olympic-coloured/Standard iron-black variants. Provide appearance comparison at actual **185 lb and 80 kg examples** with label source clearly synthetic, plus no plate, max visible stack, unknown inventory, mismatch, unavailable art, 320/390/768/1440, four themes, 200% zoom and reduced motion. Stage should not scroll horizontally inside a mobile card. Art must fit native dynamic rendering, not require 200 pre-generated combination PNGs. Numeric and add/remove controls are accessible UI, not painted into images.

Source ZIP original and amended HTML should remain as reference artifacts; do not treat design-like schematic rectangles, native `<svg>` bars or synthetic labels as delivered original commercial artwork. Preserve requested ID/status through final replacement and register verified source hash/rights/actual stage tests, then update BVA lifecycle. **No new icon set, enlarged neutral empty-state illustration, generic gym background, or unnecessary technical infographic requested.**

## 6. QA and Architect execution decisions

| Check | Required evidence when selected feature is actually built |
|---|---|
| Mode order | Direct keypad/previous actual first; equipment expanded optionally; ruler only where helpful; same draft and single Save |
| Plate visual choice | Both looks, labelled, noncolor-only, keyboard accessible; same exact load/unit/plate IDs before/after appearance toggle; no false bore fit |
| Physical arithmetic | Synthetic 185 lb / 80 kg; below-bar; odd/nonmatch; finite count; impossible capacity; native unit toggles and exactness |
| Data semantics | Load convention, per-side, per-hand, collar/base, completed vs planned, source rev, no invented RPE |
| Persistence/security | Account scoped saved actual, idempotent retry, editing, draft recovery, source ownership, no cross-account preference leak |
| Responsive/UI | Real 390×844 and 1440×900 screenshots with default/expanded/selected plate look and error; 320/768, 200%, keyboard and all four theme combinations |
| Art registry | BVA-0102/0103/0104 source/hashes after delivered; interim stage/alt/fallback; same logical ID; no asset-register drift |
| Independent review | Brand visual + UX task reviews separate from code/test pass; physical device/assistive tech NOT TESTED until performed |

**Architect must determine before Codex implementation:** verified per-set equipment/load schema and native precision; how optional actual bar/plate inventory is recorded and account-scoped; verified plate-appearance preference persistence (visual only), whether "standard" is cosmetic or real 1-inch bore for any supported user profiles; exact comparison eligibility, bar/collar inclusion, non-greedy bounded computation and fallback. These are implementation decisions, not permission to invent extra stores. Confirm whether current `NEXT_ACTIONS.md` selected EPG work can share these changes without expanding scope; otherwise stage art request only and leave code to future authorized task.

## 7. Publication / successor continuity

Copy this handoff into `docs/agent-handoffs/`; link from `design/visual-system/SPECIALIST_HANDOFF.md` and the current Architect→Codex UI governance entry point. **R2 owner/UX first-pass stewardship** and Nov 26 Exercise/Muscle/Pain handoffs remain controlling; these equipment-specific visuals extend rather than replace them.

**Status:** BRAND REVIEWED / ART REQUEST REGISTERED. Not ART PRODUCED; not UX/ARCHITECT FUNCTIONAL APPROVAL; not IMPLEMENTED; not SCREENSHOT VERIFIED; not DEPLOYED. No new work authorized by documentation alone.
