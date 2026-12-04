---
name: orbit-lab-bringup
description: Board bring-up and functional lab tests. When the AI writes a bring-up procedure, a functional test plan, lab instructions or test records for a new PCBA on the bench. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# Board bring-up and functional lab tests

> DynamiteOrbit.ai skill `lab-bringup` — 53 rules applied (26 MUST, 21 SHOULD, 6 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

When the AI writes a bring-up procedure, a functional test plan, lab instructions or test records for a new PCBA on the bench.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### Plan and prepare

- **LAB-01** [SHOULD] Write the bring-up and functional test plan before the boards arrive, from the schematic and the requirements, and have it reviewed. — Why: Improvised bring-up skips checks and damages the few prototypes available. · Sources: practice, nasa-se-handbook (§5.3 (procedures prepared before verification))
- **LAB-02** [MUST] Give each test sheet: purpose, requirement, setup diagram with named test points, instrument settings, numbered steps, expected values with tolerances, record table, pass/fail rule, stop conditions. — Why: A sheet without tolerances or stop conditions cannot be run by someone else or reviewed. · Sources: nasa-se-handbook (Table 5.3-1)
- **LAB-03** [MUST] Name in the procedure each hazardous step (energy source, voltage, current) with its precautions and PPE. — Why: Hazards found during the test, not before, injure people and destroy boards. · Sources: nasa-se-handbook (Table 5.3-1 (hazardous situations, precautions))
- **LAB-04** [SHOULD] List for each measurement the instrument type, range and accuracy needed, and check the available instrument meets it. — Why: An instrument coarser than the tolerance cannot decide pass or fail. · Sources: nasa-se-handbook, nist-traceability (Table 5.3-1)
- **LAB-05** [TIP] Keep a known-good board, once one exists, as reference for rail resistances, currents and waveforms. — Why: Rail resistances vary by design; comparison with a good board is the reliable criterion. · Sources: jlcpcb-first-power, ti-slyt638

### Before power

- **LAB-06** [MUST] Inspect each board under magnification against BOM and assembly drawing: missing or DNP parts fitted, wrong values, solder bridges, tombstones, lifted leads. — Why: Assembly errors found before power cost minutes; after power, boards. · Sources: ti-slyt638, jlcpcb-first-power (SLYT638 Table 1)
- **LAB-07** [MUST] Check the orientation of every polarized part: diodes, LEDs, electrolytic and tantalum capacitors, connectors, and IC pin 1 (not rotated 90° or 180°). — Why: A reversed tantalum or IC fails short at first power. · Sources: ti-slyt638
- **LAB-08** [SHOULD] Check that jumpers and 0 Ω links match the build variant to be tested. — Why: A missing link looks like a dead rail; an extra one shorts domains. · Sources: ti-slyt638 (Table 1)
- **LAB-09** [MUST] With power off, measure resistance from the input and from each rail to ground, and between adjacent rails; do not power a rail that reads near 0 Ω or far from the known-good value. — Why: This finds shorts before they draw current. · Sources: altium-first-power, jlcpcb-first-power (Altium step 1; JLCPCB pre-power)
- **LAB-10** [SHOULD] Read resistance values with care: a value that rises shows capacitors charging, dividers and pull-ups lower it; record value and meter polarity. — Why: Misreading a charging capacitor as a short or a divider as a fault wastes days. · Sources: altium-first-power, jlcpcb-first-power
- **LAB-11** [TIP] On a power stage, check MOSFETs and diodes in diode mode before power (a body diode reads about 0.3–1 V; a short means a damaged part). — Why: Damaged switches turn the first power-up into a short. · Sources: ti-slyt638

### First power-up

- **LAB-12** [MUST] Power a new board the first time from a bench supply with adjustable current limit; never from a battery, a USB port or a wall adapter. — Why: Batteries and adapters deliver amps into a short with no limit or reading. · Sources: appliedee-smoke
- **LAB-13** [MUST] Set voltage with the output off, set the current limit at 1.5–2× the expected idle current (50–100 mA if unknown), then connect with polarity checked. — Why: The limit bounds the energy into a fault while letting a good board start. · Sources: appliedee-smoke, altium-first-power, jlcpcb-first-power
- **LAB-14** [SHOULD] Ramp the input from 0 V in steps, reading current at each step, and stop at any sudden current jump. — Why: A jump at a given voltage points to breakdown or a regulator starting into a fault. · Sources: appliedee-smoke
- **LAB-15** [MUST] If the supply enters constant-current mode with the voltage sagging, switch off at once and find the cause before raising the limit. — Why: Raising the limit on a short burns traces and parts. · Sources: jlcpcb-first-power, altium-first-power
- **LAB-16** [SHOULD] Watch the current during the first seconds: a millisecond inrush spike is normal; current that stays high or keeps rising means switch off. — Why: A creeping current is thermal runaway in progress. · Sources: appliedee-smoke
- **LAB-17** [SHOULD] Bring up rails one at a time where the design allows (enable pins, load switches, removable links) and verify each before enabling the next. — Why: Isolates a fault to one rail and protects downstream ICs from a wrong rail. · Sources: appliedee-smoke, practice
- **LAB-18** [SHOULD] Look for hot spots with a thermal camera (a rise under 1 °C can locate the part drawing current); do not touch components to feel heat. — Why: Touching live boards risks burns and shorts; the camera finds the faulty part at low current. · Sources: altium-first-power, jlcpcb-first-power
- **LAB-19** [TIP] To locate a short, limit the supply current (TI suggests a few amperes at most), stay below the voltage ratings on the net, inject across the shorted net and use the thermal camera. — Why: Controlled heating pinpoints the shorted part without destroying the board. · Sources: ti-slyt638
- **LAB-20** [MUST] Measure every rail voltage and the input current at the board's test points and record them against nominal and tolerance before loading or programming. — Why: A wrong rail (e.g. 4.2 V instead of 3.3 V) silently damages downstream parts. · Sources: altium-first-power, nasa-se-handbook
- **LAB-21** [SHOULD] After smoke or a burnt part: disconnect, find the root cause, check other parts on the same and downstream rails, then restart the bring-up from the start. — Why: Replacing only the visible part repeats the failure. · Sources: appliedee-smoke

### Measurement practice

- **LAB-22** [MUST] Use a DMM and leads rated for the highest measurement category and voltage you could meet; leads rated at least as high as the meter. — Why: A transient beyond the meter's rating can cause an arc blast in the user's hand. · Sources: fluke-abc-dmm, iec-61010-1
- **LAB-23** [SHOULD] Know the categories: CAT 0 (formerly CAT I) for circuits not tied to mains, CAT II for plug-in loads, CAT III for distribution, CAT IV at the utility origin. — Why: A CAT II 1000 V meter is not safer than a CAT III 600 V meter on distribution circuits. · Sources: fluke-abc-dmm (Table 1, Table 2)
- **LAB-24** [MUST] Take one measurement at a time, saying where each probe goes; never leave a lead in the A jack when measuring volts (it is a short across the source). — Why: The amps input left in place is a classic cause of meter explosions and blown fuses. · Sources: fluke-abc-dmm (Figure 3 (misuse in ammeter mode))
- **LAB-25** [SHOULD] Connect the ground lead first and the live probe last; remove the live probe first; prove a circuit dead with the three-point test (known live, target, known live). — Why: Reduces exposure and catches a failed meter that would read 'dead' on a live circuit. · Sources: fluke-abc-dmm ('Work safely')
- **LAB-26** [SHOULD] Measure current in series through the meter's fused A input, after checking the fuse and the input's rating. — Why: A blown fuse reads as zero current and misleads the debug. · Sources: fluke-abc-dmm, ti-slyt638
- **LAB-27** [MUST] Never clip an oscilloscope ground lead to a node that is not at earth potential; the scope ground is earthed through its mains cord. — Why: Grounding a live node through the scope shorts it to earth and can destroy board and scope. · Sources: tek-abc-probes (Explanation of safety precautions)
- **LAB-28** [MUST] Measure floating or high-side signals with a rated differential or isolated probe, never by floating the scope; use two-probe A−B only for slow, large signals. — Why: A floated scope chassis becomes live; A−B has skew and poor common-mode rejection. · Sources: tek-abc-probes (Floating measurements; Differential measurements)
- **LAB-29** [MUST] Compensate each 10x passive probe on the scope calibrator square wave (flat tops) after connecting it and after changing tip adapters. — Why: An uncompensated probe distorts edges and amplitudes. · Sources: tek-abc-probes (Probing tips (Figure 1-11))
- **LAB-30** [MUST] For fast edges and ripple, ground the probe with the shortest path (ground spring, tip-and-barrel or probe jack), not the long ground lead. — Why: Ground-lead inductance adds ringing and picks up switch-node noise. · Sources: tek-abc-probes, ti-ssztb25
- **LAB-31** [SHOULD] Choose scope and probe bandwidth at least 5× the signal frequency, and a system rise time 3–5× faster than the edge measured. — Why: An under-specified chain attenuates amplitude and slows edges. · Sources: tek-abc-probes
- **LAB-32** [SHOULD] Record with every scope reading the probe ratio, coupling and bandwidth limit used; apply a bandwidth limit (e.g. 20 MHz) only when the specification measures that way. — Why: Ripple figures differ several-fold with bandwidth; unstated settings make readings incomparable. · Sources: practice
- **LAB-33** [TIP] Respect probe and input derating with frequency, and do not handle leads on sources above the RF-burn limits (typically above 300 V and 1 MHz). — Why: Ratings fall with frequency; RF burns occur without contact with metal. · Sources: tek-abc-probes (Figure A-1)

### ESD precautions

- **LAB-34** [MUST] Handle the PCBA only in an ESD protected area run under a written ESD control program (ANSI/ESD S20.20 or IEC 61340-5-1) with training and compliance checks. — Why: ESD damage is often latent and shows up later as field failures. · Sources: esda-fund-4, ansi-esd-s20-20
- **LAB-35** [MUST] Ground each person with a 1 MΩ wrist strap tested daily or continuously monitored; do not wear one where circuits of 250 V or more are exposed. — Why: An untested strap gives false protection; above 250 V it becomes a shock path. · Sources: esda-fund-3
- **LAB-36** [SHOULD] Work on dissipative surfaces (10^6 to 10^9 Ω to ground) bonded to the common point ground; remove insulators or neutralise them with an ionizer. — Why: Insulators keep charge that grounding cannot remove. · Sources: esda-fund-3
- **LAB-37** [SHOULD] Move boards outside the protected area only in shielding packaging, and mark ESD-sensitive assemblies. — Why: Low-charging bags alone do not shield against an external discharge. · Sources: esda-fund-3

### Programming and first firmware

- **LAB-38** [SHOULD] Program only after the rails are verified; power the target from its own supply and let the debug probe sense the target voltage (VTref). — Why: Back-powering through the debug pins hides rail faults and stresses I/O. · Sources: practice
- **LAB-39** [MUST] Connect the debugger and read the device ID (IDCODE / DEV_ID) before any flash write; stop if it does not match the part on the BOM. — Why: A wrong or counterfeit part, or a dead chain, is found before a bad flash or option-byte write. · Sources: openocd-tap, practice (§10.3 -expected-id)
- **LAB-40** [MUST] Keep readout protection at its lowest level on development boards; never set an irreversible level (e.g. STM32 RDP Level 2 permanently disables debug). — Why: An irreversible lock makes the prototype undebuggable and unanalysable. · Sources: st-an4989 (§5.3.1)
- **LAB-41** [SHOULD] Keep the debug pins out of alternate functions in early firmware, and route NRST to the debug header so 'connect under reset' can recover a board. — Why: Firmware that reassigns SWD pins locks out the debugger. · Sources: st-an4989 (§4.1)
- **LAB-42** [TIP] Flash a minimal bring-up image first: clock, heartbeat LED, a serial banner with firmware version and reset cause, before the application. — Why: Separates hardware faults from application faults on the first run. · Sources: practice
- **LAB-43** [MUST] Record the firmware version or hash and the programming tool version against the board serial number. — Why: Results cannot be reproduced without knowing what ran on the board. · Sources: nasa-se-handbook, practice (Table 5.3-1 (software version data))

### Lab notebook and traceability

- **LAB-44** [MUST] Record per session: board serial, PCB and PCBA revision, assembly variant, firmware version, each instrument's ID and calibration due date, ambient temperature, operator, date. — Why: Readings without this context cannot be compared, trusted or audited. · Sources: nasa-se-handbook, nist-traceability (Table 5.3-1)
- **LAB-45** [MUST] Write raw readings as seen, with units; never erase, overwrite or modify data; leave no blank pages and date and sign each page and attachment. — Why: Altered or reconstructed data lose all evidence value. · Sources: nci-lab-records
- **LAB-46** [SHOULD] Record every deviation from the procedure on the as-run copy (redlines), with the reason and who authorised it. — Why: Unrecorded deviations make a pass meaningless. · Sources: nasa-se-handbook (Table 5.3-1 (as-run procedure, redlines))
- **LAB-47** [MUST] Mark a reading outside tolerance as a failure, apply the sheet's stop condition, and open a nonconformance report with its disposition. — Why: Continuing after an out-of-tolerance reading can destroy the board and hide the cause. · Sources: nasa-se-handbook (Table 5.3-1 (nonconformance instructions))

### Batteries and stored energy

- **LAB-48** [MUST] Before connecting a battery, inspect it for swelling, leaks and dents, and measure its open-circuit voltage against the datasheet range. — Why: A damaged cell can vent or ignite when loaded. · Sources: dal-battery-swp (§2)
- **LAB-49** [MUST] Connect a battery only after the short check, with V, I and T limits set (BMS or supply) before the test; disconnect in reverse order and insulate the leads. — Why: A battery has no current limit; order and limits keep a fault from becoming a fire. · Sources: dal-battery-swp, appliedee-smoke (Dalhousie §2–4)
- **LAB-50** [MUST] Discharge capacitors and prove dead before handling; above 50–60 V DC use insulated tools, PPE and never work alone. — Why: Stored energy remains after switch-off and can shock or arc. · Sources: abdn-hvdc, dal-battery-swp (Aberdeen §11, §13, §14.2; Dalhousie §1)
- **LAB-51** [TIP] Store lithium-ion cells at about 40 % state of charge on low shelves, leads insulated, away from conductive surfaces. — Why: Reduces stored energy, drop damage and accidental shorts. · Sources: dal-battery-swp (§3–4)

### Development test vs production test

- **LAB-52** [SHOULD] Keep design verification (proves the design, long, run on few units) separate from production test (proves each unit was built right, assumes a good design, short and automated). — Why: Mixing them gives slow production tests and weak design evidence. · Sources: ungar-ipc-fbt (Introduction)
- **LAB-53** [SHOULD] Plan production test from the board's failure modes: AOI, X-ray and ICT or flying probe for structural faults, then a functional board test; add test points since ICT often reaches about 70 % of nodes. — Why: Structural tests miss functional faults; inaccessible nodes cannot be tested. · Sources: ungar-ipc-fbt (Manufacturing test strategies; FBT section)

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
