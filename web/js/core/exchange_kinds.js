/* DynamiteOrbit.ai — WHAT a project holds, key by key, for the exchange with an AI or an expert (JP, 5 décembre 2026 : « permettre
   l'exportation et l'importation de tous les artéfacts de conception à la source… Tout ce qui peut être regénéré automatiquement ne doit pas y
   figurer, mais tout ce qui est au cœur des ICD, requis, géométries, etc. pour aider Claude à m'aider à itérer doit y être »).
   Every key a project can carry is declared here, ONCE, with its class :
     - source   : the core of the design — one file per artefact in the exchange package ; what comes back changed is applied (preview first) ;
     - record   : what a person decided or measured, and what is frozen (revisions, design reviews, MVP gates, lab readings, kept calculations) —
                  in the package to be READ ; an answer never rewrites it (said, never applied) ;
     - derived  : what the tool remakes from the sources (simulation results) — left out, and EXCLUDED.md says how it comes back ;
     - local    : what belongs to this copy and not to the design (history, activity log, AI journal, team mirror, clocks) — left out ;
     - meta     : what the manifest itself carries (the kind of file, the id of the project).
   Inside an artefact, a field can be kept from the project whatever comes back (`keep` : the lab notebook of a board, the records of the HIL
   rig, the validation of a life-cycle study — an AI never writes a reading or a signature), dropped as derived (`drop`), or carried in a file
   of its own (`file` : the geometry of an imported STEP part, cited with its fingerprint).
   A key no line declares is never lost : it travels as a source of its own (« autres »), and a test refuses such a key in the platform.
   Pure : no page, no store. */

/** The classes, with what each one means in the package. */
export const EXCHANGE_CLASSES = {
  source: { fr: "Source", inPackage: true, applies: true, color: "#2563eb", icon: "part", why: "le cœur de la conception : un fichier par artéfact ; ce qui revient changé s'applique, aperçu d'abord, en une étape annulable" },
  record: { fr: "Lecture seule", inPackage: true, applies: false, color: "#a16207", icon: "lock", why: "ce qu'une personne a décidé, mesuré ou gelé : dans le paquet pour être lu ; une réponse ne le réécrit jamais" },
  derived: { fr: "Régénérable", inPackage: false, applies: false, color: "#64748b", icon: "refresh", why: "l'outil le refait à partir des sources : laissé dehors" },
  local: { fr: "Propre à cette copie", inPackage: false, applies: false, color: "#94a3b8", icon: "home", why: "n'appartient pas à la conception (historique, journal, équipe, horloges) : laissé dehors" },
  meta: { fr: "Manifeste", inPackage: true, applies: false, color: "#475569", icon: "info", why: "dit par le manifeste du paquet" },
};

/* The artefact kinds of the package : the folder, the file name, how the screens say it. `list` : a list of artefacts by id in the project ;
   `wrap` : a value that is not a map travels under this field of its file. `own` : the artefact carries its own « dw » (part/1…). */
