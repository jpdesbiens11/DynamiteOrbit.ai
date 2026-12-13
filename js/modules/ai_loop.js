/* DynamiteOrbit.ai — the AI round trip, as a dialogue : pick an artefact, say what you want done the way you would
   ask a technician or a trainee, copy the request with the artefact, paste the answer, read the list of changes,
   apply — or not. One undoable step ; the human stays in the loop. It works from every screen, on the artefact the
   screen shows or on any other artefact of the project : a part, an assembly, a board, or the whole project. */

import { loadSkills, skillsOfTarget } from "../skills/catalog.js";
import { skillBrief } from "../core/skills.js";
import { aiBlock } from "../core/memory.js";
import { el, btn, badge, toast, modal, copyText, download, icon } from "../core/dom.js";
import { aiBrief, aiRead, aiDiff } from "../core/ai_loop.js";
import { toDwiz } from "../core/dwiz.js";
import { dwizFileName } from "../core/dwiz_names.js";
import { store } from "../core/store.js";
import { validateSpec } from "../cad/build.js";
import { markAiDraft } from "../core/ai_draft.js";
import { markDrafts, changedKeys } from "../core/review.js";
import { adoptIteration } from "../core/first_design.js";
import { isSub, holds } from "../core/asm_levels.js";
import { snapshotLists, journalChange, planAnswer, planWords, planApplies, applyPlan } from "../core/ai_door.js";
import { routeAnswer, guardAnswer, stampIa, targetKind, KEPT_KEYS } from "../core/ai_answer.js";
import { planDisturbs } from "../core/ai_disturb.js";
import { planView, acceptOne } from "./ai_plan_view.js";
import { answerPicker, openExchange, dropOn } from "./answer_drop.js";
import { aiTargetOf, addressOf } from "../core/stairs.js";
import { journalBox } from "./ai_journal.js";
import { disturbs } from "../core/ai_disturb.js";
import { disturbBox } from "./ai_disturb_ui.js";
import { moreKey, moreDoc, moreCheck, moreApply, moreLabel, MORE_HELP } from "../core/ai_more.js";

/* What an answer changes goes back to « Brouillon IA » in the review ledger, inside the very step that applies it. */
let applying = null;
store.hooks.push((p) => { if (applying) markDrafts(p, applying); });
/* …and enters the journal of the AI answers, inside that same step : « Revenir à avant » can then undo this answer even after other changes (core/ai_door.js) */
let journaling = null;
store.hooks.push((p) => { if (journaling) journalChange(journaling.before, p, { ask: journaling.ask }); });
/** An answer applied by a screen that has its own round trip (flex, labels, photo, Labo…) : the same marks as the common loop — « Brouillon IA » on what
    it touches, and an entry in the journal, which « Revenir à avant » undoes even after other changes — inside the very step that applies it.
    own : the keys of the artefacts (« part:<id> », « assembly:<id> », « board:<id> ») ; ask : what the entry says ; fn : the change, ONE step of the store. */
export function applyAnswer(own, ask, fn) { applying = own; journaling = { before: snapshotLists(store.project), ask: ask || "" }; try { return fn(); } finally { applying = null; journaling = null; } }
/** The whole project, without its review ledger : the notes travel in the request, the ledger stays here. */
const shed = (d) => { delete d.review; delete d.mvp; delete d.team; delete d.talk; delete d.plm; delete d.aiJournal; delete d.history; return d; };      // the ledgers — review states, MVP iterations — stay here

