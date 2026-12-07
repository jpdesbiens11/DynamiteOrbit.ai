/* DynamiteOrbit.ai — the case of the Simulation for Onshape (choix de JP, 28 novembre 2026, par menu : « FeatureScript + fiche Onshape »).
   Onshape takes no simulation script : its Simulation is set up by hand in an ASSEMBLY — loads (Force, Pressure, Moment, Bearing,
   Acceleration, Angular velocity) from its toolbar, supports by fixing an instance, connectivity by mates —, linear static and modal only.
   So what goes to Onshape is the GEOMETRY, as a FeatureScript that rebuilds the part in a Part Studio with its parameters as inputs
   (cad/featurescript.js, experimental), and this sheet for the rest. Read in the Onshape help (cad.onshape.com/help, simulation.htm and
   modal_simulation.htm, 28 novembre 2026) : « Available in: Assembly », « Simulation does not support fluid or thermal analysis »,
   Professional and Enterprise plans ; no mesh size, no symmetry condition and no scripting of the simulation were found there — said as
   « not found », not as « impossible ». Written in French, the technical words in English (JP). Pure : no page. */

const fr = (v, d = 4) => String(Number(Number(v).toPrecision(d))).replace(".", ",");
export const ONSHAPE_HELP = "https://cad.onshape.com/help/Content/simulation.htm";

/** The Markdown sheet for Onshape. d : deckData ; o : { conditions: [text], settings: [text], size: [dx, dy, dz], part (its id), name } */
export function onshapeSheet(d, o = {}) {
  const heat = d.kind === "thermal", modal = d.kind === "modal", whole = d.copies > 1.01, L = [`# Onshape — ${d.title || d.name}`, ""];
  if (heat) return [...L, `**Ce cas ne se refait pas dans Onshape.** C'est un cas thermique ; l'aide d'Onshape dit : « Simulation does not support fluid or thermal analysis » (${ONSHAPE_HELP}).`, "",
    "Pour le refaire ailleurs, au même maillage : le fichier **CalculiX** (logiciel libre) ou **Ansys APDL** de « Code pour un autre logiciel ».", ""].join("\n") + "\n";
  L.push("Onshape ne lit pas de script de simulation : la **géométrie** part en FeatureScript (bouton « Onshape · FeatureScript »), la **simulation** se pose à la main dans un Assembly, en suivant cette fiche. Plans Professional et Enterprise.", "",
    "## 1. Part Studio — la pièce",
    `- Créez un **Feature Studio** (bouton « + » en bas à gauche, « Create Feature Studio »), collez-y le FeatureScript d'Orbit, puis suivez le mode d'emploi écrit en tête du script : la feature se pose dans un Part Studio${o.part ? ` et refait la pièce \`${o.part}\`` : ""}, ses paramètres comme entrées.`,
    "- Le FeatureScript est **expérimental** : il n'a pas encore tourné dans Onshape. Si une opération manque, importez plutôt le **STEP** de la pièce (Partager → STEP dans Orbit).",
    `- Vérifiez l'enveloppe : ${o.size ? o.size.map((v) => fr(v)).join(" × ") : "—"} mm.`,
    "- **Material** : un matériau custom avec les valeurs d'Orbit (celles de la bibliothèque d'Onshape diffèrent) :",
    ...d.mats.map((m) => `  - ${m.name} : Young's modulus **${fr(m.E / 1000)} GPa**, Poisson's ratio **${fr(m.nu, 3)}**, density ${fr(m.rho || 0)} kg/m³.`), "",
    "## 2. Assembly — les appuis",
    "- Insérez la pièce dans un **Assembly** : c'est là que vit la Simulation d'Onshape.",
    "- Onshape tient une pièce en **fixant une instance** (clic droit → Fix) et relie les pièces par des **mates**. Un appui d'Orbit sur une face se refait donc avec une petite pièce d'appui : un bloc posé contre la face, relié par un **Fastened mate**, puis fixé. (C'est notre lecture de l'aide d'Onshape : à essayer.)",
    "- Un appui d'Orbit qui ne bloque qu'une direction n'a pas d'équivalent direct trouvé dans l'aide ; un **Slider mate** vers une pièce fixe s'en approche, à essayer.",
    whole ? `- **Pas de symmetry** trouvée dans l'aide d'Onshape : modélisez le **produit entier**. Orbit en résout 1/${fr(d.copies, 2)} ; les déplacements se comparent tels quels, les réactions d'Orbit sont à multiplier par ${fr(d.copies, 2)}.` : "- Le produit entier : Orbit ne le coupe pas ici.", "",
    ...(modal ? ["## 3. Modal", "- Aucun load : dans le panneau **Simulation**, choisissez l'analyse **Modal** (aide d'Onshape, modal_simulation.htm). Les fréquences ne dépendent que des fixations, de la forme et de la matière (densité comprise)."]
      : ["## 3. Loads", "- Dans la barre de l'Assembly : **Force** ou **Pressure**, sur la face qu'Orbit nomme, valeur et sens comme ci-dessous (le sens se donne par un mate connector ou une arête)."]),
    ...(o.conditions || []).map((t) => `- ${t}`), ...(o.settings || []).map((t) => `- ${t}`), "",
    "## 4. Mesh et résultats",
    `- Onshape maille seul : l'aide ne donne **aucun réglage de taille de maille**. Orbit, lui : ${d.nCells} cubes de ${fr(d.h)} mm. La comparaison se fait donc **à quelques pour cent près**, pas maille pour maille — pour un maillage identique nœud pour nœud, prenez le fichier CalculiX ou Ansys APDL.`,
    modal ? "- Ouvrez le panneau **Simulation**, lancez le modal, lisez les fréquences et regardez les formes." : "- Ouvrez le panneau **Simulation**, lancez, lisez le déplacement et la contrainte de von Mises.", "",
    "## 5. Ce qu'Orbit trouve — à comparer",
    ...(d.result && modal ? (d.result.modes || []).map((m) => `- Mode ${m.n} : **${fr(m.f, 6)} Hz**.`) : d.result ? [`- Déplacement max = **${fr(d.result.maxU.value)} mm** — la grandeur à comparer d'abord.`, `- von Mises max (moyenne aux nœuds) = ${fr(d.result.maxVm.value)} MPa — une pointe près d'un appui dépend du maillage des deux côtés.`]
      : ["- Lancez d'abord la simulation dans Orbit : la fiche portera ses valeurs."]), "",
    `_Écrit par DynamiteOrbit.ai d'après l'aide d'Onshape lue le 28 novembre 2026 (${ONSHAPE_HELP})._`);
  return L.join("\n") + "\n";
}