export const EXCHANGE_KINDS = {
  product: { fr: "Produit", dir: "", file: () => "produit", dw: "product/1", where: "Produit ▸ Accueil", color: "#0f766e", icon: "home" },
  reqs: { fr: "Exigences", dir: "exigences", file: () => "exigences", dw: "reqs/1", where: "Produit ▸ Exigences", color: "#7c3aed", icon: "report" },
  icd: { fr: "ICD (interface avec l'OEM)", dir: "icd", file: () => "icd", dw: "icd/1", where: "Produit ▸ ICD", color: "#be123c", icon: "link" },
  program: { fr: "Cadre de programme", dir: "programme", file: () => "cadre", dw: "program/1", where: "Produit ▸ Programme", color: "#a16207", icon: "flag" },
  sources: { fr: "Sources du projet", dir: "programme", file: () => "sources", dw: "sources/1", where: "Produit ▸ Programme ▸ Sources", color: "#7c3aed", icon: "library" },
  lots: { fr: "Lots de travail", dir: "programme", file: () => "lots", dw: "lots/1", where: "Produit ▸ Programme ▸ Lots", color: "#2563eb", icon: "branch" },
  part: { fr: "Pièce", dir: "pieces", list: "parts", own: "part/1", file: (x) => `${x.id}.part`, where: "Mécanique ▸ Atelier", color: "#2563eb", icon: "part" },
  assembly: { fr: "Assemblage", dir: "assemblages", list: "assemblies", own: "assembly/1", file: (x) => `${x.id}.assembly`, where: "Mécanique ▸ Assemblage", color: "#475569", icon: "assembly" },
  board: { fr: "Carte (PCBA)", dir: "cartes", list: "boards", own: "board/1", file: (x) => `${x.id}.board`, where: "Électronique ▸ PCBA", color: "#16a34a", icon: "chip" },
  software: { fr: "Logiciel", dir: "logiciel", list: "software", dw: "software/1", file: (x) => `${x.id}.software`, where: "Logiciel", color: "#0891b2", icon: "code" },
  case: { fr: "Cas de charge", dir: "cas-de-charge", list: "cases", dw: "case/1", file: (x) => `${x.id}.case`, where: "Mécanique ▸ Simulation", color: "#dc2626", icon: "physics" },
  lca: { fr: "Étude DFE", dir: "dfe", list: "lca", dw: "lca/1", file: (x) => `${x.id}.lca`, where: "Produit ▸ DFE", color: "#15803d", icon: "leaf" },
  drawing: { fr: "Réglages des dessins", dir: "dessins", file: () => "dessins", dw: "drawings/1", where: "Mécanique ▸ Dessins", color: "#334155", icon: "drawing" },
  labTable: { fr: "Table du labo", dir: "labo", file: () => "table-du-labo", dw: "labtable/1", where: "Électronique ▸ Table du labo", color: "#16a34a", icon: "sensor" },
  hilRig: { fr: "HIL rig", dir: "labo", file: () => "hil-rig", dw: "hilrig/1", where: "Électronique ▸ HIL rig", color: "#0e7490", icon: "sensor" },
  library: { fr: "Bibliothèque PCBA du projet", dir: "bibliotheque", file: () => "bibliotheque-pcba", dw: "pcba-library/1", where: "Électronique ▸ PCBA ▸ Bibliothèque", color: "#16a34a", icon: "library" },
  skills: { fr: "Règles maison (Skills)", dir: "skills", file: () => "skills", dw: "skills/1", wrap: "skills", where: "Produit ▸ Skills", color: "#9333ea", icon: "library" },
  frame: { fr: "Règles du projet (cadre)", dir: "cadre", file: () => "cadre", dw: "frame/1", where: "Produit ▸ Écosystème", color: "#9333ea", icon: "library" },
  memory: { fr: "Mémoire du projet", dir: "memoire", file: () => "memoire", dw: "memory/1", wrap: "entries", where: "Produit ▸ Mémoire", color: "#0f766e", icon: "notebook" },
  brief: { fr: "Entrevue du premier design", dir: "contexte", file: () => "entrevue", dw: "brief/1", where: "Mécanique ▸ Atelier", color: "#64748b", icon: "chat" },
  physics: { fr: "Calculs gardés", dir: "lecture-seule", file: () => "calculs", dw: "physics/1", wrap: "runs", where: "Mécanique ▸ Physique", color: "#a16207", icon: "physics" },
  review: { fr: "Registre de revue", dir: "lecture-seule", file: () => "revue", dw: "review/1", where: "Produit ▸ Revue", color: "#a16207", icon: "check" },
  mvp: { fr: "Itérations MVP", dir: "lecture-seule", file: () => "mvp", dw: "mvp/1", where: "Produit ▸ MVP", color: "#a16207", icon: "flag" },
  plm: { fr: "Révisions gelées", dir: "lecture-seule", file: () => "revisions", dw: "plm/1", where: "Produit ▸ Révisions", color: "#a16207", icon: "lock" },
  swLab: { fr: "Carnet de l'essai sur la vraie carte", dir: "lecture-seule", file: () => "carnet-logiciel", dw: "swlab/1", where: "Logiciel ▸ Essayer sur la vraie carte", color: "#a16207", icon: "sensor" },
  other: { fr: "Autre donnée", dir: "autres", file: (x) => x.id, dw: "other/1", wrap: "value", where: "Produit", color: "#64748b", icon: "info" },
};

