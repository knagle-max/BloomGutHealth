# BLOOM — Community Knowledge, Truth Discovery & Continuous Data Quality
**BLOOM-CKDQ-01 | 2026-12-03 | Architect accepted for retained incremental scope; not current execution priority, implementation receipt or release authorization.**

## A. Owner initiative (verbatim)
Proposed initiative: BLOOM-CKDQ-01
Scope: Cross-domain shared factual knowledge infrastructure.

Product objective

Bloom should progressively expand and improve its nonpersonal factual knowledge through ordinary user contributions, authorized external datasets, manufacturer documentation, independent measurements and scientific research.

Combine the low-friction contribution experience of GasBuddy, the quality and relevance ranking principles of search engines, the source provenance and revision history of Wikidata, and established truth-discovery methods.

The system must prioritize factual accuracy over popularity or contribution volume.

Architecture

Extend the existing canonical source registry, scientific knowledge architecture, product catalogues and evidence lifecycle.

Do not create competing independent nutrition, supplement, equipment or scientific truth engines.

Support reusable capabilities for:

* Stable entity identity and source-native identifiers.
* Individual factual claims and values.
* Measurement units and applicable conditions.
* Original source and supporting evidence.
* Source and product versions.
* Independent corroboration.
* Source reliability.
* Contributor reliability by domain.
* Conflict detection.
* Quality assessment and uncertainty.
* Preferred-record selection.
* Correction, supersession, withdrawal and rollback.
* Historical provenance.

Initial eligible domains

* Packaged food and nutritional composition.
* Supplement products and ingredients.
* Resistance bands.
* Exercise machines and equipment.
* Equipment attachments and available increments.
* Recipes and preparation information.
* Restaurant nutrition.
* Household portions and package quantities.
* Exercise terminology and factual catalogue corrections.

Scientific research contributions remain candidates until admitted through the existing evidence and scientific review architecture.

Resistance band database

Acquire rights-qualified manufacturer specifications, published experimental measurements and eligible community contributions.

Preserve exact manufacturer, product line, model, construction, dimensions, resistance rating, units, elongation conditions, measurement method and uncertainty.

Distinguish manufacturer-reported resistance from experimentally measured force.

Do not assign equivalent dumbbell weights or assume resistance values are interchangeable across manufacturers, colours or product lines.

Support force-versus-elongation profiles where sufficiently supported.

Integrate with existing equipment inventory and progression contracts.

Quality engine

Assess factual quality at the individual claim level.

Consider source authority, original evidence, identity certainty, independent corroboration, measurement validity, version applicability and historically demonstrated source reliability.

Separate factual quality from search relevance, popularity, subjective preference and scientific eligibility.

Do not use a simple majority vote to establish truth.

Detect duplicate and dependent sources so copied information does not create artificial confidence.

Initially implement transparent deterministic quality rules. More advanced Bayesian or statistical truth-discovery models may be evaluated later against independently verified ground truth.

Contribution workflow

Allow users to benefit immediately from creating or correcting their own private records.

Offer a separate, voluntary contribution of eligible nonpersonal product or factual information to the shared catalogue.

Support photographs, structured data, source documents and correction reports.

Use AI-assisted extraction where permitted, followed by user confirmation and automated validation.

Remove private information, metadata and unrelated personal content before admitting public evidence.

Do not automatically submit private health records or personal activity history.

Data lifecycle

Support submitted, provisional, corroborated, preferred, disputed, superseded, deprecated and rejected states.

Maintain multiple source claims where necessary.

Automatically select the highest-quality eligible value for ordinary use.

Remove known inaccurate or incompatible values from active catalogue selection without silently destroying legitimate historical provenance.

Preserve original logged nutrient and equipment snapshots. Material corrections should support transparent user-controlled recalculation.

Abuse and quality protection

Protect against duplicate submissions, account manipulation, coordinated voting, fabricated labels, AI-generated evidence, malicious content and commercial manipulation.

Apply appropriate rate limits, anomaly detection, moderation and independent evidence checks.

New contributors must be able to provide excellent evidence without requiring an established reputation.

Contributor reliability must be domain-specific and based on independently assessed accuracy.

High-risk information, including allergens, supplement safety and scientific or clinical claims, requires stricter admission rules.

Privacy and research separation

Maintain independent boundaries between:

1. Shared nonpersonal factual knowledge.
2. Private account-owned biological and behavioural records.
3. Separately consented research and collective learning.

