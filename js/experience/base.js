/* DynamiteOrbit.ai — the BASE MEMORY that comes with the platform (JP, 6 décembre 2026 : « Sûrement que la première installation de la plateforme
   viendrait avec une mémoire de base » ; par menu : « Français seulement »). Generic lessons, public, in FRENCH (one language, like the memory of a
   project : the AI reads them as they are). Each says its domain (a skill), where it is filed (core/lesson_bits.js LESSON_TO), its context, what
   happened, what one does now, the fictitious example that showed it, and how it was read (the words of core/methods.js METHOD_HOW) with its source.
   READ-ONLY, like the rules of the industry : a project puts one Off or bonifies it (a lesson of its own that replaces it), never rewrites it.
   No user's project here : the examples are the fictitious ones of the platform (the Rover first) — tests/node/no_project_anywhere.test.mjs.
   A new lesson of the base : its id (XP-…, never reused), its domain, its source and how it was read ; a lesson already a check of the tool says
   the version that made it one (`check`). */

const ROVER = "le Rover (exemple fictif de la plateforme), lot WP-01, itérations 1 à 3 du plateau électronique — 6 décembre 2026";
const L = (id, domain, to, context, happened, now, src = {}) => ({ id, domain, to, context, happened, now, example: src.example === undefined ? ROVER : src.example, how: src.how || "own", source: src.source || "Constat sur l'exemple fictif de la plateforme.", ...(src.check ? { check: src.check } : {}) });

