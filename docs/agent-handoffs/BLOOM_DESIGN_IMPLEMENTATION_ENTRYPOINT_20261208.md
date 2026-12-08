# Bloom — unified design implementation entry point, 2026-12-08

**Owner direction:** make all existing designs ready for Codex implementation. Design delivery, not a parallel engineering queue, runtime implementation, commercial launch or release approval. Source baseline d35215fe10a61cae86c119418031066b0a040b5f. Read AGENTS.md and NEXT_ACTIONS.md first. Continue the selected bounded engineering task, using relevant approved references; do not stop for another readiness audit or wait for an individual designer gate.

## One checkout, one reference launcher
From repo root, on enhance/bloom-experience:
```sh
python3 design/bloom/open_current_references.py /tmp/bloom-design-current
```
Open /tmp/bloom-design-current/reference/current.html in a local browser. Use a fresh directory. The script restores the exact R4 archive using its existing manifest/CRC verifier, checks R7 original anatomy sources and R8 HTML digest, copies exact R7 and R8 HTML without changing originals, and checks launcher targets. No Library mounting, internet or paid services needed for these references. Python 3.9+ (existing restore uses Path.is_relative_to). Individual full original QA galleries remain in Library; use original packages if an omitted source is actually required. Do not put extracted fixtures in runtime paths. Reference assembly does not verify actual browser rendering or application functionality.

## Controlling scope and source bindings
All anchors below are existing paths or inspected routes at baseline; recheck HEAD and actual writer/reader/permissions before changing. The individual contracts control exact behaviors. Reuse existing UI and sources; no replacement stores or engines.

| Surface | Latest contract | Existing implementation anchor |
|---|---|---|
| Today R3 | [Wave 1](BLOOM_WAVE1_R3_CODEX_HANDOFF_20261207.md) | Dashboard.tsx, CompanionHero, / and existing Quick Log routes |
| Food Journal R1 | [Wave 1 closure](BLOOM_WAVE1_FINAL_CLOSURE_20261207.md) | NutritionHistory.tsx, LogMeal.tsx, /nutrition, /log-meal |
| My Biology R3 | [Wave 1](BLOOM_WAVE1_R3_CODEX_HANDOFF_20261207.md) | PrecisionNutrition.tsx, /precision |
| Explore R6 | [Wave 1 closure](BLOOM_WAVE1_FINAL_CLOSURE_20261207.md) | Explore.tsx, /explore |
| Progress R5 | [Progress](BLOOM_PROGRESS_R5_CODEX_HANDOFF_20261207.md) | Progress.tsx, FoodProgress, TrainingProgress, ProgressTimeline, ProgressCompare, /progress |
| Athlete Home R3 | [Wave 1](BLOOM_WAVE1_R3_CODEX_HANDOFF_20261207.md) | Dashboard/AthleteWorkspace, existing mode provider |
| Athlete Connected R7 | [R7](BLOOM_ATHLETE_CONNECTED_R7_CODEX_HANDOFF_20261208.md) | AthleteWorkspace.tsx, EquipmentAccessControls, EquipmentWeightPicker, AnatomyRegionSelector, /athlete/:section? |
| Food Discovery & Capture and Cookbook R5.3 | [Food R5.3](BLOOM_FOOD_DISCOVERY_CAPTURE_R5_3_CODEX_HANDOFF_20261207.md) | FoodEntryChooser, LogMeal.tsx, MealPlanner.tsx, SavedMeals.tsx |
| Supplement R5.4 | [Supplement](BLOOM_SUPPLEMENT_INTELLIGENCE_R5_4_CODEX_HANDOFF_20261207.md) | SupplementIntakes, LogSupplement.tsx, /log-supplement |
| Biological Detail R5.3 interim | [Biological Detail](BLOOM_BIOLOGICAL_DETAIL_R5_3_CODEX_REFERENCE_20261207.md) | PrecisionNutrition.tsx, Microbiome.tsx, ReportManagement.tsx, LabCategoryArt, OrganismPortrait, AnatomyRegionSelector |
| Meal Planning R6 | [Meal Planning including later owner grocery clarification](BLOOM_MEAL_PLANNING_R6_CODEX_HANDOFF_20261208.md) | MealPlanner.tsx, PlanDay.tsx, LogMeal.tsx, /meal-planner, /plan-day |
| Intelligence | [Five patterns](BLOOM_INTELLIGENCE_FIVE_PATTERN_DESIGN_20261208.md) | Existing investigator/evidence/eligible suggestion and contextual action contracts; no new destination |
| Profile & Settings R8 | [R8 full handoff](../../design/bloom/profile-settings/r8-20261208/README.md) | Profile.tsx, existing profile components, /profile and retained anchors |

