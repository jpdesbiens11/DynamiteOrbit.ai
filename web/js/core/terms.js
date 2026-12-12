/* DynamiteOrbit.ai — the glossary : the technical terms of the platform, as the trade says them — in English — with their
   French equivalent. The screens show the English term (`label` in each vocabulary table) ; the French one (`fr`) lives
   here, for whoever learned the trade in French. Pure : it gathers the tables, and adds the words of the mold, which belong
   to no table. A new brick that brings terms brings them with both names. */

import { PROCESSES, MATERIALS } from "../cad/materials.js";
import { INTERFACE_TYPES, ADHESIVES } from "../cad/interfaces.js";
import { WELD_PROCESSES, PLATINGS, CONTACT_FORMS, CONTACT_BASES } from "../cad/interfaces_elec.js";
import { STOCK_FORMS } from "../cad/stock.js";
import { SHOP_VERBS } from "../cad/shop.js";
import { AM_PROCESSES, LASER_FAMILIES } from "../cad/special_processes.js";
import { GATES } from "./mold_plan.js";
import { ENDS } from "./flex_tree.js";
import { INSULATIONS } from "./busbar.js";
import { LABEL_KINDS } from "./labels.js";
import { FINISHES } from "./render_looks.js";
import { PATTERNS, SHEENS } from "./look_patterns.js";
import { LIGHT_KINDS, LIGHT_SETUPS } from "./photo_lights.js";
import { NATURES, INSTRUMENTS } from "../pcba/lab_bench.js";
import { BATTERY_TERMS, HOUSE_WORDS } from "./battery_terms.js";
import { MODEL_WORDS } from "../cad/connector_series.js";
import { DETAIL_WORDS, MATING_WORDS } from "../cad/connector_mating.js";
import { RULE_TITLES } from "../analysis/dfx_titles.js";
import { MODELS } from "../analysis/physics/index.js";
import { SENSOR_KINDS, ROSETTE } from "../analysis/fea/sensors.js";
import { PALETTES } from "../analysis/fea/palette.js";
import { NATURES as PART_NATURES } from "./shop_levels.js";
import { KINDS as SW_KINDS } from "../sw/sw_objects.js";
import { FAB_TOOLS } from "./fab_path.js";
import { STEP_WORDS } from "./step_interfaces.js";
import { GEO_KINDS, ALIGN } from "./geo_mates.js";
import { MECH_FAMILIES } from "../cad/mech_parts.js";
import { STORE_AISLES } from "../cad/mech_parts_store.js";
import { WOOD_TERMS } from "../cad/wood.js";
import { STOCK_TERMS } from "../cad/wood_stock.js";
import { FINISH_TERMS } from "../cad/wood_finish.js";
import { HARDWOOD_TERMS } from "./wood_hardwood.js";
import { DRIVE_KINDS } from "../cad/interfaces.js";
import { RELATION_KINDS, TORQUE_MEANS } from "./drive_chain.js";
import { LCA_TERMS, STAGES as LCA_STAGES } from "./lca.js";
import { FIELD } from "../pcba/lab_field.js";
import { ECAD_TERMS } from "../pcba/ecad.js";
import { MEM_TERMS } from "./memory.js";
import { LESSON_TERMS } from "./lessons.js";
import { ICD_KINDS } from "./icd.js";
import { PROGRAM_KINDS } from "./program.js";
import { SOURCE_KINDS } from "./project_sources.js";
import { LOT_STATES } from "./lots.js";import { MARK_PROCESSES, MARK_ICONS, WINDOW_TINTS } from "./marking.js";


