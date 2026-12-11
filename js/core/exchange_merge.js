/* DynamiteOrbit.ai — an artefact in CONFLICT, merged element by element (the « Reste » of the programme of 5 December : « la fusion élément par
   élément d'un artéfact en conflit »). When a part, an assembly, a board, a software, the requirements or the ICD changed on both sides since the
   package left, the person can take theirs, keep mine — or merge : each element the round trips follow (core/uid.js TRACKED : the operations and
   interfaces of a part, the instances and mates of an assembly, the components, nets, tracks, vias of a board, the blocks of the software, the
   rows of the requirements and of the ICD) is seen three ways by its uid (merge3), and every other field of the artefact as a whole : what
   changed on one side only is taken from that side ; what changed on both sides stays mine, and is counted.
   The base is the artefact as the history kept it at the point the package left from (the manifest names it ; the screen poses a point « Paquet
   d'échange » when the package leaves) — and only when its fingerprint is the one the manifest gives : otherwise there is no base, and the
   artefact is chosen whole, as before. Pure : no page, no store. */

import { TRACKED, merge3, elementsOf, threeWay, WAYS, designOf } from "./uid.js";
import { sha256, canonical } from "./sha256.js";
import { EXCHANGE_KINDS, EXCHANGE_KEYS } from "./exchange_kinds.js";
import { artefactFile, valueOfDoc, contentHash } from "./exchange.js";
import { pointOf } from "./history.js";

const isMap = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const clone = (x) => JSON.parse(JSON.stringify(x));
const projectKeyOf = (kind) => (Object.entries(EXCHANGE_KEYS).find(([, x]) => x.kind === kind) || [null])[0];
/** The artefact as a package carries it — the same transformation as its file, so that its fingerprint compares with the manifest. */
const asCarried = (kind, id, value) => valueOfDoc(kind, artefactFile({ kind, id, key: kind, value }).doc);

/** The base of an artefact : its value at the point the package left from, when its fingerprint is the manifest's. → value | null */
export function baseOf(project, manifest, line) {
  const h = project && project.history, pt = h && manifest && manifest.base && pointOf(h, manifest.base.point);
  if (!pt || !line) return null;
  const K = EXCHANGE_KINDS[line.kind], tree = new Map(pt.tree || []), text = (k) => { const f = tree.get(k); return f && h.objects[f] ? JSON.parse(h.objects[f]) : undefined; };
  let raw;
  if (["part", "assembly", "board"].includes(line.kind)) raw = text(`${line.kind}:${line.id}`);
  else { const v = text(`key:${projectKeyOf(line.kind)}`); raw = K.list ? (Array.isArray(v) ? v.find((x) => x && String(x.id) === String(line.id)) : undefined) : v; }
  if (raw === undefined) return null;
  const carried = asCarried(line.kind, line.id, raw);
  return contentHash(line.kind, carried) === line.sha256 ? carried : null;
}

/** Elements without a stored uid get the one derived from where they are (as ensureUids gives it) : the base kept by the history may be older
    than the uids written at the export. Mutates a copy. */
function withUids(kind, value) {
  if (!isMap(value)) return value; const v = clone(value);
  for (const e of elementsOf(kind, v, v.id ?? kind)) if (!e.stored) e.value.uid = e.uid;
  return v;
}
const fp = (x) => (x === undefined ? null : sha256(canonical(designOf(x))));
/** Merge one artefact three ways, element by element. → { value, lists: [{ list, rows: [{ key, state, take }] }], fields: [{ key, state, take }],
    taken (from them), kept (mine, changed here), conflicts (both sides : mine kept) } */
export function mergeArtefact(kind, base, theirs, mine) {
  const B = withUids(kind, base), T = withUids(kind, theirs), M = withUids(kind, mine), lists = Object.keys(TRACKED[kind] || {}), out = isMap(M) ? clone(M) : {};
  const res = { value: out, lists: [], fields: [], taken: 0, kept: 0, conflicts: 0 };
  const count = (state, take) => { if (WAYS[state].take === "ask") res.conflicts++; else if (take === "theirs" && state !== "same") res.taken++; else if (state !== "same" && !String(state).endsWith("both")) res.kept++; };
  for (const list of lists) {
    if (![B, T, M].some((x) => isMap(x) && Array.isArray(x[list]))) continue;
    const m = merge3((B || {})[list] || [], (T || {})[list] || [], (M || {})[list] || [], { key: TRACKED[kind][list] });
    out[list] = m.list; res.lists.push({ list, rows: m.rows.filter((r) => r.state !== "same").map((r) => ({ key: r.key, state: r.state, take: r.take })) });
    for (const r of m.rows) count(r.state, r.take);
  }
  for (const k of new Set([...Object.keys(B || {}), ...Object.keys(T || {}), ...Object.keys(M || {})])) {
    if (lists.includes(k) || k === "uid") continue;
    const state = threeWay(B && k in B ? fp(B[k]) : null, T && k in T ? fp(T[k]) : null, M && k in M ? fp(M[k]) : null), take = WAYS[state].take === "theirs" ? "theirs" : "mine";
    if (take === "theirs") { if (T && k in T) out[k] = clone(T[k]); else delete out[k]; }
    if (state !== "same") res.fields.push({ key: k, state, take }); count(state, take);
  }
  return res;
}
/** How a merge reads in one line : « 4 éléments d'eux, 2 d'ici, 1 conflit (le vôtre gardé) ». */
export function mergeWords(r) {
  const w = (n, one, many) => (n ? `${n} ${n > 1 ? many : one}` : "");
  return [w(r.taken, "changement d'eux", "changements d'eux"), w(r.kept, "changement d'ici", "changements d'ici"), w(r.conflicts, "conflit (le vôtre gardé)", "conflits (les vôtres gardés)")].filter(Boolean).join(", ") || "rien à fusionner";
}
