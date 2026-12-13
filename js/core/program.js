/* DynamiteOrbit.ai — the PROGRAM CHARTER, beside the ICD (JP, 5 décembre 2026 : « orchestrer des projets plus complexes… donner à Claude les bons
   intrants pour vraiment créer des produits complets avec moins de flou… des sous-composantes gérables par une startup de 5 personnes associée à
   un OEM en mode ultra-rapide » ; 6 décembre, par menu : « Orchestrer un produit complet » — the step (2) : « le cadre de programme — coût cible,
   volumes, procédés et fournisseurs, normes applicables, délai — et les budgets masse / coût / puissance / thermique que les lots se partageront »).
   The usage followed : the PROGRAM CHARTER of project management (the target cost, the volumes, the schedule, the constraints a programme starts
   from) and the TECHNICAL BUDGETS of systems engineering (a mass, power or cost budget held at the level of the product, allocated to the work
   packages, its margin tracked). Repris de mémoire : aucun gabarit publié n'a été relu (registre des sources, « program-charter »).
   project.program = { title, rev ("A"…), rows: [{ id (PRG-001), kind (PROGRAM_KINDS), title, value, unit?, limit? (a number : the budget of a
   budget kind, in its unit), source, sure, reqs: [key], off?, note?, uid? }], revisions: [{ rev, at, by, note, rows }] }. The rows ARE the draft of
   the next revision ; a frozen revision never changes. A value the tool or an AI proposes is an example (`sure` false) until a person confirms it —
   an answer of an AI never confirms. A margin is read against the product : the mass from the kernel (the screen hands the masses), the cost of
   the components of the boards when their library has prices. Pure : no page, no store. */

import { nextRevision } from "./review.js";
import { autoNote } from "./memory_auto.js";
import { scopeOf } from "./lca.js";
import { productBoards } from "../pcba/board_role.js";
import { boardBom } from "../pcba/model.js";
import { LIBRARY } from "../pcba/library.js";

/** The kinds of line, as the trade names them. budget : the kind is a technical budget — its line carries a `limit` the work packages share. */
export const PROGRAM_KINDS = {
  cost: { label: "Target cost", fr: "Coût cible", hint: "le coût unitaire visé, à la quantité dite", icon: "report", color: "#16a34a", budget: "cost", unit: "$" },
  volume: { label: "Volumes", fr: "Volumes", hint: "les quantités par an, la montée en cadence, les échantillons", icon: "flow", color: "#0891b2" },
  process: { label: "Processes & suppliers", fr: "Procédés et fournisseurs", hint: "les procédés visés et les fournisseurs pressentis", icon: "mill", color: "#475569" },
  standard: { label: "Applicable standards", fr: "Normes applicables", hint: "les normes que le produit doit tenir, et celles que le projet possède", icon: "library", color: "#7c3aed" },
  schedule: { label: "Schedule", fr: "Délai et jalons", hint: "les dates : échantillons, essais, revue de l'OEM, production", icon: "hourglass", color: "#a16207" },
  mass: { label: "Mass budget", fr: "Budget de masse", hint: "la masse du produit, à partager entre les lots", icon: "part", color: "#2563eb", budget: "mass", unit: "kg" },
  power: { label: "Power budget", fr: "Budget de puissance", hint: "la puissance consommée, à partager entre les lots", icon: "power", color: "#ea580c", budget: "power", unit: "W" },
  thermal: { label: "Thermal budget", fr: "Budget thermique", hint: "la chaleur à évacuer, à partager entre les lots", icon: "thermal", color: "#dc2626", budget: "thermal", unit: "W" },
};
/** The budgets, as the work packages share them. */
export const BUDGETS = Object.entries(PROGRAM_KINDS).filter(([, K]) => K.budget).map(([k, K]) => ({ id: K.budget, kind: k, label: K.label, fr: K.fr, unit: K.unit, color: K.color, icon: K.icon }));
export const PROGRAM_STATES = { draft: { fr: "En travail", tone: "neutral" }, frozen: { fr: "Gelé", tone: "ok" }, changed: { fr: "Modifié depuis le gel", tone: "warn" } };

