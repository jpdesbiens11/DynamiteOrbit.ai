/* DynamiteOrbit.ai — the screws of a bolted joint, put in place in one click (JP, 5 décembre 2026 : « improve commercial part libraries… »). A
   joint of a bolt pattern already knows its screw — the standard, the size, the length drawn from the stack of the clamped part and the
   engagement of the thread (cad/interfaces.js hardware, cad/standards.js screwLength). « Poser les vis » makes that screw a part of the
   project (cad/mech_parts.js, a purchased part) and puts one in each hole of side A : its shank Concentric with the hole, its bearing face
   on the face it bears on — the face of the interface, the bottom of the counterbore, or flush for a countersunk head (core/geo_mates.js).
   Each screw then follows its parts, turns about its axis, and is a line of the bill of materials ; the joint no longer counts its screws as
   hardware (`placed`). A joint of wood screws (cad/interfaces_wood.js) does the same with the countersunk wood screw of the Quincaillerie
   (cad/mech_parts_wood.js, the same part number as the hardware of the joint) : flush in its countersink, its point in the lead hole of part B.
   What is not done : the nuts and the inserts stay lines of the bill of materials, not placed ; a pan-head wood screw is not in the Quincaillerie. Pure. */

import { matMul, matPoint, matDir, matInvRigid, v3 } from "../cad/vec.js";
import { thread, screwLength } from "../cad/standards.js";
import { patternPoints } from "../cad/interfaces.js";
import { mechPart, MECH_FAMILIES } from "../cad/mech_parts.js";
import { mateHardware, nextJoint } from "./assembly_logic.js";
import { entitiesOf, refOfEntity, lineDist } from "./geo_ref.js";
import { placementOf } from "./asm_form.js";

const STD = { ISO4762: "iso4762", ISO10642: "iso10642", WOODSCREW: "woodScrew" };
/** The joints that receive their screws : a bolt pattern, a wood screw joint. */
export const SCREWED = new Set(["bolt_pattern", "wood_screw", "nail"]);
/* the area of the drive recess of a wood screw, cut through the top of its head (the star of cad/mech_parts_wood.js, or the square) */
const recessArea = (s, square) => { if (square) return s * s; let a = 0; const P = Array.from({ length: 12 }, (_, i) => { const t = i * Math.PI / 6, R = (i % 2 ? 0.36 : 0.5) * s * 1.15; return [R * Math.cos(t), R * Math.sin(t)]; });
  P.forEach((p, i) => { const q = P[(i + 1) % 12]; a += p[0] * q[1] - q[0] * p[1]; }); return Math.abs(a) / 2; };
const r4 = (x) => Math.round(x * 1e4) / 1e4 + 0;
/** The references of the faces of a screw a mate holds to — its shank, the face under its head, the top of a countersunk head — written from
    the same numbers that build it, so that they are found again exactly. */
export function screwRefs(family, size, length) {
  const F = MECH_FAMILIES[family], v = F.sizes[size];
  if (F.shape === "nail") {      // the face under its head on z = 0, the head above ; the shank down to the point (cad/mech_parts_wood.js nailBuild)
    const D = v.D, dh = Math.round(2.25 * D * 1000) / 1000, L = v.L;
    return { shank: { kind: "face", geo: "cylinder", body: "main", sig: { a: [0, 0, 1], c: [0, 0, r4((-L + 1.2 * D) / 2)], r: r4(D / 2), inner: false } },
      seat: { kind: "face", geo: "plane", body: "main", sig: { n: [0, 0, -1], d: 0, c: [0, 0, 0], area: r4(Math.PI * (dh * dh - D * D) / 4) } } };
  }
  if (F.shape === "woodscrew") {      // the shank from the end of the point (1,5 d) to the bottom of the head ; the top of the head flush, its recess cut through it
    const kc = (v.dk - v.d) / 2 / Math.tan((family === "woodScrewGauge" ? 41 : 45) * Math.PI / 180), mid = r4((-length + 1.5 * v.d - kc) / 2);
    return { shank: { kind: "face", geo: "cylinder", body: "main", sig: { a: [0, 0, 1], c: [0, 0, mid], r: r4(v.d / 2), inner: false } },
      seat: { kind: "face", geo: "plane", body: "main", sig: { n: [0, 0, 1], d: 0, c: [0, 0, 0], area: r4(Math.PI * v.dk * v.dk / 4 - recessArea(v.s, family === "woodScrewGauge")) } } };
  }
  const d = parseFloat(size.slice(1)), c = Math.round(Math.min({ M2: 0.4, "M2.5": 0.45, M3: 0.5, M4: 0.7, M5: 0.8, M6: 1, M8: 1.25, M10: 1.5, M12: 1.75 }[size] || 0.1 * d, 0.15 * d) * 1000) / 1000;
  const csk = F.shape === "csk", top = csk ? -(v.dk - d) / 2 : 0, mid = r4((-length + c + top) / 2);
  return { shank: { kind: "face", geo: "cylinder", body: "main", sig: { a: [0, 0, 1], c: [0, 0, mid], r: r4(d / 2), inner: false } },
    seat: csk ? { kind: "face", geo: "plane", body: "main", sig: { n: [0, 0, 1], d: 0, c: [0, 0, 0], area: r4(Math.PI * v.dk * v.dk / 4) } }
      : { kind: "face", geo: "plane", body: "main", sig: { n: [0, 0, -1], d: 0, c: [0, 0, 0], area: r4(Math.PI * (v.dk * v.dk - d * d) / 4) } } };
}
/** What putting the screws of the joint `mid` in place would do. opened, sol, built : what buildAssembly gave ; doc : the assembly. → { why } | { family, size,
    length, part (the spec, when it is not in the project yet), A (the leaf that takes them), points: [{ M (where the screw goes), hole, seat }] } */