const STEP_MARK = "(géométrie STEP importée, non modifiable)";
/** A copy fit for reading : the imported STEP geometry of a part is replaced by a note. */
function lighten(doc) {
  const d = JSON.parse(JSON.stringify(doc));
  for (const p of d.parts && Array.isArray(d.parts) && d.dw && /^project/.test(d.dw) ? d.parts : [d]) if (p && p.step && typeof p.step === "object" && String(p.step.text || "").length > 2000) p.step = STEP_MARK;
  return d;
}
/** Puts back what lighten() took away, part by part. */
function restoreSteps(doc, original) {
  const src = new Map((original.parts && /^project/.test(original.dw || "") ? original.parts : [original]).map((p) => [p.id, p]));
  for (const p of doc.parts && /^project/.test(doc.dw || "") ? doc.parts : [doc]) if (p && p.step === STEP_MARK) { if (src.get(p.id) && src.get(p.id).step) p.step = src.get(p.id).step; else delete p.step; }
  return doc;
}
const replace = (target, doc) => { for (const k of Object.keys(target)) if (k !== "id") delete target[k]; Object.assign(target, doc, { id: target.id }); };
const partCheck = (d) => { const v = validateSpec(d); return [...v.errors.map((t) => ({ severity: "block", text: `${d.id || "Pièce"} : ${t}` })), ...v.warnings.map((t) => ({ severity: "warn", text: `${d.id || "Pièce"} : ${t}` }))]; };
/* an instance names a part, or an assembly (a sub-assembly) : both must be in the project, and an assembly cannot contain itself */
const asmCheck = (d, parts, asms = store.assemblies) => { const find = (id) => (id === d.id ? d : asms.find((x) => x.id === id) || null);
  return [...(d.instances || []).filter((i) => !isSub(i) && !parts.has(i.part)).map((i) => ({ severity: "block", text: `${d.id} : la pièce « ${i.part} » n'existe pas dans le projet.` })),
    ...(d.instances || []).filter(isSub).map((i) => (!find(i.asm) ? `le sous-assemblage « ${i.asm} » n'existe pas dans le projet.` : i.asm === d.id || holds(find(i.asm), d.id, find) ? `le sous-assemblage « ${i.asm} » contient ${d.id} : un assemblage ne peut pas se contenir lui-même.` : null)).filter(Boolean).map((t) => ({ severity: "block", text: `${d.id} : ${t}` }))]; };

/** Every artefact of the open project that can make the round trip : [{ key, label, open() }]. */
export function aiTargets() {
  const p = store.project, out = [];
  if (!p) return out;
  for (const b of p.boards || []) out.push({ key: `board:${b.id}`, label: `Carte ${b.id} — ${b.name || ""}`, open: async () => { const { boardAiHelp, boardAiCheck } = await import("./pcba_out.js"); return { doc: b, title: `Confier la carte ${b.id} à l'IA`, help: boardAiHelp(), check: (d) => boardAiCheck(b, d), draft: (d) => markAiDraft(b, d, "board"), apply: (d) => store.updateBoard(b.id, (x) => replace(x, d), `Carte ${b.id} mise à jour par l'IA`) }; } });
  for (const a of p.assemblies || []) out.push({ key: `assembly:${a.id}`, label: `Assemblage ${a.id} — ${a.name || ""}`, open: async () => ({ doc: a, title: `Confier l'assemblage ${a.id} à l'IA`, help: ["Une ligne « place » par pièce posée ; une ligne « mate » par paire d'interfaces accouplées. Ne cite que des pièces du projet."],
    check: (d) => asmCheck(d, new Set(store.parts.map((x) => x.id))), apply: (d) => store.updateAssembly(a.id, (x) => replace(x, d), `Assemblage ${a.id} mis à jour par l'IA`) }) });
  for (const s of p.parts || []) out.push({ key: `part:${s.id}`, label: `Pièce ${s.id} — ${s.name || ""}`, open: async () => ({ doc: lighten(s), title: `Confier la pièce ${s.id} à l'IA`, help: ["Garde les « key » des interfaces : elles lient la pièce à ses voisines.", "Une cote s'écrit par un paramètre (param) plutôt que par un nombre répété."],
    check: partCheck, apply: (d) => store.updatePart(s.id, (x) => replace(x, restoreSteps(d, s)), `Pièce ${s.id} mise à jour par l'IA`) }) });
  out.push({ key: "project", label: `Projet entier — ${p.name || p.id}`, open: async () => ({ doc: shed(lighten(p)), title: "Confier le projet à l'IA",
    help: ["Le projet porte ses pièces, ses assemblages et ses cartes à la suite, chacun commençant par sa ligne « dwiz … » ; ses analyses (physics, simulation) sont dans le premier document.", "Ne retire aucun document sans que la demande le dise ; garde les numéros.", "Pour une analyse (physics), ne change que ses données d'entrée (inputs) : la plateforme recalcule ses résultats."],
    check: async (d) => {
      const notes = [], ids = new Set((d.parts || []).map((x) => x.id));
      for (const x of d.parts || []) notes.push(...partCheck(x.step === STEP_MARK ? { ...x, step: undefined } : x));
      for (const a of d.assemblies || []) notes.push(...asmCheck(a, ids, d.assemblies || []));
      if ((d.boards || []).length) { const { boardAiCheck } = await import("./pcba_out.js"); for (const b of d.boards) notes.push(...boardAiCheck((p.boards || []).find((q) => q.id === b.id) || { blocks: [] }, b).filter((n) => n.severity === "block").map((n) => ({ ...n, text: `${b.id} : ${n.text}` }))); }
      return notes;
    }, draft: (d) => { const all = { drafts: [], norms: [] }; for (const nb of d.boards || []) { const m = markAiDraft((p.boards || []).find((q) => q.id === nb.id) || {}, nb, "board"); all.drafts.push(...m.drafts.map((x) => ({ ...x, key: `${nb.id} ${x.key}` }))); all.norms.push(...m.norms); } return all; },
      apply: (d) => store.commit("Projet mis à jour par l'IA", (x) => { const before = JSON.parse(JSON.stringify(x)); replace(x, adoptIteration(before, restoreSteps(d, p))); markDrafts(x, changedKeys(before, x)); }) }) });
  return out;
}
/** The drawing sheet, the load case or the isolation settings of the screen (core/ai_more.js) : a target of its own, written in one step of the store,
    the screen told by `external` that the project changed under it (the Simulation keeps its case in hand). host : what the context package is built around. */