export const TERM_GROUPS = [
  { id: "process", label: "Procédés", hint: "comment la pièce se fabrique", icon: "cast", color: "#ee8a32" },
  { id: "mold", label: "Mold : moulage et fonderie", hint: "le moule, ce qui y entre, ce qu'il laisse", icon: "cast", color: "#e5484d" },
  { id: "operation", label: "Opérations et formes", hint: "les verbes de l'atelier, les formes d'une pièce", icon: "mill", color: "#3d86e6" },
  { id: "stock", label: "Matière première", hint: "ce que l'on prend sur l'étagère", icon: "plate", color: "#8a7df0" },
  { id: "interface", label: "Interfaces et assemblage", hint: "ce qui tient, positionne et relie", icon: "interface", color: "#25ad9f" },
  { id: "electrical", label: "Électrique", hint: "revêtements, contacts, capteurs, isolants", icon: "chip", color: "#46b97c" },
  { id: "finish", label: "Finitions et marquage", hint: "l'aspect, les étiquettes", icon: "palette", color: "#b45309" },
  { id: "analysis", label: "Calculs et simulation", hint: "le nom de chaque modèle de calcul, les instruments de la simulation", icon: "ruler", color: "#2563eb" },
  { id: "rules", label: "Règles DFx, DFA et carte", hint: "ce que chaque règle vérifie", icon: "interface", color: "#64748b" },
  { id: "environment", label: "Environnement et cycle de vie", hint: "l'analyse du cycle de vie, ses étapes, ses tags (DFE)", icon: "leaf", color: "#16a34a" },
  { id: "project", label: "Projet et mémoire", hint: "la mémoire d'un projet : la file de travail, les décisions, le mini-scrum", icon: "notebook", color: "#0f766e" },
];
/* the words of the mold : [English, French, what it is] */
const MOLD_TERMS = [
  ["Mold / die", "moule", "l'outillage qui donne sa forme à la pièce ; « die » pour le métal sous pression"], ["Cavity", "empreinte", "la moitié fixe du moule : elle forme l'extérieur de la pièce"], ["Core", "noyau", "la moitié mobile, ou une pièce rapportée : elle forme l'intérieur, un creux"],
  ["Core pin", "broche de noyau", "une tige du moule qui forme un trou"], ["Parting line", "plan de joint (ligne de joint)", "où les deux moitiés du moule se rencontrent ; il laisse une ligne sur la pièce"], ["Pull", "sens de démoulage", "la direction dans laquelle le moule s'ouvre et la pièce sort"],
  ["Draft", "dépouille", "l'angle donné aux parois pour que la pièce sorte du moule"], ["Undercut", "contre-dépouille", "une forme qui empêche la pièce de sortir dans le pull"], ["Slide", "tiroir", "une partie du moule qui recule de côté pour libérer une forme latérale"],
  ["Lifter", "éjecteur incliné (cale montante)", "il démoule une contre-dépouille intérieure, un crochet"], ["Ejector pin", "éjecteur", "la tige qui pousse la pièce hors du moule ; elle laisse une pastille ronde"], ["Gate", "seuil d'injection ; attaque de coulée", "le point par où la matière entre dans l'empreinte"],
  ["Sprue", "carotte ; descente de coulée", "le canal par où la matière arrive de la buse ou du bassin"], ["Runner", "canal d'alimentation", "le canal qui mène la matière du sprue au gate"], ["Ingate", "attaque de coulée", "l'entrée du métal dans l'empreinte, en fonderie"],
  ["Riser", "masselotte", "une réserve de métal liquide qui nourrit la pièce pendant son retrait"], ["Riser tube (stalk)", "tube de remontée", "en low pressure, le tube par où le métal monte du four dans le moule"], ["Overflow", "talon de lavage", "en die casting, une poche qui reçoit l'air et le premier métal, froid"],
  ["Vent", "évent", "un passage fin par où l'air sort de l'empreinte"], ["Cope / drag", "châssis du dessus / du dessous", "les deux moitiés d'un moule en sable"], ["Pattern", "modèle de fonderie", "la forme autour de laquelle on serre le sable"],
  ["Flash", "bavure", "la matière qui s'échappe au plan de joint"], ["Sink mark", "retassure", "un creux en surface, en face d'une masse"], ["Shrinkage porosity", "porosité de retrait", "les vides laissés au cœur d'une masse qui fige en dernier"],
  ["Gate vestige", "trace du seuil", "ce qui reste du gate sur la pièce"], ["Witness mark", "trace de moule (témoin)", "toute marque que le moule laisse sur la pièce"], ["Trim die", "outil de détourage", "la presse qui cisaille le runner, l'ingate et les overflows d'une pièce en die casting"],
  ["Buffing", "ponçage, polissage", "la reprise qui efface une trace : gate, riser"], ["Machining allowance", "surépaisseur d'usinage", "la matière laissée sur une face reprise après coulée"], ["Open / close mold", "moule à deux moitiés", "un moule sans slide ni lifter"],
];
const GATE_FR = { pin: "seuil capillaire ; buse chaude", edge: "seuil latéral", sub: "seuil sous-marin (en tunnel)", sprue: "seuil direct (carotte)", valve: "buse à obturateur", ingate: "attaque de coulée, canal et talons de lavage", stalk: "attaque par le bas (tube de remontée)", gravity: "descente de coulée, canal et attaque" };
const FEATURES = [["Box", "bloc"], ["Cylinder", "cylindre"], ["Coil (helical tube)", "serpentin (tube en hélice)"], ["Extrude", "extrusion de profil"], ["Revolve", "révolution"], ["Hole", "trou"], ["Pocket", "poche"], ["Pad", "bossage plat"], ["Slot", "rainure"], ["Boss", "bossage cylindrique"],
  ["Arch (spring blade)", "lame en pont"], ["Shell", "coque"], ["Fillet", "congé"], ["Chamfer", "chanfrein"], ["Rib", "nervure"], ["Gusset", "gousset"], ["Standoff", "colonnette"], ["Bend", "pli"], ["Flange", "bord plié"], ["Flat pattern", "développé à plat"], ["Bend relief", "dégagement d'angle"]];