/* Every key of a project. cls : the class ; kind : the artefact it travels as (several keys of the product travel together) ; how : for what is
   left out, how the tool brings it back ; keep / drop / file : fields of each artefact (see the head of this file). */
export const EXCHANGE_KEYS = {
  dw: { cls: "meta", fr: "genre du fichier" },
  id: { cls: "meta", fr: "identifiant du projet" },
  name: { cls: "source", kind: "product", fr: "nom du produit" },
  author: { cls: "source", kind: "product", fr: "auteur" },
  description: { cls: "source", kind: "product", fr: "description" },
  memoryAuto: { cls: "source", kind: "product", fr: "la mémoire qui s'écrit seule (On / Off)" },
  woodBuy: { cls: "source", kind: "product", fr: "liste d'achat du bois et coût : le nombre d'exemplaires, les prix tapés par la personne, le format acheté de chaque prix, la source d'un prix à confirmer, le taux horaire, le produit du commerce comparé (core/wood_lists.js, core/dfc.js)" },
  experience: { cls: "source", kind: "product", fr: "les leçons de la mémoire de base et de l'équipe mises à Off dans ce projet (core/experience.js)" },
  reqs: { cls: "source", kind: "reqs", fr: "exigences du produit (format DynamiteAgile)" },
  icd: { cls: "source", kind: "icd", fr: "interface avec l'OEM (ICD)" },
  sources: { cls: "source", kind: "sources", fr: "bibliothèque de sources du projet : chaque document, sa lecture, son fichier cité par son empreinte (confidentielle)" },
  lots: { cls: "source", kind: "lots", fr: "lots de travail : artéfacts, skills, tranche de l'ICD et des exigences, critères chiffrés, budgets, responsable, état" },
  program: { cls: "source", kind: "program", fr: "cadre de programme : coût cible, volumes, procédés, normes, délai, budgets" },
  parts: { cls: "source", kind: "part", fr: "pièces", file: ["step"] },
  assemblies: { cls: "source", kind: "assembly", fr: "assemblages" },
  boards: { cls: "source", kind: "board", fr: "cartes (PCBA)", keep: ["lab"], drop: ["isolation"] },
  software: { cls: "source", kind: "software", fr: "logiciel, ses missions et son banc" },
  cases: { cls: "source", kind: "case", fr: "cas de charge de la Simulation" },
  lca: { cls: "source", kind: "lca", fr: "étude du cycle de vie (DFE)", keep: ["validated"] },
  drawing: { cls: "source", kind: "drawing", fr: "cartouche, bloc de tolérances et anglais des dessins" },
  labTable: { cls: "source", kind: "labTable", fr: "table du labo : cartes posées, câbles, fils débranchés" },
  hilRig: { cls: "source", kind: "hilRig", fr: "HIL rig : cible, channels, notes", keep: ["runs"] },
  skills: { cls: "source", kind: "skills", fr: "règles maison des skills" },
  library: { cls: "source", kind: "library", fr: "bibliothèque PCBA du projet — composants, empreintes, blocs (pcba/project_library.js ; fusionnée entrée par entrée)" },
  frame: { cls: "source", kind: "frame", fr: "règles du projet" },
  memory: { cls: "source", kind: "memory", fr: "mémoire du projet (fusionnée par numéro)" },
  brief: { cls: "source", kind: "brief", fr: "ce que l'IA a retenu de l'entrevue du premier design" },
  physics: { cls: "record", kind: "physics", fr: "calculs analytiques gardés pour la revue" },
  review: { cls: "record", kind: "review", fr: "registre de la revue de conception" },
  mvp: { cls: "record", kind: "mvp", fr: "itérations MVP et leurs revues de passage" },
  plm: { cls: "record", kind: "plm", fr: "révisions gelées et libérées" },
  swLab: { cls: "record", kind: "swLab", fr: "carnet de l'essai du logiciel sur la vraie carte : coches, relevés, notes" },
  simulations: { cls: "derived", fr: "résultats de la Simulation gardés", how: "relancer le cas de charge (dans le paquet) à l'écran Simulation, puis « Garder »" },
  history: { cls: "local", fr: "historique (points de restauration et branches)", how: "reste dans le .project.dwiz ; le paquet part d'un point, que le manifeste nomme" },
  log: { cls: "local", fr: "journal d'activité", how: "reste dans le projet" },
  aiJournal: { cls: "local", fr: "journal des réponses d'IA appliquées", how: "reste dans le projet : c'est lui qui défait une réponse" },
  team: { cls: "local", fr: "miroirs de l'équipe", how: "reste dans le projet" },
  talk: { cls: "local", fr: "messages de l'équipe", how: "reste dans le projet" },
  onshape: { cls: "local", fr: "lien du document Onshape envoyé", how: "reste dans le projet" },
  created: { cls: "local", fr: "date de création", how: "reste dans le projet" },
  updated: { cls: "local", fr: "date de la dernière modification", how: "reste dans le projet" },
};

