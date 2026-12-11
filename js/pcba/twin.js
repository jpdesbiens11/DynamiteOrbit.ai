/* DynamiteOrbit.ai — PCBA: the mechanical twin of a board. The electronic board (kind "board") and the part of the
   "pcb" family that stands for it in the assembly are two views of the same object : the part gives the outline, the
   thickness and the mounting holes (its bolt-pattern interface) ; the board gives back its components as envelopes
   with their heights and its nets with their voltages, for the 3-D view, the isolation analysis and the simulation. */

import { roleOf } from "./board_role.js";
import { resolveParams, evalDeep } from "../cad/expr.js";
import { patternPoints, compileInterface } from "../cad/interfaces.js";
import { FACES, faceKey, rotateFrame } from "../cad/vec.js";
import { clearanceHole, thread } from "../cad/standards.js";
import { libraryOf } from "./model.js";
import { outlineFromProfile, isShaped } from "./outline.js";
import { isLocked, lockState } from "../core/uid.js";
import { boardConnectors, twinModel } from "./board_connectors.js";

const KIND = new Set(["ic", "mcu", "connector", "capacitor", "inductor", "relay", "transformer", "mosfet", "sensor", "heatsink", "terminal", "fuse", "resistor", "optocoupler"]);
const r2 = (v) => Math.round(v * 100) / 100;
/** A pattern point (u, v) of an interface, as an offset in the part's XY : read in the frame of its face (a −Z face has v = −Y — cad/vec.js),
    turned by its rot, side B mirrored as compileInterface does. */
function inPlane(iface, [pu, pv]) {
  const F = FACES[faceKey(iface.face || "+Z")] || FACES["+Z"], fr = rotateFrame({ u: F.u, v: F.v, n: F.n }, iface.rot || 0), s = iface.side === "B" ? -1 : 1;
  return [fr.u[0] * pu + fr.v[0] * pv * s, fr.u[1] * pu + fr.v[1] * pv * s];
}

/** Outline, thickness and mounting holes of a "pcb" part, read without building it. → { size, r, t, holes } or null ; a part with a profile
    (pcb.outline : circle, poly, path, outer / holes — v0.289.0) gives also { outline, shape: "part", cutouts, origin, notes } : the polygon of
    the profile (arcs cut to 0.05 mm), its bounding box from (0, 0), the holes moved by the same vector ; origin = where the board's (0, 0)
    sits in the part. */
