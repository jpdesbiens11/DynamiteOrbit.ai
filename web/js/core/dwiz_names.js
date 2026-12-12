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
    ["De quoi elle est faite — matière, procédé, matière première, moulage", ["material", "process", "family", "finish", "woodFinish", "grain", "elec", "stock", "mold", "print"]],
    ["Sa tôle — la base et ses bords pliés", ["folded"]],
    ["Son harnais — un harnais de fils : ses connecteurs (end : repère, pôles, boîtier de l'assemblage inst, carte et référence), ses embranchements (breakout), ses segments (de, à, points de passage via — un point [x, y, z] ou un clip { inst } —, la ligne lue de l'assemblage pts), ses fils (de « P1.2 » à « P2.1 », awg, couleur IEC 60757, net, courant amps) et ses gaines (cover : sleeve, conduit, tape, heatshrink, sur des segments) ; le chemin s'écrit dans le repère de l'assemblage asm", ["harness"]],
    ["Ses poignées — les paramètres que l'on règle", ["params"]],
    ["Comment elle se fait — les opérations, dans l'ordre de l'atelier", ["extrusion", "pcb", "features", "bodies"]],
    ["Ce qu'il faut savoir — notes du dessin, révision, hypothèses", ["notes", "revision", "interview"]],
    ["Son marquage — une finition du produit, qui va sur le dessin : un dessin en couleurs posé sur une face (mark : id, procédé pad_print · screen_print · label · overlay · laser, nom, largeur w, hauteur h, rotation turn, place on — un point p et la normale n de la face —, motif art : logo, text ou image, ses légendes, ses pictogrammes et ses fenêtres claires)", ["marking"]],
    ["De quoi elle a l'air à l'écran — sa couleur, son motif (un camouflage : camo-forest, camo-jungle, camo-desert, camo-snow, camo-urban, camo-navy) et sa finition (matte, gloss, metallic) ; ce n'est pas une finition du produit. Une occurrence d'un assemblage peut porter le même bloc : il vaut ici, et l'emporte sur la pièce", ["look"]],
    ["Ce qui se dit avec le fournisseur — la gamme annotée : une note par phase, les points à voir", ["plan"]],
  ],
  kids: {
    intent: {}, order: {}, elec: {}, mold: {}, print: {}, look: {}, characteristics: {}, library: {}, busbar: {}, laminate: {}, thermal: {}, fill: {},
    flex: { kids: { branches: { word: "branch", head: ["id", "edge"], first: ["at", "w", "legs", "end", "net", "on"] } } },
    marking: { word: "mark", head: ["id", "process"], first: ["name", "w", "h", "turn", "on"], kids: { art: {}, on: {}, legends: { word: "legend" }, icons: { word: "icon" }, windows: { word: "window", head: ["id"] } } },
    harness: { first: ["asm", "service", "fill"], kids: { ends: { word: "end", head: ["id"], first: ["label", "poles", "inst", "part", "board", "ref", "at", "dir"] }, nodes: { word: "breakout", head: ["id"], first: ["label", "at"] },
      segments: { word: "segment", head: ["id", "from", "to"], first: ["via", "pts"] }, wires: { word: "wire", head: ["id", "from", "to"], first: ["awg", "color", "net", "amps"] }, coverings: { word: "cover", head: ["id", "kind"], first: ["segs"] } } },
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
    ["Ce qui les place par leur géométrie — mates de face, d'arête, de point (kind : coincident, concentric, parallel, perpendicular, distance, angle ; a et b : l'instance et ce qu'elle tient, « ref » : kind, geo, by — ce qui fait la face —, sig — sa géométrie ; aligned, value, other, seat, off)", ["geomates"]],
    ["Ce qui transmet la rotation — les relations d'engrenage et de courroie (kind : gear, belt ; a et b : l'instance et, s'il y a lieu, l'interface ; ratio : tours de a pour un tour de b)", ["relations"]],
    ["Ce que l'on vérifie — isolation électrique", ["isolation"]],
    ["Ce qu'il porte — étiquettes, autocollants, marquages", ["labels"]],
    ["La photo que l'on en fait — décor (scene : studio, dark, sky, desert, country, snow, seaside, boat, carrier, city, roof), taille du produit dans le décor (scale), point de vue, éclairage (setup : three-point, high-key, low-key, backlit, noon, morning, golden, overcast — ou des lignes « light » placées à la main : kind key, fill, rim, top, sun ; az, el en degrés ; power ; soft 0 à 1 ; kelvin ; shadow ; off), lumière d'ambiance (ambient), finesse (quality) et exposition (exposure) de l'image, finition de chaque pièce", ["render"]],
    ["Comment il se monte — la gamme d'assemblage annotée : l'ordre, une note par étape, les points à voir", ["plan"]],
  ],
  kids: {
    instances: { word: "place", head: ["id", "part"] },
    mates: { word: "mate", head: ["id"] },
    geomates: { word: "geomate", head: ["id", "kind"] },
    relations: { word: "relation", head: ["id", "kind"] },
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
    ["Mémoire du projet — ce qui a été décidé, écarté, mis de côté, la file de travail (Next, Waiting), les questions ouvertes et les séances ; « Fait » est l'Historique (une entrée : id, genre, titre, pourquoi, date, auteur, branche, liens ; lesson : la leçon qui vaut au-delà du projet — où elle se range, son domaine, proposée ou confirmée)", ["memory"], memoryNote],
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
    ["Le cuivre — plans, pistes et vias", ["planes", "tracks", "vias", "pours"]],
    ["Comment elle s'assemble — la gamme annotée et la revue", ["plan", "review"]],
    ["D'où elle vient — la carte lue d'un autre outil, et ce qui n'en est pas lu", ["imported"]],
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
    pours: { word: "pour", head: ["net", "layer"], first: ["pts"] },
    imported: { kids: {} },
    plan: PLAN,
  },
};

