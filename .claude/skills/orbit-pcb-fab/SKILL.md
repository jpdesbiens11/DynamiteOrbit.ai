---
name: orbit-pcb-fab
description: Bare PCB fabrication: stack-up, finish, impedance, panel. When the AI sets the bare board a fab will make: outline and thickness, stack-up and copper, controlled impedance, track, space, vias, annular ring, mask, aspect ratio, surface finish, material, fabrication files and fab notes. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# Bare PCB fabrication: stack-up, finish, impedance, panel

> DynamiteOrbit.ai skill `pcb-fab` — 28 rules applied (16 MUST, 12 SHOULD, 0 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

When the AI sets the bare board a fab will make: outline and thickness, stack-up and copper, controlled impedance, track, space, vias, annular ring, mask, aspect ratio, surface finish, material, fabrication files and fab notes.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### Outline, thickness and stack-up

- **PCB-01** [MUST] Draw the outline as one closed contour on the profile layer, with cut-outs as separate closed contours; no gaps, overlaps or duplicate segments. — Why: Open or doubled outlines stop CAM or produce a wrong board shape. · Sources: ucamco-fabdata (ch. 6) · Not checked by the tool: The tool writes the outline layer itself from the board outline, closed by construction; nothing to judge on a drawn file.
- **PCB-02** [MUST] Use a standard thickness, 1.6 mm by default (JLCPCB FR-4 0.4–2.0 mm; Economic PCBA only 0.8–1.6 mm; tolerance ±10 % at ≥1.0 mm). — Why: Non-standard thickness raises cost, lead time and may exclude the assembly service. · Sources: jlc-pcb-cap, jlc-pcba-cap · Tool check: PCBA-50
- **PCB-03** [SHOULD] Keep the board as small as the function and enclosure allow; size bands drive prototype price. For Standard PCBA a single board under 70 × 70 mm must be panelized. — Why: Oversized prototypes cost more; small boards rejected by the standard SMT line. · Sources: jlc-pcba-cap, practice · Tool check: PCBA-53
- **PCB-04** [MUST] Keep copper ≥0.3 mm from a routed edge (JLCPCB min 0.2 mm, PCBWay 0.25 mm) and ≥0.4 mm from a V-score line. — Why: Exposed or torn copper at the edge, shorts to the enclosure. · Sources: jlc-pcb-cap, pcbway-cap · Tool check: PCBA-05
- **PCB-05** [SHOULD] Use 2 layers only for slow, low-current boards where one side can stay a near-solid GND pour; use 4 layers for switching regulators, MCU clocks, USB/Ethernet or isolators. — Why: 2-layer boards with broken returns fail EMC and need a respin. · Sources: ti-slla284, practice (4.2)
- **PCB-06** [MUST] On 4 layers stack signal / GND / power (or GND) / signal; add layers as signal–plane pairs and keep the stack-up symmetric. — Why: Inner signal layers without a plane lose their return path; asymmetric stacks warp. · Sources: ti-slla284, ti-spraar7 (SLLA284 4.2) · Tool check: PCBA-51
- **PCB-07** [SHOULD] Use 1 oz (35 µm) outer copper by default; specify 1 oz inner when planes carry current (JLCPCB inner default 0.5 oz); choose 2 oz only when IPC-2152 needs it. — Why: Thin inner planes overheat; heavy copper forces wider gaps and costs more. · Sources: jlc-pcb-cap, ipc-2152
- **PCB-08** [MUST] With copper over 35 µm, widen minimum track and space to ≥0.2 mm (JLCPCB 2 oz: 0.16/0.15 mm; Eurocircuits 70 µm: 0.200 mm). — Why: Fine features in heavy copper over-etch or short. · Sources: jlc-pcb-cap, ec-class · Tool check: PCBA-52
- **PCB-09** [MUST] Specify controlled impedance only where needed (USB 90 Ω diff, Ethernet 100 Ω diff, RF 50 Ω): target, outer layer over solid GND, constant width, fab stack-up, ±10 %. — Why: Unspecified impedance is not controlled; needless impedance control adds cost. · Sources: jlc-pcb-cap, pcbway-cap, ti-spraar7, practice · Not checked by the tool: The tool has no impedance solver; the fab's stack-up calculator or impedance coupons decide.

### DFM with the fab

- **PCB-10** [MUST] Design track and space ≥0.15 mm (Eurocircuits class 6); minimums are JLCPCB 0.10 mm (2-layer 1 oz) and 0.09 mm (multilayer), PCBWay 0.10 mm. — Why: Designs at the limit lose yield or are refused by a second fab. · Sources: ec-class, jlc-pcb-cap, pcbway-cap · Tool check: PCBA-03
- **PCB-11** [MUST] Use 0.3 mm drill / 0.6 mm pad vias by default; do not go below 0.2 mm drill and drill + 0.15 mm pad (JLCPCB min hole 0.15 mm, preferred 0.2 mm). — Why: Small vias cost extra and fail with drill wander. · Sources: jlc-pcb-cap, ec-class · Tool check: PCBA-10
- **PCB-12** [MUST] Keep annular ring ≥0.15 mm (JLCPCB PTH 2-layer 0.25 rec/0.18 min, multilayer 0.20 rec/0.15 min; Eurocircuits class 6 OAR 0.125 mm). — Why: Drill breakout opens the connection or fails Class 2/3 acceptance. · Sources: jlc-pcb-cap, ec-class, ipc-6012 · Tool check: PCBA-11
- **PCB-13** [MUST] Keep hole walls ≥0.5 mm apart (JLCPCB pad holes 0.45 mm, vias 0.2 mm) and PTH to track ≥0.35 mm (0.28 mm min). — Why: Cracks between holes and shorts to tracks after drilling. · Sources: jlc-pcb-cap · Tool check: PCBA-12
- **PCB-14** [SHOULD] Size component holes at maximum lead diameter + 0.2 to 0.3 mm, allowing the finished tolerance (JLCPCB PTH +0.13/−0.08 mm). — Why: Leads do not fit or solder fill is poor. · Sources: jlc-pcb-cap, practice
- **PCB-15** [MUST] Keep a solder mask dam ≥0.1 mm between pads (JLCPCB green 1 oz 0.10 mm, black/white 0.13 mm, 2 oz 0.20 mm); otherwise gang the opening and accept it knowingly. — Why: No dam means solder bridges on fine pitch. · Sources: jlc-pcb-cap, pcbway-cap · Tool check: PCBA-30
- **PCB-16** [SHOULD] Use 1:1 mask openings (or the fab's expansion) and tent vias except those used as test points. — Why: Open vias near pads wick solder; masked test vias cannot be probed. · Sources: jlc-pcb-cap, jjs-ict
- **PCB-17** [SHOULD] On inner layers keep copper ≥0.2 mm from via holes and ≥0.3 mm from PTH holes (Eurocircuits IPI = IAR + 0.075 mm, min 0.2 mm). — Why: Inner-layer shorts to holes after drill wander. · Sources: jlc-pcb-cap, ec-class
- **PCB-18** [SHOULD] Keep the aspect ratio (board thickness / smallest drill) ≤8:1, i.e. ≥0.2 mm drill on 1.6 mm. — Why: Thin barrels plate poorly and crack. · Sources: ec-class, pcbway-cap
- **PCB-19** [MUST] Keep open vias out of SMD pads; where via-in-pad is needed (fine BGA, small QFN), specify filled and capped vias (JLCPCB 0.15–0.55 mm; IPC-4761 type VII); thermal vias of an exposed pad on its own net are expected (drill ≤0.33 mm, tented or plugged). — Why: Open vias in pads steal solder and give weak joints; JLCPCB builds as is. · Sources: jlc-pcb-cap, jlc-pcba-faq2, ipc-4761, altium-class3, ti-slma002 · Tool check: PCBA-13
- **PCB-20** [MUST] Silkscreen line ≥0.15 mm, text height ≥1.0 mm (JLCPCB; PCBWay 0.8 mm), ≥0.15 mm from pads, never on pads or exposed copper. — Why: Unreadable or clipped legend; ink on pads spoils solder joints. · Sources: jlc-pcb-cap, pcbway-cap · Not checked by the tool: Silkscreen widths, heights and clearances are not judged by the DRC; the fab clips silkscreen off pads.

### Fabrication files and notes

- **PCB-21** [MUST] Export Gerber X2 (attributes such as .FileFunction), metric, never RS-274-D; all layers in the same coordinates and precision, none mirrored. — Why: Layers misread, misaligned or mirrored in CAM. · Sources: ucamco-gerber, ucamco-fabdata (Spec 8.5; guide ch. 5) · Not checked by the tool: The tool writes Gerber X2 itself (metric, with attributes); a file from elsewhere is judged by the fab's viewer.
- **PCB-22** [MUST] Export drill data as separate PTH and NPTH files (Excellon or Gerber/XNC) with the same origin and units as the Gerbers. — Why: Plated and non-plated holes swapped or offset. · Sources: ucamco-fabdata (ch. 9) · Not checked by the tool: The tool writes separate PTH and NPTH drill files itself; nothing to judge on its own output.
- **PCB-23** [SHOULD] Include an IPC-D-356A netlist so the fab tests the bare board against design intent. — Why: Bare-board test only compares against the Gerbers. · Sources: ucamco-fabdata, ipc-d-356, ipc-pcba-guidance (ch. 11)
- **PCB-24** [MUST] Write fab notes: FR-4 (IPC-4101) with Tg, thickness ±10 %, copper per layer, finish, mask/legend colours (IPC-SM-840), IPC-6012 class, impedance table, via treatment. — Why: The fab guesses; the board differs from the design. · Sources: ipc-pcba-guidance, jlc-pcb-cap · Not checked by the tool: The fab notes are written with the order package; the material, Tg and finish choices are a person's.
- **PCB-25** [SHOULD] Choose ENIG (IPC-4552) for fine pitch ≤0.5 mm, QFN, BGA or flat pads; lead-free HASL is acceptable for coarse-pitch prototypes. — Why: HASL unevenness causes opens and bridges on fine pitch. · Sources: practice, ipc-pcba-guidance, jlc-pcb-cap
- **PCB-26** [SHOULD] Specify Tg ≥150 °C for multilayer boards going through lead-free reflow, especially on both sides; standard Tg is fine for simple 2-layer boards. — Why: Low-Tg laminate expands and cracks barrels in lead-free reflow. · Sources: practice
- **PCB-27** [SHOULD] Review all outputs in an independent Gerber viewer: closed outline, layer alignment, drills, mask and paste openings, viewer warnings. — Why: Export errors reach the fab unseen. · Sources: ucamco-fabdata (ch. 20)
- **PCB-28** [SHOULD] When a board comes only as fabrication files, ask for Gerber X2 with net and pin attributes (.N, .P) and an X3 component layer, or the IPC-D-356 netlist with the placement and BOM files; then compare the nets read with the schematic before changing anything. — Why: Without them, nets are rebuilt from copper — a link through an unread plane or pour is lost — and parts are guessed from the nearest centre. · Sources: gerber-spec, xnc-spec, practice

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