/* the words of the electronics lab : what one reads on an instrument, what a test sheet asks for */
const LAB_TERMS = [["Frozen revision", "révision gelée", "son contenu est figé sous un numéro ; elle attend sa revue"], ["Released revision", "révision libérée", "revue et approuvée par quelqu'un d'autre que son auteur : l'état final"], ["Design review", "revue de conception", "ce qui libère une révision gelée, ou la refuse"], ["Approver", "approbateur", "celui qui décide à la revue — jamais l'auteur de la révision"],
  ["Transceiver", "émetteur-récepteur", "le circuit qui traduit les niveaux logiques en niveaux du bus, et l'inverse"], ["Half-duplex", "demi-duplex (à l'alternat)", "une seule paire : un seul nœud émet à la fois"], ["Driver enable (DE)", "validation de l'émetteur", "la broche par laquelle le logiciel prend le bus RS-485"],
  ["Termination", "terminaison", "la résistance posée à chaque bout d'un câble, égale à son impédance"], ["Failsafe biasing", "polarisation du bus au repos", "deux résistances qui écartent A et B quand personne n'émet"], ["Stub", "dérivation", "le bout de ligne entre le câble et un émetteur-récepteur"], ["Unit load (UL)", "charge unitaire", "ce qu'un récepteur RS-485 prend au bus : environ 12 kΩ"],
  ["Twisted pair", "paire torsadée", "les deux fils A et B, tordus ensemble"], ["Turnaround", "retournement", "le moment où un nœud rend le bus et où un autre le prend"], ["Hardware / software interface", "interface matériel / logiciel", "où une carte et son logiciel se touchent : broches, noms, temps"], ["Cyclic redundancy check (CRC)", "contrôle de redondance cyclique", "les deux octets qui disent si une trame est arrivée entière"],
  ["Functional test plan", "plan de test fonctionnel", "les essais d'une carte à sa réception, fiche par fiche"], ["Bench", "banc d'essai", "le poste : alimentation, générateur, oscilloscope"], ["Current limit", "limite de courant", "le réglage de l'alimentation de laboratoire qui protège la carte"],
  ["Probe (×10)", "sonde (×10)", "la sonde atténuée de l'oscilloscope"], ["Ground spring", "ressort de masse", "la masse courte d'une sonde, pour lire une ondulation"], ["Time base", "base de temps", "le temps par division de l'oscilloscope"], ["AC coupling", "couplage AC", "l'oscilloscope ne garde que ce qui varie"],
  ["Ripple", "ondulation", "ce qui reste du découpage sur une tension continue"], ["Switching node", "nœud de commutation", "le point d'un régulateur à découpage qui bascule entre l'entrée et la masse"], ["Duty cycle", "rapport cyclique", "la part du temps où l'interrupteur est fermé"], ["Dropout", "chute minimale", "ce qu'un régulateur linéaire perd au moins entre son entrée et sa sortie"],
  ["Load step", "échelon de charge", "un courant demandé d'un coup, pour voir la sortie se reprendre"], ["Soft start", "démarrage progressif", "la sortie d'un régulateur monte doucement"], ["Transfer function", "fonction de transfert", "la sortie divisée par l'entrée, selon la fréquence"], ["Bode plot", "diagramme de Bode", "gain et phase selon la fréquence"],
  ["Cut-off frequency", "fréquence de coupure", "là où le gain a perdu 3 dB"], ["Rise time", "temps de montée", "de 10 % à 90 % d'un front"], ["Hysteresis", "hystérésis", "l'écart entre le seuil à la montée et le seuil à la descente"], ["Debounce", "anti-rebond", "ce qui fait d'un contact qui rebondit un seul front"], ["Dead time", "temps mort", "l'instant où les deux interrupteurs d'un demi-pont sont ouverts"],
  ["Pull-up", "résistance de rappel", "ce qui tient une ligne à l'état haut quand personne ne la tire"], ["Acknowledge (ACK)", "acquittement", "le bit par lequel un composant I²C répond"], ["Dominant / recessive", "dominant / récessif", "les deux états d'un bus CAN ou LIN"], ["Flyback diode", "diode de roue libre", "ce qui laisse le courant d'une bobine s'éteindre"],
  /* Électronique 7, the HIL rig (pcba/hil_rig.js) */
  ["HIL rig", "banc HIL matériel", "le banc où la vraie carte, avec son vrai microcontrôleur, est menée par des instruments qui jouent le reste du système"], ["Device under test (DUT)", "objet sous essai", "les cartes posées sur le rig"],
  ["Fault insertion unit (FIU)", "unité d'insertion de fautes", "des relais en série sur les fils : ils coupent, mettent à la masse, collent un contact — sur commande"], ["Restbus simulation", "simulation du reste du bus", "le rig joue les nœuds du bus qui ne sont pas sur le banc"],
  ["Real-time target", "cible temps réel", "l'ordinateur du rig qui fait tourner le modèle du module au rythme du vrai temps"], ["Test vectors", "vecteurs d'essai", "la suite datée de ce que chaque instrument du rig doit faire, mission par mission"],
  ["Shunt emulator", "émulateur de shunt", "une source de millivolts flottante : ce que le courant donnerait sur le shunt"], ["Cell simulator", "simulateur de cellules", "une source de tension par cell block, chaque canal isolé des autres"],
  ["Coil load", "charge de bobine", "une charge qui tire le courant d'une bobine de contactor et dit quand la carte la commande"], ["Squib emulator", "émulateur d'amorce", "la résistance d'une amorce de pyrofusible, qui mesure l'impulsion de tir"],
  ["Debug probe", "sonde de débogage", "elle charge le programme et lit ses variables pendant qu'il tourne"], ["Formal run", "campagne formelle", "la même suite d'essais, jouée sur le matériel final, pour le crédit des essais"],
  /* the rig and the board of a small vehicle (the Rover, v0.284.0) */
  ["Battery emulator", "émulateur de batterie", "une alimentation programmable à la place de la batterie d'un véhicule"], ["PWM capture", "lecture d'impulsions", "elle mesure la largeur des impulsions qu'une carte envoie à un servo ou à un ESC"],
  ["Encoder emulator", "émulateur de codeur", "deux voies en quadrature et un index, à la fréquence que demande le modèle"], ["Analog voltage source", "source de tension analogique", "une tension programmable à la place d'un capteur"],
  ["Contact relay", "relais de contact", "un relais du rig à la place d'un contact du système"], ["UART interface (host emulation)", "liaison série du rig", "le rig joue l'ordinateur qui donne les consignes"],
  ["Battery eliminator circuit (BEC)", "régulateur intégré à l'ESC", "le régulateur d'un ESC de modélisme : il alimente le récepteur et les servos"], ["Quadrature encoder interface (QEI)", "interface de codeur en quadrature", "la minuterie qui compte les fronts de deux voies décalées d'un quart de période, et en tire le sens"],
  ["Dry contact", "contact sec", "un contact sans tension à lui : la carte fournit le courant qui le traverse"], ["Failsafe", "repli sûr", "ce qu'un appareil fait quand sa commande disparaît — un ESC arrête le moteur"],
  /* the software of a small vehicle and its bench (the Rover, v0.285.0) */
  ["Vehicle speed control", "régulation de vitesse d'un véhicule", "la consigne tenue sous un plafond, plus bas près d'un obstacle, nulle dans la zone d'arrêt, et le frein"], ["Slow zone", "zone lente", "la distance d'obstacle sous laquelle la vitesse permise baisse"],
  ["Drag brake", "frein de traînée", "ce qu'un ESC fait au neutre : le moteur freine le véhicule au lieu de le laisser rouler"], ["Coast-down", "roue libre", "le véhicule qui ralentit seul, son moteur sans alimentation"],
  ["Heartbeat", "battement de cœur", "la trame qu'un ordinateur envoie sans cesse pour dire qu'il est là ; quand elle se tait, la liaison est perdue"], ["Low-voltage cut-off", "coupure basse tension", "l'arrêt du véhicule quand sa batterie descend sous la tension qui la protège"],
  ["Bicycle model", "modèle bicyclette", "le véhicule réduit à une roue avant qui braque et une roue arrière : le cap tourne de la vitesse sur l'empattement fois la tangente du braquage"], ["Encoder plausibility", "vraisemblance du codeur", "la traction pousse mais la roue ne dit rien : le codeur est en panne"],
  /* v0.286.0 : brake, then cut ; the frames of the onboard computer ; going around an obstacle */
  ["Stop category 1", "arrêt de catégorie 1", "un arrêt commandé, les actionneurs encore alimentés pour s'arrêter, puis l'alimentation retirée (IEC 60204-1, non lue)"], ["Delay-off timer", "temporisation à la retombée", "ce qui tient une sortie encore un moment après que son ordre a disparu : ici, la bobine du relais de l'ESC"],
  ["Wetting current", "courant de mouillage", "le petit courant qui traverse un contact fermé pour le garder propre"], ["Cyclic redundancy check (CRC)", "contrôle de redondance cyclique", "deux octets calculés sur la trame : un octet changé en route et ils ne correspondent plus"],
  ["Frozen heartbeat", "battement de cœur figé", "des trames arrivent encore, mais leur compteur ne bouge plus : l'ordinateur qui les envoie est figé"], ["Yaw rate", "taux de lacet", "la vitesse à laquelle le cap tourne, en degrés par seconde — ce que lit un gyromètre"],
  ["Inertial measurement unit (IMU)", "centrale inertielle", "un gyromètre et un accéléromètre dans un même boîtier, lus par un bus"], ["Obstacle avoidance", "contournement d'obstacle", "passer à côté d'un obstacle et reprendre son cap"],
  ["Kinematic bicycle model", "modèle bicyclette cinématique", "le véhicule dans le plan, sans glissement des pneus : il va où ses roues l'emmènent"], ["Field of view (beam)", "faisceau du capteur", "le cône dans lequel un capteur de distance voit ; hors du cône, un obstacle n'est pas vu"]];

