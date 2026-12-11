/* DynamiteOrbit.ai — the LIBRARY OF SOURCES of a project (the step (3) of « Orchestrer un produit complet », JP, 6 décembre 2026 : « la bibliothèque
   de sources du projet — datasheets, normes possédées, guides de l'OEM, chacune avec comment elle a été lue, confidentielle, au projet »).
   The platform has its own register of sources (core/methods.js : what the TOOL relies on). This one is the PROJECT's : the documents a design
   rests on — the datasheet of a chosen part, a standard the company owns, the guide the OEM sent. Each says how it was read (the words of the
   register : read, page, excerpt, typed, unread), who read it and when, what it covers ; the tool finds what cites it — a line of the ICD, of the
   program charter, a requirement, a house rule, a part, a board, a work package — by its id (SRC-004) or by its reference (« ICD-RVR-001 »).
   CONFIDENTIAL : it lives in the project (its .dwiz, its Drive), never in the platform. A file is cited by its reference — its name, its SHA-256,
   its link in Drive —, never copied : nothing of its text enters the project.
   project.sources = { rows: [{ id (SRC-001), kind (SOURCE_KINDS), title, ref?, publisher?, covers?, how (read | page | excerpt | typed | unread),
   by?, at? (AAAA-MM-JJ), owned? (the project holds a copy), file?: { name, sha256, size }, link?, note?, off?, uid? }] }.
   What a person read is hers : an answer of an AI never says a source was read (how, by, at and the file stay as the person wrote them).
   Pure : no page, no store. */

import { METHOD_HOW } from "./methods.js";

export const SOURCE_KINDS = {
  datasheet: { label: "Datasheet", fr: "Fiche technique", hint: "la fiche d'un composant, d'une matière, d'une cell : la page fait foi", icon: "chip", color: "#16a34a" },
  standard: { label: "Standard", fr: "Norme", hint: "une norme que le produit doit tenir — possédée ou citée par sa désignation", icon: "report", color: "#7c3aed" },
  oem: { label: "OEM document", fr: "Document de l'OEM", hint: "ce que l'intégrateur envoie : son ICD, ses exigences, son guide de conception", icon: "link", color: "#be123c" },
  guide: { label: "Design guide", fr: "Guide de conception", hint: "le guide d'un fournisseur, d'un atelier, d'un procédé", icon: "library", color: "#2563eb" },
  test: { label: "Test report", fr: "Rapport d'essai", hint: "un essai fait : au labo, chez un fournisseur, chez l'OEM", icon: "sensor", color: "#0891b2" },
  other: { label: "Other", fr: "Autre", hint: "un article, une note, un courriel qui fait foi", icon: "info", color: "#64748b" },
};
/** The ways a source was read, in the words of the register (core/methods.js METHOD_HOW). */
export const SOURCE_HOW = ["read", "page", "excerpt", "typed", "unread"];
export const howWord = (k) => (METHOD_HOW[k] || METHOD_HOW.none).label;

const clone = (x) => JSON.parse(JSON.stringify(x));
const clean = (s, n = 400) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const day = (s) => { const m = /^(\d{4}-\d{2}-\d{2})/.exec(String(s || "")); return m ? m[1] : ""; };
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** The library of a project, read with its defaults (nothing written). */
export function sourcesOf(project) { const S = (project && project.sources) || {}; return { rows: Array.isArray(S.rows) ? S.rows : [] }; }
function own(project) { const S = (project.sources = project.sources && typeof project.sources === "object" ? project.sources : {}); S.rows = Array.isArray(S.rows) ? S.rows : []; return S; }
const nextId = (rows) => `SRC-${String(rows.reduce((m, r) => Math.max(m, Number(String(r.id).replace(/\D/g, "")) || 0), 0) + 1).padStart(3, "0")}`;
const FIELDS = { title: 200, ref: 120, publisher: 120, covers: 600, by: 80, link: 600, note: 600 };

