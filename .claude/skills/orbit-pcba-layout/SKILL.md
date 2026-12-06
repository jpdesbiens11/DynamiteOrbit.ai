---
name: orbit-pcba-layout
description: PCB layout, DFM, DFA, DFT and fabrication package. When the AI places and routes a PCB, sets its stack-up and design rules, or prepares the fabrication and assembly package for ordering. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# PCB layout, DFM, DFA, DFT and fabrication package

> DynamiteOrbit.ai skill `pcba-layout` — 66 rules applied (35 MUST, 29 SHOULD, 2 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

When the AI places and routes a PCB, sets its stack-up and design rules, or prepares the fabrication and assembly package for ordering.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### Intent, inputs and rule set

- **PCL-01** [MUST] Collect before layout: board outline and mounting holes from the enclosure CAD, connector positions, height limits per zone, keep-outs, and the released schematic netlist. — Why: Placement redone after the enclosure check; connectors that do not line up with openings. · Sources: practice
- **PCL-02** [MUST] Give every non-trivial net a class with its current (A), working voltage to neighbours (V), impedance target (Ω) and isolation domain; derive widths and clearances from the class. — Why: Widths and gaps chosen by eye; HV or high-current nets sized like logic. · Sources: practice, ipc-2221b, ipc-2152
- **PCL-03** [MUST] Choose the IPC class and state it: Class 2 (dedicated service) by default; Class 3 only when downtime is not tolerable or the environment is harsh. Call it for board (IPC-6012) and assembly (IPC-A-610). — Why: Class 3 by habit costs money and fab options; with no class stated the fab builds to its own default. · Sources: ipc-pcba-guidance, ipc-a-610, ipc-6012 (Classification p.4)
- **PCL-04** [MUST] Pick the fab and assembler service tier first, load its capability numbers as DRC rules, and design one step above its minimums (e.g. 0.15 mm track/space where 0.10 mm is allowed). — Why: Designs at the fab limit lose yield and get DFM holds or extra cost. · Sources: jlc-pcb-cap, ec-class, pcbway-cap

### Board outline, size, thickness and mounting holes

- **PCL-08** [MUST] Provide at least two mounting or tooling holes (three or four on boards over about 100 mm), placed on the enclosure grid and clear of parts. — Why: Board flexes or rattles in the enclosure; no datum for fixtures. · Sources: practice · Tool check: PCBA-54
- **PCL-09** [MUST] Size holes for the screw (e.g. 3.2 mm for M3) and keep copper of other nets and components out of the screw head or washer area + 0.5 mm, on both sides. — Why: Screw head shorts a trace or crushes a part; chassis potential reaches a signal. · Sources: practice · Tool check: PCBA-23
- **PCL-11** [MUST] Keep components ≥1 mm from the board edge (more next to V-score or tab breaks); only edge connectors may reach or overhang the edge. — Why: Parts hit conveyor rails or crack at depanelization; DFM hold. · Sources: jlc-pcba-faq2, practice · Tool check: PCBA-22

### Placement

- **PCL-17** [MUST] Place connectors at the board edge, aligned with enclosure openings, mating face outward; group external I/O on as few edges as possible. — Why: Cables cross the board; ESD and noise enter the middle of the circuit. · Sources: practice, ti-slva680
- **PCL-18** [SHOULD] Place by power and signal flow: input connector → protection → filter → converter → loads, keeping the power path short and wide and out of analog areas. — Why: Long power paths add drop, heat and coupling into sensitive circuits. · Sources: practice, ti-slyt614
- **PCL-19** [MUST] Place each decoupling capacitor at its IC power pin, smallest value closest, ideally ≤2 mm and never over 4 mm, with its GND via at the capacitor pad. — Why: Remote decoupling leaves loop inductance; the IC resets, oscillates or radiates. · Sources: ti-slla284, practice (SLLA284 Fig. 4-12) · Tool check: PCBA-36
- **PCL-20** [MUST] For a buck converter place and route in order: input capacitor at VIN/PGND, inductor and SW node, output capacitor and sense pin, then small-signal parts; no vias in the power loop. — Why: Parasitic inductance in the input loop causes voltage spikes, jitter or IC failure. · Sources: ti-slyt614 (Steps 1–4)
- **PCL-21** [SHOULD] Spread heat-dissipating parts and keep electrolytics, crystals, references and sensors away from them and from each other's hot spots. — Why: Hot spots shorten capacitor life and shift precision parts. · Sources: practice
- **PCL-27** [MUST] Keep each isolated domain's parts grouped on its own side of the barrier; nothing from another domain inside its island, on either side. — Why: A part of the wrong domain bridges the barrier and voids the isolation. · Sources: ti-slla284 · Tool check: PCBA-08

### Grounding and return paths

- **PCL-28** [MUST] Use one continuous GND plane as the reference for all circuits; partition analog and digital by placement, not by splitting the plane. — Why: Split planes force return currents around the gap, causing emissions and crosstalk. · Sources: ti-slyt499, ti-spraar7
- **PCL-29** [SHOULD] Tie an ADC/DAC's AGND and DGND pins together at the device to the same low-impedance plane, with short connections. — Why: Impedance in the DGND connection injects digital noise into the analog front end. · Sources: ti-slyt499
- **PCL-30** [MUST] Never route a fast signal across a plane split, slot, void or merged via anti-pads; if unavoidable, place a stitching capacitor (≤1 µF) across the gap at the crossing. — Why: The return loop opens: radiated emissions, crosstalk and impedance jumps. · Sources: ti-spraar7, ti-slyt499, ti-slla284 (SPRAAR7 2.4; SLLA284 Fig. 4-11)
- **PCL-31** [SHOULD] When a fast signal changes reference plane, place a GND stitching via within 5 mm (200 mil) of the signal via, closer is better. — Why: Return current has no path between planes and spreads as noise. · Sources: ti-spraar7 (2.4, Fig. 2-11)
- **PCL-32** [SHOULD] On 2-layer boards fill free areas with GND pour, stitch top and bottom pours with vias every ≤10 mm, and delete unconnected copper islands. — Why: Floating copper islands act as antennas; broken pours lengthen return paths. · Sources: practice
- **PCL-33** [SHOULD] For switching regulators keep a power ground for power parts and a quiet ground for feedback/soft-start parts, joined at one point (usually the exposed pad). — Why: Power-ground noise in the feedback ground causes poor regulation and jitter. · Sources: ti-slyt614 (Step 5)
- **PCL-34** [SHOULD] Decide and document how chassis, shield and circuit GND join: at the I/O connector, next to the TVS ground, by direct bond or by a capacitor/RC. — Why: Undefined chassis bonding sends ESD and cable noise through the logic ground. · Sources: ti-slva680, practice (1)

### Routing

- **PCL-35** [MUST] Route 100 % of the nets: zero unrouted ratsnest and zero DRC errors before release; every waiver written in the notes. — Why: One missing link makes the board dead on arrival. · Sources: practice · Tool check: PCBA-04
- **PCL-36** [MUST] Size current-carrying traces from IPC-2152 for ≤10 °C rise at local ambient, actual copper and layer; check voltage drop; neck down only briefly to enter a small pad. — Why: Undersized traces overheat or drop voltage; the old IPC-2221 chart misses planes and board effects. · Sources: ipc-2152, sierra-2152 · Tool check: PCBA-03
- **PCL-37** [SHOULD] Use enough vias for the current: start at one standard via per ampere, placed in parallel at the pad, more where space allows. — Why: A single via in a power path becomes the hot spot and the drop. · Sources: ti-slyt614, sierra-2152 (SLYT614 Step 5)
- **PCL-38** [MUST] Route differential pairs together, symmetric, same layer and same via count; match intra-pair length with serpentines at the mismatched end. — Why: Skew and asymmetry convert differential signal to common-mode noise. · Sources: ti-spraar7 (2.3, 3.3)
- **PCL-39** [SHOULD] Keep differential pairs ≥5 × trace width from other pairs, ≥0.75 mm (30 mil) from other signals and ≥1.25 mm (50 mil) from clocks. — Why: Crosstalk into or from the pair. · Sources: ti-spraar7 (3.1)
- **PCL-40** [SHOULD] Length-match only where timing needs it (intra-pair, buses with a stated skew budget); do not add serpentines to slow or unrelated nets. — Why: Needless meanders cost space and add coupling. · Sources: ti-spraar7, practice (2.3)
- **PCL-41** [SHOULD] Put no test points or stubs on high-speed differential pairs and keep via stubs under 0.38 mm (15 mil). — Why: Stubs resonate and add insertion loss. · Sources: ti-spraar7 (3.2, 3.6)
- **PCL-42** [MUST] Connect pads to planes and pours with thermal reliefs (spokes) for soldering, except thermal vias and high-current pads that need a solid connection. — Why: Solid plane pads cause cold joints; spoked thermal pads lose heat. · Sources: ipc-2221b, ti-slma002 (IPC-2221B 9.1.3)
- **PCL-43** [TIP] Add teardrops at pad and via junctions for traces ≤0.2 mm and for Class 3 boards. — Why: Drill wander cuts the trace at the pad; teardrops keep the joint. · Sources: altium-class3
- **PCL-44** [SHOULD] Route feedback and sense traces as Kelvin lines from the regulation point, away from SW nodes, inductors and high di/dt loops. — Why: Noisy feedback causes regulation error and jitter. · Sources: ti-slyt614 (Steps 3–4)

### High voltage and isolation on copper

- **PCL-45** [MUST] Space external uncoated conductors per IPC-2221B Table 6-1 B2 at the voltage between nets: ≤30 V 0.1 mm; 31–150 V 0.6 mm; 151–300 V 1.25 mm; 301–500 V 2.5 mm; +0.005 mm/V above 500 V. — Why: Arcing or tracking between HV and neighbours. · Sources: ipc-2221b, ema-clearance (Table 6-1 col. B2) · Tool check: PCBA-14
- **PCL-46** [SHOULD] For internal layers use B1: ≤30 V 0.05 mm; 31–100 V 0.1 mm; 101–300 V 0.2 mm; 301–500 V 0.25 mm; +0.0025 mm/V. Route HV inner when space is tight, keeping pads at external spacing. — Why: Inner spacing applied to outer pads or vias breaks the external rule. · Sources: ipc-2221b, ema-clearance (Table 6-1 col. B1) · Tool check: PCBA-02
- **PCL-47** [SHOULD] With conformal coating use A5: ≤100 V 0.13 mm; 101–300 V 0.4 mm; 301–500 V 0.8 mm; +0.00305 mm/V; coat both sides that carry this copper. — Why: Coated spacing on an uncoated area is a safety defect. · Sources: ipc-2221b, ema-clearance (Table 6-1 col. A5) · Tool check: PCBA-60
- **PCL-48** [MUST] Where a product safety standard applies (IEC 62368-1, IEC 61010-1, IEC 60335-1), take creepage and clearance from it for the insulation grade; keep the larger of it and IPC-2221B. — Why: IPC-2221B is not a safety standard; certification fails on creepage. · Sources: iec-62368-1, iec-60664-1
- **PCL-49** [MUST] Declare the working voltage and insulation grade (functional, basic, reinforced) between every pair of isolated domains. — Why: Barrier widths cannot be checked without a declared voltage. · Sources: iec-60664-1, practice · Tool check: PCBA-09
- **PCL-50** [MUST] Keep copper of two isolated domains apart by at least the required creepage and clearance at their working voltage, on every layer. — Why: Isolation exists in the schematic only. · Sources: ipc-2221b, iec-60664-1 · Tool check: PCBA-06
- **PCL-51** [MUST] Keep the band between an isolator's two pin rows free of tracks, vias, pads, planes and pours on all layers, inner layers included. — Why: Inner-layer copper under the isolator shortens the insulation distance. · Sources: ti-slla284 (4.3, Fig. 4-1) · Tool check: PCBA-07
- **PCL-52** [SHOULD] Where surface distance is short, add a routed slot ≥1 mm wide across the barrier (JLCPCB non-plated slot min 1.0 mm), without weakening the board. — Why: Contamination bridges a flat gap; a slot breaks the tracking path. · Sources: ti-slla284, jlc-pcb-cap (SLLA284 4.3)
- **PCL-53** [MUST] Keep HV copper away from mounting holes, screws, board edges and metal parts by the creepage to chassis or protective earth. — Why: HV reaches the enclosure through a screw or bracket. · Sources: practice, iec-60664-1

### Thermal

- **PCL-54** [MUST] Solder exposed pads to a thermal land with vias to an inner plane: drill ≤0.33 mm, about 5–9 vias for a small die, solid connections (no spokes). — Why: Unsoldered or spoked pads raise junction temperature far above the datasheet θJA. · Sources: ti-slma002 (2.3–2.4)
- **PCL-55** [SHOULD] Stop solder wicking in thermal vias: fill/plug them, or tent from the component side with a mask cap ≥ via diameter + 0.1 mm. — Why: Solder flows down the vias, leaving voids under the pad. · Sources: ti-slma002 (2.4)
- **PCL-57** [SHOULD] Give power parts the copper area the datasheet θJA assumes, spread heat on both outer layers with via arrays, and check junction temperature at max ambient. — Why: Parts run hotter than their rating on a small pour. · Sources: ti-slma002, practice

### EMC layout

- **PCL-58** [MUST] Minimize every switching converter's hot loop (input cap–switch–GND) and keep the SW node copper as small as the current allows. — Why: The SW node and hot loop are the main radiated EMI sources. · Sources: ti-slyt614 (Steps 1–2)
- **PCL-59** [MUST] Place input filters (ferrite, common-mode choke, X/Y capacitors) at the connector, with nothing noisy routed between the connector and the filter. — Why: Noise couples past a filter placed far from the connector. · Sources: practice, ti-slva680
- **PCL-60** [MUST] Place TVS diodes at the connector; route connector → TVS → IC with no stub or via before the TVS, TVS GND via into the plane, unprotected traces kept away. — Why: 0.25 nH adds about 10 V at an 8 kV IEC 61000-4-2 strike; nearby traces pick up the ESD field. · Sources: ti-slva680 (2.1–2.2)
- **PCL-61** [SHOULD] Keep clocks and fast edges short, on a layer next to GND, ≥2.3 mm from plane edges and away from I/O connectors. — Why: Edge-routed clocks radiate and couple into cables; the 2.3 mm comes from TI's high-speed pair rule. · Sources: ti-spraar7, practice (3.2)
- **PCL-62** [SHOULD] Route nothing but GND under crystals, switching inductors, magnetics and oscillators; keep crystals close to the MCU with load capacitors adjacent. — Why: Magnetic and clock fields couple into traces beneath. · Sources: ti-spraar7, practice (3.2)

### DFT

- **PCL-82** [MUST] Provide a test point on every power rail and GND (several GND points spread out) and on key signals: reset, clocks, enables, bus lines, references. — Why: Bring-up and production test cannot measure rails or catch shorts. · Sources: jjs-ict, practice · Tool check: PCBA-40
- **PCL-83** [SHOULD] For bed-of-nails make test pads ≥0.9 mm (bottom) or ≥1.0 mm (top), pitch 2.54 mm preferred (1.27 mm min), ≥3.2 mm from the edge and ≥1.27 mm from bodies. — Why: Probes miss small or crowded pads; fixtures cost more. · Sources: jjs-ict (Summary 1–6)
- **PCL-84** [SHOULD] Put test pads on one side (bottom preferred), unmasked, never on component leads; a via may serve if its hole is ≤0.5 mm. — Why: Probing leads hides open joints; two-sided fixtures cost more. · Sources: jjs-ict
- **PCL-85** [SHOULD] Make each test point a footprint with a reference designator (TPn) and XY in the CAD and position file. — Why: Fixture and flying-probe programs cannot locate unnamed pads. · Sources: jjs-ict
- **PCL-86** [MUST] Make the programming/debug header (SWD, JTAG, UART) reachable in the enclosure or fixture, with a pogo-pin pad pattern or keyed connector. — Why: Firmware cannot be loaded in production without opening the product. · Sources: practice

### Silkscreen

- **PCL-88** [SHOULD] Give every part a readable reference designator next to it in at most two reading directions; if space forbids, put it on the assembly drawing. — Why: Debug and rework are slow and error prone. · Sources: practice
- **PCL-90** [SHOULD] Print board name, revision, date code or serial field, and connector pin-1 and function labels. — Why: Wrong revision built or cables plugged wrong. · Sources: practice
- **PCL-91** [SHOULD] Mark HV areas with a dangerous-voltage symbol and outline isolation barriers with a silkscreen line. — Why: Technicians touch live copper; barrier violated during rework. · Sources: practice

### Fabrication and assembly package

- **PCL-102** [SHOULD] Carry one revision across schematic, layout, Gerbers, BOM, CPL and silkscreen; release the package as one archive with a readme. — Why: Mixed revisions built together. · Sources: practice

### Verification and review

- **PCL-107** [MUST] Run DRC with the fab rule set and ERC on the final netlist; zero violations, or each waiver written with its reason. — Why: Known errors shipped to the fab. · Sources: practice
- **PCL-108** [MUST] Run a 3D check against the enclosure model: heights, connectors through openings, screws and standoffs clear. — Why: Board does not fit; connectors miss their openings. · Sources: practice
- **PCL-109** [MUST] Before ordering, run an independent review against this skill and record what is still open. — Why: Tool DRC passes while design-level errors remain. · Sources: practice

### Exchange with other ECAD tools (import, round trip)

- **PCL-110** [MUST] After importing a board from another ECAD tool, read the import report: compare every item not read or approximated with the original before changing anything. — Why: Silent losses (zones, silkscreen, custom rules, rotated or rounded pads) reach the fab unseen. · Sources: practice, kicad-format
- **PCL-111** [MUST] Check the axes and angles on known parts after an import — pin 1, a part turned 90°, a part on the bottom — before trusting the rest of the placement. — Why: One wrong convention misplaces every part of the board at once. · Sources: kicad-format, practice
- **PCL-112** [MUST] Keep one master per board and per iteration: say which tool owns it, and bring edits made elsewhere back by re-importing them, never by redrawing them by hand. — Why: Two masters diverge; hand copies lose the edits nobody listed. · Sources: practice
- **PCL-113** [SHOULD] Exchange a board in a format that carries components and nets (the ECAD project, ODB++ or IPC-2581); Gerbers alone carry neither intent nor parts. — Why: From Gerbers, nets are guessed from copper and parts are lost. · Sources: practice, odb-spec, gerber-spec
- **PCL-114** [SHOULD] Keep the identifiers the other tool gave (UUIDs) and its reference designators on what is imported; never re-annotate on import. — Why: A second import cannot match its items; the BOM, CPL and schematic no longer agree. · Sources: practice, kicad-format
- **PCL-115** [SHOULD] Re-enter or confirm what an import cannot carry: body heights (kept in 3D models), net voltages, custom design rules, silkscreen art and copper pours the receiving tool does not draw. — Why: The 3D check, the isolation and the DRC run on example values. · Sources: practice, kicad-format
- **PCL-116** [TIP] Rotated, rounded or custom pads and arc tracks are approached on import; a DRC finding on them is conservative — confirm it in the original tool before changing the layout. — Why: A false finding on an approximation is fixed for nothing; a real one must not be waived for it. · Sources: practice

## Lessons learned

What earlier projects learned in this trade (DynamiteOrbit.ai › Produit › Expérience : the base memory of the platform, the team's, this project's — confirmed by a person ; written in French, as the memory). Take them as house rules ; when one does not apply here, say why.

- **XP-101** (base, already checked by the tool since v0.332.0) Le motif de fixation du jumeau d'une carte s'écrit dans le repère de sa face −Z (v = −Y) — l'outil le fait, et remet un jumeau écrit avant. — *Le jumeau mécanique d'une carte, son motif de fixation détrompé.* Source : Constat sur l'exemple fictif de la plateforme. (own)

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