/* the words of the instruments of the simulation and of its infrared view : [English, French, what it is] */
const FEA_TERMS = [["Uniaxial", "uniaxiale", "une jauge à une grille : une seule direction"], ["Microstrain (µε)", "microdéformation (µm/m)", "un millionième : un micromètre par mètre"], ["Infrared (IR)", "infrarouge (IR)", "un résultat thermique lu comme l'image d'une caméra thermique"],
  ["Hot spot / cold spot", "point chaud / point froid", "le maximum et le minimum, marqués dans la vue infrarouge"]];

/** The tables a term comes from : every entry carries `label` (English) and `fr`. For the tests, and for the next brick. */
export const TERM_TABLES = { FAB_TOOLS, SW_KINDS, BATTERY_TERMS, MODEL_WORDS, PROCESSES, INTERFACE_TYPES, ADHESIVES, WELD_PROCESSES, PLATINGS, CONTACT_FORMS, CONTACT_BASES, STOCK_FORMS, SHOP_VERBS, AM_PROCESSES, LASER_FAMILIES, ENDS, INSULATIONS, LABEL_KINDS, FINISHES };

/* the words of the skills (core/skills.js) : [English, French, what it is] */
const SKILL_TERMS = [["Skill", "livre de règles d'un métier (pour un agent IA)", "les règles qu'une IA suit pour concevoir un genre d'artéfact, avec leurs sources ; s'exporte en SKILL.md"],
  ["House rule", "règle maison", "une règle que l'équipe ajoute à un skill, d'après son expérience : elle l'emporte sur celles de l'industrie"],
  ["Bonify (a rule)", "bonifier une règle", "écrire sa version d'une règle de l'industrie : la règle maison la remplace, l'originale reste, à Off"],
  ["MUST · SHOULD · TIP", "obligatoire · bonne pratique · conseil", "le niveau d'une règle d'un skill"], ["SKILL.md", "fichier d'un skill d'agent", "l'en-tête qu'un agent charge (name, description), puis les règles"]];
