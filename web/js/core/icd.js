/* DynamiteOrbit.ai — the ICD, the INTERFACE CONTROL DOCUMENT between the product and the OEM that integrates it (JP, 5 décembre 2026 : « tout ce
   qui est au cœur des ICD, requis, géométries, etc. pour aider Claude à m'aider à itérer doit y être » ; the programme of the day : « l'interface
   avec l'OEM — enveloppe (STEP), fixations, connecteurs et brochage, alimentation, bus, environnement, CEM, sécurité ; chaque ligne avec sa
   source, gelée et versionnée comme une révision, reliée aux exigences, aux interfaces et aux connecteurs des cartes »).
   The usage followed : the interface control document of aerospace and automotive programmes — one controlled document per interface between
   two parties, each line an agreed value with the document it comes from, frozen under a revision letter, changed only by the next revision.
   Repris de mémoire : aucun gabarit d'ICD publié n'a été relu (registre des sources, « icd »).
   project.icd = { title, oem, rev ("A"…), rows: [{ id (ICD-001), kind (ICD_KINDS), title, value, unit?, source, sure, reqs: [key], link: { part,
   iface, board, ref, pins: [{ n, signal, net }] }, off?, note?, uid? }], revisions: [{ rev, at, by, note, rows }] }. The rows ARE the draft of the
   next revision ; a frozen revision never changes (its copy is kept). A value the tool or an AI proposes is an example (`sure` false) until a
   person confirms it — an answer of an AI never confirms. Pure : no page, no store. */

import { nextRevision } from "./review.js";
import { autoNote } from "./memory_auto.js";

/** The kinds of line, as the trade names them, with their pictogram and colour. */
export const ICD_KINDS = {
  envelope: { label: "Envelope", fr: "Enveloppe", hint: "le volume réservé par l'OEM, sa géométrie STEP, la masse et le centre de gravité", icon: "part", color: "#2563eb" },
  mount: { label: "Mounting", fr: "Fixations", hint: "les points de fixation, la visserie, les couples, la mise à la masse", icon: "bolt", color: "#475569" },
  connector: { label: "Connectors & pinout", fr: "Connecteurs et brochage", hint: "le connecteur, sa série, son brochage broche par broche", icon: "link", color: "#16a34a" },
  power: { label: "Power", fr: "Alimentation", hint: "les tensions, courants, protections, séquences de mise sous tension", icon: "power", color: "#ea580c" },
  bus: { label: "Data bus", fr: "Bus et communications", hint: "CAN, RS-485, Ethernet… : débit, messages, terminaison", icon: "flow", color: "#0891b2" },
  env: { label: "Environment", fr: "Environnement", hint: "températures, vibrations, chocs, étanchéité, altitude", icon: "thermal", color: "#a16207" },
  emc: { label: "EMC", fr: "CEM", hint: "émissions, immunité, normes visées", icon: "sensor", color: "#7c3aed" },
  safety: { label: "Safety", fr: "Sécurité", hint: "fonctions de sécurité, états sûrs, isolation, niveaux visés", icon: "warning", color: "#dc2626" },
};
export const ICD_STATES = { draft: { fr: "En travail", tone: "neutral" }, frozen: { fr: "Gelée", tone: "ok" }, changed: { fr: "Modifiée depuis le gel", tone: "warn" } };

const clone = (x) => JSON.parse(JSON.stringify(x));
const clean = (s, n = 400) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);
/** The ICD of a project, read with its defaults (nothing written). */
export function icdOf(project) {
  const I = (project && project.icd) || {};
  return { title: I.title || "", oem: I.oem || "", rev: I.rev || "A", rows: Array.isArray(I.rows) ? I.rows : [], revisions: Array.isArray(I.revisions) ? I.revisions : [] };
}
function own(project) { const I = (project.icd = project.icd && typeof project.icd === "object" ? project.icd : {}); I.rows = Array.isArray(I.rows) ? I.rows : []; I.revisions = Array.isArray(I.revisions) ? I.revisions : []; I.rev = I.rev || "A"; return I; }
const nextId = (rows) => `ICD-${String(rows.reduce((m, r) => Math.max(m, Number(String(r.id).replace(/\D/g, "")) || 0), 0) + 1).padStart(3, "0")}`;
/** A design row without what is not the agreement (its uid, who wrote it) — to compare a row with its frozen copy. */
const agreed = (r) => { const { uid, origin, locked, ...rest } = r || {}; return JSON.stringify(rest); };

