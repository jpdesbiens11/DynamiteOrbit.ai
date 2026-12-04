---
name: orbit-hil
description: Hardware-in-the-loop rig and system test bench. When the AI specifies, reviews or documents a HIL rig or multi-board bench: channel list, FIU, emulation, restbus, timing, safety and run records. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# Hardware-in-the-loop rig and system test bench

> DynamiteOrbit.ai skill `hil` — 50 rules applied (22 MUST, 27 SHOULD, 1 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

When the AI specifies, reviews or documents a HIL rig or multi-board bench: channel list, FIU, emulation, restbus, timing, safety and run records.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### Purpose and inputs

- **HIL-01** [SHOULD] Specify the rig from the DUT test needs first: requirements to verify, missions to play, the I/O and bus list, the plant model and its real-time step. — Why: A rig bought before the I/O list is known misses channels or over-buys. · Sources: ni-hil-arch (Recommendations)
- **HIL-02** [MUST] Derive the channel list pin by pin from the DUT connectors: pin, net, nature, direction, range with unit, rig instrument, FIU yes/no, and the software signal it reaches. — Why: Channels typed by hand drift from the board; the reviewer checks the list against the schematic. · Sources: ni-hil-arch, opalrt-pitfalls (NI recommendations; OPAL-RT #4, #9)
- **HIL-03** [SHOULD] Take each channel range from the board circuit (divider ratio, rail, sensor span) and add the fault values to be played; never use the instrument full scale as the channel range. — Why: A range copied from the instrument hides overrange and resolution problems. · Sources: practice
- **HIL-04** [MUST] Write a contract per channel (unit, scaling, polarity, offset, filtering, source/load impedance, isolation, reference) and keep it as the single source of truth for the channel map. — Why: Scaling and polarity mismatches are the most common cause of false HIL failures. · Sources: opalrt-pitfalls (#4, #9)

### Rig architecture

- **HIL-05** [SHOULD] Draw the rig as blocks: operator PC, real-time target with the plant model, I/O, signal conditioning, FIU, loads, bus interfaces, power supplies, emergency stop, DUT. — Why: The block diagram is the first thing a HIL reviewer asks for. · Sources: ni-hil-arch, mw-hil
- **HIL-06** [SHOULD] Put signal conditioning between the precision I/O and the DUT for level shifting, isolation, filtering and protection. — Why: Direct connection exposes costly I/O cards to DUT faults and wrong levels. · Sources: ni-hil-arch
- **HIL-07** [SHOULD] Load every DUT output whose driver diagnostics the software reads (open load, overcurrent) with the real load or an equivalent electronic or resistive load. — Why: An unloaded output reads as open load, so diagnostics and current paths are not tested. · Sources: ni-hil-arch, dspace-fault-sim, practice
- **HIL-08** [MUST] Simulate every absent bus node with a restbus generated from the communication database (DBC, LDF, ARXML) at the specified cycle times. — Why: Without the expected periodic traffic the DUT enters timeout or degraded modes. · Sources: dspace-restbus, ni-restbus
- **HIL-09** [MUST] Make the restbus produce valid E2E protection, rolling/alive counters, CRCs and network-management states, and allow them to be corrupted on purpose. — Why: Otherwise the DUT flags the simulated nodes as faulty and safety reactions cannot be tested. · Sources: dspace-restbus, practice
- **HIL-10** [TIP] Let each node or frame be switched between simulated and real, so the same rig runs with one real board or the whole chain. — Why: Lets the campaign grow from one board to the system without rewiring. · Sources: ni-restbus
- **HIL-11** [MUST] Power the DUT from programmable supplies with current limits set just above the expected draw, and log the current of each supply rail. — Why: Supply current is a cheap diagnostic and the limit protects the DUT during fault tests. · Sources: practice, dal-battery-swp
- **HIL-12** [SHOULD] Never feed a rig supply into a pin already driven by an emulated sensor, actuator or another board. — Why: Two sources on one net give wrong stimuli and can damage the DUT or the rig. · Sources: practice

### Fault insertion

- **HIL-13** [MUST] Place the fault insertion unit in series between the rig I/O and each DUT pin to be faulted, transparent (pass-through) in its default state. — Why: Faults must reach the DUT pin as in the vehicle harness, without rewiring. · Sources: ni-fiu, ni-hil-arch
- **HIL-14** [SHOULD] Offer per faultable channel: open circuit, short to ground, short to supply/battery, pin-to-pin short and intermittent open (pulsed relay). — Why: These are the harness and connector faults that safety analyses list. · Sources: ni-fiu, dspace-fault-sim
- **HIL-15** [MUST] Rate each FIU path for the channel's continuous and peak current and its voltage; use high-current relay paths for power and load lines. — Why: Under-rated relays weld or open during a short and corrupt the test. · Sources: ni-fiu, ni-hil-arch (NI: e.g. 2 A / 150 V signal FIU vs 12 A FIU)
- **HIL-16** [SHOULD] When a short is inserted, disconnect or protect the rig instrument on that line so the fault current does not flow into it. — Why: Shorting a line still driven by an analog output can destroy the output stage. · Sources: practice
- **HIL-17** [SHOULD] Map every FIU fault to the requirement or safety mechanism it verifies and to the mission that plays it; list the faults no mission plays. — Why: Unplayed faults are untested safety mechanisms that reviewers look for. · Sources: practice
- **HIL-18** [SHOULD] Time-stamp each fault insertion and removal in the run record on the same clock as the I/O samples. — Why: Reaction times cannot be judged without the injection instant. · Sources: ni-fiu, opalrt-pitfalls (NI triggers; OPAL-RT #8)

### Sensor emulation

- **HIL-19** [SHOULD] Emulate each series cell with an isolated channel stackable to the full pack voltage, with accuracy well below the BMS cell-voltage tolerance (boards of ±0.3 mV class exist). — Why: An emulator less accurate than the BMS cannot verify its voltage thresholds. · Sources: dspace-ds5481, aau-bms-hil (DS5481 table)
- **HIL-20** [MUST] Use sink-capable cell channels when the DUT balances cells; a source-only channel cannot verify passive or active balancing. — Why: Balancing current must flow into the emulator; source-only channels hide balancing faults. · Sources: aau-bms-hil, dspace-ds5481 (Aalborg §II)
- **HIL-21** [MUST] Emulate thermistors as programmable resistances over the whole R(T) curve, and check the emulator accuracy at the cold-end high resistances. — Why: Accuracy degrades at high resistance (e.g. ±20 % above 250 kΩ on one board), i.e. at cold NTC temperatures. · Sources: dspace-ds5486 (DS5486 table)
- **HIL-22** [SHOULD] Provide open-sensor and shorted-sensor states for each emulated sensor, as well as the in-range values. — Why: Sensor plausibility and wire-break detection are safety requirements to verify. · Sources: dspace-ds5486, dspace-ds5481 (DS5486: 400 MΩ open, 1 Ω short (typ.))
- **HIL-23** [SHOULD] Generate encoder and resolver signals from the plant angle on FPGA-timed I/O and verify the pulse error (e.g. below 1 in 100 000 pulses). — Why: CPU-timed pulse generation drops or jitters edges at speed. · Sources: twente-encoder, ni-hil-arch
- **HIL-24** [SHOULD] Model sensor non-idealities in the plant: quantization, offset, drift, noise, transport delay, saturation and rate limits. — Why: Ideal sensors hide filter, windup and recovery defects. · Sources: opalrt-pitfalls (#7)
- **HIL-25** [MUST] Keep emulated levels within the DUT absolute maximum ratings unless the case is an abuse test with an approved procedure. — Why: An over-stressed DUT gives invalid results and a damaged prototype. · Sources: practice

### Timing and latency

- **HIL-26** [MUST] Size the model step so Ts ≥ TET_max + HLT_max + idle margin (e.g. 20 % of Ts); log overruns, and treat any overrun as an invalid run. — Why: An overrun silently stretches simulated time and falsifies timing verdicts. · Sources: mw-step-budget, opalrt-pitfalls (MathWorks budget equations; OPAL-RT #1)
- **HIL-27** [SHOULD] Choose the step from the fastest phenomenon the test must observe, and keep it several times shorter than the DUT control period. — Why: Too coarse a step aliases fast dynamics and misjudges the controller. · Sources: opalrt-pitfalls (#1, #3)
- **HIL-28** [SHOULD] Measure and record end-to-end loop latency and jitter (rig output → DUT → rig input) and I/O data age under load; state how they enter reaction-time verdicts. — Why: Unknown rig latency is charged to the DUT and fails or passes it wrongly. · Sources: opalrt-pitfalls (#1)
- **HIL-29** [SHOULD] Time-stamp bus messages and measure their age, jitter and loss at worst-case bus load. — Why: Separates DUT timing defects from network effects. · Sources: opalrt-pitfalls (#5)
- **HIL-30** [SHOULD] Use FPGA-based I/O for signals faster than the real-time CPU loop: PWM capture, encoders, resolvers, fast fault reactions. — Why: A CPU loop cannot resolve microsecond edges. · Sources: ni-hil-arch, twente-encoder

### Calibration and rig verification

- **HIL-31** [MUST] Use instruments calibrated with traceability to SI; record each instrument's ID, calibration date and due date in every run. — Why: Without traceability a measured verdict has no stated uncertainty. · Sources: nist-traceability, nasa-se-handbook (Table 5.3-1 (calibration data))
- **HIL-32** [MUST] Before a campaign, verify each channel end to end by loopback at known values (zero, mid, full scale) and record the error against the channel contract. — Why: Wiring, scaling and polarity errors are found before they become false verdicts. · Sources: opalrt-pitfalls (#4)
- **HIL-33** [SHOULD] Check that each rig measurement's uncertainty is small against the requirement tolerance (a ratio of about 4:1 is a typical rule of thumb). — Why: A measurement as uncertain as the tolerance cannot decide pass or fail. · Sources: nist-traceability, practice
- **HIL-34** [SHOULD] Re-verify the rig after any wiring, firmware or configuration change; results from before and after are not compared until it passes. — Why: Rig drift creates false regressions or hides real ones. · Sources: opalrt-pitfalls (#9)

### Test automation

- **HIL-35** [SHOULD] Script tests against an abstraction of the bench (ASAM XIL ports: model access, electrical error simulation, ECU, diagnostics, network) so the same test runs on MIL, SIL and HIL. — Why: Bench-specific scripts block reuse and invite divergent test versions. · Sources: asam-xil
- **HIL-36** [MUST] Seed noise, set deterministic initial conditions and store automatically, per run, the logs, timing traces, configuration and build IDs. — Why: An unrepeatable HIL failure cannot be debugged or regression-tested. · Sources: opalrt-pitfalls (#8)
- **HIL-37** [SHOULD] Record measurements in a standard format such as ASAM MDF, keeping raw values, conversion rules and metadata. — Why: Proprietary or converted-only logs lose raw data and tool independence. · Sources: asam-mdf
- **HIL-38** [SHOULD] Bring the DUT to a defined initial state before each case: power cycle, non-volatile memory content, calibration data set. — Why: State left by the previous case makes results order-dependent. · Sources: practice

### Safety of the rig

- **HIL-39** [MUST] Fit a hardwired emergency stop that removes DUT and load power (stop category 0 or 1), latches, overrides all other functions and needs a manual reset that does not restart the test. — Why: A software stop can fail with the software it protects. · Sources: ctrl-design-estop, iec-60204-1, iso-13850
- **HIL-40** [MUST] Above 50–60 V DC, run the rig in a closed area with warning lights, interlocked access and no lone working; only authorised persons operate it. — Why: Battery and HV rigs can deliver lethal shock and arc flash. · Sources: abdn-hvdc, dal-battery-swp, en-50191 (Aberdeen §10–11 (50 V); Dalhousie §1 (60 V DC))
- **HIL-41** [SHOULD] Prefer isolated low-voltage cell emulators to real cells; with real cells add fusing, BMS limits on V, I and T, and isolate the test from common areas. — Why: Real cells bring fire and thermal-runaway risk into the lab. · Sources: dal-battery-swp, aau-bms-hil
- **HIL-42** [MUST] Before touching rig wiring: isolate all supplies, lock the isolation, prove dead at the point of work and discharge capacitors. — Why: Stored energy in DC links and emulators remains after switch-off. · Sources: abdn-hvdc (§13, §14.2)
- **HIL-43** [MUST] Use FIUs, instruments and leads rated (IEC 61010-1, measurement category) for the rig's highest working voltage. — Why: Under-rated equipment fails dangerously on the first transient or short. · Sources: iec-61010-1, ni-fiu
- **HIL-44** [SHOULD] Bond the rig chassis to protective earth, keep one signal reference point, and isolate floating high-voltage domains from the low-voltage I/O. — Why: Ground loops corrupt measurements and unearthed metal can become live. · Sources: abdn-hvdc, ni-hil-arch (Aberdeen §14.7.6)

### Records, traceability, virtual vs real

- **HIL-45** [MUST] Record per run: DUT serial number, hardware revision, firmware hash, rig configuration and channel-map versions, plant-model version, instruments with calibration dates, mission, operator, date. — Why: A run that cannot be tied to its DUT and rig state is not evidence. · Sources: opalrt-pitfalls, nasa-se-handbook (OPAL-RT #9; Table 5.3-1)
- **HIL-46** [MUST] Judge a real-rig record with the same missions, oracles and tolerances as the virtual bench; the judging function must not change between them. — Why: Different judges make virtual and real verdicts incomparable. · Sources: practice, asam-xil
- **HIL-47** [SHOULD] Self-test the judging path: a virtual record exported in the rig record format and read back must give the same verdict. — Why: Proves the record format and the oracles agree before real data arrive. · Sources: practice
- **HIL-48** [SHOULD] When virtual and real verdicts differ, check rig scaling, model fidelity and the DUT before changing anything; update and re-validate the plant model from the real data. — Why: Editing the model to match one run hides a real DUT defect. · Sources: nasa-std-7009b, nasa-se-handbook (7009B M&S 17–18; SE §5.4 (compare with expected))
- **HIL-49** [MUST] Label each verdict with its source, VIRTUAL (model) or REAL (rig, DUT serial), and never add both into one pass count. — Why: Mixing model and hardware results overstates hardware evidence. · Sources: nasa-std-7009b (§4.3.8 M&S 32)
- **HIL-50** [MUST] Records come only from the rig logger: an AI or a person may annotate a record but never create or edit measured values. — Why: Edited measurements destroy the evidence value of the whole campaign. · Sources: practice

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
