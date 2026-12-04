---
name: orbit-mech-parts
description: Mechanical part design for manufacturing (DFM) and process plan. When the AI designs or modifies a manufactured mechanical part (machined, sheet, cut, molded, cast, extruded or printed), its finish, drawing and routing. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# Mechanical part design for manufacturing (DFM) and process plan

> DynamiteOrbit.ai skill `mech-parts` — 110 rules applied (46 MUST, 62 SHOULD, 2 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

When the AI designs or modifies a manufactured mechanical part (machined, sheet, cut, molded, cast, extruded or printed), its finish, drawing and routing.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### Intent, inputs and process choice

- **MP-01** [MUST] State the part's function, loads, environment (temperature, fluids, UV, vibration) and required life before shaping it, and record them in the part notes. — Why: Without the function a reviewer cannot judge material, walls or tolerances; missing intent is the first review comment. · Sources: practice
- **MP-02** [MUST] Name every interface (mating part, fastener, seal, locating feature) with a key and its partner before detailing the geometry. — Why: Unnamed interfaces get wrong fits and untraceable stacks; the platform cannot check mates without them. · Sources: practice · Tool check: IF-07
- **MP-03** [MUST] Choose the process for the quantity: machining or 3D printing for 1–100 parts, sheet metal or extrusion for thin or constant sections, molding or die casting only when volume repays the tool. — Why: A hard tool for 50 parts, or a fully machined part at high volume, is a cost error an expert flags at once. · Sources: practice, nadca-4a-2021 (NADCA 4A-5 (process alternatives))

### Material, grade, temper and stock

- **MP-04** [MUST] Call out material by standard designation with grade and temper or resin grade (e.g. EN AW-6082-T6, X5CrNi18-10 / 304, PA66-GF30), never only 'aluminium' or 'plastic'. — Why: A shop cannot buy or certify a generic material; properties vary by several times with temper and grade. · Sources: practice · Tool check: GEN-01
- **MP-05** [SHOULD] Pick a material the process uses well: 5052-H32 or mild steel for bent sheet, 6060/6063 for intricate extrusions, A380-type alloys for HPDC, PA12 for MJF/SLS. — Why: A process-material mismatch causes cracking, poor fill or no quote at all. · Sources: aac-extrusion-manual, protolabs-sheet-metal, practice (AAC Table 2) · Tool check: GEN-03
- **MP-06** [MUST] Avoid 6061-T6 for tight-radius bends: use 5052-H32, or agree a larger radius (typically ≥ 1.5–3 t) or a softer temper with the shop. — Why: 6061-T6 cracks on the outside of tight bends; it is a classic sheet metal review comment. · Sources: protolabs-bend-radii, xometry-bending, practice
- **MP-07** [SHOULD] Size machined blanks from standard plate, bar or tube with a few mm of allowance; avoid removing more than about 90 % of the stock. — Why: Non-standard stock adds lead time; machining away most of a block wastes cost and distorts thin parts. · Sources: practice · Tool check: CNC-11
- **MP-08** [SHOULD] Check galvanic pairs at every metal contact (stainless or zinc-plated steel on aluminium, carbon fibre on aluminium) and isolate or finish them. — Why: Unprotected dissimilar metals corrode in humid service; reviewers check every joint. · Sources: practice · Tool check: LIB-03
- **MP-09** [SHOULD] State whether a conductive part is bonded to chassis or a net, and plan bare or conductive-finish contact areas at bonding points. — Why: Anodize and paint insulate; an unplanned bond path fails EMC or safety earth tests. · Sources: practice · Tool check: GEN-05

### Tolerances, datums and surface finish

- **MP-10** [MUST] Apply a general tolerance note (e.g. ISO 2768-mK or the shop default) and tighten only the dimensions the function needs. — Why: Tolerancing every dimension tightly multiplies machining and inspection cost without benefit. · Sources: iso-2768-1, hubs-cnc-design, protolabs-cnc-milling (Hubs 'Tolerances'; Protolabs 'Tolerances')
- **MP-11** [MUST] Dimension from datums that match how the part locates in assembly (primary face, then two locating features), using ASME Y14.5 or ISO GPS. — Why: Datums that do not mirror assembly make in-tolerance parts fail to fit. · Sources: asme-y14-5, practice
- **MP-12** [SHOULD] Locate mating hole patterns with a position tolerance derived from the clearance (floating fastener: T = H − F) rather than chained ± dimensions. — Why: Chained ± tolerances accumulate and let patterns drift; position tolerance guarantees assembly. · Sources: practice · Tool check: IF-05
- **MP-13** [SHOULD] Specify ISO 286 fits (e.g. H7/g6 slide, H7/p6 press) only where parts slide, locate or press; never on as-cast, as-molded or as-printed surfaces. — Why: Fits on unmachined surfaces are unachievable; missing fits on bearings and pins cause play or seizure. · Sources: iso-286, practice
- **MP-14** [SHOULD] Run a worst-case tolerance stack on every functional gap, fit and sealing squeeze, and keep the calculation with the part. — Why: Unchecked stacks are the main cause of interference or leaks found at first assembly. · Sources: practice
- **MP-15** [SHOULD] Leave Ra 3.2 µm as-machined as the default; call Ra 1.6 or 0.8 µm only on sealing, sliding or bearing faces, with the symbol on those faces. — Why: Fine finishes everywhere add passes or polishing; missing finish on a seal face leaks. · Sources: hubs-as-machined, practice

### Edges, standard features, mass and cost

- **MP-16** [MUST] Break all sharp edges by a general note (e.g. 'break edges 0.2–0.5 mm, deburr') and use fillets ≥ R0.5 or chamfers ≥ 0.2 mm; mark 'sharp' only where needed. — Why: Burrs cut operators and cables and prevent seating; reviewers check the edge note. · Sources: hubs-as-machined, protolabs-cnc-turning, practice · Tool check: CNC-10
- **MP-17** [SHOULD] Use standard features: standard drill diameters, metric threads M2–M12 in coarse pitch, standard counterbores for ISO 4762 heads. — Why: Odd sizes need special tools, add cost and lead time, and raise a review comment. · Sources: protolabs-cnc-milling, hubs-cnc-design (Protolabs 'Threads'; Hubs 'Holes') · Tool check: CNC-04
- **MP-18** [MUST] Give tapped threads an engagement of ≥ 1 × d in steel and ≥ 1.5 × d in aluminium, copper or brass; use threaded inserts in plastics. — Why: Short engagement in soft metal strips the thread before the screw yields. · Sources: practice · Tool check: IF-02
- **MP-19** [SHOULD] Compute mass from the model and density, compare it with the mass budget, and remove material that carries no load. — Why: Overweight parts fail system budgets and cost more material and machining time. · Sources: practice · Tool check: GEN-04

### CNC milling

- **MP-20** [MUST] Give vertical inside corners a radius ≥ depth / 6 (tool L/D ≤ 3) and ≥ 0.5 mm; prefer ≥ depth / 3 and slightly above a standard cutter radius. — Why: A sharp inside corner cannot be milled; a radius equal to the tool radius chatters and costs time. · Sources: hubs-cnc-design, protolabs-cnc-milling (Hubs 'Internal edges') · Tool check: CNC-01
- **MP-21** [MUST] Limit pocket depth to 4 × its smallest width; deeper than 6 × tool diameter is a deep cavity needing long tools. — Why: Long slender cutters deflect and chatter, degrade finish and multiply cycle time. · Sources: hubs-cnc-design (Hubs 'Cavities and pockets') · Tool check: CNC-02
- **MP-22** [MUST] Keep walls ≥ 0.8 mm in metal (0.5 mm limit) and ≥ 1.5 mm in plastic (1.0 mm limit). — Why: Thin walls vibrate, deflect and warp during cutting, so tolerances and finish are lost. · Sources: hubs-cnc-design, protolabs-cnc-milling (Hubs 'Thin walls') · Tool check: CNC-07
- **MP-23** [SHOULD] Make hole depth ≤ 4 × Ø where possible and ≤ 10 × Ø as a practical maximum; deeper holes need gun drills. — Why: Deep holes wander, break drills and need peck cycles or special tooling. · Sources: hubs-cnc-design (Hubs 'Holes' (4× recommended, 10× typical)) · Tool check: CNC-03
- **MP-24** [MUST] Size tap drills to the ISO tap drill diameter of the thread (e.g. M4 → 3.3 mm, M5 → 4.2 mm). — Why: A wrong pilot gives shallow threads or broken taps. · Sources: practice · Tool check: CNC-12
- **MP-25** [SHOULD] Specify thread depth 1.5 × d to 3 × d; in blind holes drill deeper than the thread (Hubs: + 1.5 × d below M6) for the tap lead. — Why: Thread beyond 3 × d adds no strength; no tap run-out leaves incomplete threads at the bottom. · Sources: hubs-cnc-design (Hubs 'Threads') · Tool check: CNC-05
- **MP-26** [SHOULD] Do not model thread helices; call threads by designation, class and depth (e.g. M5×0.8-6H, 10 deep) on the drawing. — Why: Modelled threads confuse CAM and inspection; the callout is what the shop executes. · Sources: protolabs-cnc-milling, protolabs-cnc-turning (Protolabs 'Threads')
- **MP-27** [SHOULD] Align features with the six principal directions and aim for ≤ 2 setups; machine features that relate tightly in the same setup. — Why: Each extra setup adds fixturing time and a re-location error between related features. · Sources: hubs-cnc-design (Hubs 'Machine setups and part orientation') · Tool check: CNC-09
- **MP-28** [SHOULD] Avoid undercuts; if needed, use standard T-slot or dovetail cutter sizes (45° or 60°) and leave ≥ 4 × the undercut depth to other walls. — Why: Custom undercut cutters cost lead time; tight clearance prevents tool access. · Sources: hubs-cnc-design (Hubs 'Undercuts')

### CNC turning

- **MP-29** [SHOULD] Keep turned parts axisymmetric; put off-axis holes, flats and slots only where live tooling or a milling operation is planned, parallel or perpendicular to the axis. — Why: Off-axis features force a second machine or 5-axis work; hard metals may not be live-toolable. · Sources: protolabs-cnc-turning ('Live tooling') · Tool check: TRN-02
- **MP-30** [SHOULD] Keep unsupported length ≤ 4 × diameter; beyond that plan a tailstock, steady rest or a sliding-head lathe. — Why: Slender stock deflects under the tool, giving taper, chatter and out-of-tolerance diameters. · Sources: practice · Tool check: TRN-01
- **MP-31** [MUST] Give internal shoulders a radius ≥ 0.4 mm (insert nose radius) or a relief groove where a sharp corner must seat a part. — Why: A truly sharp turned inside corner is impossible; mating parts then do not seat. · Sources: practice, protolabs-cnc-turning · Tool check: TRN-03
- **MP-32** [SHOULD] Add a thread run-out groove or relief at external thread ends and a 45° chamfer at thread starts. — Why: Without run-out the last threads are incomplete; without chamfer the start burrs and cross-threads. · Sources: practice

### Sheet metal (cut and bent)

- **MP-33** [MUST] Use one sheet thickness from the shop's standard gauge list for the whole part. — Why: A part folded from one blank cannot change thickness; odd gauges add lead time. · Sources: protolabs-sm-7ways, protolabs-sheet-metal · Tool check: MAT-01
- **MP-34** [MUST] Set the inside bend radius ≥ the material minimum (≈ 1 × t for 5052-H32, mild steel, copper) on a standard tool radius (0.76/1.52/2.29/3.05 mm), the same on every bend. — Why: Below the minimum the outer fibre cracks; mixed or odd radii need tool changes and special tooling. · Sources: protolabs-sheet-metal, protolabs-bend-radii, practice (Protolabs 'Bend radius and bend angle') · Tool check: SM-01
- **MP-35** [MUST] Make flanges ≥ 4 × t long so the brake die supports them on both sides. — Why: Short flanges slip into the die and bend inaccurately or not at all. · Sources: protolabs-sheet-metal, sendcutsend-bending (Protolabs 'Minimum flange length') · Tool check: SM-02
- **MP-36** [MUST] Keep holes and slots ≥ 2.5 × t + R from a bend; features within about 4 × t of a bend line are at risk of distortion. — Why: Holes close to a bend stretch into ovals and move out of position. · Sources: protolabs-sheet-metal, practice (Protolabs 'Feature proximity to bends') · Tool check: SM-03
- **MP-37** [MUST] Add a relief cut where a bend ends at an edge or meets another bend: width ≈ t (≥ 0.8 mm), running just past the bend zone. — Why: Without relief the corner tears and bulges, and flanges interfere. · Sources: protolabs-bend-radii, protolabs-sm-7ways ('Bend relief') · Tool check: SM-07
- **MP-38** [SHOULD] Keep holes ≥ 2 × t from part edges and ≥ 2 × t apart; at minimum 1.6 mm for t ≤ 0.9 mm and 3.2 mm for thicker sheet. — Why: Narrow webs deform when punched or tear in service. · Sources: protolabs-sheet-metal, practice ('Holes and slots') · Tool check: SM-04
- **MP-39** [SHOULD] Make punched or cut holes ≥ t in diameter; smaller holes are laser-only or drilled. — Why: Punches smaller than the sheet thickness break; tiny laser holes are tapered and dirty. · Sources: protolabs-sheet-metal · Tool check: SM-06
- **MP-40** [SHOULD] Make notches ≥ max(t, 1.0 mm) wide and ≤ 5 × their width long; tabs ≥ max(2 t, 3.2 mm) wide and ≤ 5 × their width long. — Why: Narrow notches and tabs deform during cutting and bending. · Sources: protolabs-sheet-metal, protolabs-sm-7ways ('Notches and tabs') · Tool check: SM-08
- **MP-41** [SHOULD] Unfold with the shop's K-factor (≈ 0.33 air bend for R < t, rising toward 0.5 at large radii) and let the shop own the flat pattern. — Why: A wrong K-factor shifts every bent dimension; shops recompute flats with their tooling. · Sources: protolabs-bend-radii (K-factor paragraph)
- **MP-42** [SHOULD] Place tight-radius bends across the rolling direction, and note 'bend across grain' on hard tempers. — Why: Bending parallel to the grain cracks hard or thick sheet at the bend. · Sources: practice, xometry-bending
- **MP-43** [MUST] Keep critical features on one flat face; expect ±1° on bend angles and about ±0.38–0.76 mm across 2–3+ bends (t < 3.3 mm). — Why: Tolerances across bends accumulate; tight dimensions across folds are not achievable. · Sources: protolabs-sheet-metal, sendcutsend-bending (Protolabs 'Tolerances (across bends)')
- **MP-44** [MUST] Choose self-clinching hardware harder than the sheet: S/SS for steel or aluminium ≤ HRB 80, SP for stainless ≤ HRB 90; hole and edge per the PEM datasheet. — Why: A clinch nut in a sheet as hard as itself does not flow-lock and spins or pushes out. · Sources: pem-clinch-nuts (Catalog type descriptions)
- **MP-45** [SHOULD] Agree whether press-in hardware goes in before or after plating or powder coat; mask or chase holes and threads that get coated. — Why: Coating clogs threads and changes hole size, so hardware pulls out or screws bind. · Sources: protolabs-sm-7ways, sendcutsend-powder, practice

### Laser and waterjet cutting

- **MP-46** [MUST] Design laser or waterjet parts as through-profiles from flat stock; pockets, blind holes and countersinks need a separate machining operation. — Why: Profile cutters cannot make depth features; the part would be quoted incomplete. · Sources: practice, sendcutsend-laser · Tool check: LC-01
- **MP-47** [SHOULD] Keep laser-cut holes ≥ 0.5 × t in metals (and ≥ the shop minimum), slots ≥ t and ≥ 1 mm; drill or ream holes that need accuracy. — Why: Small holes in thick plate come out tapered, burnt or incomplete. · Sources: sendcutsend-laser ('Minimum hole/cutout size') · Tool check: LAS-03
- **MP-48** [MUST] Supply one part per 1:1 DXF in mm (quantity in the order), closed contours on one layer, text as outlines, floating islands bridged. — Why: Open contours, scale errors and live text are the top reasons cut files are returned. · Sources: sendcutsend-laser ('File format requirements')
- **MP-49** [SHOULD] Draw nominal geometry and leave kerf compensation to the shop; for slip fits, state which part carries the clearance. — Why: Kerf drawn into the file is compensated twice and parts come out undersize. · Sources: sendcutsend-laser
- **MP-50** [TIP] Expect micro-joint tabs (≈ 0.4–0.8 mm wide) to stay on cut edges unless removal is specified; keep them off functional and visible edges. — Why: Tab stubs left on a locating or cosmetic edge cause fit and appearance rejects. · Sources: sendcutsend-powder, practice (Tabs/micro joints)
- **MP-51** [MUST] Never laser-cut PVC, PTFE or other chlorinated or fluorinated plastics; use waterjet or routing. — Why: They release toxic, corrosive gases that harm operators and machines; shops refuse them. · Sources: practice · Tool check: LAS-01
- **MP-52** [SHOULD] Allow for the oxidised, heat-affected laser edge on steel (nitrogen cut or edge removal before welding, painting or fatigue loading); use waterjet where no HAZ is allowed. — Why: Oxide scale spoils paint and welds; a hardened edge cracks under fatigue. · Sources: practice · Tool check: LAS-06
- **MP-53** [SHOULD] For waterjet, keep holes ≥ 1.8 mm and inside corner radii ≥ 0.8 mm (stream diameter), and expect edge taper on thick plate. — Why: Smaller features are below the stream size; taper spoils fits on thick parts. · Sources: sendcutsend-waterjet, practice (Waterjet minimums)

### Injection molding

- **MP-54** [MUST] Keep nominal wall within the resin's range (e.g. ABS 1.1–3.6 mm, PC 1.0–3.8 mm, PA 0.8–2.9 mm, PP 0.9–3.8 mm). — Why: Too thin short-shots; too thick sinks, voids and lengthens cycle time. · Sources: protolabs-im (Wall thickness table) · Tool check: MLD-01
- **MP-55** [MUST] Keep walls uniform (≤ 1.5:1) and taper any change over about 3 × the step in thickness. — Why: Uneven walls cool unevenly and cause sink, voids and warp. · Sources: xometry-ribs, practice · Tool check: MLD-08
- **MP-56** [MUST] Draft all faces in the pull direction: ≥ 0.5° minimum, 2° in most cases, ≥ 3° at shut-offs and PM-T1 texture, ≥ 5° for PM-T2 texture. — Why: Undrafted faces drag, scuff and stick in the tool and slow ejection. · Sources: protolabs-im (Draft table) · Tool check: MLD-02
- **MP-57** [SHOULD] Make ribs ≤ 60 % of the wall (≈ 40 % on glossy resins), ≤ 3 × their thickness tall, ≥ 2.5–3 × wall apart, with 0.5–1.5° draft and a base radius. — Why: Thick ribs sink on the cosmetic face; tall thin ribs short-shot and stick. · Sources: xometry-ribs
- **MP-58** [SHOULD] Core bosses with a wall of 40–60 % of the base wall, outside Ø about 2 × the hole, draft 0.5–3°, and tie them to walls with ribs or gussets. — Why: Solid or thick bosses sink and void; isolated tall bosses crack under screw torque. · Sources: protolabs-boss, practice · Tool check: MLD-03
- **MP-59** [SHOULD] Radius inside corners ≥ 0.5 × wall and make the outside radius = inside radius + wall. — Why: Sharp corners concentrate stress, block flow and cause cracking at the corner. · Sources: practice, xometry-ribs · Tool check: MLD-04
- **MP-60** [SHOULD] Avoid undercuts; otherwise use pass-through cores with ≥ 3° shut-off draft, side actions or lifters within the molder's size limits. — Why: Each slide or lifter adds tool cost, maintenance and cycle time. · Sources: protolabs-im (Draft table; side core limits) · Tool check: MLD-07
- **MP-61** [SHOULD] Mark A-surfaces and where gate, parting line, ejector pin marks and vestige are acceptable; have the molder confirm them in DFM. — Why: Gate and ejector marks on a cosmetic face are a common rejection. · Sources: practice
- **MP-62** [TIP] Put molded text on faces parallel to the parting plane, raised 0.25–0.5 mm on the part (cut into the tool), sans-serif with stroke ≥ 0.5 mm. — Why: Text on drafted side walls drags; recessed part text needs raised tool detail that is costly to machine or edit. · Sources: practice
- **MP-63** [SHOULD] Allow resin tolerance of at least ±0.002 mm/mm plus about ±0.08 mm tool tolerance; keep critical dimensions few and in one tool half. — Why: Shrink varies with resin, flow and section; tight dims everywhere need costly tool tuning. · Sources: protolabs-im ('Tolerances')
- **MP-64** [MUST] Keep snap-fit strain within the resin's permissible short-term strain (e.g. PC 4 %, PC/ABS 2.5 %, 10–20 % GF PC 2.0–2.2 %); use 60 % of it for repeated assembly. — Why: Over-strained snaps crack at the root on first assembly or after a few cycles. · Sources: bayer-snapfit (Table 1 and Table 2) · Tool check: MLD-11
- **MP-65** [SHOULD] Choose the resin family for the function (PC or PC/ABS for impact housings, PA-GF for stiffness, POM for sliding, PP for living hinges) and state UL94 and colour. — Why: A resin chosen by habit fails impact, creep, chemical or flame requirements. · Sources: practice
- **MP-66** [MUST] Apply a UL94 flame class only at walls ≥ the thickness the resin was rated at. — Why: A V-0 rating at 1.5 mm does not hold on a 1.0 mm wall; certification fails. · Sources: practice · Tool check: MLD-05

### High-pressure die casting

- **MP-67** [MUST] Keep HPDC walls thin and uniform, typically 1.0–5.0 mm (≈ 1.5–4.5 mm for A380), with the thickness range within 2 × the thinnest wall. — Why: Thick or uneven sections trap shrink porosity and lengthen solidification and cycle time. · Sources: nadca-4a-2021, practice (4A-5; 4A-36 §1.1) · Tool check: CST-01
- **MP-68** [MUST] Draft cast walls about 1–2° and give inside walls (cores) about twice the draft of outside walls. — Why: Metal shrinks onto cores; too little draft drags, solders and damages the die. · Sources: nadca-4a-2021, cwm-diecast (NADCA 4A-21 'Draft requirements') · Tool check: CST-02
- **MP-69** [MUST] Radius every corner: fillets typically 3.5 mm (≥ 1.5 mm) and corner radii 1.5 mm (≥ 0.5 mm) on large castings. — Why: Sharp corners hinder flow, crack the die and concentrate stress in the casting. · Sources: nadca-4a-2021, cwm-diecast (NADCA 4A-36 §2) · Tool check: CST-03
- **MP-70** [MUST] Machine only datums, bores, threads and sealing faces; keep machining stock minimal (≥ 0.25 mm, ≤ 1.5 mm on large castings) to stay in the dense skin. — Why: Deep cuts open sub-surface porosity on sealing faces and threads. · Sources: nadca-4a-2021, cwm-diecast (NADCA 4A-34; 4A-37 §5) · Tool check: CST-05
- **MP-71** [SHOULD] Place casting datums in the same die half as the features to be machined, and show both the cast and the machined dimension. — Why: Datums across the parting line add parting-line shift to every machined feature. · Sources: nadca-4a-2021, cwm-diecast (NADCA 4A-34)
- **MP-72** [MUST] Mark zones where porosity is unacceptable (seal faces, tapped holes) and specify X-ray level, vacuum assist or impregnation for pressure-tight parts. — Why: Zero porosity is not achievable; unmarked critical zones are found leaking at test. · Sources: cwm-diecast, nadca-4a-2021 (CWM §3 'Minimizing part porosity')
- **MP-73** [SHOULD] Show where gate, overflow, parting-line trim and ejector-pin marks (≈ +1.5 to −0.8 mm) are allowed; keep cosmetic faces in the cover half. — Why: Trim and ejector marks on functional or cosmetic faces are rejected at inspection. · Sources: nadca-4a-2021, cwm-diecast (NADCA 4A-37 §6–7; CWM §2)
- **MP-74** [SHOULD] Use NADCA standard linear tolerances by default (Al: ±0.25 mm up to 25 mm, plus ±0.025 mm per extra 25 mm) and add parting-line and moving-component allowances. — Why: Precision tolerances everywhere raise die cost and shorten die life. · Sources: nadca-4a-2021, cwm-diecast (NADCA Table S-4A-1)
- **MP-75** [SHOULD] Core holes parallel to the die draw; on large castings keep cored holes ≥ 6 mm Ø and L/D ≤ 4 below 12.5 mm Ø (≤ 10 above). — Why: Slender core pins bend or break; cored holes reduce machining and porosity. · Sources: nadca-4a-2021 (4A-36 §3)

### Aluminium extrusion

- **MP-76** [SHOULD] Use 6060/6063 for intricate or decorative sections and 6005A/6061/6082 for structures, multiplying the minimum wall by 1.25 for the structural alloys. — Why: Harder alloys extrude slower and need thicker walls; a wrong alloy fails strength or finish. · Sources: aac-extrusion-manual (Table 2; Graph 1 notes)
- **MP-77** [MUST] Size walls from the circumscribing circle (typical ≥ 1.2 mm to CCD 100, 1.5 mm to 150, 2.0 mm above); walls below 1.2 mm need special presses. — Why: Thin walls in large sections tear, distort or are not quoted. · Sources: aac-extrusion-manual, practice (Graph 1 note 3) · Tool check: EXT-01
- **MP-78** [MUST] Keep walls as uniform as possible (≤ 2:1) and blend thickness changes with radii. — Why: Thick-thin junctions distort, break dies and leave streaks visible after anodize. · Sources: aac-extrusion-manual, aec-key-design ('Thickness'; design tips) · Tool check: EXT-02
- **MP-79** [MUST] Keep slot and channel aspect ratio (area / gap²) ≤ 3:1, lower when the gap is below 3 mm. — Why: The die tongue forming the slot breaks under pressure at higher ratios. · Sources: aac-extrusion-manual, aec-key-design ('Slots', Figure 5) · Tool check: EXT-03
- **MP-80** [SHOULD] Keep the CCD small: most economical below about 200 mm (8 in), ideally with mass ≤ 4.5 kg/m (3 lb/ft); very large sections need rare presses. — Why: Large CCD sections need bigger presses and dies, few suppliers, and cost more per kg. · Sources: aec-key-design, aac-extrusion-manual (AEC 'CCD') · Tool check: EXT-06
- **MP-81** [SHOULD] Radius all corners (≥ 0.5 mm) and avoid knife edges; use a blunt or rounded tip. — Why: Sharp corners shorten die life and show lines under paint; knife edges come out wavy. · Sources: aac-extrusion-manual ('Corners'; 'Avoid knife edges') · Tool check: EXT-04
- **MP-82** [SHOULD] Minimise hollows: widen openings to make semi-hollows, keep voids symmetric and small. — Why: Each hollow needs a porthole or bridge die; fragile tongues raise cost and scrap. · Sources: aac-extrusion-manual, aec-key-design (Section classification; design tips) · Tool check: EXT-05
- **MP-83** [SHOULD] Apply EN 755-9 (or ANSI H35.2) standard section tolerances, saw-cut length about ±0.5 mm, and machine features that need tighter tolerance. — Why: Asking extrusion tolerances tighter than the standard means die trials and rejects. · Sources: en-755-9, practice · Tool check: EXT-11

### Additive manufacturing (FDM, SLA, SLS/MJF, metal LPBF)

- **MP-84** [SHOULD] Choose the AM process for the need: FDM for large cheap fixtures, SLA for fine smooth detail, SLS/MJF for functional nylon without supports, LPBF for complex metal. — Why: A mismatched process gives weak, rough or expensive parts. · Sources: hubs-am-rules, practice · Tool check: AM-10
- **MP-85** [MUST] Keep walls above the process minimum: FDM 1.0 mm, SLA 0.4–0.6 mm, SLS 0.76 mm, MJF 0.5 mm (0.9 mm advised), LPBF 0.4 mm (1 mm advised). — Why: Thinner walls fail to print, warp, or break during depowdering or support removal. · Sources: uzh-fdm, formlabs-specs, protolabs-nylon-am, hubs-am-rules, practice · Tool check: HSG-01
- **MP-86** [SHOULD] Keep holes and pins above the process minimum: FDM holes 2 mm and pins 3 mm, SLA holes 0.8 mm, SLS holes 1.5 mm. — Why: Small holes close up and thin pins break; ream or drill critical holes afterwards. · Sources: uzh-fdm, formlabs-specs, hubs-am-rules · Tool check: HSG-08
- **MP-87** [SHOULD] Respect overhang limits: FDM ≤ 45° from vertical, SLA ≥ 19° from level and ≤ 3 mm unsupported, LPBF ≥ 45° with bridges ≤ 2 mm and channels ≤ 8 mm (teardrop). — Why: Unsupported overhangs sag or fail; supports scar surfaces and cost removal time. · Sources: uzh-fdm, formlabs-specs, protolabs-dmls · Tool check: AM-13
- **MP-88** [SHOULD] Set and state the build orientation: main loads in the layer plane (FDM is weakest across layers), critical faces up or horizontal, supports off functional faces. — Why: Layered parts are anisotropic; a load across layers splits them. · Sources: protolabs-dmls, practice
- **MP-89** [MUST] Give enclosed cavities escape holes: SLA drain holes ≥ 3.5 mm, powder processes at least two openings on opposite sides. — Why: Trapped resin or powder adds mass, cracks the part or contaminates the product. · Sources: formlabs-specs, protolabs-nylon-am, practice · Tool check: AM-14
- **MP-90** [SHOULD] Leave clearance between printed mating parts: FDM 0.5 mm, SLA 0.5 mm, SLS 0.3 mm; keep gaps ≥ 0.76 mm in SLS/MJF so features do not fuse. — Why: Tighter gaps fuse moving parts together or need fitting by hand. · Sources: uzh-fdm, formlabs-specs, hubs-am-rules, protolabs-nylon-am · Tool check: HSG-12
- **MP-91** [SHOULD] Shell thick nylon sections to about 2.5–3.2 mm uniform walls; expect warp on SLS/MJF parts longer than about 180 mm. — Why: Thick sections hold heat, distort and cost powder and time. · Sources: protolabs-nylon-am · Tool check: AM-02
- **MP-92** [MUST] For metal LPBF expect ±0.1–0.2 mm + 0.005 mm/mm; add machining stock on fits and seal faces, tap threads after print, and plan stress relief (and HIP for fatigue). — Why: As-built surfaces and holes are rough and inaccurate; residual stress distorts the part off the plate. · Sources: protolabs-dmls · Tool check: AM-16

### Surface treatments and finishes

- **MP-93** [MUST] Call every finish by specification, type, class and thickness on the drawing (e.g. 'ANODIZE PER MIL-PRF-8625, TYPE II, CLASS 2, BLACK'). — Why: An unspecified finish is quoted differently by each shop and cannot be inspected. · Sources: mil-a-8625f, nasa-prc-5006, nasa-prc-5002 (PRC-5006 §2 drawing note)
- **MP-94** [SHOULD] Pick anodize thickness from the type: Type II about 1.8–25 µm, Type III 13–114 µm; Type III defaults to 51 µm ±20 % when unspecified. — Why: Unspecified hard anodize thickness gives unexpected growth and interference on fits. · Sources: mil-a-8625f, nasa-prc-5006 (MIL-A-8625F Table IV, 3.7.2.1; PRC-5006 §3.1)
- **MP-95** [MUST] Allow for coating growth: each anodized surface grows about half the coating thickness, a 60° thread pitch diameter grows 4 × that; give machine-to and final dimensions. — Why: Fits, bores and threads end up undersize or interfering after hard anodize. · Sources: mil-a-8625f, nasa-prc-5006 (MIL-A-8625F 6.10.1–6.10.2)
- **MP-96** [SHOULD] Radius edges and inside corners before anodize: about 0.8 mm for 25 µm and 1.6 mm for 51 µm coatings; do not leave chamfers with sharp edges. — Why: Anodic coatings void and chip at sharp edges, leaving bare spots that corrode. · Sources: mil-a-8625f, nasa-prc-5006 (MIL-A-8625F 6.10.3, Table III)
- **MP-97** [SHOULD] Do not hard-anodize threads; avoid Type III on alloys above 5 % copper, and choose 6060/6063 over 6061/6082 for decorative anodize. — Why: Hard coat galls threads; high-copper alloys coat poorly; 6061 colour varies. · Sources: nasa-prc-5006, mil-a-8625f, aac-extrusion-manual (PRC-5006 §3.1; MIL-A-8625F 3.4.3; AAC Table 7)
- **MP-98** [SHOULD] Show masked areas (bonding points, bores, threads) and allowed rack contact points on the drawing; anodize is an electrical insulator. — Why: Contacts leave bare spots in the wrong place; unmasked bonding faces break grounding. · Sources: nasa-prc-5006, mil-a-8625f, practice (PRC-5006 §2 (contact points))
- **MP-99** [SHOULD] Passivate machined stainless steel after machining per AMS 2700 / ASTM A967 with a lot test (water immersion, humidity, 2 h salt spray or copper sulfate); never nitrided or carburized steel. — Why: Free iron from tooling rusts; passivating case-hardened steel causes pitting. · Sources: nasa-prc-5002, ams-2700, astm-a967 (PRC-5002G §6.1–6.2)
- **MP-100** [SHOULD] Allow 0.05–0.13 mm per side for powder coat, keep holes ≥ 1 mm, add a hang hole ≥ 1.6 mm, and mask or chase threads and contact faces. — Why: Powder fills small holes and threads and changes fits; unhung parts get bare spots. · Sources: sendcutsend-powder
- **MP-101** [SHOULD] For plated high-strength steel (≥ about 39 HRC) require a hydrogen-embrittlement relief bake, and state plating thickness and passivate colour. — Why: Hydrogen from plating makes hard steel parts crack under load days later. · Sources: practice

### Process plan (routing) and shop response

- **MP-102** [SHOULD] Write the routing as numbered operations with machine and work centre (e.g. 10 saw, 20 mill OP1, 30 mill OP2, 40 deburr, 50 inspect, 60 finish, 70 hardware, 80 final inspect). — Why: Without a routing, cost, lead time and inspection points cannot be reviewed. · Sources: practice
- **MP-103** [MUST] Machine datum features first and locate every later operation from them; keep features that relate tightly in one setup. — Why: Re-locating on non-datum faces adds error between related features. · Sources: hubs-cnc-design, nadca-4a-2021, practice (Hubs 'Machine setups'; NADCA 4A-34)
- **MP-104** [SHOULD] Define how each operation holds the part (vise, soft jaws, fixture, tabs) and leave clamping stock or tabs where there are no parallel faces. — Why: Parts that cannot be held are re-fixtured at the shop's cost, or quoted 'no bid'. · Sources: practice
- **MP-105** [MUST] Sequence heat treatment before finish machining of fits, and finish before press-in hardware: machine → deburr → clean → coat with masking → hardware → final inspect. — Why: Wrong order distorts fits, coats threads or loosens inserts. · Sources: practice, protolabs-sm-7ways, nasa-prc-5006
- **MP-106** [SHOULD] Place inspection points after the operations that create critical features (first-off, in-process, final) and list each critical characteristic with method and gauge. — Why: Defects found only at final inspection waste all downstream work. · Sources: practice
- **MP-107** [SHOULD] Require a first article inspection report (ballooned drawing with measured values) on the first lot and after any design or process change. — Why: Without FAI, systematic errors reach the assembly line on the whole lot. · Sources: as9102, practice
- **MP-108** [MUST] Send the RFQ package to the shop, request its DFM feedback, and record each response (accepted change, waiver, rejection) against the rule it concerns. — Why: Shop feedback ignored or lost reappears as nonconformances and delays. · Sources: practice

### Deliverables for review and ordering

- **MP-109** [MUST] Deliver a STEP model (AP242 with PMI if possible) and a 2D drawing with title block, material and temper, finish, general tolerance and revision. — Why: Shops quote from STEP and drawing; missing notes make the quote ambiguous. · Sources: practice
- **MP-110** [SHOULD] Add process-specific data: flat pattern DXF and bend table (sheet), draft, parting line and gates (molding), cast vs machined views (casting), build orientation (AM). — Why: Process data missing from the package is guessed by the shop, often wrongly. · Sources: practice, sendcutsend-laser, nadca-4a-2021

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