export function screwPlan(doc, opened, sol, built, mid, parts = []) {
  const m = (opened.mates || []).find((k) => k.id === mid); if (!m) return { why: `Le joint ${mid} n'est pas dans cet assemblage.` };
  if ((doc.mates.find((k) => k.id === mid) || {}).placed) return { why: `Les vis de ${mid} sont déjà posées.` };
  const leaf = (e) => opened.instances.find((i) => i.id === e.inst), ia = leaf(m.a), ib = leaf(m.b);
  const fa = ia && (built[ia.part].interfaces || []).find((x) => x.id === m.a.iface), fb = ib && (built[ib.part].interfaces || []).find((x) => x.id === m.b.iface);
  if (!fa || !fb || !SCREWED.has(fa.type)) return { why: "Seul un joint de motif de vis ou de vis à bois, ou un joint cloué, reçoit des vis." };
  const wood = fa.type === "wood_screw", nail = fa.type === "nail";
  const [A, iA] = fa.side === "B" ? [fb, ib] : [fa, ia], hw = mateHardware(opened, built, m).find((h) => h.kind === (nail ? "nail" : "screw")); if (!hw) return { why: "Ce joint ne demande pas de vis." };
  const family = nail ? (A.params.kind === "box" ? "nailBox" : "nailCommon") : STD[hw.id.split("-")[0]], size = wood ? String(A.params.d) : hw.size;
  if (wood && (A.opts || {}).head !== "csink") return { why: `La vis ${hw.name} : une tête cylindrique n'est pas dans la Quincaillerie (seule la tête fraisée y est) : posez-la à la main.` };
  if (!family || !MECH_FAMILIES[family].sizes[size]) return { why: `La vis ${hw.name} n'est pas dans la ${wood ? "Quincaillerie" : "bibliothèque des pièces du commerce"}.` };
  const MA = sol.placements[iA.id]; if (!MA) return { why: "La pièce du côté A n'est pas placée." };
  const opts = A.opts || {}, sink = !wood && opts.head === "cbore" ? r4(thread(hw.size).head[1] + 0.4) : 0, f = A.frame, ents = entitiesOf(built[iA.part]), bA = built[iA.part];
  /* the head bears on the far face of part A — the frame of side A is on the face that meets part B, its normal toward B (core/mate_view.js) — or on the bottom of its counterbore */
  const body = (bA.bodies || []).find((x) => x.name === A.body), bb = body ? body.bbox : bA.bbox, ext = Math.abs(f.n[0]) * (bb[3] - bb[0]) + Math.abs(f.n[1]) * (bb[4] - bb[1]) + Math.abs(f.n[2]) * (bb[5] - bb[2]);
  const grip = typeof opts.depth === "number" ? Math.min(opts.depth, ext) : ext, back = v3.neg(f.n);
  const points = patternPoints(A.params.pattern).map(([u, w]) => {
    const local = v3.add(f.o, v3.add(v3.mul(f.u, u), v3.mul(f.v, w))), at = v3.add(local, v3.mul(back, grip - sink));
    const hole = ents.filter((e) => e.geo === "cylinder" && e.sig.inner && Math.abs(Math.abs(v3.dot(e.prim.d, f.n)) - 1) < 1e-6 && lineDist(local, e.prim.o, e.prim.d) < 1e-3).sort((p, q) => p.prim.r - q.prim.r)[0];      // the clearance hole, not the counterbore
    const face = ents.filter((x) => x.geo === "plane" && v3.dot(x.prim.n, back) > 1 - 1e-6 && Math.abs(v3.dot(v3.sub(x.prim.o, at), back)) < 1e-3).sort((p, q) => v3.dist(p.prim.o, at) - v3.dist(q.prim.o, at))[0];      // the far face, or the bottom of the counterbore, where the head bears
    const n = v3.unit(matDir(MA, back)), x = v3.unit(matDir(MA, f.u)), y = v3.cross(n, x), o = matPoint(MA, at);      // the screw : its +Z out of part A, its shank toward part B
    return { M: [x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, n[0], n[1], n[2], 0, o[0], o[1], o[2], 1], hole: hole ? refOfEntity(hole, bA) : null, holeWay: hole ? v3.dot(hole.prim.d, back) > 0 : true, seat: face ? refOfEntity(face, bA) : null };
  });
  if (points.some((p) => (!p.hole && !nail) || !p.seat)) return { why: `Les trous ou la face d'appui de la tête ne se lisent pas sur ${iA.part} construite (lamage ou fraisure ailleurs qu'en face de la tête ?) : posez les vis à la main (bouton « Mate »).` };
  const spec = parts.find((p) => p.id === hw.id) ? null : mechPart({ family, size, length: nail ? undefined : hw.length, id: hw.id });
  return { nail, family, size, length: hw.length, id: hw.id, part: spec, A: iA.id, B: (fa.side === "B" ? ia : ib).id, points, csk: family === "iso10642" || wood, wood };
}
/** Writes the plan into the project (in place, inside one undoable step) : the part when it is new, one instance per hole with its two mates,
    the joint marked `placed`. → { ids (the instances), mates (the geometric mates) } */