## Implementation requirements across selected slices
- Use existing AppHeader/AppNavigation/BottomNav and semantic tokens, not prototype shells, CSS or synthetic records. Preserve five destinations and contextual Athlete access. Apply [first-pass visual and UX standards](BLOOM_FIRST_PASS_UIUX_EXECUTION_PREPRODUCTION_20261203.md) and [standing visual system](../../design/visual-system/STANDING_UI_VISUAL_HIERARCHY_AND_TOKENS_20261126.md). Premium warmth, editorial hierarchy, integrated live hero text/art, one focal action, concise labels, progressive disclosure, 44px targets, 32px end clearance, four themes, 320/390/768/1440, actual 200% reflow, keyboard/focus and accessible noncolor meaning.
- Original source identity, source-native units and dates, unknown vs zero, source coverage, plan vs actual, explicit confirmation, revision/actor isolation and exact recovery remain binding. Reuse canonical review/save/correction/delete and export. No fixture activation, new duplicate ledger, unsupported clinical inference or paid provider dependency.
- Catalogue first; private manual fallback; qualified source identity, source/version and compatible measurement. CPSL personal learning is editable and private; CKDQ ordinary factual community admission is automated where eligible, not mandatory human approval or subjective rating. Research, model training and external AI permissions remain separate. No automatic logging.
- Retain original approved visual artwork and registry; exact 44 anatomy paths; Olympic 50mm vs standard 1-inch hardware independent of plate finish, source loads and compatibility. Do not resume deferred band precision. Do not generate replacement art to fill unavailable references.
- R6 groceries: practical count/size/package/volume/weight using qualified conversions, exact underlying edible amounts and nutrient math unchanged. Household yield, planned personal portion, prepared batch and actual intake separate. Use canonical Food confirmation, not direct duplicate writer.
- **Owner commercial amendment:** Athlete is premium paid; shared records, independent commercial entitlement, mode, scientific eligibility, dev capability and data permissions. Keep data export/deletion available independent of subscription. No deletion on expiry. Server authorization is required for actual paid access. Pricing, billing provider, trials, final feature boundaries, and cancellation policy undecided; do not implement speculative billing or revoke existing features based solely on mockups. Existing mode selector is not entitlement.
- R8 learning controls are conceptual where not supported; no fictitious global permissions. Keep unknown status distinct, actual provider availability, source management and active vs backup/vendor deletion scope.

## Status and genuine open items
Ready: exact R4 segments, R7 native HTML and protected sources, R8 HTML and contracts are present in Git. Prior receipts report R4 archive SHA and CRC, R7 local text-only fallback 736 layout/12 journeys, R8 1280 layout/12 journeys. These are design receipts, not runtime acceptance. This handoff checks repository path/segment integrity; launcher actual extraction/browser execution remains to be run in checkout. Native Athlete R7 artwork rendering, interim Biology R5.3 category/organism/anatomy integration and full interactions, R6 non-dinner and grocery edge cases, final billing decisions, canonical goal/learning bindings, actual reflow/contrast/AT, and assembled application review remain open. Existing capabilities may be implemented independently; these are not blanket blockers or a new queue. Preserve original scope and documented holds. Recipe-specific art only when verified/rights-qualified; no invented assets.
 
## Codex execution
Follow the existing CURRENT and NEXT selector, not this table as a task list. For the selected task reconcile current implementation and tests, implement a bounded functional slice, verify canonical persistence and actual UI where applicable, commit and report exact SHA, tests/build, real render findings or NOT TESTED. Fix actual material visual deficiencies during ordinary engineering QA. No per-feature specialist gate. One final frozen assembled-app FP01–FP15 Brand/UX/Architect review, with independent science/privacy/security/rights/release approvals as applicable. No changes to queue, deployment, main, protected network, live database or paid provider; no release authority here. Reference files are not production code.
