/* DynamiteOrbit.ai — STABLE IDENTIFIERS, ORIGIN and LOCK of what the round trips follow (JP, 5 décembre 2026, the « marche technologique » :
   « identifiant stable (UUID qui survit aux exports, réimports et renommages) ; origine : auto, ia, humain, externe:<outil> ; verrou : un élément
   humain ou externe est verrouillé par défaut, la régénération ne le déplace ni ne le modifie, elle signale les conflits ; réimport en 3 voies :
   base exportée / version externe / version actuelle » ; « une retouche faite à la main ailleurs ne doit jamais être écrasée par une régénération »).
   - `uid` : on every artefact of a list (part, assembly, board, software, load case, life-cycle study) and on the elements the round trips follow
     (TRACKED : the operations and interfaces of a part, the instances and mates of an assembly, the functions, blocks, components, nets, tracks,
     vias and planes of a board, the objects and wires of the software, the rows of the requirements and of the ICD). An element that has none
     yet gets one DERIVED from where it is (`uidFor` : kind, artefact, list, key) — the same every time, so a file kept before v0.290.0 reads
     unchanged and gets the same uids as the project it came from ; `ensureUids` writes them, once, so that they survive a rename. The format
     is that of a UUID (RFC 9562, version 8 : name-based, SHA-256).
   - `origin` : who made it — `auto` (the tool : Placer, Router, blocks, twin), `ia`, `humain`, `externe:<outil>` (KiCad, Onshape, an expert's
     tool). A track the Router laid carries `auto: true` already : it reads as `auto`.
   - `locked` : what a regeneration never moves nor changes — the field the PCBA already gave a track or a via locked by hand (pcba/route.js,
     pcba/move.js). Locked by default : `humain` and `externe:*` ; `locked: true` locks anything, `locked: false` unlocks. An element with no
     origin (kept before) is not locked : what the tool did before goes on.
   - `merge3` : the three-way merge of a list by uid (base / theirs / mine) — the reading of the exchange package and of a KiCad board use it.
   uid, origin and locked are not the design : a review signature and a release ignore them (core/review.js : VOLATILE). Pure : no page. */

import { sha256, canonical } from "./sha256.js";

/** Who made an element, as the screens say it. */
export const ORIGINS = {
  auto: { fr: "Outil", say: "fait par l'outil (Placer, Router, blocs, jumeau)", color: "#64748b", icon: "refresh", locked: false },
  ia: { fr: "IA", say: "écrit par une IA, relu avant d'être appliqué", color: "#7c3aed", icon: "sparkle", locked: false },
  humain: { fr: "Humain", say: "fait par une personne, dans Orbit", color: "#2563eb", icon: "user", locked: true },
  externe: { fr: "Externe", say: "fait dans un autre outil (KiCad, Onshape, l'outil d'un expert), puis relu", color: "#c2410c", icon: "external", locked: true },
};
/** The kind of an origin : « externe:KiCad » → externe. */
export const originKind = (o) => { const s = String(o || ""); return s.startsWith("externe:") || s === "externe" ? "externe" : ORIGINS[s] ? s : null; };
/** The origin of an element : its `origin`, or `auto` for a track or a via the Router laid (`auto: true`), or null (kept before : unknown). */
export const originOf = (x) => (x && typeof x === "object" ? (originKind(x.origin) ? String(x.origin) : x.auto === true ? "auto" : null) : null);
/** A valid origin from what a person or a file says (« KiCad » alone means an external tool). → string | null */
export function asOrigin(s) {
  const t = String(s || "").trim(); if (!t) return null;
  if (ORIGINS[t]) return t; if (/^externe:.+/.test(t)) return t.slice(0, 60);
  if (/^(ai|ia|claude)$/i.test(t)) return "ia"; if (/^(human|humain|person)$/i.test(t)) return "humain"; if (/^(auto|tool|outil)$/i.test(t)) return "auto";
  return `externe:${t.replace(/^external:/i, "").slice(0, 50)}`;
}
/** Is the element locked : what a regeneration must not move nor change. */
export function isLocked(x) {
  if (!x || typeof x !== "object") return false;
  if (x.locked === true) return true; if (x.locked === false) return false;
  const k = originKind(originOf(x)); return !!(k && ORIGINS[k].locked);
}
/** How the lock of an element reads. → { locked, why } */
export function lockState(x) {
  const o = originOf(x), k = originKind(o);
  if (x && x.locked === true) return { locked: true, why: "verrouillé à la main" };
  if (x && x.locked === false) return { locked: false, why: k && ORIGINS[k].locked ? `${ORIGINS[k].fr.toLowerCase()}, déverrouillé à la main` : "déverrouillé" };
  if (k && ORIGINS[k].locked) return { locked: true, why: `${k === "externe" ? `fait dans ${o.slice(8) || "un autre outil"}` : "fait par une personne"} : verrouillé d'office` };
  return { locked: false, why: k ? ORIGINS[k].say : "origine inconnue (gardé avant v0.290.0)" };
}
/** Say who made it : `origin` written, `auto: true` of the Router left as it is ; o.locked sets the lock too. Mutates. → the element */
export function setOrigin(x, origin, o = {}) { const v = asOrigin(origin); if (!x || !v) return x; x.origin = v; if (o.locked !== undefined) x.locked = !!o.locked; return x; }

