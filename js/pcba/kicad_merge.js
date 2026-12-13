/* DynamiteOrbit.ai — PCBA: the return of a board from KiCad, read THREE WAYS (JP, 5 décembre 2026, programme, session C, step 5 : « une
   retouche faite à la main ailleurs ne doit jamais être écrasée par une régénération »). The base is the board as it left (the
   <id>.orbit.json written with the KiCad project, pcba/kicad_write.js) ; theirs, the board KiCad gives back (read by pcba/kicad_pcb.js) ;
   mine, the board in the project today. Each element is matched on the uuid it carries in KiCad (a footprint, a segment, a via) — the
   stable identifier of core/uid.js, or the one KiCad gave it — and seen three ways by merge3 / threeWay of core/uid.js (one engine for every
   round trip). What KiCad changed and Orbit did not is taken, marked « externe:KiCad » and LOCKED : Placer, Router and the regeneration of
   the blocks leave it where it is (isLocked), and say the conflict. What both changed is a conflict, Orbit's version by default ; a person
   chooses. What KiCad can change is read : a part's place, angle and face ; segments, arcs, vias ; whole planes. The nets come from Orbit :
   a netlist changed in KiCad is said, not taken. Pure : no DOM. */

import { merge3, WAYS, isUid, setOrigin } from "../core/uid.js";
import { KICAD_BASE, boardUids, segmentUid, kicadUid } from "./kicad_write.js";

const r4 = (v) => Math.round(v * 10000) / 10000, P = (p) => [r4(p[0]), r4(p[1])];
const clone = (x) => JSON.parse(JSON.stringify(x));

/** The base file of a round trip (<id>.orbit.json) → { board: id, at, base }. */
export function readKicadBase(text) {
  let j; try { j = JSON.parse(text); } catch { throw new Error("Fichier de base de l'aller-retour illisible (JSON attendu)."); }
  if (!j || j.format !== KICAD_BASE || !j.base || typeof j.base !== "object") throw new Error(`Ce n'est pas la base d'un aller-retour avec KiCad (format « ${KICAD_BASE} » attendu).`);
  return { board: String(j.board || j.base.id || ""), at: j.at || "", base: j.base };
}

/* ---------- what KiCad can change, seen the same way on the three sides ---------- */
function parts(board, ids) { return (board.parts || []).map((p) => ({ uid: ids(p), at: P(p.at || [0, 0]), rot: (((+p.rot || 0) % 360) + 360) % 360, side: p.side || "top", src: p })); }
function segments(board, own) {
  const U = own ? boardUids(board).tracks : null, out = [];
  (board.tracks || []).forEach((t, ti) => {
    const u = own ? U[ti] : kicadUid(t), pts = t.pts || [], seg = (a, b) => (a[0] < b[0] || (a[0] === b[0] && a[1] <= b[1]) ? [P(a), P(b)] : [P(b), P(a)]);
    if (t.arc && pts.length > 2) { out.push({ uid: own ? segmentUid(u, 0, 1) : u, net: t.net || null, layer: t.layer, w: r4(t.w), ends: seg(pts[0], pts.at(-1)), mid: P(t.arc), src: t, ti, j: 0, n: 1 }); return; }
    for (let j = 1; j < pts.length; j++) out.push({ uid: own ? segmentUid(u, j - 1, pts.length - 1) : u, net: t.net || null, layer: t.layer, w: r4(t.w), ends: seg(pts[j - 1], pts[j]), src: t, ti, j: j - 1, n: pts.length - 1 });
  });
  return out;
}
function vias(board, own) { const U = own ? boardUids(board).vias : null; return (board.vias || []).map((v, i) => ({ uid: own ? U[i] : kicadUid(v), net: v.net || null, at: P(v.at), d: r4(v.d), drill: r4(v.drill), src: v })); }
const planes = (board) => (board.planes || []).map((p) => ({ net: p.net, layer: p.layer, src: p }));
/** Only the design fields go to merge3 (src is not compared). */
const bare = (L) => L.map(({ src, ti, j, n, ...x }) => x);
const pinNets = (board) => { const m = new Map(); for (const n of board.nets || []) for (const pin of n.pins || []) m.set(String(pin), n.name); return m; };

