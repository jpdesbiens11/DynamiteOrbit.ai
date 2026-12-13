/* DynamiteOrbit.ai — a skill leaves and comes back (JP, 1er décembre 2026 : « there needs to be an export/import or EDIT functions to manage the
   skill content » ; « so I can put those practices into my own agent thinking process »). Out : the skill as an AGENT skill — a folder
   « orbit-<id>/ » with SKILL.md (the frontmatter an agent loads), references/review.md, references/sources.md and rules.json — in a .zip ; the
   same in one Markdown file to attach to a chat ; all the skills at once. Each file carries the note of the platform. In : a SKILL.md, a rules.json
   or a .zip, read (core/skills.js readSkillText), previewed rule by rule — added, rewritten, bonified, put Off, left and why — and applied in
   ONE undoable step. With an AI (the button « IA » of the screen) : the skill and the request copied, the answer pasted or dropped, the same
   preview, applied in one step written in the journal of the AI answers (core/ai_door.js) — « Revenir à avant » undoes it. */

import { el, btn, toast, modal, download, copyText, field, icon } from "../core/dom.js";
import { store } from "../core/store.js";
import { app, docMeta } from "../core/app.js";
import { docx } from "../core/docx.js";
import { pdfDoc } from "../core/pdfdoc.js";
import { skillReviewDoc, skillReviewMd } from "../core/skills_doc.js";
import { zip } from "../core/zip.js";
import { unzipTexts } from "../core/unzip.js";
import { stampText } from "../core/brand.js";
import { skillFiles, skillSingle, readSkillText, importPlan, applyImport, planCount, agentName } from "../core/skills.js";
import { snapshotLists, journalChange } from "../core/ai_door.js";
import { SKILLS, loadSkills } from "../skills/catalog.js";
import { levelChip } from "./skills_cards.js";
import { lessonsFor } from "../core/experience.js";
/** What an exported skill carries besides its rules : the lessons of its trade (the base, the team, this project — core/experience.js). */
const lessonOpts = (skill, p) => ({ ...opts(), lessons: lessonsFor(p || {}, [skill.id]) });

const asZip = (files) => new Blob([zip(files.map((f) => ({ name: f.name, bytes: stampText(f.name, f.text) })))], { type: "application/zip" });
const projectName = () => (store.project && store.project.name) || "";
const opts = () => ({ project: projectName(), version: app.version });

/** The export menu's actions. */
export function exportSkill(skill, kind) {
  const p = store.project;
  if (kind === "zip") { download(`${agentName(skill)}.zip`, asZip(skillFiles(skill, p, lessonOpts(skill, p))), "application/zip"); toast(`« ${agentName(skill)}.zip » : le dossier d'un skill d'agent (SKILL.md et ses références). Pour Claude Code, copiez le dossier dans .claude/skills/ du dépôt ou dans ~/.claude/skills/.`, "success", 9000); return; }
  if (kind === "md") { download(`${agentName(skill)}.md`, skillSingle(skill, p, lessonOpts(skill, p)), "text/markdown"); toast("Le skill en un seul fichier : joignez-le à une conversation avec votre assistant.", "success", 6000); return; }
  if (kind === "json") { download(`${agentName(skill)}.rules.json`, skillFiles(skill, p, lessonOpts(skill, p))[3].text, "application/json"); toast("rules.json : les règles pour un outil ; DynamiteOrbit.ai le relit avec ses règles maison.", "success", 6000); }
}
/** All the skills, one folder each, and a README that lists them. */
export async function exportAll() {
  const all = await loadSkills(SKILLS.map((s) => s.id)), p = store.project, files = all.flatMap((s) => skillFiles(s, p, lessonOpts(s, p)));
  const readme = ["# DynamiteOrbit.ai — skills", "", "One folder per trade, each an agent skill (SKILL.md with its frontmatter, references, rules.json). Copy a folder into `.claude/skills/` of a repository, or `~/.claude/skills/`, for Claude Code; or attach a SKILL.md to a chat.", "",
    ...all.map((s) => `- \`${agentName(s)}\` — ${s.title}`), ""].join("\n");
  download("dynamiteorbit-skills.zip", asZip([{ name: "README.md", text: readme }, ...files]), "application/zip");
  toast(`${all.length} skills dans « dynamiteorbit-skills.zip », avec les règles maison de ce projet.`, "success", 6000);
}