const clone = (x) => JSON.parse(JSON.stringify(x));
const clean = (s, n = 400) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const num = (v) => { const n = typeof v === "number" ? v : parseFloat(String(v ?? "").replace(",", ".")); return Number.isFinite(n) ? n : null; };
/** The program charter of a project, read with its defaults (nothing written). */
export function programOf(project) {
  const I = (project && project.program) || {};
  return { title: I.title || "", rev: I.rev || "A", rows: Array.isArray(I.rows) ? I.rows : [], revisions: Array.isArray(I.revisions) ? I.revisions : [] };
}
function own(project) { const I = (project.program = project.program && typeof project.program === "object" ? project.program : {}); I.rows = Array.isArray(I.rows) ? I.rows : []; I.revisions = Array.isArray(I.revisions) ? I.revisions : []; I.rev = I.rev || "A"; return I; }
const nextId = (rows) => `PRG-${String(rows.reduce((m, r) => Math.max(m, Number(String(r.id).replace(/\D/g, "")) || 0), 0) + 1).padStart(3, "0")}`;
const agreed = (r) => { const { uid, origin, locked, ...rest } = r || {}; return JSON.stringify(rest); };

/** Add a line. o : { kind, title, value, unit, limit, source, sure, reqs, note } → the line */
export function addProgramRow(project, o = {}) {
  const I = own(project), kind = PROGRAM_KINDS[o.kind] ? o.kind : "cost", K = PROGRAM_KINDS[kind], lim = num(o.limit);
  const r = { id: nextId(I.rows), kind, title: clean(o.title, 160) || K.fr, value: clean(o.value), ...(o.unit || K.unit ? { unit: clean(o.unit || K.unit, 20) } : {}),
    ...(K.budget && lim !== null ? { limit: lim } : {}), source: clean(o.source, 200), sure: !!o.sure,
    ...(Array.isArray(o.reqs) && o.reqs.length ? { reqs: o.reqs.map(String) } : {}), ...(o.note ? { note: clean(o.note, 600) } : {}) };
  I.rows.push(r); return r;
}
/** Change a line ; « sure » is a person's confirmation. → the line, or null */
export function setProgramRow(project, id, patch = {}) {
  const r = own(project).rows.find((x) => x.id === id); if (!r) return null;
  for (const k of ["title", "value", "unit", "source", "note"]) if (patch[k] !== undefined) r[k] = clean(patch[k], k === "note" ? 600 : k === "title" ? 160 : 400);
  if (patch.kind && PROGRAM_KINDS[patch.kind]) r.kind = patch.kind;
  if (patch.limit !== undefined) { const n = num(patch.limit); if (n === null) delete r.limit; else r.limit = n; }
  if (patch.sure !== undefined) r.sure = !!patch.sure; if (patch.off !== undefined) { if (patch.off) r.off = true; else delete r.off; }
  if (patch.reqs !== undefined) { const l = (patch.reqs || []).map(String).filter(Boolean); if (l.length) r.reqs = l; else delete r.reqs; }
  return r;
}
/** A copy, born Off, right after its line. */
export function copyProgramRow(project, id) { const I = own(project), r = I.rows.find((x) => x.id === id); if (!r) return null; const { uid, ...rest } = r, c = { ...clone(rest), id: nextId(I.rows), off: true }; I.rows.splice(I.rows.indexOf(r) + 1, 0, c); return c; }
export function removeProgramRow(project, id) { const I = own(project), n = I.rows.length; I.rows = I.rows.filter((x) => x.id !== id); return I.rows.length < n; }

/** Where the charter stands : a draft, frozen, or changed since its freeze. → { state, rev, last, changed: [id] } */
export function programState(project) {
  const I = programOf(project), last = I.revisions.at(-1) || null;
  if (!last) return { state: "draft", rev: I.rev, last: null, changed: I.rows.map((r) => r.id) };
  const was = new Map(last.rows.map((r) => [r.id, agreed(r)])), now = new Map(I.rows.map((r) => [r.id, agreed(r)]));
  const changed = [...new Set([...now.keys(), ...was.keys()])].filter((id) => was.get(id) !== now.get(id));
  return { state: changed.length ? "changed" : "frozen", rev: changed.length ? I.rev : last.rev, last, changed };
}
/** Freeze the charter under its revision, as the ICD : a line still an example cannot be frozen ; who freezes is said. → { ok, why, rev } */
export function freezeProgram(project, o = {}) {
  const I = own(project), S = programState(project), open = I.rows.filter((r) => !r.off && !r.sure);
  if (!I.rows.length) return { ok: false, why: "Le cadre de programme n'a aucune ligne." };
  if (S.state === "frozen") return { ok: false, why: `Le cadre est déjà gelé en révision ${S.rev} : rien n'a changé depuis.` };
  if (open.length) return { ok: false, why: `${open.length} ligne${open.length > 1 ? "s sont" : " est"} encore un exemple (${open.slice(0, 4).map((r) => r.id).join(", ")}) : à confirmer avant de geler.` };
  if (!clean(o.by)) return { ok: false, why: "Qui gèle le cadre ? Son nom est demandé." };
  const rev = I.revisions.length ? nextRevision(I.revisions.at(-1).rev) : I.rev || "A", at = o.when || new Date().toISOString();
  I.revisions.push({ rev, at, by: clean(o.by, 80), note: clean(o.note, 400), rows: clone(I.rows) }); I.rev = nextRevision(rev);
  autoNote(project, { type: "program-freeze", rev, by: clean(o.by, 80), note: clean(o.note, 400), rows: I.rows.length }, { now: at });
  return { ok: true, why: "", rev };
}

