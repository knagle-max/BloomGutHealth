# Bloom — consolidated Wave 1 R3 design handoff

**Today • My Biology • Athlete Home** · December 7, 2026

Start with `CODEX-HANDOFF.md` for scope, actual component mappings, exact decisions, constraints and acceptance cases. `REVIEW.html` links the latest comparison boards, all 284 PNGs, connected views, and original interactive references. Each prototype uses synthetic data. Open HTML with its sibling assets folder (or use the self-contained Athlete file). `everyday/index.html?screen=today&theme=light`, `everyday/index.html?screen=biology&theme=dark`, `athlete/index.html?theme=dark&state=planned`.

## Reproduction

1. Extract the archive. Read repository AGENTS.md and NEXT_ACTIONS.md first. No independent implementation queue or release authority. Baseline `5b0406ff24dfc13723cee5e12de693003398e0c6`.
2. On an authorized repository checkout, `python athlete/import-anatomy.py /path/to/BloomGutHealth` verifies and copies all four exact canonical original assets from the checkout into the prototype only, then enables the artwork. If a source mismatch occurs, do not substitute; use the pinned commit or reconcile with the Architect. The delivered local screenshots show the explicit fallback; **mount and inspect actual artwork before visual sign-off**. Companion exact-art viewer: https://chatgpt.com/space/page_8be8eedbceb081919fe1ea116c96d1aa.
3. In a Python environment with Playwright and Chromium (scripts default `/usr/bin/chromium`), run `python everyday/render.py` and `python everyday/verify-interactions.py`; `python athlete/render-r3.py light 390` etc for light/dark × 320/390/768/1440. The Athlete runner regenerates its standalone HTML and screenshots. Run in the design folder only. Do not commit regenerated evidence as application code. Use ordinary actual-app QA for implementation.
4. `QA-SUMMARY.json` plus underlying receipts and `ASSET-MANIFEST.json` document the reference verification and limits. `approved-source-archives` preserves original asset deliveries, manifests, approval records and EMP/canonical anatomy staging handoffs. Do not replace runtime BVA artwork by regenerating it or treat an old candidate README as superseding the exact approval record.

## Delivery status

The layout and connected design references are finalized for Codex. Today and My Biology provisional visual benchmarks accepted; Athlete R3 composition finalized, canonical artwork actual mounted render pending. Asset checks and prototype checks are not production implementation or release acceptance. BVA-0035 rev2 and shared-shell report management proposal remain tracked. No production code, active queue, clinical or deployment status changes authorized by this handoff. Food Journal and Explore remain queued for future design.