/** The plan of a return : mine (the board today), theirs (the board read from KiCad), base (the board as it left). → { parts, tracks, vias,
    planes : merge3 results, conflicts, counts: { taken, kept, conflicts }, notes: [plain French] } */
export function kicadMergePlan(mine, theirs, base) {
  const own = (b) => { const U = boardUids(b).parts; return (p) => U.get(p.ref); };
  const side = { base: { p: parts(base, own(base)), s: segments(base, true), v: vias(base, true), l: planes(base) }, mine: { p: parts(mine, own(mine)), s: segments(mine, true), v: vias(mine, true), l: planes(mine) },
    theirs: { p: parts(theirs, (p) => kicadUid(p)), s: segments(theirs, false), v: vias(theirs, false), l: planes(theirs) } };
  const run = (k, o = {}) => { const r = merge3(bare(side.base[k]), bare(side.theirs[k]), bare(side.mine[k]), o); const src = (L) => new Map(L.map((x) => [x.uid ?? `k:${o.key ? o.key(x) : ""}`, x]));
    const S = { base: src(side.base[k]), theirs: src(side.theirs[k]), mine: src(side.mine[k]) }; r.rows.forEach((row) => { row.src = { base: S.base.get(row.uid), theirs: S.theirs.get(row.uid), mine: S.mine.get(row.uid) }; }); return r; };
  const plan = { parts: run("p"), tracks: run("s"), vias: run("v"), planes: run("l", { key: (x) => `${x.net}@${x.layer}` }), notes: [] };
  const rows = [...plan.parts.rows, ...plan.tracks.rows, ...plan.vias.rows, ...plan.planes.rows];
  plan.conflicts = rows.filter((r) => WAYS[r.state].take === "ask").length;
  plan.counts = { taken: rows.filter((r) => WAYS[r.state].take === "theirs").length, kept: rows.filter((r) => r.state === "mine" || r.state === "added-mine" || r.state === "removed-mine").length, conflicts: plan.conflicts };
  /* what is not taken, and said : a netlist changed in KiCad, a reference renamed there */
  const B = pinNets(base), T = pinNets(theirs), moved = [...B].filter(([pin, n]) => T.has(pin) && T.get(pin) !== n).map(([pin, n]) => `${pin} : ${n} → ${T.get(pin)}`);
  if (moved.length) plan.notes.push(`Netlist changée dans KiCad (${moved.slice(0, 4).join(" ; ")}${moved.length > 4 ? "…" : ""}) : non reprise — les nets viennent d'Orbit (ses fonctions et ses blocs).`);
  for (const r of plan.parts.rows) { const t = r.src.theirs && r.src.theirs.src, m = r.src.mine && r.src.mine.src; if (t && m && t.ref !== m.ref) plan.notes.push(`${m.ref} s'appelle ${t.ref} dans KiCad : le repère d'Orbit est gardé.`); }
  return plan;
}

const takeOf = (row, choices) => { const t = WAYS[row.state].take; return t === "ask" ? (choices && choices[row.uid] === "theirs" ? "theirs" : "mine") : t; };
const kicadMark = (x, uid) => { setOrigin(x, "externe:KiCad", { locked: true }); if (isUid(uid)) x.ext = { ...(x.ext || {}), kicad: uid }; return x; };

/** Apply a plan to the board of the project (mutates, inside one step of the store). theirs : the board read from KiCad (its library brings
    a footprint KiCad added) ; choices : { uid: "theirs" | "mine" } for each conflict (Orbit's version when absent).
    → { moved, added, removed, tracks, vias, planes } (counts) */
