# Athlete Connected R7 — repository-native reference

Read [Codex handoff](../../../../docs/agent-handoffs/BLOOM_ATHLETE_CONNECTED_R7_CODEX_HANDOFF_20261208.md), AGENTS.md and NEXT_ACTIONS.md. The exact native reference is already in this checkout; no Library mount or owner relay required.

Open `index.html` directly from your checked-out repository. For all four themes use `?mode=athlete&theme=dark`, `?mode=athlete&theme=light`, `?mode=everyday&theme=dark`, or `?mode=everyday&theme=light`. Optional screen parameter: training, routine, active, review, saved, exercises, detail, alternatives, equipment, setup, weights, barbell, bands, muscles, muscle, symptoms, recovery, checkin, fuel, hydration, intake, history, quick.

`index.html` embeds all six original anatomy sources and exact baseline/symptom selection paths. `index-tested-local.html` is the exact browser-tested fallback (text-only anatomy). Both use synthetic local state only. Native browser render not run in the design container; see QA.json and ANATOMY-SOURCES.json. `verify_reference.py` verifies native source bytes/paths against checkout. Run it from anywhere in the repository. It is a reproducible integrity check, not a production QA or science review.

For a unified reference collection, restore existing exact R4 into /tmp/bloom-design-r7 using:
```sh
python3 design/bloom/combined/r4-20261208/restore.py /tmp/bloom-design-r7
mkdir -p /tmp/bloom-design-r7/reference/athlete-connected
cp design/bloom/athlete-connected/r7-20261208/index.html /tmp/bloom-design-r7/reference/athlete-connected/index.html
```
Open /tmp/bloom-design-r7/reference/index.html for settled R4 pages and /tmp/bloom-design-r7/reference/athlete-connected/index.html?collection=1 for R7 with global links to the other references. Standalone global destinations are informational outside the reference. R4 original archive/HTML are untouched. R7 native direct repo file is authoritative for exact original anatomy. No alternate queue, approval gate, production changes or release permission.
