/* DynamiteOrbit.ai — DFE : what leaves the screen and what comes back. The documents : the report in Word and in PDF (the template of the documents :
   title block, title page, approvals, the note — core/docx.js, core/pdfdoc.js), the deck of the analysis and of its findings and recommendations
   (core/pptx.js) ; the figures are drawn once (core/lca_doc.js) — vectors in the PDF, an image in Word and PowerPoint. The round trip with an AI :
   the package (.zip : the brief, the inventory, the study kept, the references, the format of the answer, and the whole product as the Écosystème
   packs it), the brief alone to copy, and the answer brought back — read, previewed line by line with an On / Off each, applied in ONE undoable
   step written in the journal of the answers of AI (a restore point follows by itself). The tool calls no AI. */

import { el, btn, toast, download, copyText, modal, onOff, badge } from "../core/dom.js";
import { store } from "../core/store.js";
import { docMeta } from "../core/app.js";
import { docx } from "../core/docx.js";
import { pdfDoc } from "../core/pdfdoc.js";
import { pptx } from "../core/pptx.js";
import { zip } from "../core/zip.js";
import { toDwiz } from "../core/dwiz.js";
import { confidentialNote, stampText } from "../core/brand.js";
import { ecoFiles } from "../core/eco.js";
import { snapshotLists, journalChange } from "../core/ai_door.js";
import { lcaDocModel, lcaSlides, figureOf, num } from "../core/lca_doc.js";
import { loadSkills } from "../skills/catalog.js";
import { promptSkillIds } from "../core/skills_prompt.js";
import { lcaFiles, lcaPrompt, readLcaAnswer, lcaPlan, applyLcaAnswer, LCA_FORMAT } from "../core/lca_ai.js";

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document", PPTX = "application/vnd.openxmlformats-officedocument.presentationml.presentation";
const slug = (s) => String(s || "projet").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9._-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 60) || "projet";
const base = () => `${slug(store.project && (store.project.name || store.project.id))}_DFE_ACV`;

/** A figure block as a PNG, for Word and PowerPoint (the PDF keeps the vectors). fig : { width, height, draw } (core/lca_figures.js figureOf) → { png, pngSize } */
async function pngOf(fig) {
  const { SvgSheet } = await import("../draw/svg.js"), sheet = new SvgSheet({ width: fig.width, height: fig.height, background: "#ffffff" });
  fig.draw(sheet, 0, 0, fig.width, fig.height);
  const img = new Image(), px = [Math.round(fig.width * 8), Math.round(fig.height * 8)];
  await new Promise((ok, ko) => { img.onload = ok; img.onerror = () => ko(new Error("image de la figure illisible")); img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sheet.toString())}`; });
  const c = document.createElement("canvas"); c.width = px[0]; c.height = px[1]; c.getContext("2d").drawImage(img, 0, 0, px[0], px[1]);
  const blob = await new Promise((ok) => c.toBlob(ok, "image/png"));
  return { png: new Uint8Array(await blob.arrayBuffer()), pngSize: px };
}
const model = (R) => lcaDocModel(store.project, R, { ...docMeta(), date: new Date() });
async function word(R) {
  const m = model(R), blocks = [];
  for (const b of m.blocks) blocks.push(b.type === "figure" && b.draw ? { ...b, ...(await pngOf(b)) } : b);      // every figure, banners included, as an image
  m.blocks = blocks;
  download(`${base()}.docx`, docx(m), DOCX); toast("Rapport DFE : Word écrit.", "success", 3500);
}
function pdf(R) { download(`${base()}.pdf`, pdfDoc(model(R)), "application/pdf"); toast("Rapport DFE : PDF écrit.", "success", 3500); }
async function deck(R) {
  const p = store.project, d = (p && p.drawing) || {}, img = async (k, o) => { const x = await pngOf(figureOf(k, R, o)); return { bytes: x.png, type: "png", w: x.pngSize[0], h: x.pngSize[1] }; };
  const slides = lcaSlides(p, R, { cycle: await img("cycle"), stages: await img("stages"), hotspots: await img("hotspots"), tags: await img("tags"), altNow: await img("alternatives", { horizon: "now" }), altLater: await img("alternatives", { horizon: "2-3y" }), makebuy: R.mob && R.mob.rows.length > 1 ? await img("makebuy") : undefined });
  download(`${base()}.pptx`, new Blob([pptx({ title: `Analyse du cycle de vie — ${p.name || p.id}`, slides, confidential: confidentialNote(d.organisation, d.confidentiality) })], { type: PPTX }), PPTX);
  toast(`Présentation DFE : ${slides.length} diapositives — l'analyse, les hotspots, les findings, les recommandations.`, "success", 5000);
}
const guard = (job) => async (e, b) => { if (b) b.disabled = true; try { await job(); } catch (err) { toast(`DFE : ${err.message}`, "error", 8000); } finally { if (b) b.disabled = false; } };
/** The three documents. getR() : the reading of the analysis (core/lca_doc.js lcaReport). */
export function exportButtons(getR) {
  const b = (label, fmt, fn, tip, ic) => { const x = btn(label, guard(() => fn(getR())), { small: true, primary: true, icon: ic, tip }); x.dataset.dfeOut = fmt; return x; };
  return el("div", { class: "dfe-out" }, el("div", { class: "form-actions" }, b("Rapport Word (.docx)", "docx", word, "Le rapport complet au gabarit des documents : synthèse, key findings, recommandations, méthode, inventaire, alternatives, références", "download"),
    b("Rapport PDF", "pdf", pdf, "Le même rapport en PDF (figures vectorielles)", "pdf"), b("Présentation (.pptx)", "pptx", deck, "L'analyse et ses principaux findings et recommandations, en diapositives", "download")),
    el("p", { class: "muted small" }, "Chaque document porte la marque, la note de confidentialité du projet et les références citées [n]."));
}

