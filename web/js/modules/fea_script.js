/* DynamiteOrbit.ai — Simulation : the Orbit script and the surrogate, in the right panel (demande de JP, 28 novembre 2026 : « change the
   code underneath the analysis dynamically… save the part inside the FEA module as a surrogate with modified parameter and apply them to
   the initial source when stabilized »). « Voir et modifier le script » opens the case as a text : one checks it (« Vérifier » says each
   error with its line, and what would change), applies it (one undoable step), copies or saves it (.orbit). A changed parameter or matter
   makes the surrogate, which opens here ; on a surrogate, the group says what differs from its source and brings the parameters back to
   it as a new variant. The language is analysis/fea/script.js ; the surrogate analysis/fea/surrogate.js. */

import { el, btn, icon, modal, copyText, download, toast, promptBox } from "../core/dom.js";
import { scriptOf, readScript, planScript } from "../analysis/fea/script.js";
import { surrogateId, variantName } from "../analysis/fea/surrogate.js";

const fr = (v) => String(Math.round(Number(v) * 1000) / 1000).replace(".", ",");

/** The group of the right panel. o : { id, name, part (null for an assembly), st, material, where(k), regionOk(k), diff (surrogateDiff, on a
    surrogate), apply(plan, text) (applies a checked script), back(name) (brings the surrogate to its source as a variant) } */