/* ---------- what the round trips follow ---------- */
const byId = (x) => (x && x.id !== undefined && x.id !== null ? String(x.id) : null);
/** The lists followed, by kind of artefact : the field, and the key that names an element that has no uid yet (null : its place in the list). */
export const TRACKED = {
  part: { features: byId, interfaces: byId },
  assembly: { instances: byId, mates: byId, geomates: byId, relations: byId },      // a geometric mate (core/geo_mates.js) is followed like a mate of interfaces : same sequence of ids
  board: { functions: byId, blocks: byId, parts: (x) => (x && x.ref ? String(x.ref) : null), nets: (x) => (x && x.name ? String(x.name) : null), tracks: () => null, vias: () => null, planes: (x) => (x && x.net ? `${x.net}@${x.layer || ""}` : null) },
  software: { objects: byId, wires: (x) => (x && x.from ? `${x.from}>${x.to}` : null) },
  case: {}, lca: {},
  reqs: { rows: (x) => (x && (x.key || x.external_id) ? String(x.key || x.external_id) : null) },
  icd: { rows: byId },
  program: { rows: byId },
  sources: { rows: byId },
  lots: { rows: byId },
};
/** The project lists whose artefacts carry a uid. */
export const UID_LISTS = { part: "parts", assembly: "assemblies", board: "boards", software: "software", case: "cases", lca: "lca" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUid = (s) => UUID.test(String(s || ""));
/** The uid derived from where something is : « part:PN-0042 », « part:PN-0042/features:contour ». A UUID of version 8 (name-based, SHA-256). */
export function uidFor(path) {
  const h = sha256(`dynamiteorbit:${path}`);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-8${h.slice(13, 16)}-${((parseInt(h[16], 16) & 3) | 8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
/** The keys of the elements of a list, unique : a repeated key or none takes its place in the list. → [key] */
function elementKeys(items, keyFn) {
  const seen = new Set(); return (items || []).map((x, i) => { let k = keyFn(x); if (k === null || seen.has(k)) k = `#${i}`; seen.add(k); return k; });
}
/** The elements of an artefact that the round trips follow. kind : part, assembly, board, software, reqs, icd ; art : the artefact (for reqs
    and icd : the object that holds `rows`). → [{ list, key, path, uid (stored or derived), stored (the element has it), origin, locked, value }] */
export function elementsOf(kind, art, artId = art && art.id) {
  const out = [], T = TRACKED[kind] || {};
  for (const [list, keyFn] of Object.entries(T)) {
    const items = art && Array.isArray(art[list]) ? art[list] : []; const keys = elementKeys(items, keyFn);
    items.forEach((x, i) => { if (!x || typeof x !== "object") return; const path = `${kind}:${artId}/${list}:${keys[i]}`;
      out.push({ list, key: keys[i], path, uid: isUid(x.uid) ? x.uid : uidFor(path), stored: isUid(x.uid), origin: originOf(x), locked: isLocked(x), value: x }); });
  }
  return out;
}
/** The uid of an artefact of a list : stored, else derived from its kind and id. */
export const artefactUid = (kind, x) => (x && isUid(x.uid) ? x.uid : uidFor(`${kind}:${x && x.id}`));
/** Write the uids that are missing — on every artefact of a list and every element followed, and on the rows of the requirements and the ICD.
    Mutates (to be called inside a step of the store). → how many were written */
export function ensureUids(project) {
  let n = 0; const put = (x, uid) => { if (x && typeof x === "object" && !isUid(x.uid)) { x.uid = uid; n++; } };
  for (const [kind, list] of Object.entries(UID_LISTS)) for (const a of (project && project[list]) || []) {
    if (!a || typeof a !== "object") continue; put(a, artefactUid(kind, a));
    for (const e of elementsOf(kind, a)) if (!e.stored) put(e.value, e.uid);
  }
  for (const kind of ["reqs", "icd", "program", "sources", "lots"]) { const a = project && project[kind]; if (a && typeof a === "object") for (const e of elementsOf(kind, a, kind)) if (!e.stored) put(e.value, e.uid); }
  return n;
}
/** How many uids are missing (nothing written). */
export function missingUids(project) { return ensureUids(JSON.parse(JSON.stringify(project || {}))); }

/* ---------- a regeneration that respects the locks ---------- */
/** After a regeneration of a list (Placer, Router, blocks, twin) : every locked element of `before` is put back as it was, a regenerated element
    that would take its place (same uid, or same key) is set aside, and each such case is a CONFLICT said in words. keyFn : the key of an
    element (TRACKED). → { list, conflicts: [{ uid, key, why }], kept: n } */
export function keepLocked(before, after, keyFn = byId, o = {}) {
  const B = before || [], A = after || [], locked = B.filter(isLocked), conflicts = [];
  if (!locked.length) return { list: A, conflicts, kept: 0 };
  const lk = new Set(locked.map((x) => keyFn(x)).filter((k) => k !== null)), lu = new Set(locked.map((x) => x.uid).filter(isUid));
  const out = [];
  for (const x of A) {
    const k = keyFn(x), hit = (isUid(x && x.uid) && lu.has(x.uid)) || (k !== null && lk.has(k));
    if (!hit) { out.push(x); continue; }
    const was = locked.find((y) => (isUid(x.uid) && y.uid === x.uid) || (k !== null && keyFn(y) === k));
    if (canonical(strip(was)) !== canonical(strip(x))) conflicts.push({ uid: was.uid || null, key: k, why: `${o.what || "la régénération"} voulait changer ${k ?? "un élément"}, verrouillé (${lockState(was).why}) : gardé tel quel` });
  }
  for (const y of locked) out.push(y);
  return { list: out, conflicts, kept: locked.length };
}
const strip = (x) => { if (!x || typeof x !== "object") return x; const { uid, origin, locked, auto, ext, ...rest } = x; return rest; };
/** An element without what is not its design (uid, origin, locked, the Router's mark, its ids in other tools `ext`) — for comparing two versions of it. */
export const designOf = strip;

/* ---------- three ways ---------- */
/** The state of one thing seen three ways, from the fingerprints (or canonical texts) of its base, their version and mine ; null : absent.
    → same | theirs | mine | both (the same change on both sides) | conflict | added-theirs | added-mine | added-both | removed-theirs | removed-mine
      | removed-both | removed-theirs-changed-mine (they took it out, I changed it) | changed-theirs-removed-mine */
export function threeWay(base, theirs, mine) {
  if (base === null) { if (theirs === null) return mine === null ? "same" : "added-mine"; if (mine === null) return "added-theirs"; return theirs === mine ? "added-both" : "conflict"; }
  if (theirs === null && mine === null) return "removed-both";
  if (theirs === null) return mine === base ? "removed-theirs" : "removed-theirs-changed-mine";
  if (mine === null) return theirs === base ? "removed-mine" : "changed-theirs-removed-mine";
  if (theirs === base) return mine === base ? "same" : "mine";
  if (mine === base) return "theirs";
  return theirs === mine ? "both" : "conflict";
}
/** What a state means, and what the merge does with it unless a person chooses. take : theirs | mine | ask */
export const WAYS = {
  same: { fr: "inchangé", take: "mine" }, theirs: { fr: "changé par eux", take: "theirs" }, mine: { fr: "changé ici seulement", take: "mine" },
  both: { fr: "même changement des deux côtés", take: "mine" }, conflict: { fr: "changé des deux côtés", take: "ask" },
  "added-theirs": { fr: "ajouté par eux", take: "theirs" }, "added-mine": { fr: "ajouté ici", take: "mine" }, "added-both": { fr: "ajouté des deux côtés, pareil", take: "mine" },
  "removed-theirs": { fr: "retiré par eux", take: "theirs" }, "removed-mine": { fr: "retiré ici", take: "mine" }, "removed-both": { fr: "retiré des deux côtés", take: "mine" },
  "removed-theirs-changed-mine": { fr: "retiré par eux, changé ici", take: "ask" }, "changed-theirs-removed-mine": { fr: "changé par eux, retiré ici", take: "ask" },
};
/** The three-way merge of a list by uid. base, theirs, mine : lists of elements ; o : { key (the key of an element without uid), choose
    ({ uid, state, base, theirs, mine }) → "theirs" | "mine" for each conflict (mine when absent), same (a, b) → equal designs }.
    The order is mine's, what comes from them added after. → { list, rows: [{ uid, key, state, take, base, theirs, mine }], conflicts: n } */
export function merge3(base, theirs, mine, o = {}) {
  const keyFn = o.key || byId, idOf = (x, i) => (isUid(x && x.uid) ? x.uid : `k:${keyFn(x) ?? `#${i}`}`);
  const fp = (x) => (x === undefined ? null : canonical(designOf(x)));
  const map = (L) => { const m = new Map(); (L || []).forEach((x, i) => { if (x && typeof x === "object") m.set(idOf(x, i), x); }); return m; };
  const B = map(base), T = map(theirs), M = map(mine), ids = [...new Set([...M.keys(), ...T.keys(), ...B.keys()])], rows = [];
  for (const id of ids) {
    const b = B.get(id), t = T.get(id), m = M.get(id), state = threeWay(b ? fp(b) : null, t ? fp(t) : null, m ? fp(m) : null), way = WAYS[state];
    let take = way.take; if (take === "ask") take = (o.choose && o.choose({ uid: id, state, base: b, theirs: t, mine: m })) === "theirs" ? "theirs" : "mine";
    rows.push({ uid: id, key: keyFn(m || t || b), state, take, base: b, theirs: t, mine: m });
  }
  const list = [];
  for (const r of rows) { const v = r.take === "theirs" ? r.theirs : r.mine; if (v) list.push(r.take === "theirs" && r.mine ? { ...v, uid: v.uid || r.mine.uid } : v); }
  return { list, rows, conflicts: rows.filter((r) => WAYS[r.state].take === "ask").length };
}
