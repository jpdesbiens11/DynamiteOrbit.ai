/* DynamiteOrbit.ai — the two MODES of the application, one switch (JP, 9 décembre 2026 : « un mode "Bricoleur" avec un visuel simplifié
   de l'interface et des exemples de la première page d'Accueil… agglutiner les fonctions experts dans un autre mode "Concepteur"…
   éventuellement, on recombinera les 2 » ; le nom : « allons avec "Bricoleur" pour avoir un terme international » — le même mot en anglais, en face de « Designer »).
   ONE ENGINE, ONE .dwiz, NOTHING ERASED : a mode only chooses what the home page and the top bar show — as the levels of the software
   already choose the screens of their group (`shown` of NAV, sw/sw_lean.js navKeys). A project begun in Bricoleur opens as it is in
   Concepteur ; a screen of the Concepteur reached by a link in Bricoleur opens all the same, with a band that says so (`outOfMode`) —
   never a refused page. The mode is kept by the browser of each person (`dw.mode`) ; Bricoleur is the mode by default.
   What it follows : a segmented control (role radiogroup, arrow keys), as the « Simple / Advanced » switches of software.
   Pure : no page, no storage (the storage is handed in). */

/** The two modes. label : what the screens show ; en : its English name ; says : one sentence for the switch. */
export const MODES = {
  maker: { key: "maker", label: "Bricoleur", en: "Bricoleur", icon: "atelier", color: "#ea580c",
    says: "Une pièce, ou quelques-unes, qui marche du premier coup avec ce que vous avez sous la main : imprimante 3D, découpe laser, scie et perceuse." },
  designer: { key: "designer", label: "Concepteur", en: "Designer", icon: "chip", color: "#2563eb",
    says: "Toute la plateforme : mécanique, électronique, logiciel, banc HIL, isolation, ICD, programme — la conception mécatronique complète." },
};
export const MODE_ORDER = ["maker", "designer"];
export const DEFAULT_MODE = "maker";
export const MODE_KEY = "dw.mode";

/** The short bar of the Bricoleur, in the order one makes a thing : each a screen of the engine, said in the words of a maker. */
export const MAKER_BAR = [
  { key: "shop", label: "Atelier", sub: "Ce que vous voulez faire, et vos pièces" },
  { key: "parts", label: "Pièces", sub: "La pièce, ses cotes, ses vérifications" },
  { key: "assembly", label: "Assemblage", sub: "Les pièces ensemble" },
  { key: "drawings", label: "Dessins", sub: "Le plan à imprimer" },
  { key: "check", label: "ça tient ?", sub: "Se fabrique-t-elle ? Tient-elle ? Dit en clair — la Simulation derrière" },
  { key: "cost", label: "ça coûte ?", sub: "Le coût des matières lu de la liste d'achat, le temps d'atelier, faire ou acheter" },
  { key: "make", label: "Fabriquer", sub: "Les fichiers pour l'imprimante ou la découpe laser, le plan, les étapes" },
];
/** The screens of the Bricoleur that are not in the bar of the Concepteur (modules/maker_screens.js) : reached from it by a link. */
export const MAKER_ONLY = ["check", "make"];
/** A screen of the Concepteur that stands, in the Bricoleur, under a tab of its short bar : that tab is lit on it. */
export const MAKER_UNDER = { fea: "check", physics: "check", fab: "make" };
/** What the Produit group keeps in the Bricoleur. */
export const MAKER_PRODUCT = ["history", "backup"];

/** The expert screens, FROZEN with the detailed version (CLAUDE.md, « Le virage vers le bricolage ») : never shown in the Bricoleur.
    The whole Logiciel group is frozen : its keys are added from NAV (`frozenKeys`). */
export const FROZEN = ["pcba", "elab", "bench", "hilrig", "creepage", "icd", "program"];
/** Screens every mode reaches, out of NAV : home, help, account… never a band on them. */
export const ANY_MODE = ["home", "help", "account", "start"];

/** The mode a stored value says (anything else : the mode by default). */
export const modeOf = (v) => (MODES[v] ? v : DEFAULT_MODE);
/** The mode kept by this browser ; storage : an object with getItem (localStorage), absent or failing → the mode by default. */
export function readMode(storage) { try { return modeOf(storage && storage.getItem(MODE_KEY)); } catch (e) { return DEFAULT_MODE; } }
/** Keeps the mode in this browser ; false when it could not be kept (the mode then holds until the page is left). */
export function writeMode(storage, mode) { if (!MODES[mode]) return false; try { storage.setItem(MODE_KEY, mode); return true; } catch (e) { return false; } }