export function scriptSection(o) {
  const sec = el("div", { class: "side-section", "data-script": "", "data-fold-note": o.diff ? "surrogate" : "le cas en texte" }, el("h3", null, "Script Orbit"),
    el("p", { class: "muted small" }, `Le cas en texte, modifiable : conditions, maillage, plans${o.part ? ", et les paramètres et la matière de la pièce — changés, ils font un surrogate, une copie propre à la Simulation ; la pièce ne bouge pas" : ""}.`),
    el("div", { class: "bc-row", style: { flexWrap: "wrap" } },
      btn("Voir et modifier le script", () => openScript(o), { small: true, icon: "code", cls: "script-open", tip: "Le cas de cette simulation en lignes de texte : changez-en, vérifiez, appliquez — une étape annulable" }),
      btn("Importer un script…", () => pick(o), { small: true, icon: "upload", tip: "Un fichier .orbit écrit ici, ou par une IA, ou à la main : il s'ouvre pour être vérifié avant d'être appliqué" })));
  if (o.diff) sec.append(surrogateBox(o));
  return sec;
}
/* on a surrogate : where it comes from, what differs, and the way back to the part */
function surrogateBox(o) {
  const d = o.diff, src = d.source;
  if (!src) return el("p", { class: "atelier-hint warn" }, icon("warning"), " Sa pièce source n'est plus dans le projet.");
  return el("div", { class: "card", "data-surrogate": o.id, style: { padding: ".45rem .55rem", margin: ".4rem 0", borderLeft: "3px solid #0891b2" } },
    el("p", { class: "small", style: { margin: "0 0 .3rem" } }, el("b", null, "Surrogate de "), el("a", { href: `#/fea/${src.id}` }, `${src.name || src.id} (${src.id})`), " — une copie de travail : la pièce source ne bouge pas."),
    d.params.length ? el("ul", { class: "small", style: { paddingLeft: "1rem", margin: ".2rem 0" } }, d.params.map((p) => el("li", null, el("b", null, p.label), ` (${p.name}) : ${fr(p.from)} → `, el("b", null, fr(p.to))))) : el("p", { class: "muted small" }, "Aucun paramètre ne diffère de la source."),
    d.material ? el("p", { class: "atelier-hint warn small" }, icon("warning"), ` Matière : ${d.material.from} → ${d.material.to}. Elle ne revient pas à la pièce par une variante : la matière n'est pas une valeur d'une variante.`) : null,
    btn("Appliquer à la pièce source…", async () => { const name = await promptBox("Nouvelle variante de la pièce source", "Nom de la variante", variantName(d), `La pièce ${src.id} garde son état sous « Origine » (la première fois) ; la variante prend ${d.params.map((p) => `${p.name} = ${fr(p.to)}`).join(", ")}, avec sa trace : ce surrogate, son cas, son dernier résultat. Ctrl + Z la défait.`); if (name) o.back(name); },
      { small: true, primary: true, icon: "check", disabled: !d.params.length, cls: "surrogate-back", tip: d.params.length ? "Quand les valeurs sont stables : elles deviennent une variante de la pièce source, tracée" : "Rien à rapporter : aucun paramètre ne diffère" }));
}
function pick(o) {
  const input = el("input", { type: "file", accept: ".orbit,.txt,text/plain", style: { display: "none" } });
  input.addEventListener("change", async () => { const f = input.files && input.files[0]; input.remove(); if (f) openScript(o, await f.text()); });
  document.body.append(input); input.click();
}
/** The script in a dialog : the text, « Vérifier », « Appliquer », « Copier », « Enregistrer ». */
export function openScript(o, text) {
  const area = el("textarea", { class: "script-text", "data-script-text": "", spellcheck: false, rows: 24, style: { width: "100%", fontFamily: "ui-monospace, Menlo, Consolas, monospace", fontSize: ".8rem", whiteSpace: "pre", resize: "vertical" } });
  area.value = text || scriptOf(o);
  const report = el("div", { "data-script-report": "", style: { minHeight: "1.5rem" } }), check = () => { const plan = planScript(readScript(area.value), o); show(plan); return plan; };
  function show(plan) {
    report.replaceChildren(...(plan.errors.length ? plan.errors.map((e) => el("p", { class: "form-error small", style: { margin: ".1rem 0" } }, e.line ? `Ligne ${e.line} : ${e.text}` : e.text))
      : plan.changes.length ? [el("p", { class: "small", style: { margin: ".2rem 0" } }, el("b", null, "Ce qui change : ")), el("ul", { class: "small", style: { paddingLeft: "1.1rem", margin: 0 } }, plan.changes.map((c) => el("li", null, c))),
        plan.surrogate ? el("p", { class: "atelier-hint small" }, icon("info"), ` Un paramètre ou la matière change : le surrogate ${o.diff ? o.id : surrogateId(o.id)} sera ${o.diff ? "mis à jour" : "fait"} et ouvert ici. ${o.diff ? "" : `${o.id} ne bouge pas.`}`) : null]
        : [el("p", { class: "muted small" }, "Rien ne change.")]));
  }
  const m = modal(`Script Orbit — ${o.name || o.id}`, [
    el("p", { class: "small" }, "Une ligne par chose : PART, KIND, PARAM, MATERIAL, MESH, SAFETY, SYMMETRY, CUT, FIX, FORCE, PRESSURE, HEAT, TEMP, CONVECTION, THERMAL ; « OFF » devant une ligne la garde sans qu'elle compte ; « # » commente. Les endroits sont ceux du cas (face:-X, place:P1, iface:I1) : un endroit nouveau se choisit dans la vue."),
    area, report,
    el("div", { class: "form-actions" },
      btn("Copier", async () => toast((await copyText(area.value)) ? "Script copié." : "La copie a échoué : enregistrez-le.", "success", 2500), { icon: "copy" }),
      btn("Enregistrer (.orbit)", () => download(`${o.id}_script.orbit`, area.value, "text/plain"), { icon: "download", tip: `Le fichier ${o.id}_script.orbit, avec la note de la plateforme en commentaire` }),
      btn("Vérifier", () => check(), { icon: "check" }),
      btn("Appliquer", () => { const plan = check(); if (plan.errors.length) { toast("Le script a des erreurs : voyez sous le texte.", "warn", 4000); return; } if (!plan.changes.length) { toast("Rien ne change.", "info", 2500); return; } m.close(); o.apply(plan, area.value); }, { primary: true, icon: "play", cls: "script-apply" })),
  ], { wide: true });
  return m;
}