export function boardFromPart(part) {
  if (!part || !part.pcb) return null;
  const scope = resolveParams(part.params || {}).scope, pcb = evalDeep(part.pcb, scope), holes = [];
  let shaped = null;
  if (pcb.outline) { try { shaped = outlineFromProfile(pcb.outline); } catch (e) { shaped = null; } }
  const size = shaped ? shaped.size : pcb.size || null, dx = shaped ? shaped.shift[0] : 0, dy = shaped ? shaped.shift[1] : 0, at2 = (q) => [r2(q[0] + dx), r2(q[1] + dy)];
  for (const h of pcb.holes || []) for (const at of Array.isArray(h.at[0]) ? h.at : [h.at]) holes.push({ at: at2(at), d: h.d, plated: !!h.plated, land: r2(2 * h.d), kind: "mount" });
  for (const i of part.interfaces || []) {
    if (i.type !== "bolt_pattern") continue;
    const p = evalDeep(i.params || {}, scope), at = evalDeep(i.at || [0, 0], scope), th = thread(p.screw || "M3"), d = clearanceHole(p.screw || "M3", (i.opts && i.opts.fit) || "medium");
    for (const pt of patternPoints(p.pattern)) { const w = inPlane(i, pt), q = at2([at[0] + w[0], at[1] + w[1]]); if (holes.some((h) => Math.hypot(h.at[0] - q[0], h.at[1] - q[1]) < 0.05)) continue;      // the interface made from the holes themselves (mountInterface) : one hole, not two
      holes.push({ at: q, d, plated: false, land: r2(th.head ? th.head[0] + 0.5 : 2 * d), kind: "mount" }); }
  }
  if (shaped) for (const h of shaped.drills) if (!holes.some((x) => Math.hypot(x.at[0] - h.at[0], x.at[1] - h.at[1]) < 0.05)) holes.push({ at: [r2(h.at[0]), r2(h.at[1])], d: h.d, plated: false, land: r2(h.d + 1), kind: "mount" });      // a small round hole of the profile : drilled (NPTH)
  if (!size) return null;
  const out = { size: [r2(size[0]), r2(size[1])], r: shaped ? 0 : pcb.r || 0, t: pcb.t ?? 1.6, holes };
  return shaped ? { ...out, outline: shaped.outline, shape: "part", cutouts: shaped.cutouts, origin: [r2(-dx), r2(-dy)], notes: shaped.notes } : out;
}
const SHAPE_KEYS = ["outline", "shape", "cutouts", "origin"];
/** Takes outline, thickness and holes from the part (its polygon too, when it has a profile ; a part back to size drops it). Returns true when something changed. */
export function inheritFromPart(board, part) {
  const m = boardFromPart(part); if (!m) return false;
  const B = board.board, keys = ["size", "r", "t", "holes", ...SHAPE_KEYS], before = JSON.stringify(keys.map((k) => B[k]));
  Object.assign(B, { size: m.size, r: m.r, t: m.t, holes: m.holes }); board.part = part.id;
  if (m.outline) { B.outline = m.outline; B.shape = "part"; if (m.cutouts.length) B.cutouts = m.cutouts; else delete B.cutouts; if (m.origin[0] || m.origin[1]) B.origin = m.origin; else delete B.origin; }
  else { for (const k of ["outline", "cutouts", "origin"]) delete B[k]; if (B.shape !== "part") delete B.shape; }
  return JSON.stringify(keys.map((k) => B[k])) !== before;
}
/** The profile a twin part gets from a board with an outline of its own (round, polygon) : the polygon, its cut-outs as holes. null for a rectangle. */
export function twinOutline(board) {
  const b = (board && board.board) || {};
  if (!isShaped(b) || !Array.isArray(b.outline) || b.outline.length < 3) return null;
  const poly = b.outline.map((p) => [r2(p[0]), r2(p[1])]), cuts = (b.cutouts || []).map((c) => ({ poly: c.pts.map((p) => [r2(p[0]), r2(p[1])]) }));
  return cuts.length ? { outer: { poly }, holes: cuts, twin: true } : { poly, twin: true };
}
/** Components and nets of the board, in the form the "pcb" block of a part holds them. */
export function twinBlocks(board, lib = {}) {
  const L = libraryOf(board, lib), components = [], o = ((board.board || {}).origin) || [0, 0];      // a board whose (0, 0) is not the part's : back to the part's coordinates
  const series = new Map(boardConnectors(board, lib).filter((c) => c.series).map((c) => [c.ref, twinModel(c)]));      // a connector of a series : drawn by its model, its « Raccordement » an interface (v0.335.0)
  for (const p of board.parts || []) {
    const def = L[p.comp]; if (!def || !p.at || def.body[2] < 0.3) continue;
    components.push({ ref: p.ref, name: def.name, kind: KIND.has(def.kind) ? def.kind : "other", at: [r2(p.at[0] + o[0]), r2(p.at[1] + o[1])], size: [def.body[0], def.body[1], def.body[2]], side: p.side || "top", ...(p.rot ? { rot: p.rot } : {}), ...(series.has(p.ref) ? { model: series.get(p.ref) } : {}) });
  }
  const nets = {};
  for (const n of board.nets || []) if (Math.abs(n.voltage || 0) > 0 && (n.class === "power" || n.class === "hv")) nets[n.name] = { kind: "dc", voltage: n.voltage };
  return { components, nets };
}
/** The interface of the board's mounting holes (v0.287.0 — the audit of the Rover : a twin with no interface mates with nothing) : a bolt
    pattern on its underside, the screw the holes are drilled for (its points in the frame of the −Z face : u = X, v = −Y — a keyed, non-symmetric
    pattern lands on the holes, not on their mirror), mateable like any other — its key is the board's (« pcb_<id> »), so that a
    seat on a plate or in an enclosure, with the same key and the same pattern, takes it. null without at least two holes. */
