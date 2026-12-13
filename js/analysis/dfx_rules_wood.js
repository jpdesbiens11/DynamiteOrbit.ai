/* DynamiteOrbit.ai — DFx rules : woodworking (cad/wood.js). A part of solid wood or of a panel, cut with a saw, drilled, routed : the grain it
   carries, how much it moves with the seasons, where a screw may go, what a router bit leaves. Sources : the Wood Handbook FPL-GTR-282 (2021),
   chapters 8 and 13, read ; the rest is usage, and says so. Wood is not a metal : what is checked here is what the tool can read from the
   part alone — the joints between two parts come with their interfaces. */

import { patternPoints } from "../cad/interfaces.js";
import { rule, num, round, groupBy } from "./dfx_core.js";
import { grainOf, acrossGrain, seasonalMove, species, panel, screwHoles, ROUTER_R, INDOOR_MC, END_GRAIN_SHARE, MDF_EDGE_SHARE, GRAIN_AXES } from "../cad/wood.js";
import { insideCorners, pocketRadiusPath } from "./dfx_rules_cnc.js";

/** The thinnest wall left beside a mortise, mm — usage, not read. */
export const MORTISE_WALL = 6;
const S = { ch8: "Wood Handbook FPL-GTR-282 (2021), chap. 8, p. 8–11 (lu)", ch13: "Wood Handbook FPL-GTR-282 (2021), chap. 13, Table 13–2 et Éq. 13–3, p. 13–5 et 13–16 (lu)",
  use: "Usage de l'atelier de menuiserie (non lu)", dw: "DynamiteOrbit.ai — langage de pièce" };
const R = {
  w01: rule("WD-01", "Sens du fil déclaré", "Une pièce de bois massif dit l'axe de son fil (grain : x, y ou z) ; un contreplaqué, celui de ses faces", "warn", "Le bois est dix à vingt fois plus faible et plus souple en travers du fil : sans le fil, ni la résistance ni le mouvement ne se lisent.", S.dw),
  w02: rule("WD-02", "Le fil le long de la grande dimension", "Dans une pièce longue de bois massif, le fil suit la plus grande dimension ; pas plus de 2 fois plus long en travers du fil que le long du fil", "warn", "Une pièce dont les fibres sont courtes (« short grain ») casse le long du fil au premier choc.", S.use),
  w03: rule("WD-03", "Mouvement du bois en largeur", `Le mouvement en travers du fil entre ${INDOOR_MC.range[0]} et ${INDOOR_MC.range[1]} % d'humidité (intérieur) : ΔD = D · C · ΔM ; au-delà de 1 mm, ne pas coller ni visser rigidement en travers du fil (trous oblongs, panneau flottant dans sa rainure)`, "info", "Une large planche gonfle et rétrécit avec les saisons : tenue rigidement en travers, elle fend ou arrache son assemblage.", S.ch13),
  w04: rule("WD-04", "Angle rentrant à la défonceuse", `Angle rentrant d'une poche ou d'une rainure fermée ≥ R${num(ROUTER_R)} (fraise Ø ${num(2 * ROUTER_R)} mm)`, "warn", "Une fraise ronde laisse son rayon dans l'angle : un angle vif se finit au ciseau, à la main.", S.use, { fix: true }),
  w05: rule("WD-05", "Vis : distance au bout et au bord", "Dans la pièce traversée par la vis : distance au bout (le long du fil) ≥ son épaisseur ; distance au bord ≥ la moitié de son épaisseur", "warn", "Plus près, le bois fend sous la vis.", S.ch8),
  w06: rule("WD-06", "Vis dans le bois de bout ou le chant d'un MDF", `Bois de bout : environ ${Math.round(END_GRAIN_SHARE * 100)} % de la tenue d'une vis dans le côté du fil ; chant d'un MDF : environ ${Math.round(MDF_EDGE_SHARE * 100)} % de celle de sa face — prévoir plus de vis, un tourillon ou une ferrure`, "info", "Une vis dans le bois de bout ou le chant d'un panneau de fibres tient moins, et fend un MDF près du bord.", S.ch8),
  w07: rule("WD-07", "Épaisseur de panneau vendue", "Un contreplaqué ou un MDF a l'épaisseur d'un panneau du commerce", "warn", "Une épaisseur qui n'existe pas se rabote d'un panneau plus épais : du travail et de la perte.", S.use),
  w08: rule("WD-08", "Avant-trou d'une vis à bois", "Avant-trou ≈ 70 % du diamètre à fond de filet dans un résineux, ≈ 90 % dans un feuillu ; trou de passage dans la pièce traversée ; pénétration ≥ 7 × d", "warn", "Sans avant-trou le bois fend ; trop large, la vis ne tient pas.", S.ch8),
  w09: rule("WD-09", "Mortaise : parois, fond, mortaises qui se rencontrent", `Paroi d'une mortaise ≥ ${MORTISE_WALL} mm, fond ≥ 3 mm de bois ; deux mortaises d'un pied qui se rencontrent : les tenons coupés en onglet au bout, ou raccourcis`, "warn", "Une paroi mince fend au collage ou sous la charge ; deux tenons qui se croisent ne peuvent pas entrer tous les deux.", S.use),
};
export const BOOK_WOOD = [{ process: "woodworking", category: "DFM", steps: ["Choisir le bois ou le panneau, et dire le sens du fil", "Débiter à la scie dans le brut vendu, le trait de scie compté",
  "Percer : avant-trou, trou de passage, loin du bout et du bord", "Défoncer : poches et rainures, l'angle au rayon de la fraise", "Laisser le bois bouger : rien de rigide en travers du fil"],
  rules: Object.values(R) }];