/* the words of a wire harness (core/harness.js) : what the harness makers and the routing modules of the modelers say */
const HARNESS_TERMS = [["Wire harness", "harnais de fils", "des fils toronnés entre des connecteurs : une pièce à part entière, son numéro, son plan"], ["Header", "embase", "le connecteur à broches mâles soudé sur la carte"], ["Receptacle housing", "boîtier de câble", "le boîtier du harnais, ses contacts femelles sertis sur les fils, enfiché sur l'embase"],
  ["Wire ferrule", "embout de câblage", "le tube serti sur un fil qui va dans un bornier à vis"], ["Mated", "branché", "le boîtier enfiché sur son connecteur, accouplé dans l'assemblage"], ["Unmating access", "accès pour débrancher", "la place pour saisir le boîtier et le retirer dans l'axe du connecteur"], ["Formboard", "plan à plat du harnais", "le harnais étalé sur la planche où il se fabrique, chaque branche à sa vraie longueur"],
  ["Wire list (from-to)", "liste des fils", "chaque fil d'une broche à une autre, sa section, sa couleur, son net, sa longueur"], ["Breakout", "embranchement", "là où une branche quitte le toron"], ["Bundle", "toron", "les fils d'un segment, liés ensemble"],
  ["Service loop", "réserve de fil", "la longueur laissée à chaque bout pour débrancher et resertir"], ["Crimp contact", "contact à sertir", "le contact serti sur le bout d'un fil, enfoncé dans son boîtier"], ["Splice", "épissure", "la jonction de deux fils, hors d'un contact"],
  ["Cable tie", "collier de serrage", "il tient le toron ; espacé selon son diamètre"], ["Cable clamp (P-clip)", "collier de fixation en P", "il tient le toron sur la structure"], ["Cable tie mount", "embase de collier", "vissée ou collée sur la structure, le collier y passe"],
  ["Braided sleeve", "gaine tressée", "elle protège le toron de l'abrasion"], ["Heat-shrink tubing", "gaine thermorétractable", "rétractée sur une sortie, un embranchement, une épissure"], ["Strain relief", "soulagement de traction", "ce qui empêche le fil de tirer sur son contact"],
  ["AWG (American wire gauge)", "calibre américain des fils", "plus le nombre est grand, plus le fil est fin"], ["Ampacity", "intensité admissible", "le courant qu'un fil porte sans trop chauffer"], ["Sweep", "balayage", "un profil promené le long d'une ligne : un toron, un tube"], ["Circular pattern", "motif circulaire", "des formes répétées autour d'un axe"]];