Ordinary catalogue contribution must not imply permission for medical-data sharing, research participation, model training or external AI processing.

Execution

Reconcile this initiative against the existing canonical source, persistent scientific learning, nutrition, supplement, workout, privacy and research contracts.

Identify already implemented infrastructure before creating new components.

Preserve the initiative in the existing authoritative backlog.

Do not interrupt currently selected development or immediately implement a large community platform.

Begin with independently useful factual provenance, quality validation and contribution slices.

The system must remain useful with few contributors and without paid AI services.

Final principle

Every eligible contribution should have the potential to make Bloom more useful for everyone, but no contribution should reduce the reliability of the platform simply because it is popular, frequently used or repeatedly copied.

Knowledge should improve through evidence, independent verification, transparent correction and appropriate uncertainty.

## B. Architect reconciliation and binding constraints
Sources inspected on enhance/bloom-experience: [persistent scientific learning](BLOOM_PERSISTENT_SCIENTIFIC_LEARNING_LLM_INTEGRATION_ARCHITECT_DECISION_20261118.md), [private data/MyFoodData](BLOOM_PRIVATE_DATA_AND_MYFOODDATA_ARCHITECT_IMPLEMENTATION_DECISION_20261118.md), [WTI-A02](BLOOM_WTI_A02_EXERCISE_PROGRESSION_20261127_ARCHITECT_CODEX_HANDOFF.md), NEXT_ACTIONS, BACKLOG, shared/nutrient-source-snapshot.ts (ff448a89), server/food-catalog.ts (80db5d59), shared/scientific-contracts.ts (a4d5f5ed), shared/experience.ts (a59d4548). Static scoped review, not exhaustive runtime inventory. Reinspect HEAD when selected; map existing source registry, supplement catalogue, research/consent/release and current band consumers before writing code. Existing generic-usda-composition snapshot v1 is immutable; extend compatibly, not reinterpret historical bytes. Existing food-catalog lookup/household logic, scientific claimKind and evidence admission, private source ownership and workout source/comparability remain authoritative. Do not overload scientific claimKind with catalogue moderation status. Reuse durable nonpersonal release/withdrawal policy; independent research/model training permission remains separate. No automatic scope expansion into clinical advice. Current named band inventory support is independent; no restart or forced product identity/force estimate for manual logging.

### Claim model and preferred selection
Logical contract (names/schema illustrative; reuse actual infrastructure): canonical entity + source-native ID/variant/version/market + property + typed value/native unit + normalized unit if exact conversion + basis/conditions/method + precision/uncertainty + evidence locator/hash + source version/rights + revision/admission state. Product identity must distinguish formulation, package, geography and effective date where material; barcode alone does not prove identical product/version. Store evidence links and dependency lineage; don't redistribute restricted originals. Unknown/zero, manufacturer declaration, label transcription, independent measurement and derived computation are distinct. Multiple applicable claims can coexist; compare only compatible scope and units. Lifecycle states owner specified; keep preferred as a reversible projection of eligible claims, not blanket certification. No deletion of historical facts just because preference changes; respect legal deletion/rights requirements and withdrawal tombstones across restores/rollback.

Deterministic first version: hard eligibility checks (identity, rights, privacy, current applicability, domain risk, valid units/evidence) precede ranking. Assess claim-level evidence/method authority, original vs copy, independence, uncertainty and verified accuracy. Collapse correlated/copy clusters before corroboration; don't count AI transcription as a source or repeated labels as independent experiments. Keep quality separate from search relevance and popularity. Do not force a winner when material eligible conflict remains unresolved; return disputed/unknown or a clearly qualified value appropriate to risk. Manufacturer evidence is authoritative for declared specs, not proof of measured performance or universal clinical safety. No universal confidence percentage without calibration. Version deterministic rules and preserve reason codes, decision references and replayability; private contributor identity not exposed. Domain reliability uses independent adjudications with uncertainty/small-sample protection, not a feedback loop from preferred claims or contribution counts. New contributor with strong evidence can qualify immediately. No scores/leaderboards or gamified truth voting required.

### Resistance bands
Exact manufacturer/model/product line/construction/geometry, source version, force unit, unloaded reference length, elongation definition/conditions and test method/uncertainty when available; distinguish declared range from measured points, single strand vs loop/configuration, wear/temperature and loading/unloading where material. Force is not mass; no pounds-force to dumbbell equivalence, universal color scale, or unverified force curves. Preserve raw points and valid range; no extrapolation or unsupported interpolation, or training equivalence. Connect only verified exact product/variant and configuration to current WTI inventory/comparability, preserve private manual named band identity and previous actual records. No mandatory force data to log band exercises. Research measurements require rights and method review. No inferred physiological load or individual injury claims.