export function moreTarget(key) {
  const p = store.project, k = moreKey(key, p); if (!k) return null;
  const what = moreLabel(p, k), Up = what.charAt(0).toUpperCase() + what.slice(1);
  return { key, host: `${k.of}:${k.id}`, label: Up, open: async () => ({ doc: moreDoc(store.project, key), title: `Confier ${what} à l'IA`, help: MORE_HELP[k.kind],
    check: (d) => moreCheck(store.project, key, d), apply: (d) => store.commit(`${Up} : réponse de l'IA appliquée`, (x) => moreApply(x, key, d), { external: true }) }) };
}
/** Key of the artefact the current screen shows. */
export function currentAiTarget() { const { key, args } = addressOf(location.hash), t = aiTargetOf(key, args, store.project); return t ? t.key : "project"; }      // one rule for every screen : core/stairs.js

/** Several artefacts of one answer, applied as at the door of the Shop : ONE step of the store, written in the journal (core/ai_door.js applyPlan),
    what it touches back to « Brouillon IA » in the review ledger. */
function applyRows(rows, ask) {
  const n = rows.filter((r) => r.action === "create" || r.action === "modify").length, board = (rows.find((r) => r.kind === "board" && r.doc) || {}).id;      // a board that changes names itself : its twin follows (main.js)
  applying = rows.filter((r) => ["part", "assembly", "board"].includes(r.kind)).map((r) => `${r.kind}:${r.id}`);
  try { store.commit(`Réponse d'IA appliquée : ${planWords(rows)}`, (x) => { applyPlan(x, rows, { ask }); }, board ? { board } : {}); } finally { applying = null; }
  toast(`${n} artéfact${n > 1 ? "s" : ""} appliqué${n > 1 ? "s" : ""} — une seule étape : Ctrl + Z, ou « Revenir à avant » dans le journal.`, "success", 7000);
}

/** opts : { doc, title, help: [lines], check(newDoc) → [{ severity, text }] (may be async), draft(newDoc) → { drafts, norms }
    (tags what the answer adds or changes as « Brouillon IA »), apply(newDoc), targets, target }.
    The answer comes back pasted, or as a file — a .dwiz, a .json, a .zip of several artefacts — chosen or dropped on the window ; one reading for
    every door (core/ai_answer.js) : one document for this artefact is read here, several artefacts (or another one) are shown and applied as at the
    door of the Shop (the plan, artefact by artefact), a whole exchange package goes to its three-way reading. */