export function applyScrews(project, asmId, plan, mid) {
  const doc = project.assemblies.find((a) => a.id === asmId); if (plan.part && !project.parts.some((p) => p.id === plan.part.id)) project.parts.push(plan.part);
  const refs = screwRefs(plan.family, plan.size, plan.length), ids = [], mates = []; let n = nextJoint(doc) - 1;
  doc.geomates = doc.geomates || [];
  plan.points.forEach((p) => {
    let k = 1, iid; do { iid = `${plan.nail ? "clou" : "vis"}${k++}`; } while (doc.instances.some((i) => i.id === iid));
    doc.instances.push({ id: iid, part: plan.id, placement: placementOf(p.M), fastener: { mate: mid, parts: [plan.A, plan.B] } }); ids.push(iid);
    if (p.hole) { const a = { id: `M${++n}`, kind: "concentric", a: { inst: iid, ref: refs.shank }, b: { inst: plan.A, ref: p.hole }, aligned: p.holeWay }; doc.geomates.push(a); mates.push(a.id); }      // a nail has no hole : its head on the face holds it      // the shank along +Z of the screw, the hole as the kernel turned it
    const b = { id: `M${++n}`, kind: "coincident", a: { inst: iid, ref: refs.seat }, b: { inst: plan.A, ref: p.seat }, aligned: plan.csk };      // the face under the head against the face (anti-aligned) ; a countersunk head flush (aligned)
    doc.geomates.push(b); mates.push(b.id);
  });
  doc.mseq = n; doc.mates.find((k) => k.id === mid).placed = { screws: ids };
  return { ids, mates };
}
/** Takes the screws of a joint away again : their instances and their mates ; the joint counts them as hardware again. */
export function dropScrews(doc, mid) {
  const m = (doc.mates || []).find((k) => k.id === mid), ids = new Set(((m && m.placed) || {}).screws || []); if (!m) return 0;
  doc.instances = doc.instances.filter((i) => !ids.has(i.id)); if (doc.geomates) doc.geomates = doc.geomates.filter((g) => !ids.has(g.a.inst) && !ids.has(g.b.inst));
  delete m.placed; return ids.size;
}
/** Is a pair of instances a placed screw and one of the parts of its own joint ? (its thread goes into the tapped hole : not an interference) */
export const ownJoint = (i, j) => !!((i.fastener && i.fastener.parts.includes(j.id)) || (j.fastener && j.fastener.parts.includes(i.id)));
/** The length a screw needs through a stack : for the card. */
export const lengthFor = (grip, engagement) => screwLength(grip, engagement);
export const _test = { matMul, matInvRigid };
