/* DynamiteOrbit.ai — the joints of woodworking, as interfaces (JP, 9 décembre 2026, the wood, step 2 : « des assemblages / outils en bois
   coupés / percés »). The usage they follow : the joints a woodworking book names — a wood screw in its lead hole, a dowel, a finger joint
   (box joint), a dado (or a groove, a rabbet) — each a contract between two parts, like the other interfaces of cad/interfaces.js : one
   definition, the geometry of each side, the mate frame, the hardware of the bill of materials.
   A corner joint does not meet face to face at the faces one sees : the frame of side A is moved INTO the part by the thickness of the part
   it meets (`shift`), so that the two frames coincide where the parts touch — the end of a shelf at the bottom of its dado, the end of a board
   against the inner face of the other in a box joint. Numbers : the Wood Handbook (chap. 8, read) for a wood screw ; the rest is usage, said. */

import { patternPoints } from "./interfaces.js";
import { screwHoles } from "./wood.js";
import { WOOD_HARDWARE } from "./mech_parts_wood.js";

const r2 = (x) => Math.round(x * 100) / 100;
/** Lengths of wood screws usually sold, mm — usage, to check where they are bought. */
export const WOOD_SCREW_LENGTHS = [12, 16, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 100];
/** Diameters of fluted wooden dowels usually sold, mm — usage. */
export const DOWEL_SIZES = [6, 8, 10, 12];
/** PVA wood glue in mL for a glued area (mm²) : a film of 0.1 mm and 30 % more for the squeeze-out — usage. */
const glueMl = (area) => Math.max(0.5, r2((area * 0.1 / 1000) * 1.3));
const glue = (area) => ({ id: "ADH-PVA", name: "Wood glue (PVA)", kind: "adhesive", adhesive: "pva", unit: "mL", qty: glueMl(area) });
/** The fingers of a box joint : an odd number of fingers of equal width across w — the outer two belong to side A. */
export function fingers(w, fw) {
  let n = Math.max(3, Math.round(w / Math.max(1, fw || 10))); if (n % 2 === 0) n += 1;
  return { n, f: r2(w / n) };
}

/** The nail of a nailed joint : the smallest size sold whose length is at least 3 × the thickness nailed through (usage : about two thirds of the
    nail in the part that holds its point) — a common nail, or a box nail (thinner, splits less). → { id, name, size, L, D } */