export function openAiLoop(opts) {
  const ask = el("textarea", { rows: 3, placeholder: "Ce que vous demanderiez à un technicien : « passe le régulateur à 2 A », « ajoute quatre trous M4 aux coins », « renomme les nets du bus CAN »…", style: { width: "100%" } });
  const answer = el("textarea", { rows: 7, placeholder: "Collez ici la réponse de l'IA (l'artéfact complet, commençant par « dwiz … ») — ou importez-la en fichier : .dwiz, .json, .zip.", spellcheck: false, "data-ai-answer": "", style: { width: "100%", fontFamily: "var(--mono, monospace)", fontSize: ".78rem" } });
  const out = el("div", { class: "ai-diff" }), go = btn("Importer les changements", null, { primary: true, icon: "check", disabled: true });
  const kind = targetKind(opts.target || "other");
  let next = null, turn = 0, m = null, plan = null, files = null, last = null;      // plan : the rows when the answer brings several artefacts ; files : the names of what was dropped or chosen ; last : what was read, to read it again
  const said = (skipped) => (skipped || []).map((x) => el("p", { class: "muted small" }, `Laissé de côté — ${x.name} : ${x.why}.`));
  const drawPlan = () => { out.replaceChildren(...(files ? [el("p", { class: "muted small", "data-ai-files": "" }, icon("upload"), ` Lu : ${files.join(", ")}`)] : []), ...said(plan.skipped), ...plan.errors.map((e) => el("p", { class: "form-error" }, `${e.from} : ${e.message}`)), el("p", { class: "atelier-hint" }, "La réponse porte plusieurs artéfacts, ou un autre que celui de l'écran : chacun est montré à la place où il se range, accepté ou refusé ligne par ligne, et appliqué en une étape."), ...planView(plan.rows, plan.dist, (r, on) => { plan.rows = acceptOne(plan.rows, r, on); drawPlan(); })); go.disabled = !planApplies(plan.rows.filter((r) => !r.off)); };
  /** One document for the artefact of the screen : the loop's own reading, its check, its list of changes. */
  const readOne = async (text, mine, skipped = []) => {
    const doc = aiRead(text);
    if (doc.id !== opts.doc.id) out.append(el("p", { class: "atelier-hint warn" }, `La réponse porte le numéro « ${doc.id} » : il est ramené à « ${opts.doc.id} ».`));
    doc.id = opts.doc.id; if (opts.doc.dw && !doc.dw) doc.dw = opts.doc.dw;
    const guard = kind === "other" ? { doc, conflicts: [] } : guardAnswer(kind, opts.doc, doc), safe = guard.doc;      // a locked element stays as it is ; a record is never rewritten (core/ai_guard.js)
    const notes = opts.check ? await opts.check(safe) : [], diff = aiDiff(opts.doc, safe);     // check() may complete the answer (a block built again) : the list shows the whole consequence
    if (mine !== turn) return;
    out.append(...said(skipped));
    out.append(el("p", null, el("b", null, diff.length ? `${diff.length} changement(s)` : "Aucun changement"), " ", ...["added", "changed", "removed"].map((k) => { const n = diff.filter((d) => d.kind === k).length; return n ? badge(`${n} ${{ added: "ajout(s)", changed: "modification(s)", removed: "retrait(s)" }[k]}`, { added: "ok", changed: "warn", removed: "danger" }[k]) : null; })));
    out.append(el("ul", { class: "small" }, diff.slice(0, 60).map((d) => el("li", { class: `ai-${d.kind}` }, d.text)), diff.length > 60 ? el("li", { class: "muted" }, `… et ${diff.length - 60} autres`) : null));
    for (const c of guard.conflicts) out.append(el("p", { class: "atelier-hint warn", "data-ai-locked": "" }, icon("lock"), ` ${c.why}`));
    for (const n of notes) out.append(el("p", { class: `atelier-hint ${n.severity === "info" ? "" : "warn"}` }, n.text, n.act ? el("span", null, " ", btn(n.act.label, async () => { await n.act.run(); if (last) route(last.texts, last.skipped); }, { small: true, icon: "plus", tip: "Fait ce qui manque, puis relit la réponse" })) : null));      // act : what the preview can make right here (a land pattern a board names, pcba_out.js)
    if (opts.disturb && diff.length) out.append(disturbBox(opts.disturb(safe)));      // what the change does to the rest of the product (core/ai_disturb.js)
    const dr = opts.draft ? opts.draft(JSON.parse(JSON.stringify(safe))) : null;      // an essai à blanc : what would arrive as a draft, which standards the answer names
    if (dr && dr.drafts.length) out.append(el("p", { class: "atelier-hint" }, `${dr.drafts.length} élément(s) de l'arbre fonctionnel arriveront en « Brouillon IA » (${dr.drafts.slice(0, 8).map((x) => x.key).join(", ")}${dr.drafts.length > 8 ? "…" : ""}) : à confirmer par un humain avant la revue.`));
    if (dr && dr.norms.length) out.append(el("p", { class: "atelier-hint warn" }, `Normes citées par l'IA : ${dr.norms.join(", ")}. Aucune n'est tenue pour référence tant que vous n'avez pas confirmé son édition et sa clause.`));
    if (diff.length && !notes.some((n) => n.severity === "block")) { next = safe; go.disabled = false; }
    else if (notes.some((n) => n.severity === "block")) out.append(el("p", { class: "form-error" }, "La réponse ne peut pas être appliquée telle quelle : corrigez-la ou redemandez-la."));
  };
  /** Whatever came back — pasted or files — read once (core/ai_answer.js). */
  const route = async (texts, skipped = []) => {
    const mine = ++turn; out.replaceChildren(); next = null; plan = null; go.disabled = true; last = { texts, skipped };
    if (!texts.length && !skipped.length) return;
    if (files) out.append(el("p", { class: "muted small", "data-ai-files": "" }, icon("upload"), ` Lu : ${files.join(", ")}`));
    try {
      const r = routeAnswer(texts, opts.target || "other", skipped);
      if (r.way === "exchange") { out.append(el("p", { class: "atelier-hint" }, "Paquet d'échange complet : il s'ouvre dans « Rapporter un paquet », lu en trois voies.")); openExchange(r.texts); return; }
      if (r.way === "none") { out.append(...said(r.skipped), ...r.errors.map((e) => el("p", { class: "form-error" }, `${e.from} : ${e.message}`))); return; }
      if (r.way === "one") { await readOne(r.text, mine, r.skipped); return; }
      const rows = planAnswer(store.project, r.docs); plan = { rows, dist: planDisturbs(store.project, rows), errors: r.errors, skipped: r.skipped }; drawPlan();
    } catch (e) { if (mine === turn) out.append(el("p", { class: "form-error" }, e.message)); }
  };
  const read = () => { files = null; return route(answer.value.trim() ? [{ name: "texte collé", text: answer.value }] : []); };
  const pickFile = answerPicker({ zones: [answer], onFiles: (r) => { files = r.names; answer.value = ""; route(r.texts, r.skipped); } });
  answer.addEventListener("input", read);
  const pick = opts.targets && opts.targets.length > 1 ? el("label", { class: "field" }, el("span", { class: "field-label" }, "Artéfact"), el("select", { onChange: async (e) => { const t = opts.targets.find((x) => x.key === e.target.value); if (!t) return; const text = ask.value; m.close(); const again = await openAiLoopFor(t.key); if (again && text) again.ask.value = text; } }, opts.targets.map((t) => el("option", { value: t.key, selected: t.key === opts.target }, t.label)))) : null;
  m = modal(opts.title || "Confier à l'IA", el("div", { class: "ai-loop" },
    opts.context ? el("p", { class: "atelier-hint" }, "La gamme calculée part avec l'artéfact, pour référence : l'IA peut l'annoter (notes par phase, points à discuter) ou modifier ce qui la produit.") : null,
    el("p", { class: "muted small" }, "Le même geste partout, comme sur DynamiteAgile : on copie pour l'IA, on travaille avec l'assistant de son choix, on réimporte avec un aperçu. L'artéfact part en texte lisible (.dwiz) ; rien ne quitte votre poste sans votre geste. Au retour, la vérification est un essai à blanc : chaque changement se voit avant d'être importé — une seule étape, annulable."),
    pick, opts.skills && (opts.skillIds || []).length ? el("p", { class: "muted small", "data-ai-skills": "" }, icon("library"), " Les règles du métier partent avec la demande — vos règles maison d'abord : ", ...(opts.skillIds || []).map(([k, fr], i) => [i ? " · " : "", el("a", { href: `#/skills/${encodeURIComponent(k)}`, onClick: () => m && m.close() }, `Skill « ${fr} »`)])) : null,
    el("h3", null, "1. Votre demande"), ask,
    el("div", { class: "form-actions", style: { justifyContent: "flex-start" } }, btn("Copier pour l'IA", async () => { await copyText(aiBrief(opts.doc, ask.value, opts.help || [], opts.context, aiBlock(store.project), opts.skills || "")); toast("Copié : collez-le dans votre assistant IA.", "success"); }, { primary: true, icon: "copy" }),
      btn("Télécharger l'artéfact (.dwiz)", () => download(dwizFileName(opts.doc), toDwiz(opts.doc), "text/plain"), { icon: "download" }),
      opts.ecoKey ? btn("Tout le contexte (.zip)", () => { m.close(); location.hash = `#/eco/${encodeURIComponent(opts.ecoKey)}${opts.from ? `/${encodeURIComponent(opts.from)}` : ""}`; }, { icon: "ecosystem", tip: "Le paquet d'écosystème : tout le produit, ce qui dépend de quoi, les vérifications, le cadre de conception et une entrevue — pour que l'IA voie les compromis" }) : null),
    el("h3", null, "2. Importer d'une IA"), answer, pickFile, out,
    el("div", { class: "form-actions" }, go), journalBox({ title: "Journal des réponses d'IA appliquées à ce projet" })), { wide: true });
  dropOn(m.box, pickFile.take);                                                  // a file dropped anywhere on the window
  go.addEventListener("click", () => { if (plan) { applyRows(plan.rows.filter((r) => !r.off), ask.value); m.close(); return; } if (!next) return; try { const dr = opts.draft ? opts.draft(next) : null; opts.apply(next); toast(dr && dr.drafts.length ? `Importé : ${dr.drafts.length} élément(s) en « Brouillon IA » à confirmer dans l'arbre fonctionnel${dr.norms.length ? `, ${dr.norms.length} norme(s) à confirmer` : ""}. Ctrl+Z pour revenir en arrière.` : "Changements importés (Ctrl+Z pour revenir en arrière).", "success", 7000); m.close(); } catch (e) { toast(e.message, "error"); } });
  return { ...m, ask, answer };
}