/** The texts of a file dropped or chosen : a .zip gives its .md and .json. → [{ name, text }] */
export async function textsOf(file) {
  if (/\.zip$/i.test(file.name)) { const r = await unzipTexts(new Uint8Array(await file.arrayBuffer())); return r.texts.filter((t) => /(SKILL\.md|rules\.json|\.md)$/i.test(t.name)); }
  return [{ name: file.name, text: await file.text() }];
}
/** The best reading of a set of texts for this skill : its rules.json first, else its SKILL.md, else the first that reads. */
export function readBest(skill, texts) {
  const mine = texts.filter((t) => t.name.includes(agentName(skill)) || !t.name.includes("orbit-"));
  for (const pick of [(t) => /rules\.json$/i.test(t.name), (t) => /SKILL\.md$/i.test(t.name), () => true]) for (const t of mine.filter(pick)) { const got = readSkillText(t.text); if (!got.error) return { ...got, from: t.name }; }
  for (const t of texts) { const got = readSkillText(t.text); if (!got.error) return { ...got, from: t.name }; }
  return { error: texts.length ? readSkillText(texts[0].text).error : "Fichier vide." };
}

/** What an import would do, drawn. */
export function planBox(skill, plan) {
  const n = planCount(plan), rule = (r, what, color) => el("li", { class: "skill-plan-row", style: { "--c": color } }, el("b", null, what), " ", levelChip(r.level || "should"), " ", el("span", null, r.text), r.why ? el("small", { class: "muted" }, ` — ${r.why}`) : null);
  return el("div", { class: "skill-plan", "data-skill-plan": "" },
    el("p", null, el("b", null, n ? `${n} changement${n > 1 ? "s" : ""}` : "Rien à appliquer"), plan.same ? el("span", { class: "muted" }, ` · ${plan.same} règle${plan.same > 1 ? "s" : ""} maison déjà là, telle${plan.same > 1 ? "s" : ""} quelle${plan.same > 1 ? "s" : ""}`) : null),
    el("ul", null,
      ...plan.add.map((r) => rule(r, r.replaces ? `Ajoutée · bonifie ${r.replaces}` : "Ajoutée", r.replaces ? "#7c3aed" : "#16a34a")),
      ...plan.change.map((c) => rule(c.after, `${c.id} réécrite`, "#d97706")),
      ...plan.bonify.map((b) => rule(b.rule, `${b.of} bonifiée`, "#7c3aed")),
      ...plan.off.map((id) => el("li", { class: "skill-plan-row", style: { "--c": "#55667c" } }, el("b", null, `${id} à Off`), el("span", { class: "muted" }, " — l'IA ne la suivra plus dans ce projet"))),
      ...plan.left.map((x) => el("li", { class: "skill-plan-row left", style: { "--c": "#b3261e" } }, el("b", null, "Écartée "), el("span", null, x.text), el("small", { class: "muted" }, ` — ${x.why}`)))));
}