export function nailFor(grip, kind = "common") {
  const fam = kind === "box" ? "nailBox" : "nailCommon", F = WOOD_HARDWARE[fam], sizes = Object.entries(F.sizes).sort((a, b) => a[1].L - b[1].L);
  const [size, v] = sizes.find(([, x]) => x.L >= 3 * Math.max(1, grip || 0)) || sizes[sizes.length - 1];
  return { fam, id: `${F.idPrefix}-${size}`, name: F.desig(size, null, v), size, L: v.L, D: v.D };
}
export const WOOD_INTERFACES = {
  wood_screw: {
    label: "Wood screw joint", fr: "Assemblage par vis à bois",
    doc: "Une pièce vissée dans une autre. A = la pièce que la vis traverse (trou de passage, fraisure pour une tête fraisée) ; B = la pièce qui tient la pointe (avant-trou de 70 % du fond de filet dans un résineux, 90 % dans un feuillu — Wood Handbook, chap. 8 —, d'après la matière de la pièce B ; profondeur 7 × d). Le motif comme celui d'un motif de vis.",
    params: { d: 4, pattern: { type: "single" } }, optsA: { head: "csink", depth: "through" }, optsB: { kind: null, depth: null },
    compile(side, p, o) {
      const h = screwHoles(p.d, o.kind || "softwood"), pts = patternPoints(p.pattern);
      if (side === "A") return [{ op: "hole", uv: pts, d: h.clearance, depth: o.depth ?? "through", fit: "clearance", ...(o.head === "csink" ? { csink: { d: r2(2 * p.d), angle: 90 } } : {}) }];
      return [{ op: "hole", uv: pts, d: o.pilot || h.pilot, depth: o.depth ?? r2(h.penetration), fit: "pilot" }];
    },
    hardware(p, oA, oB, grip) {
      const n = patternPoints(p.pattern).length, need = Math.max(1, grip || 0) + 7 * p.d, L = WOOD_SCREW_LENGTHS.find((x) => x >= need) || WOOD_SCREW_LENGTHS[WOOD_SCREW_LENGTHS.length - 1];
      return [{ id: `WOODSCREW-${p.d}x${L}`, name: `Wood screw, ${oA.head === "csink" ? "countersunk" : "pan"} head Ø${p.d} × ${L}`, qty: n, kind: "screw", size: `Ø${p.d}`, length: L }];
    },
    gdt: () => null,      // a wood screw is placed by hand : no tolerance frame on the drawing
    signature: (p) => `d${r2(p.d)}|${patternPoints(p.pattern).map((q) => q.map(r2).join(",")).sort().join(";")}`,
  },
  nail: {
    label: "Nailed joint", fr: "Assemblage cloué",
    doc: "Une planche clouée sur une autre. A = la pièce que le clou traverse ; B = la pièce qui tient la pointe. Aucun trou n'est dessiné : dans un résineux, on cloue sans percer ; dans un bois dur ou près d'un bout, un avant-trou d'environ 3/4 du diamètre du clou évite de fendre (d'usage). Le clou : le plus court vendu qui fait au moins 3 × l'épaisseur traversée (d'usage) ; « kind » : common (d'office) ou box (plus mince). Le motif comme celui d'un motif de vis.",
    params: { pattern: { type: "single" }, kind: "common" }, optsA: {}, optsB: {},
    compile: () => [],      // nailed, not drilled
    hardware(p, oA, oB, grip) {
      const n = patternPoints(p.pattern).length, nl = nailFor(grip, p.kind);
      return [{ id: nl.id, name: nl.name, qty: n, kind: "nail", size: nl.size, length: nl.L }];
    },
    gdt: () => null,
    signature: (p) => `${p.kind || "common"}|${patternPoints(p.pattern).map((q) => q.map(r2).join(",")).sort().join(";")}`,
  },
  dowel: {
    label: "Dowel joint", fr: "Assemblage à tourillons",
    doc: "Des tourillons collés dans deux trous borgnes face à face. A et B : un trou du diamètre du tourillon, profond de la moitié de sa longueur plus 1 mm pour la colle (d'usage). Diamètres vendus d'usage : 6, 8, 10, 12 mm ; un tourillon ≈ la moitié à un tiers de l'épaisseur (d'usage).",
    params: { d: 8, length: 30, pattern: { type: "rect", nx: 2, ny: 1, dx: 50, dy: 0 } }, optsA: {}, optsB: {},
    compile: (side, p) => [{ op: "hole", uv: patternPoints(p.pattern), d: p.d, depth: r2(p.length / 2 + 1), fit: "dowel" }],
    hardware(p) {
      const n = patternPoints(p.pattern).length;
      return [{ id: `DOWEL-${p.d}x${p.length}`, name: `Fluted wooden dowel Ø${p.d} × ${p.length}`, qty: n, kind: "dowel", size: `Ø${p.d}`, length: p.length }, glue(n * 2 * Math.PI * p.d * p.length / 2)];
    },
    gdt: () => null,
    signature: (p) => `d${r2(p.d)}|${patternPoints(p.pattern).map((q) => q.map(r2).join(",")).sort().join(";")}`,
  },
  finger_joint: {
    label: "Finger joint (box joint)", fr: "Assemblage à doigts (à entailles droites)",
    doc: "Le coin d'une boîte : des doigts rectangulaires qui s'emboîtent. A = la planche dont on voit le bout (face : son bout, épaisseur t) ; B = la planche qui la reçoit (face : sa face intérieure, près de son bout, épaisseur T) ; « w » la largeur des planches, « fw » la largeur visée d'un doigt (un nombre impair de doigts, les deux du bord sur A), « clear » le jeu par doigt (un trait de laser, une colle). Chaque entaille traverse son épaisseur.",
    params: { w: 100, t: 6, T: 6, fw: 10, clear: 0.1 }, optsA: {}, optsB: {},
    compile(side, p) {
      const n = fingers(p.w, p.fw).n, f = p.w / n, out = [], v = side === "A" ? p.t + 2 : p.t;      // A : the notch runs through its own thickness ; B : exactly A's thickness, from its end
      for (let i = side === "A" ? 1 : 0; i < n; i += 2) out.push({ op: "pocket", rectUV: [f + (p.clear || 0), v], r: 0, depth: p.T, centerUV: [-p.w / 2 + (i + 0.5) * f, 0] });
      return out;
    },
    shift: (side, p) => (side === "A" ? -p.T : 0),      // A's end sits against B's inner face : its frame is T inside its end
    hardware(p) { const { n } = fingers(p.w, p.fw); return [glue(2 * p.w * p.T + n * p.t * p.T)]; },
    gdt: () => null,
    signature: (p) => `${r2(p.w)}|${r2(p.t)}|${r2(p.T)}|${fingers(p.w, p.fw).n}`,
  },
  dado: {
    label: "Dado, groove or rabbet", fr: "Rainure (en travers ou le long du fil) ou feuillure",
    doc: "Une planche dont le bout (ou le chant) entre dans une rainure à fond plat. A = la planche qui entre (face : son bout, épaisseur t) ; B = la planche rainurée (face : celle où la rainure est creusée) : une rainure de « length » × (t + clear), profonde de « depth ». Un dado va en travers du fil, une groove le long ; une feuillure (rabbet) est une rainure posée au bord, qui en sort — la placer à cheval sur le bord. Profondeur d'usage : un tiers à la moitié de l'épaisseur de B.",
    params: { t: 18, depth: 6, length: 200, clear: 0.2, kind: "dado" }, optsA: {}, optsB: {},
    compile(side, p) { return side === "B" ? [{ op: "pocket", rectUV: [p.length, r2(p.t + (p.clear || 0))], r: 0, depth: p.depth }] : []; },
    shift: (side, p) => (side === "A" ? -p.depth : 0),      // the end of A sits at the bottom of the dado
    hardware(p) { return [glue(p.length * (p.t + 2 * p.depth))]; },
    gdt: () => null,
    signature: (p) => `${r2(p.t)}|${r2(p.depth)}|${r2(p.length)}`,
  },
  mortise_tenon: {
    label: "Mortise and tenon", fr: "Assemblage à tenon et mortaise",
    doc: "Le coin d'une table ou d'un cadre : le tenon au bout d'une traverse entre dans une mortaise du pied, collé. A = la pièce mortaisée (face : celle où la mortaise s'ouvre) ; B = la pièce à tenon (face : son bout). « w » la largeur de la traverse, « T » son épaisseur, « t » l'épaisseur du tenon (d'usage : environ le tiers de T), « L » sa longueur, « sh » l'épaulement en haut et en bas, « offset » le décalage du tenon vers la face extérieure (v+), « clear » le jeu de collage, « mitre » : deux tenons qui se rencontrent dans un pied ont le bout coupé en onglet (dit, non dessiné). La mortaise est plus profonde de 1 mm que le tenon (la colle). « w » court le long du u de la face, « T » le long de son v : sur une face de côté (±X, ±Y) u est horizontal et v vertical (cad/vec.js, FACES) ; pour une traverse dont la hauteur est verticale, « rot: 90 » des deux côtés. Proportions d'usage, aucune source lue.",
    params: { w: 80, T: 21, t: 7, L: 25, sh: 10, offset: 0, clear: 0.2, mitre: false }, optsA: {}, optsB: {},
    compile(side, p) {
      const tw = p.w - 2 * p.sh, c = p.clear || 0;
      if (side === "A") return [{ op: "pocket", rectUV: [r2(tw + c), r2(p.t + c)], r: 0, depth: r2(p.L + 1), centerUV: [0, p.offset || 0] }];
      const lo = (p.offset || 0) - p.t / 2, hi = (p.offset || 0) + p.t / 2, a = lo + p.T / 2 + 1, b = p.T / 2 + 1 - hi, out = [];      // the cheeks, 1 mm past the faces ; then the shoulders
      if (a > 1) out.push({ op: "pocket", rectUV: [p.w + 2, r2(a)], r: 0, depth: p.L, centerUV: [0, r2(lo - a / 2)] });
      if (b > 1) out.push({ op: "pocket", rectUV: [p.w + 2, r2(b)], r: 0, depth: p.L, centerUV: [0, r2(hi + b / 2)] });
      if (p.sh > 0) for (const s of [-1, 1]) out.push({ op: "pocket", rectUV: [p.sh + 1, p.t], r: 0, depth: p.L, centerUV: [r2(s * (p.w / 2 - (p.sh - 1) / 2)), p.offset || 0] });
      return out;
    },
    shift: (side, p) => (side === "B" ? -p.L : 0),      // the shoulders of B sit against the face of A : its frame is L inside its end
    hardware(p) { return [glue(2 * (p.w - 2 * p.sh) * p.L + 2 * p.t * p.L)]; },
    gdt: () => null,
    signature: (p) => `${r2(p.w)}|${r2(p.t)}|${r2(p.L)}|${r2(p.sh)}|${r2(p.offset || 0)}`,
  },
};
/** The usual proportions of a mortise and tenon (usage, not read) : the tenon about a third of the rail's thickness, as long as the leg allows. */
export const tenonFor = (T, w, legSide = 0) => ({ T, w, t: r2(Math.max(6, T / 3)), L: r2(legSide ? Math.min(30, legSide * 0.6) : 25), sh: r2(Math.min(12, w * 0.15)), offset: 0, clear: 0.2 });
/** Each joint of the wood : does it carry a turn (it ties the parts once glued or screwed), is it read in a STEP ? */
export const WOOD_JOINT_FACTS = {
  wood_screw: { rigid: true, say: "vis à bois", read: false, why: "un avant-trou ne dit pas la vis ni le bois : la vis se déclare" },
  nail: { rigid: true, say: "assemblage cloué", read: false, why: "un clou ne laisse aucun trou dessiné : le clouage se déclare" },
  dowel: { rigid: true, say: "tourillons collés", read: false, why: "deux trous borgnes ne disent pas le tourillon ni la colle" },
  finger_joint: { rigid: true, say: "assemblage à doigts collé", read: false, why: "des entailles se lisent comme des découpes, pas comme un assemblage" },
  dado: { rigid: true, say: "rainure collée", read: false, why: "une rainure ne dit pas la planche qui y entre" },
  mortise_tenon: { rigid: true, say: "tenon et mortaise collés", read: false, why: "une poche ne dit pas le tenon qui y entre", axis: "w le long du u de la face, T le long de son v ; sur une face de côté, rot: 90 pour une hauteur verticale" },
};
