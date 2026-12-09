# ACQ-0002 — Partial USDA FDC acquisition, 2026-12-08
User supplied 14 CSV uploads, 12 unique types, 80,962 rows. Duplicate portion and protein-factor uploads byte-identical. Exact release unknown; do not assume October 2026 or a Foundation-only dataset. No food.csv or food_nutrient.csv; deferred to Codex per owner upload-size constraint.
## Actual inspection
Table, rows, SHA256:
acquisition_samples 8391 a3399af35b9e17036c6e67e60e4609ada51c51ee6600d24bc8a25a778b9e6dea
food_category 28 a8e05c18cf010d44303f2a02765637a21f9ad621f90b4f811ab4a4a436cfedd9
food_nutrient_conversion_factor 871 32dacc002d5ee3e56919576f9374e1d7aa9db8d8629ce8308c83cd8d71e8f415
food_nutrient_derivation 80 5b6d38163f2dcf1e808181405e1e96dc20a1deaaa74ce915737745f1ccce6673
food_nutrient_source 10 9b0a3f8bd746d8cf7428253442c91190d45479de448ce160cd9ff3af0a1ae302
food_portion 47446 378fea2f2f70801c6710119fdb3c7de47f5a57db636db972a661dda23988d780
food_protein_conversion_factor 419 689a757fee90b21217ee0b63154ffc3e372d0da1c3f65f4b79a7b6d8f7829666
foundation_food 424 4c4296ee78ee9a2f17aca1b0b89e8fc0ceb1a8b9e75fa72176af90d4da4367ef
input_food 18584 2e68464360adf1a4de7f5ca3cd0e8ff8f849f9498581f2e0a448457a076e8a09
measure_unit 123 62cde43ede7257a7748bb03d1b62f6905fab3ee0014efd41c9a040ac404da4d6
nutrient 477 226ba937d1a73e8c87bd7fdcdd577524699bef4025c9232ee474b7d3083498ff
sample_food 4109 6617d0e20e00c2959dbc1a94fd458e1f3a7337fd1cb7cc1992265809db0aadee
No duplicate or missing candidate keys or malformed row widths. Candidate keys id except foundation_food/sample_food fdc_id, protein factor food_nutrient_conversion_factor_id, acquisition_samples composite sample/acquisition FDC IDs. All nonblank portion measure_unit_id, protein conversion factor FK and acquisition sample-food FK resolved. All 21 existing FNDDS nutrient IDs present in nutrient table. No food-level FK or composition validation possible. 
## Integration
Download coherent official archive https://fdc.nal.usda.gov/download-datasets/ ; hash original and compare members against above. Do not mix releases or assume all supplied portions/input foods belong to Foundation. Obtain missing core tables and any additional archive members; validate full FK and data types. Preserve native IDs, measurement units, derivation, LOQ, source versions, sample context and unknowns; no numeric reliability score or inferred source crosswalk. Protein factor is nitrogen-to-protein factor, not intake. Existing canonical nutrient snapshots and catalogue remain authoritative. USDA CC0 documented at https://fdc.nal.usda.gov/api-guide/ ; supplied release identity still unverified. No runtime admission, application change, deployment or scientific approval. Full package FDC-partial-acquisition.zip in database specialist conversation contains original unique CSV bytes, manifest, schema, samples, validation and candidate nutrient identity mapping. Package bytes not transferred to GitHub. Architect reconcile into existing ACQ-0002/0001 register; no alternate queue.