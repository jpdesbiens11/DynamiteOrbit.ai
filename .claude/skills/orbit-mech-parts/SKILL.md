---
name: orbit-mech-parts
description: Mechanical part design for manufacturing (DFM) and process plan. When the AI designs or modifies a manufactured mechanical part (machined, sheet, cut, molded, cast, extruded or printed), its finish, drawing and routing. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# Mechanical part design for manufacturing (DFM) and process plan

> DynamiteOrbit.ai skill `mech-parts` — 38 rules applied (16 MUST, 22 SHOULD, 0 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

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

### The skill of the process

- **MP-111** [MUST] Follow the skill of the part's process as well as this one (cnc-machining, sheet-metal, laser-cutting, extrusion, injection-molding, hpdc, sand-casting, lpdc, permanent-mold, am-polymer, am-metal); its rules prevail on the process. — Why: The process sets the walls, radii, holes, draft and tolerances; general part rules alone miss them. · Sources: practice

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

## Lessons learned

What earlier projects learned in this trade (DynamiteOrbit.ai › Produit › Expérience : the base memory of the platform, the team's, this project's — confirmed by a person ; written in French, as the memory). Take them as house rules ; when one does not apply here, say why.

- **XP-103** (base, already checked by the tool since v0.336.0) Une façade faite pièce donne à la pièce qui la porte sa face d'accueil (même clé), dans la même étape : l'assemblage l'accouple sur son marquage. — *Une façade imprimée faite pièce à part, posée sur une face d'un boîtier.* Source : Constat sur l'exemple fictif de la plateforme. (own)

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
