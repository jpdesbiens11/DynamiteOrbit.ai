/* DynamiteOrbit.ai — a harness attached to its assembly : its ends follow the connector housings they are crimped in, its way points the
   clips that hold it (JP, 6 décembre 2026 : « attaché le routing des harnais évidemment »). The usage it follows : in the routing modules
   of the modelers, a route starts at a connection point of a connector and passes through the clips ; move a clip, the route follows.
   From a solved assembly (core/assembly_logic.js solveLevels : the opened instances, their placements, the parts built), the ends and
   the lines of the segments are read again ; what moved is said. Pure : no kernel, no DOM. */

import { matPoint, matDir, v3 } from "../cad/vec.js";
import { tidyHarness, segmentDiameters, segmentLine } from "./harness.js";

const r2 = (x) => Math.round(x * 100) / 100;
/** Where the wires leave a housing, in its own frame : the top of its body « wires » (the started wires of a housing on the other side,
    core/elec_mating.js), else the top of the part — and the way they go : +Z. An end may say its own (`exit`, `exitDir`). */
export function exitLocal(end, built) {
  if (Array.isArray(end.exit)) return { p: end.exit, d: end.exitDir || [0, 0, 1] };
  const b = built || {}, w = (b.bodies || []).find((x) => x.name === "wires"), bb = (w && w.bbox) || b.bbox;
  return bb ? { p: [(bb[0] + bb[3]) / 2, (bb[1] + bb[4]) / 2, bb[5]], d: end.exitDir || [0, 0, 1] } : null;
}
/** Where a clip holds the bundle, in its own frame : `library.hold` of a clip of the commerce (cad/mech_parts.js), else the centre of the part. */
export function holdLocal(spec, built) {
  if (spec && spec.library && Array.isArray(spec.library.hold)) return spec.library.hold;
  const bb = built && built.bbox; return bb ? [(bb[0] + bb[3]) / 2, (bb[1] + bb[4]) / 2, (bb[2] + bb[5]) / 2] : null;
}
/** The harness read again from the solved assembly. ctx : { instances (opened), placements, built (part id → build), specOf (part id → spec) }.
    → { def (ends where their housings are, the line of each segment), moved (what changed by more than 0.01 mm), lost (what names an instance
    that is not there) } */
export function attachHarness(rawDef, ctx) {
  const def = tidyHarness(rawDef), inst = new Map((ctx.instances || []).map((i) => [i.id, i])), lost = [], moved = [];
  const pose = (id) => { const i = inst.get(id), M = i && ctx.placements && ctx.placements[id]; return i && M ? { i, M } : null; };
  for (const e of def.ends) {
    if (!e.inst) continue;
    const P = pose(e.inst); if (!P) { lost.push(`${e.label || e.id} : l'occurrence « ${e.inst} » n'est pas dans l'assemblage`); continue; }
    const x = exitLocal(e, (ctx.built || {})[P.i.part]); if (!x) { lost.push(`${e.label || e.id} : « ${P.i.part} » n'est pas construite`); continue; }
    const at = matPoint(P.M, x.p).map(r2), dir = v3.unit(matDir(P.M, x.d)).map((k) => Math.round(k * 1e4) / 1e4);
    if (v3.dist(at, e.at) > 0.01 || v3.dist(dir, e.dir) > 1e-3) moved.push(e.label || e.id);
    Object.assign(e, { at, dir }); if (!e.part) e.part = P.i.part;
  }
  for (const n of def.nodes) if (n.inst) { const P = pose(n.inst), h = P && holdLocal((ctx.specOf || (() => null))(P.i.part), (ctx.built || {})[P.i.part]); if (h) { const at = matPoint(P.M, h).map(r2); if (v3.dist(at, n.at) > 0.01) moved.push(n.label || n.id); n.at = at; } else lost.push(`${n.label || n.id} : l'occurrence « ${n.inst} » n'est pas dans l'assemblage`); }
  const dia = segmentDiameters(def);
  for (const s of def.segments) {
    const resolve = (v) => { const P = pose(v.inst), h = P && holdLocal((ctx.specOf || (() => null))(P.i.part), (ctx.built || {})[P.i.part]); if (!h) { lost.push(`${s.id} : le clip « ${v.inst} » n'est pas dans l'assemblage`); return null; } return matPoint(P.M, h).map(r2); };
    const old = s.pts; delete s.pts;
    const pts = segmentLine(def, s, (dia.get(s.id) || { D: 1 }).D, resolve);
    if (pts) { if (!old || old.length !== pts.length || pts.some((p, k) => v3.dist(p, old[k]) > 0.01)) moved.push(s.id); s.pts = pts; } else if (old) s.pts = old;
  }
  return { def, moved: [...new Set(moved)], lost };
}
/** The instance of the harness in its assembly stays at the origin : its route is written in the frame of the assembly. */
export const harnessInstance = (id, part) => ({ id, part, routed: true, placement: { t: [0, 0, 0], r: [0, 0, 0] } });
/** The harnesses routed in an assembly, read again from it once built (ctx : core/asm_scene.js buildAssembly). → [{ id, def, moved }] — those that moved */
export function followHarnesses(project, asmId, ctx) {
  const out = [];
  for (const p of (project && project.parts) || []) {
    if (!p.harness || p.harness.asm !== asmId || !ctx || !ctx.sol) continue;
    const r = attachHarness(p.harness, { instances: ctx.asm.instances, placements: ctx.sol.placements, built: ctx.built, specOf: (id) => (project.parts || []).find((x) => x.id === id) });
    if (r.moved.length) out.push({ id: p.id, def: r.def, moved: r.moved });
  }
  return out;
}