### Contribution and trust boundaries
Private create/edit/save works independently. Explicit voluntary separate contribution preview of minimal eligible product facts/evidence; no auto-submission, bundled research consent, training or external AI permission. Server-side allowlist/redaction and quarantine; strip EXIF/metadata, detect visible names, addresses, faces, receipts, health data or other unrelated content; user preview and fail closed when sanitization uncertain. No public image/document access until rights/privacy/security cleared. Upload validation, size limits, safe decoding, malware/content checks, authorization, idempotency, rate limits, audit/moderation and anti-Sybil/dependency checks. Treat OCR/LLM and submitted documents as untrusted candidates, validate and confirm extraction; deterministic manual route available without paid AI. No unapproved external transfer. Preserve independent consent epochs and deletion policies; no user/account identifier in public release, no linkage to activity history. Contributor reliability may use purpose-limited protected internal records; avoid public personal profile and leakage. High-risk allergens, contraindications, dose/safety, scientific/clinical claims: stricter applicable domain gates, abstain on conflict; user contributions cannot certify medical truth or allergy safety. Corrections generate new revisions, invalidate dependent current projections/search caches, keep old logged snapshot immutable and offer explicit preview/confirm recalculation where safe; never rewrite historic workouts, nutrient values or personal records in background.

## C. Incremental retained work, not a second queue
Suggested order only when selected under NEXT_ACTIONS. Crosswalk stable CKDQ-01 child labels against canonical IDs before creating backlog items; no duplicate registries or engines.
- CKDQ-A: scoped source/identity/version/rights inventory and one independently useful deterministic provenance/quality/preferred-selection slice in existing catalogue; manual source trace and conflicts; no platform build.
- CKDQ-B: one bounded resistance band product factual specification slice with qualified sources, exact conditions and inventory linkage; no force conversion or mandatory lookup; acquire rights-qualified data only when selected, no scraping/paid vendor.
- CKDQ-C: one existing food or supplement private-correction-to-voluntary-contribution journey, minimal sanitized payload, validation, receipts, moderation/withdrawal and safe historical snapshot behavior; existing premium first-pass UI/structural containment rules. No public social platform or bulk data exposure.
- CKDQ-D: extend proven shared capability to remaining owner-listed domains using domain adapters/eligibility rules, not separate truth engines; reuse scientific candidate intake unchanged.
- CKDQ-E: evaluate advanced Bayesian/statistical methods only after deterministic baseline, independent labelled ground truth, held-out source families, conflict/copy/cold-start/adversarial and calibration evaluation. No auto-admission or model training from contributions.
Recommended classification: retained future cross-domain infrastructure (P1/P2 quality/science support and P3 consumer slices when eligible; existing P0 safety defects follow existing policy). No new priority overrides; complete selected fitness/Quick Log and existing scoped release conditions without interruption. No authorization for public contribution release, new spend, paid AI, deployment or clinical/rights/privacy gate bypass. If dependency blocked continue existing eligible work.

## D. Acceptance targets (not executed)
T01 distinct variants/versions/units/conditions; unknown not zero; original source preserved.
T02 repeated copied claims do not increase independent corroboration; credible new contributor outranks popular weak claim.
T03 deterministic replay, reason codes, conflict/no eligible result, preferred update, withdrawal persists across rollback.
T04 manufacturer rating vs measured force; no color/brand/mass equivalence, missing force still allows manual band logging.
T05 immediate private edit; no contribution without explicit opt-in; account isolation, sanitized preview, metadata/PII and malicious upload negatives, revoked consent and external provider disabled.
T06 high-risk allergens/safety/scientific gates withstand coordinated/fabricated submissions; independent source checks.
T07 historical nutrient/equipment snapshots byte-compatible; explicit recalculation preview, confirmation, audit/correction; no silent rewrite.
T08 usefulness with one/no contributors and no paid AI; manual and deterministic source workflows.
T09 rights-qualified nonpersonal release restore, withdrawal and cache invalidation; no private source/identifier leakage.
T10 focused functional and actual rendered first-pass UX/STRUCT-01..04 checks when selected; no per-feature specialist gate. Independent verification, rights/security/science and public release authority remain separate.

