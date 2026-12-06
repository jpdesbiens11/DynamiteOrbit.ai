/* DynamiteOrbit.ai — the exchange package READ BACK, in three ways (JP, 5 décembre 2026 : « réimport en 3 voies : base exportée / version externe
   / version actuelle, aperçu, appliqué de façon annulable » ; « une retouche faite à la main ailleurs ne doit jamais être écrasée »).
   What comes back may be the whole .zip, the folder, or only the files changed with their manifest.json ; each artefact is seen three times :
     base   — the SHA-256 the manifest gave it when it left ;
     theirs — the file that came back (found by its path, by its uid, then by its key) ;
     mine   — the artefact of the project as it is now (by its uid — a rename since the export is followed —, then by its key).
   Each one is then : unchanged · changed by them (applied) · changed here only (kept) · changed on both sides (a CONFLICT, shown side by side and
   chosen artefact by artefact — mine unless the person takes theirs) · created by them · removed by them (a line of the manifest, never a missing
   file) · a kind the tool does not know (said). A record — a frozen revision, a review, a lab reading — is never rewritten : a change of it is
   refused and said. Without a manifest, there is no base : every artefact that differs is a conflict, the person chooses.
   Applied in ONE step of the store : the journal of the AI answers (core/ai_door.js journalChange — « Revenir à avant » undoes it), the memory
   writes itself (autoNote), and a restore point follows (core/history_auto.js). What is taken from them carries their origin (`ia`, `humain`,
   `externe:<outil>`) ; a person's or a tool's work arrives locked (core/uid.js). Pure : no page, no store. */

import { fromDwiz } from "./dwiz.js";
import { sha256 } from "./sha256.js";
import { EXCHANGE_KINDS, EXCHANGE_KEYS, artefactsOf, fieldsOf } from "./exchange_kinds.js";
import { EXCHANGE_FORMAT, MANIFEST, artefactFile, valueOfDoc, contentHash } from "./exchange.js";
import { threeWay, WAYS, artefactUid, isUid, elementsOf, TRACKED, designOf, ensureUids, asOrigin, originKind } from "./uid.js";
import { canonical } from "./sha256.js";
import { disturbs } from "./ai_disturb.js";
import { aiDiff } from "./ai_loop.js";
import { snapshotLists, journalChange } from "./ai_door.js";
import { mergeMemory } from "./memory.js";
import { baseOf, mergeArtefact, mergeWords } from "./exchange_merge.js";

const dec = new TextDecoder("utf-8");
const isMap = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const clone = (x) => JSON.parse(JSON.stringify(x));
const textOf = (f) => (typeof f.text === "string" ? f.text : f.bytes ? dec.decode(f.bytes) : "");
const KIND_OF_DW = new Map(Object.entries(EXCHANGE_KINDS).map(([k, K]) => [String(K.own || K.dw).split("/")[0], k]));
/** The kind of an artefact file, from its « dw » line. → kind | null */
export const kindOfFile = (doc) => KIND_OF_DW.get(String((doc && doc.dw) || "").split("/")[0]) || null;
/** A STEP as it was before the note of the platform was written in it (core/brand.js : a comment after its first line). */
export const unstampStep = (t) => String(t || "").replace(/^(ISO-10303-21;\s*\n?)\/\*[^\n]*Co-Intelligence WorkFlow[^\n]*\*\/\n/, "$1");

/** The files of a package, read. files : [{ name, text } | { name, bytes }] (a .zip unpacked, a folder, files picked one by one).
    → { manifest | null, docs: [{ path, kind, doc }], steps: Map(path → text), errors: [{ from, message }], prefix } */