/** What the tool remakes from the sources, written in EXCLUDED.md : the files no package carries, and where they come from. */
export const REGENERATED = [
  { what: "Maillages et vues 3D", how: "le noyau reconstruit chaque pièce à partir de son .dwiz (opérations, paramètres, interfaces)" },
  { what: "STEP et STL des pièces construites et des assemblages", how: "Pièces ▸ STEP / STL, Assemblage ▸ STEP / STL — refaits du modèle ; ceux d'une révision gelée sont écrits à son gel (06_Revisions)" },
  { what: "Gerber, perçage, nomenclature et pick-and-place des cartes", how: "PCBA ▸ Fabrication, à partir du .board.dwiz" },
  { what: "Dessins PDF et DXF, gammes, rapports Word et PDF, présentations", how: "les écrans Dessins, Gamme, Rapport, DFE — à partir des sources et des réglages des dessins" },
  { what: "Code C du logiciel", how: "Logiciel ▸ Export : écrit à partir des objets du logiciel (le même pas que la simulation)" },
  { what: "Résultats de la Simulation, des modèles analytiques et de l'isolation", how: "relancés à leur écran à partir des cas de charge et des pièces ; les calculs gardés sont joints en lecture seule" },
  { what: "Campagne HIL virtuelle, constats et verdicts des missions", how: "Logiciel ▸ Banc HIL / Constats : rejoués sur le banc à partir du logiciel et des exigences" },
  { what: "Rendus du Studio photo et films", how: "le Studio photo et la vitrine, à partir de l'assemblage et de ses réglages de photo" },
  { what: "Lignes de l'analyse du cycle de vie", how: "recalculées du produit ; seule l'étude (réglages, changements, findings) est une source" },
  { what: "Historique (points et branches)", how: "reste dans le .project.dwiz ; le paquet part du point « vous êtes ici », que le manifeste nomme" },
];

/** The line of a key, or null when no line declares it. */
export const exchangeKeyOf = (key) => (Object.prototype.hasOwnProperty.call(EXCHANGE_KEYS, key) ? EXCHANGE_KEYS[key] : null);
/** The class of a key : a key nobody declared travels as a source of its own (« autres ») — never lost. */
export const classOf = (key) => { const k = exchangeKeyOf(key); return k ? k.cls : "source"; };

/** The keys of a project, by class. → { source: [key], record, derived, local, meta, unknown: [key] } */
export function classify(project) {
  const out = { source: [], record: [], derived: [], local: [], meta: [], unknown: [] };
  for (const [k, v] of Object.entries(project || {})) { if (v === undefined) continue; const line = exchangeKeyOf(k); if (!line) { out.unknown.push(k); out.source.push(k); } else out[line.cls].push(k); }
  return out;
}

