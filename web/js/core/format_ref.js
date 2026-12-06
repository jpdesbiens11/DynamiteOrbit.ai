/* DynamiteOrbit.ai — ONE reference of the formats (JP, 5 décembre 2026 ; the programme of the day : « docs/FORMAT.md consolidé — project/1,
   part/1, assembly/1, board/1, drawing/1, exchange@1, .dwiz ; mots réservés, convention de rot, syntaxe de holes, où vivent les blocs, ce que
   l'import accepte, refuse ou migre — et une page de l'Aide »). What a reader of a file, a person or an AI, needs : every kind of document the
   platform reads and writes, the conventions every one of them follows, and what an import does with what it is given. The Help shows it
   (modules/help_format.js) ; docs/FORMAT.md says the same, and a test holds them together. Pure : no page. */

import { KINDS, RESERVED_KINDS } from "./dwiz_names.js";
import { EXCHANGE_KINDS } from "./exchange_kinds.js";
import { EXCHANGE_FORMAT } from "./exchange.js";

/* the words a kind of document writes one item per line with (core/dwiz_names.js) */
function wordsOf(node, out = new Set()) { for (const [, n] of Object.entries((node && node.kids) || {})) { if (n.word) out.add(n.word); wordsOf(n, out); } return out; }
export const kindWords = (kind) => [...wordsOf(KINDS[kind] || {})];

/** Every kind of document, grouped : what a file of it holds, where it is read and written. */
export const FORMAT_GROUPS = [
  { id: "design", label: "Les documents de la conception", color: "#2563eb", icon: "part", kinds: [
    { dw: "project/1", file: "<Projet>.project.dwiz", what: "le produit entier : ses clés (core/exchange_kinds.js), puis ses pièces, ses assemblages et ses cartes, un document après l'autre ; son historique et sa mémoire compris", where: "la sauvegarde, Google Drive, un coéquipier, Claude en coéquipier (tools/mate.mjs)" },
    { dw: "part/1", file: "<id>.part.dwiz", what: "une pièce : intention, interfaces, matière, procédé, matière première, paramètres, opérations, notes, apparence, gamme annotée — le langage de pièce (docs/PART_LANGUAGE.md)", where: "Pièces, Atelier, la porte « Avec l'IA », le paquet d'échange" },
    { dw: "assembly/1", file: "<id>.assembly.dwiz", what: "un assemblage : instances (pièce ou sous-assemblage, placement { t mm, r degrés }), accouplements sur les interfaces, isolation, étiquettes, photo, gamme", where: "Assemblage, la porte « Avec l'IA », le paquet d'échange" },
    { dw: "board/1", file: "<id>.board.dwiz", what: "une carte (PCBA) : fonctions, blocs, composants, nets, carte nue, règles, cuivre, carnet du Labo", where: "PCBA, le bouton « IA », le paquet d'échange, l'import KiCad" },
    { dw: "software/1", file: "<id>.software.dwiz", what: "un logiciel embarqué : CPU, période, objets (un bloc par ligne) et leurs liaisons, exigences, essais, missions, le banc", where: "Logiciel, le paquet d'échange" },
    { dw: "reqs/1", file: "exigences.dwiz", what: "les exigences du produit, toutes les colonnes de DynamiteAgile (une ligne `req` par exigence), leurs disciplines, oracles et décisions", where: "Exigences, le paquet d'échange ; vers DynamiteAgile en .csv" },
    { dw: "icd/1", file: "icd.dwiz", what: "l'ICD, l'interface avec l'OEM : une ligne `line` par valeur convenue, ses broches `pin`, ses révisions gelées", where: "Produit › ICD, le bouton « IA », le paquet d'échange" },
    { dw: "program/1", file: "programme/cadre.dwiz", what: "le cadre de programme : une ligne `line` par valeur — coût cible, volumes, procédés, normes, délai, budgets (`limit`, un nombre dans son unité) —, ses révisions gelées", where: "Produit › Programme, le bouton « IA », le paquet d'échange" },
    { dw: "sources/1", file: "programme/sources.dwiz", what: "la bibliothèque de sources du projet : une ligne `source` par document — sa référence, comment il a été lu (`how`), par qui, quand, ce qu'il couvre, son fichier cité par son nom et son SHA-256", where: "Produit › Programme › Sources, le bouton « IA », le paquet d'échange" },
    { dw: "lots/1", file: "programme/lots.dwiz", what: "les lots de travail : une ligne `lot` par lot — but, responsable, état, artéfacts, skills, tranche de l'ICD et des exigences, budgets —, ses critères `criterion` chiffrés, les jalons cochés", where: "Produit › Programme › Lots, le bouton « IA », le paquet d'échange" },
    { dw: "case/1", file: "<id>.case.dwiz", what: "les cas de charge de la Simulation d'une pièce ou d'un assemblage : appuis, efforts, sources, instruments, les autres cas gardés", where: "le paquet d'échange" },
  ] },
  { id: "round", label: "Les documents d'un aller-retour avec une IA", color: "#7c3aed", icon: "sparkle", kinds: [
    { dw: "drawing/1", file: "(JSON ou .dwiz)", what: "la feuille d'un dessin : le cartouche du projet, l'anglais des textes, les notes, la coupe, les classes de cotes, les vues de détail (core/ai_more.js)", where: "le bouton « IA » des Dessins" },
    { dw: "loadcase/1", file: "(JSON ou .dwiz)", what: "les cas de charge d'une pièce ou d'un assemblage, tels que la Simulation les confie", where: "le bouton « IA » de la Simulation" },
    { dw: "isolation/1", file: "(JSON ou .dwiz)", what: "les réglages d'isolation d'un assemblage ou d'une carte : degré de pollution, altitude, catégorie de surtension, niveaux par paire", where: "le bouton « IA » de l'Isolation" },
    { dw: EXCHANGE_FORMAT, file: "manifest.json + un .dwiz par artéfact", what: "le paquet d'échange de tout le projet : chaque artéfact source dans son fichier, le manifeste aux empreintes SHA-256 (la base du réimport en trois voies), ce qui se régénère laissé dehors (docs/ECHANGE.md)", where: "Produit › Écosystème : « Paquet d'échange », « Rapporter un paquet »" },
  ] },
];
/** The single files of the package (core/exchange_kinds.js) that are not documents of their own elsewhere. */
export const PACKAGE_KINDS = Object.entries(EXCHANGE_KINDS).filter(([k]) => !["part", "assembly", "board", "software", "reqs", "icd", "program", "sources", "lots", "case"].includes(k)).map(([k, K]) => ({ kind: k, dw: K.own || K.dw, fr: K.fr, file: `${K.dir ? `${K.dir}/` : ""}${K.file({ id: "<id>" })}.dwiz` }));

