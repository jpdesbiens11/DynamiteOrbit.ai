/* DynamiteOrbit.ai — the vocabulary of the .dwiz format: one notation for every object of a mechatronic product.
   The notation itself (core/dwiz.js) is generic; this file only gives each KIND of document its reading order and
   the words that turn lists into sentences ("interface IF1 bolt_pattern …", "do drill …", "place i2 DRV-PCB").
   A new module extends the format here — a new kind, or new words in an existing kind — and nowhere else. Unknown
   keys are always kept (written as plain « key value » lines), so older and newer files read each other.

   node = { head: [keys written without their name, in this order] ,  first: [names written first, for the reading order] ,
            word: the line word of each item of a list ,  keyed: true for a map of named items ,
            scalar: true for a list of plain values ,  kids: { key: node } for what is written on indented lines } */

import { memoryNote } from "./memory.js";

export const DWIZ_VERSION = 1;
export const DWIZ_EXT = "dwiz";

/* The annotated routing sheet of a part, an assembly or a board : what was said about each phase, what is left to see. */
const PLAN = { kids: { notes: {}, comments: {}, points: { word: "point", scalar: true } } };      // comments : what the supplier answers, phase by phase (the fabrication shop)
const part = {
  fr: "Pièce", en: "Part", module: "Atelier (Shop)", brick: "B3",
  sections: [
    ["Pourquoi — l'intention de conception", ["function", "intent", "order"]],
    ["À quoi elle se raccorde — ses interfaces, le contrat avec les pièces voisines", ["interfaces"]],
    ["De quoi elle est faite — matière, procédé, matière première, moulage", ["material", "process", "family", "finish", "elec", "stock", "mold", "print"]],
    ["Sa tôle — la base et ses bords pliés", ["folded"]],
    ["Ses poignées — les paramètres que l'on règle", ["params"]],
    ["Comment elle se fait — les opérations, dans l'ordre de l'atelier", ["extrusion", "pcb", "features", "bodies"]],
    ["Ce qu'il faut savoir — notes du dessin, révision, hypothèses", ["notes", "revision", "interview"]],
    ["De quoi elle a l'air à l'écran — sa couleur, son motif (un camouflage : camo-forest, camo-jungle, camo-desert, camo-snow, camo-urban, camo-navy) et sa finition (matte, gloss, metallic) ; ce n'est pas une finition du produit. Une occurrence d'un assemblage peut porter le même bloc : il vaut ici, et l'emporte sur la pièce", ["look"]],
    ["Ce qui se dit avec le fournisseur — la gamme annotée : une note par phase, les points à voir", ["plan"]],
  ],
  kids: {
    intent: {}, order: {}, elec: {}, mold: {}, print: {}, look: {}, characteristics: {}, library: {}, busbar: {}, laminate: {}, thermal: {}, fill: {},
    flex: { kids: { branches: { word: "branch", head: ["id", "edge"], first: ["at", "w", "legs", "end", "net", "on"] } } },
    interfaces: { word: "interface", head: ["id", "type"], first: ["side", "face", "at", "level", "rot", "key", "partner", "name"], kids: { params: {}, opts: {} } },
    stock: { head: ["form"] },
    folded: { kids: { flanges: { word: "flange", head: ["side"] } } },
    params: { word: "param", keyed: true, head: ["value"] },
    features: { word: "do", head: ["op"], first: ["id", "face", "at"] },
    extrusion: { kids: { inside: { word: "inside" }, outside: { word: "outside" } } },
    pcb: { kids: { components: { word: "component", head: ["ref"] }, zones: { word: "zone" }, nets: { word: "net", keyed: true } } },
    bodies: { word: "body", keyed: true },
    notes: { word: "note", scalar: true },
    interview: { kids: { assumptions: { word: "assume", scalar: true }, questions: { word: "asked" } } },
    plan: PLAN,
  },
};
const assembly = {
  fr: "Assemblage", en: "Assembly", module: "Assemblage", brick: "B6",
  sections: [
    ["Ce qu'il contient — une ligne par pièce posée", ["instances"]],
    ["Ce qui les tient ensemble — les interfaces accouplées", ["mates"]],
    ["Ce que l'on vérifie — isolation électrique", ["isolation"]],
    ["Ce qu'il porte — étiquettes, autocollants, marquages", ["labels"]],
    ["La photo que l'on en fait — décor (scene : studio, dark, sky, desert, country, snow, seaside, boat, carrier, city, roof), taille du produit dans le décor (scale), point de vue, éclairage (setup : three-point, high-key, low-key, backlit, noon, morning, golden, overcast — ou des lignes « light » placées à la main : kind key, fill, rim, top, sun ; az, el en degrés ; power ; soft 0 à 1 ; kelvin ; shadow ; off), lumière d'ambiance (ambient), finesse (quality) et exposition (exposure) de l'image, finition de chaque pièce", ["render"]],
    ["Comment il se monte — la gamme d'assemblage annotée : l'ordre, une note par étape, les points à voir", ["plan"]],
  ],
  kids: {
    instances: { word: "place", head: ["id", "part"] },
    mates: { word: "mate", head: ["id"] },
    isolation: { kids: { nets: { word: "net", head: ["name"] }, params: {} } },
    labels: { word: "label", head: ["id", "kind"], first: ["name", "inst", "w", "h", "turn"], kids: { art: {}, on: {} } },
    render: { first: ["scene", "shot", "size", "ground", "labels", "setup", "ambient", "scale", "quality", "exposure"], kids: { looks: { word: "look", keyed: true, head: ["finish"] }, view: {}, lights: { word: "light", head: ["id", "kind"] } } },
    plan: PLAN,
  },
};
const project = {
  fr: "Projet", en: "Project", module: "Accueil", brick: "B9",
  sections: [
    ["Le produit", ["description", "author", "drawing"]],
    ["Mémoire du projet — ce qui a été décidé, écarté, mis de côté, la file de travail (Next, Waiting), les questions ouvertes et les séances ; « Fait » est l'Historique (une entrée : id, genre, titre, pourquoi, date, auteur, branche, liens)", ["memory"], memoryNote],
    ["La physique vérifiée — modèles analytiques et simulations gardés pour la revue", ["physics", "simulations"]],
    ["Les cas de charge de la Simulation — par pièce ou assemblage : appuis, efforts, sources, zones et plans, avec ce qui est à Off ; sensors : les instruments posés sur le produit (capteurs de température TC, jauges de déformation SG — at : le point, angle : l'axe d'une jauge dans le plan de sa face n, rosette : trois grilles), lus sur le résultat ; le cas en cours (name) et, sous others, les autres cas gardés sous leur nom", ["cases"]],
    ["La revue de conception — ce que l'IA a retenu de l'entrevue, l'état de chaque artéfact, les itérations MVP et leurs revues", ["brief", "review", "mvp"]],
    ["L'équipe — les miroirs de chaque membre, ce qui a été fusionné, les messages", ["team", "talk"]],
    ["Les révisions gelées et libérées — numéros, contenus figés, revues, ce avec quoi chaque assemblage a été gelé", ["plm"]],
    ["L'analyse du cycle de vie (DFE) — les réglages, ce qu'une personne ou une IA a changé ligne par ligne (clé de la ligne : étape, nature, pièce), les lignes ajoutées, les key findings et recommandations rapportés, la validation", ["lca"]],
    ["Le banc — la Table du labo (cartes posées, câbles, fils des appareils débranchés) et le HIL rig (cible, channels non câblés, notes du labo, shunt hors carte, cartes de la table tenues réelles — les autres jouées par le restbus —, verdicts des relevés lus du vrai rig)", ["labTable", "hilRig"]],
    ["La bibliothèque PCBA du projet — ce que le projet a appris et que ses cartes partagent : components (un composant : id, genre, nom, boîtier, broches, référence du fabricant mpn, fabricant, numéro LCSC, jlc basic ou extended, d'où il vient), footprints (une empreinte : pastilles n x y w h, forme, perçage, face, pâte et vernis ; corps, zone d'occupation, broche 1, modèle 3D, comment elle a été faite), blocks (un bloc écrit en données)", ["library"]],
    ["Les Skills — les règles maison du métier que l'IA suit, skill par skill : own (une règle : id, niveau MUST · SHOULD · TIP, section, On / Off, la règle de l'industrie qu'elle remplace, le texte, pourquoi, qui, quand), off (les règles de l'industrie mises de côté dans ce projet)", ["skills"]],
    ["Journal", ["log"]],
  ],
  kids: { library: { kids: { components: { word: "component", keyed: true, first: ["kind", "name", "package", "mpn", "maker", "lcsc", "jlc"], kids: { pins: { word: "pin", head: ["n", "name"] }, ratings: {}, source: {} } },
      footprints: { word: "footprint", keyed: true, first: ["name", "mount", "desc", "body", "courtyard", "pin1"], kids: { pads: { word: "pad", head: ["n"], first: ["x", "y", "w", "h", "shape", "drill"] }, gen: {}, model: {}, source: {} } },
      blocks: { word: "template", keyed: true, first: ["name", "category", "function"] } } },
    skills: { word: "skill", keyed: true, kids: { own: { word: "rule", head: ["id", "level"], first: ["section", "on", "replaces", "text", "why", "by", "when"] } } }, brief: { kids: { answers: { word: "answer" } } }, review: { kids: { items: {} } }, mvp: { kids: { iterations: { word: "iteration", head: ["n", "name"] } } }, team: {}, talk: { word: "message", head: ["id", "by"] }, plm: {}, drawing: {}, physics: { word: "physics", head: ["id", "model"] }, simulations: { word: "simulation", head: ["id", "kind"], first: ["target"], kids: { estimate: {}, result: {} } }, cases: { word: "case", head: ["id", "kind"], first: ["cells", "fsTarget"] }, log: { word: "log" },
    memory: { word: "entry", head: ["id", "kind"], first: ["title", "at", "by", "how", "branch", "point", "order", "on", "due", "reopen"] } },
  embed: { parts: "part", assemblies: "assembly", boards: "board" },   // documents carried inside a project file, one after the other
};
const board = {
  fr: "Carte électronique", en: "Board", module: "PCBA", brick: "B10",
  sections: [
    ["Pourquoi — les fonctions que la carte remplit", ["description", "revision", "functions"]],
    ["Comment — un bloc de circuit par fonction", ["blocks"]],
    ["Avec quoi — les composants, et les nets qui les relient", ["parts", "nets", "library"]],
    ["Sur quoi — la carte nue : couches, finition, vernis, trous, règles", ["board", "rules", "part"]],
    ["Le cuivre — plans, pistes et vias", ["planes", "tracks", "vias"]],
    ["Comment elle s'assemble — la gamme annotée et la revue", ["plan", "review"]],
  ],
  kids: {
    functions: { word: "function", head: ["id"], first: ["parent", "kind", "name", "block"], kids: { criteria: { word: "criterion" } } },
    blocks: { word: "block", head: ["id", "template"], first: ["name", "function", "zone"], kids: { params: {} } },
    parts: { word: "part", head: ["ref", "comp"], first: ["value", "block", "at", "rot", "side"] },
    nets: { word: "net", head: ["name"], first: ["class", "voltage", "current", "pins"] },
    library: { word: "component", keyed: true, first: ["kind", "prefix", "name", "package"], kids: { pins: { word: "pin", head: ["n", "name"] }, pads: { word: "pad", head: ["n"] }, ratings: {} } },
    board: { kids: { coating: {}, holes: { word: "hole" } } },
    lab: { kids: { gears: { word: "gear", head: ["test", "gear"] }, readings: { word: "reading", head: ["test"] }, skips: { word: "skip", head: ["test"] }, notes: { word: "note", head: ["test"] }, ticks: { word: "tick", head: ["test", "step"] }, passes: { word: "pass", head: ["test", "step"] }, moves: { word: "move", head: ["test", "gear", "role"] } } },
    rules: { kids: { classes: { word: "class", keyed: true } } },
    planes: { word: "plane", head: ["net", "layer"] },
    tracks: { word: "track", head: ["net", "layer"], first: ["w", "pts"] },
    vias: { word: "via", head: ["net"], first: ["at", "d", "drill"] },
    plan: PLAN,
  },
};

