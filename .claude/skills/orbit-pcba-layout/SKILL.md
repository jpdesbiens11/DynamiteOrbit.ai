---
name: orbit-pcba-layout
description: PCB layout, DFM, DFA, DFT and fabrication package. When the AI places and routes a PCB, sets its stack-up and design rules, or prepares the fabrication and assembly package for ordering. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# PCB layout, DFM, DFA, DFT and fabrication package

> DynamiteOrbit.ai skill `pcba-layout` — 117 rules applied (61 MUST, 54 SHOULD, 2 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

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

- **PCL-05** [MUST] Draw the outline as one closed contour on the profile layer, with cut-outs as separate closed contours; no gaps, overlaps or duplicate segments. — Why: Open or doubled outlines stop CAM or produce a wrong board shape. · Sources: ucamco-fabdata (ch. 6)
- **PCL-06** [MUST] Use a standard thickness, 1.6 mm by default (JLCPCB FR-4 0.4–2.0 mm; Economic PCBA only 0.8–1.6 mm; tolerance ±10 % at ≥1.0 mm). — Why: Non-standard thickness raises cost, lead time and may exclude the assembly service. · Sources: jlc-pcb-cap, jlc-pcba-cap · Tool check: PCBA-50
- **PCL-07** [SHOULD] Keep the board as small as the function and enclosure allow; size bands drive prototype price. For Standard PCBA a single board under 70 × 70 mm must be panelized. — Why: Oversized prototypes cost more; small boards rejected by the standard SMT line. · Sources: jlc-pcba-cap, practice · Tool check: PCBA-53
- **PCL-08** [MUST] Provide at least two mounting or tooling holes (three or four on boards over about 100 mm), placed on the enclosure grid and clear of parts. — Why: Board flexes or rattles in the enclosure; no datum for fixtures. · Sources: practice · Tool check: PCBA-54
- **PCL-09** [MUST] Size holes for the screw (e.g. 3.2 mm for M3) and keep copper of other nets and components out of the screw head or washer area + 0.5 mm, on both sides. — Why: Screw head shorts a trace or crushes a part; chassis potential reaches a signal. · Sources: practice · Tool check: PCBA-23
- **PCL-10** [MUST] Keep copper ≥0.3 mm from a routed edge (JLCPCB min 0.2 mm, PCBWay 0.25 mm) and ≥0.4 mm from a V-score line. — Why: Exposed or torn copper at the edge, shorts to the enclosure. · Sources: jlc-pcb-cap, pcbway-cap · Tool check: PCBA-05
- **PCL-11** [MUST] Keep components ≥1 mm from the board edge (more next to V-score or tab breaks); only edge connectors may reach or overhang the edge. — Why: Parts hit conveyor rails or crack at depanelization; DFM hold. · Sources: jlc-pcba-faq2, practice · Tool check: PCBA-22

### Stack-up

- **PCL-12** [SHOULD] Use 2 layers only for slow, low-current boards where one side can stay a near-solid GND pour; use 4 layers for switching regulators, MCU clocks, USB/Ethernet or isolators. — Why: 2-layer boards with broken returns fail EMC and need a respin. · Sources: ti-slla284, practice (4.2)
- **PCL-13** [MUST] On 4 layers stack signal / GND / power (or GND) / signal; add layers as signal–plane pairs and keep the stack-up symmetric. — Why: Inner signal layers without a plane lose their return path; asymmetric stacks warp. · Sources: ti-slla284, ti-spraar7 (SLLA284 4.2) · Tool check: PCBA-51
- **PCL-14** [SHOULD] Use 1 oz (35 µm) outer copper by default; specify 1 oz inner when planes carry current (JLCPCB inner default 0.5 oz); choose 2 oz only when IPC-2152 needs it. — Why: Thin inner planes overheat; heavy copper forces wider gaps and costs more. · Sources: jlc-pcb-cap, ipc-2152
- **PCL-15** [MUST] With copper over 35 µm, widen minimum track and space to ≥0.2 mm (JLCPCB 2 oz: 0.16/0.15 mm; Eurocircuits 70 µm: 0.200 mm). — Why: Fine features in heavy copper over-etch or short. · Sources: jlc-pcb-cap, ec-class · Tool check: PCBA-52
- **PCL-16** [MUST] Specify controlled impedance only where needed (USB 90 Ω diff, Ethernet 100 Ω diff, RF 50 Ω): target, outer layer over solid GND, constant width, fab stack-up, ±10 %. — Why: Unspecified impedance is not controlled; needless impedance control adds cost. · Sources: jlc-pcb-cap, pcbway-cap, ti-spraar7, practice

### Placement

- **PCL-17** [MUST] Place connectors at the board edge, aligned with enclosure openings, mating face outward; group external I/O on as few edges as possible. — Why: Cables cross the board; ESD and noise enter the middle of the circuit. · Sources: practice, ti-slva680
- **PCL-18** [SHOULD] Place by power and signal flow: input connector → protection → filter → converter → loads, keeping the power path short and wide and out of analog areas. — Why: Long power paths add drop, heat and coupling into sensitive circuits. · Sources: practice, ti-slyt614
- **PCL-19** [MUST] Place each decoupling capacitor at its IC power pin, smallest value closest, ideally ≤2 mm and never over 4 mm, with its GND via at the capacitor pad. — Why: Remote decoupling leaves loop inductance; the IC resets, oscillates or radiates. · Sources: ti-slla284, practice (SLLA284 Fig. 4-12) · Tool check: PCBA-36
- **PCL-20** [MUST] For a buck converter place and route in order: input capacitor at VIN/PGND, inductor and SW node, output capacitor and sense pin, then small-signal parts; no vias in the power loop. — Why: Parasitic inductance in the input loop causes voltage spikes, jitter or IC failure. · Sources: ti-slyt614 (Steps 1–4)
- **PCL-21** [SHOULD] Spread heat-dissipating parts and keep electrolytics, crystals, references and sensors away from them and from each other's hot spots. — Why: Hot spots shorten capacitor life and shift precision parts. · Sources: practice
- **PCL-22** [SHOULD] Orient polarized parts of one type in one direction (two at most) and ICs with pin 1 in the same corner. — Why: Mixed orientations cause placement and inspection errors. · Sources: practice, jlc-pcba-faq2 · Tool check: PCBA-34
- **PCL-23** [SHOULD] Put all SMT parts on one side when possible; JLCPCB Economic PCBA places one side only. — Why: A second SMT side doubles setup, stencil and fixture cost. · Sources: jlc-pcba-cap, jlc-pcba-price · Tool check: PCBA-31
- **PCL-24** [SHOULD] Use as few through-hole parts as possible, all on the same side; they are wave or hand soldered at extra cost. — Why: Each THT side adds a process step and manual joints. · Sources: jlc-pcba-cap, jlc-pcba-price · Tool check: PCBA-32
- **PCL-25** [MUST] Respect assembler part-to-part spacing, e.g. JLCPCB 0402–0402 0.15 mm, 0603–0603 0.18 mm, chip–SOIC 0.4 mm, chip–QFP 0.5 mm, chip–QFN/BGA 1.0 mm, BGA–BGA 2.0 mm; courtyards never overlap. — Why: Bridging, nozzle collisions and blocked AOI. · Sources: jlc-smd-spacing, ipc-7351 · Tool check: PCBA-20
- **PCL-26** [SHOULD] Leave rework access: ≥2 mm free around QFN/BGA for hot-air and nozzles, and no tall part shading a fine-pitch part from inspection. — Why: Parts that cannot be reworked turn a single defect into a scrapped board. · Sources: jlc-smd-spacing, practice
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
- **PCL-56** [MUST] Keep open vias out of SMD pads; where via-in-pad is needed (fine BGA, small QFN), specify filled and capped vias (JLCPCB 0.15–0.55 mm; IPC-4761 type VII). — Why: Open vias in pads steal solder and give weak joints; JLCPCB builds as is. · Sources: jlc-pcb-cap, jlc-pcba-faq2, ipc-4761, altium-class3 · Tool check: PCBA-13
- **PCL-57** [SHOULD] Give power parts the copper area the datasheet θJA assumes, spread heat on both outer layers with via arrays, and check junction temperature at max ambient. — Why: Parts run hotter than their rating on a small pour. · Sources: ti-slma002, practice

### EMC layout

- **PCL-58** [MUST] Minimize every switching converter's hot loop (input cap–switch–GND) and keep the SW node copper as small as the current allows. — Why: The SW node and hot loop are the main radiated EMI sources. · Sources: ti-slyt614 (Steps 1–2)
- **PCL-59** [MUST] Place input filters (ferrite, common-mode choke, X/Y capacitors) at the connector, with nothing noisy routed between the connector and the filter. — Why: Noise couples past a filter placed far from the connector. · Sources: practice, ti-slva680
- **PCL-60** [MUST] Place TVS diodes at the connector; route connector → TVS → IC with no stub or via before the TVS, TVS GND via into the plane, unprotected traces kept away. — Why: 0.25 nH adds about 10 V at an 8 kV IEC 61000-4-2 strike; nearby traces pick up the ESD field. · Sources: ti-slva680 (2.1–2.2)
- **PCL-61** [SHOULD] Keep clocks and fast edges short, on a layer next to GND, ≥2.3 mm from plane edges and away from I/O connectors. — Why: Edge-routed clocks radiate and couple into cables; the 2.3 mm comes from TI's high-speed pair rule. · Sources: ti-spraar7, practice (3.2)
- **PCL-62** [SHOULD] Route nothing but GND under crystals, switching inductors, magnetics and oscillators; keep crystals close to the MCU with load capacitors adjacent. — Why: Magnetic and clock fields couple into traces beneath. · Sources: ti-spraar7, practice (3.2)

### DFM with the fab

- **PCL-63** [MUST] Design track and space ≥0.15 mm (Eurocircuits class 6); minimums are JLCPCB 0.10 mm (2-layer 1 oz) and 0.09 mm (multilayer), PCBWay 0.10 mm. — Why: Designs at the limit lose yield or are refused by a second fab. · Sources: ec-class, jlc-pcb-cap, pcbway-cap · Tool check: PCBA-03
- **PCL-64** [MUST] Use 0.3 mm drill / 0.6 mm pad vias by default; do not go below 0.2 mm drill and drill + 0.15 mm pad (JLCPCB min hole 0.15 mm, preferred 0.2 mm). — Why: Small vias cost extra and fail with drill wander. · Sources: jlc-pcb-cap, ec-class · Tool check: PCBA-10
- **PCL-65** [MUST] Keep annular ring ≥0.15 mm (JLCPCB PTH 2-layer 0.25 rec/0.18 min, multilayer 0.20 rec/0.15 min; Eurocircuits class 6 OAR 0.125 mm). — Why: Drill breakout opens the connection or fails Class 2/3 acceptance. · Sources: jlc-pcb-cap, ec-class, ipc-6012 · Tool check: PCBA-11
- **PCL-66** [MUST] Keep hole walls ≥0.5 mm apart (JLCPCB pad holes 0.45 mm, vias 0.2 mm) and PTH to track ≥0.35 mm (0.28 mm min). — Why: Cracks between holes and shorts to tracks after drilling. · Sources: jlc-pcb-cap · Tool check: PCBA-12
- **PCL-67** [SHOULD] Size component holes at maximum lead diameter + 0.2 to 0.3 mm, allowing the finished tolerance (JLCPCB PTH +0.13/−0.08 mm). — Why: Leads do not fit or solder fill is poor. · Sources: jlc-pcb-cap, practice
- **PCL-68** [MUST] Keep a solder mask dam ≥0.1 mm between pads (JLCPCB green 1 oz 0.10 mm, black/white 0.13 mm, 2 oz 0.20 mm); otherwise gang the opening and accept it knowingly. — Why: No dam means solder bridges on fine pitch. · Sources: jlc-pcb-cap, pcbway-cap · Tool check: PCBA-30
- **PCL-69** [SHOULD] Use 1:1 mask openings (or the fab's expansion) and tent vias except those used as test points. — Why: Open vias near pads wick solder; masked test vias cannot be probed. · Sources: jlc-pcb-cap, jjs-ict
- **PCL-70** [SHOULD] On inner layers keep copper ≥0.2 mm from via holes and ≥0.3 mm from PTH holes (Eurocircuits IPI = IAR + 0.075 mm, min 0.2 mm). — Why: Inner-layer shorts to holes after drill wander. · Sources: jlc-pcb-cap, ec-class
- **PCL-71** [SHOULD] Keep the aspect ratio (board thickness / smallest drill) ≤8:1, i.e. ≥0.2 mm drill on 1.6 mm. — Why: Thin barrels plate poorly and crack. · Sources: ec-class, pcbway-cap

### DFA and panelization

- **PCL-72** [MUST] Place three global fiducials per SMT side: 1 mm copper dot, 2 mm mask opening, ≥3.35 mm from the edge, asymmetric so the board cannot load rotated. — Why: No vision reference; Standard PCBA requires fiducials. · Sources: jlc-rails-fid, jlc-pcba-cap, practice · Tool check: PCBA-33
- **PCL-73** [SHOULD] Add two local fiducials at diagonal corners of each ≤0.5 mm pitch QFP/QFN or BGA. — Why: Global fiducials alone may not place fine pitch accurately. · Sources: practice, ipc-2221b
- **PCL-74** [SHOULD] Panelize boards under 70 × 70 mm or for volume: 5 mm rails on two sides carrying fiducials and 2 mm tooling holes. — Why: Small boards cannot run on the line; no clamp area. · Sources: jlc-process-edge, jlc-rails-fid, jlc-pcba-cap
- **PCL-75** [MUST] Use V-score only for straight lines across the whole panel (panel ≥70 × 70 mm, parallel lines ≥2 mm apart, not on 0.4 mm); otherwise mouse bites with copper ≥0.2 mm away. — Why: Panel refused, or copper torn at the break. · Sources: jlc-panel, jlc-pcb-cap
- **PCL-76** [SHOULD] Keep MLCCs and other brittle parts away from break lines and orient them with their long axis parallel to the line. — Why: Depanel bending cracks MLCCs, which then fail short later. · Sources: practice
- **PCL-77** [MUST] Give both pads of a 2-terminal chip the same copper load: same trace width or reliefs to planes, no one pad on a plane and the other on a thin trace. — Why: Uneven heating lifts one end: tombstones on 0402 and smaller. · Sources: suntron-tomb
- **PCL-78** [SHOULD] Prefer 0402 passives and 0603+ for power or HV; use 0201 only when density forces it (JLCPCB Economic minimum 0402). — Why: 0201 raises defect rate and excludes the economic service. · Sources: jlc-pcba-cap, practice
- **PCL-79** [MUST] Use IPC-7351 land patterns (nominal density) checked against the actual MPN package drawing, never a look-alike footprint. — Why: Wrong land pattern gives opens, bridges or tombstones. · Sources: ipc-7351, suntron-tomb
- **PCL-80** [SHOULD] Put tall, heavy and THT parts on top; bottom SMT parts only small, light ones that survive a second reflow, with height checked against the enclosure. — Why: Heavy bottom parts fall off in reflow; tall parts clash with the case. · Sources: practice
- **PCL-81** [SHOULD] Draw footprints with 0° matching the part's orientation in its tape (pin 1 per EIA-481 / IPC-7351 zero orientation). — Why: Rotation errors in the CPL and parts placed backwards. · Sources: jlc-pcba-faq2, ipc-7351

### DFT

- **PCL-82** [MUST] Provide a test point on every power rail and GND (several GND points spread out) and on key signals: reset, clocks, enables, bus lines, references. — Why: Bring-up and production test cannot measure rails or catch shorts. · Sources: jjs-ict, practice · Tool check: PCBA-40
- **PCL-83** [SHOULD] For bed-of-nails make test pads ≥0.9 mm (bottom) or ≥1.0 mm (top), pitch 2.54 mm preferred (1.27 mm min), ≥3.2 mm from the edge and ≥1.27 mm from bodies. — Why: Probes miss small or crowded pads; fixtures cost more. · Sources: jjs-ict (Summary 1–6)
- **PCL-84** [SHOULD] Put test pads on one side (bottom preferred), unmasked, never on component leads; a via may serve if its hole is ≤0.5 mm. — Why: Probing leads hides open joints; two-sided fixtures cost more. · Sources: jjs-ict
- **PCL-85** [SHOULD] Make each test point a footprint with a reference designator (TPn) and XY in the CAD and position file. — Why: Fixture and flying-probe programs cannot locate unnamed pads. · Sources: jjs-ict
- **PCL-86** [MUST] Make the programming/debug header (SWD, JTAG, UART) reachable in the enclosure or fixture, with a pogo-pin pad pattern or keyed connector. — Why: Firmware cannot be loaded in production without opening the product. · Sources: practice

### Silkscreen

- **PCL-87** [MUST] Silkscreen line ≥0.15 mm, text height ≥1.0 mm (JLCPCB; PCBWay 0.8 mm), ≥0.15 mm from pads, never on pads or exposed copper. — Why: Unreadable or clipped legend; ink on pads spoils solder joints. · Sources: jlc-pcb-cap, pcbway-cap
- **PCL-88** [SHOULD] Give every part a readable reference designator next to it in at most two reading directions; if space forbids, put it on the assembly drawing. — Why: Debug and rework are slow and error prone. · Sources: practice
- **PCL-89** [MUST] Mark pin 1 and polarity outside the part body so they stay visible after placement: cathode band or triangle, '+' on polarized capacitors, pin-1 dot on ICs. — Why: JLCPCB checks polarity from silkscreen, and silkscreen wins over the CPL. · Sources: jlc-pcba-faq2
- **PCL-90** [SHOULD] Print board name, revision, date code or serial field, and connector pin-1 and function labels. — Why: Wrong revision built or cables plugged wrong. · Sources: practice
- **PCL-91** [SHOULD] Mark HV areas with a dangerous-voltage symbol and outline isolation barriers with a silkscreen line. — Why: Technicians touch live copper; barrier violated during rework. · Sources: practice

### Fabrication and assembly package

- **PCL-92** [MUST] Export Gerber X2 (attributes such as .FileFunction), metric, never RS-274-D; all layers in the same coordinates and precision, none mirrored. — Why: Layers misread, misaligned or mirrored in CAM. · Sources: ucamco-gerber, ucamco-fabdata (Spec 8.5; guide ch. 5)
- **PCL-93** [MUST] Export drill data as separate PTH and NPTH files (Excellon or Gerber/XNC) with the same origin and units as the Gerbers. — Why: Plated and non-plated holes swapped or offset. · Sources: ucamco-fabdata (ch. 9)
- **PCL-94** [SHOULD] Include an IPC-D-356A netlist so the fab tests the bare board against design intent. — Why: Bare-board test only compares against the Gerbers. · Sources: ucamco-fabdata, ipc-d-356, ipc-pcba-guidance (ch. 11)
- **PCL-95** [MUST] Write fab notes: FR-4 (IPC-4101) with Tg, thickness ±10 %, copper per layer, finish, mask/legend colours (IPC-SM-840), IPC-6012 class, impedance table, via treatment. — Why: The fab guesses; the board differs from the design. · Sources: ipc-pcba-guidance, jlc-pcb-cap
- **PCL-96** [SHOULD] Choose ENIG (IPC-4552) for fine pitch ≤0.5 mm, QFN, BGA or flat pads; lead-free HASL is acceptable for coarse-pitch prototypes. — Why: HASL unevenness causes opens and bridges on fine pitch. · Sources: practice, ipc-pcba-guidance, jlc-pcb-cap
- **PCL-97** [SHOULD] Specify Tg ≥150 °C for multilayer boards going through lead-free reflow, especially on both sides; standard Tg is fine for simple 2-layer boards. — Why: Low-Tg laminate expands and cracks barrels in lead-free reflow. · Sources: practice
- **PCL-98** [MUST] BOM: refdes, qty, value, package, manufacturer, MPN, assembler part number (e.g. LCSC Cxxxx), DNP flagged; parts not confirmed are not assembled. — Why: Wrong or missing parts, or substitutions nobody approved. · Sources: jlc-pcba-faq2, practice
- **PCL-99** [MUST] CPL: Designator, Mid X, Mid Y, Layer (Top/Bottom), Rotation; mm, positive rotation counter-clockwise, origin consistent with the Gerbers. — Why: Parts placed at the wrong place or angle. · Sources: jlc-cpl, practice
- **PCL-100** [SHOULD] Provide an assembly drawing (top and bottom) with refdes, polarity, DNP parts, special processes and the assembly class. — Why: Operator cannot resolve polarity or DNP questions. · Sources: practice, ipc-pcba-guidance
- **PCL-101** [SHOULD] Review all outputs in an independent Gerber viewer: closed outline, layer alignment, drills, mask and paste openings, viewer warnings. — Why: Export errors reach the fab unseen. · Sources: ucamco-fabdata (ch. 20)
- **PCL-102** [SHOULD] Carry one revision across schematic, layout, Gerbers, BOM, CPL and silkscreen; release the package as one archive with a readme. — Why: Mixed revisions built together. · Sources: practice

### JLCPCB ordering specifics

- **PCL-103** [MUST] Choose Economic or Standard PCBA from the capabilities: Economic = one side, ≥0402, 0.8–1.6 mm, no V-cut; Standard = both sides, 01005, rails and fiducials required. — Why: Order rejected or repriced after upload. · Sources: jlc-pcba-cap
- **PCL-104** [SHOULD] Keep BOM lines few: reuse values and prefer JLCPCB basic parts; each extended part adds a feeder loading fee (US$3.07 Economic, $1.53 Standard when read). — Why: Extra lines and extended parts multiply the cost of small runs. · Sources: jlc-pcba-price, practice · Tool check: PCBA-35
- **PCL-105** [MUST] Check every part in the placement preview and correct rotation offsets in the CPL, including bottom-side parts; silkscreen polarity must agree. — Why: JLCPCB's 0° can differ from yours; a conflict is resolved by the silkscreen. · Sources: jlc-pcba-faq2, jlc-cpl
- **PCL-106** [SHOULD] Read the fab DFM report and fix or justify each item before paying; it checks geometry, not design intent or footprint correctness. — Why: DFM-clean boards can still be wrong; holds delay the order. · Sources: practice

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
- **PCL-117** [SHOULD] When a board comes only as fabrication files, ask for Gerber X2 with net and pin attributes (.N, .P) and an X3 component layer, or the IPC-D-356 netlist with the placement and BOM files; then compare the nets read with the schematic before changing anything. — Why: Without them, nets are rebuilt from copper — a link through an unread plane or pour is lost — and parts are guessed from the nearest centre. · Sources: gerber-spec, xnc-spec, practice

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
