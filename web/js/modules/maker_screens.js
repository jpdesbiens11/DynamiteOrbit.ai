/* DynamiteOrbit.ai — two screens of the path « Une pièce » of the Bricoleur (core/maker_path.js) :
   « ça tient ? » (#/check/<pièce>) — Vérifier : se fabrique-t-elle ? (the DFx of its process) tient-elle ? (the last structural result of the
   Simulation, said in clear) — and what is not checked, always said ;
   « Fabriquer » (#/make/<pièce>) — the files a maker takes for the way the part is made (the STL for a printer, the outline for a laser,
   the drawing, the steps), each made by core/artifacts.js under a veil that stops ; the shop of fab when the part plays there.
   A studio as every screen : the part chosen in the one drop-down list at the head of the left panel, the centre to read, the right panel
   for what comes next. Nothing is computed here that the engine does not already compute. */

import { el, icon, btn, toast, download, confirmBox } from "../core/dom.js";
import { dropExampleKey, exampleName } from "../core/examples.js";
import { registerModule, go, setGuide } from "../core/app.js";
import { store } from "../core/store.js";
import { kernel } from "../cad/client.js";
import { runDfx } from "../analysis/dfx_api.js";
import { pageVeil, underVeil } from "../core/busy.js";
import { artefactPick } from "./artefact_pick.js";
import { partsGroups } from "../core/artefact_groups.js";
import { ARTIFACTS, artifactsFor, makeArtifact } from "../core/artifacts.js";
import { fabPlayable } from "../core/fab_path.js";
import { holdsPlain, makesPlain, lastHold, makeFiles, MAKER_TARGET } from "../core/maker_path.js";
import { OUTSIDE, YOUTH } from "../core/maker_examples.js";

const made = () => store.parts.filter((p) => p.process !== "purchased" && p.family !== "purchased" && !p.study);      // what a maker makes : not a bought part, not a simplified model
const enc = encodeURIComponent;

/* the frame of both screens : the studio, its head, the list of the parts ; → { part, center, right } or null (nothing to choose) */
function frame(main, key, title, args) {
  const list = made(), part = (args[0] && store.part(args[0])) || list[0] || null;
  const left = el("aside", { class: "side" }), center = el("div", { class: "page mk-page" }), right = el("aside", { class: "side right" });
  main.append(el("div", { class: "studio mk-studio" }, left, center, right));
  left.append(el("div", { class: "side-head" }, el("h2", null, title)));
  if (list.length) left.append(artefactPick({ kind: "part", label: "Pièce", value: part && part.id, groups: partsGroups(list), onPick: (id) => go(`#/${key}/${enc(id)}`), count: ["pièce", "pièces", "par procédé"] }));
  if (!part) { center.append(el("div", { class: "empty" }, el("h2", null, "Aucune pièce à vérifier"), el("p", null, "Décrivez d'abord ce que vous voulez faire."), el("a", { class: "btn btn-primary", href: "#/shop/new" }, "Commencer une pièce"))); return null; }
  if (part.example) queueMicrotask(() => (right.querySelector(".side-scroll") || right).append(el("div", { class: "side-section", "data-fold-note": "un exemple" }, el("h3", null, "Exemple"),
    el("p", { class: "small" }, `« ${part.name || part.id} » est ${exampleName(part.example)}, un exemple fictif. Quand votre vraie pièce arrive :`),
    btn("Retirer l'exemple", async () => { if (!(await confirmBox("Retirer l'exemple", `Retirer ${exampleName(part.example)} du projet, avec ce qui en dépend ? Une étape, annulable (Ctrl + Z).`, "Retirer"))) return;
      let went = []; store.commit(`Exemple retiré : ${part.id}`, (p) => { went = dropExampleKey(p, part.example); }); toast(`Retiré : ${went.join(", ")}.`, "success"); go("#/home"); }, { icon: "trash", small: true }))));      // after the screen has drawn its panel
  return { part, left, center, right };
}
const verdictCard = (kind, V, extra = []) => el("section", { class: `mk-verdict ${V.state}`, "data-verdict": kind }, el("h3", null, icon(kind === "holds" ? "physics" : "dfx"), el("span", null, kind === "holds" ? "Tient-elle ?" : "Se fabrique-t-elle ?"), el("b", null, V.title)),
  el("ul", null, V.lines.map((l) => el("li", null, l))), ...extra);

