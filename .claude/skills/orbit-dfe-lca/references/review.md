# Review and deliverables

## The review checklist

- [ ] Is the goal stated, with audience and whether a public comparison is intended?
- [ ] Is the functional unit quantified and the reference flow derived from it?
- [ ] Is the boundary type declared and justified, with a process map?
- [ ] Are cut-offs set on mass, energy and significance, with each excluded flow bounded?
- [ ] Is the study tied to a frozen product revision and dated?
- [ ] Are A1–A3 and C1–C4 shown, and is module D reported apart, not netted?
- [ ] Do part masses come from the design and add up to the product mass?
- [ ] Is each line tagged measured / primary / secondary / proxy / assumption?
- [ ] Are data quality ratings given for the significant processes?
- [ ] Is allocation avoided or justified, with one recycling rule throughout?
- [ ] Is electricity modelled per site and country, with a residual mix?
- [ ] Are IPCC AR6 GWP100 factors used, with source and date stated?
- [ ] Are offsets and avoided emissions kept out of the total?
- [ ] Are PCBs modelled by area and layers, and ICs by die area and node?
- [ ] Are cells modelled per kWh, with cathode material and BMS itemised?
- [ ] Do the 80 % hotspots and sensitivity results drive the recommendations?
- [ ] Are completeness and consistency checks recorded?
- [ ] Is uncertainty stated and are results rounded to a sensible precision?
- [ ] Are RoHS, REACH SVHC / SCIP and battery substance limits checked with evidence?
- [ ] Can WEEE Annex VII parts and batteries be removed as the law requires?
- [ ] Is every factor cited with dataset, version, geography and year?
- [ ] Are example and assumed values labelled as such everywhere?
- [ ] Are claims free of offset-based neutrality and generic green wording?
- [ ] Did an independent reviewer sign off, and a panel if a public comparison is made?

## Deliverables

- Study header: goal, audience, functional unit, reference flow, boundary type, product part number and revision, date, version
- Process map with included and excluded processes and the cut-off justification
- Inventory table: quantity, unit, dataset, data type, data quality rating, source per line
- Factor register: every emission factor with dataset, database version, geography, year and reading level
- Results by stage and EN 15804 module, in kg CO2e and %, with module D in a separate column
- Hotspot list (80 % cumulative) and sensitivity results
- Uncertainty statement, limitations and conclusions
- DfE recommendations, each with its quantified gain per functional unit
- Substance compliance evidence: RoHS file (IEC 63000), REACH SVHC / SCIP, battery Annex I
- End-of-life and disassembly description: removal of Annex VII parts and batteries, recycling routes
- Battery carbon footprint per kWh delivered over service life, when Reg. (EU) 2023/1542 applies
- Assumption list with owner and confirmation status
- Critical review statement (independent expert; panel when a public comparison is made)
- Machine-readable export of the inventory and results (CSV or JSON)

## What is not verified

- ISO 14040/14044/14067/14071 not bought: ISO 14044 clauses were read through a national-adoption draft (FDBNS); the others at scope-page level only.
- EN 15804+A2 text not read: clause 5.2 and module D rules come from the CEN catalogue page and a secondary summary; check the standard before claiming conformity.
- IPCC AR6 Supplementary Table 7.SM.7 not opened: SF6, NF3 and other fluorinated-gas GWP100 values are not given here.
- No free per-m² PCB factor by layer count was found; the cited Japanese model was read at abstract level (per-gram factors).
- ACT carbon-per-area ranges (2022) depend on fab and node; use foundry or supplier data when available.
- Battery Regulation delegated acts (carbon footprint method, performance classes) not checked for adoption status; they prevail over this skill.
- ECHA web pages were blocked: REACH Art. 33 read in the 2006 OJ text; later amendments and the current Candidate List were not checked.
- No grid, material or process emission factors are given on purpose: they must come from a cited database (ecoinvent, EF 3.x, national inventories).
- Hotspot display thresholds of the tool (e.g. a red light at 20 %) are house choices, not from a standard.
- No platform automatic check matches these rules; no check ids are set.

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