/* ---------- the margins : each budget read against the product ---------- */
/** The mass of the product from the masses the kernel gave (the screen builds the parts) : the assembly the DFE analyses, part by part, a bought
    part by the mass of its library. masses : { partId: { g } | number } → { kg, missing: [partId], scope } */
export function productMass(project, masses = {}) {
  const sc = scopeOf(project), parts = new Map(((project && project.parts) || []).map((p) => [p.id, p])), missing = []; let g = 0;
  for (const [id, n] of sc.counts) {
    const p = parts.get(id); if (!p || !n) continue; const m = masses[id], each = typeof m === "number" ? m : (m && m.g) || (p.library && Array.isArray(p.library.mass) ? p.library.mass[0] : 0);
    if (each > 0) g += each * n; else missing.push(id);
  }
  return { kg: g / 1000, missing, scope: sc.asm ? sc.asm.id : "" };
}
/** The cost of the components of the product boards, by the prices their library gives (indicative : the platform's library, then the copy each
    board keeps of the project's library). → { cost, boards: [{ id, cost, unpriced }], unpriced } */
export function productCost(project) {
  const boards = productBoards(project || {}).map((b) => {
    const bom = boardBom(b, LIBRARY), unpriced = bom.filter((l) => !l.dnp && !(l.price > 0)).reduce((s, l) => s + l.qty, 0);
    return { id: b.id, cost: bom.reduce((s, l) => s + l.total, 0), unpriced };
  });
  return { cost: boards.reduce((s, b) => s + b.cost, 0), boards, unpriced: boards.reduce((s, b) => s + b.unpriced, 0) };
}
/** Each budget of the charter : its limit, what the work packages take of it (core/lots.js hands `allocated`), what the product measures, its
    margin. measured : { mass (kg), cost, power, thermal } — what the screen could read ; missing a value, the margin is not read and it is said.
    → [{ id, kind, row, limit, unit, allocated, measured, how, margin (limit − measured, or null), state: "ok" | "tight" | "over" | "unread" | "none" }] */
export function programMargins(project, o = {}) {
  const rows = programOf(project).rows.filter((r) => !r.off), measured = o.measured || {}, allocated = o.allocated || {};
  return BUDGETS.map((B) => {
    const row = rows.find((r) => r.kind === B.kind && Number.isFinite(r.limit)) || null, limit = row ? row.limit : null, m = measured[B.id];
    const val = m && Number.isFinite(m.value) ? m.value : null, margin = limit !== null && val !== null ? limit - val : null;
    const state = limit === null ? "none" : val === null ? "unread" : margin < 0 ? "over" : margin < 0.1 * limit ? "tight" : "ok";
    return { id: B.id, kind: B.kind, label: B.label, fr: B.fr, color: B.color, icon: B.icon, row: row ? row.id : null, limit, unit: row ? row.unit || B.unit : B.unit,
      allocated: allocated[B.id] || 0, measured: val, how: (m && m.how) || HOW[B.id], margin, state };
  });
}
const HOW = { mass: "la masse du produit se lit du noyau : « Lire la masse du produit »", cost: "le coût se lit des prix de la bibliothèque des cartes — aucun prix connu", power: "la puissance consommée ne se lit pas du produit : à mesurer au banc, ou à tirer d'un lot", thermal: "la chaleur à évacuer ne se lit pas du produit : à tirer de la Simulation ou du banc" };
export const MARGIN_STATES = { ok: { fr: "Marge", tone: "ok" }, tight: { fr: "Marge faible (< 10 %)", tone: "warn" }, over: { fr: "Dépassé", tone: "bad" }, unread: { fr: "Non lu", tone: "neutral" }, none: { fr: "Sans budget", tone: "neutral" } };

