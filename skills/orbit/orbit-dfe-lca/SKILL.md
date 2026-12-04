---
name: orbit-dfe-lca
description: Design for environment: life-cycle assessment. Use when the AI builds, updates or reviews the life-cycle assessment or carbon footprint of a part, board, battery or assembly, or proposes design-for-environment changes. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# Design for environment: life-cycle assessment

> DynamiteOrbit.ai skill `dfe-lca` — 55 rules applied (39 MUST, 16 SHOULD, 0 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

Use when the AI builds, updates or reviews the life-cycle assessment or carbon footprint of a part, board, battery or assembly, or proposes design-for-environment changes.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### Goal, scope and boundary

- **LCA-01** [MUST] State the goal before any number: intended application, reasons, audience, and whether results will support a comparative assertion disclosed to the public. — Why: Every later choice (data, review type) follows the goal; a study with no stated use cannot be reviewed. · Sources: fdbns-14044, iso-14044, iso-14040 (ISO 14044 4.2.2)
- **LCA-02** [MUST] Define the functional unit (function, amount, duration, quality) and derive the reference flow from it; for an intermediate product of unknown use, the reference flow is the unit. — Why: Without a functional unit, results cannot be scaled, compared over time or reviewed. · Sources: ghg-product, fdbns-14044, eu-battery-2023 (GHG Product Std ch. 6; ISO 14044 4.2.3.2)
- **LCA-03** [MUST] Declare the boundary type. A final product needs cradle-to-grave; a cradle-to-gate study leaves use and end of life out of the result and says why. — Why: A partial boundary presented as the full footprint is a standard reviewer finding. · Sources: ghg-product (GHG Product Std Table 3.1, ch. 7)
- **LCA-04** [MUST] Draw a process map of all attributable processes by life-cycle stage and list each one as included or excluded, with the reason. — Why: The map is what a reviewer checks completeness against. · Sources: ghg-product, fdbns-14044 (GHG ch. 7; ISO 14044 4.2.3.3.2)
- **LCA-05** [MUST] Set cut-off criteria on mass, energy and environmental significance, never mass alone, and report how they affect the result. — Why: Light but intensive inputs (ICs, gold plating, rare earths) vanish under a mass-only cut-off. · Sources: fdbns-14044 (ISO 14044 4.2.3.3.3)
- **LCA-06** [SHOULD] Exclude a flow only when a conservative upper-bound estimate shows it is insignificant; keep cumulative cut-off within 3.0 % of flows and impact (PEF). — Why: Undocumented or unbounded exclusions are the most frequent completeness comment. · Sources: pef-2021, ghg-product (PEF Annex I 4.6.4; GHG 7.3.4 (1 % per flow given as an example))
- **LCA-07** [MUST] Tie the study to one frozen product revision (part number + revision), state period, sites and technology, and recalculate when the BOM or energy mix changes. — Why: A footprint that cannot be traced to the reviewed design, or survives a BOM change, is not evidence. · Sources: ghg-product, eu-battery-2023, practice (GHG ch. 7 (time period); Reg. 2023/1542 Annex II §5)

### Life-cycle stages and information modules (EN 15804+A2)

- **LCA-08** [MUST] Report by module: A1 raw materials, A2 transport to factory, A3 manufacturing, A4–A5 delivery and install, B use, C1–C4 end of life, D beyond the system boundary. — Why: Module codes show at a glance what is in and out, and match how EPDs are read. · Sources: en-15804, circular-ecology (EN 15804+A2 clause 6 (modules))
- **LCA-09** [MUST] When claiming EN 15804+A2, declare at least A1–A3, C1–C4 and D; drop C and D only if all clause 5.2 conditions hold (inseparable, unidentifiable at end of life, no biogenic carbon). — Why: An EPD-style result missing C1–C4 or D fails verification. · Sources: en-15804, circular-ecology (EN 15804+A2 5.2)
- **LCA-10** [MUST] Report module D (credits from reuse, recycling, energy recovery, second life) in its own column; never subtract it from the A–C total. — Why: Netting credits hides the real burden and is a classic greenwashing comment. · Sources: en-15804, circular-ecology, ghg-product (EN 15804+A2; GHG ch. 9 (displaced emissions reported apart))
- **LCA-11** [SHOULD] Include the use stage (B) when the product draws energy over its life, or state why it is out of scope; the EU battery method excludes it unless design choices drive it. — Why: For powered products the use stage often dominates; silently leaving it out misleads. · Sources: eu-battery-2023, ghg-product (Reg. 2023/1542 Annex II §4)
- **LCA-12** [SHOULD] Model transport (A2, A4) as mass × distance × mode factor in t·km; label distances and modes as assumptions until a supplier confirms them. — Why: Guessed distances shown as data draw a comment; t·km makes the basis checkable. · Sources: practice

### Inventory, data quality and allocation

- **LCA-13** [MUST] Take masses from the design: per-part mass from CAD or BOM with a material assigned; reconcile the sum with the product mass and list parts without material. — Why: Missing or default materials are the largest silent error in a design-stage LCA. · Sources: practice
- **LCA-14** [MUST] Use primary (site-specific) data for every process the company owns or controls; use named secondary datasets for the rest. — Why: The GHG Protocol requires primary data for owned processes; secondary data there is a nonconformity. · Sources: ghg-product, eu-battery-2023 (GHG ch. 8; Reg. 2023/1542 Annex II §2(c),(i))
- **LCA-15** [MUST] Rate each significant dataset on technology, geography, time, completeness and reliability; with PEF, score TeR, GeR, TiR and P and give the DQR band. — Why: A number without a quality rating cannot be weighed by the reviewer. · Sources: ghg-product, pef-2021 (GHG Table 8.1; PEF Annex I Tables 20–22 (DQR ≤ 1.5 excellent … > 4.0 poor))
- **LCA-16** [MUST] Tag every inventory line by data type: measured, supplier-specific, database (secondary), proxy or assumption, and keep the basis of each assumption. — Why: Reviewers must see which numbers are evidence and which are placeholders. · Sources: ghg-product, practice (GHG ch. 8 (proxy data, data gaps))
- **LCA-17** [MUST] Avoid allocation first (subdivide the process or expand the system); if unavoidable, allocate on physical relations, then economic; apply one method to similar flows and justify it. — Why: Unjustified or inconsistent allocation is a standard ISO 14044 review finding. · Sources: fdbns-14044, ghg-product (ISO 14044 4.3.4.2; GHG ch. 9)
- **LCA-18** [SHOULD] Use one recycling rule for the whole study and name it: recycled content (cut-off, 100:0), closed-loop approximation, or the PEF Circular Footprint Formula. — Why: Mixing rules double-counts recycling benefits. · Sources: ghg-product, pef-2021 (GHG 9.3; PEF Annex I 4.4.8)
- **LCA-19** [SHOULD] Model raw material on purchased mass, not finished mass: include process scrap and machining swarf (buy-to-fly), and route the scrap by the recycling rule. — Why: A machined part can buy several times its finished mass; finished-mass A1 understates it. · Sources: practice
- **LCA-20** [SHOULD] Add special processes (anodizing, plating, heat treatment, painting, conformal coating, soldering, end-of-line test) as their own A3 lines by treated area, mass or energy. — Why: Surface treatments carry chemicals and energy that a material-only model misses. · Sources: practice
- **LCA-21** [MUST] Model electricity per site and country: supplier-specific product with valid certificates, else supplier mix, else country residual mix, else regional residual mix; no double counting. — Why: Grid choice often moves an electronics footprint more than any design change. · Sources: pef-2021 (PEF Annex I 4.4.2)

### Impact assessment

- **LCA-22** [MUST] Characterise GHGs with IPCC AR6 GWP100 and name that source: CO2 1, CH4 fossil 29.8, CH4 non-fossil 27.0, N2O 273; never mix AR5 and AR6 factors silently. — Why: The source and date of GWP factors must be reported; mixed editions are an easy catch. · Sources: ipcc-ar6-ch7, ghg-product (AR6 WG1 Table 7.15; GHG ch. 11)
- **LCA-23** [MUST] Account at least for CO2, CH4, N2O, SF6, PFCs and HFCs (e.g. PFC-14 7380, HFC-134a 1526); take other gases such as SF6 and NF3 from AR6 Table 7.SM.7. — Why: Fluorinated gases from semiconductor and casting processes are small in mass but large in CO2e. · Sources: ghg-product, ipcc-ar6-ch7 (GHG ch. 6; AR6 WG1 Table 7.15)
- **LCA-24** [MUST] Exclude offsets, avoided emissions and delayed-emission weighting from the footprint; offsets may only be shown separately as additional information. — Why: Both the GHG Protocol and the Battery Regulation forbid them in the result. · Sources: ghg-product, eu-battery-2023, iso-14067 (GHG ch. 11; Reg. 2023/1542 Annex II §7)
- **LCA-25** [SHOULD] Split climate change into fossil, biogenic and land use / land-use change when relevant, and report biogenic carbon held in the product. — Why: EN 15804+A2 and PEF ask for the split; a single total hides biogenic flows. · Sources: circular-ecology, pef-2021, ghg-product (GHG ch. 11; EN 15804+A2 6.5)
- **LCA-26** [SHOULD] For eco-design choices, also screen the other EF impact categories (16 in the EF method) to catch burden shifting such as metal resource use or toxicity. — Why: A GWP-only optimum can raise another impact; reviewers ask if it was checked. · Sources: pef-2021, ghg-product (PEF Annex I 6.3.1; GHG 9.3.6)
- **LCA-27** [MUST] Never base a public comparative assertion on normalised or weighted scores; compare indicator by indicator and keep characterised results available. — Why: ISO 14044 forbids weighting as the basis of public comparisons; it rests on value choices. · Sources: fdbns-14044, eu-battery-2023 (ISO 14044 4.4.5, 4.4.3.4; Reg. 2023/1542 Annex II §6)

### Interpretation

- **LCA-28** [MUST] Rank contributions from largest down and name the stages and processes that together make 80 % of the impact: these are the hotspots to act on. — Why: Effort spent outside the hotspots changes nothing measurable. · Sources: pef-2021 (PEF Annex I 6.3.2–6.3.3)
- **LCA-29** [MUST] Run a sensitivity check on every assumption behind a hotspot (grid mix, recycling route, supplier, die area, distance, yield) and report how far the result moves. — Why: A conclusion that flips under a plausible assumption is not robust. · Sources: fdbns-14044, ghg-product (ISO 14044 4.5.3.3; GHG ch. 10)
- **LCA-30** [MUST] Run completeness and consistency checks: every BOM line mapped to a dataset, and the same data age, geography and allocation rules across options compared. — Why: Unequal modelling of options makes a comparison meaningless. · Sources: fdbns-14044 (ISO 14044 4.5.3.2, 4.5.3.4)
- **LCA-31** [MUST] State uncertainty at least qualitatively (data, scenario, model choices) and round results to the precision the data support, typically 2 significant figures. — Why: Five-digit results from typical data overstate precision and draw a comment. · Sources: ghg-product, practice (GHG ch. 10)

### Electronics and batteries

- **LCA-32** [MUST] Model a bare PCB by area and layer count (and surface finish) with a dataset for that layer count, not by board mass with a generic factor. — Why: PCB factors vary with layer count and areal density; a mass factor misses that. · Sources: furushima-2017, practice (Furushima 2017 abstract)
- **LCA-33** [MUST] Model ICs by die area and process node: embodied carbon = die area × carbon per area (fab energy × grid, process gases, materials, ÷ yield), plus packaging. — Why: Package mass says nothing about the silicon; die area and node drive IC carbon. · Sources: act-isca-2022 (ACT Eq. 4–5, Table 1 (CPA 0.1–0.4 kg CO2/cm², fab-dependent))
- **LCA-34** [MUST] Model cells per kWh of nominal energy from the cell maker's declaration or a chemistry- and plant-specific dataset; itemise cathode active material and BMS electronics. — Why: The Battery Regulation names cathode materials and battery electronics as main contributors. · Sources: eu-battery-2023 (Reg. 2023/1542 Annex II §1, §5)
- **LCA-35** [MUST] For EU EV, LMT and rechargeable industrial batteries > 2 kWh, give kg CO2e per kWh of total energy delivered over service life (cycles × energy per cycle), per model and plant. — Why: That is the declared quantity; a per-kWh-capacity figure is not the regulatory one. · Sources: eu-battery-2023 (Art. 7(1)(d); Annex II §3)
- **LCA-36** [MUST] Battery Regulation boundary: raw materials and pre-processing, main production, distribution, end of life and recycling; exclude use phase and assembly equipment. — Why: A boundary different from Annex II makes the declaration non-conforming. · Sources: eu-battery-2023 (Annex II §4)
- **LCA-37** [SHOULD] Check the Article 7 dates: declaration from 18 Feb 2025 (EV), 18 Feb 2026 (industrial), 18 Aug 2028 (LMT), 18 Aug 2030 (external storage), or later per the delegated act. — Why: Dates hinge on the delegated act; the act and its method prevail over this skill. · Sources: eu-battery-2023 (Art. 7(1))
- **LCA-38** [SHOULD] Design packs toward recycled content in active materials: from 18 Aug 2031 Co 16 %, Pb 85 %, Li 6 %, Ni 6 %; from 18 Aug 2036 Co 26 %, Pb 85 %, Li 12 %, Ni 15 %. — Why: Cell sourcing is locked early; missing the shares later forces a redesign. · Sources: eu-battery-2023 (Art. 8(2), 8(3))

### Materials, end of life and hazardous substances

- **LCA-39** [SHOULD] Claim recycled content only with evidence (mill certificate or supplier declaration) and model only that share; recycled is not automatically lower-carbon. — Why: Unsupported recycled-content credit is a common audit finding. · Sources: ghg-product, practice (GHG 9.3.6)
- **LCA-40** [MUST] Model end of life per material with a named route (reuse, recycling, energy recovery, landfill) and treatment losses; assess recyclability with the EN 45555 / IEC TR 62635 approach. — Why: Theoretical recyclability overstates what real treatment recovers. · Sources: en-45555, iec-tr-62635
- **LCA-41** [MUST] Make WEEE Annex VII parts removable: batteries, PCBs > 10 cm², LCDs > 100 cm², electrolytic capacitors > 25 mm high or wide, mercury parts, external cables. — Why: Treatment plants must take these out first; glued or buried, they end in the shredder. · Sources: weee-2012-19 (Dir. 2012/19/EU Annex VII)
- **LCA-42** [MUST] Make portable batteries removable and replaceable by the end user with commercial tools (no proprietary tools, heat or solvents); LMT batteries and cells by an independent professional. — Why: Required by Art. 11; software must not block a compatible replacement either. · Sources: eu-battery-2023 (Reg. 2023/1542 Art. 11)
- **LCA-43** [MUST] Check each homogeneous material against RoHS: Pb, Hg, Cr(VI), PBB, PBDE, DEHP, BBP, DBP, DIBP ≤ 0.1 %, Cd ≤ 0.01 %; record exemptions and keep the IEC 63000 file 10 years. — Why: Non-compliant EEE cannot carry CE marking. · Sources: rohs-2015-863, rohs-2011-65, iec-63000 (Dir. 2015/863 Annex II; Dir. 2011/65/EU Art. 7(b),(d))
- **LCA-44** [MUST] Batteries: Hg ≤ 0.0005 % by weight; portable batteries also Cd ≤ 0.002 % and, from 18 Aug 2024, Pb ≤ 0.01 % by weight. — Why: Annex I restrictions apply to batteries whether or not built into a product. · Sources: eu-battery-2023 (Reg. 2023/1542 Annex I)
- **LCA-45** [MUST] Screen each article for REACH Candidate List SVHC above 0.1 % w/w: inform recipients, answer consumers within 45 days, and notify the ECHA SCIP database. — Why: Art. 33 duties apply per article; the SCIP notice is required since 5 Jan 2021. · Sources: reach-1907, wfd-2018-851 (REACH Art. 33; Dir. 2018/851 Art. 9(1)(i))
- **LCA-46** [SHOULD] Classify process chemicals and mixtures (adhesives, potting, electrolyte, coatings, fluxes) by CLP / GHS hazard class, including the EU classes ED, PBT/vPvB, PMT/vPvM; tag them toxic. — Why: Hazard classes drive worker safety, labelling and end-of-life treatment. · Sources: clp-2023-707 (Reg. (EU) 2023/707 (substances from 1 May 2025, mixtures from 1 May 2026))

### Design-for-environment actions

- **LCA-47** [SHOULD] Propose DfE actions on the hotspots first and quantify each with the model: mass reduction, material or process substitution, recycled content, cleaner energy, longer life. — Why: Unquantified green ideas are opinions; reviewers ask for the delta in kg CO2e. · Sources: pef-2021, practice
- **LCA-48** [SHOULD] Design for disassembly: reversible fasteners over adhesives, reachable joints, no bonding of dissimilar materials, marked plastics, a documented dismantling sequence. — Why: WEEE Art. 4 asks design to ease re-use, dismantling and recovery. · Sources: weee-2012-19, en-45555, practice (Dir. 2012/19/EU Art. 4)
- **LCA-49** [SHOULD] Treat second life as its own scenario in module D with explicit assumptions (share reused, state of health at transfer); never fold it into the product total. — Why: Second-life credits are speculative and belong outside the system boundary. · Sources: en-15804, circular-ecology, practice

### Reporting, review and claims

- **LCA-50** [MUST] Publish no comparative assertion without an ISO 14044 panel critical review (≥ 3 members, independent chair) and the same functional unit, boundary and data rules for both. — Why: Public comparisons without panel review breach ISO 14044 and invite challenge. · Sources: fdbns-14044, iso-14071, pef-2021 (ISO 14044 6.1, 6.3; PEF Annex I (comparisons need a PEFCR))
- **LCA-51** [SHOULD] Before any external use, have a person independent of the study review it; put the review statement, the practitioner's comments and responses in the report. — Why: Self-checked studies carry no assurance. · Sources: fdbns-14044, ghg-product (ISO 14044 6.2; GHG ch. 12)
- **LCA-52** [MUST] Cite every emission factor: dataset name, database and version, geography, year and how the source was read; an uncited number does not enter the total. — Why: An unsourced factor cannot be verified and voids the result. · Sources: ghg-product, practice (GHG ch. 13)
- **LCA-53** [MUST] Never present an example or assumed value as data: label it 'example' or 'assumption' in tables and charts until a named person confirms it. — Why: Example values passed off as data are the fastest way to lose a reviewer's trust. · Sources: practice
- **LCA-54** [MUST] Do not claim carbon-neutral, reduced or positive impact based on offsets (banned in EU consumer claims from 27 Sep 2026), nor generic claims such as 'eco-friendly'. — Why: Unfair commercial practice under EU law; ISO 14067 also excludes offsetting. · Sources: ucpd-2024-825, iso-14067 (Dir. (EU) 2024/825 Annex I)
- **LCA-55** [MUST] Report: product and revision, FU, reference flow, boundary, gases, GWP source, data quality, allocation, results by stage/module with %, D apart, uncertainty, limitations, conclusions. — Why: These are the GHG Protocol public reporting items and ISO 14044 interpretation outputs. · Sources: ghg-product, fdbns-14044 (GHG ch. 11, 13; ISO 14044 4.5.4, 5)

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
