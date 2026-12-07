---
name: orbit-assembly
description: Assembly design: DFA, interfaces, fasteners, tolerance stack-ups. When the AI designs or changes a mechanical or mechatronic assembly: part split, joints, interfaces, fasteners, seals, harness routing, stack-ups, mass and the assembly BOM. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# Assembly design: DFA, interfaces, fasteners, tolerance stack-ups

> DynamiteOrbit.ai skill `assembly` — 71 rules applied (40 MUST, 29 SHOULD, 2 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

When the AI designs or changes a mechanical or mechatronic assembly: part split, joints, interfaces, fasteners, seals, harness routing, stack-ups, mass and the assembly BOM.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### Intent, inputs and product structure

- **ASM-01** [MUST] Write the assembly intent before choosing joints: function, envelope, mass budget, environment (temperature, vibration, ingress), service life, production volume and who services it. — Why: Joints chosen without loads, environment and volume are reworked at review; the reviewer asks for the requirement behind each choice. · Sources: practice
- **ASM-02** [SHOULD] Structure the BOM in levels: top assembly, sub-assemblies that can be built and tested alone, then parts; give each sub-assembly its own part number and drawing. — Why: A flat BOM hides build order, blocks sub-assembly test and makes change control and spares impossible. · Sources: mit-2875-dfa, practice (slide 13)
- **ASM-03** [MUST] Track the mass of every part with its maturity (estimated, calculated, measured) and a growth allowance; report predicted mass against the declared budget. — Why: Untracked mass growth is found at integration, when redesign is most expensive. · Sources: mab-aerospace, nesc-mass-growth, aiaa-s-120a (MAB task 2.3.7-1-5/-6) · Tool check: GEN-04
- **ASM-04** [SHOULD] Compute the assembly centre of mass (and inertias when it moves, mounts on isolators or is carried) and state it on the assembly drawing with the coordinate frame used. — Why: Unknown CG gives tipping, unbalanced isolators and handling injuries; reviewers ask for it on any product that is lifted or mounted. · Sources: mab-aerospace, practice (MAB task 2.3.7-1-9)

### Design for assembly (DFA)

- **ASM-05** [SHOULD] Justify every part as separate: it moves relative to the others, must be a different material, or must be separate to allow assembly, disassembly or service. Otherwise merge it. — Why: Each extra part adds a drawing, a supplier, an inspection and an assembly step; part count is the first DFA comment. · Sources: dfma-com, mit-2875-dfa, boothroyd-dfa (minimum-part criteria) · Tool check: DFA-06
- **ASM-06** [SHOULD] Keep wear items and consumables (seals, brushes, filters, batteries, fuses) as separate replaceable parts even when the three criteria would merge them. — Why: Merging a wear item into a larger part makes every repair replace the larger part. · Sources: dfma-com
- **ASM-07** [TIP] Estimate DFA efficiency = 3 × theoretical minimum part count / total assembly time (s); poor designs score about 5 %, good ones about 30 %. — Why: A number makes part-count and handling improvements comparable between design iterations. · Sources: mit-2875-dfa, boothroyd-dfa (slide 13)
- **ASM-08** [SHOULD] Choose one base part and build top-down in layers along one direction (−Z), without turning the assembly over. — Why: Reorienting the assembly adds time, fixtures and damage risk; reviewers flag bottom-up or sideways insertions. · Sources: mit-2875-dfa (slide 18) · Tool check: DFA-08
- **ASM-09** [SHOULD] Limit the assembly to 3 distinct insertion directions or fewer. — Why: Every new direction needs a reorientation or a second fixture. · Sources: mit-2875-dfa, practice · Tool check: DFA-07
- **ASM-10** [SHOULD] Add chamfers or lead-ins on every insertion (pins, shafts, spigots, tabs, holes that receive a part) so the part aligns itself before it is released. — Why: Without lead-ins parts jam or need fine positioning, slowing assembly and damaging seals and plating. · Sources: mit-2875-dfa, parker-oring (slide 18)
- **ASM-11** [MUST] Make each part self-locating by features (spigot, pilot, dowels, tabs, pockets) before any fastener goes in; parts over 2 kg get two locating features. — Why: A part held only by its screws must be held by hand while fastening and ends up misplaced within the hole clearance. · Sources: mit-2875-dfa, practice · Tool check: DFA-09
- **ASM-12** [MUST] Make a part symmetric when its orientation does not matter, and clearly asymmetric (keyed, poka-yoke) when it does; key any symmetric bolt pattern on a non-symmetric part. — Why: A part that fits in a wrong orientation will be assembled wrong in production. · Sources: mit-2875-dfa (slide 18) · Tool check: DFA-10
- **ASM-13** [MUST] Make every assembly point visible and reachable with a standard tool: free tool axis over each fastener and swing clearance for wrenches. — Why: A screw that cannot be reached or seen is stripped, cross-threaded or skipped. · Sources: mit-2875-dfa, practice (slide 18)
- **ASM-14** [SHOULD] Do not rely on adjustment at assembly (shims, drill on assembly, fit to suit); if an adjustment is unavoidable, define its range, method and how it is locked and recorded. — Why: Adjust-at-assembly makes quality depend on the fitter and is not repeatable in production. · Sources: mit-2875-dfa, practice (slide 7)
- **ASM-15** [TIP] Avoid parts that tangle or nest in bulk (open springs, thin clips, rings with gaps). — Why: Tangled parts cost handling time and are a known source of missing-part defects. · Sources: mit-2875-dfa (slide 18)
- **ASM-16** [MUST] Use standard catalogue fasteners and washers (ISO 4762, ISO 7380, ISO 4017, ISO 7089...) with supplier and exact part number; no custom fastener when a catalogue one fits. — Why: Custom fasteners add cost, lead time and a drawing; a fastener without MPN cannot be ordered. · Sources: nasa-std-5020b, practice (TFSR 26a) · Tool check: LIB-04
- **ASM-17** [SHOULD] Limit fastener variety to 3 references (size × length) or fewer per assembly and one drive type where possible. — Why: Each extra reference adds a bin, a tool change and a chance of the wrong screw in the wrong hole. · Sources: mit-2875-dfa, practice · Tool check: DFA-04
- **ASM-18** [SHOULD] Minimise fastener count; replace screws by integral features (tabs, snap-fits, hooks) only where loads, drop test and service allow; flag more than 4 fasteners per part on average. — Why: Screws cost more to install than to buy, but snap-fit designs that fail the drop test are a classic review finding. · Sources: mit-2875-dfa, dfma-com (slide 4) · Tool check: DFA-05

### Interfaces and locating

- **ASM-19** [MUST] Name every interface between parts, give it a key and its partner, and define its parameters once (interface table or ICD) so both sides derive from the same data. — Why: Interfaces defined twice drift apart; mismatched hole patterns are the most common assembly failure. · Sources: nasa-se-handbook · Tool check: IF-07
- **ASM-20** [MUST] Give both sides of a linked interface the same type and parameters, and change them together under one change; an interface change needs the agreement of both owners. — Why: A one-sided change breaks the mating part that was not reissued. · Sources: nasa-se-handbook · Tool check: DFA-03
- **ASM-21** [MUST] Tie every part instance to the fixed base part through mates; no part may float in the CAD assembly. — Why: An unconstrained part hides interferences and gives a wrong BOM position and CG. · Sources: practice · Tool check: DFA-01
- **ASM-22** [MUST] Mate every declared interface to its partner with a valid mate (existing interfaces, same type, opposite sides). — Why: An unmated interface means a hole pattern or connector has no counterpart and nobody checked the fit. · Sources: practice · Tool check: DFA-02
- **ASM-23** [MUST] Locate each part with a 3-2-1 scheme: primary face (3 points), secondary (2), tertiary (1), using the features that mate in the product; use the same features as drawing datums. — Why: Locating on non-functional features stacks extra tolerance into the function and breaks drawing-to-assembly consistency. · Sources: qualitymag-datums, practice
- **ASM-24** [MUST] Locate with one round pin in a hole and one pin in a slot (or a relieved diamond pin) aligned with the line between pins; never two tight round pins. — Why: Two round pins over-constrain the part and bind when hole spacing varies. · Sources: carrlane-pins, practice
- **ASM-25** [SHOULD] Place locating pins as far apart as the part allows; press them in one part and slip-fit them in the other. — Why: Close pins amplify angular error; pins loose in both parts do not locate. · Sources: practice
- **ASM-26** [MUST] Let bolts clamp and dowels, pilots or shear pins carry shear and position; add shear pins when friction at limit load cannot prevent slip. — Why: Bolts in clearance holes slip and loosen under cyclic shear; threads in the shear plane fail in fatigue. · Sources: nasa-std-5020b (4.3.1, 4.4.6)
- **ASM-27** [MUST] Check that no two parts share volume at nominal, and that the worst-case clearance of moving or close parts stays positive. — Why: Interference found at first build costs a re-machined part and a schedule slip. · Sources: practice · Tool check: ASM-01
- **ASM-71** [MUST] Couple the output of every part that drives (motor, servo, gearbox) and follow its chain to what it must drive: a coupling, a fit that carries torque (interference, key, flat, set screw) or a gear or belt relation with its ratio; a clearance fit turns free, and the output must not be tied rigidly to the frame that holds the part. — Why: An assembly can mount, solve and pass every joint check while its motor turns nothing; only a chain followed link by link shows it. · Sources: practice, amesweb-fits · Tool check: DFA-12

### Threaded fasteners

- **ASM-28** [MUST] Size clearance holes to ISO 273: medium series by default (M3 3.4, M4 4.5, M5 5.5, M6 6.6, M8 9, M10 11, M12 13.5 mm); fine for precise location, coarse for loose structures. — Why: Non-standard holes need special drills and give unknown position tolerance for the bolt pattern. · Sources: iso-273, is-1821 (ISO 273 clause 2 table) · Tool check: IF-05
- **ASM-29** [SHOULD] Chamfer clearance holes or use a washer so the hole edge clears the under-head fillet of the screw. — Why: A head seated on its fillet gives unreliable preload and can crack the head. · Sources: iso-273, is-1821, nasa-std-5020b (ISO 273 note; TFSR 22)
- **ASM-30** [MUST] Set thread engagement by internal-thread material: steel S235 1.0 d, cast iron 1.0 d, AW-6082-T6 1.4 d (8.8) or 1.6 d (10.9), soft Al alloys 2 d; use an insert in plastics. — Why: Short engagement strips the thread before the screw yields, so the joint fails hidden instead of visibly. · Sources: bossard-engaged-thread, vdi-2230, nasa-std-5020b, uf-shop-checklist (Bossard table (M6-M16 trials); 5020B 4.7.4) · Tool check: IF-02
- **ASM-31** [MUST] Make blind tapped holes deeper than the screw reach: the screw must neither bottom nor reach the incomplete threads at the hole bottom. — Why: A bottoming screw gives torque without preload and the joint loosens. · Sources: nasa-std-5020b, uf-shop-checklist (TFSR 25)
- **ASM-32** [MUST] Choose screw length so at least 2 thread pitches protrude beyond a nut, nut plate or insert, and so a prevailing-torque feature is fully engaged. — Why: Too short a screw leaves the lead threads or the locking element unengaged. · Sources: nasa-std-5020b (4.7.4, TFSR 23)
- **ASM-33** [SHOULD] Keep screw axis to part edge at 1.5 d or more (M4 6 mm, M5 7.5 mm, M6 9 mm, M8 12 mm). — Why: Holes near an edge tear out or bulge the wall when tightened. · Sources: bossard-surface-pressure (p. 54 recommended edge distance c) · Tool check: IF-01
- **ASM-34** [MUST] Specify a tightening torque from a target preload (T ≈ K·F·d, K ≈ 0.2 dry steel as a start), with tolerance in N·m, lubrication state and whether torque is applied to head or nut. — Why: A drawing without torque, tolerance and lube leaves preload to the fitter; the reviewer cannot verify the joint. · Sources: nasa-rp-1228, nasa-std-5020b, practice (RP-1228 torque formula; TFSR 26)
- **ASM-35** [SHOULD] Size the joint with the preload scatter of the tightening method: torque wrench ±25 % (NASA: 25 % lubricated, 35 % dry), turn-of-nut ±15 %, and 5 % relaxation in all-metal joints. — Why: Designs checked at nominal preload separate or yield at the scatter limits. · Sources: nasa-rp-1228, nasa-std-5020b (RP-1228 Table VII; 5020B Tables 1 and 3)
- **ASM-36** [MUST] For slip analysis use a friction coefficient no higher than 0.20 for clean, bare, dry metal and 0.10 for coated, anodised, painted or lubricated faces unless tested. — Why: Optimistic friction hides joint slip, which loosens screws and frets surfaces. · Sources: nasa-std-5020b (TFSR 14)
- **ASM-37** [MUST] Check the surface pressure under head or nut against the clamped material (AW-6082 360 MPa, AlSi9Cu3 cast 200-300 MPa); add a hardened washer when exceeded (M6 10.9 SHCS gives 427 MPa). — Why: Heads sink into soft material, preload relaxes and the screw loosens. · Sources: bossard-surface-pressure, vdi-2230 (pp. 53-55)
- **ASM-38** [MUST] Do not use split spring lock washers or tooth lock washers as a locking device. — Why: Spring washers are flat at full torque and do not lock; tooth washers scar the faces and start cracks and corrosion. · Sources: nasa-rp-1228 (Lockwashers)
- **ASM-39** [MUST] Give every fastener whose loss is harmful a locking feature that works without preload (prevailing-torque element, thread-locker, safety wire); a bolt used as a pivot gets a mechanical lock. — Why: Loose fasteners become foreign object debris or let parts separate. · Sources: nasa-std-5020b (TFSR 16, 17)
- **ASM-40** [SHOULD] Specify thread-locker by strength (removable for serviced joints, permanent otherwise), cleanliness and cure; verify locking on witness samples or by prevailing torque. — Why: Uncured or contaminated thread-locker gives no locking and is invisible after assembly. · Sources: nasa-std-5020b, nasa-rp-1228 (TFSR 18, 19; Table 4)
- **ASM-41** [MUST] Mate only compatible thread forms: never metric with inch, fine with coarse, or MJ/UNJ external with M/UN internal; default tolerance class 6H/6g. — Why: Mismatched threads seize, strip or give wrong preload for the torque. · Sources: nasa-std-5020b, bossard-engaged-thread (TFSR 21)
- **ASM-42** [SHOULD] Use threaded inserts (heat-set or ultrasonic in thermoplastics, wire-thread or key-locked in light alloys) where threads go into plastic, magnesium or soft aluminium, or are serviced often. — Why: Threads tapped in soft material wear out after a few service cycles. · Sources: nasa-rp-1228, practice (Inserts)
- **ASM-43** [MUST] Design heat-set insert holes per the insert maker: hole depth ≥ insert length + 2 pitches, boss Ø 2-3 × insert Ø, mating hole smaller than insert pilot Ø, +0.08 mm hole for ≥ 15 % filler. — Why: Wrong holes crack bosses, let inserts spin or pull the insert out (jack-out) when the screw is tightened. · Sources: spirol-inserts · Tool check: IF-04
- **ASM-44** [SHOULD] Use captive or retained fasteners on covers and panels opened in the field. — Why: Dropped screws are lost or fall inside live equipment as debris. · Sources: nasa-std-5020b, practice (4.6.1 rationale)
- **ASM-45** [SHOULD] Avoid stainless-on-stainless threads without anti-seize, a coating or a hardness difference. — Why: Austenitic stainless threads gall and seize, often on the first tightening. · Sources: nasa-rp-1228, practice (Table I (300-series stainless: galling))
- **ASM-46** [SHOULD] Where clamp load must be even (gaskets, flanges, bearing housings), specify a cross tightening sequence and incremental torque steps on the drawing. — Why: Tightening one screw fully at a time distorts flanges and leaks gaskets. · Sources: nasa-std-5020b (4.8.1)

### Snap-fits, adhesives, press fits and welds

- **ASM-47** [MUST] Size cantilever snap-fits so root strain stays within the material limit (PC 4 %, PC/ABS 2.5 %, PC-GF20 2 %), 60 % of it if opened often; root radius ≥ 0.4 mm. — Why: Over-strained hooks crack at the root on first assembly or after a few openings. · Sources: bayer-snapfit (Table 2; fillet section) · Tool check: MLD-11
- **ASM-48** [SHOULD] Give snap-fits that must be opened a defined release (tool slot or release angle) and test retention under drop and vibration. — Why: Snap-fits that pass assembly often fail the drop test or cannot be opened without breaking. · Sources: mit-2875-dfa, practice (slide 4)
- **ASM-49** [MUST] Load adhesive joints in shear or compression, never in peel or cleavage; to gain strength widen the bond rather than lengthen the overlap. — Why: Peel and cleavage concentrate stress at one edge; extra overlap adds almost no strength. · Sources: henkel-plastics (pp. 78-79)
- **ASM-50** [MUST] Specify the adhesive product, surface preparation (solvent wipe, abrade, wipe; plasma or primer for PE and PP), bondline thickness control and cure schedule. — Why: Bond failures come mostly from unprepared surfaces and uncontrolled bondlines, not from the adhesive. · Sources: henkel-plastics, practice (pp. 80-81)
- **ASM-51** [MUST] Specify press and slide fits with ISO 286 hole-basis classes: H7/g6 sliding, H7/h6 locational clearance, H7/k6 transition, H7/p6 locational interference, H7/s6 medium drive. — Why: A press fit given as plain ± tolerances cannot be checked against force, hoop stress or removal needs. · Sources: iso-286-1, amesweb-fits (preferred fits table)
- **ASM-52** [SHOULD] For welded or brazed assemblies give weld access, show welds with standard symbols, machine critical features after welding, and coat dissimilar-metal welds beyond the HAZ. — Why: Inaccessible or undefined welds are quoted blind; distortion moves features welded before machining. · Sources: mil-std-889c, practice (889C 5.2 f)

### Tolerance stack-ups

- **ASM-53** [MUST] Run a stack-up for every critical clearance, fit or alignment: draw the loop, and list each contributor with sign, nominal, tolerance and the drawing it comes from. — Why: Unanalysed critical gaps are the most frequent reviewer request and the cause of parts that do not assemble. · Sources: scholz-tolstack, practice
- **ASM-54** [MUST] Use worst case (sum of |a_i|·T_i) when every assembly must work, contributors are few, the gap is safety-critical or parts are not randomly mixed. — Why: Statistical results on short chains or selected parts give real non-assembly rates. · Sources: scholz-tolstack (section 3)
- **ASM-55** [SHOULD] Use RSS (root of sum of squares) only for independent, centred, stable processes with several contributors; inflate it (factor 1.5) when process data are unknown. — Why: RSS assumes centring and independence; in practice it is often optimistic. · Sources: scholz-tolstack (sections 4.1, 4.2 (Bender factor))
- **ASM-56** [SHOULD] Include every contributor: form and position tolerances, hole-to-fastener float, coating and plating thickness, gasket compression and thermal expansion at the temperature extremes. — Why: Stacks with sizes only miss the contributors that actually close the gap. · Sources: scholz-tolstack, practice (section 4.1 (thermal dependence))

### Galvanic corrosion and sealing

- **ASM-57** [MUST] Check each metal contact pair against the galvanic series (MIL-STD-889); avoid a small anode on a large cathode: fasteners must be the same metal or more noble than the parts. — Why: A small anodic fastener in a noble structure corrodes away quickly. · Sources: mil-std-889c (5.1.3, 5.2 a) · Tool check: LIB-03
- **ASM-58** [MUST] Where far-apart metals must touch, insulate them (non-absorbing washer or gasket), seal the faying edges, coat the joint, or plate the cathode with a compatible metal if it must conduct. — Why: Unprotected dissimilar joints corrode at the interface, losing clamp load and electrical bonding. · Sources: mil-std-889c (5.1.2, 5.2 a-e)
- **ASM-59** [SHOULD] Treat a dissimilar contact as exposed to the worst environment unless the enclosure is hermetically sealed and dry. — Why: Condensation reaches 'protected' interiors; humidity control is rarely assured. · Sources: mil-std-889c (5.2 g)
- **ASM-60** [MUST] Isolate carbon-fibre (graphite) composites from aluminium and steel: seal the faying edges and coat, or add an insulating layer such as a glass ply or film. — Why: Carbon is strongly cathodic and corrodes the aluminium it touches. · Sources: mil-std-889c, practice (A.3.13) · Tool check: LIB-03
- **ASM-61** [MUST] Design static O-ring glands to the seal maker's tables: squeeze ≤ 30 % and ≥ 0.2 mm, gland fill 60-85 % (≥ 10 % void), installed stretch ≤ 5 %. — Why: Wrong squeeze or overfill gives leaks, extrusion or seals that crack early. · Sources: parker-oring (3.5-3.7)
- **ASM-62** [MUST] Finish O-ring static sealing surfaces to ≤ 0.8 µm (32 µin) and gas face seals to ≤ 0.4 µm; give 10-20° lead-in chamfers and keep seals off threads and sharp edges at assembly. — Why: Rough or cross-machined faces leak; seals cut on edges leak from the first test. · Sources: parker-oring (4.1 (finish); installation guidelines (10-20° chamfer, sharp edges))
- **ASM-63** [SHOULD] Let a metal-to-metal stop or compression limiter carry the bolt load at gaskets; specify the compressed gasket thickness. — Why: A gasket that carries the bolt load creeps, preload relaxes and the joint leaks. · Sources: practice
- **ASM-64** [SHOULD] State the ingress protection target as an IP code (IEC 60529) and design every opening (seams, connectors, vents, buttons, cable glands) for it; verify by test. — Why: An IP rating claimed without a sealed path for each opening fails qualification. · Sources: iec-60529, practice

### Harness and cable routing

- **ASM-65** [MUST] Route harnesses with bend radius at least: 3 × OD (harness without coax), 6 × OD (with coax or AWG 8+), 10 × OD (polyimide); aim for 10 × OD. — Why: Tight bends crack insulation and shift coax impedance; reviewers check routing radii in the CAD. · Sources: nasa-std-8739-4a (Table 7-1)
- **ASM-66** [MUST] Give every connector and cable entry a strain relief (backshell, clamp, boot) and support the harness against vibration; protect it with grommets or edging at sharp edges. — Why: Unsupported wires fatigue at the contact; chafed insulation shorts to the chassis. · Sources: nasa-std-8739-4a (7.2.11, 7.2.20, 7.2.28-7.2.31)
- **ASM-67** [SHOULD] Reserve harness space in the CAD: routing path, clamp points, connector mating and unmating clearance and hand access; keep redundant circuits in separate bundles. — Why: Harnesses added after the mechanics are frozen get pinched, over-bent or block service. · Sources: nasa-std-8739-4a, practice (7.2.7, 8.1)
- **ASM-68** [SHOULD] Build the final bends into the harness so wires are not under tension once installed, and avoid splices (none within 2 harness diameters of a breakout). — Why: Wires under permanent tension break at terminations; splices are a common failure point. · Sources: nasa-std-8739-4a (8.1.2, 7.2.32-7.2.37)

### Service and documentation

- **ASM-69** [SHOULD] Make every part replaced in service (wear items, fuses, batteries, filters) reachable with standard tools without removing unrelated parts or disturbing calibrated joints. — Why: Service that needs a teardown costs more than the part and creates assembly errors in the field. · Sources: dfma-com, practice
- **ASM-70** [MUST] Put on the assembly documentation: fastener PNs, washer type and quantity, torque and tolerance, lubricant and where, thread-locker, sealants, sequence and inspection points. — Why: Without these the build cannot be repeated and the reviewer cannot check the joint design. · Sources: nasa-std-5020b (TFSR 26 a-g)

## Lessons learned

What earlier projects learned in this trade (DynamiteOrbit.ai › Produit › Expérience : the base memory of the platform, the team's, this project's — confirmed by a person ; written in French, as the memory). Take them as house rules ; when one does not apply here, say why.

- **XP-003** (base) Avant de poser un capteur dans un jour, vérifier que ses fils en sortent : le jour doit dépasser le rayon de courbure de ses fils. — *Un capteur de courant (un shunt) posé dans un jour étroit sous un moteur.* Source : Constat sur l'exemple fictif de la plateforme. (own)
- **XP-004** (base) Décider tôt, pour chaque harnais d'une carte qui part avec un couvercle : une boucle de service assez longue pour ouvrir, ou un débranchement avant d'ouvrir (et l'accès pour le faire). — *Une carte qui part avec son couvercle quand on ouvre le boîtier.* Source : Constat sur l'exemple fictif de la plateforme. (own)
- **XP-005** (base) Détromper un motif de vis quand la pièce n'est pas symétrique : un trou décalé, une goupille, ou un motif non symétrique. — *Un motif de vis symétrique sur une pièce qui ne l'est pas.* Source : Usage du DFA (poka-yoke : une pièce ne se monte que d'une façon) ; le constat sur l'exemple fictif. (usual)
- **XP-007** (base) Donner à chaque ouverture d'un boîtier fermé son étanchéité (joint, presse-étoupe, membrane) ; un évent reçoit une membrane ePTFE. — *Un boîtier fermé, tenu à une exigence d'étanchéité (IPX4).* Source : Usage de la conception des boîtiers étanches (évent à membrane microporeuse) ; le constat sur l'exemple fictif. (usual)
- **XP-011** (base) Les connecteurs déclarés sur un module acheté sont des exemples jusqu'à la lecture de sa fiche ; la fiche lue, la bibliothèque les porte et le dit. — *Un module du commerce acheté, ses connecteurs déclarés dans la bibliothèque pour le relier par un harnais.* Source : Constat sur l'exemple fictif de la plateforme. (own)
- **XP-102** (base, already checked by the tool since v0.334.0) Un joint vissé compare ses motifs là où les trous tombent et pose la pièce à la rotation qui les fait coïncider ; aucune : le joint est dit rompu. — *Un joint vissé entre deux motifs de trous, l'un miroité par l'accouplement.* Source : Constat sur l'exemple fictif de la plateforme. (own)

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