/** Kinds of document the platform reads and writes today. */
export const KINDS = { part, assembly, project, board };

/** Names reserved for the modules to come, so every part of a mechatronic product ends up in the same format. */
export const RESERVED_KINDS = [
  { kind: "order", fr: "Commande", text: "Lot de pièces à faire fabriquer : quantités, date voulue, atelier, prix et délai reçus." },
  { kind: "test", fr: "Essai", text: "Plan d'essai de laboratoire : ce que l'on mesure, la valeur prévue par la physique, la valeur mesurée." },
  { kind: "schematic", fr: "Schéma", text: "Schéma électrique dessiné à la main, feuille par feuille — au-delà du schéma par blocs d'une carte." },
  { kind: "harness", fr: "Faisceau", text: "Câbles, connecteurs, longueurs et cheminement entre les interfaces électriques." },
  { kind: "firmware", fr: "Micrologiciel", text: "Brochage, périphériques et paramètres du CPU liés aux interfaces de la carte." },
  { kind: "requirement", fr: "Exigence", text: "Ce que le produit doit faire, relié aux pièces, aux analyses et aux essais qui le prouvent." },
  { kind: "review", fr: "Revue", text: "Décision de revue de conception : verdicts, réserves, signatures." },
];

/** Kind of a document from its « dw » field, or from its content when the field is missing. */
export function kindOfDoc(doc) {
  const k = String((doc && doc.dw) || "").split("/")[0];
  if (KINDS[k]) return k;
  if (doc && Array.isArray(doc.parts) && Array.isArray(doc.assemblies)) return "project";
  if (doc && Array.isArray(doc.instances)) return "assembly";
  if (doc && doc.board && Array.isArray(doc.nets)) return "board";
  return k || "part";
}
/** File name of a document: <id>.<kind>.dwiz */
export const dwizFileName = (doc) => `${String(doc.id || doc.name || "sans-nom").replace(/[\\/:*?"<>|\s]+/g, "_")}.${kindOfDoc(doc)}.${DWIZ_EXT}`;