/** Every screen of the top bar (NAV : the groups of core/app.js), and the frozen ones. */
export const navAll = (nav) => nav.flatMap((g) => [...g.keys, ...Object.keys(g.also || {})]);
export const frozenKeys = (nav) => [...new Set([...FROZEN, ...((nav.find((g) => g.id === "soft") || {}).keys || [])])];

/** The screens a mode shows in its top bar. → [key] */
export function shownKeys(mode, nav) {
  if (modeOf(mode) === "designer") return navAll(nav);
  return [...MAKER_BAR.map((x) => x.key), ...MAKER_PRODUCT];
}

/** A screen opened out of its mode : what the band says, or null (nothing to say). Only the Bricoleur has screens out of it. */
export function outOfMode(mode, key, nav) {
  if (modeOf(mode) !== "maker" || ANY_MODE.includes(key)) return null;
  const all = navAll(nav); if (!all.includes(key) || shownKeys("maker", nav).includes(key) || MAKER_UNDER[key]) return null;      // the Simulation, the shop of fab : under a tab of the Bricoleur      // a screen reached from another (Interfaces, Bibliothèque…) belongs to no mode
  const frozen = frozenKeys(nav).includes(key);
  return { key, frozen, text: frozen
    ? "Cet écran est du mode Concepteur : la version détaillée, gelée pour l'instant. Il s'ouvre tel quel ; rien de votre projet ne change d'un mode à l'autre."
    : "Cet écran est du mode Concepteur. Il s'ouvre tel quel ; rien de votre projet ne change d'un mode à l'autre." };
}

/* ELECTRICAL, OUT OF THE BRICOLEUR (JP, 10 décembre 2026 : « la partie connecteur électrique de PCB peut être filtrer et mis seulement dans
   les écrans "Concepteur", pour le bricoleur, c'est trop intense, on créera une quincaillerie au fil des exemples genre pour lui »).
   The Bricoleur shows nothing electrical where one CREATES : connectors, cells, boards, flex circuits, harnesses, busbars, thermal pads.
   An electrical part already in a project stays in its list and opens — nothing is erased, a mode only chooses what is offered. */
export const MAKER_HIDE = {
  natures: ["busbar", "harness", "flex", "pcb"],      // the natures of the Shop (core/shop_levels.js NATURES) : no door, no studio chip
  templates: ["pcb", "busbar"],                       // the part templates (cad/templates.js)
  ifaces: ["weld", "contact"],                        // the interfaces offered « pas à pas » (modules/shop.js) : electrical bonds
  mech: ["harness"],                                  // the groups of commercial mechanical parts (cad/mech_parts.js MECH_GROUPS) : harness clips
};
/** Whether a mode offers this thing. kind : a key of MAKER_HIDE. */
export const offers = (mode, kind, key) => modeOf(mode) !== "maker" || !(MAKER_HIDE[kind] || []).includes(key);

/** The Quincaillerie : the Library of the Bricoleur. The wood of the store and the wood hardware first ; then each family a Bricoleur
    example uses, which enters WITH that example (a test holds it). */
export const MAKER_MECH_GROUPS = ["wood"];
/** The families of commercial mechanical parts the Quincaillerie shows. families : MECH_FAMILIES ; seeds : MAKER_SEEDS (demo/demo_maker.js)
    — each family an example names (`uses`) or that one of its parts is (`library.mech`). → Set of family keys */
export function makerHardware(families, seeds = {}, also = []) {
  const out = new Set(Object.keys(families).filter((k) => MAKER_MECH_GROUPS.includes(families[k].group)));
  for (const k of also) if (families[k]) out.add(k);      // families an aisle of the Magasins also shows (the nut and the washer of a bolt : `also` of STORE_AISLES)
  for (const S of Object.values(seeds)) {
    for (const k of S.uses || []) out.add(k);
    for (const p of [S.part && S.part(), ...(S.parts ? S.parts() : [])].filter(Boolean)) if (p.library && p.library.mech) out.add(p.library.mech);
  }
  return out;
}
