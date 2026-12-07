/* DynamiteOrbit.ai — the case of the Simulation as a step-by-step sheet, for the tools that take no input file : SolidWorks Simulation,
   Altair Inspire, Ansys Workbench (Mechanical) — Onshape has its own sheet (deck_onshape.js). They are set up by hand, in their own screens : the sheet says the
   geometry, the matter, the size of the mesh, each condition with where it is and its value, and what Orbit found — the figures to compare.
   These tools mesh in tetrahedra : the same size h does not make the same mesh, so the comparison holds within a tolerance ; for a mesh
   identical node for node, the APDL, CalculiX and Nastran decks are there. Written in French, the technical words in English (JP).
   Pure : no page. */

import { num } from "./deck.js";

const fr = (v, d = 4) => String(Number(Number(v).toPrecision(d))).replace(".", ",");
/** The Markdown sheet. d : deckData ; o : { conditions: [text], settings: [text], size: [dx, dy, dz] of the part, part (its id) } */
export function guiSheet(d, o = {}) {
  const heat = d.kind === "thermal", modal = d.kind === "modal", kind = { structure: "Static (linear)", thermal: "Thermal — steady state", modal: `Frequency (SolidWorks) · Modal (Workbench) · Normal modes (Inspire) — ${d.modes || 6} modes` }[d.kind];
  const L = [`# Fiche pas à pas — ${d.title || d.name}`, "",
    "Pour refaire ce cas dans un outil à interface : **SolidWorks Simulation**, **Altair Inspire**, **Ansys Workbench (Mechanical)** (Onshape a sa propre fiche). Chaque outil a ses écrans ; les mots du métier sont en anglais, comme dans ces outils.", "",
    "## 1. Study", `- Type : **${kind}**.`, `- Unités : ${heat ? "mm, W, °C" : "mm, N, MPa"} (SI).`, "",
    "## 2. Geometry", `- La pièce ${o.part ? `\`${o.part}\` ` : ""}: enveloppe ${o.size ? o.size.map((v) => fr(v)).join(" × ") : "—"} mm. Dans Orbit : **Partager → STEP** sur la pièce, puis importer le STEP dans l'outil.`,
    d.copies > 1.01 ? `- Orbit résout **1/${fr(d.copies, 2)}** du produit par ${d.planes.length > 1 ? "des plans" : "un plan"} : ${d.planes.map((p) => `${p.axis} = ${fr(p.at)} mm (${p.bc === "sym" ? "symmetry" : p.bc})`).join(", ")}. Dans l'outil : un **Symmetry fixture** par plan si l'outil en a ; sinon, simulez le produit entier — les forces et les réactions sont alors ${fr(d.copies, 2)} fois celles d'Orbit.` : "- Le produit entier (aucune symétrie).", "",
    "## 3. Material", ...d.mats.map((m) => `- ${m.name} : ${heat ? `thermal conductivity k = ${fr(m.k)} W/m·K` : `Young's modulus E = ${fr(m.E / 1000)} GPa, Poisson's ratio ν = ${fr(m.nu, 3)}, density ${fr(m.rho || 0)} kg/m³`}. Tapez ces valeurs (custom material) : celles de la bibliothèque de l'outil diffèrent.`), "",
    modal ? "## 4. Fixtures (aucun load : une fréquence propre ne dépend que des appuis, de la forme et de la matière)" : "## 4. Fixtures et loads", ...(o.conditions || []).map((t) => `- ${t}`), ...(o.settings || []).map((t) => `- ${t}`), "",
    "## 5. Mesh", `- **Global element size h = ${fr(d.h)} mm** (Orbit : ${d.nCells} cubes de ${fr(d.h)} mm, ${d.nNodes} nœuds).`,
    "- Ces outils maillent en **tetrahedra** (souvent du 2e ordre) : la même taille ne fait pas le même maillage. Comptez sur une concordance de quelques pour cent sur les déplacements ; les pointes de contrainte dépendent du maillage des deux côtés.",
    "- Pour un maillage identique nœud pour nœud : les decks **Ansys APDL**, **CalculiX** et **Nastran / OptiStruct** écrits par Orbit (Altair : OptiStruct lit le .bdf ; HyperMesh l'importe).", "",
    "## 6. Ce qu'Orbit trouve — à comparer",
    ...(d.result && modal ? [...(d.result.modes || []).map((m) => `- Mode ${m.n} : **${fr(m.f, 6)} Hz** — masse effective X / Y / Z : ${m.part.map((p) => fr(100 * p, 3)).join(" / ")} %.`), "- Une forme propre n'a pas d'échelle : comparez les fréquences, et l'allure des formes."]
      : d.result ? (heat ? [`- T max = **${fr(d.result.maxT.value)} °C** ; T min = ${fr(d.result.minT.value)} °C ; chaleur évacuée = ${fr(d.result.balance.out)} W.`]
      : [`- Déplacement max (resultant displacement, URES / USUM) = **${fr(d.result.maxU.value)} mm**.`, `- von Mises max, moyenne aux nœuds (nodal stress) = **${fr(d.result.maxVm.value)} MPa** — une pointe près d'un appui dépend du maillage.`, `- Réaction totale des appuis (reaction force) = (${d.result.reaction.map((v) => fr(v)).join(" ; ")}) N.`])
      : ["- Lancez d'abord la simulation dans Orbit : la fiche portera ses valeurs."]), "",
    `_Écrit par DynamiteOrbit.ai. Valeurs en ${heat ? "W, °C" : modal ? "Hz" : "N, MPa"} ; h = ${num(d.h)} mm._`];
  return L.join("\n") + "\n";
}