/* ---------- the round trip with an AI ---------- */
const ctxOf = (R) => ({ inv: R.inv, tot: R.tot, alts: R.alts, findings: R.findings, recos: R.recos });
/** The skills the analysis follows (core/skills_prompt.js : dfe-lca, requirements, co-design), house rules first. */
const dfeSkills = () => loadSkills(promptSkillIds("dfe", store.project)).catch(() => []);
/** The files of the package : the analysis, then the whole product as the Écosystème packs it. */
export function packFiles(R, skills = []) {
  const p = store.project, product = ecoFiles(p, { target: { key: "project", label: `tout le projet « ${p.name || ""} »` }, screen: "DFE", ask: "Analyse du cycle de vie (GES) : voir consigne_acv.md à la racine du paquet.", keep: "Le design : rends seulement l'analyse.", done: "Chaque facteur a une source publique nommée et sa lecture.", questions: false, toDwiz });
  return lcaFiles(p, { ...ctxOf(R), skills, product });
}
async function pack(R) {
  const f = packFiles(R, await dfeSkills());
  download(`${base()}_pour_IA.zip`, new Blob([zip(f.map((x) => ({ name: x.name, bytes: stampText(x.name, x.text) })))], { type: "application/zip" }), "application/zip");
  toast(`Paquet DFE téléchargé : ${f.length} fichiers. Donnez-le à votre assistant avec consigne_acv.md ; rapportez sa réponse par « Ramener la réponse ».`, "success", 8000);
}
/** The buttons of the round trip. */
export function aiButtons(getR) {
  const R = getR(), s = R && R.study, x = (label, k, fn, o) => { const b = btn(label, fn, o); b.dataset.dfeAi = k; return b; };
  return el("div", { class: "dfe-ai" }, el("div", { class: "form-actions" },
    x("Paquet pour l'IA (.zip)", "pack", () => { const r = getR(); if (r) pack(r); }, { small: true, primary: true, icon: "download", tip: "La consigne, l'inventaire, l'analyse gardée (la base à mettre à jour), les références, le format de la réponse, et tout le produit" }),
    x("Copier la consigne", "prompt", async () => { const r = getR(); if (!r) return; toast((await copyText(lcaPrompt(store.project, { ...ctxOf(r), skills: await dfeSkills() }))) ? "Consigne copiée : collez-la dans votre assistant, avec le paquet." : "Copie impossible : ouvrez consigne_acv.md dans le paquet.", "success", 5000); }, { small: true, icon: "copy" }),
    x("Ramener la réponse…", "import", () => openDfeImport(getR), { small: true, primary: true, icon: "upload", tip: `La réponse de l'assistant (${LCA_FORMAT}) : un aperçu ligne par ligne, puis une étape annulable` })),
    s && s.ai ? el("p", { class: "small" }, badge("IA", "warn"), ` Réponse appliquée le ${String(s.ai.when).slice(0, 10)} : ${s.ai.lines} ligne${s.ai.lines > 1 ? "s" : ""}. ${s.ai.summary || ""}`) : el("p", { class: "muted small" }, "Aucune réponse d'IA appliquée. Le bouton « IA » en tête du volet de gauche ouvre le même aller-retour."));
}
/** The answer brought back : pasted or read from a file, previewed, applied in one step. */
export function openDfeImport(getR) {
  const R = getR(); if (!R) { toast("L'analyse n'est pas encore calculée.", "info"); return null; }
  const area = el("textarea", { rows: "8", placeholder: `Collez ici la réponse de l'assistant (un JSON ${LCA_FORMAT}, ou un texte qui le contient dans un bloc de code)`, "data-dfe-answer": "" });
  const file = el("input", { type: "file", accept: ".json,.md,.txt", onChange: async (e) => { const f = e.target.files && e.target.files[0]; if (f) { area.value = await f.text(); look(); } } });
  const box = el("div", { class: "dfe-plan" }), keep = new Map();
  let read = null, plan = null;
  function look() {
    box.replaceChildren(); read = readLcaAnswer(area.value); plan = null; if (!area.value.trim()) return;
    if (!read.ok) { box.append(el("p", { class: "bad" }, read.problems.join(" "))); return; }
    plan = lcaPlan(getR().inv, read.answer); keep.clear();
    box.append(...read.problems.map((t) => el("p", { class: "small warn" }, t)), el("p", { class: "small" }, `${plan.counts.modify} ligne(s) modifiée(s), ${plan.counts.add} ajoutée(s), ${plan.counts.unknown} inconnue(s) — écartée(s), ${plan.counts.same} sans changement ; ${plan.findings} finding(s), ${plan.recommendations} recommandation(s). Écart sur le total : ${num(plan.delta)} kg CO2e.`), ...(plan.buy ? [el("div", { class: "dfe-row", "data-plan": "buy" }, onOff(true, (on) => keep.set("buy", on), "Faire ou acheter"), el("span", { class: "small" }, `« Faire ou acheter » : ${plan.buy} produit(s) acheté(s) proposé(s), à confirmer par une personne.`))] : []),
      el("div", { class: "table-wrap" }, el("table", { class: "data" }, el("thead", null, el("tr", null, ["", "Ligne", "Avant", "Après", "Source rendue"].map((h) => el("th", null, h)))),
        el("tbody", null, plan.rows.map((r) => { const can = r.action === "modify" || r.action === "add"; if (can) keep.set(r.key, true);
          return el("tr", { "data-plan": r.key, class: can ? "" : "muted" }, el("td", null, can ? onOff(true, (on, ev) => { keep.set(r.key, on); ev.currentTarget.classList.toggle("on", on); ev.currentTarget.setAttribute("aria-checked", on ? "true" : "false"); }, r.key) : badge(r.action === "same" ? "inchangée" : "inconnue", "neutral")),
            el("td", null, el("b", null, r.item), el("div", { class: "muted small" }, `${r.key} · ${{ modify: "modifiée", add: "ajoutée", unknown: "clé inconnue : écartée", same: "sans changement" }[r.action]}`)),
            el("td", null, r.before ? `${num(r.before.qty)} × ${num(r.before.factor)} = ${num(r.before.kg)}` : "—"), el("td", null, r.after ? `${num(r.after.qty)} × ${num(r.after.factor)} = ${num(r.after.kg)}` : "—"), el("td", { class: "small" }, r.after && r.after.src ? `${r.after.src}${r.after.how ? ` (${r.after.how})` : ""}` : "—")); })))));
  }
  area.addEventListener("input", () => { clearTimeout(area._t); area._t = setTimeout(look, 250); });
  const m = modal("DFE — ramener la réponse de l'IA", [el("p", { class: "muted small" }, "Ce que l'assistant a rendu entre dans l'analyse du projet : chaque ligne reste « à confirmer » jusqu'à ce qu'une personne valide. Rien du design ne change."), area, el("div", { class: "form-actions" }, file), box,
    el("div", { class: "form-actions" }, btn("Appliquer", () => {
      if (!read || !read.ok || !plan) { toast("Rien à appliquer : collez une réponse lisible.", "info"); return; }
      const ask = `DFE : analyse du cycle de vie — ${read.answer.summary || "réponse de l'IA"}`.slice(0, 200);
      store.commit("DFE : réponse de l'IA appliquée", (p) => { const before = snapshotLists(p); applyLcaAnswer(p, read.answer, plan, (k) => keep.get(k) !== false); journalChange(before, p, { ask }); });
      m.close(); toast("Réponse appliquée : l'analyse est à jour, un point de restauration est posé (Ctrl+Z pour annuler).", "success", 6000);
    }, { primary: true, icon: "check" }))], { wide: true });
  return m;
}
/** The « IA » button at the head of the left panel (core/stairs.js aiTargetOf : « dfe:lca »). */
export function openDfeAi(getR) {
  const R = getR && getR(); if (!R) { toast("Ouvrez l'écran DFE : l'analyse s'y calcule.", "info"); return null; }
  return modal("IA — l'analyse du cycle de vie", [el("p", { class: "muted small" }, "Deux gestes, comme sur chaque écran : donner le paquet et la consigne à votre assistant, puis ramener sa réponse."), aiButtons(getR)], {});
}