## E. Routing
This is retained owner scope in the existing authoritative backlog; NEXT_ACTIONS remains sole active selector. Codex must reconcile existing implementation and exact current source paths before each selected increment. No new community platform, research dataset acquisition or immediate implementation implied. No runtime tests performed for this architecture review.

## F. Owner-endorsed design examples and additional retained scope — December 3
The owner supplied the expanded CKDQ proposal and two illustrative screenshots and indicated that they like these suggestions. Retain the following as design direction within CKDQ-01, not separate tasks, final numerical policy, source licensing approval or production acceptance. Existing sections A–E and all eligibility/privacy/science holds remain controlling.

### F1. Field-level deterministic ranking prototype
Preserve the proposed initial configurable weights as a baseline experiment, not a calibrated probability or production admission threshold:

| Factor | Illustrative weight |
|---|---:|
| Source authority | 25% |
| Supporting evidence | 25% |
| Product identity certainty | 15% |
| Independent corroboration | 15% |
| Measurement and unit validity | 10% |
| Currency and version relevance | 5% |
| Contributor reliability | 5% |

For eligible claims only, a weighted index may rank candidates within the same applicable property/context. Define and version factor rubrics and missing-factor handling before use; do not silently normalize unknowns to certainty. Identity, rights, privacy, method/unit incompatibility, material contradiction and stricter domain rules can disqualify a candidate regardless of score. Prevent double counting related evidence and authority. Validate separately by domain against independently adjudicated ground truth, including source-family holdouts, cold start, adversarial copies and conflicts. No invented thresholds or user-facing universal confidence percentages. Keep factual quality, completeness, popularity, personal relevance, search relevance, subjective recipe ratings and scientific eligibility separate. Usage/reporting can prioritize investigation, never establish truth. The proposed interactive quality simulator is an explanatory/internal evaluation concept, not a required consumer feature.

### F2. Consumer provenance and correction experience
Owner liked the illustrated food product detail showing product image/title, concise provenance indicator, serving basis, prominent calories/protein/carbs/fat, a Data sources section (original label, matching label submissions, incomplete micronutrients) and Update label / Report issue actions. Retain this visual pattern for existing catalogue/product details across appropriate domains, subject to first-pass and structural-containment standards. Default view: product identity, applicable serving/unit, actual eligible values, concise source-specific status, one primary task action; supporting source details and correction actions in a coherent secondary region or disclosure. No extra full-height dashboard or duplicate product screen. Product image only with rights and correct identity; supplied screenshot is a visual reference, not production art or verified data. Its illustrative displayed nutrition does not match the photographed label; never import those numbers or present them as confirmed. Label-confirmed means specific displayed values and exact product/version actually match the verified label, not all nutrients verified or laboratory-confirmed. Matching submissions may corroborate transcription/current packaging, not independently measure nutritional composition. Show incomplete micronutrients as unknown, never zeros or silently inferred branded values. Status is claim-scoped; avoid a blanket green badge implying all facts/allergens are certified. Source detail may explain manufacturer-reported, independently measured, label-confirmed, estimated or disputed in human language.

Update label opens existing private correction/capture path; report issue submits a candidate investigation signal with the relevant entity/property/version, without automatic overwrite. Explicitly separate Save to private records from optional shared submission, confirm sanitized public payload and source rights, and return truthful submission/review status. A subsequent eligible user can benefit from an admitted revision; no requirement to contribute. Material historical error offers user-controlled preview/recalculate/confirm where safe; no silent changes.

### F3. Lifecycle semantics
Preserve the owner's illustrated Submitted (new contribution), Provisional (basic validation, limited evidence), Corroborated (compatible independent evidence), Preferred (best eligible current value), Disputed (material conflict), Deprecated (known incorrect or no longer usable), plus explicit Superseded (replaced by version/revision) and Rejected (fails admission). Preferred is a reversible projection, not a mandatory sequential state or permanent truth; valid direct evidence may qualify without arbitrary voting/corroboration counts, and new evidence can reopen a dispute. Separate evidence/admission status from current selection and historical applicability where existing schemas permit. Exclude ineligible/deprecated claims from ordinary searches/new recommendations promptly; no gradual continued use of known false or unsafe facts. Preserve lawful historical provenance and snapshots, withdrawal/retraction overlay across rollback; retain legitimate old formulations for their applicable time rather than calling them false. The screenshot lifecycle dots are illustrative, not mandatory colours; use semantic text/noncolour indicators.

