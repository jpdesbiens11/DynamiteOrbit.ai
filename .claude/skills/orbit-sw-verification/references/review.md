# Review and deliverables

## The review checklist

- [ ] Does every test case trace to a requirement, and every requirement to at least one test and result?
- [ ] Were the expected results written from the requirements, not from the code's output?
- [ ] Is every requirement testable: quantity, limit with unit, tolerance, reaction time?
- [ ] Does each limit have approach / cross / hold / return cases and 3-value boundary values?
- [ ] Are invalid, implausible, stale and saturated inputs tested for each input?
- [ ] Is each fault of the safety analysis injected, with its reaction and reaction time checked?
- [ ] Do the missions cover nominal, envelope corners, misuse and every life-cycle phase?
- [ ] Were missions derived from requirement limits rather than from thresholds in the code?
- [ ] Is it clear what MIL, SIL, PIL and HIL each proved, with the same vectors and oracles?
- [ ] Do back-to-back results (model vs code) pass at every step within stated tolerances?
- [ ] Were execution time, stack and memory measured on the target under worst case?
- [ ] Is the plant model validated against measurements, and in which domain?
- [ ] Which coverage criterion was required, and was it measured on the release-compiled code?
- [ ] Is every uncovered item explained: missing test, missing requirement, dead or deactivated code?
- [ ] Did the candidate pass the full regression with zero new failures against the baseline?
- [ ] Was the reserve test set kept away from the developer / AI and played at the gate?
- [ ] Were requirements, oracles, missions and plant frozen during the comparison?
- [ ] Does each report name software hash, build options, tools, bench and configuration?
- [ ] Are virtual results labelled VIRTUAL with uncertainty and caveats?
- [ ] Are requirements 'not judged' listed with their reason rather than counted as passed?
- [ ] Were safety-related tests designed or reviewed independently of the author?
- [ ] Are tools that replace verification steps qualified or justified?

## Deliverables

- Software verification plan: rungs, criteria, coverage target, independence, exit criteria
- Requirements ↔ test cases ↔ results traceability matrix (both directions)
- Test case specifications with typed oracles, tolerances and requirement keys
- Mission / duty-cycle profile set with class, targets and goals (stimuli in physical units)
- Fault-injection list mapped to the safety analysis and expected reactions
- Back-to-back report model vs SIL and PIL with tolerances
- Structural coverage report on release-compiled code, with justification of every gap
- Target timing, stack and memory measurements against budgets
- Regression comparison candidate vs baseline (cell by cell) and gate decision
- Test logs / recorded data files with software hash and bench configuration
- Defect reports and their status
- Test completion report with residual risks and the list of 'not judged' requirements
- Plant-model validation note (domain, data, uncertainty)
- Statement of what is VIRTUAL and what was run on hardware

## What is not verified

- ISO 26262-6:2018 and DO-178C were not opened (paid; ISO page refused access): table ratings and clauses come from vendor summaries and a DO-178B-based NASA tutorial.
- NASA Software Engineering Handbook pages (SWE-191, SWE-219 guidance) refused access (403); only the NPR 7150.2D requirement text was read.
- No read source gives a number for the oracle sampling ratio (≤ 1/10 of t_max is a rule of thumb) or for the hysteresis / confirmation-time test sequence.
- Tool qualification (DO-330, ISO 26262-8) was not read; only its existence and role via an encyclopedia article.
- The held-back reserve set rule is transposed from machine-learning practice (Google course); no software-safety standard read states it.
- No platform check file was named in the task, so no rule carries a 'check' id.

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