function check(main, args) {
  const F = frame(main, "check", "ça tient ?", args); if (!F) return;
  const { part, left, center, right } = F, H = holdsPlain(lastHold(store.project, part.id));
  const fea = `#/fea/${enc(part.id)}`;      // the guide of the top bar says what is left to do here (core/guide.js levels)
  setGuide(H.state === "none" ? [{ level: "todo", text: `${part.id} — pas encore essayée sous l'effort : la Simulation dit si elle tient.`, hash: fea }]
    : H.state === "fails" ? [{ level: "error", text: `${part.id} — ne tient pas sous l'effort du dernier essai : épaississez, ou changez de matière.`, hash: fea }]
    : H.state === "tight" || H.state === "unknown" ? [{ level: "warn", text: `${part.id} — ${H.title.toLowerCase()} : ${H.lines[0]}`, hash: fea }] : []);
  left.append(el("div", { class: "side-scroll" }, el("p", { class: "muted small" }, `Deux questions, dites en clair. La première lit les règles de fabrication de son procédé ; la seconde, le dernier essai gardé de la Simulation. La marge visée est de ${MAKER_TARGET} : la pièce doit supporter deux fois l'effort donné.`)));
  center.append(el("h1", null, part.name || part.id));
  const makes = el("div", null, verdictCard("makes", { state: "none", title: "Vérification…", lines: ["La pièce se construit, puis ses règles de fabrication se lisent."] }));
  center.append(makes, verdictCard("holds", H, [el("div", { class: "form-actions", style: { justifyContent: "flex-start" } },
    el("a", { class: "btn btn-primary", href: `#/fea/${enc(part.id)}`, "data-tip": "La Simulation : dites où la pièce est tenue et où on appuie, lancez, puis « Garder » le résultat" }, icon("physics"), H.state === "none" ? "Essayer sous l'effort" : "Essayer de nouveau"))]),
    el("section", { class: "mk-unchecked", "data-unchecked": "" }, el("h3", null, icon("warning"), "Ce qui n'est pas vérifié"), el("ul", null, H.notChecked.map((l) => el("li", null, l))), el("p", { class: "small" }, OUTSIDE, " ", el("b", null, YOUTH))));
  right.append(el("div", { class: "side-head" }, el("h2", null, "Ensuite")), el("div", { class: "side-scroll" },
    el("p", { class: "small" }, "Quand elle se fabrique et qu'elle tient : les fichiers pour la faire."), el("a", { class: "btn btn-primary", href: `#/make/${enc(part.id)}` }, icon("print3d"), "Fabriquer"),
    el("p", { class: "small muted", style: { marginTop: ".8rem" } }, "Pour changer une cote : "), el("a", { class: "btn", href: `#/parts/${enc(part.id)}` }, icon("part"), "Ouvrir la pièce")));
  let alive = true; const token = part.id;
  (async () => { let V;
    try { const built = await kernel.build(part); V = makesPlain(await runDfx(part, built)); } catch (e) { if (e && e.cancelled) return; V = { state: "error", title: "La pièce ne se construit pas", lines: [e.message || String(e)] }; }
    if (alive && token === part.id) makes.replaceChildren(verdictCard("makes", V, [el("a", { class: "btn", href: `#/parts/${enc(part.id)}` }, icon("dfx"), "Voir les règles dans la pièce")]));
  })();
  return () => { alive = false; };
}

function make(main, args) {
  const F = frame(main, "make", "Fabriquer", args); if (!F) return;
  const { part, left, center, right } = F, can = new Set(artifactsFor(part).map((a) => a.key)), keys = makeFiles(part).filter((k) => can.has(k)), play = fabPlayable(part);
  left.append(el("div", { class: "side-scroll" }, el("p", { class: "muted small" }, "Les fichiers pour la façon dont la pièce se fait, dans l'ordre où ils servent. Chacun se fait à la demande ; un clic l'enregistre sur cet ordinateur.")));
  center.append(el("h1", null, part.name || part.id), el("h2", null, "Les fichiers"));
  center.append(el("div", { class: "mk-files" }, keys.map((k, i) => { const A = ARTIFACTS.find((a) => a.key === k);
    return el("button", { class: "mk-file" + (i === 0 ? " first" : ""), type: "button", "data-make-file": k, onClick: async () => {
      try { const f = await underVeil(pageVeil(), `${A.label}…`, () => makeArtifact(part.id, k), { cancelled: `${A.label} : annulé, aucun fichier n'a été écrit.` }); if (!f) return; download(f.name, f.bytes, f.mime); for (const w of f.warnings || []) toast(w, "warn", 7000); }
      catch (e) { if (!(e && e.cancelled)) toast(e.message || String(e), "error", 8000); } } }, icon(A.icon), el("b", null, A.label), el("small", null, A.text)); })));
  center.append(el("h2", null, "Les étapes"), play.ok
    ? el("p", null, "L'atelier de fab joue la gamme de la pièce, étape par étape. ", el("a", { class: "btn", href: `#/fab/${enc(part.id)}` }, icon("mill"), "Voir les étapes à l'atelier"))
    : el("p", { class: "muted" }, `L'atelier ne la joue pas : ${play.why}. Ses étapes sont dans le fichier « Gamme de fabrication ».`));
  const H = holdsPlain(lastHold(store.project, part.id));
  right.append(el("div", { class: "side-head" }, el("h2", null, "Avant de faire")), el("div", { class: "side-scroll" },
    ...(part.process === "woodworking" || /^(WOOD-|PLY-|MDF)/.test(part.material || "") ? [el("p", { class: "small" }, "Le bois à acheter, coupé dans les longueurs et les feuilles vendues :"), el("a", { class: "btn", href: `#/buy/part:${enc(part.id)}`, "data-wood-buy-link": "" }, icon("saw"), "Liste d'achat"), el("hr")] : []),
    el("p", { class: `mk-holds ${H.state}` }, el("b", null, `ça tient ? ${H.title}.`)), el("a", { class: "btn", href: `#/check/${enc(part.id)}` }, icon("physics"), "Vérifier"),
    el("p", { class: "small", style: { marginTop: ".8rem" } }, OUTSIDE), el("p", { class: "small" }, el("b", null, YOUTH))));
}

registerModule({ key: "check", label: "ça tient ?", icon: "physics", hidden: true, tip: "Vérifier une pièce, dit en clair : se fabrique-t-elle (les règles de son procédé), tient-elle (le dernier essai de la Simulation), et ce qui n'est pas vérifié", render: check });
registerModule({ key: "make", label: "Fabriquer", icon: "print3d", hidden: true, tip: "Les fichiers pour faire une pièce — le STL pour l'imprimante, le contour pour la découpe laser, le plan, les étapes — et l'atelier de fab quand elle s'y joue", render: make });
