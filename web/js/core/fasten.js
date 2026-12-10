/* DynamiteOrbit.ai — a fastener put where the hand touches (JP, 10 décembre 2026 : « Can I add screws or bolt or nails onscreen easily right now
   or not? » ; par menu : « Les deux, dans cet ordre » — after « Poser les vis » of a joint, core/mech_place.js). The usage it follows : the
   fastener placed on a hole of the mechanical modellers — Smart Fasteners and the Toolbox of SolidWorks, « Place from Content Center » of
   Inventor, a part inserted on a mate connector of a hole in Onshape : choose the fastener, then touch the hole ; it arrives already mated.
     - ON A HOLE (an inner cylinder) : the shank Concentric with the hole, the face under the head Coincident with the face the hole opens on
       (a countersunk head : its top flush with that face) — the end of the hole toward the eye, as the hand sees it. It only turns about its axis.
     - ON A PLANE FACE (no hole) : at the point touched, square to the face, the face under the head on it — ONE Coincident mate : it may still
       slide on the face and turn ; the part is not drilled (the tool says it, and a hole would hold it).
   The references of the fastener are read on the fastener as the kernel built it (its shank : the outer cylinder on Z that goes deepest ; its
   seat : the plane on z = 0, square to Z — every fastener of cad/mech_parts.js and cad/mech_parts_wood.js is drawn so), never guessed. Pure. */

import { matDir, matPoint, matInvRigid, matMul, v3 } from "../cad/vec.js";
import { MECH_FAMILIES } from "../cad/mech_parts.js";
import { entitiesOf, refOfEntity } from "./geo_ref.js";

/** The families a touch puts in place : a shank and a head, drawn along Z with the seat on z = 0 (screws, nails, bolts). maker : in the Bricoleur. */
export const FASTEN_FAMILIES = [
  { fam: "woodScrew", maker: true }, { fam: "woodScrewGauge", maker: true }, { fam: "nailCommon", maker: true }, { fam: "nailBox", maker: true },
  { fam: "carriageBolt", maker: true },
  { fam: "iso4762" }, { fam: "iso10642" }, { fam: "iso7380" }, { fam: "iso14581" }, { fam: "iso14583" },
].filter((x) => MECH_FAMILIES[x.fam]);
/** The families offered in a mode : the Bricoleur, the wood hardware and the fasteners of the Magasins ; the Concepteur, all. */
export const fastenFamilies = (maker) => FASTEN_FAMILIES.filter((x) => !maker || x.maker).map((x) => x.fam);

const along = (a, b) => Math.abs(Math.abs(v3.dot(a, b)) - 1) < 1e-6;
/** The shank and the seat of a fastener, read on it as built. → { shank: { ref, prim }, seat: { ref, prim, top (a countersunk head : its top is the seat) } } | { why } */
export function fastenerRefs(built) {
  const ents = entitiesOf(built), Z = [0, 0, 1];
  const shank = ents.filter((e) => e.kind === "face" && e.geo === "cylinder" && !e.sig.inner && along(e.prim.d, Z) && Math.hypot(e.prim.o[0], e.prim.o[1]) < 1e-3).sort((a, b) => a.prim.o[2] - b.prim.o[2])[0];
  const seat = ents.filter((e) => e.kind === "face" && e.geo === "plane" && along(e.prim.n, Z) && Math.abs(e.prim.o[2]) < 1e-3).sort((a, b) => b.sig.area - a.sig.area)[0];
  if (!shank || !seat) return { why: "La tige ou l'appui de la tête de cette fixation ne se lit pas : posez-la à la main (« Mate »)." };
  return { shank: { ref: refOfEntity(shank, built), prim: shank.prim }, seat: { ref: refOfEntity(seat, built), prim: seat.prim, top: seat.prim.n[2] > 0 } };
}

