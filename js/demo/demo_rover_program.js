/* DynamiteOrbit.ai — the program charter of the Rover, a FICTITIOUS example (core/examples.js : shown, then taken out when the real one comes) :
   what a team of students and a fictitious integrator would start the Rover from — a target cost, the robots of a course, the processes the
   Rover already uses, the standards its requirements name, the dates of a term, and the budgets its work packages share. No real OEM, no real
   plan : every value is an example until a person confirms it. The requirements cited are those of web/examples/exemple_exigences_rover.csv. */

const SRC = "Plan de cours fictif du Rover — rév. A (exemple)";
const L = (id, kind, title, value, o = {}) => ({ id, kind, title, value, ...(o.unit ? { unit: o.unit } : {}), ...(o.limit !== undefined ? { limit: o.limit } : {}), source: o.source || SRC, sure: false, ...(o.reqs ? { reqs: o.reqs } : {}), ...(o.note ? { note: o.note } : {}) });

/** The program charter of the Rover, as the « Exemple » button of the Programme screen puts it in a project. */
export function roverProgram() {
  return { title: "Rover — cadre de programme (exemple)", rev: "A", example: "roverProgram", revisions: [], rows: [
    L("PRG-001", "cost", "Coût des pièces d'un robot", "Pièces seulement, prix de 2026 sans taxes", { unit: "$", limit: 250, reqs: ["DEMO2-19", "DEMO2-36"] }),
    L("PRG-002", "volume", "Robots par session", "12 robots, une session par trimestre ; 2 échantillons d'abord", { note: "Un par équipe, plus deux de réserve." }),
    L("PRG-003", "process", "Plaque et boîtier", "Découpe laser de la plaque, boîtier imprimé en 3D ; un atelier local", { reqs: ["DEMO2-37"] }),
    L("PRG-004", "process", "Carte d'interface", "Carte 4 couches fabriquée et assemblée par un atelier PCBA en ligne", { note: "Les composants de la commande : la bibliothèque du projet (MPN, numéro du catalogue)." }),
    L("PRG-005", "standard", "Émissions non intentionnelles", "Classe B, Canada et États-Unis — la radio est un module déjà certifié", { reqs: ["DEMO2-38", "DEMO2-39", "DEMO2-40"] }),
    L("PRG-006", "schedule", "Échantillons", "2 robots roulants 6 semaines après le gel de l'ICD", { reqs: ["DEMO2-32"] }),
    L("PRG-007", "schedule", "Revue de l'intégrateur", "Semaine 10 : les 12 robots, leurs essais et leur dossier", { reqs: ["DEMO2-48"] }),
    L("PRG-008", "mass", "Masse du robot", "Batterie comprise", { unit: "kg", limit: 2.5, note: "Ce que la caisse et la direction acceptent sans changer de moteur." }),
    L("PRG-009", "power", "Puissance moyenne en roulage", "Pour tenir 30 min sur la batterie 2S", { unit: "W", limit: 25, reqs: ["DEMO2-32"] }),
    L("PRG-010", "thermal", "Chaleur dans le boîtier fermé", "Ce que le boîtier évacue sans ventilateur", { unit: "W", limit: 6 }),
  ] };
}