export const BASE_WHEN = "2026-12-06";
export const BASE_LESSONS = [
  L("XP-001", "wire-harness", "skill", "Une carte vissée sous un couvercle, ses composants vers le bas, au-dessus d'un module relié par un harnais.",
    "Le jour sous la carte décidait si le harnais passait : 4,3 mm de jour pour un toron de 3,8 mm — impossible à courber.",
    "Vérifier le jour avant de figer les hauteurs : un toron de diamètre D demande un rayon R ≥ 3 D, et un demi-tour demande 2 R de jour.",
    { how: "read", source: "NASA-STD-8739.4A, tableau 7-1 (rayon de courbure minimal 3 × le diamètre d'un harnais AWG 10 et plus fins), lu — core/harness_data.js ; le constat sur l'exemple fictif." }),
  L("XP-002", "wire-harness", "skill", "Un toron qui sort d'un presse-étoupe vers des modules posés près de la paroi.",
    "Le premier coude tombait dans l'ombre d'un module, avant que le toron ait quitté l'axe du presse-étoupe.",
    "Prévoir 2 R de chemin droit à la sortie d'un presse-étoupe avant le premier obstacle, et faire passer les torons hors de l'ombre des modules.",
    { how: "usual", source: "Usage du câblage (sortie dans l'axe, sans contrainte sur le presse-étoupe) ; le constat sur l'exemple fictif." }),
  L("XP-003", "assembly", "skill", "Un capteur de courant (un shunt) posé dans un jour étroit sous un moteur.",
    "Le jour (5 mm) était plus petit que le rayon de courbure de ses fils : le capteur n'avait aucune sortie de fil.",
    "Avant de poser un capteur dans un jour, vérifier que ses fils en sortent : le jour doit dépasser le rayon de courbure de ses fils."),
  L("XP-004", "assembly", "skill", "Une carte qui part avec son couvercle quand on ouvre le boîtier.",
    "Chaque harnais de la carte devait suivre le couvercle ouvert — ou être débranché avant d'ouvrir ; rien ne le disait.",
    "Décider tôt, pour chaque harnais d'une carte qui part avec un couvercle : une boucle de service assez longue pour ouvrir, ou un débranchement avant d'ouvrir (et l'accès pour le faire)."),
  L("XP-005", "assembly", "skill", "Un motif de vis symétrique sur une pièce qui ne l'est pas.",
    "La pièce se montait tournée d'un demi-tour sans que rien ne l'empêche.",
    "Détromper un motif de vis quand la pièce n'est pas symétrique : un trou décalé, une goupille, ou un motif non symétrique.",
    { how: "usual", source: "Usage du DFA (poka-yoke : une pièce ne se monte que d'une façon) ; le constat sur l'exemple fictif." }),
  L("XP-006", "pcba-circuit", "skill", "Les témoins lumineux d'un produit, avec une étiquette transparente qui dit leur sens (on, off, error, standby).",
    "Une DEL « OFF » ne peut pas s'allumer quand rien n'est alimenté : l'étiquette promettait un état que le circuit ne peut pas montrer.",
    "Nommer un témoin par ce qu'il dit quand il est allumé ; un état « éteint » se lit à l'absence de lumière, pas à un témoin."),
  L("XP-007", "assembly", "skill", "Un boîtier fermé, tenu à une exigence d'étanchéité (IPX4).",
    "Un évent sans membrane laissait passer l'eau : l'étanchéité tenait partout sauf par une ouverture oubliée.",
    "Donner à chaque ouverture d'un boîtier fermé son étanchéité (joint, presse-étoupe, membrane) ; un évent reçoit une membrane ePTFE.",
    { how: "usual", source: "Usage de la conception des boîtiers étanches (évent à membrane microporeuse) ; le constat sur l'exemple fictif." }),
  L("XP-008", "co-design", "skill", "Une carte déjà placée et routée, puis un nouveau placement demandé par une itération.",
    "Le placement neuf a dégradé une carte routée ; la retouche de l'ancienne l'a gardée.",
    "Itérer sans rien perdre : ne changer que ce que le concept demande, retoucher plutôt que tout replacer, et garder l'état d'avant en point d'historique."),
  L("XP-009", "requirements", "skill", "L'enveloppe d'un produit donnée dans une ICD avec l'OEM.",
    "Sans repère ni origine, un capteur qui dépasse rendait la cote ambiguë : dedans ou dehors de l'enveloppe ?",
    "Une enveloppe d'ICD dit son repère et son origine, et ce qui a le droit d'en dépasser."),
  L("XP-010", "requirements", "skill", "Une exigence de service qui nomme un outil (« un seul tournevis »).",
    "La visserie réelle demandait des clés de 2 et 2,5 mm et des écrous : l'exigence n'était pas tenue, et rien ne le voyait.",
    "Une exigence qui nomme un outil se vérifie contre la visserie réelle de l'assemblage (têtes, tailles, écrous) à chaque itération."),
  L("XP-011", "assembly", "library", "Un module du commerce acheté, ses connecteurs déclarés dans la bibliothèque pour le relier par un harnais.",
    "Les connecteurs déclarés l'avaient été de mémoire : série, pôles et position à reprendre.",
    "Les connecteurs déclarés sur un module acheté sont des exemples jusqu'à la lecture de sa fiche ; la fiche lue, la bibliothèque les porte et le dit."),
  /* Already checks of the tool : the lesson stays, filed « Vérification de l'outil », with the version that made it one. */
  L("XP-101", "pcba-layout", "check", "Le jumeau mécanique d'une carte, son motif de fixation détrompé.",
    "Le motif sortait en miroir : il était écrit dans le repère de la face du dessus.",
    "Le motif de fixation du jumeau d'une carte s'écrit dans le repère de sa face −Z (v = −Y) — l'outil le fait, et remet un jumeau écrit avant.", { check: "v0.332.0 (v0.334.0 : un jumeau d'avant remis à l'ouverture)" }),
  L("XP-102", "assembly", "check", "Un joint vissé entre deux motifs de trous, l'un miroité par l'accouplement.",
    "Les motifs se comparaient tels qu'écrits, pas là où les trous tombent : un motif détrompé se posait faux.",
    "Un joint vissé compare ses motifs là où les trous tombent et pose la pièce à la rotation qui les fait coïncider ; aucune : le joint est dit rompu.", { check: "v0.334.0" }),
  L("XP-103", "mech-parts", "check", "Une façade imprimée faite pièce à part, posée sur une face d'un boîtier.",
    "La pièce qui portait le marquage ne disait pas où la façade se pose : elle tombait n'importe où dans l'assemblage.",
    "Une façade faite pièce donne à la pièce qui la porte sa face d'accueil (même clé), dans la même étape : l'assemblage l'accouple sur son marquage.", { check: "v0.336.0" }),
  L("XP-104", "pcba-circuit", "check", "Un paramètre d'un bloc de carte laissé vide.",
    "Le bloc retombait en silence sur sa valeur d'office : on croyait avoir dit « aucun », l'outil posait trois nets.",
    "Un paramètre laissé vide qui retombe sur sa valeur d'office est dit au bloc et au guide.", { check: "v0.331.0, v0.336.0" }),
  L("XP-105", "pcba-assembly", "check", "Un composant traversant (une barrette, une embase) placé par l'outil.",
    "Ses pastilles percées n'occupaient qu'une face : un composant de l'autre face pouvait tomber dessous.",
    "Une pièce traversante tient les deux faces de la carte au placement.", { check: "v0.333.0" }),
  L("XP-106", "wire-harness", "check", "Un harnais dont un bout arrive sur une carte rangée dans un sous-assemblage.",
    "Le boîtier accouplé à travers un niveau d'assemblage n'était pas lu comme branché.",
    "Un harnais se lit à travers les niveaux de son assemblage : un boîtier accouplé dans un sous-assemblage est branché.", { check: "v0.338.0" }),
  L("XP-107", "wire-harness", "check", "Un bout de harnais posé sur un bornier à vis.",
    "La nomenclature cherchait un boîtier et des contacts à sertir qui n'existent pas sur un bornier.",
    "Un bout sur bornier à vis prend un embout de câblage isolé par fil (sa section, sa longueur dénudée), ni boîtier ni contact.", { check: "v0.339.0" }),
];
