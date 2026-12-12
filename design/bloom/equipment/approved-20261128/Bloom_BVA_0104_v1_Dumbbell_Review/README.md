# Bloom BVA-0104 v1 — fixed and plate-loaded dumbbells
Owner visual review pending. Original unbranded SVG design; no new canonical IDs.

## Reference and geometry
Fixed rubber hex: Rogue Canada https://www.roguecanada.ca/rogue-dumbbells (25 mm grip up to 10 lb, 35 mm for 12.5 lb and above). Head dimensions are illustrative estimates, not manufacturer measurements; verify against actual equipment before claiming calibrated profiles. Nine sample weight classes: 5, 10, 15, 20, 30, 40, 50, 75, 100 lb; not a complete inventory or a unit-conversion rule.
Standard: York https://yorkbarbell.com/product/chrome-14-spin-lock-dumbbell-handle/ (14 inch handle, 24 mm grip, standard plates, threaded collars); axial divisions and collar shape representative. Olympic: https://www.roguefitness.com/rogue-db-15-loadable-dumbbell (28.5 mm grip, Olympic loadable hardware; compact axial geometry is illustrative and not a DB-15 replica).

## Composition contract
600×450 transparent stage; axis y=225; stops/ends in assets.json. 1.35 stage units per representative mm. Reuse approved BVA-0103 v2.3 strict side profiles at scale 2.7 (original stage scale 0.5); x-mirror on left, unique SVG IDs per instance, descending mass outward from stops, collars at final stack edge. Embedded source dependency is a reference snapshot, not a duplicate canonical registration. Empty handle artwork omits removable collars; loaded example collars are embedded for QA only. For runtime use independent collar primitives matching the hardware (manifests/collars.json). Actual inventory and verified dimensions govern fit; image bounds are not certification. Fixed heads are not independently removable. No baked weight text. Display actual per-bell mass, and only an explicitly labeled pair total when appropriate. Loaded fixture captions state added plate mass, excluding handle/collars because actual mass unknown. Do not infer fixed dumbbell weight or handle mass from geometry. Numeric logging remains available. Selectorized adjustable dumbbells deferred pending scope approval.

## QA and status
15 SVGs rendered plus 2 separate collar primitives; all 17 SVGs parsed; four load fixtures satisfy illustrative sleeve boundaries. Review board visually inspected. No browser/mobile interaction, four-theme, zoom, real-device or assistive-technology testing. Architect compatibility validation, owner visual approval and separately authorized Codex integration pending. No registry or repository edits.

## Build
Run python build.py (requires cairosvg and Pillow) using bundled approved-plate-dependency. See manifests/assets.json and SHA256.json.
