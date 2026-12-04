# Review and deliverables

## The review checklist

- [ ] Is there a block diagram with DUT, real-time target, I/O, conditioning, FIU, loads, supplies and e-stop?
- [ ] Was the channel list derived from the DUT connectors, with range, unit, instrument and FIU per pin?
- [ ] Does each channel have a contract (scaling, polarity, offset, impedance, isolation) and a loopback result?
- [ ] Are all absent bus nodes simulated, with valid E2E counters/CRCs and the ability to corrupt them?
- [ ] Is the FIU in series, rated for continuous and peak current, and protecting rig instruments during shorts?
- [ ] Which FIU faults are played by a mission, and which are not?
- [ ] Can the cell emulators sink balancing current, and is their accuracy better than the BMS tolerance?
- [ ] Is thermistor emulation accurate at the cold-end resistances, with open and short states?
- [ ] Is the model step budget (TET + latency + margin) documented, with zero overruns logged?
- [ ] Are loop latency, jitter and bus-message age measured and accounted for in reaction-time verdicts?
- [ ] Are instruments calibrated, traceable and recorded with due dates in each run?
- [ ] Is the e-stop hardwired, category 0/1, latching, with a reset that does not restart?
- [ ] For HV: closed area, warning lights, interlocks, no lone working, prove-dead procedure?
- [ ] Does each record carry DUT S/N, HW rev, firmware hash, rig and model versions?
- [ ] Are real records judged by the same oracles as virtual runs, and are verdicts labelled VIRTUAL / REAL?
- [ ] Are tests scripted against a bench abstraction (XIL-like) and repeatable with fixed seeds?

## Deliverables

- Rig block diagram and wiring list per harness (pin, net, destination, FIU)
- Channel list with contracts (range, unit, scaling, instrument, FIU, software signal)
- Restbus configuration from the communication database, with E2E / counter handling
- FIU fault list mapped to requirements, safety mechanisms and missions
- Sensor emulation spec (cells, thermistors, encoders) with accuracy at the values used
- Real-time budget: step size, TET, latency, margin, overrun log
- Rig verification report: loopback per channel, calibration certificates and due dates
- Test vectors (missions) and oracles, identical to the virtual bench
- Run records (e.g. ASAM MDF) with DUT, firmware, rig and model identification
- Verdict report per requirement × mission, labelled VIRTUAL or REAL
- Rig safety file: e-stop circuit, interlocks, HV procedure, risk assessment
- List of differences virtual vs real and the model updates they triggered

## What is not verified

- ISO 13850, IEC 60204-1 and EN 50191 were not opened (paid / blocked); e-stop and test-area rules come from a trade article and two university lab rules.
- No read source covers protecting rig instruments when the FIU shorts a line; the rule is common practice.
- Cell and thermistor emulator figures are from one vendor's preliminary datasheets; other vendors differ (one 7 V / 300 mA class was seen only in search results).
- No read source gives a required ratio between HIL step and DUT control period, or a measurement-uncertainty ratio (4:1 is a rule of thumb).
- ASAM XIL and MDF specifications themselves were not read, only their public scope pages.
- No platform check file was named in the task, so no rule carries a 'check' id.

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