export function mountInterface(board) {
  const holes = (((board && board.board) || {}).holes || []).filter((h) => h && Array.isArray(h.at) && !Array.isArray(h.at[0]) && h.kind !== "via");
  if (holes.length < 2) return null; const c = [r2(holes.reduce((s, h) => s + h.at[0], 0) / holes.length), r2(holes.reduce((s, h) => s + h.at[1], 0) / holes.length)], o = board.board.origin || [0, 0];
  const d = Math.min(...holes.map((h) => h.d || 3.2)), screw = d <= 2.9 ? "M2.5" : d <= 3.7 ? "M3" : d <= 4.7 ? "M4" : "M5";
  return { id: "IF1", type: "bolt_pattern", name: `Fixation de ${board.name || board.id}`, key: `pcb_${String(board.id).toLowerCase()}`, partner: "Colonnettes de la carte", side: "A", face: "-Z", at: [r2(c[0] + o[0]), r2(c[1] + o[1])], level: 0,
    params: { screw, pattern: { type: "points", pts: holes.map((h) => [r2(h.at[0] - c[0]), r2(-(h.at[1] - c[1])) || 0]) } }, opts: { head: "none", depth: "through" }, fromHoles: true };
}
/** Where an interface drills its holes, in the plane of its face (x, y of the part for ±Z) : the points of its pattern through its frame —
    side B mirrored in v, `rot` and the face taken into account (cad/interfaces.js compileInterface). */
export function holesOf(iface) {
  try { return compileInterface(iface, 0).features.flatMap((f) => f.at || []); } catch (e) { return patternPoints((iface.params || {}).pattern).map((pt) => { const w = inPlane(iface, pt), a = iface.at || [0, 0]; return [a[0] + w[0], a[1] + w[1]]; }); }
}
/** A twin's interface of its holes written before v0.332.0 : its pattern in the frame of the BOARD, so that on the face −Z it drilled the mirror
    of the board's holes (a pattern symmetric about its centre in y did not show it). Put back in the frame of the interface — the tool's own
    writing (fromHoles), corrected only when its mirror falls exactly on the holes of the part. Mutates `part` ; → true when it changed. */
export function fixMountFrame(part) {
  const pcb = (part && part.pcb) || {}, holes = (pcb.holes || []).flatMap((h) => (Array.isArray(h.at[0]) ? h.at : [h.at])); let changed = false;
  const on = (pts) => pts.length && pts.every((q) => holes.some((h) => Math.hypot(h[0] - q[0], h[1] - q[1]) < 0.05));
  for (const i of (part && part.interfaces) || []) {
    const pat = i.fromHoles && i.type === "bolt_pattern" && i.params && i.params.pattern;
    if (!pat || pat.type !== "points" || on(holesOf(i))) continue;
    const back = { ...pat, pts: pat.pts.map(([u, v]) => [u, r2(-v) || 0]) };
    if (on(holesOf({ ...i, params: { ...i.params, pattern: back } }))) { i.params = { ...i.params, pattern: back }; changed = true; }
  }
  return changed;
}
/** At the opening of a project (a loader of the store, main.js) : each twin gets back the components its board gives today — a twin written before
    v0.335.0 kept its connectors as boxes until its board changed, since `model` is only written by syncTwins. Only `pcb.components` : the
    interfaces, the parameters, the nets and a locked twin are left as they are. Mutates. → [part id] of the twins given their components */
export function refreshTwinComponents(project, lib = {}) {
  const out = [], parts = (project && project.parts) || [];
  for (const b of (project && project.boards) || []) {
    const part = b.part && parts.find((p) => p.id === b.part);
    if (!part || part.family !== "pcb" || !part.pcb || isLocked(part)) continue;
    const { components } = twinBlocks(b, lib);
    if (JSON.stringify(part.pcb.components || []) !== JSON.stringify(components)) { part.pcb = { ...part.pcb, components }; out.push(part.id); }
  }
  return out;
}
/** The part that stands for the board in the assembly : updates `existing` (keeps its parameters, interfaces and zones — a twin that owns no
    interface receives the one of its holes) or makes a new one. */
