---
name: orbit-requirements
description: Writing and managing product requirements. When the AI writes, reviews, allocates or changes requirements for mechanical, electronic or software design, or turns them into verification and test oracles. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# Writing and managing product requirements

> DynamiteOrbit.ai skill `requirements` — 53 rules applied (37 MUST, 14 SHOULD, 2 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

When the AI writes, reviews, allocates or changes requirements for mechanical, electronic or software design, or turns them into verification and test oracles.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### Sources, identity and attributes

- **REQ-01** [MUST] Derive requirements from stakeholder needs, the concept of operations and constraints; trace each to a parent need or requirement, or mark it self-derived. — Why: Requirements with no source are wants, not needs; reviewers ask where each one comes from. · Sources: nasa-seh-6-2, nasa-seh-4-2 (SEH §6.2.1.2.3; §4.2.1.2)
- **REQ-02** [MUST] Give every requirement a unique, permanent ID that is never reused, even after deletion; let the ID show level or type. — Why: Reused or changing IDs break traces, test references and change history. · Sources: ecss-10-06, nasa-seh-c (ECSS-E-ST-10-06C §8.2.6; SEH App. C.4 Traceability)
- **REQ-03** [MUST] Attach a rationale to each requirement (reason, assumptions, parent or trade study, why a constraint) and keep it out of the requirement sentence. — Why: Without rationale nobody can judge a later change; mixed into the text it hides the binding part. · Sources: nasa-seh-4-2, jama-gtwr, faa-remh (SEH §4.2.1.2.3 Rationale; REMH §2.11)
- **REQ-04** [SHOULD] Record per requirement: ID, text, rationale, type, parent(s), allocation, verification method, status, owner and version. — Why: Missing attributes make allocation, verification planning and change impact impossible to check. · Sources: ecss-10-06, nasa-seh-d, ieee-29148, practice (ECSS §8.2.2b (responsible entity); SEH App. D; 29148 scope (attributes))
- **REQ-05** [SHOULD] Type each requirement: functional, performance, interface, environmental, operational, physical, safety, design constraint or verification. — Why: Typing exposes missing categories and routes each requirement to the right reviewer. · Sources: ecss-10-06, nasa-seh-4-2 (ECSS §6.2; SEH §4.2.1.2.2)
- **REQ-06** [MUST] Write each requirement at its level: a system requirement states the system's need and leaves component values to lower levels. — Why: Component detail at system level freezes design choices before trade studies. · Sources: jama-gtwr, incose-gtwr, nasa-seh-c (GtWR C2 (Appropriate); SEH App. C.4 Compliance)

### Characteristics of a good requirement

- **REQ-07** [MUST] Keep only necessary requirements: if removing one would harm no need, parent or hazard control, delete it. — Why: Unneeded requirements cost design and verification effort and constrain the solution. · Sources: nasa-seh-c, incose-gtwr (SEH App. C.4 Traceability; GtWR C1)
- **REQ-08** [MUST] Make each requirement singular: one subject, one 'shall', one capability; split sentences joined by and, or, with, also, unless. — Why: A compound requirement half passes a test; compound requirements are a listed hazard cause. · Sources: incose-gtwr, ecss-10-06, nasa-seh-c, nasa-8739 (GtWR R18–R19; ECSS §8.2.7; 8739.8B hazard-cause list)
- **REQ-09** [MUST] Make each requirement unambiguous: one reading for every audience, no indefinite pronouns (it, this, these), only terms defined in the project glossary. — Why: Two readings mean two designs; the conflict surfaces at integration or acceptance. · Sources: nasa-seh-c, incose-gtwr, ecss-10-06 (SEH App. C.4 Clarity; GtWR C3, R4; ECSS §8.2.4)
- **REQ-10** [MUST] Make each requirement complete and self-contained: condition, value, unit and tolerance in the sentence, no need to read another paragraph. — Why: A requirement that relies on context is read differently by designer and tester. · Sources: ecss-10-06, incose-gtwr (ECSS §8.2.8; GtWR C4)
- **REQ-11** [MUST] Confirm each requirement is feasible within cost, schedule and technology, with an analysis or prototype for any value at the edge of the state of the art. — Why: An infeasible requirement forces a late waiver or redesign. · Sources: incose-gtwr, nasa-seh-c (GtWR C6; SEH App. C.4 Correctness)
- **REQ-12** [MUST] Make each requirement verifiable: a pass/fail criterion must exist by inspection, analysis, demonstration or test at the level where it is stated. — Why: A requirement with no threshold can neither fail nor pass. · Sources: ecss-10-06, nasa-seh-c, incose-gtwr, ieee-29148 (ECSS §8.2.9; SEH App. C.4 Verifiability; GtWR C7; 29148 scope)
- **REQ-13** [MUST] State what is needed, not how to build it; impose an implementation only as a design constraint with its rationale. — Why: Solutions disguised as requirements block better designs and hide the real need. · Sources: nasa-seh-c, ecss-10-06, incose-gtwr (SEH App. C.2; ECSS §8.3.1a; GtWR R31)
- **REQ-14** [SHOULD] Write in active voice with the responsible item as subject ('The controller shall…'), positively where possible, and keep operator tasks in the ConOps. — Why: Passive statements name no owner; 'the operator shall' is an operations statement, not a product requirement. · Sources: nasa-seh-c, incose-gtwr, ecss-10-06 (SEH App. C.2–C.3; GtWR R2; ECSS §8.3.1b)
- **REQ-15** [MUST] Keep the set consistent: no conflicts, no duplicates, one unit system and one name per item across all documents. — Why: Conflicting or duplicated requirements produce contradictory designs and double verification. · Sources: incose-gtwr, nasa-seh-c, ecss-10-06 (GtWR C11; SEH App. C.4 Consistency; ECSS §8.2.5)
- **REQ-16** [SHOULD] Check the set for missing areas: functional, performance, interface, environment, safety, security, reliability, maintainability, physical, human factors. — Why: Omissions are found late and cost most; the checklist makes absence visible. · Sources: nasa-seh-c (SEH App. C.4 Completeness)

### Wording and vocabulary

- **REQ-17** [MUST] Use 'shall' for binding requirements only; 'should' for goals, 'may' for permission, 'will' for facts or declarations; never 'must' for a requirement. — Why: Mixed verbs make the binding set unclear; contracts and tests read only the 'shall' statements. · Sources: nasa-seh-c, mil-961e, ecss-10-06 (SEH App. C.1; MIL-STD-961E §4.6.6 h–k; ECSS §8.3.2)
- **REQ-18** [MUST] Ban vague and escape terms: and/or, etc., appropriate, adequate, sufficient, suitable, user-friendly, easy, fast, quick, minimize, maximize, optimize, if possible. — Why: Such words cannot be measured and give a documented excuse for non-compliance. · Sources: ecss-10-06, nasa-seh-c, mil-961e, incose-gtwr (ECSS §8.3.3 (27 terms); SEH App. C.4; MIL-STD-961E §4.6.6 l; GtWR R7–R8)
- **REQ-19** [SHOULD] State limits as 'not greater than' or 'not less than' a value, or a value ± tolerance; use decimals, not fractions. — Why: Open phrasing such as 'up to' or 'about' leaves the pass limit undefined. · Sources: mil-961e (MIL-STD-961E §4.6.6 e, §4.7)
- **REQ-20** [MUST] Give every quantity a value, an SI unit and a tolerance or limit; do not soft-convert units. — Why: A number without unit or tolerance cannot be built or tested; unit mix-ups are classic failures. · Sources: mil-961e, ecss-10-06, nasa-seh-c (MIL-STD-961E §4.7–4.8; ECSS §8.2.10; SEH App. C.2)
- **REQ-21** [SHOULD] State the measurement conditions when the value depends on them: measurement point, temperature, load, averaging window, instrument or method. — Why: The same product passes or fails depending on where and how it is measured. · Sources: ecss-10-06, jama-gtwr (ECSS §8.2.1b; Jama example (undefined measurement point))

### EARS sentence patterns

- **REQ-22** [SHOULD] Ubiquitous (always active): 'The <system> shall <response>.' Use only when no state or trigger applies. — Why: A requirement written as always-on but meant for one mode is violated in the other modes. · Sources: ears (EARS §4.2)
- **REQ-23** [SHOULD] Event-driven: 'When <trigger>, the <system> shall <response>.' Name one detectable trigger. — Why: Without an explicit trigger, the tester cannot know when the response is due. · Sources: ears (EARS §4.3)
- **REQ-24** [SHOULD] State-driven: 'While <state>, the <system> shall <response>.' The response holds for the whole time in that state. — Why: Mixing states and events in prose leaves unclear when a behaviour starts and stops. · Sources: ears (EARS §4.5)
- **REQ-25** [MUST] Unwanted behaviour: 'If <unwanted condition>, then the <system> shall <response>.' Write one for each failure, invalid input and out-of-range case. — Why: Unwanted behaviour is the main source of omitted requirements in the EARS study. · Sources: ears (EARS §4.4)
- **REQ-26** [SHOULD] Optional feature: 'Where <feature is included>, the <system> shall <response>.' Use for variant- or option-specific behaviour. — Why: Variant behaviour written as general requirements is wrongly imposed on all variants. · Sources: ears (EARS §4.6)
- **REQ-27** [TIP] Combine keywords for complex cases with preconditions first: 'While <state>, when <trigger>, the <system> shall…'; split if it needs more than one condition of each kind. — Why: Clause order fixes which condition must already hold when the trigger occurs. · Sources: ears (EARS §4.1, §4.7)
- **REQ-28** [MUST] Specify each output's value in every mode and condition, including initialization and failed modes, so the behaviour table has no holes. — Why: Undefined outputs in INIT or FAILED modes are where unsafe behaviour hides. · Sources: faa-remh (REMH §2.8.2–2.8.3)

### Quantities, envelopes and test oracles

- **REQ-29** [MUST] Give every reaction a latency: the maximum time from the triggering change to the output reaching its new value, with its rationale. — Why: A reaction with no deadline cannot fail a test, and timing faults stay hidden. · Sources: faa-remh (REMH §2.8.7)
- **REQ-30** [MUST] Give every numerical output an accepted tolerance around its ideal value; Boolean or enumerated outputs need none. — Why: Without a tolerance, every measurement is a dispute between designer and tester. · Sources: faa-remh, ecss-10-06 (REMH §2.8.8; ECSS §8.2.10)
- **REQ-31** [MUST] Define each input's type, range, resolution and units as assumptions, and require the behaviour for values outside that range. — Why: Undocumented input ranges hide the sensor contract; out-of-range handling is then left to chance. · Sources: faa-remh (REMH §2.4.1)
- **REQ-32** [SHOULD] Define the validity status of monitored values (valid, unknown, stale) and the required behaviour in each status. — Why: Systems acting on unknown or stale values have caused serious accidents. · Sources: faa-remh (REMH §2.4.5)
- **REQ-33** [MUST] Write each requirement so it gives a test oracle: precondition or state, stimulus, expected value with tolerance, and deadline. — Why: A requirement that cannot be turned into an expected result leaves the pass decision to opinion. · Sources: nasa-seh-c, practice (SEH App. C.4 Verifiability (test success criteria))
- **REQ-34** [SHOULD] Specify the operating envelope (supply, temperature, load) and require performance at its corners, not only at nominal. — Why: Designs checked only at nominal fail at the envelope corners where qualification tests them. · Sources: nasa-seh-5-3, practice (SEH §5.3 (qualification at the environmental extremes))
- **REQ-35** [MUST] Avoid TBD: give a best estimate marked TBR with owner, action and due date, and keep the TBD/TBR list with the requirements. — Why: Open values block design and test; an untracked TBD survives until acceptance. · Sources: nasa-seh-c, npr-7123 (SEH App. C.3; NPR 7123.1D Table G-4)
- **REQ-36** [TIP] Challenge each tight tolerance by checking what a two- or three-times wider band would cost in function before accepting it. — Why: Needless tightness drives cost in parts, process and test. · Sources: nasa-seh-c (SEH App. C.4 Performance)

### Verification method

- **REQ-37** [MUST] Assign each requirement a verification method (inspection, analysis, demonstration or test), the level where it is verified and its success criteria. — Why: A requirement with no planned method is found unverifiable at the end, when it is costly. · Sources: nasa-seh-5-3, mil-961e, ecss-10-06 (SEH §5.3 methods; MIL-STD-961E §5.9.1; ECSS §8.2.9)
- **REQ-38** [SHOULD] Use test for performance and timed reactions, analysis when the case cannot be produced safely, demonstration for a capability, inspection for physical features and markings. — Why: A mismatched method gives weak evidence, e.g. a demonstration claimed for a numerical limit. · Sources: nasa-seh-5-3 (SEH §5.3 (definitions of analysis, demonstration, inspection, test))
- **REQ-39** [MUST] Keep a requirements verification matrix: each 'shall' by ID, source document, method, level, success criteria, procedure and result. — Why: Reviewers and customers close verification from the matrix, not from scattered reports. · Sources: nasa-seh-d, nasa-seh-5-3 (SEH App. D; §5.3 verification report)

### Allocation, derivation and traceability

- **REQ-40** [MUST] Allocate each system requirement to the elements that realize it (mechanical, electronic, software, test) and write child requirements per discipline. — Why: Unallocated requirements belong to nobody and are not designed. · Sources: nasa-seh-4-2, faa-remh, npr-7123 (SEH §4.2.1.2.2; REMH §2.10; NPR 7123.1D Table G-4)
- **REQ-41** [MUST] Keep traceability both ways: each child to its parent, each parent to its children and verification; no orphans, and children must fully cover the parent. — Why: Orphans are unneeded or show a missing parent; uncovered parents are never verified. · Sources: nasa-seh-6-2, ecss-10-06, jama-gtwr, do178c-wiki (SEH §6.2.1.2.3; ECSS §8.2.3; DO-178C traceability)
- **REQ-42** [MUST] Flag design decisions that change externally visible behaviour (saturation, filtering, fallback values, timeouts) as derived requirements and send them to safety review. — Why: Derived requirements have no parent to check them against; safety must assess them explicitly. · Sources: faa-remh, do178c-wiki (REMH §2.9.6; DO-178C derived requirements)

### Interface requirements and ICDs

- **REQ-43** [MUST] Write interface requirements for every external and internal interface (mechanical, electrical, data, thermal, software) and hold the details in an IRD/ICD. — Why: ICD and interface requirement errors are a listed hazard cause and a top integration failure. · Sources: nasa-seh-6-3, ecss-10-06, nasa-8739 (SEH §6.3; ECSS §6.2.4; 8739.8B hazard-cause list)
- **REQ-44** [MUST] In each ICD give: purpose, responsibility of each side, change authority, coordinate system, units and tolerances, and each interface type's values (connector, pins, levels, timing, frame). — Why: Interfaces defined from one side only are interpreted two ways at integration. · Sources: nasa-seh-l (SEH App. L §1.3, §3.1.1–3.1.4, §3.2)
- **REQ-45** [MUST] Change a baselined interface only through the change process with approval of both sides and an update of the ICD and affected requirements. — Why: A one-sided interface change breaks the other side silently. · Sources: nasa-seh-6-3, nasa-seh-6-2 (SEH §6.3.1.2.4; §6.2.1.2.4)

### Environmental and safety requirements

- **REQ-46** [MUST] Derive environmental requirements from the product's life-cycle profile (manufacture, transport, storage, operation): temperature, humidity, vibration, shock, EMC, ingress. — Why: Copied generic levels over- or under-test; tailoring to the real life cycle is the accepted method. · Sources: wiki-810, mil-810h, nasa-seh-c, ecss-10-06 (MIL-STD-810 Part One (via Wikipedia); SEH App. C.4 Completeness; ECSS §6.2.5)
- **REQ-47** [MUST] Derive safety requirements from the hazard analysis: each names the hazard it controls and inherits that hazard's integrity level (ASIL, SIL or DAL). — Why: Safety requirements not tied to hazards cannot be shown complete, nor given the right rigour. · Sources: nasa-8739, iso26262-wiki (SWE-052 (software requirements to hazards); ISO 26262 ASIL inheritance)
- **REQ-48** [MUST] For each hazard require the detection, the reaction, the safe state and the maximum reaction time. — Why: A detection without a timed reaction and a defined safe state does not control the hazard. · Sources: nasa-8739, practice (SWE-134 items j and l)
- **REQ-49** [MUST] Require error detection, reporting and recovery, and the response to undesired events such as data loss, operator error or single-event upset. — Why: Off-nominal behaviour left unspecified is designed ad hoc or not at all. · Sources: nasa-seh-c (SEH App. C.4 Reliability)

### Maturity, reviews, baselines and change

- **REQ-50** [SHOULD] Track a status per requirement, e.g. draft → reviewed → approved (baselined) → implemented → verified, with deleted ones kept as tombstones. — Why: Without status nobody knows which requirements are safe to design and test against. · Sources: practice, nasa-seh-6-2 (SEH §6.2 (compliance status reporting))
- **REQ-51** [MUST] Hold a System Requirements Review before design: requirements ready to baseline, allocation started, V&V method per requirement, interfaces identified, TBD/TBR plan. — Why: Design started on unreviewed requirements is redone when they change. · Sources: npr-7123 (NPR 7123.1D Table G-4)
- **REQ-52** [MUST] After SRR put requirements under configuration control; a change board approves each change after assessing cost, schedule, interfaces, verification and safety. — Why: Uncontrolled changes cause requirements creep and silent inconsistency with tests. · Sources: nasa-seh-6-2, ecss-10-06 (SEH §6.2.1.2.4 (CCB, creep); ECSS §8.2.3a)
- **REQ-53** [MUST] Baseline the set with a version and date; record for each change its reason, author, approval and affected children, interfaces and tests. — Why: Without history, a reviewer cannot tell which version a design or test result answers. · Sources: nasa-seh-6-2, practice (SEH §6.2 outputs (approved changes, rationale and disposition))

## Lessons learned

What earlier projects learned in this trade (DynamiteOrbit.ai › Produit › Expérience : the base memory of the platform, the team's, this project's — confirmed by a person ; written in French, as the memory). Take them as house rules ; when one does not apply here, say why.

- **XP-009** (base) Une enveloppe d'ICD dit son repère et son origine, et ce qui a le droit d'en dépasser. — *L'enveloppe d'un produit donnée dans une ICD avec l'OEM.* Source : Constat sur l'exemple fictif de la plateforme. (own)
- **XP-010** (base) Une exigence qui nomme un outil se vérifie contre la visserie réelle de l'assemblage (têtes, tailles, écrous) à chaque itération. — *Une exigence de service qui nomme un outil (« un seul tournevis »).* Source : Constat sur l'exemple fictif de la plateforme. (own)

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
