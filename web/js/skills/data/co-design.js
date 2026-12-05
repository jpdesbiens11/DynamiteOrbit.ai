/* DynamiteOrbit.ai — skill « co-design » : how an AI works on the artefacts of DynamiteOrbit.ai with a person — the house rules of the platform,
   written from its own conventions (docs/ECOSYSTEME.md, docs/FORMAT.md, CLAUDE.md of the repository). One rule per line ; edit here. */
const S = (id, title, by, url, date, how, note) => ({ id, title, by, url, date, how, note });
const R = (id, level, text, why, src, x = {}) => ({ id, level, text, why, src, ...x });
export default {
  when: "Whenever an AI receives an artefact or the whole product from DynamiteOrbit.ai (the « IA » button, the exchange package of the whole project, a project in Drive) and must hand something back that the tool will preview and apply.",
  sources: [
    S("orbit-conventions", "DynamiteOrbit.ai — the AI round trip, the .dwiz format, the ecosystem package", "DynamiteOrbit.ai", "https://github.com/jpdesbiens11/DynamiteOrbit.ai/blob/main/docs/ECOSYSTEME.md", "2026", "own", "The platform's own rules: docs/ECOSYSTEME.md, docs/FORMAT.md, docs/HISTORIQUE.md, docs/MEMOIRE.md."),
    S("practice", "Common industry practice (rule of thumb)", "—", "", "", "usual", "Written from general practice; the fab, vendor or datasheet prevails."),
  ],
  sections: [
    { id: "round-trip", title: "The round trip", rules: [
      R("CD-01", "must", "Return only the artefacts you create or change, each one complete, in .dwiz (first line « dwiz … ») in a single code block.", "The tool previews and applies whole artefacts; a fragment or a diff cannot be applied.", ["orbit-conventions"], { ai: "One code block per answer; the complete part, assembly or board, not the changed lines." }),
      R("CD-02", "must", "Keep the ids, reference designators, names and interface keys of everything that exists.", "The tool matches by id: a renamed item reads as removed and re-created, which breaks mates, nets, history and reviews.", ["orbit-conventions"]),
      R("CD-03", "must", "Change only what the request requires; leave every other part, value, note and description as it is.", "Iterations must not lose earlier good ideas; reviewers compare versions line by line.", ["orbit-conventions"]),
      R("CD-04", "must", "Never modify a frozen or released revision: propose the change for the next revision.", "What a review froze no longer changes; the files of a frozen revision are the evidence.", ["orbit-conventions"]),
      R("CD-05", "must", "Never modify the geometry of a part imported from STEP; its interfaces read from the file stay proposed until a person confirms them.", "The STEP file is the source of that part; the tool does not edit it.", ["orbit-conventions"]),
      R("CD-06", "should", "End the answer with « What this disturbs »: the artefacts that depend on what changed and what to re-check (interfaces, mates, DFx, load cases, drawings).", "A change in one artefact breaks others silently unless they are named.", ["orbit-conventions"]),
      R("CD-07", "should", "When information is missing, ask one question at a time, each with a proposed default answer, before writing the artefact.", "An interview gets the intent right; a guess costs an iteration.", ["orbit-conventions", "practice"]),
    ] },
    { id: "evidence", title: "Values and evidence", rules: [
      R("CD-08", "must", "A value that no requirement, rule or datasheet gives is an example: say so; the tool shows it as an example until a person enters or confirms it.", "Invented values passed as data are the first cause of review comments.", ["orbit-conventions"]),
      R("CD-09", "must", "Never write or rewrite a lab reading, a HIL record, a test verdict, an approval or a confirmation by a person.", "Evidence comes from the bench and from people; an AI answer is never evidence.", ["orbit-conventions"]),
      R("CD-10", "must", "Cite a standard at the level it was actually read (read, scope page, unread) and never copy its text; give numbers with where they come from.", "A claim on an unread standard misleads the reviewer and the certifier.", ["orbit-conventions"]),
      R("CD-11", "should", "When a design choice follows from a skill rule, cite the rule id (e.g. PCL-12) in the answer or in the artefact's note.", "Traceability makes the expert review fast.", ["orbit-conventions"]),
      R("CD-12", "must", "Follow the house rules of a skill before the industry rules; meet every MUST rule or state why it cannot be met.", "House rules are the team's experience; a silent skip is a review finding.", ["orbit-conventions"]),
      R("CD-13", "should", "Before handing over, go through the skill's review checklist and list what is still open for a person.", "Self-review catches what the expert would flag.", ["orbit-conventions", "practice"]),
    ] },
    { id: "units-words", title: "Units and words", rules: [
      R("CD-14", "must", "Write lengths in mm and engineering calculations in SI inside artefacts; screens convert for display.", "The project is in mm and SI; a converted value written back drifts.", ["orbit-conventions"]),
      R("CD-15", "should", "Name technical things as the trade does in English (PCB, PCBA, cell, contactor, draft, parting line), with the explanation around in the person's language.", "Translated technical terms are ambiguous to experts.", ["orbit-conventions"]),
    ] },
    { id: "history", title: "Variants, history and memory", rules: [
      R("CD-16", "should", "Put a new concept on its own variant or branch; the first version stays (« Origine »); never overwrite an alternative.", "Several iterations are compared before one is kept; nothing is lost.", ["orbit-conventions"]),
      R("CD-17", "must", "Do not propose again what the project memory lists as rejected without saying so and why it is back.", "Rejected options come back otherwise, and the decision history is lost.", ["orbit-conventions"]),
      R("CD-18", "should", "Write what was decided, rejected and left open in the memory entries of the answer when asked, each with where it comes from.", "The next session starts from the memory, like a briefing.", ["orbit-conventions"]),
      R("CD-19", "tip", "Offer a bold alternative as a separate variant with its trade-offs rather than changing the current one.", "The person chooses with both in view.", ["practice"]),
    ] },
    { id: "package", title: "The exchange package", rules: [
      R("CD-21", "must", "In an exchange package, change each artefact in its own .dwiz file, in place, and keep every uid (of the artefact and of its elements); a new artefact gets a new id and no uid.", "The re-import finds each thing by its uid, through renames; a lost uid reads as removed and created again.", ["orbit-conventions"]),
      R("CD-22", "must", "Remove an artefact by writing « remove »: true on its line of manifest.json, never by deleting its file.", "A missing file is kept as it is: only the manifest says a removal, so a partial return never deletes by accident.", ["orbit-conventions"]),
      R("CD-23", "must", "Leave the read-only folder (frozen revisions, design reviews, kept calculations, lab notebooks) and the fields the manifest marks « keep » unchanged.", "Records and kept fields are never read back; a change there is refused and only costs a review comment.", ["orbit-conventions"]),
      R("CD-24", "should", "Say who made the changes in « returned_by » of the manifest: ia, humain, or externe:<tool>.", "A person's or a tool's work arrives locked: the tool's regenerations (Placer, Router, twin) will not move it.", ["orbit-conventions"]),
      R("CD-25", "should", "Do not add what the tool regenerates (meshes, built STEP and STL, Gerber, PDF, simulation results); EXCLUDED.md says how each comes back.", "A regenerated file written by hand drifts from its source and is not read back.", ["orbit-conventions"]),
    ] },
    { id: "privacy", title: "Confidentiality", rules: [
      R("CD-20", "must", "Never put a user's project data (names, dimensions, thresholds, requirements) into the public platform repository or a public page; examples are fictitious.", "Projects are confidential and live in their owner's storage.", ["orbit-conventions"]),
    ] },
  ],
  review: [
    "Does the answer return complete artefacts in .dwiz, and only those that changed?",
    "Are all ids, designators and interface keys unchanged?",
    "Is anything frozen, released or imported from STEP modified?",
    "Is every proposed value either sourced or flagged as an example?",
    "Does the answer list what it disturbs and what a person must check?",
    "In an exchange package: are the uids kept, removals written in the manifest, the read-only files untouched, « returned_by » said?",
    "Are the MUST rules of the skills met, or their exceptions stated?",
  ],
  deliverables: ["The changed artefacts, complete, in .dwiz", "The short list of what changed", "What this disturbs", "What a person must check or confirm"],
  gaps: ["These are the platform's own conventions, not an industry standard."],
};
