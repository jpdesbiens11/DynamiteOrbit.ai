/* DynamiteOrbit.ai — the EXAMPLES of the home page of the Bricoleur (JP, 9 décembre 2026 : « des racks ou des boîtes de rangement pour des
   ustensiles, des assemblages / outils en bois coupés / percés… pour les jeunes aussi… des supports pour jouer… des projets de fin d'année en
   science… des étudiants en lutherie… des gabarits »). Each is FICTITIOUS, grouped by what it is made with ; one that does not exist yet is
   said « à venir », never shown as if it did (`ready` : false, and no loader). A game stand is named by what it holds, never by the brand of
   a console. What is outside the making — what transmits a motion, what plugs into 120 V, what touches the safety of persons — is said once.
   Pure : no page. */

/** The natures of the examples, in the order of the page : its colour, its pictogram, what it is made with. */
export const MAKER_NATURES = [
  { key: "print", label: "Imprimé en 3D", en: "3D printing", icon: "print3d", color: "#ea580c" },
  { key: "checked", label: "Vérifié sous l'effort", en: "Load-checked", icon: "physics", color: "#dc2626" },
  { key: "wood", label: "Bois et découpe laser", en: "Wood and laser cutting", icon: "saw", color: "#a16207" },
  { key: "class", label: "En classe", en: "In the classroom", icon: "sensor", color: "#0891b2" },
];

/** The examples. ready : put in the project by the home page (`seed` : its key in MAKER_SEEDS of demo/demo_maker.js) ; else « à venir », and who brings it. */
export const MAKER_EXAMPLES = [
  { key: "gamepad-stand", nature: "print", title: "Support de manette et de casque", text: "Une pièce imprimée couchée, sans support, qui tient une manette de jeu et un casque d'écoute sur un bureau.", ready: true, seed: "gamepadStand" },

  { key: "bike-hook", nature: "checked", title: "Crochet de vélo", text: "Un crochet au mur qui tient un vélo : son facteur de sécurité par la Simulation, et ce qui n'est pas vérifié (la fixation au mur).", ready: true, seed: "bikeHook" },
  { key: "utensil-box", nature: "wood", title: "Boîte à ustensiles", text: "Cinq panneaux de contreplaqué découpés au laser, les coins à doigts collés : la liste d'achat d'abord, puis les fichiers pour la découpe.", ready: true, seed: "utensilBox" },
  { key: "drawer-organizer", nature: "wood", title: "Organisateur de grand tiroir", text: "Pour spatules, cuillères de bois et louches : une boîte de contreplaqué vissée, et des séparateurs amovibles qui se déplacent de rainure en rainure.", ready: true, seed: "drawerOrganizer" },
  { key: "phone-stand", nature: "wood", title: "Support de téléphone, 50 exemplaires", text: "Un bloc de 2 × 4 tronçonné, une fente sciée : la même pièce cinquante fois, et la liste d'achat pour cinquante.", ready: true, seed: "phoneStand" },
  { key: "luthier-jig", nature: "wood", title: "Gabarit de fentes de frettes", text: "Un outil de luthier en contreplaqué : une entaille par frette, placée par le calcul du tempérament égal, pour scier les fentes d'une touche à la boîte à onglets.", ready: true, seed: "luthierJig" },
  { key: "weather-station", nature: "class", title: "Station météo de classe", text: "Des modules du commerce dans un boîtier, et le harnais qui les relie.", ready: false, by: "la bricothèque" },
];

/** What the tool does not promise, said in one line on the home page (CLAUDE.md, « Le virage vers le bricolage »). */
export const OUTSIDE = "Hors du bricolage, et l'outil le dit : les mécanismes qui transmettent un mouvement, ce qui se branche sur le 120 V, ce qui touche la sécurité des personnes.";
export const YOUTH = "Un adulte tient le compte d'un jeune.";

/** The tools a maker has at hand : the promise of the page. */
export const AT_HAND = [
  { key: "print", label: "Imprimante 3D", en: "3D printer", icon: "print3d" },
  { key: "laser", label: "Découpe laser", en: "Laser cutter", icon: "laser" },
  { key: "saw", label: "Scie", en: "Saw", icon: "saw" },
  { key: "drill", label: "Perceuse", en: "Drill", icon: "drill" },
];

/** The examples of a nature, in the order of the list. */
export const examplesOf = (nature) => MAKER_EXAMPLES.filter((x) => x.nature === nature);
