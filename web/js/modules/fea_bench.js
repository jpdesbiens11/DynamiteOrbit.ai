/* DynamiteOrbit.ai — Simulation : THE validation example, on the screen (JP, 28 novembre 2026 : « mettre 1 seul exemple, qu'on loade avec ses
   conditions FEA et sa géométrie 3D et son mesh, faire rouler dans Orbit et ensuite prendre le code de simulation pour une autre plateforme et
   aller le faire tourner ailleurs pour confirmer nos modèles Orbit »). One button loads it ; on it, the right panel is a path in four steps —
   1 loaded (what it is), 2 run in Orbit (the gap to the expected value), 3 take its code for another platform (the deck buttons), 4 run it
   there and compare (the figures to find, what CalculiX already gave, and a field for the figure found elsewhere). The examples are in
   analysis/fea/bench.js ; the screen offers one per physics (BENCH_SHOWN : JP, 29 novembre 2026 : « des exemples FEA simples de thermique aussi
   et stress thermique… des cas simples de l'industrie plus parlants ») : the cantilever, the fin of a heat sink, a busbar between two terminals. When the case on the screen is no longer the example's — a value
   changed, or a case kept from an earlier version (JP's capture of the same day : 100 N and an automatic mesh under the beam of 1000 N) —, the
   panel says what differs, before the gap, and « Remettre l'exemple » loads it again (benchDrift). */

import { el, icon, fmt, btn } from "../core/dom.js";
import { BENCH_CCX, BENCH_GROUPS, BENCH_SHOWN, benchById, benchRows, benchPartId } from "../analysis/fea/bench.js";