/** Add a source. o : { kind, title, ref, publisher, covers, how, by, at, owned, link, note } → the source */
export function addSource(project, o = {}) {
  const S = own(project), kind = SOURCE_KINDS[o.kind] ? o.kind : "datasheet", r = { id: nextId(S.rows), kind, title: clean(o.title, 200) || SOURCE_KINDS[kind].fr, how: SOURCE_HOW.includes(o.how) ? o.how : "unread" };
  for (const k of ["ref", "publisher", "covers", "by", "link", "note"]) if (clean(o[k])) r[k] = clean(o[k], FIELDS[k]);
  if (day(o.at)) r.at = day(o.at); if (o.owned) r.owned = true;
  S.rows.push(r); return r;
}
/** Change a source. → the source, or null */
export function setSource(project, id, patch = {}) {
  const r = own(project).rows.find((x) => x.id === id); if (!r) return null;
  for (const k of Object.keys(FIELDS)) if (patch[k] !== undefined) { const v = clean(patch[k], FIELDS[k]); if (v || k === "title") r[k] = v || r[k]; else delete r[k]; }
  if (patch.kind && SOURCE_KINDS[patch.kind]) r.kind = patch.kind;
  if (patch.how !== undefined && SOURCE_HOW.includes(patch.how)) r.how = patch.how;
  if (patch.at !== undefined) { if (day(patch.at)) r.at = day(patch.at); else delete r.at; }
  for (const k of ["owned", "off"]) if (patch[k] !== undefined) { if (patch[k]) r[k] = true; else delete r[k]; }
  if (patch.file !== undefined) { const f = patch.file; if (f && f.name) r.file = { name: clean(f.name, 200), ...(/^[0-9a-f]{64}$/.test(f.sha256 || "") ? { sha256: f.sha256 } : {}), ...(Number.isFinite(f.size) ? { size: f.size } : {}) }; else delete r.file; }
  return r;
}
/** A copy, born Off, right after its source ; the reading is not copied (who read it read the original). */
export function copySource(project, id) { const S = own(project), r = S.rows.find((x) => x.id === id); if (!r) return null; const { uid, by, at, ...rest } = r, c = { ...clone(rest), id: nextId(S.rows), how: "unread", off: true }; S.rows.splice(S.rows.indexOf(r) + 1, 0, c); return c; }
export function removeSource(project, id) { const S = own(project), n = S.rows.length; S.rows = S.rows.filter((x) => x.id !== id); return S.rows.length < n; }

