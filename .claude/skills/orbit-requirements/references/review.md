# Review and deliverables

## The review checklist

- [ ] Does each requirement have a unique ID, a single 'shall' and a rationale kept apart from the text?
- [ ] Can each be read only one way: no vague words, pronouns, escape clauses or and/or?
- [ ] Does each quantity carry an SI unit and a tolerance or limit, with measurement conditions?
- [ ] Does each reaction have a latency and each numerical output a tolerance?
- [ ] Is every output specified in every mode, including initialization and failed modes?
- [ ] Is there an If/then requirement for each failure, invalid input and out-of-range value?
- [ ] Does each requirement state what, not how, unless a justified design constraint?
- [ ] Is each at the right level and allocated to a discipline or element?
- [ ] Does each trace to a parent, and do the children fully cover each parent?
- [ ] Are derived requirements flagged and reviewed by safety?
- [ ] Does each have a verification method, a level and a pass criterion in the RVM?
- [ ] Are all interfaces in an ICD with owners, units, tolerances, timing and change authority?
- [ ] Are environmental requirements tailored to the life-cycle profile?
- [ ] Does each safety requirement name its hazard, integrity level, safe state and reaction time?
- [ ] Are all TBD/TBR items listed with owner, action and due date?
- [ ] Is the set consistent: no conflicts, no duplicates, one unit system, one glossary?
- [ ] Are all requirement areas covered (functional to human factors)?
- [ ] Are tolerances defendable rather than needlessly tight?
- [ ] Can each requirement be turned into a test oracle (state, stimulus, expected ± tol, deadline)?
- [ ] Is the baseline versioned and under change control with impact assessment?
- [ ] Were the SRR entrance and success criteria met, and its actions closed or planned?

## Deliverables

- Requirements specification per level: ID, text, rationale, type, parent, allocation, status, version
- Glossary of terms and list of units
- Traceability matrix: needs → system → discipline requirements → verification
- Requirements verification matrix: method, level, success criteria, procedure, result
- Interface requirement documents and ICDs with change authority
- Life-cycle environmental profile and the environmental requirements derived from it
- Hazard list with linked safety requirements, safe states and reaction times
- Mode × condition behaviour tables for each output
- Test oracle table: state, stimulus, expected value ± tolerance, deadline
- TBD/TBR list with owner, action and due date
- Baseline record (version, date, approval) and change log
- SRR record: entrance/success criteria, findings, actions and closure plan

## What is not verified

- INCOSE GtWR v4 and its free summary sheet refused access (HTTP 403); rule and characteristic numbers come from a vendor summary, C8–C10 and C12–C15 not checked.
- ISO/IEC/IEEE 29148: only the IEEE scope page; its list of characteristics and the StRS/SyRS/SRS outlines were not read (iso.org returned 403).
- MIL-STD-810H itself was not opened (only Wikipedia); IEC 60068 was not consulted for environmental test wording.
- No source read defines a requirement status workflow; the one given is common practice.
- ECSS-E-ST-10-02 (verification) not read; ECSS and NASA name verification methods differently (review of design vs demonstration).
- NASA Appendix D Table D-1 (matrix columns) is an image and was not read; the matrix columns listed are common practice.
- The EARS paper was read from a publicly hosted copy; its IEEE page was not opened.

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