### F4. Candidate source discovery and additional domains
Preserve the supplied research leads for future rights/method verification when CKDQ-B is selected: Resistance Band Database / hypertrophyprotocol.com multi-brand discovery; TheraBand research measurements at multiple elongation levels; reported 141-band multi-brand experiment (Rogue, EliteFTS, RubberBanditz, Power Systems); TheraBand CLX mechanical evaluation including force, elongation, speed and configuration; official manufacturer specifications. These are unverified candidate leads from the supplied proposal, not admitted datasets, confirmed study identities or redistribution permission. Retrieve original papers/DOIs/versions, verify exact methods, band identity and conditions, data rights and compatibility, then record source-native claims. Preserve force/elongation interactive profile concept for verified data only; no illustrative curve in consumer product use, no extrapolation or assumed mass equivalence. Distinguish measured point from supported interpolation and explicitly disclose range/conditions. No paid data or automated scraping authorization.

Also retain regional availability/discontinued status (market/time/source scoped), supplement NPN/UPC and ingredient forms, original recipes/yield/preparation, restaurant menu variants and household package-specific conversions within existing domain adapters. Exercise terminology corrections do not authorize anatomy/biomechanical mapping changes. Open Food Facts is a candidate example/source: verify ODbL obligations, image-specific rights and database combination/redistribution constraints before import; no automatic ingestion. Wikidata/OpenStreetMap/search ranking/truth-discovery ideas are design analogies, not permission to copy data or implement PageRank as factual truth.

### F5. Automated maintenance and evaluation
Retain authorized source refresh and research-agent discovery as a later bounded maintenance capability, with version/change detection, expiry/current applicability, source rights, human/independent review appropriate to domain and withdrawal propagation. OCR/optional vision or LLM extraction creates candidates only; deterministic unit arithmetic/plausibility, exact identity, hash/lineage and validation remain authoritative. External processing requires separate authorization and minimized payload; manual path works without paid AI. Contributor reliability internal/domain-specific, independent adjudication, no public leaderboard; illustrative category scores are not actual user ratings. Preserve separately consented collective scientific learning under existing research contracts, not CKDQ public contribution consent.

Additional acceptance cases: label photo and displayed numbers match exact identity/basis; incomplete coverage stays unknown; copied label images do not become independent lab tests; popularity cannot promote a claim; deterministic weights are versioned and gated; a material conflict blocks unsafe preference despite high ranking; discontinued/old formulation kept historically without active misselection; private correction and shared report independently authorized; automated refresh detects changes without rewriting history; verified curve respects measurement domain. Apply normal rendered UX QA when selected. No new active priority, no immediate acquisition or deployment.

## G. Standing catalogue-first acquisition and selection principle — December 4
**Owner direction:** "This should be consistent across everything (ie exercises, equipment, supplements, foods, etc). We should get comprehensive databases and they should be prioritized in the selection process. If something is missing that’s when the community driven options are valuable to help build out our own db."

Binding cross-domain product requirement under CKDQ-01 and CPSL-01, extending the [STI-R1 catalogue-first amendment](BLOOM_STI_R1_COMPREHENSIVE_SUPPLEMENT_CATALOGUE_DISCOVERY_20261204.md). Do not build an empty catalogue and rely on future users to populate it. Acquire the broadest useful rights-qualified authoritative existing datasets, manufacturer specifications and eligible evidence first; community contributions complement coverage, add missing entities/versions/fields and correct errors. No assumption that imported data is automatically true, compatible, reviewed or redistributable. A strong original community contribution can outrank weak imported evidence under existing claim-level quality/admission rules; catalogue-first is a capture/discovery priority, not a fixed source-authority ranking.

### Acquisition scope and reuse
For each eligible domain inventory actual HEAD, existing canonical source IDs, data coverage, current search/selection behavior and known missingness. Identify comprehensive source candidates, review exact data/media reuse rights, scope, version, method/quality, cost, market/language and refresh terms. Prefer authorized bulk releases and reproducible compact server-side local indexes where useful/feasible, retain official live lookup/verification and explicit provider-outage/freshness behavior. Record release/hash/parser, coverage/count distinctions (entities vs variants vs historical versions vs eligible current records), rejected/unmapped values, source provenance and correction/withdrawal overlays. Reuse current source registry, existing catalogue adapters/storage/search and canonical identity; no duplicate catalogue engine or parallel registry. Do not hardcode dataset coverage claims, acquire paid or rights-uncleared assets, bulk scrape restricted sources, or invent universal databases where no comprehensive qualified dataset exists.