/* ---------- what cites a source ---------- */
/** The places of the project a source can be cited in : [{ kind, key, label, hash, text }]. */
function places(project) {
  const P = project || {}, out = [], put = (kind, key, label, hash, v) => out.push({ kind, key, label, hash, text: typeof v === "string" ? v : JSON.stringify(v ?? "") });
  for (const r of ((P.icd && P.icd.rows) || [])) put("icd", `icd:${r.id}`, `ICD ${r.id} — ${r.title || ""}`, `#/icd/${encodeURIComponent(r.id)}`, [r.source, r.note, r.value]);
  for (const r of ((P.program && P.program.rows) || [])) put("program", `program:${r.id}`, `Cadre ${r.id} — ${r.title || ""}`, `#/program/${encodeURIComponent(r.id)}`, [r.source, r.note, r.value]);
  for (const r of ((P.reqs && P.reqs.rows) || [])) put("req", `req:${r.key || r.external_id}`, `Exigence ${r.key || r.external_id}`, "#/mreq", [r.source, r.source_doc, r.statement, r.rationale, r.acceptance_criteria]);
  for (const [sk, L] of Object.entries((P.skills && typeof P.skills === "object" && P.skills) || {})) for (const r of (L && L.own) || []) put("rule", `rule:${r.id}`, `Règle maison ${r.id}`, `#/skills/${encodeURIComponent(sk)}`, r);
  for (const x of P.parts || []) put("part", `part:${x.id}`, `Pièce ${x.id} — ${x.name || ""}`, `#/parts/${encodeURIComponent(x.id)}`, { ...x, step: undefined });
  for (const x of P.assemblies || []) put("assembly", `assembly:${x.id}`, `Assemblage ${x.id}`, `#/assembly/${encodeURIComponent(x.id)}`, x);
  for (const x of P.boards || []) put("board", `board:${x.id}`, `Carte ${x.id}`, `#/pcba/${encodeURIComponent(x.id)}`, { id: x.id, name: x.name, description: x.description, functions: x.functions, blocks: x.blocks, parts: x.parts, notes: x.notes });
  for (const x of P.software || []) put("software", `software:${x.id}`, `Logiciel ${x.id}`, "#/lreq", { id: x.id, name: x.name, reqs: x.reqs, cpu: x.cpu, notes: x.notes });
  for (const x of ((P.lots && P.lots.rows) || [])) put("lot", `lot:${x.id}`, `Lot ${x.id} — ${x.title || ""}`, `#/lots/${encodeURIComponent(x.id)}`, x);
  for (const e of P.memory || []) put("memory", `memory:${e.id}`, `Mémoire ${e.id}`, "#/memory", [e.title, e.why]);
  return out;
}
/** What cites a source : its id, or its reference when it has one long enough not to be met by chance (five characters). → [{ kind, key, label, hash, by: "id" | "ref" }] */
export function sourceCites(project, src) {
  if (!src) return [];
  const id = new RegExp(`\\b${esc(src.id)}\\b`), ref = src.ref && src.ref.length >= 5 ? new RegExp(esc(src.ref), "i") : null;
  return places(project).flatMap((p) => (id.test(p.text) ? [{ ...p, text: undefined, by: "id" }] : ref && ref.test(p.text) ? [{ ...p, text: undefined, by: "ref" }] : []));
}
/** The SRC-… ids the project cites and the library does not hold. → [{ id, key, label, hash }] */
export function danglingCites(project) {
  const have = new Set(sourcesOf(project).rows.map((r) => r.id)), out = [];
  for (const p of places(project)) for (const m of new Set(p.text.match(/\bSRC-\d{3,}\b/g) || [])) if (!have.has(m)) out.push({ id: m, key: p.key, label: p.label, hash: p.hash });
  return out;
}

/** What the guide says of the library. → [{ level, text, id? }] */
export function sourcesGuide(project) {
  const live = sourcesOf(project).rows.filter((r) => !r.off), out = [];
  if (!sourcesOf(project).rows.length) return [{ level: "tip", text: "Aucune source du projet : les fiches techniques, les normes que le projet possède et les documents de l'OEM se citent ici, chacune avec comment elle a été lue." }];
  for (const r of live) {
    if (r.how === "read" && !(r.by && r.at)) out.push({ level: "todo", id: r.id, text: `${r.id} « ${r.title} » : lue — par qui, et quand ?` });
    if (!r.ref && !r.file && !r.link) out.push({ level: "todo", id: r.id, text: `${r.id} « ${r.title} » : comment la retrouver — sa référence, son fichier ou son lien dans Drive ?` });
    if (!r.covers) out.push({ level: "todo", id: r.id, text: `${r.id} « ${r.title} » : ce qu'elle couvre (le composant, les articles, les sujets) ?` });
    if (["excerpt", "typed"].includes(r.how)) out.push({ level: "warn", id: r.id, text: `${r.id} « ${r.title} » : ${howWord(r.how)} — à relire avant de s'y fier.` });
    if (r.kind === "standard" && r.how === "unread" && r.owned) out.push({ level: "tip", id: r.id, text: `${r.id} « ${r.title} » : le projet la possède et personne ne l'a lue.` });
    if (!sourceCites(project, r).length) out.push({ level: "tip", id: r.id, text: `${r.id} « ${r.title} » : rien ne la cite encore — une ligne de l'ICD, du cadre ou une règle maison la cite par son id.` });
  }
  for (const d of danglingCites(project)) out.push({ level: "error", text: `${d.label} cite ${d.id}, absente de la bibliothèque du projet.` });
  return out;
}
/** The lines of the report : [[id, nature, titre, référence, lecture, citée par]] */
export function sourceRows(project) {
  return sourcesOf(project).rows.map((r) => [r.id, (SOURCE_KINDS[r.kind] || {}).label || r.kind, r.title, [r.ref, r.file && r.file.name].filter(Boolean).join(" · ") || "—",
    r.off ? "Off" : `${howWord(r.how)}${r.by ? ` — ${r.by}` : ""}${r.at ? `, ${r.at}` : ""}`, sourceCites(project, r).map((c) => c.key).join(", ") || "—"]);
}
/** The block every AI request carries (core/memory.js aiBlock) : what the project has read, and how — an AI does not take an unread source for read. */
export function sourcesBlock(project) {
  const live = sourcesOf(project).rows.filter((r) => !r.off); if (!live.length) return "";
  const line = (r) => `- ${r.id} ${(SOURCE_KINDS[r.kind] || {}).label || r.kind} — ${r.title}${r.ref ? ` (${r.ref})` : ""} : ${howWord(r.how)}${r.by ? ` par ${r.by}` : ""}${r.at ? ` le ${r.at}` : ""}${r.covers ? ` — couvre : ${r.covers}` : ""}`;
  return ["SOURCES DU PROJET — ce que le projet a lu (confidentiel : cite-les par leur id, n'en recopie rien) :", ...live.map(line),
    "Une source « non lue » ou « page lue » n'est pas un texte que tu connais : ne lui fais pas dire ce que personne n'a vérifié."].join("\n");
}

