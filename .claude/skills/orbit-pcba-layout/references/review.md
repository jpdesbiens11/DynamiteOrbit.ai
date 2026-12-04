# Review and deliverables

## The review checklist

- [ ] Is the IPC class (board and assembly) stated, and is it justified?
- [ ] Do outline, holes, connectors and heights match the enclosure 3D model?
- [ ] Are all nets routed, DRC and ERC clean, waivers written?
- [ ] Is the stack-up right (4-layer sig/GND/PWR/sig) and symmetric, with copper weights stated?
- [ ] Does every fast signal have an unbroken reference plane, with no split crossings?
- [ ] Are trace widths and via counts sized from IPC-2152 for each power net?
- [ ] Is each decoupling cap at its pin with a direct GND via?
- [ ] Are switching hot loops and SW nodes minimal, with the datasheet layout followed?
- [ ] Are TVS diodes at the connectors with short, stub-free paths to GND?
- [ ] Do HV spacings meet IPC-2221B Table 6-1 and the product safety standard?
- [ ] Is the barrier under each isolator free of copper on all layers, with domains grouped?
- [ ] Are exposed pads soldered to thermal vias, and is via-in-pad filled and capped?
- [ ] Are track, space, drill, annular ring and mask dam above the fab minimum with margin?
- [ ] Are fiducials, rails, tooling holes and panel method right for the assembly service?
- [ ] Are part spacings, orientations and polarity marks consistent and visible?
- [ ] Do small passives have balanced pad copper to avoid tombstoning?
- [ ] Does every rail, GND and key signal have a reachable test point?
- [ ] Is the programming header reachable in the final product or fixture?
- [ ] Is the silkscreen legible, off pads, with board name, revision and HV marks?
- [ ] Are Gerber X2, PTH/NPTH drills, IPC-D-356 netlist and fab notes complete?
- [ ] Do BOM lines carry MPN and assembler part numbers, with DNP flagged?
- [ ] Does the CPL preview show correct rotation and side for every part?
- [ ] Are basic parts preferred and each extended part justified?
- [ ] Is one revision used across all files and on the silkscreen?

## Deliverables

- Gerber X2 set: copper, mask, paste, silkscreen per side, profile (outline) file
- Drill files: PTH and NPTH separate, same origin and units
- IPC-D-356A netlist
- Fabrication drawing / notes: stack-up, material and Tg, copper, finish, colours, IPC-6012 class, impedance table, via treatment
- BOM with refdes, qty, value, package, manufacturer, MPN, assembler part number, DNP flags
- CPL / pick-and-place file (Designator, Mid X, Mid Y, Layer, Rotation) checked in the assembler preview
- Assembly drawings top and bottom with polarity, DNP and assembly class
- Panel drawing (rails, fiducials, tooling holes, V-score or tabs) when panelized
- Net-class table: currents, working voltages, impedances, isolation domains and grades
- DRC and ERC reports with waivers, and the DFM report from the fab
- Test point list with net names and XY coordinates
- 3D model (STEP) of the assembled board for the enclosure check
- Design review record: checklist answers and open points

## What is not verified

- IPC-2221B, IPC-2152, IPC-6012, IPC-A-610, IPC-7351 and IPC-D-356 were not read in full; values come from secondary pages or scope pages.
- IEC 62368-1 / IEC 60664-1 creepage tables were not read; no numeric creepage values are given, only the method.
- Analog Devices MT-031 (grounding) could not be opened (server error); TI SLYT499 was used instead.
- JLCPCB's DFM report item list was not found on a page that could be read; the DFM rule is from practice.
- No source read gives a Tg requirement for lead-free reflow or a rule for ENIG vs HASL; both rules are practice.
- MLCC orientation near break lines, stitching-via pitch on 2-layer pours and local fiducial thresholds are practice, not read.
- JLCPCB's default IPC class for standard orders and its Tg options were not stated on the pages read.
- Fees and capabilities change often; JLCPCB numbers were read in Dec 2026 and must be rechecked at order time.
- IPC class: the rule that assembly class cannot exceed bare-board class was seen only in a search summary, so it is not a rule here.

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