/** Add a line. o : { kind, title, value, unit, source, sure, reqs, link, note } → the line */
export function addRow(project, o = {}) {
  const I = own(project), kind = ICD_KINDS[o.kind] ? o.kind : "connector";
  const r = { id: nextId(I.rows), kind, title: clean(o.title, 160) || ICD_KINDS[kind].fr, value: clean(o.value), ...(o.unit ? { unit: clean(o.unit, 20) } : {}), source: clean(o.source, 200), sure: !!o.sure,
    ...(Array.isArray(o.reqs) && o.reqs.length ? { reqs: o.reqs.map(String) } : {}), ...(o.link ? { link: clone(o.link) } : {}), ...(o.note ? { note: clean(o.note, 600) } : {}) };
  I.rows.push(r); return r;
}
/** Change a line ; « sure » is a person's confirmation. → the line, or null */
export function setRow(project, id, patch = {}) {
  const r = own(project).rows.find((x) => x.id === id); if (!r) return null;
  for (const k of ["title", "value", "unit", "source", "note"]) if (patch[k] !== undefined) r[k] = clean(patch[k], k === "note" ? 600 : k === "title" ? 160 : 400);
  if (patch.kind && ICD_KINDS[patch.kind]) r.kind = patch.kind;
  if (patch.sure !== undefined) r.sure = !!patch.sure; if (patch.off !== undefined) { if (patch.off) r.off = true; else delete r.off; }
  if (patch.reqs !== undefined) { const l = (patch.reqs || []).map(String).filter(Boolean); if (l.length) r.reqs = l; else delete r.reqs; }
  if (patch.link !== undefined) { if (patch.link) r.link = clone(patch.link); else delete r.link; }
  return r;
}
/** A copy, born Off, right after its line. */
export function copyRow(project, id) { const I = own(project), r = I.rows.find((x) => x.id === id); if (!r) return null; const { uid, ...rest } = r, c = { ...clone(rest), id: nextId(I.rows), off: true }; I.rows.splice(I.rows.indexOf(r) + 1, 0, c); return c; }
export function removeRow(project, id) { const I = own(project), n = I.rows.length; I.rows = I.rows.filter((x) => x.id !== id); return I.rows.length < n; }

/** Where the ICD stands : a draft, frozen (its rows are those of the last revision), or changed since its freeze. → { state, rev, last, changed: [id] } */
export function icdState(project) {
  const I = icdOf(project), last = I.revisions.at(-1) || null;
  if (!last) return { state: "draft", rev: I.rev, last: null, changed: I.rows.map((r) => r.id) };
  const was = new Map(last.rows.map((r) => [r.id, agreed(r)])), now = new Map(I.rows.map((r) => [r.id, agreed(r)]));
  const changed = [...new Set([...now.keys(), ...was.keys()])].filter((id) => was.get(id) !== now.get(id));
  return { state: changed.length ? "changed" : "frozen", rev: changed.length ? I.rev : last.rev, last, changed };
}
/** Freeze the ICD under its revision : a copy of every line, who and why ; the next change goes into the next letter. A line still an example
    cannot be frozen (said). → { ok, why, rev } */
export function freezeIcd(project, o = {}) {
  const I = own(project), S = icdState(project), open = I.rows.filter((r) => !r.off && !r.sure);
  if (!I.rows.length) return { ok: false, why: "L'ICD n'a aucune ligne." };
  if (S.state === "frozen") return { ok: false, why: `L'ICD est déjà gelée en révision ${S.rev} : rien n'a changé depuis.` };
  if (open.length) return { ok: false, why: `${open.length} ligne${open.length > 1 ? "s sont" : " est"} encore un exemple (${open.slice(0, 4).map((r) => r.id).join(", ")}) : à confirmer avant de geler.` };
  if (!clean(o.by)) return { ok: false, why: "Qui gèle l'ICD ? Son nom est demandé." };
  const rev = I.revisions.length ? nextRevision(I.revisions.at(-1).rev) : I.rev || "A";
  const at = o.when || new Date().toISOString();
  I.revisions.push({ rev, at, by: clean(o.by, 80), note: clean(o.note, 400), rows: clone(I.rows) }); I.rev = nextRevision(rev);
  autoNote(project, { type: "icd-freeze", rev, by: clean(o.by, 80), oem: I.oem, note: clean(o.note, 400), rows: I.rows.length }, { now: at });      // the memory writes itself : a decision taken (core/memory_auto.js)
  return { ok: true, why: "", rev };
}