/** What a line ties to : its requirements, whether they exist. → [{ kind, key, ok, text }] */
export function programLinks(project, row) {
  const reqs = (project && project.reqs && project.reqs.rows) || [];
  return (row.reqs || []).map((k) => { const r = reqs.find((x) => (x.key || x.external_id) === k); return { kind: "req", key: k, ok: !!r, text: r ? `${k} — ${r.title || r.statement || ""}`.slice(0, 120) : `${k} : exigence absente du projet` }; });
}

/** What the guide says on the charter. o : { margins } (programMargins) → [{ level, text, id? }] */
export function programGuide(project, o = {}) {
  const I = programOf(project), out = [], live = I.rows.filter((r) => !r.off), S = programState(project);
  if (!I.rows.length) return [{ level: "tip", text: "Aucun cadre de programme : coût cible, volumes, procédés et fournisseurs, normes, délai et les budgets que les lots se partageront se tiennent ici, chaque ligne avec sa source." }];
  if (!live.length) out.push({ level: "warn", text: "Toutes les lignes du cadre sont à Off : rien ne compte." });
  for (const r of live) {
    const K = PROGRAM_KINDS[r.kind] || {};
    if (!r.value && !(K.budget && Number.isFinite(r.limit))) out.push({ level: "todo", id: r.id, text: `${r.id} « ${r.title} » : la valeur manque.` });
    if (K.budget && !Number.isFinite(r.limit)) out.push({ level: "todo", id: r.id, text: `${r.id} « ${r.title} » : un budget a une limite en nombre (${K.unit}) — les lots s'y partagent.` });
    if (!r.source) out.push({ level: "todo", id: r.id, text: `${r.id} « ${r.title} » : d'où vient cette valeur (l'OEM, le plan d'affaires, une norme) ?` });
    if (!r.sure) out.push({ level: "warn", id: r.id, text: `${r.id} « ${r.title} » : une valeur d'exemple, à confirmer.` });
    for (const l of programLinks(project, r)) if (!l.ok) out.push({ level: "error", id: r.id, text: `${r.id} : ${l.text}.` });
  }
  for (const m of o.margins || []) {
    if (m.state === "over") out.push({ level: "error", id: m.row, text: `${m.label} : le produit mesure ${fmt(m.measured)} ${m.unit} pour un budget de ${fmt(m.limit)} ${m.unit} — dépassé de ${fmt(-m.margin)} ${m.unit}.` });
    if (m.state === "tight") out.push({ level: "warn", id: m.row, text: `${m.label} : il reste ${fmt(m.margin)} ${m.unit} sur ${fmt(m.limit)} ${m.unit} — moins de 10 % de marge.` });
    if (m.limit !== null && m.allocated > m.limit + 1e-9) out.push({ level: "error", id: m.row, text: `${m.label} : les lots se partagent ${fmt(m.allocated)} ${m.unit}, plus que le budget de ${fmt(m.limit)} ${m.unit}.` });
  }
  for (const k of ["cost", "schedule", "mass"]) if (!live.some((r) => r.kind === k)) out.push({ level: "tip", text: `Aucune ligne « ${PROGRAM_KINDS[k].fr} » : un programme en a d'ordinaire.` });
  if (S.state === "draft") out.push({ level: "tip", text: `Le cadre n'est pas encore gelé : « Geler la révision ${I.rev} » quand il est convenu.` });
  if (S.state === "changed") out.push({ level: "warn", text: `${S.changed.length} ligne${S.changed.length > 1 ? "s ont" : " a"} changé depuis la révision ${S.last.rev} : la révision ${I.rev} est en travail.` });
  return out;
}
export const fmt = (v) => (v === null || v === undefined || !Number.isFinite(v) ? "—" : Math.abs(v) >= 100 ? String(Math.round(v)) : String(Math.round(v * 100) / 100).replace(".", ","));