/* the box of a mortise in the frame of the part : its pocket from the face, inward (cad/interfaces_wood.js mortise_tenon, side A) */
function mortiseBox(it) {
  const F = it.frame, p = it.params || {}, a = (p.w - 2 * p.sh + (p.clear || 0)) / 2, b = (p.t + (p.clear || 0)) / 2, d = p.L + 1, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const su of [-a, a]) for (const sv of [(p.offset || 0) - b, (p.offset || 0) + b]) for (const sn of [0, -d]) for (let k = 0; k < 3; k++) { const x = F.o[k] + F.u[k] * su + F.v[k] * sv + F.n[k] * sn; lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); }
  return { lo, hi, n: F.n, mitre: !!p.mitre, id: it.id };
}
const AX = ["x", "y", "z"], axisOf = (v) => (v ? v.reduce((b, c, i, a) => (Math.abs(c) > Math.abs(a[b]) ? i : b), 0) : -1);

/* Does a joint hold the part rigid across its grain ? Its wood joints (screws, nails, dowels, glued fingers, a dado) whose points spread across the
   grain over at least half the width : two screws side by side across a board, a glued joint along its end. One screw, a row along the grain,
   a part only laid on another : it can move. Read on the interfaces of the part (their frame and their pattern), said as such. */
const RIGID = new Set(["wood_screw", "nail", "dowel", "finger_joint", "dado", "mortise_tenon"]);
function rigidAcross(ctx, dims, g) {
  const gi = AX.indexOf(g), others = [0, 1, 2].filter((k) => k !== gi), wi = dims[others[0]] >= dims[others[1]] ? others[0] : others[1], width = dims[wi];
  const pts = [];
  for (const it of ctx.built.interfaces || []) {
    if (!RIGID.has(it.type) || !it.frame) continue;
    const F = it.frame, p = it.params || {}, at = (u, v) => F.o[wi] + F.u[wi] * u + F.v[wi] * v;
    if (it.type === "finger_joint" || it.type === "dado") { const w = p.w || 0; pts.push(at(-w / 2, 0), at(w / 2, 0)); }      // the joint runs along its width (said : its frame centred)
    else if (it.type === "mortise_tenon") { const h = ((p.w || 0) - 2 * (p.sh || 0)) / 2; pts.push(at(-h, 0), at(h, 0)); }      // a glued tenon holds across its own width
    else for (const [u, v] of patternPoints(p.pattern)) pts.push(at(u, v));
  }
  return pts.length >= 2 && Math.max(...pts) - Math.min(...pts) >= width / 2 - 1e-6;
}
/** Woodworking : what the wood of the part asks. */
export function checkWood(ctx) {
  const m = ctx.mat, w = m && m.wood, dims = ctx.dims, P = m && panel(m.id), sp = m && species(m.id), g = grainOf(ctx.spec);
  if (!w || !dims) return;
  const thickAx = dims.indexOf(Math.min(...dims)), t = dims[thickAx];
  ctx.run("WD-01", () => {
    if (w.grain && !g) ctx.add("WD-01", { value: "—", limit: "x, y ou z", message: `${m.name} : le sens du fil n'est pas déclaré (grain). Correctif : dire l'axe des fibres de la pièce — d'office, celui de sa plus grande dimension (« ${AX[dims.indexOf(Math.max(...dims))]} »).`,
      fix: ctx.fix(`Fil le long de « ${AX[dims.indexOf(Math.max(...dims))]} »`, { target: "spec", id: null, path: "grain", value: AX[dims.indexOf(Math.max(...dims))] }) });
  });
  ctx.run("WD-02", () => {
    if (!sp || !g) return;
    const a = acrossGrain(dims, g);
    if (a && a.width > 2 * a.along + 1e-6) ctx.add("WD-02", { value: round(a.width / a.along, 2), limit: 2, unit: "× (travers / long du fil)",
      message: `${num(a.width)} mm en travers du fil pour ${num(a.along)} mm le long du fil : une pièce à fibres courtes, qui casse le long du fil. Correctif : tourner le fil le long de la grande dimension, ou prendre un contreplaqué.` });
  });
  ctx.run("WD-03", () => {
    if (!sp || !g) return;
    const a = acrossGrain(dims, g), mv = a && seasonalMove(sp.id, a.width), held = mv && rigidAcross(ctx, dims, g), tenon = (ctx.built.interfaces || []).some((i) => i.type === "mortise_tenon");
    if (mv && Math.abs(mv.mm) >= 0.5 && Math.abs(mv.mm) >= 1 && !held) ctx.add("WD-03", { severity: "info", value: mv.mm, limit: 1, unit: "mm",
      message: `${m.name} large de ${num(a.width)} mm en travers du fil : ${num(mv.mm)} mm de mouvement entre ${mv.range[0]} et ${mv.range[1]} % d'humidité (Wood Handbook, Éq. 13–3). Aucun assemblage de la pièce ne la tient raide en travers du fil : elle peut bouger. Gardez-la libre (attaches de plateau, trous oblongs) quand elle sera montée.` });
    else if (mv && Math.abs(mv.mm) >= 0.5) ctx.add("WD-03", { severity: Math.abs(mv.mm) >= 1 ? "warn" : "info", value: mv.mm, limit: 1, unit: "mm",
      message: `${m.name} large de ${num(a.width)} mm en travers du fil : ${num(mv.mm)} mm de mouvement entre ${mv.range[0]} et ${mv.range[1]} % d'humidité (coefficient ${mv.how} ${num(mv.C, 5)}, Wood Handbook, Éq. 13–3).${Math.abs(mv.mm) >= 1 ? " Correctif : ne pas la coller ni la visser rigidement en travers du fil — trous oblongs, taquets, panneau flottant dans sa rainure." : " Rien à faire de particulier sous 1 mm."}${Math.abs(mv.mm) >= 1 && tenon ? " Un tenon collé tient la pièce sur sa largeur : l'outil avertit d'après l'Éq. 13–3 seule ; la largeur de tenon que l'usage d'atelier tient pour acceptable n'est donnée par aucune source lue, elle n'entre donc pas dans la règle." : ""}` });
  });
  ctx.run("WD-04", () => {
    const joint = new Set((ctx.built.interfaces || []).filter((i) => i.type === "finger_joint" || i.type === "dado" || i.type === "mortise_tenon").map((i) => i.id));      // their corners are the joint's : square by the saw, the jig or the laser ; a mortise by the mortiser or the chisel, the cheeks of a tenon by open saw cuts
    for (const p of ctx.facts.pockets) {
      if (p.iface && joint.has(p.iface)) continue;
      const small = Math.min(p.w, p.h);
      if (!(small > 0) || p.through || p.rMin >= ROUTER_R - 1e-6 || p.rMin >= small / 2 - 1e-3 || insideCorners(ctx, p) === 0) continue;
      const to = Math.min(ROUTER_R, Math.floor((small / 2 - 0.01) * 10) / 10), path = pocketRadiusPath(ctx, p);
      ctx.add("WD-04", { value: p.rMin, limit: ROUTER_R, unit: "mm", feature: p.source, iface: p.iface,
        message: `Poche « ${p.source} » : angle rentrant R${num(p.rMin)}, sous le rayon d'une fraise de défonceuse (R${num(ROUTER_R)}). Correctif : donner R${num(to)} à l'angle, ou le finir au ciseau.`,
        fix: path && to >= ROUTER_R - 1e-6 ? ctx.fix(`Passer l'angle à R${num(to)}`, ctx.patch(p, path, to)) : null });
    }
  });
  const bb = ctx.bbox, holes = ctx.facts.holes.filter((h) => h.at && h.axis && h.d > 0 && h.d <= 10);
  ctx.run("WD-05", () => {
    if (!bb) return;
    for (const grp of groupBy(holes.filter((h) => h.through && axisOf(h.axis) === thickAx), (h) => `${h.source}|${h.d}`)) for (const h of grp) {
      let worst = null;
      for (let k = 0; k < 3; k++) {
        if (k === thickAx) continue;
        const end = sp && g && AX[k] === g, need = end ? t : t / 2;
        for (const dist of [h.at[k] - bb[k], bb[3 + k] - h.at[k]]) if (dist < need - 1e-6 && (!worst || need - dist > worst.need - worst.dist)) worst = { dist, need, end };
      }
      if (worst) { ctx.add("WD-05", { value: round(worst.dist), limit: round(worst.need), unit: "mm", where: h.at, feature: h.source, iface: h.iface,
        message: `Trou Ø${num(h.d)} « ${h.source} » à ${num(worst.dist)} mm ${worst.end ? "du bout (le long du fil)" : "du bord"} d'une pièce de ${num(t)} mm : sous ${num(worst.need)} mm (${worst.end ? "l'épaisseur" : "la moitié de l'épaisseur"}), le bois fend sous la vis. Correctif : éloigner le trou, ou le percer pour une cheville.` }); break; }
    }
  });
  ctx.run("WD-06", () => {
    const gi = g ? GRAIN_AXES.indexOf(g) : -1;
    const blind = holes.filter((h) => !h.through && h.fit !== "dowel"), end = sp && gi >= 0 ? blind.filter((h) => axisOf(h.axis) === gi) : [], edge = P && !P.face ? blind.filter((h) => axisOf(h.axis) !== thickAx) : [];
    if (end.length) ctx.add("WD-06", { value: end.length, limit: "côté du fil", feature: end[0].source, where: end[0].at,
      message: `${end.length} trou${end.length > 1 ? "s" : ""} borgne${end.length > 1 ? "s" : ""} dans le bois de bout : une vis y tient environ ${Math.round(END_GRAIN_SHARE * 100)} % de ce qu'elle tient dans le côté du fil (Wood Handbook, p. 8–11). Correctif : plus de vis, un tourillon collé en travers, ou une ferrure.` });
    if (edge.length) ctx.add("WD-06", { value: edge.length, limit: "face du panneau", feature: edge[0].source, where: edge[0].at,
      message: `${edge.length} trou${edge.length > 1 ? "s" : ""} dans le chant du ${m.name} : une vis y tient environ ${Math.round(MDF_EDGE_SHARE * 100)} % de ce qu'elle tient dans la face (Wood Handbook, Éq. 8–12), et fend le panneau près d'une face. Correctif : vis pour panneaux, avant-trou, à mi-épaisseur, ou un insert.` });
  });
  ctx.run("WD-08", () => {
    const kind = sp ? sp.kind : "panel";
    for (const it of (ctx.built.interfaces || []).filter((i) => i.type === "wood_screw" && i.side === "B")) {
      const want = screwHoles(it.params.d, kind), got = it.opts.pilot || screwHoles(it.params.d, it.opts.kind || "softwood").pilot;
      if (Math.abs(got - want.pilot) > 0.25 + 1e-6) ctx.add("WD-08", { value: got, limit: want.pilot, unit: "mm", iface: it.id,
        message: `Vis à bois Ø${num(it.params.d)} « ${it.id} » : avant-trou Ø${num(got)} dans ${m.name}, ${kind === "hardwood" ? "un feuillu" : kind === "softwood" ? "un résineux" : "un panneau"} — l'avant-trou y est Ø${num(want.pilot)} (${Math.round(want.pilotShare * 100)} % du fond de filet, Wood Handbook p. 8–11). ${got < want.pilot ? "Trop petit, le bois fend" : "Trop grand, la vis ne tient pas"}. Correctif : avant-trou Ø${num(want.pilot)}.`,
        fix: ctx.fix(`Avant-trou Ø${num(want.pilot)}`, { target: "interface", id: it.id, path: "opts.kind", value: kind }, ...(it.opts.pilot ? [{ target: "interface", id: it.id, path: "opts.pilot", value: want.pilot }] : [])) });
      for (const h of ctx.facts.holes.filter((x) => x.iface === it.id && x.at && x.axis)) {
        const k = axisOf(h.axis), exit = bb ? (h.axis[k] > 0 ? bb[3 + k] - h.at[k] : h.at[k] - bb[k]) : null;
        if (h.through || (exit !== null && exit < want.penetration - 1e-6)) { ctx.add("WD-08", { severity: "warn", value: round(h.through ? 0 : exit), limit: round(want.penetration), unit: "mm", iface: it.id, where: h.at,
          message: `Vis à bois Ø${num(it.params.d)} « ${it.id} » : ${num(exit ?? 0)} mm de bois pour la pointe, moins que 7 × d = ${num(want.penetration)} mm (Wood Handbook p. 8–11) — la vis ne prend pas toute sa charge, ou sort de l'autre côté. Correctif : une vis plus fine, une pièce plus épaisse, ou un tourillon.` }); break; }
      }
    }
  });
  ctx.run("WD-09", () => {
    const bb = ctx.built.bbox, M = (ctx.built.interfaces || []).filter((i) => i.type === "mortise_tenon" && i.side !== "B" && i.frame).map(mortiseBox);
    if (!bb || !M.length) return;
    for (const m of M) {
      const kn = axisOf(m.n), walls = [0, 1, 2].filter((k) => k !== kn).map((k) => Math.min(m.lo[k] - bb[k], bb[3 + k] - m.hi[k])), wall = Math.min(...walls);
      const floor = m.n[kn] > 0 ? m.lo[kn] - bb[kn] : bb[3 + kn] - m.hi[kn];
      if (wall < MORTISE_WALL - 1e-6) ctx.add("WD-09", { value: round(wall), limit: MORTISE_WALL, unit: "mm", iface: m.id, message: `Mortaise « ${m.id} » : ${num(round(wall))} mm de paroi, moins que ${MORTISE_WALL} mm (d'usage) — elle fend au collage. Correctif : un tenon plus mince ou décalé (offset), des épaulements plus larges, ou une pièce plus épaisse.` });
      if (floor < 3 - 1e-6) ctx.add("WD-09", { value: round(floor), limit: 3, unit: "mm", iface: m.id, message: `Mortaise « ${m.id} » : ${num(round(floor))} mm de bois sous son fond — elle traverse presque. Correctif : un tenon plus court (L).` });
    }
    for (let i = 0; i < M.length; i++) for (let j = i + 1; j < M.length; j++) {
      const A = M[i], B = M[j]; if (![0, 1, 2].every((k) => A.lo[k] < B.hi[k] - 1e-6 && B.lo[k] < A.hi[k] - 1e-6)) continue;
      const both = A.mitre && B.mitre;
      ctx.add("WD-09", { severity: both ? "info" : "warn", value: "se rencontrent", limit: "onglet ou plus court", iface: A.id,
        message: both ? `Mortaises « ${A.id} » et « ${B.id} » qui se rencontrent : tenons coupés en onglet au bout (mitre), dit — l'onglet n'est pas dessiné ; vérifiez-le à la main.` : `Mortaises « ${A.id} » et « ${B.id} » qui se rencontrent dans la pièce : les deux tenons ne peuvent pas entrer. Correctif : couper leur bout en onglet (mitre: true) ou les raccourcir (L).` });
    }
  });
  ctx.run("WD-07", () => {
    if (!P) return;
    if (!P.thick.some((x) => Math.abs(x - t) <= 0.3)) ctx.add("WD-07", { value: round(t), limit: P.thick.join(" · "), unit: "mm",
      message: `${m.name} de ${num(t)} mm : pas une épaisseur vendue d'usage (${P.thick.map((x) => num(x)).join(", ")} mm). Correctif : prendre l'épaisseur vendue la plus proche, ${num(P.thick.reduce((b, x) => (Math.abs(x - t) < Math.abs(b - t) ? x : b), P.thick[0]))} mm.` });
  });
}