/** The import window : a file chosen or dropped, or a text pasted ; the preview ; one step. o : { ai: true } for an answer of an AI (written in the journal), ask. */
export function openImport(skill, o = {}) {
  const ask = o.ai ? el("textarea", { rows: "2", "data-skill-ai-ask": "", placeholder: "Ce que l'IA doit faire avec ce skill : « bonifie-le avec nos leçons apprises : … », « relis-le contre IPC-7351 et propose ce qui manque », « écris nos règles maison pour un connecteur de puissance »…" }) : null;
  const answer = el("textarea", { rows: "8", spellcheck: false, "data-skill-answer": "", class: "mono-area", placeholder: o.ai ? "Collez ici la réponse de l'IA : un SKILL.md (lignes « - **ID** [MUST, house] … »), une section « House rules », ou un rules.json. Un fichier .md, .json ou .zip se dépose aussi ici." : "Collez un SKILL.md ou un rules.json, ou déposez un fichier .md, .json ou .zip ici." });
  const preview = el("div", { class: "skill-preview" }), pickFile = el("input", { type: "file", accept: ".md,.json,.zip,.txt", hidden: true, onChange: async (e) => { const f = e.target.files && e.target.files[0]; if (f) await takeFile(f); e.target.value = ""; } });
  let plan = null, from = "";
  async function takeFile(f) { try { const texts = await textsOf(f); const got = readBest(skill, texts); from = got.from || f.name; answer.value = (texts.find((t) => t.name === got.from) || texts[0] || { text: "" }).text; show(got); } catch (e) { preview.replaceChildren(el("p", { class: "form-error" }, e.message)); } }
  function show(got) {
    plan = null; if (!answer.value.trim()) { preview.replaceChildren(); return; }
    if (got.error) { preview.replaceChildren(el("p", { class: "form-error" }, got.error)); return; }
    plan = importPlan(skill, store.project, got); preview.replaceChildren(planBox(skill, plan));
  }
  answer.addEventListener("input", () => { from = ""; show(readSkillText(answer.value)); });
  answer.addEventListener("dragover", (e) => e.preventDefault());
  answer.addEventListener("drop", async (e) => { e.preventDefault(); const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) await takeFile(f); });
  function apply() {
    if (!plan || !planCount(plan)) { toast("Lisez d'abord un fichier qui apporte quelque chose.", "warn"); return; }
    const words = (ask && ask.value.trim()) || (o.ai ? `Skill « ${skill.fr} » relu par l'IA` : `Skill « ${skill.fr} » importé${from ? ` de ${from}` : ""}`);
    let done = null;
    store.commit(`Skill ${skill.id} : ${o.ai ? "réponse d'IA" : "import"} — ${planCount(plan)} changement(s)`, (x) => {
      const before = o.ai ? snapshotLists(x) : null; done = applyImport(x, skill, plan, { by: o.ai ? "IA" : undefined });
      if (before) journalChange(before, x, { ask: words });
    });
    m.close(); toast(`${done.added} ajoutée(s), ${done.changed} réécrite(s), ${done.bonified} bonifiée(s), ${done.off} à Off.${o.ai ? " Au journal des réponses d'IA : « Revenir à avant » la défait." : " Ctrl + Z défait l'import."}`, "success", 7000);
  }
  const copy = async () => { const ok = await copyText(skillPrompt(skill, ask ? ask.value : "")); toast(ok ? "Copié : collez-le dans l'assistant de votre choix, puis rapportez sa réponse ici." : "La copie n'a pas pu se faire.", ok ? "success" : "error"); };
  const m = modal(o.ai ? `Le skill « ${skill.fr} » avec une IA` : `Importer dans le skill « ${skill.fr} »`, [
    el("p", { class: "small" }, o.ai ? "Le skill entier — ses règles, vos règles maison, la revue, les sources — part avec votre demande. L'outil n'appelle aucune IA : copiez, collez dans l'assistant de votre choix, rapportez la réponse. Ce qui revient est montré règle par règle avant d'entrer, en une étape annulable." : "Un SKILL.md ou un rules.json exporté d'un autre projet, ou écrit par vous ou par une IA. Ce qui revient est montré règle par règle avant d'entrer, en une étape annulable."),
    ask ? [field("1. La demande", ask), el("div", { class: "form-actions", style: { justifyContent: "flex-start" } }, btn("Copier pour l'IA", copy, { primary: true, icon: "copy" }), btn("Le skill (.zip)", () => exportSkill(skill, "zip"), { icon: "download", tip: "Le dossier du skill, à joindre plutôt que de coller" }))] : null,
    el("h3", null, o.ai ? "2. La réponse" : "Le fichier"), answer, el("div", { class: "form-actions", style: { justifyContent: "flex-start" } }, btn("Choisir un fichier…", () => pickFile.click(), { icon: "upload" }), pickFile), preview,
    el("div", { class: "form-actions" }, btn("Annuler", () => m.close()), btn(o.ai ? "Appliquer la réponse" : "Importer", apply, { primary: true, icon: "check" })),
  ], { wide: true });
  if (o.file) takeFile(o.file);
  return m;
}