- Foods: existing USDA/FNDDS/FDC and qualified Canadian CNF, branded labels/barcodes, household measures, regional formulations, ingredients and nutrient composition; distinguish generic composition from exact branded product and label coverage. Existing food/recipe/nutrient calculators remain canonical.
- Supplements: existing NIH DSLD and planned qualified LNHPD/NPN, ingredients/forms and branded formulations, historical labels; follow STI-R1 and its December 4 amendment.
- Exercises: expand existing canonical exercise identity/terminology/variation catalogue from rights-qualified sources; preserve existing 553 staged identities, review boundaries, protected 44 anatomy paths and mapping dispositions; broader factual naming/discovery is not approval of muscle, biomechanics, safety or clinical associations. No duplicate exercise catalogue or automatic staging promotion.
- Equipment: existing type taxonomy and inventory first, then actual manufacturer/model/version specifications, weights/increments, attachments/compatibility, machine settings and band force conditions where verified. No universal equipment database presumed, no invented stock/ownership/resistance, no colour-based force inference or mass equivalence. Keep general equipment type selection available where model unknown; catalogue product identity does not establish owned inventory.
- Recipes, restaurant items, household/package portions, product availability, biological/laboratory terminology, microorganisms, genetics, molecules, wearable measurement metadata and other eligible catalogue-backed domains: same acquisition and selection principle, source-specific conditions and applicable review/rights/privacy gates. Scientific candidate intake remains distinct from consumer factual catalogue admission.

### Mandatory selection hierarchy
Default to search/browse/scan or relevant recent/favourite/saved canonical items rather than blank manual forms. Resolve exact identifiers and applicable variants first, then rank eligible results using query relevance, source applicability and personal preferences/compatibility separately from factual quality. Exact identity and genuine safety exclusions cannot be overridden by popularity. Keep other valid choices discoverable; don't hide valid options solely because history/preferences differ. Existing account-owned custom entries can be reused immediately when explicitly selected, even before shared admission; do not silently replace them with merely similar public items. Select an existing record and confirm the actual personal amount/configuration/event via current canonical writer; no write on search/selection, no inferred ownership/consumption/completion. Search outage and no match distinct; allow manual entry/label scan/custom description without mandatory search or contribution, preserve query/barcode and unknown fields. If an entity or field is absent, stale or wrong, offer context-specific Add missing item / Update label / Report issue via existing private correction and separate opt-in CKDQ candidate submission. Validate identity, rights, privacy, evidence, independent lineage and risk before shared admission. No auto-public sharing, health/research/training consent, popularity-based truth, synthetic consumer catalogue entries, or AI-fabricated facts.

### Execution and acceptance
Apply catalogue-first to relevant selected UI work with available eligible data now; progressively qualify/acquire broader datasets and integrate independently useful domain slices through existing BACKLOG and NEXT_ACTIONS. Retain source acquisition/index/refresh, coverage gaps, entity resolution and contribution workflows under CKDQ/CPSL and existing domain contracts (WTI/EPG, STI-R1, CNF/FDC/food, recipes, etc.), reconcile canonical IDs when selected. No additional engine, queue, blanket dependency or interruption of current selected work; do not turn full catalogue acquisition into a release prerequisite. Existing first-pass UI and STRUCT-01..04 rules apply.
Acceptance additions: CAT-01 existing qualified search/browse/recent choices are primary on new entries; CAT-02 exact variant/market/source and compatible identity preserved, ranking distinct from truth; CAT-03 rights-qualified dataset coverage/import/refresh/outage/withdrawal demonstrated, no artificial catalogue counts; CAT-04 missing item/private custom and correction remain useful without contribution, separate explicit shared candidate flow; CAT-05 historical snapshots and actual confirmation remain unchanged, no fabricated data or promoted unreviewed science; CAT-06 real qualified representative entries demonstrated across selected domain, synthetic fixtures isolated, measure coverage/recognition and reduced manual entry against existing CPSL targets. All are specified not tested. No new deployment/clinical/rights authority or paid APIs.

## H. Peptide identity and community lot-level analytical evidence — December 4
Owner requests peptide brand/product selection, voluntary certificate of analysis (COA) uploads, shared independent test evidence for matching lots, and flags for differing test results on the same lot. Retain under CKDQ-01 as a high-risk factual evidence domain, not a peptide marketplace, recommendation, dosing, preparation, sourcing or treatment feature. Existing STI-R1 distinguishes analytical lot certificates from labels, regulatory records and reviewed science; shared supplement intake already has formulation/batch concepts per STI-R1. Scoped review of NEXT_ACTIONS, STI-R1, shared/products.ts and CKDQ does not establish a dedicated peptide catalogue or lot evidence workflow. Reinspect current implementation and reconcile medication/pharmacy, scientific, privacy, regulatory and product contracts when selected; do not classify all peptides as supplements or duplicate identity stores.