/* ---------- the AI round trip (core/ai_more.js) ---------- */
export function sourcesDoc(project) { return { dw: "sources/1", id: "sources", rows: clone(sourcesOf(project).rows) }; }
/** What is wrong with an answer. → [{ severity, text }] */
export function sourcesCheck(project, d) {
  const out = [], was = new Map(sourcesOf(project).rows.map((r) => [r.id, r])), ids = new Set();
  if (!d || !Array.isArray(d.rows)) return [{ severity: "block", text: "Une bibliothèque de sources porte ses lignes dans « rows »." }];
  for (const r of d.rows) {
    if (!r || !r.id) { out.push({ severity: "block", text: "Une source sans « id »." }); continue; } if (ids.has(r.id)) out.push({ severity: "block", text: `${r.id} est donnée deux fois.` }); ids.add(r.id);
    if (!SOURCE_KINDS[r.kind]) out.push({ severity: "block", text: `${r.id} : nature « ${r.kind} » inconnue (${Object.keys(SOURCE_KINDS).join(", ")}).` });
    const w = was.get(r.id); if ((w ? w.how : "unread") !== (r.how || "unread") || (w && (w.by || "") !== (r.by || ""))) out.push({ severity: "warn", text: `${r.id} : une réponse d'IA ne dit pas qu'une source a été lue — sa lecture reste celle qu'une personne a écrite.` });
  }
  return out;
}
/** Write an answer : what an AI may change (title, reference, what it covers, a note) ; how, who, when, the copy owned and the file stay the person's. */
export function sourcesApply(project, d) {
  const S = own(project), was = new Map(S.rows.map((r) => [r.id, r]));
  S.rows = d.rows.filter((r) => r && r.id && SOURCE_KINDS[r.kind]).map((r) => {
    const w = was.get(r.id), { how, by, at, owned, file, ...rest } = clone(r);
    return w ? { ...rest, how: w.how, ...(w.by ? { by: w.by } : {}), ...(w.at ? { at: w.at } : {}), ...(w.owned ? { owned: true } : {}), ...(w.file ? { file: w.file } : {}) } : { ...rest, how: "unread" };
  });
  return S;
}
export const SOURCES_HELP = [
  "La bibliothèque de sources du projet : une ligne par document — kind (datasheet, standard, oem, guide, test, other), title, ref (sa désignation, sa révision), covers (ce qu'elle couvre). Elle est confidentielle : ne recopie aucun texte, cite par l'id (SRC-001).",
  "Tu peux ajouter une source que le travail demande (elle naît « non lue ») et préciser ce qu'elle couvre ; how, by, at et le fichier sont ce qu'une personne a lu : ils ne changent pas par une réponse.",
];
