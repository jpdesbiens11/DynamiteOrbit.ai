# Review and deliverables

## The review checklist

- [ ] Does every module, task and test trace to a requirement ID, and every requirement to a test or analysis?
- [ ] Is the layering respected: no register access above drivers/HAL, no layer skipped?
- [ ] Does the HW/SW interface table match the board nets, with reset and safe output levels?
- [ ] Is the task table complete (period, priority, deadline, measured WCET) with CPU load margin?
- [ ] No heap after init, no recursion, every loop bounded?
- [ ] Is each stack sized by analysis, confirmed by a high-water mark and guarded?
- [ ] Are ISRs short, shared data volatile, and multi-byte accesses atomic?
- [ ] Is the safe state defined, reachable from every state and entered on every detected fault?
- [ ] Is each state machine explicit, with every transition and invalid event tested?
- [ ] Does each sensor have range, rate and stuck-at checks and a valid/unknown/stale status?
- [ ] Do all communications and hardware waits have a timeout with a defined reaction?
- [ ] Is the watchdog kicked from one place only after all tasks check in, never from a timer ISR?
- [ ] Are brown-out, flash CRC, RAM and clock checks present where safety-relevant?
- [ ] Is the measured fault reaction time within the fault tolerant time interval?
- [ ] Is latching vs auto-recovery decided and justified for each fault?
- [ ] Are overflow, wrap, division by zero, shift counts and casts guarded?
- [ ] Do physical variables carry units in their names and documented scaling?
- [ ] Zero warnings with -Werror and zero unjustified static-analysis findings?
- [ ] Is there a coding-standard compliance summary with a deviation record per violation?
- [ ] Are config tables separate, versioned, CRC-protected, with safe defaults on mismatch?
- [ ] Are safety messages protected by CRC, counter, data ID and receive timeout?
- [ ] Does the bootloader verify the image and revert an unconfirmed or interrupted update?
- [ ] Were faults injected and boundaries tested, with results and coverage recorded?
- [ ] Are code generators and other tools assessed for confidence or qualification?
- [ ] Are the standard and level stated, with no claim of compliance?

## Deliverables

- Software requirements list with IDs, rationale, verification method and hazard links
- Architecture note: layers, modules, task table, data ownership, safe state
- Hardware/software interface table derived from the board nets
- State machine diagrams and transition tables with their tests
- Fault table: detection, threshold, debounce, reaction, latching, reaction time vs FTTI
- Source tree (app, services, drivers, HAL, cfg, io, test) in ISO C, one .h per .c
- Build files with compiler version, warning flags (-Werror) and the map file
- Static analysis report and coding-standard compliance summary with deviation records
- Versioned configuration/calibration tables with CRC
- Unit, integration and fault-injection test results with coverage report
- Timing and stack report: WCET per task/ISR, CPU load, stack high-water marks
- Traceability matrix requirement ↔ module ↔ test ↔ hazard
- Bootloader/update description and released image with version and hash
- Release notes with known limitations, open items and tool confidence notes

## What is not verified

- iso.org refused access (HTTP 403): ISO 26262-6 and -8 scope pages not opened; content seen only via Wikipedia and a vendor white paper.
- IEC 61508-3: only the webstore scope page; the Annex A/B technique tables per SIL were not read.
- DO-178C and DO-330 texts not read; only the RTCA page and Wikipedia.
- MISRA C:2012/2023 rule text not read (sold); only the scope page and the free MISRA Compliance:2020.
- NASA-HDBK-2203 (swehb.nasa.gov) refused access; NPR 7150.2 SWE items were read through NASA-STD-8739.8B instead.
- No source read gives a number for CPU load margin, stack margin or a WCET method; left to the project's requirements.
- Brown-out level, units in names, latching vs auto-recovery and two-copy NV writes rest on common practice only.
- Ganssle's article was read in a mirror of version 1.2 (2004); the JPL standard in a public mirror without LOC-5/6.

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
