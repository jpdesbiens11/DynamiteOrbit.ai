# Review and deliverables

## The review checklist

- [ ] Does each test sheet give purpose, setup, settings, steps, values with tolerances, record table, pass/fail and stop conditions?
- [ ] Are hazards and precautions written into the procedure where they occur?
- [ ] Was a visual and polarity inspection done and recorded before power?
- [ ] Were rail-to-ground and rail-to-rail resistances measured and compared with expected values?
- [ ] Was first power applied from a current-limited bench supply with a stated limit and ramp?
- [ ] Were rails brought up one at a time and each rail voltage recorded against tolerance?
- [ ] Is a thermal camera (not touch) used to look for hot spots?
- [ ] Are the DMM and leads rated for the measurement category and voltage involved?
- [ ] Does each reading say where the probes go, one measurement at a time?
- [ ] Are floating nodes measured with a differential or isolated probe, never a scope ground clip?
- [ ] Are probes compensated and grounded with a short spring for fast edges and ripple?
- [ ] Are scope settings (ratio, coupling, bandwidth limit) recorded with each waveform?
- [ ] Is the work done in an ESD protected area with tested wrist straps?
- [ ] Is the device ID read before flashing, and is readout protection left reversible?
- [ ] Are board serial, revisions, firmware version and instrument calibration dates on every record?
- [ ] Are raw data unaltered, and deviations and nonconformances recorded with disposition?
- [ ] Are battery and capacitor energy handled with inspection, limits, discharge and PPE?
- [ ] Is development test kept distinct from the production test strategy?

## Deliverables

- Bring-up procedure (before power, first power, rail sequence) with stop conditions
- Functional test plan: one sheet per test with setup diagram, settings, steps, tolerances and record table
- Instrument list with type, range, accuracy and calibration due date
- Test-point map: named points on the board image matching the schematic
- Filled record tables (as-run) with raw readings, units and pass/fail
- Lab notebook entries: serial, revisions, firmware, instruments, operator, date
- Nonconformance reports and dispositions
- Programming record: device ID read, firmware hash, tool version, protection level
- Safety notes: ESD handling, hazardous energy, battery procedure
- Production test outline: structural tests, functional board test, test-point coverage

## What is not verified

- IEC 61010-1 / 61010-2-030 and ANSI/ESD S20.20 were not read (paid; S20.20 scope page refused access); categories come from a Fluke note that uses 'CAT 0' instead of CAT I.
- No TI, ADI or university bring-up checklist covering the whole sequence was found; first-power rules combine a TI article, two vendor guides and a fabricator help page.
- No read source states when to use the 20 MHz scope bandwidth limit for ripple; the rule only asks to follow and record the specification's conditions.
- Reading the device ID before flashing is supported only indirectly (OpenOCD expected-id); the 'stop on mismatch' gate is common practice.
- Thresholds for hazardous DC (50 V vs 60 V) differ between the two university rules read; no standard text was read for them.
- No platform check file was named in the task, so no rule carries a 'check' id.

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