const clone = (x) => JSON.parse(JSON.stringify(x));
const isMap = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const nameOf = (kind, x, key) => (kind === "product" ? "le produit" : kind === "other" ? key : (x && (x.name || x.title)) || (x && x.id) || EXCHANGE_KINDS[kind].fr);

/** The artefacts of a project that travel in a package, each with its payload — the value as its file holds it, before the « dw » line and
    the uids. → [{ kind, id, key (the artefact key : « part:PN-0042 », « reqs »…), keys (the project keys it carries), cls, name, value }] */
export function artefactsOf(project) {
  const p = project || {}, out = [], product = {};
  for (const [k, v] of Object.entries(p)) {
    if (v === undefined) continue;
    const line = exchangeKeyOf(k), cls = line ? line.cls : "source";
    if (!EXCHANGE_CLASSES[cls].inPackage || cls === "meta") continue;
    const kind = line ? line.kind : "other", K = EXCHANGE_KINDS[kind];
    if (kind === "product") { product[k] = clone(v); continue; }
    if (K.list) { for (const x of Array.isArray(v) ? v : []) if (x && x.id !== undefined) out.push({ kind, id: String(x.id), key: `${kind}:${x.id}`, keys: [k], cls, name: nameOf(kind, x), value: clone(x) }); continue; }
    if (kind === "other") { out.push({ kind, id: k, key: `other:${k}`, keys: [k], cls, name: k, value: clone(v) }); continue; }
    out.push({ kind, id: kind, key: kind, keys: [k], cls, name: K.fr, value: clone(v) });
  }
  if (Object.keys(product).length) out.unshift({ kind: "product", id: "product", key: "product", keys: Object.keys(product), cls: "source", name: product.name || "le produit", value: product });
  return out;
}

/** The fields of an artefact the project keeps whatever comes back, and those dropped as derived. → { keep: [field], drop: [field], file: [field] } */
export function fieldsOf(kind) {
  const line = Object.values(EXCHANGE_KEYS).find((x) => x.kind === kind) || {};
  return { keep: line.keep || [], drop: line.drop || [], file: line.file || [] };
}
/** The payload of an artefact without its derived fields. A board also leaves out the copies of the project's library it carries (`from:
    "project"`, pcba/project_library.js) : the hook syncBoardLibraries makes them again from project.library in the step that applies it. */
export function withoutDerived(kind, value) {
  const { drop } = fieldsOf(kind); if (!drop.length || !isMap(value)) return value;
  const v = { ...value }; for (const f of drop) delete v[f];
  if (kind === "board" && isMap(v.library)) { const own = Object.fromEntries(Object.entries(v.library).filter(([, c]) => !(c && c.from === "project"))); if (Object.keys(own).length) v.library = own; else delete v.library; }
  return v;
}

/** What is left out of a package of this project, in words, for EXCLUDED.md and the screen. → [{ key, cls, fr, how, size }] */
export function leftOut(project) {
  const out = [];
  for (const [k, v] of Object.entries(project || {})) {
    const line = exchangeKeyOf(k); if (!line || v === undefined || EXCHANGE_CLASSES[line.cls].inPackage) continue;
    out.push({ key: k, cls: line.cls, fr: line.fr, how: line.how || "", size: JSON.stringify(v ?? null).length });
  }
  for (const [k, line] of Object.entries(EXCHANGE_KEYS)) if (line.drop) for (const x of (project && project[k]) || []) for (const f of line.drop) if (x && x[f] !== undefined) out.push({ key: `${line.kind}:${x.id}.${f}`, cls: "derived", fr: `${f} de ${x.id}`, how: f === "isolation" ? "relancer l'analyse d'isolation de la carte (Isolation ▸ la carte)" : "refait par l'outil", size: JSON.stringify(x[f]).length });
  return out;
}
