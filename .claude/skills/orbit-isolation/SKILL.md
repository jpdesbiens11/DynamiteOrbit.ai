---
name: orbit-isolation
description: Electrical isolation: creepage and clearance. Use when a board or assembly carries voltages between domains that need insulation (mains, high-voltage DC, isolated interfaces, battery and vehicle HV) to size, lay out and verify creepage and clearance. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# Electrical isolation: creepage and clearance

> DynamiteOrbit.ai skill `isolation` — 50 rules applied (30 MUST, 20 SHOULD, 0 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

Use when a board or assembly carries voltages between domains that need insulation (mains, high-voltage DC, isolated interfaces, battery and vehicle HV) to size, lay out and verify creepage and clearance.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### Inputs that set the distances

- **ISO-01** [MUST] Draw the insulation diagram first: every voltage domain (mains, DC link, SELV, earth, accessible metal, user interface) as a block, and for each pair the insulation type required. — Why: Spacing chosen net by net without the diagram misses pairs and mixes functional with safety distances. · Sources: ti-sluaar5, ti-slup419 (SLUAAR5 §2.1–2.2 Steps 1–3, Table 2-1)
- **ISO-02** [MUST] Assign the insulation type per pair: functional (operation only), basic (one level against shock), supplementary, double (basic + supplementary) or reinforced (one system equal to double). — Why: The type sets every distance and test level; a wrong type is a safety non-conformity. · Sources: ti-slla353, ti-slup419 (SLLA353 §1.1; SLUP419 'Isolation grades')
- **ISO-03** [MUST] Determine each pair's working voltage at worst-case rated supply: RMS or DC for creepage, recurring peak for clearance and solid insulation; by calculation, simulation or measurement. — Why: Nominal voltages miss ripple, line tolerance and resonant peaks, which set the real stress. · Sources: ti-sluaar5 (§1.8, Step 4 (Table 2-2)) · Tool check: PCBA-09
- **ISO-04** [MUST] Set the overvoltage category (I–IV) from where the circuit connects, and read the rated impulse voltage from IEC 60664-1 Table F.1 (e.g. 230 V line-to-neutral, OVC II → 2 500 V). — Why: Clearance is set by transients, not by working voltage; the wrong category under- or over-sizes it. · Sources: ti-slup419, kicad-iec60664, iec-60664-1 (IEC 60664-1 Table F.1; SLUP419 Table 4)
- **ISO-05** [SHOULD] For circuits not exposed to mains transients (battery, isolated DC), derive the impulse level from the real source and its protection and record the assumption. — Why: Defaulting to the lowest category without evidence is a frequent certification comment. · Sources: ti-slup419, practice (SLUP419 p. 8 (cites IEC 60664-1 §5.3.3.2.3))
- **ISO-06** [MUST] Set the pollution degree of the board micro-environment: PD1 sealed or under qualified coating, PD2 enclosure with occasional condensation, PD3 industrial or condensing, PD4 outdoor. — Why: At 400 V creepage is 1.0 mm in PD1 but 2.0–4.0 mm in PD2; the wrong degree invalidates the whole layout. · Sources: ti-slla353, ti-sluaar5 (SLLA353 §1.2; SLUAAR5 Table 1-1)
- **ISO-07** [MUST] Take the material group from the CTI of each surface in the path (I ≥ 600, II 400–599, IIIa 175–399, IIIb 100–174); use IIIa for standard FR-4 unless the laminate CTI is certified. — Why: Creepage depends on tracking resistance; assuming a better group than the laminate's is unsafe. · Sources: ti-slla353, ti-slup419 (SLUP419 Table 1)
- **ISO-08** [MUST] Above 2 000 m, multiply clearances by the IEC 60664-1 altitude factor: 3 000 m 1.14, 4 000 m 1.29, 5 000 m 1.48. — Why: Thinner air breaks down at lower voltage; sea-level clearances arc at altitude. · Sources: kicad-iec60664, ti-slup419, iec-60664-1 (IEC 60664-1 Table A.2 (F.10 in the 2020 edition); SLUP419 Table 6)
- **ISO-09** [SHOULD] Identify the end-product standard first (IEC 62368-1 ICT/AV, IEC 61010-1 lab, IEC 61800-5-1 drives, IEC 62109-1 solar) and use its tables; use IEC 60664-1 when none applies. — Why: Product standards add or tighten values; the certifier assesses against them, not against the basic standard. · Sources: ti-slup419, iec-60664-1, iec-62368-1 (SLUP419 Figure 6)

### Clearance

- **ISO-10** [MUST] Size clearance from the impulse voltage (IEC 60664-1 Table F.2, PD2: 1.5 kV 0.5 mm, 2.5 kV 1.5 mm, 4 kV 3.0 mm, 6 kV 5.5 mm), check the steady-state peak table too, keep the larger. — Why: Clearance must survive both the transient and the recurring peak; either can govern. · Sources: ti-slup419, ti-sluaar5, kicad-iec60664 (IEC 60664-1 Tables F.2 and F.8; SLUP419 Table 5)
- **ISO-11** [MUST] For reinforced insulation, size clearance at the next value of the impulse series (e.g. 4 kV basic → 6 kV, 3.0 → 5.5 mm) unless the product standard gives reinforced values directly. — Why: Using the basic clearance for a reinforced barrier is a direct safety failure. · Sources: ti-sluaar5, ti-slup419, kicad-iec60664 (SLUAAR5 Step 5; SLUP419 p. 7)
- **ISO-12** [MUST] Measure clearance as the shortest straight path through air between conductive parts, including leads, component bodies, heatsinks, screws and enclosure, at worst tolerance. — Why: Paths through air to a screw, heatsink or bent lead are the ones most often missed in review. · Sources: ti-slla353, ti-sluaar5, practice (SLUAAR5 §1.1)
- **ISO-13** [SHOULD] Prefer the stricter value when the product standard differs from IEC 60664-1 (e.g. IEC 62368-1 Table 10 needs 1.8 mm at 2.5 kV where IEC 60664-1 gives 1.5 mm). — Why: The certifier applies the product standard; the smaller generic value fails the assessment. · Sources: ti-slup419, iec-62368-1 (SLUP419 Table 5 (values in parentheses))
- **ISO-14** [SHOULD] Do not count grooves or slots as extra clearance; only distance, barriers or insulating walls lengthen the line-of-sight path. — Why: A slot lengthens the surface path but not the air path between the two edges. · Sources: skyworks-an583, ti-slup419 (AN583 §2.1.2; SLUP419 p. 11)

### Creepage

- **ISO-15** [MUST] Size creepage from RMS working voltage, pollution degree and material group (400 V, PD2: group I 2.0, II 2.8, III 4.0 mm); interpolate linearly between table rows. — Why: Creepage protects against tracking over years; it scales with RMS voltage and surface condition. · Sources: ti-slup419, ti-sluaar5, iec-60664-1 (IEC 60664-1 Table F.4 (2007) / F.5 (2020); SLUP419 Table 3; SLUAAR5 Step 6)
- **ISO-16** [MUST] Double the basic creepage for reinforced insulation. — Why: Reinforced insulation must equal basic plus supplementary; the creepage rule reflects that. · Sources: ti-sluaar5, ti-slup419, kicad-iec60664 (SLUAAR5 Step 6)
- **ISO-17** [MUST] Make creepage at least equal to the required clearance; raise it when the creepage table gives a smaller value. — Why: A surface path shorter than the air path would flash over first. · Sources: ti-slup419, ti-sluaar5, kicad-iec60664 (SLUP419 p. 3; SLUAAR5 Step 6)
- **ISO-18** [MUST] Measure creepage along surfaces; a groove counts only if at least X wide (PD1 0.25, PD2 1.0, PD3 1.5 mm; X = clearance/3 if clearance < 3 mm); narrower gaps are bridged straight across. — Why: Contamination bridges narrow grooves, so they add no real tracking distance. · Sources: kicad-iec60664, ti-slup419, ptc-creo (IEC 60664-1 §6.8 (via KiCad); SLUP419 Table 7)
- **ISO-19** [MUST] Use the lowest material group along the path: a group I isolator body still sits on IIIa FR-4, so the board surface needs the IIIa distance or a slot. — Why: A certified package does not upgrade the laminate under it; the board path often governs. · Sources: ti-slup419, skyworks-an583 (SLUP419 p. 11 (4 mm group I vs 8 mm IIIa))
- **ISO-20** [SHOULD] Check the package path on the real footprint: pads past the body and tie-bar tabs on SOIC sides shorten creepage (JEDEC wide SOIC-16: 7.6 mm vs 8 mm nominal). — Why: Datasheet creepage assumes the body; the soldered board can be shorter than the claim. · Sources: skyworks-an583, ti-iso7741 (AN583 §2.1; ISO7741 §5.6 note 1)

### PCB spacing and layout

- **ISO-21** [MUST] For functional spacing between nets, apply IPC-2221B Table 6-1 at the DC or AC peak voltage, using the column for the layer and finish: B1 internal, B2 external bare, B4 polymer coat, A5 coated assembly. — Why: Each column reflects a different breakdown environment; the wrong column under-spaces external copper. · Sources: ipc-2221b, ema-ipc-table (§6.3, Table 6-1) · Tool check: PCBA-02
- **ISO-22** [MUST] Use IPC-2221B values: at 301–500 V, B1 0.25, B2 2.5, B4 0.8, A5 0.8 mm; above 500 V add per volt 0.0025 (B1), 0.005 (B2), 0.00305 (B4, A5) mm to the 500 V value. — Why: These are the values a PCB reviewer checks first on any net above 30 V. · Sources: ipc-2221b, ema-ipc-table, ti-slup419 (Table 6-1; SLUP419 p. 9 (400 V example)) · Tool check: PCBA-14
- **ISO-23** [MUST] Between two galvanic domains with functional isolation, keep at least IPC-2221B Table 6-1 at their working voltage: B2 bare external, A5 coated, B1 internal. — Why: Functional barriers still fail by arcing or leakage if spaced like low-voltage nets. · Sources: ipc-2221b, ti-slup419 (Table 6-1) · Tool check: PCBA-06
- **ISO-24** [MUST] Treat IPC-2221B as functional spacing only; basic and reinforced insulation follow IEC 60664-1 or the product standard, and the larger requirement governs. — Why: IPC spacing addresses operation, not shock protection; certifiers will not accept it for safety barriers. · Sources: ti-slup419, ipc-2221b (SLUP419 'Standards pertaining to creepage')
- **ISO-25** [MUST] Keep the barrier band free of copper on every layer: no trace, via, pour or plane between the two pin rows of an isolator, optocoupler or isolation transformer. — Why: Copper under the barrier shortens creepage and clearance and adds capacitance across it. · Sources: ti-iso7741 (§8.4.2 Figure 8-8) · Tool check: PCBA-07
- **ISO-26** [MUST] Group each isolated domain's parts on its own side of the barrier, draw the barrier as a keep-out on all layers, and allow no part of another domain inside the island. — Why: Mixed placement creates unplanned pairs across the barrier that no one has sized. · Sources: practice, ti-iso7741 · Tool check: PCBA-08
- **ISO-27** [SHOULD] Do not credit internal-layer spacing as safety insulation unless the product standard's rules for insulation inside a multilayer board are met; IPC-2221B B1 values are functional only. — Why: Internal spacing depends on laminate quality and voids; standards set separate conditions for it. · Sources: practice, ipc-2221b
- **ISO-28** [SHOULD] Where the footprint cannot reach creepage, route a slot across the barrier at least X wide (PD2 1.0 mm), show it in the board outline, and check it does not weaken the board. — Why: A slot is the standard fix when a group I part sits on group IIIa FR-4. · Sources: ti-slup419, skyworks-an583 (SLUP419 Table 7, Figure 9; AN583 §2.1.2)
- **ISO-29** [SHOULD] Do not count solder mask or silkscreen as insulation: measure copper to copper as if bare, unless a coating qualified to IEC 60664-3 is specified. — Why: Mask has pinholes and no rated dielectric strength; certifiers ignore it. · Sources: iec-60664-3, practice
- **ISO-30** [SHOULD] Keep high-voltage copper away from board edges, mounting holes and metal standoffs by the creepage and clearance to chassis, treating fixings as earthed or accessible. — Why: Screws and standoffs are the forgotten conductive parts in a spacing review. · Sources: practice
- **ISO-31** [SHOULD] Add manufacturing tolerance to every required distance (etching, registration, placement, component lean; about 0.2 mm is a typical allowance) so the built board still complies. — Why: A layout exactly at the minimum fails on the produced board. · Sources: practice

### Coating and potting

- **ISO-32** [SHOULD] Reduce functional spacing to IPC-2221B A5 only when the coating is specified on the drawing (material, thickness, area, both faces carrying the copper) and masking is defined. — Why: Unspecified coating is not applied or not controlled, so the reduced spacing is not met. · Sources: ipc-2221b, ema-ipc-table (§6.3.5 (A5)) · Tool check: PCBA-60
- **ISO-33** [MUST] Claim reduced safety distances under coating or potting only with protection qualified to IEC 60664-3: type 1 improves the micro-environment, type 2 acts as solid insulation. — Why: Ordinary conformal coat without qualification gives no credit in a safety assessment. · Sources: iec-60664-3, ti-slup419 (SLUP419 Figure 6 note 2)
- **ISO-34** [SHOULD] Program and functionally test the board before coating, then inspect coverage of the high-voltage area (UV tracer) and mask connectors and test points. — Why: Rework through coating damages it; gaps in coverage void the spacing reduction. · Sources: practice · Tool check: PCBA-63

### Isolating components

- **ISO-35** [MUST] Select isolators, optocouplers, gate drivers and transformers certified for the insulation type: VIORM ≥ recurring peak, VIOWM ≥ working voltage, VIOTM ≥ transient (IEC 60747-17, UL 1577). — Why: An uncertified or under-rated part makes the whole barrier non-compliant whatever the PCB spacing. · Sources: ti-iso7741, ti-slla353, iec-60747-17 (ISO7741 §5.6; SLLA353 definitions)
- **ISO-36** [MUST] Check the component's own CLR and CPG against the requirement for its pair, and make sure the footprint pads do not reduce them. — Why: Package spacing is usually the tightest point across the barrier. · Sources: ti-iso7741, skyworks-an583 (ISO7741 §5.6 note 1)
- **ISO-37** [SHOULD] Check barrier lifetime at the working voltage on the vendor TDDB curve; the 60 s VISO rating says nothing about years of continuous stress. — Why: Thin-film barriers wear out with time at voltage; withstand ratings are short-term. · Sources: skyworks-an583, ti-iso7741 (AN583 §2.2; ISO7741 VIOWM (TDDB))
- **ISO-38** [SHOULD] Use only safety-rated capacitors across a barrier (Y1 for reinforced, Y2 for basic) and apply the same creepage and clearance to their pads. — Why: A general-purpose capacitor across the barrier is a single-fault short to the user side. · Sources: practice

### Verification by test

- **ISO-39** [MUST] Specify a dielectric withstand (hipot) test across each safety barrier: type test 60 s at the product-standard voltage; production test may be 1 s at 1.2 × that voltage; no breakdown. — Why: Spacing on paper is not proof; certifiers and production need a defined withstand test. · Sources: ti-iso7741, skyworks-an583, iec-60950-1 (ISO7741 VISO, VIOTM conditions; AN583 Tables 1.2, 2.3)
- **ISO-40** [SHOULD] When functional insulation cannot meet the spacing, use a routine hipot as the standards allow; a common level is 2 × working voltage + 1 000 V (265 V AC → about 1.5 kV). — Why: Tests replace missing distance only for functional insulation, and only if done on every unit. · Sources: ti-slup419 (p. 11 'Exceptions')
- **ISO-41** [SHOULD] Measure insulation resistance across each barrier with a DC tester at or above the working voltage, before and after humidity or thermal tests; record voltage, time and conditions. — Why: A falling insulation resistance after conditioning shows contamination or tracking before breakdown. · Sources: un-r100, practice (R100 Annex 4A §2.1)
- **ISO-42** [SHOULD] For reinforced insulation at high recurring peak voltage, require partial-discharge evidence: certified parts (e.g. qpd ≤ 5 pC at 1.875 × VIORM, method b1) and an assembly PD test where required. — Why: Partial discharge erodes solid insulation over time though hipot passes. · Sources: ti-iso7741, iec-60664-1 (ISO7741 §5.6 qpd; IEC 60664-1 §6.4.6)
- **ISO-43** [MUST] Verify spacings on the built board: measure the critical pairs (optical or caliper, cross-section of slots) and record measured against required. — Why: Only the produced board proves compliance; reviewers ask for measured values. · Sources: practice, ul-840

### Automotive high-voltage practice

- **ISO-44** [MUST] In a vehicle, treat circuits above 60 V DC or 30 V AC rms as voltage class B (high voltage): contact protection, potential equalization and isolation resistance requirements apply. — Why: Class B circuits fall under ISO 6469-3 and UN R100 approval; low-voltage practice is not enough. · Sources: un-r100, iso-6469-3, ch-observatory (R100 §5.1.3)
- **ISO-45** [MUST] Design for isolation resistance from HV bus to chassis ≥ 100 Ω/V for DC buses and ≥ 500 Ω/V for AC or combined buses (100 Ω/V if AC parts have double or robust protection). — Why: These are the approval minimums; a board that eats the budget fails the vehicle test. · Sources: un-r100 (§5.1.3.1–5.1.3.2)
- **ISO-46** [SHOULD] Budget leakage across all boards: e.g. 800 V × 100 Ω/V = 80 kΩ for the vehicle; sum dividers, Y-capacitor leakage and monitors per board and keep a wide margin (often 10× or more). — Why: Each board's resistors to chassis are in parallel; many small leaks add up below the limit. · Sources: practice, un-r100
- **ISO-47** [MUST] Keep the charging-inlet circuit at ≥ 1 MΩ to chassis with the coupler disconnected. — Why: The regulation sets this separately for the inlet circuit connected to grounded AC supply. · Sources: un-r100 (§5.1.3.4)
- **ISO-48** [SHOULD] Provide isolation monitoring where isolation can degrade over life, and count the monitor and high-voltage sensing dividers in the board's resistance budget. — Why: Monitors and dividers are themselves paths to chassis and lower the measured isolation. · Sources: un-r100, practice (§5.1.3.3 (b))

### Documentation

- **ISO-49** [MUST] Deliver an insulation table per pair: type, working voltage (RMS and peak), OVC, impulse voltage, PD, material group, altitude, required clearance and creepage, measured values and margin. — Why: This table is what a safety reviewer or certifier asks for first. · Sources: ti-sluaar5, ti-slup419 (SLUAAR5 Tables 2-1 to 2-4; SLUP419 Table 6)
- **ISO-50** [SHOULD] Mark the barrier on silkscreen and assembly drawing, and state required spacings, slots, coating and hipot levels in the fabrication and assembly notes. — Why: Fab, assembly and rework need the barrier visible to keep it intact. · Sources: practice

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
