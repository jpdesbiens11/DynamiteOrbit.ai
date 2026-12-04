---
name: orbit-design-review
description: Design reviews, configuration management and revisions. Use when the AI prepares, conducts or records a design review, freezes or releases a revision, processes a change, or rates technology maturity on any module. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# Design reviews, configuration management and revisions

> DynamiteOrbit.ai skill `design-review` — 55 rules applied (42 MUST, 13 SHOULD, 0 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

Use when the AI prepares, conducts or records a design review, freezes or releases a revision, processes a change, or rates technology maturity on any module.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### Review gates and their criteria

- **REV-01** [MUST] Hold a review when its entrance criteria are met, not on a calendar date; postpone a gate whose data package is incomplete. — Why: Reviews on immature data waste the board and pass risk forward. · Sources: npr-7123-1d (NPR 7123.1D 5.1.5)
- **REV-02** [MUST] Before each review, agree the agenda, success criteria and instructions to the board between technical lead, project manager and review chair. — Why: Without agreed success criteria the board cannot decide pass or fail. · Sources: npr-7123-1d (Tables G-4, G-6, G-7, G-10 (entrance criterion 1 or 2))
- **REV-03** [MUST] Enter a gate only when the previous review's RIDs, RFAs and actions are closed or have a dated closure plan. — Why: Open findings carried silently from gate to gate are a top audit finding. · Sources: npr-7123-1d (Tables G-4, G-6, G-7 (entrance criterion 1))
- **REV-04** [MUST] Map gates to the product: SRR (requirements baselined), PDR (preliminary design, allocated baseline), CDR (build-to design, product baseline), TRR per test, PRR before series. — Why: Each gate releases a specific baseline; skipping one leaves its baseline unset. · Sources: npr-7123-1d, nasa-seh (NPR 7123.1D 5.2.2.2, App. G; SEH 6.5.1.2.2)
- **REV-05** [MUST] SRR passes when requirements answer stakeholder needs and are verifiable, interfaces and major risks are identified, and every TBD/TBR has an owner and date. — Why: Unverifiable or open requirements at SRR become redesigns at CDR. · Sources: npr-7123-1d (Table G-4 success 1–8)
- **REV-06** [MUST] PDR passes when the preliminary design meets requirements at acceptable risk, requirements flow down with traces, margins are adequate, and new technology is mature or has a backup. — Why: These are the NASA PDR success criteria a reviewer checks first. · Sources: npr-7123-1d (Table G-6 success 1–9)
- **REV-07** [MUST] CDR passes when the detailed design meets requirements with margin, ICDs and the build-to data package are complete, verification plans are complete and parts are selected. — Why: CDR authorises fabrication; gaps here are paid for in scrap and rework. · Sources: npr-7123-1d (Table G-7 success 1–5, 7, 14, 16)
- **REV-08** [MUST] TRR passes when test plans and procedures are approved, the test article configuration is released and under CM, discrepancies are dispositioned and test safety is ready. — Why: Testing an uncontrolled configuration produces data nobody can use. · Sources: npr-7123-1d (Table G-10 entrance 3–10, success 1–8)
- **REV-09** [MUST] PRR (series of more than about three units) passes when production problems are resolved, production documents and BOM with critical parts exist, materials are certified and inspections defined. — Why: Production started on development data repeats development defects at volume. · Sources: npr-7123-1d (G.9 and Table G-8)
- **REV-10** [SHOULD] Scale formality to the project: a tabletop review with a few stakeholders is acceptable for a small project if findings and actions are recorded. — Why: Heavy boards on small projects stall work; no record at all is never acceptable. · Sources: nasa-seh (SEH 3.11.4.3)
- **REV-11** [SHOULD] Cite MIL-STD-1521B only as historical guidance: it was cancelled in 1995 (Notice 3) and its FCA/PCA content moved to MIL-STD-973. — Why: Citing a cancelled standard as a requirement is an immediate reviewer comment. · Sources: mil-std-1521b-n3, mil-std-1521b (Notice 3, 10 Apr 1995)

### Independence and conduct of the review

- **REV-12** [MUST] The approver of a revision is never its author; the chair and the peer reviewers come from outside the design team, one per discipline in the package, chosen for expertise. — Why: Self-approval is the first thing a quality auditor looks for; independent reviewers catch what authors no longer see. · Sources: npr-7123-1d, ecss-m-st-10-01c, practice (NPR 7123.1D Table G-19 entrance 2; ECSS-M-ST-10-01C 5.1a, 5.2c–d)
- **REV-13** [MUST] Review a frozen data package that matches the document list required for the gate and is enough to show the review objectives are met. — Why: A moving or partial package makes findings unreproducible. · Sources: ecss-m-st-10-01c (ECSS-M-ST-10-01C 5.1e)
- **REV-14** [SHOULD] Send the data package early enough for reviewers to read it before the meeting, and record the date it was sent. — Why: Findings raised only in the meeting are shallow and get lost. · Sources: mil-std-1521b, practice (MIL-STD-1521B 4.1.3)

### What the reviewer checks per discipline

- **REV-15** [MUST] Requirements: each is verifiable, traced to a parent, has a verification method (test, analysis, inspection, demonstration), and interfaces sit in controlled ICDs. — Why: Untraced or unverifiable requirements cannot be closed at acceptance. · Sources: npr-7123-1d (Table G-6 success 2, 5)
- **REV-16** [MUST] Margins: mass, power, memory, thermal and structural margins are given as numbers against requirements, with trend since the last gate. — Why: 'Adequate margin' without a number is not reviewable. · Sources: npr-7123-1d (Table G-6 success 9; G-7 success 1, 7)
- **REV-17** [MUST] Mechanical: loads and stress analysis with margins of safety, tolerance stack-ups, materials and finishes specified, drawings to the drawing standard, DFM/DFA findings closed. — Why: These are the items a mechanical reviewer opens first before fabrication. · Sources: npr-7123-1d, practice (Table G-7 success 13, 16)
- **REV-18** [MUST] Electronics: ERC/DRC clean or waived, derating, protection and creepage checked, orderable parts with checked footprints, complete fab and assembly package. — Why: Tool-clean boards still fail expert review on protection, isolation and sourcing. · Sources: npr-7123-1d, practice (Table G-7 success 14 (EEE parts))
- **REV-19** [MUST] Software and firmware: version identifier embedded and readable, requirements traced to tests, static analysis results, build reproducible from the CM tag. — Why: Firmware that cannot be identified or rebuilt cannot be supported. · Sources: mil-hdbk-61b, practice (MIL-HDBK-61B 5.6.2.1.3)
- **REV-20** [MUST] Safety and reliability: DFMEA at the phase's maturity, single-point failures listed with rationale for acceptance, residual risk accepted by the right authority. — Why: Unlisted single-point failures are a CDR show-stopper. · Sources: npr-7123-1d (Table G-6 success 8; G-7 entrance af., success 9; G-10 success 6)
- **REV-21** [SHOULD] Manufacturing and test: manufacturability built into the design, heritage parts assessed for the new use, acceptance test plan and special tools defined. — Why: Heritage reused without assessment and untestable designs are common late surprises. · Sources: npr-7123-1d (Table G-6 success 16–17; G-7 success 16; G-8)

### Review records, findings and actions

- **REV-22** [MUST] Record every finding as a RID: issue and reference violated (document, section), originator's proposed fix, major/minor class, author response, board concurrence, actions, status. — Why: Findings without a reference or response cannot be closed or audited. · Sources: ecss-m-st-10-01c (ECSS-M-ST-10-01C 5.6a–c, Annex B.2.1)
- **REV-23** [MUST] Class a finding major if it affects a review objective, minor if it is normal work; open majors block a pass decision. — Why: Without classes, trivia and show-stoppers get the same weight. · Sources: ecss-m-st-10-01c (ECSS-M-ST-10-01C 5.6b)
- **REV-24** [MUST] Give each action one owner, a due date, a closure criterion and closure evidence; tell the originator when it closes. — Why: Actions without owner and date stay open forever. · Sources: ecss-m-st-10-01c, mil-std-1521b, practice (ECSS 5.6d–e; MIL-STD-1521B 4.1.3.5)
- **REV-25** [MUST] Close a RID only when all parties agree its disposition and actions; send unresolved RIDs to the review authority for final disposition. — Why: Unilateral closure by the author is not closure. · Sources: ecss-m-st-10-01c (ECSS-M-ST-10-01C 5.6f–g)
- **REV-26** [MUST] End each review with a recorded decision: approved, approved with conditions (not complete until actions close), or rejected with reasons. — Why: 'Approved with comments' without closure terms lets defects ship. · Sources: mil-std-1521b (MIL-STD-1521B 4.2.4 a–c)
- **REV-27** [SHOULD] Record recommendations that were not accepted, with the reason for not accepting them. — Why: The next team needs to know an option was considered and why it was dropped. · Sources: mil-std-1521b (MIL-STD-1521B 4.1.3.4)
- **REV-28** [MUST] Keep the review record with the revision: package index with checksums, RIDs, minutes, attendees, decision and approver; correct it only by new dated entries. — Why: Review plans, data and results are records; edited records lose their value as evidence. · Sources: npr-7123-1d, practice (NPR 7123.1D 5.2.1.2)

### DFMEA basics (AIAG-VDA)

- **REV-29** [MUST] Run the DFMEA in the AIAG-VDA seven steps: planning and preparation, structure, function, failure, risk analysis, optimisation, results documentation. — Why: Reviewers trained on AIAG-VDA expect this structure and its form sheet. · Sources: aiag-vda-fmea, barsalou-2022 (Barsalou 2022 p. 60–61)
- **REV-30** [MUST] Scope with a boundary diagram and a P-diagram; per row name the focus element, the next higher level (where the effect occurs) and the next lower level (where the cause sits). — Why: Mixed levels make cause, mode and effect columns meaningless. · Sources: aiag-vda-fmea, barsalou-2022 (Barsalou 2022 p. 61)
- **REV-31** [MUST] Write failure modes as noun plus verb; list effects at the next level, the customer and the end user; rate S, O and D on the 1–10 tables with current prevention and detection controls. — Why: Vague modes and unexplained ratings are the commonest FMEA review comments. · Sources: aiag-vda-fmea, barsalou-2022 (Barsalou 2022 p. 61–62)
- **REV-32** [MUST] Prioritise with Action Priority, not RPN thresholds: High needs an action or a documented justification; Medium an action or justification; Low none required. — Why: RPN weights S, O, D equally; AP puts severity first. · Sources: aiag-vda-fmea, barsalou-2022 (Barsalou 2022 p. 62–63)
- **REV-33** [SHOULD] Start from a foundation FMEA and lessons learned, but re-rate every row for the new design instead of copying old ratings. — Why: Copied ratings hide new failure causes. · Sources: barsalou-2022 (Barsalou 2022 p. 60)
- **REV-34** [MUST] Lower a rating only after the action is implemented and its effect verified; a planned action does not reduce the priority. — Why: Crediting intentions makes the FMEA report risk that still exists. · Sources: practice

### Configuration management and baselines

- **REV-35** [MUST] Apply the five CM functions: planning and management, identification, change control, status accounting, verification and audit. — Why: EIA-649 and MIL-HDBK-61B build CM on these functions; a missing one is a gap. · Sources: mil-hdbk-61b, eia-649, nasa-seh (MIL-HDBK-61B 1.1.2; SEH Fig. 6.5-2)
- **REV-36** [MUST] Give every configuration item and document a unique identifier plus revision; serialise units that must be told apart, lot-code the rest; a modified unit keeps its serial number. — Why: Without unique identifiers the right spare or document cannot be found. · Sources: mil-hdbk-61b, eia-649 (MIL-HDBK-61B 5.6.1, 5.6.2)
- **REV-37** [MUST] Set baselines at gates: functional (SRR/SDR), allocated (PDR), product (CDR), as-built or as-deployed; any later change to a baseline goes through change control. — Why: Without baselines there is nothing to measure a change against. · Sources: nasa-seh (SEH 6.5.1.2.2, Fig. 6.5-3)
- **REV-38** [MUST] Change control: a change request with reason and impact (cost, schedule, interfaces, interchangeability), decided by a board with change authority, released by change notice, then verified. — Why: Changes made outside the loop are the usual root cause of configuration escapes. · Sources: nasa-seh, mil-hdbk-61b (SEH 6.5.1.2.3, Fig. 6.5-4)
- **REV-39** [MUST] Class a change major when it touches requirements, interfaces, interchangeability, safety, cost or delivered units; minor otherwise; all affected parties approve interface changes. — Why: The class sets who must approve; misclassing bypasses the right authority. · Sources: nasa-seh, mil-hdbk-61b (SEH 6.5 (types of changes); MIL-HDBK-61B definitions)
- **REV-40** [MUST] Keep status accounting: current and past configuration documents, status of each change request, deviation and waiver, audit findings, and which revision went into which unit. — Why: Effectivity answers 'which units have the fix?' during a field issue. · Sources: nasa-seh, mil-hdbk-61b (SEH 6.5.1.2.4; MIL-HDBK-61B 5.7.2)
- **REV-41** [SHOULD] Before releasing the product baseline, run the FCA (test results meet the functional baseline) and the PCA (the built item matches its build-to documents). — Why: Shipping without audits means nobody proved the documents describe the product. · Sources: nasa-seh (SEH glossary (FCA, PCA))
- **REV-42** [MUST] Record deviations and waivers as such: they do not change the baseline; a recurring one means the requirement or the process must change through a major change. — Why: Permanent waivers hide a requirement nobody meets. · Sources: nasa-seh, mil-hdbk-61b (SEH 6.5 (waiver); MIL-HDBK-61B 6.2.1)

### Revisions and part numbers

- **REV-43** [MUST] A released revision never changes: any change, even a typo, goes into the next revision through a change notice; superseded revisions stay retrievable. — Why: If a released file can change, no build can be traced to its documents. · Sources: asme-y14-35, mil-hdbk-61b, practice (MIL-HDBK-61B 5.7.4)
- **REV-44** [MUST] Give a new part number when a change makes the item non-interchangeable in form, fit or function; otherwise raise the revision and keep the part number. — Why: Mixed non-interchangeable parts under one number cause wrong assemblies and field failures. · Sources: mil-hdbk-61b, eia-649 (MIL-HDBK-61B 5.6.2.1.2; definition 'interchangeable item')
- **REV-45** [MUST] Keep a revision history per document: revision identifier, date, change notice number, what changed and where, and approver. — Why: A revision block without the change described forces reviewers to diff files. · Sources: asme-y14-35, practice
- **REV-46** [SHOULD] Mark pre-release versions distinctly (draft or X-prefixed) so they can never be taken for a released revision. — Why: Drafts shared for review are often built by mistake. · Sources: mil-hdbk-61b (MIL-HDBK-61B 5.7.3)
- **REV-47** [SHOULD] In a new revision change only what the approved change request covers, and list every delta against the previous revision. — Why: Unrequested edits slip through review because nobody looks for them. · Sources: practice

### Freezing and archiving the reviewed files

- **REV-48** [MUST] Freeze the exact reviewed files (native CAD, exports, schematic, layout, Gerbers, BOM, firmware image) and record a SHA-256 digest for each in the review record. — Why: A digest proves later that the released files are the ones reviewed. · Sources: fips-180-4, mil-hdbk-61b, practice (FIPS 180-4; MIL-HDBK-61B 5.6.1.1)
- **REV-49** [MUST] Release only what was reviewed: if any file's digest differs from the reviewed set, the review does not cover it and a new review is needed. — Why: Post-review edits are the classic way unreviewed changes reach production. · Sources: fips-180-4, practice
- **REV-50** [SHOULD] Archive each released configuration in native and neutral formats (e.g. STEP, PDF, Gerber or IPC-2581) so it stays readable when tools change. — Why: Native files often cannot be opened a few tool versions later. · Sources: nasa-seh, practice (SEH 6.5.1.2.4 (neutral viewer), 6.6)

### Decision logs, lessons learned and TRL

- **REV-51** [SHOULD] Record each significant design decision as an ADR: title, context, decision, status, consequences; number them in sequence, never reuse a number, supersede rather than delete. — Why: Without the why, the next team reverses good decisions or repeats bad ones. · Sources: nygard-adr
- **REV-52** [SHOULD] For a trade study, keep the criteria, alternatives, evaluation method, assumptions and sensitivities, and the final decision with its rationale. — Why: A chosen option without the rejected ones cannot be re-examined when inputs change. · Sources: nasa-seh (SEH 6.8.1.2.7, 6.8.1.3.1)
- **REV-53** [SHOULD] Check prior lessons learned at SRR and PDR, and capture new ones after each gate and test campaign with event, lesson and recommendation. — Why: NASA success criteria expect lessons to be identified and test lessons planned. · Sources: npr-7123-1d, nasa-seh (Table G-4 success 13; Table G-10 success 7)
- **REV-54** [MUST] Rate technology maturity with the NASA TRL definitions of NPR 7123.1 Appendix E and attach the evidence the level requires; map any other scale back to TRL. — Why: A TRL without the matching test evidence is a claim, not a rating. · Sources: npr-7123-1d (NPR 7123.1D 5.1.6, Appendix E)
- **REV-55** [MUST] Use TRLs as published: 4 breadboard in lab, 5 brassboard in relevant environment, 6 high-fidelity prototype in relevant environment, 7 in operational environment, 8 qualified, 9 mission proven. — Why: Home-made TRL wording inflates maturity. · Sources: npr-7123-1d (NPR 7123.1D Appendix E)

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
