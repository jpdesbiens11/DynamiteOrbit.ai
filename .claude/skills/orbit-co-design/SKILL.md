---
name: orbit-co-design
description: AI + human co-design with DynamiteOrbit.ai. Whenever an AI receives an artefact or the whole product from DynamiteOrbit.ai (the « IA » button, the exchange package of the whole project, a project in Drive) and must hand something back that the tool will preview and apply. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# AI + human co-design with DynamiteOrbit.ai

> DynamiteOrbit.ai skill `co-design` — 25 rules applied (15 MUST, 9 SHOULD, 1 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

Whenever an AI receives an artefact or the whole product from DynamiteOrbit.ai (the « IA » button, the exchange package of the whole project, a project in Drive) and must hand something back that the tool will preview and apply.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### The round trip

- **CD-01** [MUST] Return only the artefacts you create or change, each one complete, in .dwiz (first line « dwiz … ») in a single code block. — Why: The tool previews and applies whole artefacts; a fragment or a diff cannot be applied. · Sources: orbit-conventions
- **CD-02** [MUST] Keep the ids, reference designators, names and interface keys of everything that exists. — Why: The tool matches by id: a renamed item reads as removed and re-created, which breaks mates, nets, history and reviews. · Sources: orbit-conventions
- **CD-03** [MUST] Change only what the request requires; leave every other part, value, note and description as it is. — Why: Iterations must not lose earlier good ideas; reviewers compare versions line by line. · Sources: orbit-conventions
- **CD-04** [MUST] Never modify a frozen or released revision: propose the change for the next revision. — Why: What a review froze no longer changes; the files of a frozen revision are the evidence. · Sources: orbit-conventions
- **CD-05** [MUST] Never modify the geometry of a part imported from STEP; its interfaces read from the file stay proposed until a person confirms them. — Why: The STEP file is the source of that part; the tool does not edit it. · Sources: orbit-conventions
- **CD-06** [SHOULD] End the answer with « What this disturbs »: the artefacts that depend on what changed and what to re-check (interfaces, mates, DFx, load cases, drawings). — Why: A change in one artefact breaks others silently unless they are named. · Sources: orbit-conventions
- **CD-07** [SHOULD] When information is missing, ask one question at a time, each with a proposed default answer, before writing the artefact. — Why: An interview gets the intent right; a guess costs an iteration. · Sources: orbit-conventions, practice

### Values and evidence

- **CD-08** [MUST] A value that no requirement, rule or datasheet gives is an example: say so; the tool shows it as an example until a person enters or confirms it. — Why: Invented values passed as data are the first cause of review comments. · Sources: orbit-conventions
- **CD-09** [MUST] Never write or rewrite a lab reading, a HIL record, a test verdict, an approval or a confirmation by a person. — Why: Evidence comes from the bench and from people; an AI answer is never evidence. · Sources: orbit-conventions
- **CD-10** [MUST] Cite a standard at the level it was actually read (read, scope page, unread) and never copy its text; give numbers with where they come from. — Why: A claim on an unread standard misleads the reviewer and the certifier. · Sources: orbit-conventions
- **CD-11** [SHOULD] When a design choice follows from a skill rule, cite the rule id (e.g. PCL-12) in the answer or in the artefact's note. — Why: Traceability makes the expert review fast. · Sources: orbit-conventions
- **CD-12** [MUST] Follow the house rules of a skill before the industry rules; meet every MUST rule or state why it cannot be met. — Why: House rules are the team's experience; a silent skip is a review finding. · Sources: orbit-conventions
- **CD-13** [SHOULD] Before handing over, go through the skill's review checklist and list what is still open for a person. — Why: Self-review catches what the expert would flag. · Sources: orbit-conventions, practice

### Units and words

- **CD-14** [MUST] Write lengths in mm and engineering calculations in SI inside artefacts; screens convert for display. — Why: The project is in mm and SI; a converted value written back drifts. · Sources: orbit-conventions
- **CD-15** [SHOULD] Name technical things as the trade does in English (PCB, PCBA, cell, contactor, draft, parting line), with the explanation around in the person's language. — Why: Translated technical terms are ambiguous to experts. · Sources: orbit-conventions

### Variants, history and memory

- **CD-16** [SHOULD] Put a new concept on its own variant or branch; the first version stays (« Origine »); never overwrite an alternative. — Why: Several iterations are compared before one is kept; nothing is lost. · Sources: orbit-conventions
- **CD-17** [MUST] Do not propose again what the project memory lists as rejected without saying so and why it is back. — Why: Rejected options come back otherwise, and the decision history is lost. · Sources: orbit-conventions
- **CD-18** [SHOULD] Write what was decided, rejected and left open in the memory entries of the answer when asked, each with where it comes from. — Why: The next session starts from the memory, like a briefing. · Sources: orbit-conventions
- **CD-19** [TIP] Offer a bold alternative as a separate variant with its trade-offs rather than changing the current one. — Why: The person chooses with both in view. · Sources: practice

### The exchange package

- **CD-21** [MUST] In an exchange package, change each artefact in its own .dwiz file, in place, and keep every uid (of the artefact and of its elements); a new artefact gets a new id and no uid. — Why: The re-import finds each thing by its uid, through renames; a lost uid reads as removed and created again. · Sources: orbit-conventions
- **CD-22** [MUST] Remove an artefact by writing « remove »: true on its line of manifest.json, never by deleting its file. — Why: A missing file is kept as it is: only the manifest says a removal, so a partial return never deletes by accident. · Sources: orbit-conventions
- **CD-23** [MUST] Leave the read-only folder (frozen revisions, design reviews, kept calculations, lab notebooks) and the fields the manifest marks « keep » unchanged. — Why: Records and kept fields are never read back; a change there is refused and only costs a review comment. · Sources: orbit-conventions
- **CD-24** [SHOULD] Say who made the changes in « returned_by » of the manifest: ia, humain, or externe:<tool>. — Why: A person's or a tool's work arrives locked: the tool's regenerations (Placer, Router, twin) will not move it. · Sources: orbit-conventions
- **CD-25** [SHOULD] Do not add what the tool regenerates (meshes, built STEP and STL, Gerber, PDF, simulation results); EXCLUDED.md says how each comes back. — Why: A regenerated file written by hand drifts from its source and is not read back. · Sources: orbit-conventions

### Confidentiality

- **CD-20** [MUST] Never put a user's project data (names, dimensions, thresholds, requirements) into the public platform repository or a public page; examples are fictitious. — Why: Projects are confidential and live in their owner's storage. · Sources: orbit-conventions

## Lessons learned

What earlier projects learned in this trade (DynamiteOrbit.ai › Produit › Expérience : the base memory of the platform, the team's, this project's — confirmed by a person ; written in French, as the memory). Take them as house rules ; when one does not apply here, say why.

- **XP-008** (base) Itérer sans rien perdre : ne changer que ce que le concept demande, retoucher plutôt que tout replacer, et garder l'état d'avant en point d'historique. — *Une carte déjà placée et routée, puis un nouveau placement demandé par une itération.* Source : Constat sur l'exemple fictif de la plateforme. (own)

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