export function applyKicadMerge(board, plan, theirs, choices = {}) {
  const out = { moved: 0, added: 0, removed: 0, tracks: 0, vias: 0, planes: 0 };
  /* parts : the place, the angle and the face from KiCad ; a part added there comes with its footprint ; a part taken out there goes, with its pins */
  for (const r of plan.parts.rows) {
    if (takeOf(r, choices) !== "theirs") continue;
    const t = r.src.theirs && r.src.theirs.src, m = r.src.mine && board.parts.find((p) => p === r.src.mine.src || p.ref === r.src.mine.src.ref);
    if (t && m) { m.at = [...t.at]; m.rot = t.rot || 0; m.side = t.side || "top"; kicadMark(m, r.uid); out.moved++; }
    else if (t) { const p = kicadMark({ ...clone(t) }, r.uid); board.parts.push(p); if (theirs.library && theirs.library[t.comp]) board.library = { ...(board.library || {}), [t.comp]: board.library && board.library[t.comp] ? board.library[t.comp] : clone(theirs.library[t.comp]) }; out.added++; }
    else if (m) { board.parts = board.parts.filter((p) => p !== m); for (const n of board.nets || []) n.pins = (n.pins || []).filter((pin) => !String(pin).startsWith(`${m.ref}.`)); out.removed++; }
  }
  /* tracks : a track of Orbit stays whole when none of its segments changed ; else its segments that stay, and those KiCad brings */
  const rowsOf = new Map(); for (const r of plan.tracks.rows) if (r.src.mine) { const k = r.src.mine.ti; if (!rowsOf.has(k)) rowsOf.set(k, []); rowsOf.get(k).push(r); }
  const tracks = [];
  (board.tracks || []).forEach((t, ti) => {
    const rows = rowsOf.get(ti) || [];
    if (rows.every((r) => takeOf(r, choices) === "mine")) { tracks.push(t); return; }
    for (const r of rows) if (takeOf(r, choices) === "mine") { const s = r.src.mine; const { arc, ...rest } = t; tracks.push({ ...clone(rest), pts: t.arc && s.n === 1 ? t.pts : [t.pts[s.j], t.pts[s.j + 1]], ...(t.arc && s.n === 1 ? { arc } : {}), uid: r.uid }); }
  });
  for (const r of plan.tracks.rows) {
    if (takeOf(r, choices) !== "theirs" || !r.src.theirs) continue;
    const t = r.src.theirs.src; tracks.push(kicadMark({ net: t.net || null, layer: t.layer, w: t.w, pts: clone(t.pts), ...(t.arc ? { arc: [...t.arc] } : {}), uid: r.uid }, r.uid)); out.tracks++;
  }
  out.tracks += plan.tracks.rows.filter((r) => takeOf(r, choices) === "theirs" && !r.src.theirs && r.src.mine).length;
  board.tracks = tracks;
  /* vias and planes : taken whole */
  const vs = [];
  for (const r of plan.vias.rows) { const take = takeOf(r, choices), x = take === "theirs" ? r.src.theirs : r.src.mine; if (take === "theirs") out.vias++; if (!x) continue; vs.push(take === "theirs" ? kicadMark({ net: x.src.net || null, at: [...x.src.at], d: x.src.d, drill: x.src.drill, uid: r.uid }, r.uid) : x.src); }
  board.vias = vs;
  const ls = [];
  for (const r of plan.planes.rows) { const take = takeOf(r, choices), x = take === "theirs" ? r.src.theirs : r.src.mine; if (take === "theirs") out.planes++; if (!x) continue; ls.push(take === "theirs" ? kicadMark({ net: x.net, layer: x.layer }) : x.src); }
  board.planes = ls;
  return out;
}

/** The name of a row of the plan, for the screen and the note of the return : a part by its reference, a plane by its net and layer, a segment
    or a via by its net. kind : parts | tracks | vias | planes */
export function rowLabel(kind, r) {
  const x = r.src.mine || r.src.theirs || r.src.base, s = x && x.src;
  return kind === "parts" ? (s && s.ref) || "?" : kind === "planes" ? `${x.net} · ${x.layer}` : kind === "vias" ? `via ${s && s.net ? s.net : ""}`.trim() : `${s && s.net ? s.net : "sans net"} · ${x.layer}`;
}
/** The words of a state of the plan, for the screen. */
export const stateWords = (state) => (WAYS[state] ? WAYS[state].fr : state);
