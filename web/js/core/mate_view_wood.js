/* DynamiteOrbit.ai — what a joint of the wood is, shown (core/mate_view.js asks here for the four joints of cad/interfaces_wood.js) : its facts
   in words, its hardware as solids in the assembly, its schematic section. Pure. */

import { v3 } from "../cad/vec.js";
import { screwHoles } from "../cad/wood.js";
import { fingers, nailFor } from "../cad/interfaces_wood.js";

const r2 = (x) => Math.round(x * 100) / 100, fr = (x) => String(r2(x)).replace(".", ",");
const COL = { screw: "#3a3f47", dowel: "#d9b46a", glue: "#f2c94c", area: "#ff8a3d" };
export const WOOD_TYPES = new Set(["wood_screw", "nail", "dowel", "finger_joint", "dado", "mortise_tenon"]);

/** The facts of a wood joint, in words. say(key, value) ; hw(kind) : its hardware. */
export function woodFacts(type, p, oA, oB, say, hw) {
  const g = hw("adhesive"), glue = g ? `${fr(g.qty)} mL de ${g.name}` : null;
  if (type === "wood_screw") { const h = screwHoles(p.d, oB.kind || "softwood", null), s = hw("screw");
    say("Wood screws", s ? `${s.qty} × ${s.name}` : `Ø ${fr(p.d)}`); say("Side A — clearance hole", `Ø ${fr(h.clearance)}${oA.head === "csink" ? `, fraisure Ø ${fr(2 * p.d)}` : ""}`);
    say("Side B — lead hole", `Ø ${fr(oB.pilot || h.pilot)} (${Math.round(h.pilotShare * 100)} % du fond de filet, ${oB.kind === "hardwood" ? "feuillu" : oB.kind === "panel" ? "panneau" : "résineux"}), ${fr(oB.depth ?? h.penetration)} mm de profond`);
    say("Penetration", `≥ 7 × d = ${fr(h.penetration)} mm — Wood Handbook, chap. 8, p. 8–11`); }
  else if (type === "nail") { const s = hw("nail");
    say("Nails", s ? `${s.qty} × ${s.name}` : "clou commun"); say("Length", "le plus court vendu qui fait ≥ 3 × l'épaisseur traversée (d'usage)");
    say("Pilot hole", "aucun dans un résineux ; ≈ 3/4 du Ø du clou dans un bois dur ou près d'un bout, pour ne pas fendre (d'usage)"); }
  else if (type === "dowel") { const d = hw("dowel"); say("Dowels", d ? `${d.qty} × ${d.name}` : `Ø ${fr(p.d)} × ${fr(p.length)}`); say("Holes", `Ø ${fr(p.d)}, ${fr(p.length / 2 + 1)} mm de profond de chaque côté`); say("Glue", glue); }
  else if (type === "finger_joint") { const { n, f } = fingers(p.w, p.fw); say("Fingers", `${n} doigts de ${fr(f)} mm sur ${fr(p.w)} mm — les deux du bord sur A`); say("Boards", `A ${fr(p.t)} mm · B ${fr(p.T)} mm`); say("Clearance", `${fr(p.clear || 0)} mm par doigt`); say("Glue", glue); }
  else if (type === "mortise_tenon") { const tw = p.w - 2 * p.sh; say("Tenon", `${fr(tw)} × ${fr(p.t)} mm, ${fr(p.L)} mm de long — joues de ${fr((p.T - p.t) / 2)} mm, épaulements de ${fr(p.sh)} mm (proportions d'usage)`);
    say("Mortise", `${fr(tw + (p.clear || 0))} × ${fr(p.t + (p.clear || 0))} mm, ${fr(p.L + 1)} mm de profond`); say("Glue", glue); }
  else if (type === "dado") { say("Kind", p.kind === "groove" ? "groove (le long du fil)" : p.kind === "rabbet" ? "rabbet (feuillure, au bord)" : "dado (en travers du fil)"); say("Groove", `${fr(p.length)} × ${fr(p.t + (p.clear || 0))} mm, ${fr(p.depth)} mm de profond`); say("Glue", glue); }
}

/** The solids of a wood joint, in the frame of the assembly. F : the frame of the joint ; pts : its points ; out : the list to fill. */
export function woodSolids(def, out) {
  const { frame: F, params: p, A, B } = def, along = (q, d) => v3.add(q, v3.mul(F.n, d)), cyl = (a, b, r, color, what) => out.push({ shape: "cyl", a: a.map(r2), b: b.map(r2), r: r2(r), color, what });
  const P = (a, b) => v3.add(v3.add(F.o, v3.mul(F.u, a)), v3.mul(F.v, b)), loop = (w, h, what) => out.push({ shape: "loop", pts: [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2], [-w / 2, -h / 2]].map(([a, b]) => P(a, b).map(r2)), color: COL.area, what });
  if (def.type === "wood_screw") { const s = def.hardware.find((h) => h.kind === "screw"), L = s ? s.length : 7 * p.d; for (const q of def.pts) cyl(along(q, -def.grip), along(q, L - def.grip), p.d / 2, COL.screw, `vis à bois Ø ${fr(p.d)} × ${L}`); void A; void B; }
  else if (def.type === "nail") { const nl = nailFor(def.grip, p.kind); for (const q of def.pts) cyl(along(q, -def.grip), along(q, nl.L - def.grip), nl.D / 2, COL.screw, nl.name); }
  else if (def.type === "dowel") for (const q of def.pts) cyl(along(q, -p.length / 2), along(q, p.length / 2), p.d / 2, COL.dowel, `tourillon Ø ${fr(p.d)} × ${fr(p.length)}`);
  else if (def.type === "finger_joint") loop(p.w, p.t, `${fingers(p.w, p.fw).n} doigts sur ${fr(p.w)} mm`);
  else if (def.type === "mortise_tenon") loop(p.w - 2 * p.sh, p.t, `tenon ${fr(p.w - 2 * p.sh)} × ${fr(p.t)} × ${fr(p.L)}`);
  else loop(p.length, p.t + (p.clear || 0), `rainure ${fr(p.length)} × ${fr(p.t)}`);
}