/** What a line is tied to in the product, and whether it holds. → [{ kind, key, ok, text }] */
export function icdLinks(project, row) {
  const P = project || {}, L = (row && row.link) || {}, out = [], reqs = ((P.reqs && P.reqs.rows) || []), part = L.part ? (P.parts || []).find((x) => x.id === L.part) : null;
  for (const k of row.reqs || []) { const r = reqs.find((x) => (x.key || x.external_id) === k); out.push({ kind: "req", key: k, ok: !!r, text: r ? `${k} — ${r.title || r.statement || ""}`.slice(0, 120) : `${k} : exigence absente du projet` }); }
  if (L.part) out.push({ kind: "part", key: `part:${L.part}`, ok: !!part, text: part ? `${L.part} — ${part.name || ""}${row.kind === "envelope" && !part.step ? " (pas de STEP : l'enveloppe de l'OEM est attendue en STEP)" : ""}` : `${L.part} : pièce absente du projet` });
  if (L.part && L.iface) { const i = part && (part.interfaces || []).find((x) => x.id === L.iface); out.push({ kind: "iface", key: `part:${L.part}/${L.iface}`, ok: !!i, text: i ? `interface ${L.iface} ${i.type}${i.key ? ` (clé ${i.key})` : ""}` : `interface ${L.iface} absente de ${L.part}` }); }
  if (L.board) {
    const b = (P.boards || []).find((x) => x.id === L.board), c = b && L.ref ? (b.parts || []).find((x) => x.ref === L.ref) : null;
    out.push({ kind: "board", key: `board:${L.board}`, ok: !!b, text: b ? `${L.board} — ${b.name || ""}` : `${L.board} : carte absente du projet` });
    if (L.ref) out.push({ kind: "connector", key: `board:${L.board}/${L.ref}`, ok: !!c, text: c ? `${L.ref} (${c.comp})` : `${L.ref} : connecteur absent de ${L.board}` });
    for (const p of L.pins || []) { const net = b && (b.nets || []).find((n) => n.name === p.net), on = net && (net.pins || []).includes(`${L.ref}.${p.n}`);
      out.push({ kind: "pin", key: `${L.ref}.${p.n}`, ok: !!on, text: on ? `${L.ref}.${p.n} ${p.signal || ""} → ${p.net}` : `${L.ref}.${p.n} ${p.signal || ""} : ${net ? `le net ${p.net} ne passe pas par cette broche` : `net ${p.net || "?"} absent`}` }); }
  }
  return out;
}

/** What the guide says on the ICD. → [{ level, text, id? }] */
export function icdGuide(project) {
  const I = icdOf(project), out = [], live = I.rows.filter((r) => !r.off), S = icdState(project);
  if (!I.rows.length) return [{ level: "tip", text: "Aucune ligne d'ICD : l'interface avec l'OEM — enveloppe, fixations, connecteurs et brochage, alimentation, bus, environnement, CEM, sécurité — se tient ici, chaque ligne avec sa source." }];
  if (I.rows.length && !live.length) out.push({ level: "warn", text: "Toutes les lignes de l'ICD sont à Off : rien ne compte." });
  for (const r of live) {
    if (!r.value) out.push({ level: "todo", id: r.id, text: `${r.id} « ${r.title} » : la valeur convenue manque.` });
    if (!r.source) out.push({ level: "todo", id: r.id, text: `${r.id} « ${r.title} » : d'où vient cette valeur (document de l'OEM, révision, page) ?` });
    if (r.value && !r.sure) out.push({ level: "warn", id: r.id, text: `${r.id} « ${r.title} » : une valeur d'exemple, à confirmer avec l'OEM.` });
    for (const l of icdLinks(project, r)) if (!l.ok) out.push({ level: "error", id: r.id, text: `${r.id} : ${l.text}.` });
    if (!(r.reqs || []).length && ["power", "bus", "env", "emc", "safety"].includes(r.kind)) out.push({ level: "tip", id: r.id, text: `${r.id} « ${r.title} » : aucune exigence ne la porte — une exigence la rend vérifiable.` });
  }
  for (const k of ["envelope", "mount", "connector", "power"]) if (!live.some((r) => r.kind === k)) out.push({ level: "tip", text: `Aucune ligne « ${ICD_KINDS[k].fr} » : une interface avec l'OEM en a d'ordinaire.` });
  if (S.state === "draft") out.push({ level: "tip", text: `L'ICD n'est pas encore gelée : « Geler la révision ${I.rev} » quand l'OEM et vous vous êtes accordés.` });
  if (S.state === "changed") out.push({ level: "warn", text: `${S.changed.length} ligne${S.changed.length > 1 ? "s ont" : " a"} changé depuis la révision ${S.last.rev} : la révision ${I.rev} est en travail.` });
  return out;
}