const show = (v) => { if (typeof v !== "number" || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return fmt(v, a === 0 || a >= 1000 ? 0 : a >= 100 ? 1 : a >= 10 ? 2 : a >= 1 ? 3 : Math.min(7, 4 - Math.floor(Math.log10(a)))); };
const pct = (g) => (g === null || !Number.isFinite(g) ? "" : `${g >= 0 ? "+" : "−"}${String(Math.abs(Math.round(g * 10000) / 100)).replace(".", ",")} %`);
const STEP_COLORS = ["#2563eb", "#16a34a", "#0f766e", "#7c3aed"];
/** One step of the path : its number in a disc of its colour, its title, its state, what it holds. */
function step(n, title, done, ...kids) {
  return el("div", { class: "bench-step", "data-bench-step": n, style: { borderLeft: `3px solid ${STEP_COLORS[n - 1]}`, padding: ".1rem 0 .35rem .5rem", margin: ".45rem 0" } },
    el("div", { style: { display: "flex", gap: ".4rem", alignItems: "center" } }, el("span", { style: { background: STEP_COLORS[n - 1], color: "#fff", borderRadius: "50%", width: "1.35rem", height: "1.35rem", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: ".78rem", fontWeight: 700, flex: "0 0 auto" } }, String(n)),
      el("b", { class: "grow" }, title), done ? icon("check") : null), ...kids);
}

/** The buttons of the left panel : one example per physics, each its colour and its picture. open(id) loads it. */
export function benchButtons(open) {
  return el("div", { class: "bc-row", "data-bench-open": "", style: { flexWrap: "wrap", gap: ".3rem", margin: ".2rem 0" } }, el("small", { class: "muted", style: { flexBasis: "100%" } }, "Exemples de validation — un cas simple de l'industrie par physique :"),
    BENCH_GROUPS.map((g) => { const b = benchById(BENCH_SHOWN[g.kind]); const x = btn(g.label, () => open(b.id), { small: true, icon: g.icon, cls: "bench-open", tip: `${b.title} : sa géométrie 3D, ses conditions et son maillage. La lancer dans Orbit, puis prendre son code pour la refaire dans un autre logiciel et comparer.` });
      x.style.borderLeft = `3px solid ${g.color}`; x.dataset.benchKind = g.kind; return x; }));
}

/** The path of the example, in the right panel. b : the example ; result : its last result (null before) ; stale : run on another case ;
    o : { decks (the buttons of « Code pour un autre logiciel »), h (the size of the cubes), typed (h typed), cells, drift (benchDrift), reload(), st (the case on the screen : the expected values follow it where the formula can) } */
export function benchSection(b, result, stale = false, o = {}) {
  const drift = o.drift || [], changed = drift.some((d) => d.level === "case"), meshOff = drift.some((d) => d.level === "mesh");
  const ran = !!result && !stale, rows = benchRows(b, ran ? result : null, o.st || null, drift), follows = changed && rows.every((r) => r.adjusted), off = changed && !follows, ccx = b.ccx, mine = ran ? ccx.read(result) : null, find = Number.isFinite(mine) && !meshOff && !changed ? mine : ccx.value;
  const src = b.source ? [el("a", { href: b.source.url, target: "_blank", rel: "noopener noreferrer" }, icon("external"), b.source.name), ` — ${b.source.where}`] : [el("b", null, b.formula.name), ` — ${b.formula.where}`];
  const gapOut = el("span", { class: "badge badge-neutral", "data-bench-gap": "" }, "—"), other = el("input", { type: "number", step: "any", "aria-label": `${ccx.label} trouvé dans l'autre logiciel (${ccx.unit})`, "data-bench-other": "", style: { width: "7rem" },
    onInput: (e) => { const v = parseFloat(e.target.value), g = Number.isFinite(v) ? (v - find) / Math.abs(find) : null; gapOut.textContent = g === null ? "—" : pct(g); gapOut.className = `badge badge-${g === null ? "neutral" : Math.abs(g) <= 0.02 ? "ok" : Math.abs(g) <= 0.05 ? "warn" : "danger"}`; } });
  const h = String(Math.round((o.h ?? b.case.h) * 100) / 100).replace(".", ",");
  const said = off ? " Ce n'est plus le cas de l'exemple : la valeur attendue ne s'applique pas." : follows ? " Le cas a changé : l'attendu est recalculé avec vos valeurs, par la formule de l'exemple." : " Le maillage n'est plus celui de l'exemple.";
  const warn = drift.length ? el("div", { class: `atelier-hint ${off ? "bad" : "warn"}`, "data-bench-drift": off ? "case" : follows ? "follows" : "mesh", style: { display: "block" } }, icon("warning"),
    el("b", null, said),
    el("ul", { style: { margin: ".2rem 0 .3rem 1rem", padding: 0 } }, drift.map((d) => el("li", { class: "small", "data-drift": d.key }, d.text))),
    o.reload ? btn("Remettre l'exemple", o.reload, { small: true, icon: "undo", cls: "bench-reload", tip: "La pièce, son cas et son maillage tels que l'exemple les donne (Ctrl + Z revient à ce qui est là)" }) : null) : null;
  return el("div", { class: "side-section", "data-bench-panel": b.id, "data-fold-note": off ? "cas changé" : ran ? (rows.every((r) => r.ok) ? "concorde" : "écart") : "à lancer" }, el("h3", null, "Exemple de validation"),
    el("p", { class: "small", style: { margin: ".2rem 0" } }, el("b", null, b.title)), warn,
    step(1, "Chargé dans Orbit", !off, el("p", { class: "small", style: { margin: ".2rem 0" } }, b.given),
      el("p", { class: "muted small", style: { margin: ".2rem 0" } }, b.kind === "fluid" ? b.checks : `Maillage : cubes de ${h} mm${o.cells ? `, ${o.cells.toLocaleString("fr-CA")} cubes` : ""}${o.typed ? " — la taille est tapée, pour refaire le même maillage ailleurs" : " — taille automatique (le curseur)"}. ${b.checks}`)),
    step(2, "Le lancer dans Orbit", ran && !off, ...(ran && changed ? [el("p", { class: `small ${off ? "bad" : ""}`, "data-bench-changed": "", style: { margin: ".2rem 0", fontWeight: 600 } }, icon("warning"), ` Cas changé — ${drift.filter((d) => d.level === "case").map((d) => d.text).join(" ; ")}${follows ? " : l'attendu suit vos valeurs." : " : pas comparable à l'exemple."}`)] : []),
      ...(ran ? rows.map((r) => el("div", { class: `val-row ${!r.comparable ? "" : r.ok ? "ok" : "bad"}`, "data-key": r.key }, el("div", { class: "val-row-head" }, el("b", { class: "grow" }, r.label), el("span", { class: `badge badge-${!r.comparable ? "neutral" : r.ok ? "ok" : "danger"}`, "data-tip": !r.comparable ? "Pas comparable : le cas n'est plus celui de l'exemple" : null }, !r.comparable ? "cas changé" : pct(r.gap))),
      el("small", null, "Orbit : ", el("b", null, `${show(r.obtained)} ${r.unit}`), ` · attendu${r.adjusted ? " pour ce cas" : ""} : ${show(r.expected)} ${r.unit} (${r.printed ? `la source imprime ${r.printed}` : r.closed}${r.adjusted ? ", vos valeurs" : ""})`)))
      : [el("p", { class: "muted small", style: { margin: ".2rem 0" } }, stale ? "Le dernier résultat est d'avant un changement : relancez (« Relancer la simulation », en haut)." : "« Lancer la simulation », en haut du volet. L'écart à la valeur attendue s'écrit ici.")]),
      el("p", { class: "muted small", style: { margin: ".2rem 0 0" } }, "Valeur attendue : ", ...src, ".")),
    step(3, "Prendre son code pour une autre plateforme", false, el("p", { class: "muted small", style: { margin: ".2rem 0" } }, b.kind === "fluid" ? "Le réseau en éléments de fluide de CalculiX : « Enregistrer (.inp) », plus bas dans « Code pour un autre logiciel ». Il porte le débit à retrouver." : "Le même cas — mêmes nœuds, mêmes cubes, mêmes appuis et efforts — dans le langage de l'autre logiciel. Lancé dans Orbit d'abord, le fichier porte les valeurs à retrouver."), ...(o.decks || [])),
    step(4, "Le faire tourner ailleurs, et comparer", false,
      el("p", { class: "small", style: { margin: ".2rem 0" } }, `À retrouver — ${ccx.label.toLowerCase()} : `, el("b", null, `${show(find)} ${ccx.unit}`), find === mine ? " (Orbit, ce calcul)." : ` (Orbit, au maillage de l'exemple : h = ${String(b.case.h).replace(".", ",")} mm).`),
      el("p", { class: "small", "data-bench-ccx": b.id, style: { margin: ".2rem 0" } }, icon("check"), ` Déjà refait dans ${BENCH_CCX.code}, même maillage : `, el("b", null, `${show(ccx.value)} ${ccx.unit}`), find === mine ? [" ", el("span", { class: `badge badge-${Math.abs((mine - ccx.value) / ccx.value) <= 1e-4 ? "ok" : "danger"}`, "data-tip": ccx.note || null }, pct((mine - ccx.value) / ccx.value))] : null, ccx.note ? el("small", { class: "muted", style: { display: "block" } }, ccx.note, ".") : null),
      el("label", { class: "small", style: { display: "flex", gap: ".4rem", alignItems: "center", flexWrap: "wrap", margin: ".3rem 0" } }, "Trouvé dans l'autre logiciel :", other, ccx.unit, gapOut),
      el("p", { class: "muted small", style: { margin: ".2rem 0 0" } }, b.kind === "fluid" ? "CalculiX lit ce réseau tel quel (éléments de fluide). Ailleurs — un code de réseau hydraulique, une feuille de calcul —, refaites-le avec les mêmes sections, longueurs, rugosités et K : le même débit pour le même frottement est attendu." : `Au même maillage (Ansys APDL, CalculiX${b.kind === "thermal" ? "" : ", Nastran"}), le même nombre est attendu. Avec un maillage en tétraèdres (${b.kind !== "thermal" ? "Onshape, SolidWorks" : "SolidWorks, Ansys Workbench — Onshape ne fait pas de thermique"}), quelques pour cent d'écart sont normaux : vert jusqu'à 2 %, orange jusqu'à 5 %.`)));
}
export { benchPartId };