/** The section of a wood joint : the items to push, in the drawing frame of core/mate_view.js (W × H). */
export function woodSection(def, h) {
  const { R, LN, TX, note, tag, cx, top, mid, bot, FA, FB, INK, H } = h, p = def.params, it = [];
  if (def.type === "nail") {
    const nl = nailFor(def.grip, p.kind);
    it.push(R(40, top, 150, mid - top, FA), R(40, mid, 150, bot - mid, FB), tag(top + 11, "A"), tag(bot - 5, "B"), R(cx - 2, top, 4, bot - 8 - top, COL.screw), R(cx - 7, top - 3, 14, 3, COL.screw));
    note(mid + 14, `${nl.size} — ${fr(nl.L)} × Ø ${fr(nl.D)}`); it.push(TX(8, H - 6, `${def.pts.length} × nail, no hole drawn — ≥ 3 × the thickness nailed through`, { size: 7.5 }));
  } else if (def.type === "wood_screw" || def.type === "dowel") {
    it.push(R(40, top, 150, mid - top, FA), R(40, mid, 150, bot - mid, FB), tag(top + 11, "A"), tag(bot - 5, "B"));
    if (def.type === "wood_screw") { it.push(R(cx - 7, top, 14, mid - top, "#ffffff", { stroke: "none" }), LN(cx - 7, top, cx - 7, mid), LN(cx + 7, top, cx + 7, mid), R(cx - 4, top, 8, bot - 8 - top, COL.screw), { t: "poly", pts: [[cx - 12, top], [cx + 12, top], [cx + 4, top + 8], [cx - 4, top + 8]], fill: COL.screw, stroke: INK });
      note(top + 16, `clearance Ø ${fr(screwHoles(p.d).clearance)}`); note(mid + 14, `lead hole Ø ${fr(def.B.opts.pilot || screwHoles(p.d, def.B.opts.kind || "softwood").pilot)}`); it.push(TX(8, H - 6, `${def.pts.length} × wood screw Ø ${fr(p.d)} — 7 × d in B`, { size: 7.5 })); }
    else { for (const x of [cx - 30, cx + 30]) it.push(R(x - 6, mid - 24, 12, 48, COL.dowel)); note(mid + 14, `Ø ${fr(p.d)} × ${fr(p.length)}`); it.push(TX(8, H - 6, `${def.pts.length} × dowel, glued`, { size: 7.5 })); }
  } else if (def.type === "finger_joint") {
    const { n } = fingers(p.w, p.fw), w = 150 / n;
    for (let i = 0; i < n; i++) it.push(R(40 + i * w, mid - 18, w, 36, i % 2 === 0 ? FA : FB));
    it.push(tag(mid - 22, "A"), TX(196, mid + 4, "B", { size: 9, weight: 700 })); note(mid + 30, `${n} fingers`); it.push(TX(8, H - 6, `box joint ${fr(p.w)} mm — A ${fr(p.t)} · B ${fr(p.T)}`, { size: 7.5 }));
  } else if (def.type === "mortise_tenon") {
    it.push(R(40, mid, 150, bot - mid, FB), R(cx - 30, 26, 60, mid - 26, FA), R(cx - 10, mid, 20, 30, FA), TX(cx + 34, 40, "A", { size: 9, weight: 700 }), tag(bot - 5, "B"));
    note(mid + 14, `tenon ${fr(p.t)} × ${fr(p.L)} mm`); it.push(TX(8, H - 6, `mortise and tenon ${fr(p.w - 2 * p.sh)} × ${fr(p.t)}, glued`, { size: 7.5 }));
  } else {
    it.push(R(40, mid, 150, bot - mid, FB), R(cx - 10, mid, 20, 16, "#ffffff"), R(cx - 9, 26, 18, mid + 16 - 26, FA), TX(cx + 14, 40, "A", { size: 9, weight: 700 }), tag(bot - 5, "B"));
    note(mid + 14, `${p.kind || "dado"} ${fr(p.depth)} mm`); it.push(TX(8, H - 6, `${fr(p.length)} × ${fr(p.t + (p.clear || 0))} mm, glued`, { size: 7.5 }));
  }
  return it;
}
