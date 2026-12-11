/* DynamiteOrbit.ai — « Rapporter un paquet » : the exchange package read back in three ways (JP, 5 décembre 2026 : « réimport en 3 voies : base
   exportée / version externe / version actuelle, aperçu, appliqué de façon annulable »). The usage followed : the merge tool of a version-control
   client (a list of what changed, a conflict shown side by side, « take theirs » / « keep mine » per file, nothing written before the person
   says so). What comes in : the .zip, a folder, or files picked one by one (with their manifest.json) — dropped or chosen. What is shown, grouped
   and coloured : what will be applied (each one On / Off), the conflicts (changed on both sides : mine stays unless theirs is taken, the two .dwiz
   side by side), what is refused (a record is never rewritten), what is kept ; under each line, what it disturbs elsewhere. Who made the
   changes is said (an AI, a person, a tool : a person's or a tool's work arrives locked). « Appliquer » is ONE undoable step, written in the
   journal of the AI answers ; a restore point follows. Every rule is in core/exchange_read.js. */

import { el, clear, btn, toast, modal, badge, icon, onOff } from "../core/dom.js";
import { store } from "../core/store.js";
import { answerFiles } from "../core/ai_answer.js";
import { toDwiz } from "../core/dwiz.js";
import { EXCHANGE_KINDS } from "../core/exchange_kinds.js";
import { artefactFile } from "../core/exchange.js";
import { readPackage, exchangePlan, applyExchange, exchangePlanWords, chosenRows, ROW_GROUPS } from "../core/exchange_read.js";
import { artefactsOf } from "../core/exchange_kinds.js";
import { ORIGINS, originKind, asOrigin } from "../core/uid.js";
import { disturbBox } from "./ai_disturb_ui.js";

/** The files a person brings : a .zip is unpacked, a folder keeps its paths — the one reading of every door (core/ai_answer.js). → Promise<[{ name, text }]> */
async function filesOf(list) { const r = await answerFiles(list); for (const s of r.skipped) toast(`Laissé de côté — ${s.name} : ${s.why}`, "info", 5000); return r.texts; }
/** The .dwiz of mine and of theirs, side by side, the lines that differ marked — under the line of the artefact (a second dialogue would close
    with the first one on Échap). */
function sideBySide(r) {
  const K = EXCHANGE_KINDS[r.kind], mineA = r.mineKey ? artefactsOf(store.project).find((a) => a.key === r.mineKey) : null;
  const mine = mineA ? toDwiz(artefactFile(mineA).doc) : "(absent du projet)", theirs = r.theirs !== null && r.theirs !== undefined ? toDwiz(K.own ? r.theirs : K.wrap ? { dw: K.dw, id: r.id, [K.wrap]: r.theirs } : { dw: K.dw, ...r.theirs }) : "(retiré par eux)";
  const A = new Set(mine.split("\n")), B = new Set(theirs.split("\n"));
  const col = (title, text, other) => el("div", { class: "xside-col" }, el("h4", null, title), el("pre", { class: "eco-pre" }, text.split("\n").map((l) => el("span", { class: other.has(l) ? "" : "xside-diff" }, `${l}\n`))));
  return el("div", { class: "xside", "data-xside": r.key }, col("Ici, dans le projet", mine, B), col("Leur version", theirs, A));
}