/** The conventions every file follows. */
export const CONVENTIONS = [
  { id: "units", title: "Unités", text: "Millimètres, degrés et grammes dans une pièce et un assemblage ; SI dans les calculs (CALC_UNITS) ; une carte en millimètres, ses fichiers de fabrication aussi. Les écrans convertissent pour l'affichage : un fichier ne contient jamais de pouces." },
  { id: "axes", title: "Axes", text: "Une pièce : X à droite, Y vers l'arrière, Z vers le haut. Une carte : origine au coin bas-gauche, X à droite, Y vers le haut, vue de dessus (pcba/model.js)." },
  { id: "rot-board", title: "rot — un composant d'une carte", text: "En degrés, sens antihoraire vu de dessus, multiples de 90. Un composant dessous (side: bottom) est d'abord mis en miroir autour de son axe Y local, puis tourné, puis posé à `at` (pcba/model.js). Dans un fichier de carte importé (KiCad), l'angle d'une pastille est son orientation absolue (docs/IMPORT_PCB.md)." },
  { id: "rot-iface", title: "rot — une interface", text: "La rotation du motif d'une interface autour de la normale de sa face, en degrés (cad/interfaces.js : rotateFrame)." },
  { id: "rot-asm", title: "placement — une instance d'assemblage", text: "`placement: { t: [x, y, z] (mm), r: [rx, ry, rz] (degrés) }` : le vecteur tourne d'abord autour de X, puis de Y, puis de Z (axes fixes, sens direct), puis se translate de t (cad/vec.js : matFromPlacement). Une instance accouplée prend sa place de ses accouplements ; `fixed` garde la sienne." },
  { id: "holes", title: "holes", text: "Une carte : `board.holes: [{ at: [x, y], d, plated, land, kind: mount | tooling }]` (land : 2 × d d'office). Le jumeau d'une carte : `pcb.holes: [{ at, d }]` ; un contour dessiné : `pcb.outline` (un poly) et ses découpes en `holes`. Une pièce : les trous sont des opérations (`do drill`, `do tap`, `do hole`) ou viennent de ses interfaces (`do interfaces`)." },
  { id: "blocks", title: "Où vivent les blocs", text: "Un bloc d'une carte nomme un gabarit (`template`) de la bibliothèque du métier (pcba/blocks*.js), avec ses paramètres et sa zone ; les composants que le projet ajoute vivent dans la bibliothèque du projet (`project.library`), chaque carte en garde une copie ; un bloc du logiciel est un objet d'un genre (sw/sw_objects.js). Un gabarit inconnu est refusé à l'import." },
  { id: "ids", title: "Identifiants", text: "`id` : lisible, choisi (PN-0042, RVR-PCBA, ICD-004) ; `uid` : un UUID de version 8, dérivé de l'endroit tant qu'il n'est pas écrit, gardé ensuite à travers les renommages ; `origin` : auto · ia · humain · externe:<outil> ; `locked` : ce qu'une régénération ne touche pas — d'office pour humain et externe (core/uid.js) ; `ext` : ses identifiants dans les outils d'où il vient, une clé par outil (`ext.kicad`, `ext.odb`, `ext.altium`), gardés tels quels, hors des empreintes et de la signature de revue." },
  { id: "formulas", title: "Formules et mots réservés", text: "Une valeur entre parenthèses est une formule des paramètres ; ses fonctions et constantes sont des noms réservés — min, max, abs, sqrt, floor, ceil, round, sin, cos, tan, asin, acos, atan, atan2, hypot, pow, clamp, if, pi, PI (`RESERVED` de cad/expr.js) : un paramètre ne s'appelle pas ainsi, et l'outil dit pourquoi (docs/PART_LANGUAGE.md)." },
  { id: "geomates", title: "Mates géométriques", text: "Un assemblage peut aussi placer une pièce par sa géométrie — une face, une arête, un point — dans `geomates` (une ligne `geomate` : id, kind coincident · concentric · parallel · perpendicular…), à côté de ses accouplements par interfaces ; leur forme est dans docs/JOINTS.md (« Les mates géométriques »)." },
  { id: "harness", title: "Harnais", text: "Une pièce de procédé `harness` porte son bloc `harness` : ses connecteurs (`end` : id, repère, pôles, le boîtier de l'assemblage `inst`, la carte et la référence où lire les nets), ses embranchements, ses segments (de, à, `via` : un point [x, y, z] ou un clip `{ inst }`), ses fils (« P1.2 » → « P2.1 », `awg`, couleur IEC 60757, `net`, `amps`) et ses gaines. Le chemin s'écrit en mm dans le repère de l'assemblage `asm` ; l'occurrence du harnais y reste à l'origine (`routed`). Ses opérations (`sweep`) sont réécrites de ce bloc : un fichier qui ne change que le bloc suffit (core/harness.js, docs/HARNAIS.md)." },
  { id: "marking", title: "Marquage", text: "Une pièce porte son marquage dans `marking` : une ligne `mark` par dessin posé sur une face (id, procédé `pad_print` · `screen_print` · `label` · `overlay` · `laser`, `w`, `h`, `turn`, `on` : un point `p` et la normale `n` de la face, en mm dans le repère de la pièce), son motif `art` (logo, text, image), ses légendes, ses pictogrammes et ses fenêtres claires (x, y en mm depuis le centre du marquage). Une finition du produit : il va sur le dessin (core/marking.js, docs/MARQUAGE.md)." },
  { id: "examples", title: "Exemples et confirmations", text: "Une valeur que l'outil ou une IA propose est un exemple (`sure: false`, `example`, des pointillés à l'écran) jusqu'à ce qu'une personne l'entre ou la confirme ; une réponse d'IA ne confirme jamais. Un relevé du Labo ou du HIL rig n'est jamais écrit par une IA." },
];
/** What an import does with what it is given. */
export const IMPORT_RULES = {
  accepts: ["Le .dwiz et son jumeau JSON, partout (collage, dépôt, import, réponse d'une IA) : `fromDwiz(toDwiz(x))` redonne x.", "Une clé inconnue : écrite et relue telle quelle, rangée sous « Autres données » ; dans un paquet d'échange, elle voyage en « autres ».",
    "Un fichier écrit par une version plus récente ou plus ancienne : il se lit ; ce qu'il ne connaît pas est gardé.", "Un STEP (AP203, AP214, AP242) pour une pièce faite ailleurs ; un .zip de .dwiz / .json ; un paquet d'échange entier, un dossier ou ses seuls fichiers changés avec leur manifeste.",
    "L'export .csv de DynamiteAgile, tel quel, pour les exigences."],
  refuses: ["Une pièce qui ne se valide pas (validateSpec) ; un assemblage qui nomme une pièce absente ; une carte dont un bloc n'est pas un gabarit de la bibliothèque — chacun dit pourquoi.",
    "IGES, STL, OBJ, 3MF, Parasolid et formats natifs pour une pièce : exportez-la en STEP (core/importer.js : notRead).", "Dans un paquet d'échange : un genre inconnu, un artéfact sans id ou donné deux fois, un changement d'un artéfact en lecture seule (révision gelée, revue, relevé) — dits, jamais appliqués.",
    "Une valeur qu'une réponse d'IA dit confirmée : elle revient à confirmer."],
  migrates: ["À l'ouverture d'un projet, les chargeurs du store (store.loaders) mettent un document gardé par une version plus ancienne à ce qu'une plus récente attend : la variante en cours suit son arbre, une carte reçoit la copie des composants de la bibliothèque du projet.",
    "Les uid manquants sont dérivés de l'endroit où l'élément se trouve : un ancien .dwiz se lit sans changement ; ils sont écrits au premier paquet d'échange.",
    "Un relevé du banc HIL dont l'en-tête a changé se relit sous son ancien nom (pcba/hil_runs.js) ; une copie gardée d'une démonstration reçoit, aperçu d'abord, les points que la démonstration a gagnés (core/history_demo.js)."],
};
/** The reserved names : kinds to come, never written today. */
export const RESERVED = RESERVED_KINDS.map((k) => ({ kind: k.kind, fr: k.fr, text: k.text }));