export function twinPart(board, lib = {}, existing = null) {
  const { components, nets } = twinBlocks(board, lib), b = board.board || {}, mount = mountInterface(board), shape = twinOutline(board), o = b.origin || [0, 0];
  if (existing) return { ...existing, ...(!(existing.interfaces || []).length && mount ? { interfaces: [mount] } : {}), pcb: { ...existing.pcb, components, nets: { ...(existing.pcb.nets || {}), ...nets } } };
  return { dw: "part/1", id: board.part || `${board.id}-PCB`, name: board.name || board.id, family: "pcb", process: "pcb", material: "FR4", revision: board.revision || "A", function: board.description || "Carte électronique.",
    params: {}, interfaces: mount ? [mount] : [], pcb: { ...(shape ? { outline: shape } : { size: [...(b.size || [60, 40])], r: b.r || 0 }), t: b.t || 1.6, holes: (b.holes || []).map((h) => ({ at: [r2(h.at[0] + o[0]), r2(h.at[1] + o[1])], d: h.d })), components, zones: [], nets }, features: [], notes: [`Jumeau mécanique de la carte ${board.id}.`] };
}
/** The twin, kept as the board is designed (demande de JP : « le jumeau numérique fait / mis à jour dès les dimensions et les gros composants connus ») :
    a board whose first component is placed and that has no part yet receives one ; a board that has its part gives it its components and its
    nets whenever they change. Called inside the step that changes the board (a hook of the store) : the twin follows in the same undo step.
    only : the id of the board that changed (every board when absent). → [{ board, part, made, held? (a locked twin, left as it is), why? }] : what was created or updated */
export function syncTwins(project, lib = {}, only = null) {
  const out = [], parts = project.parts || (project.parts = []);
  for (const b of project.boards || []) {
    if (only && b.id !== only) continue;
    let part = b.part ? parts.find((p) => p.id === b.part) : null;
    if (part && (part.family !== "pcb" || !part.pcb)) continue;                 // tied by hand to another kind of part : left alone
    if (!part) {
      if (roleOf(b) === "bench") continue;                                       // a board of the test bench is a tool : no twin is born for it (pcba/board_role.js)
      if (!(b.parts || []).some((p) => p.at)) continue;                           // nothing placed yet : no envelope to give
      const tw = twinPart({ ...b, part: null }, lib); let id = tw.id, n = 2; while (parts.some((p) => p.id === id)) id = `${tw.id}-${n++}`;
      parts.push({ ...tw, id }); b.part = id; out.push({ board: b.id, part: id, made: true }); continue;
    }
    if (fixMountFrame(part)) out.push({ board: b.id, part: part.id, made: false, fixed: "le motif des trous du jumeau est réécrit dans le repère de son interface (il perçait le miroir des trous de la carte)" });      // what the tool wrote wrong, not a regeneration : a locked twin too
    if (isLocked(part)) { out.push({ board: b.id, part: part.id, made: false, held: true, why: `le jumeau ${part.id} est verrouillé (${lockState(part).why}) : la carte ne le change pas` }); continue; }      // made by a person or in another tool (core/uid.js)
    const { components, nets } = twinBlocks(b, lib), next = { ...(part.pcb.nets || {}), ...nets }, mount = !(part.interfaces || []).length ? mountInterface(b) : null;
    if (mount) { part.interfaces = [mount]; out.push({ board: b.id, part: part.id, made: false }); }      // a twin born before v0.287.0 : the interface of its holes, once — never over one it owns
    if (JSON.stringify(part.pcb.components || []) !== JSON.stringify(components) || JSON.stringify(part.pcb.nets || {}) !== JSON.stringify(next)) { part.pcb = { ...part.pcb, components, nets: next }; out.push({ board: b.id, part: part.id, made: false }); }
    /* the outline (v0.289.0) : a board that draws its own (round, polygon) gives it to its twin ; one that takes it from the part ("part") leaves
       the part alone ; one back to a rectangle takes back from the twin the polygon it had given it (twin: true), never a profile of the part's own */
    const B = b.board || {}, own = B.shape !== "part" ? twinOutline(b) : null, theirs = part.pcb.outline || null;
    if (own && JSON.stringify(theirs) !== JSON.stringify(own) && (!theirs || theirs.twin)) { const pcb = { ...part.pcb, outline: own }; delete pcb.size; delete pcb.r; part.pcb = pcb; out.push({ board: b.id, part: part.id, made: false }); }
    else if (!own && B.shape !== "part" && theirs && theirs.twin) { const pcb = { ...part.pcb, size: [...(B.size || [60, 40])], r: B.r || 0 }; delete pcb.outline; part.pcb = pcb; out.push({ board: b.id, part: part.id, made: false }); }
  }
  return out;
}
/** The board a part is the twin of, or null. */
export const boardOfPart = (project, partId) => ((project && project.boards) || []).find((b) => b.part === partId) || null;