/** Open the dialogue. o.after : what the screen does once applied ; o.texts : the files already read (a package dropped on an AI window : modules/answer_drop.js). */
export function importDialog(o = {}) {
  if (!store.project) { toast("Ouvrez d'abord le projet d'où le paquet est parti.", "warn"); return; }
  const st = { pkg: null, plan: null, choices: {}, off: new Set(), origin: "ia", tool: "", side: null };
  const body = el("div", { class: "xin", "data-exchange-import": "" }), m = modal("Rapporter un paquet d'échange", body, { wide: true });
  const pick = el("input", { type: "file", multiple: true, accept: ".zip,.dwiz,.json,.step,.stp", hidden: true, onChange: (e) => take(e.target.files) });
  const dir = el("input", { type: "file", multiple: true, webkitdirectory: "", hidden: true, onChange: (e) => take(e.target.files) });
  async function take(list) {
    if (!list || !list.length) return;
    try { const files = await filesOf([...list]); st.pkg = readPackage(files); st.origin = originKind(st.pkg.manifest && st.pkg.manifest.returned_by) || "ia"; st.tool = String((st.pkg.manifest && st.pkg.manifest.returned_by) || "").replace(/^externe:/, ""); replan(); }
    catch (e) { toast(`Paquet illisible : ${e.message}`, "error", 8000); }
  }
  const origin = () => (st.origin === "externe" ? asOrigin(st.tool || "outil") : st.origin);
  function replan() { st.plan = exchangePlan(store.project, st.pkg, { origin: origin() }); draw(); }
  function apply() {
    const rows = chosenRows(st.plan, st.choices, st.off); if (!rows.length) { toast("Rien à appliquer.", "info"); return; }
    let r = null; const board = (rows.find((x) => x.kind === "board" && x.action !== "remove") || {}).id;      // a board that changes names itself : its mechanical twin follows in the same step (main.js → syncTwins), unless locked
    store.commit(`Paquet d'échange rapporté : ${rows.length} artéfact${rows.length > 1 ? "s" : ""}`, (p) => { r = applyExchange(p, st.plan, st.pkg, { choices: st.choices, off: st.off, origin: origin() }); }, board ? { board } : {});
    m.close(); toast(`${r ? r.applied : 0} artéfact${r && r.applied > 1 ? "s" : ""} appliqué${r && r.applied > 1 ? "s" : ""} en une étape : Ctrl + Z, ou « Revenir à avant » dans le journal de l'IA. Un point de restauration suit.`, "success", 9000);
    if (o.after) o.after();
  }
  const drop = el("div", { class: "xin-drop", tabindex: "0", onDragover: (e) => { e.preventDefault(); }, onDrop: (e) => { e.preventDefault(); take(e.dataTransfer.files); } },
    icon("download"), el("p", null, el("b", null, "Déposez ici le paquet rapporté"), " — le .zip, ou les fichiers changés avec leur manifest.json."),
    el("div", { class: "form-actions" }, btn("Choisir le .zip ou des fichiers…", () => pick.click(), { primary: true, icon: "folder" }), btn("Choisir un dossier…", () => dir.click(), { icon: "folder" })), pick, dir);
  function row(r) {
    const K = EXCHANGE_KINDS[r.kind] || EXCHANGE_KINDS.other, on = !st.off.has(r.key), ask = r.group === "ask", chose = st.choices[r.key] || "mine";
    return el("li", { class: `xin-row${on ? "" : " off"}`, style: { "--k": K.color }, "data-xin-row": r.key, "data-xin-state": r.state },
      el("div", { class: "xin-line" }, r.group === "apply" ? onOff(on, (v) => { if (v) st.off.delete(r.key); else st.off.add(r.key); draw(); }, `Appliquer ${r.key}`) : null,
        icon(K.icon), el("b", null, ` ${r.id}`), el("span", { class: "muted small" }, ` ${r.name !== r.id ? r.name : ""}`), badge(r.action === "remove" ? "retiré" : r.action === "create" ? "créé" : r.way, r.group === "ask" ? "danger" : r.group === "refuse" ? "warn" : "neutral"),
        r.changes ? el("span", { class: "muted small" }, ` ${r.changes} changement${r.changes > 1 ? "s" : ""}`) : null,
        (r.group === "apply" || ask) && r.mineKey && r.theirs ? btn(st.side === r.key ? "Fermer" : "Côte à côte", () => { st.side = st.side === r.key ? null : r.key; draw(); }, { small: true, icon: "eye", cls: "xin-side" }) : null),
      el("p", { class: "muted small" }, `${K.fr} · ${r.why || ""}`),
      ask ? el("div", { class: "xin-choose", role: "radiogroup", "aria-label": `Version de ${r.key}` }, ["mine", "theirs", ...(r.merge ? ["merge"] : [])].map((w) => el("label", { class: "check", "data-xin-choice": w, "data-tip": w === "merge" ? "Chaque élément (opération, interface, composant, piste, bloc, exigence…) du côté qui l'a changé ; le vôtre là où les deux l'ont changé" : null },
        el("input", { type: "radio", name: `x-${r.key}`, checked: chose === w, onChange: () => { st.choices[r.key] = w; draw(); } }), w === "mine" ? " Garder la mienne" : w === "merge" ? ` Fusionner élément par élément — ${r.mergeWords}` : r.action === "remove" ? " Le retirer (leur choix)" : " Prendre la leur"))) : null,
      (r.disturb || []).length ? disturbBox(r.disturb, { compact: true }) : null, st.side === r.key ? sideBySide(r) : null);
  }
  function draw() {
    clear(body);
    if (!st.plan) { body.append(el("p", null, "Le paquet revient d'une IA, d'un expert ou d'un autre outil. Chaque artéfact est comparé trois fois — la base du manifeste, leur version, celle du projet aujourd'hui — ; rien n'est écrit avant « Appliquer »."), drop); return; }
    const P = st.plan, pkg = st.pkg, n = chosenRows(P, st.choices, st.off).length;
    body.append(el("div", { class: "xin-head" },
      el("p", null, el("b", null, exchangePlanWords(P)), P.base ? ` — parti de ${P.base.point} « ${P.base.label} » (${P.base.branch})` : pkg.manifest ? "" : " — sans manifeste : aucune base, chaque différence est un conflit"),
      !P.sameProject ? el("p", { class: "ai-disturb-head", "data-xin-other": "" }, icon("warning"), ` Ce paquet vient d'un autre projet (${pkg.manifest.project.id}) : vérifiez avant d'appliquer.`) : null,
      pkg.errors.length ? el("details", null, el("summary", null, `${pkg.errors.length} fichier${pkg.errors.length > 1 ? "s" : ""} non lu${pkg.errors.length > 1 ? "s" : ""}`), el("ul", { class: "small" }, pkg.errors.map((e) => el("li", null, `${e.from} : ${e.message}`)))) : null,
      el("div", { class: "xin-who", role: "radiogroup", "aria-label": "Qui a fait ces changements" }, el("span", { class: "small" }, "Qui a fait ces changements : "),
        ["ia", "humain", "externe"].map((k) => el("label", { class: "check", "data-tip": ORIGINS[k].say }, el("input", { type: "radio", name: "xin-who", checked: st.origin === k, onChange: () => { st.origin = k; replan(); } }), ` ${ORIGINS[k].fr}${ORIGINS[k].locked ? " (verrouillé)" : ""}`)),
        st.origin === "externe" ? el("input", { type: "text", value: st.tool, placeholder: "KiCad, Onshape…", "aria-label": "Outil", onChange: (e) => { st.tool = e.target.value; replan(); } }) : null)));
    for (const [g, G] of Object.entries(ROW_GROUPS)) {
      const L = P.rows.filter((r) => r.group === g); if (!L.length) continue;
      body.append(el("details", { class: "exchange-kind xin-group", open: g !== "same" && g !== "keep", style: { "--k": G.color }, "data-xin-group": g }, el("summary", null, icon(G.icon), el("b", null, ` ${G.fr}`), ` · ${L.length}`, el("span", { class: "muted small" }, ` — ${G.why}`)),
        g === "same" ? el("p", { class: "muted small" }, L.map((r) => r.id).join(", ")) : el("ul", { class: "xin-rows" }, L.map(row))));
    }
    body.append(el("div", { class: "form-actions" }, btn("Un autre paquet…", () => { st.plan = null; st.pkg = null; draw(); }, { icon: "undo" }), btn(`Appliquer (${n})`, apply, { primary: true, icon: "check", disabled: !n, cls: "xin-apply" })));
  }
  if (o.texts && o.texts.length) { try { st.pkg = readPackage(o.texts); st.origin = originKind(st.pkg.manifest && st.pkg.manifest.returned_by) || "ia"; st.tool = String((st.pkg.manifest && st.pkg.manifest.returned_by) || "").replace(/^externe:/, ""); replan(); return; } catch (e) { toast(`Paquet illisible : ${e.message}`, "error", 8000); } }
  draw();
}
