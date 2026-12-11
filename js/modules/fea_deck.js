/* DynamiteOrbit.ai — Simulation : « Code pour un autre logiciel », in the right panel (demande de JP, 28 novembre 2026 : « get an
   equivalent "code" that can be copied and sent out to an existing platform… and compare results with the same mesh size »).
   Two natures, each its colour : the INPUT FILES that rebuild Orbit's mesh node for node (Ansys APDL, CalculiX / Abaqus, Nastran /
   OptiStruct), and the STEP-BY-STEP SHEET for the tools set up by hand (SolidWorks, Onshape, Altair Inspire, Workbench). A click
   opens the text : read it, copy it, save it (with the note of the platform). The decks are written from the case as Orbit solves it
   (analysis/fea/deck.js) ; Orbit's own figures are in their head once the case has been run. */

import { el, btn, icon, modal, copyText, download, toast } from "../core/dom.js";
import { deckData } from "../analysis/fea/deck.js";
import { apdlDeck } from "../analysis/fea/deck_apdl.js";
import { ccxDeck } from "../analysis/fea/deck_ccx.js";
import { nastranDeck } from "../analysis/fea/deck_nastran.js";
import { guiSheet } from "../analysis/fea/deck_sheet.js";
import { onshapeSheet } from "../analysis/fea/deck_onshape.js";
import { toFeatureScript } from "../cad/featurescript.js";
import { expandSpec } from "../cad/shop.js";

/** The targets : what each writes, in which file, for which tools. */
export const DECKS = [
  { key: "apdl", group: "file", label: "Ansys APDL", ext: "mac", icon: "code", tools: "Ansys Mechanical APDL (batch ou /INPUT)", write: (d) => apdlDeck(d) },
  { key: "ccx", group: "file", label: "CalculiX · Abaqus", ext: "inp", icon: "code", tools: "CalculiX (libre) ; proche d'Abaqus/Standard", write: (d) => ccxDeck(d) },
  { key: "nastran", group: "file", label: "Nastran · OptiStruct", ext: "bdf", icon: "code", tools: "MSC / Simcenter Nastran, Altair OptiStruct, HyperMesh", write: (d) => nastranDeck(d), heat: false },
  /* Onshape takes no simulation script (choix de JP, par menu : « FeatureScript + fiche Onshape ») : the part in FeatureScript, the rest by hand */
  { key: "onshape-fs", group: "onshape", label: "Onshape · FeatureScript", ext: "fs", icon: "code", tools: "La pièce reconstruite dans un Part Studio d'Onshape, ses paramètres en entrées (expérimental)", part: true, write: (d, o) => (o.spec ? toFeatureScript(expandSpec(o.spec)).code : null) },
  { key: "onshape", group: "onshape", label: "Onshape · fiche", ext: "md", icon: "report", tools: "Onshape Simulation, pas à pas : Assembly, appuis, loads, ce qu'Onshape ne fait pas", write: (d, o) => onshapeSheet(d, o) },
  { key: "sheet", group: "sheet", label: "SolidWorks · Inspire · Workbench", ext: "md", icon: "report", tools: "Fiche pas à pas : SolidWorks Simulation, Altair Inspire, Ansys Workbench", write: (d, o) => guiSheet(d, o) },
];
const GROUPS = { file: { label: "Fichier d'entrée — le même maillage, nœud pour nœud", color: "#0f766e" }, onshape: { label: "Onshape — la pièce en FeatureScript, la simulation à la main", color: "#1d4ed8" }, sheet: { label: "Fiche pas à pas — autres outils à interface", color: "#7c3aed" } };
const PREVIEW = 400;

/** The group of the right panel. o : { model, kind, load, name, title, result (Orbit's, of this very case, or null), zones (left out),
    conditions: [text], settings: [text], size, part } */
