/* DynamiteOrbit.ai — the library of sources of the Rover, a FICTITIOUS example (core/examples.js : shown, then taken out when the real one comes).
   Two kinds of line : the public documents the platform itself has read for the Rover (the datasheet of its microcontroller, the page of its
   onboard computer — said as the register says them), and the documents of a fictitious integrator and of a fictitious course, cited by the
   references the ICD and the program charter of the Rover carry (« ICD-RVR-001 », « Plan de cours fictif du Rover »). No file is joined : a real
   project joins its own, by name and SHA-256. */

const S = (id, kind, title, o = {}) => ({ id, kind, title, how: o.how || "unread", ...Object.fromEntries(Object.entries(o).filter(([k]) => k !== "how")) });

/** The sources of the Rover, as the « Exemple » button of the Sources screen puts them in a project. */
export function roverSources() {
  return { example: "roverSources", rows: [
    S("SRC-001", "datasheet", "MSPM0G350x mixed-signal microcontrollers — datasheet", { ref: "SLASEX6C", publisher: "Texas Instruments", how: "read", by: "Équipe du Rover (exemple)", at: "2026-11-30", covers: "Le microcontrôleur de RVR-PCBA : boîtier LQFP48, broches, alimentation, liaison SWD ; un seul cœur, sans lockstep", link: "https://www.ti.com/lit/ds/symlink/mspm0g3507.pdf" }),
    S("SRC-002", "oem", "ICD de l'intégrateur fictif", { ref: "ICD-RVR-001", publisher: "Intégrateur fictif", how: "read", by: "Équipe du Rover (exemple)", at: "2026-12-05", covers: "L'enveloppe du plateau, ses fixations, les connecteurs J1, J2 et J9, la batterie 2S, la liaison série, l'environnement, la CEM, l'arrêt d'urgence", note: "Un document fictif : celui qu'un intégrateur enverrait." }),
    S("SRC-003", "other", "Plan de cours fictif du Rover", { ref: "Plan de cours fictif du Rover", publisher: "Cours fictif", how: "read", by: "Équipe du Rover (exemple)", at: "2026-12-06", covers: "Le coût des pièces, les robots par session, les dates du trimestre, les budgets" }),
    S("SRC-004", "standard", "ICES-003 — Information Technology Equipment (Including Digital Apparatus)", { ref: "ICES-003", publisher: "Innovation, Sciences et Développement économique Canada", how: "page", covers: "Les émissions non intentionnelles, classe B — les lignes ICD-010 et PRG-005", note: "Seule la page de présentation a été lue : le texte de la norme ne l'a pas été." }),
  ] };
}
