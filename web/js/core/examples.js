/* DynamiteOrbit.ai — the EXAMPLES a project carries, and how they leave (JP, 30 novembre 2026 : « on doit pouvoir montrer chaque exemple de
   section et aussi supprimer ces exemples quand le vrai produit arrive par la suite évidemment » ; « j'ai loadé exemple requis… je ne peux pas
   m'en départir une fois chargée »). An « Exemple » button of a section puts a FICTITIOUS artefact in the open project and MARKS it (`example` :
   which example it is) ; « Retirer l'exemple » takes it out in one undoable step, with what hangs on it — the mechanical twin of a board, its
   place and its cables on the table of the lab (the HIL rig, generated from the table, follows). What was loaded by mistake leaves the same
   way, marked or not.
   Pure : no page. */

import { baseOf } from "../pcba/lab_table.js";

/** The examples the platform offers, by key : what the screens call them. */
export const EXAMPLES = {
  rover: { name: "le Rover", what: "les besoins et les exigences du Rover" },
  roverBoard: { name: "la carte d'interface du Rover", what: "la carte qui relie le Rover à son ordinateur de bord : ESC, servo, codeur, capteurs, arrêt d'urgence" },
  roverSoftware: { name: "le logiciel du Rover", what: "le logiciel de la carte d'interface du Rover : sa vitesse tenue devant un obstacle, ses arrêts, le véhicule simulé sur le banc HIL et ses missions" },
  first: { name: "la première carte", what: "une pile bouton, deux boutons, deux DEL" },
  rs485: { name: "le nœud RS-485", what: "une liaison RS-485 du bornier au microcontrôleur" },
  rs485b: { name: "le deuxième nœud RS-485", what: "le même nœud, une deuxième fois, pour la table du labo" },
  drive: { name: "la carte du variateur", what: "la carte de contrôle d'un variateur compact" },
  software: { name: "le logiciel d'exemple", what: "un logiciel dessiné par objets, ses exigences et ses essais" },
  roverProgram: { name: "le cadre de programme du Rover", what: "un cadre fictif : le coût des pièces, les robots d'un cours, les procédés, les normes, les dates d'un trimestre et les budgets de masse, de puissance et de chaleur" },
  roverSources: { name: "les sources du Rover", what: "les sources fictives du Rover : la fiche de son microcontrôleur, l'ICD de l'intégrateur fictif, le plan de cours, la norme d'émissions" },
  roverLots: { name: "les lots du Rover", what: "les lots fictifs du Rover : le plateau électronique, la carte d'interface, son logiciel, le châssis roulant — chacun ses intrants, ses critères chiffrés et sa part des budgets" },
  harness: { name: "un harnais", what: "un harnais fictif et générique, branché : une petite carte, un capteur et un motoréducteur du commerce, le boîtier d'en face sur chaque connecteur, un embranchement, cinq fils, une gaine tressée et une gaine thermorétractable" },
  gamepadStand: { name: "le support de manette et de casque", what: "une pièce fictive du Bricoleur, imprimée en PETG couchée sur le côté : un pied, un montant, un berceau pour une manette et un bras pour un casque" },
  bikeHook: { name: "le crochet de vélo", what: "une pièce fictive du Bricoleur, imprimée en PETG couchée sur le côté, vissée au mur, avec son cas de charge et l'essai de la Simulation qui dit qu'elle tient" },
  luthierJig: { name: "le gabarit de fentes de frettes", what: "un outil fictif de luthier, en contreplaqué de bouleau scié : une entaille par frette d'un diapason de 648 mm, calculée au tempérament égal, pour une boîte à onglets" },
  utensilBox: { name: "la boîte à ustensiles", what: "un exemple fictif du Bricoleur : cinq panneaux de contreplaqué de bouleau 6 mm découpés au laser, les coins à doigts collés, son assemblage" },
  drawerOrganizer: { name: "l'organisateur de tiroir", what: "un exemple fictif du Bricoleur : une boîte de contreplaqué de bouleau 12 mm vissée pour un grand tiroir de cuisine, trois séparateurs amovibles dans quinze rainures, son assemblage" },
  phoneStand: { name: "le support de téléphone", what: "un exemple fictif du Bricoleur : un bloc de 2 × 4 de pin tronçonné à 100 mm, une fente sciée, fait en 50 exemplaires" },
  roverIcd: { name: "l'ICD du Rover", what: "l'interface fictive entre la carte d'interface du Rover et le véhicule qui l'intègre : enveloppe, fixations, connecteurs, alimentation, liaison série, environnement, CEM, arrêt d'urgence" },
};
/** What the screens say of an example key (an unknown key is said as it is). */
export const exampleName = (key) => (EXAMPLES[key] ? EXAMPLES[key].name : String(key || "un exemple"));

/** A copy of an artefact, marked as an example. */
export const asExample = (doc, key) => ({ ...doc, example: key });

/** The examples the project carries. → [{ kind: "reqs" | "board" | "software", id, name, example }] */
export function examplesIn(project) {
  const p = project || {}, out = [];
  if (p.reqs && p.reqs.example) out.push({ kind: "reqs", id: "reqs", name: "Les exigences du produit", example: p.reqs.example });
  if (p.program && p.program.example) out.push({ kind: "program", id: "program", name: "Le cadre de programme", example: p.program.example });
  if (p.sources && p.sources.example) out.push({ kind: "sources", id: "sources", name: "Les sources du projet", example: p.sources.example });
  if (p.lots && p.lots.example) out.push({ kind: "lots", id: "lots", name: "Les lots de travail", example: p.lots.example });
  if (p.icd && p.icd.example) out.push({ kind: "icd", id: "icd", name: "L'ICD", example: p.icd.example });
  for (const a of p.assemblies || []) if (a.example) out.push({ kind: "assembly", id: a.id, name: a.name || a.id, example: a.example });      // first : what it places is then free to go
  for (const b of p.boards || []) if (b.example) out.push({ kind: "board", id: b.id, name: b.name || b.id, example: b.example });
  for (const d of p.software || []) if (d.example) out.push({ kind: "software", id: d.id, name: d.name || d.id, example: d.example });
  for (const x of p.parts || []) if (x.example) out.push({ kind: "part", id: x.id, name: x.name || x.id, example: x.example });
  return out;
}