export function deckSection(o) {
  const sec = el("div", { class: "side-section", "data-decks": "", "data-fold-note": "APDL · CalculiX · Nastran · fiche" }, el("h3", null, "Code pour un autre logiciel"),
    el("p", { class: "muted small" }, "Le même cas dans le langage d'un autre code, pour comparer au même maillage : les nœuds, les cubes, les appuis, les efforts et les températures tels qu'Orbit les résout. Lancez d'abord la simulation : le fichier portera les valeurs d'Orbit à retrouver."));
  sec.append(...deckButtons(o));
  if (o.zones) sec.append(el("p", { class: "atelier-hint warn" }, icon("warning"), ` ${o.zones} zone${o.zones > 1 ? "s" : ""} de raffinement ne part${o.zones > 1 ? "ent" : ""} pas : le fichier est le modèle seul. Mettez les zones à Off et relancez dans Orbit pour comparer.`));
  return sec;
}

/** The buttons, a row per nature, each its colour : the deck group, and step 3 of the validation example. */
export function deckButtons(o) {
  return Object.entries(GROUPS).map(([g, G]) => el("div", { class: "bc-row", "data-deck-group": g, style: { flexWrap: "wrap", borderLeft: `3px solid ${G.color}`, paddingLeft: ".4rem", margin: ".3rem 0" } }, el("small", { class: "grow", style: { flexBasis: "100%", color: G.color } }, G.label),
    DECKS.filter((x) => x.group === g).map((t) => { const off = (o.kind === "thermal" && t.heat === false) || (t.part && !o.spec), why = t.part && !o.spec ? `${t.label} : une pièce seulement — un assemblage part dans Onshape par le panneau Onshape ou en STEP.` : `${t.label} : le cas thermique n'est pas écrit dans ce langage ici — prenez APDL ou CalculiX.`;
      return btn(t.label, () => openDeck(t, o), { small: true, icon: t.icon, disabled: off || !o.model, tip: off ? why : `${t.tools} — fichier .${t.ext}` }); })));
}
/** Writes the text of a target and shows it : the head of it, its size, « Copier tout » and « Enregistrer ». */
function openDeck(t, o) {
  let text;
  try { text = t.write(deckData(o.model, o.kind, o.load, { name: o.name, title: o.title, result: o.result, zones: o.zones }), o); }
  catch (e) { toast(`${t.label} : ${e.message}`, "error", 8000); return; }
  if (!text) { toast(`${t.label} : rien à écrire pour ce cas.`, "warn"); return; }
  const lines = text.split("\n"), file = `${o.name}_${t.key}.${t.ext}`, kb = Math.round(text.length / 1024);
  modal(`${t.label} — ${o.title || o.name}`, [
    el("p", { class: "small" }, `${t.tools}. ${lines.length.toLocaleString("fr-CA")} lignes, ${kb.toLocaleString("fr-CA")} ko.${lines.length > PREVIEW ? ` Les ${PREVIEW} premières ci-dessous ; « Copier tout » et « Enregistrer » prennent le fichier entier.` : ""}`),
    el("pre", { class: "deck-text", "data-deck": t.key, tabindex: 0, style: { maxHeight: "55vh", overflow: "auto", fontSize: ".78rem", background: "var(--paper-2, #f6f7f9)", padding: ".6rem", whiteSpace: "pre", userSelect: "text" } }, lines.slice(0, PREVIEW).join("\n") + (lines.length > PREVIEW ? `\n… ${(lines.length - PREVIEW).toLocaleString("fr-CA")} lignes de plus` : "")),
    el("div", { class: "form-actions" },
      btn("Copier tout", async () => { toast((await copyText(text)) ? `${t.label} copié : collez-le dans l'outil, ou dans un fichier .${t.ext}.` : "La copie a échoué : enregistrez le fichier.", "success", 3500); }, { icon: "copy" }),
      btn(`Enregistrer (.${t.ext})`, () => download(file, text, "text/plain"), { primary: true, icon: "download", tip: `Le fichier ${file}, avec la note de la plateforme en commentaire` })),
  ], { wide: true });
}