/** The lines of the report : [[id, nature, titre, valeur, source, état, liens]] */
export function icdRows(project) {
  const S = icdState(project);
  return icdOf(project).rows.map((r) => [r.id, ICD_KINDS[r.kind] ? ICD_KINDS[r.kind].label : r.kind, r.title, `${r.value}${r.unit ? ` ${r.unit}` : ""}`, r.source || "—",
    r.off ? "Off" : !r.sure ? "exemple" : S.changed.includes(r.id) ? "changée" : "gelée", icdLinks(project, r).map((l) => `${l.ok ? "" : "✗ "}${l.key}`).join(", ") || "—"]);
}

/* ---------- the AI round trip (core/ai_more.js) ---------- */
/** The document handed to an AI : the ICD as it is, its frozen revisions said by letter only. */
export function icdDoc(project) { const I = icdOf(project), S = icdState(project); return { dw: "icd/1", id: "icd", title: I.title, oem: I.oem, rev: I.rev, state: S.state, frozen: I.revisions.map((r) => r.rev), rows: clone(I.rows) }; }
/** What is wrong with an answer. → [{ severity: "block" | "warn" | "info", text }] */
export function icdCheck(project, d) {
  const out = [], block = (text) => out.push({ severity: "block", text }), warn = (text) => out.push({ severity: "warn", text });
  if (!d || !Array.isArray(d.rows)) { block("Une ICD porte ses lignes dans « rows »."); return out; }
  const ids = new Set(), was = new Map(icdOf(project).rows.map((r) => [r.id, r]));
  for (const r of d.rows) {
    if (!r || !r.id) { block("Une ligne sans « id »."); continue; } if (ids.has(r.id)) block(`${r.id} est donnée deux fois.`); ids.add(r.id);
    if (!ICD_KINDS[r.kind]) block(`${r.id} : nature « ${r.kind} » inconnue (${Object.keys(ICD_KINDS).join(", ")}).`);
    if (r.sure && !(was.get(r.id) && was.get(r.id).sure && was.get(r.id).value === r.value)) warn(`${r.id} : une réponse d'IA ne confirme pas une valeur — elle revient à confirmer.`);
  }
  if (d.frozen && JSON.stringify(d.frozen) !== JSON.stringify(icdOf(project).revisions.map((r) => r.rev))) warn("Les révisions gelées ne changent pas : la réponse ne peut ni en ajouter ni en retirer.");
  return out;
}
/** Write an answer : its lines become the draft of the next revision ; the frozen revisions stay ; a value it says sure that a person did not confirm is an example again. */
export function icdApply(project, d) {
  const I = own(project), was = new Map(I.rows.map((r) => [r.id, r]));
  I.rows = d.rows.filter((r) => r && r.id && ICD_KINDS[r.kind]).map((r) => { const w = was.get(r.id), keep = w && w.sure && w.value === r.value; const { sure, ...rest } = clone(r); return { ...rest, sure: !!keep }; });
  for (const k of ["title", "oem"]) if (typeof d[k] === "string") I[k] = clean(d[k], 160);
  return I;
}
export const ICD_HELP = [
  "Une ICD est l'accord entre le produit et l'OEM qui l'intègre : une ligne par valeur convenue (kind : envelope, mount, connector, power, bus, env, emc, safety), sa valeur, son unité, sa source (le document de l'OEM, sa révision, sa page).",
  "Garde les id (ICD-001…) et les uid ; une ligne nouvelle prend l'id suivant. Une valeur que tu proposes est un exemple : la personne la confirme avec l'OEM.",
  "link relie une ligne au produit : part (l'enveloppe STEP, une pièce), iface (une interface de cette pièce), board + ref (le connecteur d'une carte) et pins ([{ n, signal, net }] : le brochage) ; reqs : les exigences qui la portent.",
  "Les révisions gelées (frozen) ne changent jamais : ce que tu changes va dans la révision en travail.",
];