/** The round trip on one artefact of the project, with the list of the others to switch to.
    more : { help: [lines], context: text } — what the calling screen adds (a routing sheet given for reference…). */
export async function openAiLoopFor(key, more = {}) {
  if (!store.project) { toast("Ouvrez d'abord un projet.", "info"); return null; }
  const extra = moreTarget(key), targets = extra ? [extra, ...aiTargets()] : aiTargets(), t = targets.find((x) => x.key === key) || targets[targets.length - 1], o = await t.open();
  const apply = o.apply, own = t.key === "project" ? null : [t.key];           // the project marks its own changes, artefact by artefact
  let dlg = null;
  const art = /^(part|assembly|board):(.+)$/.exec(t.key), disturb = art ? (d) => disturbs(store.project, art[1], art[2], d) : null;
  /* what the answer brings carries origin « ia » ; the whole project keeps its records, its history and its journal (core/ai_guard.js) */
  const kind = targetKind(t.key), stamp = (d) => { if (kind === "other") return d; const now = kind === "project" ? store.project : art && (art[1] === "part" ? store.part(art[2]) : art[1] === "assembly" ? store.assembly(art[2]) : store.board(art[2]));
    if (kind === "project") for (const k of KEPT_KEYS) { if (now && now[k] !== undefined) d[k] = JSON.parse(JSON.stringify(now[k])); }
    return stampIa(kind, now || null, d); };
  const books = await loadSkills(skillsOfTarget(t.key, store.project)).catch(() => []), skillIds = books.map((sk) => [sk.id, sk.fr]), skills = books.map((sk) => skillBrief(sk, store.project)).join("\n\n");      // the rules of the trade the artefact follows, house rules first (core/skills.js)
  dlg = openAiLoop({ ...o, skills, skillIds, disturb, ecoKey: t.host || t.key, from: addressOf(location.hash).key, apply: (d) => { applying = own; journaling = { before: snapshotLists(store.project), ask: dlg ? dlg.ask.value : "" }; try { return apply(stamp(d)); } finally { applying = null; journaling = null; } }, help: [...(o.help || []), ...(more.help || [])], context: more.context || "", targets, target: t.key });
  if (more.ask && dlg) dlg.ask.value = more.ask;                                // the note of the review becomes the request
  return dlg;
}
/** The round trip for whatever the current screen shows : a board, a part, an assembly — otherwise the whole project. */
export const openCurrentAiLoop = () => openAiLoopFor(currentAiTarget());