Catalogue-first identity: distinguish canonical peptide/substance, exact formulation/strength as declared, manufacturer/brand versus distributor, market/regulatory status, package and raw lot/batch identifier. Preserve lot identifier as printed (including leading zeros), source/date/expiry where supplied, identity certainty and verified linkage. Lot numbers alone are not globally unique; require exact product/manufacturer/formulation and applicable batch scope, avoid fuzzy merges or assuming different brands share a manufacturing lot. Unknown or ambiguous lot remains unmatched. For unapproved/research-only products retain neutral factual identity and applicable regulatory warnings; no purchase links, supplier rankings, endorsements, use instructions or claims of suitability. Separate approved medicinal products and research-only/unapproved products; check applicable jurisdiction and qualified regulator sources before exposure.

Evidence workflow: user selects exact existing product and lot or adds missing factual identity privately, can voluntarily submit manufacturer COA or independently commissioned analytical report. Use existing CKDQ upload quarantine, authorization, rights, redaction, safe parsing, document hash and explicit sanitized sharing preview; remove personal identifiers, order/payment information, addresses, contact details, metadata and unrelated health data. Store protected original only under applicable retention/rights controls; shared projection contains eligible minimal factual evidence, no contributor health history or proof of personal use. OCR/AI extraction candidate only; confirm against original document and validate. Manufacturer-supplied certificate, reseller copy, lab-issued report, independently authenticated report and independently collected sample are distinct. Verify issuing lab/report identifier, authenticity through authorized issuer channel when possible, date, method, sample identity/chain of custody, lot linkage, analyte, reported result/unit/basis, limits/uncertainty and scope where reported. Missing remains unknown. Multiple copies of one report or multiple reports derived from same sample do not establish independent corroboration. Do not imply accreditation alone authenticates sample or result.

Compare like-for-like analytical claims only: identity, measured content, purity and other specifically tested properties remain distinct; preserve method, basis, sample, uncertainty and limits. Flag material same-lot discrepancies with qualified reason (incompatible methods, uncertain linkage, different samples, or unexplained compatible-result disagreement); don't average away conflicts, assert counterfeit/contamination from disagreement alone, or infer entire lot properties from one vial. Display source-specific results and current dispute/withdrawal state, not a green safe-to-use badge or composite product safety score. A COA or matching tests cannot establish sterility, absence of untested contaminants, safety, effectiveness, legal approval, or fitness of any individual's vial. Do not extrapolate purity to sterility or clinical suitability. High-risk evidence requires appropriate independent scientific, legal, privacy and security admission before shared consumer exposure; report known qualified safety/recall information via existing safety authority. Provide optional privacy-preserving followed-lot update preference for material evidence changes only if authorized under existing notification/attention controls; no exposure inference, public ownership list, automatic consumption/adherence or medical recommendations. No automatic claims of safety from lack of reports.

Retained increment: generic lot-level evidence capability reusable for eligible supplements and other products, with peptide-specific regulatory/clinical gates; one bounded identity/report intake and comparison slice when selected, not new database/engine or public launch. Tests: same lot different manufacturer/variant not merged; duplicate COAs not independent; genuine independent samples distinguished; compatible conflicting reports flagged, incompatible methods not falsely compared; spoofed/unverified report and uncertain lot withheld; redaction/rights/consent/account isolation, withdrawal and historical snapshots preserved; no safe-use inference or purchasing facilitation; no paid service dependency. Current queue/release conditions unchanged. No dataset acquisition, lab verification, code or clinical review performed by this amendment.

## I. Owner clarification — automated ordinary catalogue truth discovery (2026-12-07)
Owner: “There should be no independent approval of anything. It’s all supposed to be based on GasBuddy and user usage to determine validity etc.” Owner subsequently agreed to the explicit clarification that ordinary factual catalogue contributions do not require a human approver or independent moderator sign-off. This controls routine factual catalogue contribution and preferred-record selection across eligible supplement, food, equipment, exercise and other CKDQ domains; not a scientific/clinical/research or release authorization.

