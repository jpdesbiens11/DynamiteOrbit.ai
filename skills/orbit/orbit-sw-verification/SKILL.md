---
name: orbit-sw-verification
description: Software verification: requirements-based tests, missions, MIL / SIL / HIL. When the AI writes or reviews test cases, mission profiles, MIL/SIL/PIL/HIL campaigns, coverage or regression reports for embedded software. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# Software verification: requirements-based tests, missions, MIL / SIL / HIL

> DynamiteOrbit.ai skill `sw-verification` — 55 rules applied (31 MUST, 23 SHOULD, 1 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

When the AI writes or reviews test cases, mission profiles, MIL/SIL/PIL/HIL campaigns, coverage or regression reports for embedded software.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### Test basis and inputs

- **SWV-01** [MUST] Derive every test case and its expected result from a requirement (high-level, low-level or derived); never write a test or an expected value by reading the code. — Why: Tests written from code reproduce its bugs and cannot find a requirement that was never implemented. · Sources: nasa-mcdc-tutorial, npr-7150-2d (Tutorial §2.4 (DO-248A FAQ #44); NPR §4.5.3 SWE-066)
- **SWV-02** [MUST] Fix the expected result before the run; never accept the current output of the software as the oracle (no 'golden' output captured from the build under test). — Why: An oracle captured from the build under test turns every defect into the expected behaviour. · Sources: nasa-mcdc-tutorial (§2.4)
- **SWV-03** [MUST] Send back as not verifiable any requirement without a measurable quantity, a limit with its unit and, for a reaction, a time (e.g. 'open K+ within 200 ms after a cell exceeds 4250 mV'). — Why: Words like 'fast', 'safe' or 'adequate' give no pass/fail criterion; the reviewer rejects the test. · Sources: nasa-se-handbook (Appendix C, verifiability checklist)
- **SWV-04** [MUST] Keep a bidirectional trace: each requirement to its test cases and results, each test case to the requirements it verifies; list requirements with no test and tests with no requirement. — Why: Without the trace the reviewer cannot see requirement coverage or orphan tests. · Sources: wikipedia-do178c, parasoft-26262, nasa-mcdc-tutorial (Wikipedia 'Traceability'; Tutorial §2.2)
- **SWV-05** [MUST] Place the software, models, plant model, test scripts, stimuli and test tools under configuration management before a run counts as verification evidence. — Why: A verdict on an unidentified build or bench cannot be reproduced or audited. · Sources: npr-7150-2d (§4.5.4 SWE-187)

### Test oracles

- **SWV-06** [SHOULD] Write each oracle as one of four kinds: bound (stays within min–max), envelope (time-varying band), reaction (event then response within t_max) or state (mode reached and held). — Why: A typed oracle can be judged by a machine and reviewed; free text cannot. · Sources: practice, nasa-se-handbook (Table 5.3-1 (values with tolerances))
- **SWV-07** [MUST] Give each limit a tolerance and say where it comes from (requirement accuracy, sensor accuracy, sample period); judge pass/fail numerically, never by eye on a plot. — Why: Visual judgement is not repeatable and an expert reviewer will reject it. · Sources: nasa-se-handbook (Table 5.3-1)
- **SWV-08** [SHOULD] Time a reaction from the instant the stimulus crosses its threshold to the output change, and log at a period well below the limit (typically ≤ 1/10 of t_max). — Why: A coarse log can hide a late reaction or report a false failure at the edge. · Sources: practice
- **SWV-09** [SHOULD] Judge each oracle over the whole recorded run, not only at the end; a transient excursion outside a bound fails the case. — Why: End-value checks miss overshoot, glitches and short unsafe states. · Sources: practice, mw-b2b
- **SWV-10** [MUST] Report a requirement the oracle cannot read (no signal recorded, TBD value, analysis-only) as 'not judged' with its reason; never count it as passed. — Why: Silent gaps inflate the pass rate and hide unverified requirements. · Sources: practice, npr-7150-2d (§4.5.9 SWE-189 (explain what is not covered))

### Test case design: classes and boundaries

- **SWV-11** [MUST] Partition every input, output, configuration, timing and interface parameter into non-overlapping equivalence classes, valid and invalid, and exercise each class at least once. — Why: Untested classes (e.g. invalid or saturated inputs) are where field failures appear. · Sources: istqb-ctfl-4, parasoft-26262 (§4.2.1; ISO 26262-6 10.4.3)
- **SWV-12** [SHOULD] Use 3-value boundary analysis on every ordered limit: the boundary and both neighbours at the signal resolution (e.g. 4249, 4250, 4251 mV). — Why: 2-value BVA misses a '≤' coded as '='; the 3-value set catches it. · Sources: istqb-ctfl-4, istqb-bva (§4.2.2; white paper §1, §3)
- **SWV-13** [SHOULD] For a threshold with a confirmation time, play approach, cross, hold just under the confirmation time, hold past it, then return below the hysteresis band. — Why: Debounce, latch and hysteresis defects only show on these timed sequences. · Sources: practice, istqb-ctfl-4 (§4.2.1 (time-related partitions))
- **SWV-14** [SHOULD] Cover state machines with every valid transition and attempt each invalid transition, one invalid transition per test case. — Why: Missing or illegal transitions are common mode-logic defects; several per case mask each other. · Sources: istqb-ctfl-4 (§4.2.4)
- **SWV-15** [SHOULD] Use a decision table for any requirement that combines conditions and cover every feasible column. — Why: Combinations of conditions are otherwise sampled at random and gaps stay hidden. · Sources: istqb-ctfl-4 (§4.2.3)
- **SWV-16** [MUST] Add robustness cases for each input: out of range, implausible, stale, missing and saturated values, and check the specified reaction. — Why: Normal-range tests alone leave the defensive code unverified. · Sources: nasa-mcdc-tutorial, parasoft-26262 (Tutorial §2.2.1 (normal and robustness testing))

### Fault injection

- **SWV-17** [MUST] Inject each fault named in the safety analysis (sensor open or short, stuck value, bus timeout, bad CRC, watchdog) and check the specified safe reaction and its time. — Why: Safety mechanisms that are never triggered in test are unproven; ISO 26262-6 rates fault injection ++ at ASIL C and D. · Sources: parasoft-26262, iso-26262-6, mw-hil (ISO 26262-6 10.4.2 (as summarised))
- **SWV-18** [SHOULD] Inject one fault at a time first, then only the multiple-fault combinations the safety concept names; record the injection and reaction instants. — Why: Simultaneous faults mask each other and make a failure impossible to diagnose. · Sources: practice, istqb-ctfl-4 (§4.2.4 (one invalid transition per case))
- **SWV-19** [SHOULD] Check that a latched fault stays latched through the conditions the requirement lists and clears only by the specified recovery action. — Why: Unintended self-recovery after a safety fault is a classic review finding. · Sources: practice
- **SWV-20** [MUST] Verify by test every requirement tied to a hazard, a hazard cause or a mitigation; analysis alone is not enough. — Why: Hazard controls need test evidence for the safety case. · Sources: npr-7150-2d (§4.5.12 SWE-192)
- **SWV-21** [TIP] Run fault-injection cases back to back on the model and on the generated code on the target, with the same faults and oracles. — Why: A safety reaction correct in the model can differ in code (scaling, timing). · Sources: chalmers-b2b-fi, mw-b2b

### Mission and duty-cycle profiles

- **SWV-22** [MUST] Build missions from the operational profile: nominal use, each envelope corner (temperature, voltage, load), foreseeable misuse and each life-cycle phase (start-up, run, shutdown, storage). — Why: Tests that only cover nominal use miss the corners and phases where products fail. · Sources: musa-1989, fraunhofer-mission-profile, nasa-se-handbook (NASA SE §5.3.1.2.2 (operational scenarios))
- **SWV-23** [MUST] Take limit missions from the requirement limits, never from thresholds read in the software under test. — Why: Missions copied from the code's thresholds pass by construction even when the code is wrong. · Sources: nasa-mcdc-tutorial, practice (§2.4)
- **SWV-24** [SHOULD] Write each mission as timed stimuli in physical units (V, A, °C, s) with its class (functional, performance, safety, corner case, malfunction), its target requirement keys and its end goal. — Why: A mission without targets and goal cannot be judged or ordered for review. · Sources: practice
- **SWV-25** [SHOULD] Include long duty-cycle runs that exercise accumulation: counters, integrators, filters, timer wrap (a 32-bit ms tick wraps after about 49.7 days), thermal drift. — Why: Accumulation and wrap-around defects never show in short test cases. · Sources: practice, musa-1989
- **SWV-26** [SHOULD] Draw random or statistical runs from the operational profile and seed every random generator so any run can be replayed bit for bit. — Why: An unseeded failure cannot be reproduced, fixed or regression-tested. · Sources: musa-1989, practice

### MIL → SIL → PIL → HIL ladder

- **SWV-27** [SHOULD] State what each rung proves: MIL the algorithm against the plant model; SIL the C code on the host; PIL the cross-compiled object code on the target CPU; HIL the real ECU's I/O and timing in real time. — Why: Claiming a rung proves more than it does is a frequent review comment. · Sources: mw-sil-pil, mw-hil
- **SWV-28** [MUST] Run the same test vectors and oracles on every rung; moving from one rung to the next must not change any expected result. — Why: Rung-specific expectations hide divergence between model, code and hardware. · Sources: mw-sil-pil, asam-xil
- **SWV-29** [MUST] Compare model and code back to back (SIL and PIL) at every time step, with per-signal absolute and relative tolerances set by data type; any mismatch blocks the release. — Why: Back-to-back shows the generated code is equivalent to the verified model. · Sources: mw-b2b, iso-26262-6, chalmers-b2b-fi
- **SWV-30** [MUST] Do not claim target behaviour from SIL: compiler settings, overflow, code replacement, execution time and memory are shown only on the target (PIL or HIL). — Why: The host compiler and CPU differ from the target; SIL cannot see those defects. · Sources: mw-sil-pil
- **SWV-31** [SHOULD] Measure execution time, stack and memory use on the target under the worst-case mission and compare each with its budget. — Why: Overruns and stack overflow appear only on the target under load. · Sources: mw-sil-pil, parasoft-26262 (ISO 26262-6 10.4.2 resource usage (as summarised))
- **SWV-32** [MUST] Validate the plant model against measured data inside a stated domain before its MIL/SIL verdicts are used; outside that domain mark results as extrapolated. — Why: Verdicts against an unvalidated plant prove only that two models agree. · Sources: nasa-std-7009b, npr-7150-2d (7009B §4.2.5 M&S 17–18; NPR §4.5.6 SWE-070)
- **SWV-33** [MUST] Run the final verification on the target processor, or on a simulation matching its processor, timing, memory and interfaces. — Why: Host-only evidence does not cover the target platform. · Sources: npr-7150-2d, verifysoft-26262 (NPR §4.5.8 SWE-073; ISO 26262-6 9.4.5 (as summarised))

### Structural coverage

- **SWV-34** [MUST] Measure structural coverage only by running the requirements-based tests; coverage measures how thorough those tests are and is not a test method. — Why: Tests written to hit lines meet the number but verify nothing against requirements. · Sources: nasa-mcdc-tutorial (§2.2, §2.4)
- **SWV-35** [MUST] Pick the coverage criterion from the integrity level: DO-178 asks statement at levels A–C, decision at A–B, MC/DC at A; ISO 26262-6 9.4.4 rates MC/DC ++ only at ASIL D. — Why: A criterion below the level's objective fails the certification review. · Sources: nasa-mcdc-tutorial, verifysoft-26262, do-178c, iso-26262-6 (Tutorial §2.3 (DO-178B Table A-7); ISO 26262-6 9.4.4)
- **SWV-36** [SHOULD] Define the criterion in the report: statement = each statement run; decision = each decision both true and false; MC/DC = each condition shown to change its decision alone (≥ n+1 cases for n inputs). — Why: Misnamed coverage (e.g. condition coverage called MC/DC) is a common audit finding. · Sources: nasa-mcdc-tutorial (§2.3.1–2.3.5)
- **SWV-37** [MUST] Measure coverage on code built with the release compiler and options; where the compiler adds object code not traceable to source, analyse that code at object level. — Why: Source-level MC/DC does not guarantee object-level MC/DC and vice versa. · Sources: nasa-mcdc-tutorial (§2.5.1)
- **SWV-38** [MUST] Never report model coverage from MIL as code coverage; structural coverage comes from executing compiled code (SIL, PIL or target). — Why: Model coverage says nothing about the statements and branches of the shipped code. · Sources: mw-sil-pil, practice
- **SWV-39** [MUST] Resolve every uncovered item as: missing test, missing or incomplete requirement, dead code (remove it) or deactivated code (justify it); add only requirements-based tests. — Why: Covering gaps with code-driven tests hides missing requirements and unintended functions. · Sources: nasa-mcdc-tutorial, npr-7150-2d (Tutorial §2.4, ch. 6 (DO-178B 6.4.4.3); NPR §4.5.9 SWE-189)
- **SWV-40** [MUST] For each safety-critical component reach 100 % MC/DC, or record a reviewed waiver with its rationale for each shortfall. — Why: NASA requires it for safety-critical software; reviewers ask for every uncovered condition. · Sources: npr-7150-2d (§3.7.4 SWE-219)

### Regression campaign as a gate

- **SWV-41** [MUST] Re-run the full campaign on every candidate version; a single requirement that passed on the baseline and fails on the candidate rejects the version. — Why: A fix that breaks an accepted function is the most expensive defect to find late. · Sources: istqb-ctfl-4, npr-7150-2d, nasa-se-handbook (CTFL §2.2.3; NPR §4.5.11 SWE-191; SE §5.4)
- **SWV-42** [SHOULD] Compare candidate and baseline cell by cell (requirement × mission) and list new failures, fixed failures and cells that became not judged, separately. — Why: A global pass count can stay equal while one failure is traded for another. · Sources: practice
- **SWV-43** [SHOULD] Run the safety-related cases in every regression, even when impact analysis places the change elsewhere. — Why: Impact analysis misses side effects through shared data, timing and memory. · Sources: npr-7150-2d, istqb-ctfl-4 (SWE-191; CTFL §2.2.3 (impact analysis))
- **SWV-44** [SHOULD] Automate the campaign and keep it repeatable: the same build, inputs and seeds must give the same verdicts. — Why: Flaky verdicts make the gate meaningless. · Sources: istqb-ctfl-4, npr-7150-2d (CTFL §2.2.3; NPR §4.4.6 SWE-186)
- **SWV-45** [MUST] Keep a held-back reserve set of missions that the developer or the generating AI never sees; play it only at the gate and replace it if it leaks or is used for tuning. — Why: A design tuned against the visible tests passes them and fails new cases. · Sources: google-ml-test-set
- **SWV-46** [MUST] Freeze the yardstick for a comparison: requirements, oracles, missions, plant model and reserve set; a candidate may never change them. — Why: If the candidate can move the yardstick, a regression can be hidden by editing the test. · Sources: practice

### Reports and evidence

- **SWV-47** [MUST] Record for every run: software version and hash, build options, rung or target, plant model version, test tool versions, configuration, date and who ran it. — Why: A verdict that cannot be tied to a build and bench is not evidence. · Sources: nasa-se-handbook, npr-7150-2d (Table 5.3-1; NPR §4.4.7 SWE-063)
- **SWV-48** [MUST] Report pass/fail per requirement and per case with its evidence: measured value against limit and a link to the recorded data, never a bare tick. — Why: Reviewers must be able to check each verdict against the raw data. · Sources: nasa-se-handbook (Table 5.3-1 (verification report))
- **SWV-49** [SHOULD] Log each failure as a defect report: ID, test object and environment, steps to reproduce, expected and actual results, severity, priority and status. — Why: Incomplete defect reports cannot be reproduced or closed. · Sources: istqb-ctfl-4 (§5.5)
- **SWV-50** [SHOULD] Close a campaign with a completion report: summary, evaluation against exit criteria, deviations from plan, open defects and residual risks. — Why: The release decision needs the residual risk stated, not just counts. · Sources: istqb-ctfl-4 (§5.3.2)
- **SWV-51** [MUST] Label every result from a model or virtual bench as VIRTUAL, with an uncertainty statement and the model's validation domain; never present it as hardware evidence. — Why: Decision makers must know a verdict is an estimate from a model, not a measurement. · Sources: nasa-std-7009b (§4.3.8 M&S 32–33)
- **SWV-52** [SHOULD] Add an explicit warning to a report when a run broke model assumptions or limits, missed acceptance criteria, or produced execution warnings. — Why: Hidden caveats lead to accepting results outside the model's validity. · Sources: nasa-std-7009b (§4.3.8.1 M&S 32)

### Independence and review

- **SWV-53** [MUST] Have tests of safety-related requirements designed or reviewed by someone other than the code's author; code generated by an AI counts as authored by it. — Why: Authors share their own blind spots; DO-178C requires independence for many level A/B objectives. · Sources: istqb-ctfl-4, npr-7150-2d, wikipedia-do178c (CTFL §1.5.3; SWE-219 guidance; Wikipedia 'Software level')
- **SWV-54** [SHOULD] Evaluate the test results, record the evaluation, and have tests of critical software witnessed. — Why: Unreviewed logs are not verification; NASA asks for witnessing for Class A–C. · Sources: npr-7150-2d (§4.5.5 SWE-068; §4.5.3 SWE-066 note)
- **SWV-55** [SHOULD] Treat a tool that replaces a verification step (coverage analyser, automatic oracle, code generator) as needing qualification evidence (DO-330, or ISO 26262-8 tool confidence). — Why: An unqualified tool's verdict is not accepted as certification credit. · Sources: wikipedia-do178c, practice (Wikipedia 'Technology supplements' (DO-330))

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