/* The artefacts of the exchange package (core/exchange.js) : one file each. Their words make one line per object of a list — a block of the
   software, a requirement, a load, a kept calculation, an entry of the memory — instead of one long list ; what they do not name is written
   word for word, as always. */
const MEMORY = { word: "entry", head: ["id", "kind"], first: ["title", "at", "by", "how", "branch", "point", "order", "on", "due", "reopen"] };
const CASE_KIDS = { loads: { word: "load", head: ["region", "mode"] }, power: { word: "source", head: ["region"] }, fixedT: { word: "held_t", head: ["region"] }, sensors: { word: "sensor", head: ["id", "kind"] }, cuts: { word: "cut" }, zones: { word: "zone" } };
const software = { fr: "Logiciel", en: "Software", module: "Logiciel", brick: "B11",
  sections: [["Ce qu'il fait tourner — le CPU, la période, la carte", ["cpu", "period", "board"]], ["Ses blocs — un objet par ligne : genre, valeurs, broche de la carte", ["objects"]], ["Ses liaisons — d'une sortie à une entrée", ["wires"]],
    ["Ce qu'on lui demande — exigences, essais, missions", ["reqs", "tests", "missionPlan", "profiles", "profile"]], ["Le banc — le produit simulé et le scénario", ["plant", "scenario"]]],
  kids: { objects: { word: "object", head: ["id", "kind"], first: ["name", "x", "y"] }, wires: { word: "wire", head: ["from", "to"] }, reqs: { word: "requirement", head: ["id"] }, tests: { word: "test", head: ["id"] } } };
const reqs = { fr: "Exigences", en: "Requirements", module: "Exigences", brick: "B12",
  sections: [["D'où elles viennent — le fichier de DynamiteAgile, ses colonnes", ["from", "file", "head", "example"]], ["Les exigences — une ligne par besoin ou exigence, toutes les colonnes de DynamiteAgile", ["rows"]],
    ["À quelle discipline — mécanique, électronique, logiciel ; sure : confirmé par une personne", ["alloc"]], ["Lues par la machine, décidées au projet", ["oracles", "decided"]], ["Ses lectures", ["loads"]]],
  kids: { rows: { word: "req", head: ["key"], first: ["external_id", "kind", "title", "statement", "status"] }, alloc: { word: "alloc", keyed: true }, loads: { word: "load" } } };
const loadcase = { fr: "Cas de charge", en: "Load case", module: "Simulation", brick: "B7",
  sections: [["Le cas — physique, maillage, coefficient visé", ["name", "kind", "cells", "h", "fsTarget"]], ["Les appuis et les efforts", ["fixed", "loads", "power", "fixedT", "conv"]], ["Ce qu'on regarde", ["cuts", "zones", "places", "placeSeq", "sensors"]], ["Les autres cas gardés", ["others", "at"]]],
  kids: { ...CASE_KIDS, others: { word: "other_case", head: ["name", "kind"], kids: CASE_KIDS } } };
const physics = { fr: "Calculs gardés", en: "Kept calculations", module: "Physique", brick: "B5", sections: [["Les calculs gardés pour la revue — un par ligne : modèle, pièce, entrées, résultats, verdict", ["runs"]]],
  kids: { runs: { word: "run", head: ["id", "model"], first: ["name", "part", "verdict", "when"], kids: { inputs: {}, values: {} } } } };
