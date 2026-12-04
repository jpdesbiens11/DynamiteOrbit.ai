# Review and deliverables

## The review checklist

- [ ] Does every requirement map to a block, and every block to a requirement?
- [ ] Is every input reverse-polarity protected, clamped and fused, including every battery and cell tap?
- [ ] Are fuses rated for the full DC voltage they must break, with breaking capacity ≥ fault current?
- [ ] For vehicle inputs: are load dump, pulse 1, cold crank and superimposed AC covered with numbers?
- [ ] Is inrush into bulk or DC-link capacitance limited, and is the precharge path sized and timed out?
- [ ] Is regulator dissipation and TJ computed at max VIN, load and ambient?
- [ ] Is every IC pin decoupled per datasheet, with MLCC capacitance derated for DC bias?
- [ ] Are reset, boot pins, debug header, crystal load caps and gain margin per the MCU and crystal data?
- [ ] Are all unused pins and inputs at a defined level, and are power drives held off during reset?
- [ ] Is every thermistor, divider and shunt actually wired to an ADC channel listed in the pin table?
- [ ] Are ADC inputs filtered, settled to ½ LSB, clamped, and is the reference decoupled?
- [ ] Are shunts Kelvin-connected with the filter at the amplifier?
- [ ] Is each isolation barrier declared (working voltage, level) and real on the board: keep-out, spacing, grouped parts?
- [ ] Does any squib or pyro drive rely on a single switch? Is there arming and loop diagnostics?
- [ ] Does every inductive load have a freewheel or clamp, with switch VDS checked?
- [ ] Are RS-485/CAN terminations, fail-safe bias, stubs, TVS and isolation right for the topology?
- [ ] Is the ESD level per connector stated, and is each TVS placed at the connector with no stub?
- [ ] Are cell sense lines fused at the cell, filtered per datasheet, with open-wire detection and balancing heat checked?
- [ ] Are voltage, power and temperature derated for every capacitor, resistor and semiconductor?
- [ ] Does every part have a real orderable MPN, a checked footprint, active lifecycle and stock?
- [ ] Are net names, values, ratings and reference designators complete and consistent?
- [ ] Is there a test point on every rail, ground and key signal?
- [ ] Are power budget, thermal table and worst-case threshold analyses delivered?
- [ ] Are planes, return paths and creepage constraints handed to layout, and is the board 100 % routed?

## Deliverables

- Requirement list with IDs and requirement → block traceability matrix
- Block diagram with power domains, isolation barriers and working voltages
- Schematic (PDF and native), sheets by function, title block and revision
- MCU pin table with reset states, pulls and ADC channel map for every sensor
- Fuse and protection table: every source and tap, fuse MPN, ratings and location
- Power budget per rail and regulator loss and thermal (TJ) table
- Worst-case analysis of dividers, thresholds and ADC scaling
- Crystal load-capacitance and gain-margin calculation
- Derating table: rated vs worst-case stress for each part
- Isolation declaration: barriers, working voltage, insulation level, creepage/clearance targets
- BOM with MPN, manufacturer, assembler part code, basic/extended flag, lifecycle and alternate
- Layout constraint notes: stack-up and planes, net classes (HV, high current, Kelvin), keep-outs, placement rooms
- Test-point list and bring-up / programming instructions (debug header, bootloader)
- Design notes: each key choice with alternatives and reason (e.g., LDO vs buck, ideal diode vs Schottky)
- Design review record with each finding closed or recorded as open

## What is not verified

- IPC-2221B Table 6-1 values and IEC 60664-1 creepage tables are paid; only scope or contents pages were opened, so spacing numbers are not restated here.
- ISO 16750-2 and ISO 7637-2 values come only from TI SLVAE57; iso.org pages returned 403.
- IEC 61000-4-2 levels come from TI SLLA305A; the 2025 edition was not checked for changes.
- NASA EEE-INST-002 (2003/2008) is a space-grade baseline, reported as superseded by NASA-STD-8739.11; commercial projects may relax it by documented decision.
- No free standard was found that mandates fusing cell sense taps; the rule rests on an APC Battcon 2002 paper and common BMS practice (UL 1973 / IEC 62619 not read).
- Two-switch squib topology is supported by an ST L9678 application note only; initiator all-fire / no-fire values are vendor-specific and not given.
- ST AN2867 was read as a Rev 10 (2015) mirror and ADI MT-101 via an ESCIES copy; st.com and analog.com PDFs were unreachable. AN2834 (ADC accuracy) and MT-031 (grounding) not read.
- MLCC case-size and rated-voltage effect on DC bias is common practice; the Murata pages read did not state it.
- JLCPCB fees and basic/extended lists change often; the stock-check and part-code workflow was not documented on the pages read.
- Power sequencing, power-good, watchdog, I²C pull-ups, test-point and pin-table rules are from common practice, not from a single source read.

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