- **Low-friction ordinary contribution:** show “Does your label match?” / Matches / Report difference within exact product/variant context, with explicit facts, source and optional sharing. Allow field-specific confirmation, missing factual information, new identity/version and correction. Private correction remains immediately usable without shared contribution. A confirmation is an affirmative claim about the visible applicable facts, not blanket certification, a consumption event or consent to share health history. No subjective experiences, reviews, ratings or public discussion platform in this supplement design.
- **Automated rather than approval-based:** submission triggers deterministic eligibility, identity, version, unit/method, source rights, privacy/security, evidence-lineage, conflict and abuse checks; eligible claim-level ranking and reversible preferred selection occur automatically. No mandatory independent person, moderator queue, approval button or per-contribution sign-off for ordinary eligible factual records. A strong qualified original source can become preferred immediately without arbitrary confirmation counts; weak, conflicting, unsafe or unsupported facts remain qualified/provisional/disputed/withheld as appropriate. Unresolved material conflict may yield no preferred value. Submitted, provisional, corroborated, preferred, disputed, superseded, deprecated, rejected and withdrawal are information/lifecycle states, not human approval stages. Automated validation must not be equated with true laboratory measurement or regulatory linkage. Preserve transparent reasons, revisions, rollback, withdrawal, abuse/security and privacy/rights gates. References to moderation/adjudication/independent review in A–H must not introduce an ordinary catalogue manual approval queue; independent corroboration, evaluation against independently established ground truth, qualified high-risk evidence and lawful release remain distinct from individual approval.
- **Usage informs quality, not popularity-as-truth:** authorized nonpersonal usage patterns, selection/reuse and correction signals can improve relevance, identify stale/high-demand records and prioritize verification; explicit current-package confirmation and qualified original evidence are distinct factual signals. Do not infer that logging confirms a formulation, actual contents, safety or efficacy. Do not transfer raw personal intake/activity, account identifiers, health context or research/training data into shared knowledge. Respect independent consent/purpose boundaries, minimize/aggregate eligible signals, protect against small-group leakage, duplicates, repeated self-confirmation, dependent evidence, commercial manipulation and Sybils. Contributor reliability is domain-specific and grounded in independently checkable historical accuracy, not selection counts or circular agreement with the algorithm. No invented confidence thresholds, universal scores or public contributor ranking. Existing F1 weights remain experimental; validate and version rules before production use.
- **Preserve hard boundaries:** catalogue-first, canonical stores/engines, optional private fallback, immutable historical snapshots, explicit recalculation, source rights, applicable scientific/clinical and high-risk allergen/analytical evidence admission (including H), data privacy/security and public release restrictions remain. Automated ordinary factual handling does not authorize medical/safety claims, unqualified clinical evidence, publication of private data or unauthorized provider/storage/deployment. Apply only within NEXT_ACTIONS-selected work; no new queue, task interruption, gate or status upgrade. Design simulation is not implementation evidence.

## Consumer search: one result per established food identity — Dec 9 clarification
For generic foods, project one ordinary selectable result per established canonical edible food/preparation identity, not one per source database. Example: equivalent USDA/CNF raw asparagus source records contribute to a single “Asparagus, raw” result; boiled, roasted, canned, frozen and materially distinct preparations remain separate only where supported by actual catalogue entries. Preserve aliases, exact native IDs/release, compatible basis and field-level evidence; do not average incompatible claims or silently combine raw/cooked, fortified/unfortified, branded/generic or different formulations. Select a deterministic qualified preferred composition or compatible field-level additions with per-field provenance, coherent basis and material conflict/coverage disclosure; source records accessible on detail, not mandatory source selection. Where identity unresolved, keep candidate identities separate, use meaningful distinctions or explicit uncertainty; no fuzzy merge merely to reduce clutter. Exact branded product/market/formulation and supplement label remain distinct. Saved/recent items refer to stable canonical identity with applicable current or historical source snapshot as appropriate. Preserve historic intake values; new source preference applies prospectively. Search relevance, identity and factual quality separate. Implement in existing food catalogue/ProductService/search projection, no second catalogue, no new queue. Current shared/product-search.ts rankProducts deduplicates source+ID only; cross-source canonical grouping not established by that function. Verify actual cross-source results when integrating CNF/FDC or relevant catalogue slice: equivalent raw food one result, different preparation separate, unresolved candidate not falsely merged, conflict/unknown not silently filled, source detail and selected portion preserved, historical intake unchanged, bounded search latency. No new startup instructions or production activation.