/** The glossary : [{ group, en, fr, note }], in the order of the groups, then of the alphabet. */
export function glossary() {
  const rows = [], add = (group, en, fr, note = "") => { if (en && fr && !rows.some((r) => r.group === group && r.en.toLowerCase() === String(en).toLowerCase())) rows.push({ group, en: String(en), fr: String(fr), note }); };
  const all = (group, table, note) => { for (const v of Object.values(table)) add(group, v.label, v.fr, typeof note === "function" ? note(v) : note || ""); };
  all("process", PROCESSES); all("process", AM_PROCESSES, "impression 3D"); add("process", "Sheet metal bending", "tôlerie pliée", "laser, puis presse plieuse"); add("process", "Press brake", "presse plieuse"); add("process", "Heat treatment", "traitement thermique");
  all("process", PART_NATURES.filter((n) => n.key !== "other"), "nature de pièce : un groupe de l'Atelier");
  for (const [en, fr, note] of MOLD_TERMS) add("mold", en, fr, note);
  for (const [k, g] of Object.entries(GATES)) add("mold", g.label, GATE_FR[k], "type de gate");
  all("operation", SHOP_VERBS, "verbe d'atelier"); for (const [en, fr] of FEATURES) add("operation", en, fr, "forme");
  all("operation", FAB_TOOLS, "outil d'un parcours, atelier de fab"); add("operation", "Tool path", "parcours d'outil", "les positions du bout de l'outil, dans le repère de la pièce"); add("operation", "Canned cycle (G81–G85)", "cycle de perçage", "au-dessus du trou, plongée au plan R, travail jusqu'à Z, retour"); add("operation", "Rapid move (G0)", "déplacement rapide", "hors de la matière"); add("operation", "Feed move (G1)", "déplacement de travail", "l'outil coupe"); add("operation", "Live tooling", "outil motorisé", "un outil qui tourne sur un tour : perçage radial, méplat");
  all("stock", STOCK_FORMS); all("stock", LASER_FAMILIES, "matière en feuille, au laser");
  all("stock", STORE_AISLES, "rayon des Magasins du Bricoleur : le genre de commerce, jamais un magasin");
  for (const w of STEP_WORDS) add("interface", w.label, w.fr, w.note);      // a part made elsewhere, read from its file
  all("interface", MECH_FAMILIES, (v) => `pièce du commerce${v.std ? ` — ${v.std}` : ""}`); all("interface", GEO_KINDS, "mate géométrique"); all("interface", DRIVE_KINDS, "sortie d'une pièce qui entraîne (Drive coupling)"); all("interface", RELATION_KINDS, "relation de la chaîne cinématique : lie les tours de deux pièces, ne place rien"); all("interface", TORQUE_MEANS, "ce qui fait qu'un ajustement tient le couple"); all("interface", ALIGN, "sens d'un mate"); add("interface", "Degree of freedom (DOF)", "degré de liberté", "ce qu'un mate laisse à une pièce : un tour autour d'un axe, un glissement le long d'une direction");      // the geometric mates (core/geo_mates.js)
  all("interface", INTERFACE_TYPES, "type d'interface"); all("interface", ADHESIVES, "colle"); all("interface", WELD_PROCESSES, "soudage"); add("interface", "Mate", "accouplement"); add("interface", "Dowel pin", "goupille de positionnement"); add("interface", "Heat-set insert", "insert posé à chaud"); add("interface", "Clearance hole", "trou de passage"); add("interface", "Tapped hole", "trou taraudé"); add("interface", "Counterbore", "lamage"); add("interface", "Countersink", "fraisure"); add("interface", "Slip fit / press fit", "ajustement glissant / serré");
  add("interface", "Cable gland", "presse-étoupe", "le passage étanche d'un câble à travers une paroi"); add("interface", "Light pipe", "guide de lumière", "conduit la lumière d'une DEL de la carte à travers le boîtier"); add("interface", "Spacer (hex standoff)", "entretoise hexagonale", "tient une carte au-dessus d'une autre, vissée des deux bouts");      // the Rover v2 (v0.287.0)
  all("electrical", MODEL_WORDS, "modèle de connecteur"); all("electrical", DETAIL_WORDS, "détail d'un connecteur, dessiné d'usage"); all("electrical", MATING_WORDS, "boîtier d'en face d'une embase"); all("electrical", PLATINGS, "revêtement"); all("electrical", CONTACT_FORMS, "forme de contact"); all("electrical", CONTACT_BASES, "matière de contact"); all("electrical", ENDS, "circuit flexible"); all("electrical", INSULATIONS, "isolant de busbar");
  all("electrical", NATURES, "nature d'un essai de laboratoire"); all("electrical", INSTRUMENTS, "instrument du laboratoire");
  for (const [en, fr, note] of LAB_TERMS) add("electrical", en, fr, note);
  for (const [en, fr, note] of HARNESS_TERMS) add("electrical", en, fr, note);
  for (const [en, fr, note] of [...WOOD_TERMS, ...STOCK_TERMS, ...FINISH_TERMS, ...HARDWOOD_TERMS]) add("process", en, fr, note);
  all("operation", MARK_PROCESSES, "procédé de marquage d'une pièce"); all("operation", MARK_ICONS, "pictogramme d'un marquage"); all("operation", WINDOW_TINTS, "fenêtre d'une façade imprimée");
  for (const f of FIELD) add("electrical", f.en, f.fr, "appareil du système, sur la table du labo");      // pcba/lab_field.js
  for (const [en, fr, note] of ECAD_TERMS) add("electrical", en, fr, note);      // a board made elsewhere (pcba/ecad.js)
  all("electrical", SW_KINDS, "objet du logiciel embarqué");
  all("electrical", BATTERY_TERMS, "système de batterie — terme publié"); for (const w of HOUSE_WORDS) add("electrical", w.word, w.use ? `mot de maison : écrire « ${BATTERY_TERMS[w.use].label} »` : "mot de maison : rien d'établi", w.said);
  all("finish", FINISHES, "finition du rendu"); all("finish", LABEL_KINDS, "étiquette"); all("finish", PATTERNS, "camouflage, motif d'une pièce à l'écran"); all("finish", SHEENS, "finition à l'écran"); all("finish", LIGHT_KINDS, "lumière du studio photo"); all("finish", LIGHT_SETUPS, "éclairage du studio photo");
  for (const m of MATERIALS) if (m.fr) add("stock", m.name, m.fr, "matière");
  for (const m of Array.isArray(MODELS) ? MODELS : Object.values(MODELS)) add("analysis", m.title, m.fr, "modèle de calcul");
  all("analysis", SENSOR_KINDS, "instrument de la simulation"); add("analysis", ROSETTE.label, ROSETTE.fr, "jauge à trois grilles : les déformations principales et leur direction");
  all("analysis", PALETTES, (p) => (p.ir ? "échelle de couleurs d'une caméra infrarouge" : "échelle de couleurs d'un calcul")); for (const [en, fr, note] of FEA_TERMS) add("analysis", en, fr, note);
  add("analysis", "Refinement zone", "zone de raffinement", "simulation : un volume où les cubes du maillage sont plus petits"); add("analysis", "Mesh refinement", "raffinement du maillage", "simulation"); add("analysis", "Tied node (hanging node)", "nœud lié (nœud suspendu)", "simulation : un nœud fin, au bord d'une zone, qui suit le cube sur lequel il repose");
  for (const [fr, en] of Object.entries(RULE_TITLES)) add("rules", en, fr, /^(Short|Net-to|Trace|Unrouted|Drill|Insufficient annular|Holes too|Via|Component|Under the|Unplaced|Solder|Through-hole|Fiducials|Polarized|Bill|Decoupling|Test access|Board thickness|Four|Heavy|Large|Mounting|High voltage|Conformal|Coating|Tests before|Power net|Block|Unconnected|IC |Two sources|Inconsistent|Function|Single-pin|Net name|Insufficient voltage|Missing)/.test(en) ? "règle de carte" : "règle DFx");
  for (const [en, fr, note] of LCA_TERMS) add("environment", en, fr, note); for (const s of LCA_STAGES) add("environment", `${s.code} ${s.label}`, s.fr, "étape d'une analyse du cycle de vie (EN 15804+A2)");
  for (const [en, fr, note] of MEM_TERMS) add("project", en, fr, note);
  for (const [en, fr, note] of LESSON_TERMS) add("project", en, fr, note);      // the lessons of a project (core/lessons.js)      // the memory of a project (core/memory.js)
  add("project", "Interface control document (ICD)", "document de contrôle d'interface", "l'accord entre le produit et l'OEM qui l'intègre : une ligne par valeur convenue, sa source, gelé en révision");      // core/icd.js
  for (const K of Object.values(ICD_KINDS)) add("project", `ICD — ${K.label}`, K.fr.toLowerCase(), K.hint);
  add("project", "Program charter", "cadre de programme", "ce dont le produit part : coût cible, volumes, procédés et fournisseurs, normes, délai, budgets — gelé en révision");      // core/program.js
  add("project", "Technical budget", "budget technique", "une limite tenue au niveau du produit (masse, coût, puissance, chaleur), partagée entre les lots, sa marge suivie");
  for (const K of Object.values(PROGRAM_KINDS)) add("project", `Program — ${K.label}`, K.fr.toLowerCase(), K.hint);
  for (const K of Object.values(SOURCE_KINDS)) add("project", `Source — ${K.label}`, K.fr.toLowerCase(), K.hint);      // core/project_sources.js
  add("project", "Work package", "lot de travail", "un morceau du produit confié à une personne ou à une session : ses intrants, ses critères chiffrés, sa part des budgets");      // core/lots.js
  add("project", "Work breakdown structure (WBS)", "découpage en lots", "le produit découpé en lots de travail"); add("project", "Acceptance criterion", "critère d'acceptation", "une mesure chiffrée qui dit qu'un lot est fait");
  for (const K of Object.values(LOT_STATES)) add("project", `Kanban — ${K.label}`, K.fr.toLowerCase(), "une colonne du tableau des lots");
  add("project", "Three-way merge", "fusion à trois voies", "la base commune, leur version, la mienne : ce qui n'a changé que d'un côté est pris de ce côté, le reste se choisit");      // core/uid.js, core/exchange_read.js
  add("project", "Stable identifier (UUID)", "identifiant stable", "un identifiant qui reste à l'élément à travers les exports, les réimports et les renommages");
  for (const [en, fr, note] of SKILL_TERMS) add("project", en, fr, note);      // the skills (core/skills.js)
  const order = TERM_GROUPS.map((g) => g.id);
  return rows.sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group) || a.en.localeCompare(b.en, "en"));
}
/** The glossary by group : [{ ...group, terms }]. find : text looked for in either language. */
export function glossaryByGroup(find = "") {
  const q = String(find || "").trim().toLowerCase(), all = glossary().filter((r) => !q || r.en.toLowerCase().includes(q) || r.fr.toLowerCase().includes(q));
  return TERM_GROUPS.map((g) => ({ ...g, terms: all.filter((r) => r.group === g.id) })).filter((g) => g.terms.length);
}