/* a part some assembly places : it stays — the person put it there */
const placed = (p, partId) => (p.assemblies || []).some((a) => (a.instances || []).some((i) => i.part === partId));

/** Takes a board out of the project, with what hangs on it : its mechanical twin (when no assembly places it), its copies, cables and
    unplugged wires on the table of the lab. Mutates. → what went, said in words */
export function dropBoard(p, id) {
  const b = (p.boards || []).find((x) => x.id === id); if (!b) return [];
  const went = [`la carte ${id}`];
  p.boards = p.boards.filter((x) => x.id !== id);
  const twin = b.part && (p.parts || []).find((x) => x.id === b.part);
  if (twin && twin.family === "pcb" && twin.pcb && !placed(p, twin.id)) { p.parts = p.parts.filter((x) => x.id !== twin.id); went.push(`son jumeau mécanique ${twin.id}`); }
  const t = p.labTable;
  if (t && Array.isArray(t.boards)) {
    const mine = (k) => baseOf(k) === id, before = t.boards.length;
    t.boards = t.boards.filter((k) => !mine(k));
    if (Array.isArray(t.links)) t.links = t.links.filter((l) => !mine(String(l.a).split(":")[0]) && !mine(String(l.b).split(":")[0]));
    if (Array.isArray(t.fieldOff)) t.fieldOff = t.fieldOff.filter((k) => !mine(String(k).split(":")[0]));
    if (t.boards.length !== before) went.push("sa place sur la table du labo");
  }
  return went;      // the HIL rig is generated from the table (pcba/hil_rig.js rigOf) : it follows, its count of real boards clamped where it is read
}

/** Takes one example out (or any artefact of these kinds, marked or not). Mutates. → what went, said in words */
export function dropExample(p, kind, id) {
  if (kind === "reqs") { if (!p.reqs) return []; delete p.reqs; return ["la liste des exigences, ses allocations, ses oracles et ses décisions"]; }
  if (kind === "program") { if (!p.program) return []; delete p.program; return ["le cadre de programme, ses lignes et ses révisions gelées"]; }
  if (kind === "sources") { if (!p.sources) return []; delete p.sources; return ["la bibliothèque de sources du projet"]; }
  if (kind === "lots") { if (!p.lots) return []; delete p.lots; return ["les lots de travail, leurs critères et leurs coches"]; }
  if (kind === "icd") { if (!p.icd) return []; delete p.icd; return ["l'ICD, ses lignes et ses révisions gelées"]; }
  if (kind === "board") return dropBoard(p, id);
  if (kind === "assembly") { const before = (p.assemblies || []).length; p.assemblies = (p.assemblies || []).filter((a) => a.id !== id); return p.assemblies.length !== before ? [`l'assemblage ${id}`] : []; }
  if (kind === "part") { const before = (p.parts || []).length; p.parts = (p.parts || []).filter((x) => x.id !== id); if (p.parts.length === before) return [];
    const out = [`la pièce ${id}`]; for (const a of p.assemblies || []) { const n = (a.instances || []).length; a.instances = (a.instances || []).filter((i) => i.part !== id); if (a.instances.length !== n) out.push(`sa place dans ${a.id}`); }
    if (Array.isArray(p.cases) && p.cases.some((c) => c.id === id)) { p.cases = p.cases.filter((c) => c.id !== id); out.push("son cas de charge"); }      // what the Simulation keeps of it (an example of the Bricoleur comes with them)
    if (Array.isArray(p.simulations) && p.simulations.some((s) => s.target === id)) { const n = p.simulations.filter((s) => s.target === id).length; p.simulations = p.simulations.filter((s) => s.target !== id); out.push(`${n === 1 ? "son essai gardé" : `ses ${n} essais gardés`} de la Simulation`); }
    return out; }
  if (kind === "software") { const before = (p.software || []).length; p.software = (p.software || []).filter((d) => d.id !== id); return p.software.length !== before ? [`le logiciel ${id}, ses exigences, ses essais et ses missions`] : []; }
  return [];
}

/** Takes out everything one example put in (an example of several parts : the utensil box, its five panels and its assembly). Mutates. → what went */
export function dropExampleKey(p, key) { return examplesIn(p).filter((x) => x.example === key).flatMap((x) => dropExample(p, x.kind, x.id)); }
/** Takes every example of the project out. Mutates. → what went */
export function dropAllExamples(p) { return examplesIn(p).flatMap((x) => dropExample(p, x.kind, x.id)); }

/** What the guide says of the examples a project carries : one line, a « conseil », the way out. */
export function examplesGuide(project) {
  const L = examplesIn(project); if (!L.length) return [];
  return [{ level: "tip", text: `Ce projet porte ${L.length === 1 ? "un exemple" : `${L.length} exemples`} : ${L.map((x) => `${x.id} (${exampleName(x.example)})`).join(", ")}. « Retirer l'exemple » le fait quitter le produit quand le vrai arrive.`, examples: L.map((x) => x.id) }];
}