export function readPackage(files) {
  const F = (files || []).filter((f) => f && f.name && !/(^|\/)(__MACOSX|\.)/.test(f.name)), errors = [], docs = [], steps = new Map();
  const mf = F.filter((f) => f.name === MANIFEST || f.name.endsWith(`/${MANIFEST}`)).sort((a, b) => a.name.length - b.name.length)[0] || null;
  const prefix = mf ? mf.name.slice(0, mf.name.length - MANIFEST.length) : "", rel = (n) => (prefix && n.startsWith(prefix) ? n.slice(prefix.length) : n);
  let manifest = null;
  if (mf) { try { const m = JSON.parse(textOf(mf)); delete m._mark; if (m.format !== EXCHANGE_FORMAT) errors.push({ from: MANIFEST, message: `format « ${m.format || "?"} » : ce lecteur lit ${EXCHANGE_FORMAT}` }); else manifest = m; } catch (e) { errors.push({ from: MANIFEST, message: `illisible : ${e.message}` }); } }
  for (const f of F) {
    const path = rel(f.name); if (f === mf || /^(readme|consigne|excluded)\.md$/i.test(path) || /^(contexte|skills-metier)\//.test(path)) continue;
    if (/\.(step|stp)$/i.test(path)) { steps.set(path, unstampStep(textOf(f))); continue; }
    if (!/\.(dwiz|json)$/i.test(path)) continue;
    const text = textOf(f); let doc = null;
    try { doc = /\.json$/i.test(path) ? JSON.parse(text) : fromDwiz(text); } catch (e) { errors.push({ from: path, message: e.message }); continue; }
    for (const d of Array.isArray(doc) ? doc : [doc]) { const kind = kindOfFile(d); if (kind) docs.push({ path, kind, doc: d }); else errors.push({ from: path, message: `genre « ${(d && d.dw) || "?"} » inconnu de cet outil : laissé de côté` }); }
  }
  return { manifest, docs, steps, errors, prefix };
}

/* ---------- the three ways ---------- */
/** What the tool does with a state : apply theirs, keep mine, or ask. */
const ACTIONS = { theirs: "modify", "added-theirs": "create", "removed-theirs": "remove" };
export const ROW_GROUPS = {
  apply: { fr: "À appliquer", color: "#2563eb", icon: "download", why: "changé par eux seulement : leur version entre" },
  ask: { fr: "Conflits", color: "#dc2626", icon: "warning", why: "changé des deux côtés : choisissez, artéfact par artéfact — sinon ce qui est ici reste" },
  refuse: { fr: "Refusé", color: "#a16207", icon: "lock", why: "en lecture seule (révision gelée, revue, relevé) ou hors du format : jamais réécrit" },
  keep: { fr: "Gardé tel quel", color: "#64748b", icon: "check", why: "changé ici seulement depuis l'export, ajouté ici, ou absent du retour" },
  same: { fr: "Inchangé", color: "#94a3b8", icon: "check", why: "le même de la base, chez eux et ici — ou le même changement des deux côtés" },
};
const clsOf = (kind) => { const e = Object.values(EXCHANGE_KEYS).find((x) => x.kind === kind); return e ? e.cls : "source"; };
const keyOf = (kind, id) => (EXCHANGE_KINDS[kind].list ? `${kind}:${id}` : kind === "other" ? `other:${id}` : kind);
/** The value of an artefact of the project as a package would carry it — for its fingerprint. a : a line of artefactsOf */
function mineValue(a) { const f = artefactFile(a); return valueOfDoc(a.kind, f.doc); }

/** The plan of a package read back. o : { origin } → { rows: [{ key, kind, id, name, cls, state, way, group, action, take, theirs, mine, mineKey, file, why, renamed,
    changes, disturb }], counts, base, sameProject, manifest } — nothing is changed */
export function exchangePlan(project, pkg, o = {}) {
  const P = project || {}, M = pkg.manifest, A = artefactsOf(P), mineByKey = new Map(A.map((a) => [a.key, a])), mineByUid = new Map();
  for (const a of A) if (EXCHANGE_KINDS[a.kind].list && isMap(a.value)) mineByUid.set(artefactUid(a.kind, a.value), a);
  const lines = (M && M.artefacts) || [], byFile = new Map(lines.map((l) => [l.file, l])), byUid = new Map(lines.filter((l) => l.uid).map((l) => [l.uid, l])), byKey = new Map(lines.map((l) => [l.key, l]));
  const removed = new Set([...((M && M.removed) || []).map((r) => (typeof r === "string" ? r : r && r.key)), ...lines.filter((l) => l.remove === true).map((l) => l.key)].filter(Boolean));
  const rows = [], seenLine = new Set(), seenMine = new Set();
  const row = (r) => { rows.push(r); return r; };
  for (const d of pkg.docs) {
    const K = EXCHANGE_KINDS[d.kind], value = valueOfDoc(d.kind, d.doc), id = K.list ? String((value && value.id) ?? "") : d.kind === "other" ? String(d.doc.id || "") : d.kind;
    if (K.list && !id) { row({ key: d.path, kind: d.kind, id: "?", name: d.path, state: "error", group: "refuse", why: "un artéfact sans « id »", file: d.path }); continue; }
    const uid = isMap(value) && isUid(value.uid) ? value.uid : null;
    const line = byFile.get(d.path) || (uid && byUid.get(uid)) || byKey.get(keyOf(d.kind, id)) || null;
    if (line && seenLine.has(line.key)) { row({ key: keyOf(d.kind, id), kind: d.kind, id, name: id, state: "error", group: "refuse", why: `donné deux fois dans le paquet (${d.path})`, file: d.path }); continue; }
    if (line) seenLine.add(line.key);
    const mine = (uid && mineByUid.get(uid)) || (line && line.uid && mineByUid.get(line.uid)) || mineByKey.get(line ? line.key : keyOf(d.kind, id)) || null;
    if (mine) seenMine.add(mine.key);
    const tH = contentHash(d.kind, value), mH = mine ? contentHash(mine.kind, mineValue(mine)) : null, bH = line ? line.sha256 : M ? null : undefined;
    const state = bH === undefined ? (mH === null ? "added-theirs" : tH === mH ? "same" : "conflict") : threeWay(bH, removed.has(line && line.key) ? null : tH, mH);
    rows.push(rowOf(P, { d, line, mine, value, id, state, noBase: bH === undefined, renamed: mine && K.list && mine.id !== id ? mine.id : null }));
  }
  for (const l of lines) {
    if (seenLine.has(l.key)) continue;
    const mine = (l.uid && mineByUid.get(l.uid)) || mineByKey.get(l.key) || null; if (mine) seenMine.add(mine.key);
    const mH = mine ? contentHash(mine.kind, mineValue(mine)) : null;
    if (removed.has(l.key)) { rows.push(rowOf(P, { d: null, line: l, mine, value: null, id: l.id, state: threeWay(l.sha256, null, mH) })); continue; }
    rows.push({ key: l.key, kind: l.kind, id: l.id, name: l.name, cls: l.class, state: "absent", group: "keep", action: "keep", way: "absent du retour", why: "fichier absent du retour : gardé tel quel — un retrait s'écrit dans le manifeste", file: l.file, mine: mine ? mine.value : null });
  }
  for (const a of A) if (!seenMine.has(a.key) && M && !lines.some((l) => l.key === a.key)) rows.push({ key: a.key, kind: a.kind, id: a.id, name: a.name, cls: a.cls, state: "added-mine", group: "keep", action: "keep", way: WAYS["added-mine"].fr, why: "ajouté ici depuis l'export : gardé", mine: a.value });
  for (const r of rows) if (r.group === "ask" && r.mine && isMap(r.theirs) && Object.keys(TRACKED[r.kind] || {}).length) {      // a conflict the history can merge element by element (core/exchange_merge.js)
    const base = baseOf(P, M, byKey.get(r.lineKey)); if (base) { r.merge = mergeArtefact(r.kind, base, r.theirs, r.mine); r.mergeWords = mergeWords(r.merge); } }
  const counts = Object.fromEntries(Object.keys(ROW_GROUPS).map((g) => [g, rows.filter((r) => r.group === g).length]));
  return { rows, counts, base: (M && M.base) || null, manifest: M, sameProject: !M || !M.project || !M.project.id || M.project.id === P.id, origin: asOrigin(o.origin || (M && M.returned_by)) || "ia" };
}
function rowOf(P, { d, line, mine, value, id, state, noBase, renamed }) {
  const kind = (d && d.kind) || line.kind, K = EXCHANGE_KINDS[kind], cls = (line && line.class) || clsOf(kind);
  const key = mine ? mine.key : keyOf(kind, id), name = (isMap(value) && (value.name || value.title)) || (mine && mine.name) || (line && line.name) || id, way = WAYS[state] || { fr: state, take: "mine" };
  const r = { key, kind, id, name: String(name).slice(0, 120), cls, state, way: way.fr, theirs: value, mine: mine ? mine.value : null, mineKey: mine ? mine.key : null, lineKey: line ? line.key : null, file: d ? d.path : line.file, renamed };
  if (cls === "record" && way.take !== "mine") return { ...r, group: "refuse", action: "refuse", why: `${K.fr} en lecture seule : ce que le paquet y change n'est pas repris` };
  if (way.take === "ask") return { ...r, group: "ask", action: state === "removed-theirs-changed-mine" ? "remove" : mine ? "modify" : "create", take: "mine", why: noBase ? "sans manifeste, pas de base : leur version diffère de celle du projet" : state === "conflict" ? "changé des deux côtés depuis l'export" : WAYS[state].fr, changes: mine && value ? aiDiff(mine.value, value).length : 0, disturb: disturbOf(P, kind, mine, value) };
  if (way.take === "theirs") {
    if (kind === "product" && state === "removed-theirs") return { ...r, group: "refuse", action: "refuse", why: "le produit ne se retire pas" };
    if (kind === "memory" && state === "removed-theirs") return { ...r, group: "refuse", action: "refuse", why: "la mémoire ne s'efface pas : une entrée se ferme" };
    return { ...r, group: "apply", action: ACTIONS[state], take: "theirs", why: renamed ? `renommé : ${renamed} → ${id}` : WAYS[state].fr, changes: mine && value ? aiDiff(mine.value, value).length : 0, disturb: disturbOf(P, kind, mine, state === "removed-theirs" ? null : value) };
  }
  return { ...r, group: ["same", "both", "added-both", "removed-both"].includes(state) ? "same" : "keep", action: "keep", why: WAYS[state].fr };
}
const disturbOf = (P, kind, mine, value) => (mine && ["part", "assembly", "board"].includes(kind) ? disturbs(P, kind, mine.id, value ? { ...mine.value, ...value } : null) : []);

/** How a plan reads in one line. */
export function exchangePlanWords(plan) {
  const c = plan.counts, w = (n, one, many) => (n ? `${n} ${n > 1 ? many : one}` : "");
  return [w(c.apply, "à appliquer", "à appliquer"), w(c.ask, "conflit", "conflits"), w(c.refuse, "refusé", "refusés"), w(c.keep, "gardé", "gardés"), w(c.same, "inchangé", "inchangés")].filter(Boolean).join(", ") || "rien";
}
/** The rows that will be applied : those taken from them (apply, and the conflicts chosen « theirs » or merged), not set Off. choices : key →
    "theirs" | "mine" | "merge" ; off : Set of keys */
export function chosenRows(plan, choices = {}, off = new Set()) {
  return plan.rows.filter((r) => !off.has(r.key) && ((r.group === "apply") || (r.group === "ask" && (choices[r.key] === "theirs" || (choices[r.key] === "merge" && r.merge)))));
}

/* ---------- applying ---------- */
/** The uids of mine on the elements of theirs that lost them (found by their key), and their origin on what they changed. */
function adopt(kind, theirs, mine, origin) {
  if (!isMap(theirs)) return theirs;
  const T = TRACKED[kind] || {}, prev = isMap(mine) ? elementsOf(kind, mine, mine.id ?? kind) : [], byKey = new Map(prev.map((e) => [`${e.list}:${e.key}`, e])), byUid = new Map(prev.map((e) => [e.uid, e]));
  for (const e of elementsOf(kind, theirs, theirs.id ?? kind)) {
    const was = (e.stored && byUid.get(e.uid)) || byKey.get(`${e.list}:${e.key}`);
    if (!e.stored && was) e.value.uid = was.uid;
    const changed = !was || canonical(designOf(was.value)) !== canonical(designOf(e.value));
    if (changed && !originKind(e.value.origin)) e.value.origin = origin;
  }
  void T; return theirs;
}
/** Put one row in the project : theirs as it came, what the project keeps whatever comes back kept, a STEP brought back from its file. */
function put(project, r, pkg, origin, choice) {
  const K = EXCHANGE_KINDS[r.kind], keep = fieldsOf(r.kind).keep, mine = r.mine;
  if (r.action === "remove") {
    if (K.list) { const list = Object.entries(EXCHANGE_KEYS).find(([, x]) => x.kind === r.kind)[0]; project[list] = (project[list] || []).filter((x) => String(x.id) !== String(r.mineKey ? r.mineKey.split(":").slice(1).join(":") : r.id)); }
    else if (r.kind === "other") delete project[r.id]; else for (const [k, x] of Object.entries(EXCHANGE_KEYS)) if (x.kind === r.kind) delete project[k];
    return;
  }
  let v = clone(choice === "merge" && r.merge ? r.merge.value : r.theirs);      // merged : each element from the side that changed it, mine where both did
  if (isMap(v)) {
    for (const f of keep) { if (isMap(mine) && mine[f] !== undefined) v[f] = clone(mine[f]); else delete v[f]; }
    if (r.kind === "part" && isMap(v.step)) { const ref = v.step; v.step = isMap(mine) && isMap(mine.step) && mine.step.text && (!ref.sha256 || sha256(mine.step.text) === ref.sha256) ? clone(mine.step) : pkg.steps.has(ref.path) ? { text: pkg.steps.get(ref.path), file: ref.file || "" } : clone((mine && mine.step) || ref); }
    if (EXCHANGE_KINDS[r.kind].list || ["reqs", "icd", "program", "sources", "lots"].includes(r.kind)) v = adopt(r.kind, v, mine, origin);
    if (K.list && (r.action === "create" || r.action === "modify") && !originKind(v.origin)) v.origin = origin;
  }
  if (K.list) {
    const list = Object.entries(EXCHANGE_KEYS).find(([, x]) => x.kind === r.kind)[0], L = (project[list] = project[list] || []), at = r.mineKey ? L.findIndex((x) => `${r.kind}:${x.id}` === r.mineKey) : -1;
    if (at >= 0) L[at] = v; else L.push(v);
  } else if (r.kind === "product") { for (const k of ["name", "author", "description", "memoryAuto", "experience"]) { if (isMap(v) && v[k] !== undefined) project[k] = v[k]; else if (k !== "name") delete project[k]; } }
  else if (r.kind === "memory") project.memory = mergeMemory(project.memory || [], Array.isArray(v) ? v : []).list;      // the memory is merged by number, never replaced
  else if (r.kind === "other") project[r.id] = v;
  else { const k = Object.entries(EXCHANGE_KEYS).find(([, x]) => x.kind === r.kind)[0]; project[k] = v; }
}
/** Apply the rows chosen — to be called INSIDE one step of the store. o : { choices, off, origin, ask, when } → { entry (the journal line, or null), applied } */
export function applyExchange(project, plan, pkg, o = {}) {
  const before = snapshotLists(project), rows = chosenRows(plan, o.choices, o.off), origin = asOrigin(o.origin) || plan.origin || "ia";
  const order = ["product", "reqs", "icd", "program", "sources", "lots", "part", "assembly", "board", "software", "case", "lca", "drawing", "labTable", "hilRig", "skills", "frame", "memory", "brief", "other"];
  for (const r of [...rows].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))) put(project, r, pkg, origin, (o.choices || {})[r.key]);
  if (rows.length) ensureUids(project);
  const entry = rows.length ? journalChange(before, project, { ask: o.ask || `Paquet d'échange rapporté${plan.base ? ` (parti de ${plan.base.point})` : ""}`, when: o.when }) : null;
  return { entry, applied: rows.length };
}