const frameAt = (z, o) => { const ref = Math.abs(z[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], x = v3.unit(v3.cross(ref, z)), y = v3.cross(z, x);
  return [x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, o[0], o[1], o[2], 1]; };
/** Where a fastener goes on what the hand touched, and the mates that hold it.
    t : { inst, built (the part touched, as built), ent (the entity touched : { geo, prim } in the frame of the part, as entitiesOf gives it),
          M (the placement of the part), eye (from the part toward the eye, world), at (the point touched, world) } ; F : fastenerRefs(...)
    → { M (the fastener, world), on: "hole" | "face", mates: [{ kind, a (on the fastener), b (on the part), aligned }], held (in words) } | { why } */
export function fastenAt(t, F) {
  if (!F || F.why) return { why: (F && F.why) || "Choisissez d'abord la fixation." };
  const e = t.ent, Mi = matInvRigid(t.M), eyeL = v3.unit(matDir(Mi, t.eye));
  if (e.geo === "cylinder" && e.sig.inner) {
    const d = v3.unit(e.prim.d), out = v3.dot(d, eyeL) >= 0 ? d : v3.neg(d), c = e.prim.o, lvl = (p) => v3.dot(v3.sub(p, c), out);
    /* the face the hole opens on, toward the eye : the nearest plane square to the hole beyond its middle */
    const face = entitiesOf(t.built).filter((x) => x.kind === "face" && x.geo === "plane" && v3.dot(x.prim.n, out) > 1 - 1e-6 && lvl(x.prim.o) > 1e-6).sort((a, b) => lvl(a.prim.o) - lvl(b.prim.o))[0];
    if (!face) return { why: "La face où ce trou débouche ne se lit pas (elle n'est pas plane, ou le trou ne débouche pas de ce côté) : tournez la vue vers l'entrée du trou, ou posez la fixation à la main." };
    const o = v3.add(c, v3.mul(out, lvl(face.prim.o))), Mw = matMul(t.M, frameAt(out, o));
    const r = e.prim.r, s = F.shank.prim.r, fit = s > r + 1e-3 ? `la tige (Ø ${f1(2 * s)}) est plus grosse que le trou (Ø ${f1(2 * r)}) : un avant-trou, ou une autre taille` : null;
    return { M: Mw, on: "hole", mates: [
      { kind: "concentric", a: F.shank.ref, b: refOfEntity(e, t.built), aligned: v3.dot(d, out) > 0 },      // the +Z of the fastener goes out of the hole, toward the eye
      { kind: "coincident", a: F.seat.ref, b: refOfEntity(face, t.built), aligned: F.seat.top }],      // the face under the head against the face (anti-aligned) ; a countersunk head flush (aligned)
      held: `dans le trou Ø ${f1(2 * r)} : Concentric, ${F.seat.top ? "la tête affleurante" : "la tête sur la face"} (Coincident) — elle ne fait plus que tourner sur son axe`, fit };
  }
  if (e.geo === "plane") {
    const n = v3.unit(e.prim.n), p = matPoint(Mi, t.at), o = v3.sub(p, v3.mul(n, v3.dot(v3.sub(p, e.prim.o), n))), Mw = matMul(t.M, frameAt(n, o));
    return { M: Mw, on: "face", mates: [{ kind: "coincident", a: F.seat.ref, b: refOfEntity(e, t.built), aligned: F.seat.top }],
      held: "posée sur la face, au point touché : un Coincident la tient sur la face — elle peut encore y glisser et tourner ; la pièce n'est pas percée (un trou la tiendrait)" };
  }
  return { why: "Touchez un trou (un cylindre intérieur) ou une face plane." };
}
/** The hole the eye looks into, near the pointer : among the holes of the parts (list : [{ inst, built, M }]), the one whose entry toward the eye
    is within `tol` (mm, world) of the line of sight through `at`, the nearest to the eye. eye : from the scene toward the eye (unit, world).
    → { inst, built, M, ent, plan } | null — the snap of the modellers onto a hole, so that a small hole is caught without aiming at its wall. */
export function holeNear(list, F, at, eye, tol) {
  let best = null;
  for (const c of list) for (const ent of entitiesOf(c.built)) {
    if (ent.kind !== "face" || ent.geo !== "cylinder" || !ent.sig.inner || Math.abs(v3.dot(v3.unit(matDir(c.M, ent.prim.d)), eye)) < 0.5) continue;      // looked into, not from the side
    const plan = fastenAt({ built: c.built, ent, M: c.M, eye, at }, F); if (plan.why) continue;
    const o = matPoint(plan.M, [0, 0, 0]), w = v3.sub(o, at), off = v3.len(v3.sub(w, v3.mul(eye, v3.dot(w, eye)))), depth = v3.dot(w, eye);
    if (off > Math.max(tol, ent.prim.r)) continue;
    if (!best || depth > best.depth + 1e-6 || (Math.abs(depth - best.depth) <= 1e-6 && off < best.off)) best = { ...c, ent, plan, depth, off };
  }
  return best;
}
/** The other parts the shank goes into : a hole on the same axis, within its length below the seat (its thread in a lead hole is not an
    interference — core/mech_place.js ownJoint). list : [{ inst, built, M }] ; M : the fastener ; L : its length. → [instance ids] */
export function goesInto(list, target, M, L) {
  const o = matPoint(M, [0, 0, 0]), z = v3.unit(matDir(M, [0, 0, 1])), out = [];
  for (const c of list) { if (c.inst === target) continue;
    const hit = entitiesOf(c.built).some((e) => { if (e.kind !== "face" || e.geo !== "cylinder" || !e.sig.inner) return false; const a = matPoint(c.M, e.prim.o), d = v3.unit(matDir(c.M, e.prim.d)), w = v3.sub(a, o);
      return Math.abs(Math.abs(v3.dot(d, z)) - 1) < 1e-6 && v3.len(v3.sub(w, v3.mul(z, v3.dot(w, z)))) < 1e-2 && v3.dot(w, z) < 0 && v3.dot(w, z) > -L; });
    if (hit) out.push(c.inst); }
  return out;
}
/** The sizes of a family in the order of their numbers (« 3 », « 3.5 », « 4 »… ; « #6 », « #8 » ; « 6d », « 8d »). */
export const sizesSorted = (sizes) => sizes.slice().sort((a, b) => parseFloat(a.replace(/[^\d.]/g, "")) - parseFloat(b.replace(/[^\d.]/g, "")));
const f1 = (x) => String(Math.round(x * 10) / 10).replace(".", ",");

/** Writes a fastener into the project (in place, inside ONE undoable step) : the part when it is new, its instance where it goes, its mates.
    project ; asmId ; spec (the purchased part) ; target (the instance touched) ; plan : fastenAt(...) ; placementOf (core/asm_form.js) → { id, mates } */
export function applyFasten(project, asmId, spec, target, plan, placementOf, nextJoint, into = []) {
  const doc = project.assemblies.find((a) => a.id === asmId); if (!project.parts.some((p) => p.id === spec.id)) project.parts.push(spec);
  let k = 1, iid; const stem = spec.library && /nail/i.test(spec.library.mech) ? "clou" : "vis"; do { iid = `${stem}${k++}`; } while (doc.instances.some((i) => i.id === iid));
  doc.instances.push({ id: iid, part: spec.id, placement: placementOf(plan.M), fastener: { touched: plan.on, parts: [target, ...into] } });
  let n = nextJoint(doc) - 1; doc.geomates = doc.geomates || []; const ids = [];
  for (const m of plan.mates) { const g = { id: `M${++n}`, kind: m.kind, a: { inst: iid, ref: m.a }, b: { inst: target, ref: m.b }, aligned: m.aligned }; doc.geomates.push(g); ids.push(g.id); }
  doc.mseq = n; return { id: iid, mates: ids };
}
/** Takes a fastener put by a touch away : its instance and its mates. */
export function dropFasten(doc, iid) {
  doc.instances = doc.instances.filter((i) => i.id !== iid); if (doc.geomates) doc.geomates = doc.geomates.filter((g) => g.a.inst !== iid && g.b.inst !== iid);
}