/** The lines of the report : [[id, nature, titre, valeur, source, état, exigences]] */
export function programRows(project) {
  const S = programState(project);
  return programOf(project).rows.map((r) => [r.id, PROGRAM_KINDS[r.kind] ? PROGRAM_KINDS[r.kind].label : r.kind, r.title,
    `${r.value || ""}${Number.isFinite(r.limit) ? `${r.value ? " · " : ""}≤ ${fmt(r.limit)}` : ""}${r.unit ? ` ${r.unit}` : ""}`.trim() || "—", r.source || "—",
    r.off ? "Off" : !r.sure ? "exemple" : S.changed.includes(r.id) ? "changée" : "gelée", programLinks(project, r).map((l) => `${l.ok ? "" : "✗ "}${l.key}`).join(", ") || "—"]);
}
/** The block a prompt carries : the frame the work is held to (core/lots.js). */
export function programBlock(project) {
  const I = programOf(project), live = I.rows.filter((r) => !r.off); if (!live.length) return "";
  const S = programState(project);
  return [`## Cadre de programme (rév. ${S.rev}, ${PROGRAM_STATES[S.state].fr.toLowerCase()})`, "",
    ...live.map((r) => `- ${r.id} ${(PROGRAM_KINDS[r.kind] || {}).label || r.kind} — ${r.title} : ${r.value || ""}${Number.isFinite(r.limit) ? ` (budget ≤ ${fmt(r.limit)} ${r.unit || ""})` : r.unit ? ` ${r.unit}` : ""}${r.sure ? "" : " [EXEMPLE, à confirmer]"} — source : ${r.source || "à dire"}`), ""].join("\n");
}

/* ---------- the AI round trip (core/ai_more.js) ---------- */
export function programDoc(project) { const I = programOf(project), S = programState(project); return { dw: "program/1", id: "program", title: I.title, rev: I.rev, state: S.state, frozen: I.revisions.map((r) => r.rev), rows: clone(I.rows) }; }
/** What is wrong with an answer. → [{ severity, text }] */
export function programCheck(project, d) {
  const out = [], block = (text) => out.push({ severity: "block", text }), warn = (text) => out.push({ severity: "warn", text });
  if (!d || !Array.isArray(d.rows)) { block("Un cadre de programme porte ses lignes dans « rows »."); return out; }
  const ids = new Set(), was = new Map(programOf(project).rows.map((r) => [r.id, r]));
  for (const r of d.rows) {
    if (!r || !r.id) { block("Une ligne sans « id »."); continue; } if (ids.has(r.id)) block(`${r.id} est donnée deux fois.`); ids.add(r.id);
    if (!PROGRAM_KINDS[r.kind]) block(`${r.id} : nature « ${r.kind} » inconnue (${Object.keys(PROGRAM_KINDS).join(", ")}).`);
    if (r.limit !== undefined && num(r.limit) === null) block(`${r.id} : « limit » est un nombre.`);
    const w = was.get(r.id); if (r.sure && !(w && w.sure && w.value === r.value && w.limit === r.limit)) warn(`${r.id} : une réponse d'IA ne confirme pas une valeur — elle revient à confirmer.`);
  }
  if (d.frozen && JSON.stringify(d.frozen) !== JSON.stringify(programOf(project).revisions.map((r) => r.rev))) warn("Les révisions gelées ne changent pas : la réponse ne peut ni en ajouter ni en retirer.");
  return out;
}
/** Write an answer : its lines become the draft of the next revision ; a value a person did not confirm is an example again. */
export function programApply(project, d) {
  const I = own(project), was = new Map(I.rows.map((r) => [r.id, r]));
  I.rows = d.rows.filter((r) => r && r.id && PROGRAM_KINDS[r.kind]).map((r) => {
    const w = was.get(r.id), { sure, limit, ...rest } = clone(r), lim = num(limit), keep = w && w.sure && w.value === r.value && (w.limit ?? null) === lim;
    return { ...rest, ...(lim !== null ? { limit: lim } : {}), sure: !!keep };
  });
  if (typeof d.title === "string") I.title = clean(d.title, 160);
  return I;
}
export const PROGRAM_HELP = [
  "Le cadre de programme tient ce dont le produit part : kind cost (coût cible), volume, process (procédés et fournisseurs), standard (normes), schedule (délai), et les budgets mass, power, thermal — une ligne de budget porte « limit », un nombre dans son unité, que les lots se partagent.",
  "Garde les id (PRG-001…) et les uid ; une ligne nouvelle prend l'id suivant. Chaque ligne dit sa source. Une valeur que tu proposes est un exemple : la personne la confirme.",
  "reqs : les exigences qui portent la ligne. Les révisions gelées (frozen) ne changent jamais : ce que tu changes va dans la révision en travail.",
];