/** What the AI receives for a skill : the request, the way to answer, the skill in one file. */
export function skillPrompt(skill, request) {
  return [`Tu aides un bureau d'études à tenir le skill « ${skill.title} » de DynamiteOrbit.ai : les règles du métier qu'une IA suit pour concevoir ce genre d'artéfact, et qu'un expert relit.`, "",
    `DEMANDE : ${String(request || "").trim() || "(relire le skill et proposer les règles maison qui manquent, d'après la pratique de l'industrie)"}`, "",
    "COMMENT RÉPONDRE :",
    "- Rends SEULEMENT les règles que tu ajoutes ou changes, en Markdown, sous des titres « ### <section> » du skill (ou « ### House rules »), une règle par ligne :",
    "  `- **<ID>** [<MUST|SHOULD|TIP>, house] <la règle, en anglais, à l'impératif, une idée, nombres avec unités> — Why: <la panne ou le commentaire de revue qu'elle évite>`",
    "- Une règle nouvelle n'a pas d'id : `- [SHOULD, house] …`. Pour BONIFIER une règle de l'industrie, garde son id et donne ta version (`- **PCL-12** [MUST] …`) : elle deviendra une règle maison qui la remplace. Pour qu'une règle ne s'applique plus, liste son id sous « ## Not applied in this project ».",
    "- N'invente aucun chiffre : une valeur qui dépend du fournisseur est « typical » et dit d'où elle vient ; une norme que tu n'as pas lue ne se cite pas comme si tu l'avais lue.",
    "- Termine par une liste courte de ce qu'une personne doit vérifier.", "",
    "LE SKILL :", "```markdown", skillSingle(skill, store.project, lessonOpts(skill, store.project)).trimEnd(), "```"].join("\n");
}
/** The round trip with an AI (app.aiLoop for the key « skill:<id> »). */
export const openSkillAi = (skill) => openImport(skill, { ai: true });

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
/** The skill on paper, for its review — in the language it is read (shown : localize of core/skills.js), the English original beside. */
export function exportReview(skill, shown, kind) {
  const p = store.project, name = `${agentName(skill)}-revue${shown.lang === "fr" ? "-fr" : ""}`;
  if (kind === "md") { download(`${name}.md`, skillReviewMd(shown, p), "text/markdown"); return; }
  const model = { ...skillReviewDoc(shown, p, { date: new Date(), author: (p && ((p.drawing && p.drawing.drawnBy) || p.author)) || "" }), ...docMeta() };
  if (kind === "docx") download(`${name}.docx`, docx(model), DOCX); else download(`${name}.pdf`, pdfDoc(model), "application/pdf");
  toast(`La revue du skill « ${skill.fr} » : ${kind === "docx" ? "Word, pour l'annoter" : "PDF"}.`, "success", 4000);
}
/** The export / import row of the left panel. shown : the skill as it is read (French for the review). */
export function ioButtons(skill, shown = skill) {
  const pickFile = el("input", { type: "file", accept: ".md,.json,.zip,.txt", hidden: true, "data-skill-file": "", onChange: (e) => { const f = e.target.files && e.target.files[0]; if (f) openImport(skill, { file: f }); e.target.value = ""; } });
  return el("div", { class: "skill-io" },
    el("div", { class: "side-actions-row" },
      btn("SKILL.md (.zip)", () => exportSkill(skill, "zip"), { icon: "download", tip: "Le dossier d'un skill d'agent : SKILL.md, ses références et rules.json — pour Claude Code (.claude/skills/) ou votre propre agent", cls: "skill-export" }),
      btn("Un fichier (.md)", () => exportSkill(skill, "md"), { icon: "download", tip: "Tout le skill en un seul fichier, à joindre à une conversation" })),
    el("div", { class: "side-actions-row" },
      btn("rules.json", () => exportSkill(skill, "json"), { icon: "download", tip: "Les règles pour un outil — DynamiteOrbit.ai le relit avec ses règles maison" }),
      btn("Tous les skills (.zip)", () => exportAll(), { icon: "download", tip: "Un dossier par métier, avec les règles maison de ce projet" })),
    el("div", { class: "side-actions-row", "data-skill-review": "" },
      btn("Revue (Word)", () => exportReview(skill, shown, "docx"), { icon: "download", tip: `Le skill pour sa revue, ${shown.lang === "fr" ? "en français, l'original anglais à côté de chaque règle" : "en anglais"} — à annoter dans Word`, cls: "skill-review-docx" }),
      btn("PDF", () => exportReview(skill, shown, "pdf"), { icon: "pdf", tip: "Le même document en PDF" }),
      btn(".md", () => exportReview(skill, shown, "md"), { icon: "download", tip: "Le même en Markdown" })),
    el("div", { class: "side-actions-row" }, btn("Importer…", () => pickFile.click(), { icon: "upload", tip: "Un SKILL.md, un rules.json ou un .zip — exporté d'un autre projet, écrit par vous ou par une IA : aperçu règle par règle, puis une étape annulable", cls: "skill-import" }), pickFile),
    el("p", { class: "muted small" }, icon("info"), " L'export emporte vos règles maison ; l'import les ramène. Un dossier « orbit-… » se copie dans ", el("code", null, ".claude/skills/"), " pour Claude Code."));
}
