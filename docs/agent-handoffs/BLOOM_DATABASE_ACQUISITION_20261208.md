# Database specialist handoff — 2026-12-08
Status: Received / partial acquisition readiness; not source admission or execution queue. Existing register ACQ IDs retained. No runtime changes.

## Evidence obtained
Read AGENTS.md, PROJECT_COORDINATION.md, docs/architecture/BLOOM_DATA_ACQ_A01_PROGRESSIVE_INTEGRATION_20261208.md, opening of generated INVENTORY and register, server/data/README.md, server/data/fndds-manifest.json and actual shared/data/planning-foods.json on enhance/bloom-experience. Exact branch head not independently pinned. Existing FNDDS 5,431 records and 21 nutrient IDs are documented, archive not rehashed. Existing branded/DSLD API and CNF/LNHPD contract coverage reported by A01; not independently tested. SR Legacy actual existing snapshot blob c521e87546302299dc7725a5730769f6a363bb4e; computed validation: {"records":27,"uniqueFdcIds":27,"types":["SR Legacy"],"missingCore":0,"zeroValues":102,"nonfinite":0,"nutrientIds":["1003","1004","1005","1008","1079","1087","1089","1090","1092","1093","1095","1106","1109","1114","1162","1177","1178","1185","1253","1258","2000"]}. Existing record examples (repository-derived, not newly acquired):
```json
[
  {
    "id": "oats",
    "name": "Rolled oats (dry)",
    "tags": [
      "gluten"
    ],
    "group": "grain",
    "fdcId": 173904,
    "description": "Cereals, oats, regular and quick, not fortified, dry",
    "dataType": "SR Legacy",
    "url": "https://fdc.nal.usda.gov/food-details/173904/nutrients",
    "per100g": {
      "1003": 13.2,
      "1004": 6.52,
      "1005": 67.7,
      "1008": 379,
      "1079": 10.1,
      "1087": 52,
      "1089": 4.25,
      "1090": 138,
      "1092": 362,
      "1093": 6,
      "1095": 3.64,
      "1106": 0,
      "1109": 0.42,
      "1114": 0,
      "1162": 0,
      "1177": 32,
      "1178": 0,
      "1185": 2,
      "1253": 0,
      "1258": 1.11,
      "2000": 0.99
    },
    "retrievedAt": "2026-10-17"
  },
  {
    "id": "rice",
    "name": "Brown rice (cooked)",
    "tags": [],
    "group": "starch",
    "fdcId": 169704,
    "description": "Rice, brown, long-grain, cooked (Includes foods for USDA's Food Distribution Program)",
    "dataType": "SR Legacy",
    "url": "https://fdc.nal.usda.gov/food-details/169704/nutrients",
    "per100g": {
      "1003": 2.74,
      "1004": 0.97,
      "1005": 25.6,
      "1008": 123,
      "1079": 1.6,
      "1087": 3,
      "1089": 0.56,
      "1090": 39,
      "1092": 86,
      "1093": 4,
      "1095": 0.71,
      "1106": 0,
      "1109": 0.17,
      "1114": 0,
      "1162": 0,
      "1177": 9,
      "1178": 0,
      "1185": 0.2,
      "1253": 0,
      "1258": 0.26,
      "2000": 0.24
    },
    "retrievedAt": "2026-10-17"
  }
]
```
## ACQ-0002 Foundation Foods / ACQ-0007 CNF
Official sources: https://fdc.nal.usda.gov/download-datasets/ ; https://fdc.nal.usda.gov/Foundation_Foods_Documentation/ ; https://fdc.nal.usda.gov/ ; https://open.canada.ca/data/en/dataset/1b6139bd-ed7e-4043-bc28-ff00e10f3109?res_page=1 ; https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/nutrient-data/canadian-nutrient-file-about-us.html . USDA October 2026 JSON 681K, corrected CSV v2 November 19, 2026, 4.1M. CC0 stated by USDA; reuse/derivatives/commercial/training permitted for CC0 data, attribution recommended; exclude unrelated third-party assets. CNF 2026 official ZIP https://open.canada.ca/data/dataset/1b6139bd-ed7e-4043-bc28-ff00e10f3109/resource/019f2a90-e3a9-489d-b6e1-f74f4ba1d006/download/cnf_fcen_all-files-data_2026.zip . CNF archive attempted from runtime; DNS resolution failed. CNF exact rights for redistribution/derivatives/commercial/training remain pending; no new source bytes, checksums or counts verified. Do not admit. Acquisition instructions: download official archive in network-enabled environment; retain immutable original, SHA256, size, retrieval UTC and release; enumerate member schemas and counts, validate primary/foreign keys, inspect sample rows, preserve native IDs and source metadata. CNF tables listed by portal: Food Name, Food Source, CNF Food Group, Nutrient Amount, Nutrient Name, Nutrient Source, Measure Weight Conversion, Measure Type, Measure Name. Exact column names not inspected. Map food source ID + version to existing food identity; map nutrient ID only after semantic/unit/basis review against shared/nutrient-definitions.ts; preserve native values and source, bilingual descriptions, preparation and edible basis; no automatic cross-source merge. Foundation Foods preserve analytical sample, derivation and LOQ; zero with positive LOQ must not mean confirmed absence. Reuse existing source snapshots and canonical catalogue; no separate store. Refresh at published release, diff by native key, preserve historical versions, quarantine changed semantics, retire withdrawn records from new selection. No clinical claims. Chief Architect reconcile this evidence into existing register; no parallel registry or queue.