const memory = { fr: "Mémoire du projet", en: "Project memory", module: "Mémoire", brick: "B9", sections: [["Les entrées — décidé, écarté, mis de côté, à faire, en attente, questions, séances", ["entries"]]], kids: { entries: MEMORY } };
const skills = { fr: "Règles maison", en: "House rules", module: "Skills", brick: "B13", sections: [["Les règles maison, skill par skill", ["skills"]]],
  kids: { skills: { word: "skill", keyed: true, kids: { own: { word: "rule", head: ["id", "level"], first: ["section", "on", "replaces", "text", "why", "by", "when"] } } } } };

const ICD_ROW = { word: "line", head: ["id", "kind"], first: ["title", "value", "unit", "source", "sure", "reqs", "off"], kids: { link: { kids: { pins: { word: "pin", head: ["n", "signal", "net"] } } } } };
const icd = { fr: "ICD", en: "Interface control document", module: "ICD", brick: "B14",
  sections: [["L'accord — avec qui, sa révision en travail", ["title", "oem", "rev", "state", "frozen", "example"]], ["Les lignes — une valeur convenue par ligne, sa source, ce qu'elle relie (pièce, interface, connecteur et brochage, exigences)", ["rows"]], ["Les révisions gelées — elles ne changent plus", ["revisions"]]],
  kids: { rows: ICD_ROW, revisions: { word: "revision", head: ["rev"], first: ["at", "by", "note"], kids: { rows: ICD_ROW } } } };

const PROGRAM_ROW = { word: "line", head: ["id", "kind"], first: ["title", "value", "limit", "unit", "source", "sure", "reqs", "off"] };
const program = { fr: "Cadre de programme", en: "Program charter", module: "Programme", brick: "B15",
  sections: [["Le cadre — son titre, sa révision en travail", ["title", "rev", "state", "frozen", "example"]], ["Les lignes — coût cible, volumes, procédés, normes, délai, budgets (limit : un nombre dans son unité)", ["rows"]], ["Les révisions gelées — elles ne changent plus", ["revisions"]]],
  kids: { rows: PROGRAM_ROW, revisions: { word: "revision", head: ["rev"], first: ["at", "by", "note"], kids: { rows: PROGRAM_ROW } } } };
const sources = { fr: "Sources du projet", en: "Project sources", module: "Sources", brick: "B16",
  sections: [["Les sources — un document par ligne : sa référence, comment il a été lu, par qui, quand, ce qu'il couvre ; un fichier cité par son nom et son empreinte, jamais recopié", ["rows", "example"]]],
  kids: { rows: { word: "source", head: ["id", "kind"], first: ["title", "ref", "how", "by", "at", "covers", "owned", "off"] } } };
const lots = { fr: "Lots de travail", en: "Work packages", module: "Lots", brick: "B17",
  sections: [["Les lots — un par ligne : son but, son responsable, son état, ses artéfacts, ses skills, sa tranche de l'ICD et des exigences, ses critères chiffrés, sa part des budgets", ["rows", "example"]], ["Les jalons cochés par une personne", ["gates"]]],
  kids: { rows: { word: "lot", head: ["id", "state"], first: ["title", "goal", "owner", "artefacts", "skills", "icd", "reqs", "budgets", "branch", "off"], kids: { accept: { word: "criterion", head: ["id", "op", "value", "unit"], first: ["text"] } } } } };

const experience = { fr: "Expérience d'équipe", en: "Team experience", module: "Expérience", brick: "B18",
  sections: [["À qui — le membre qui tient ce fichier, quand il l'a écrit", ["owner", "at"]], ["Les leçons confirmées — une par ligne : son domaine, où elle se range, ce qu'on fait maintenant, qui l'a confirmée, de quel projet", ["lessons"]], ["Les règles maison partagées, skill par skill", ["skills"]]],
  kids: { lessons: { word: "lesson", head: ["id", "domain", "to"], first: ["now", "context", "happened", "by", "at", "from", "retired"] }, skills: { word: "skill", keyed: true, kids: { own: { word: "rule", head: ["id", "level"], first: ["section", "on", "replaces", "text", "why", "by", "when"] } } } } };

/** Kinds of document the platform reads and writes today. */
export const KINDS = { part, assembly, project, board, software, reqs, case: loadcase, physics, memory, skills, icd, program, sources, lots, experience };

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
