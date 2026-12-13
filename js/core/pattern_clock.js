/* DynamiteOrbit.ai — the clocking of a bolted joint : at which turns about the axis of the joint do the holes of one side fall on
   the holes of the other ? A joint aligns the two frames of its interfaces (the origin, the normal and the u axis) and then turns
   by its own `angle` (assembly_logic.js mateMatrix). A pattern that is not symmetric — a keyed pattern, rule ASM-12 of the
   assembly skill — fits at ONE turn only ; a 2 × 2 rectangle at two, a circle of n holes at n. The solver asks this module which
   turns fit and places the part at the one nearest to what the joint says ; it says so when none fits.
   Usage followed : the mates of the mechanical modelers place a part from its features, and a bolt circle « clocks » it.
   Pure : reads the parameters of the two interfaces and the joint, never the kernel. */

import { patternPoints } from "../cad/interfaces.js";

export const CLOCK_TOL = 0.05;      // mm : two holes closer than this are the same hole
const rad = Math.PI / 180, wrap = (a) => { let x = ((a % 360) + 360) % 360; if (x > 180 + 1e-9) x -= 360; x = Math.round(x * 1000) / 1000; return Object.is(x, -0) ? 0 : x; };
const rot = ([x, y], a) => { const c = Math.cos(a * rad), s = Math.sin(a * rad); return [c * x - s * y, s * x + c * y]; };
const ptsOf = (i) => { try { return patternPoints(((i && i.params) || {}).pattern); } catch (e) { return null; } };
/* where the side writes its holes in its OWN frame : side B is generated mirrored in v (cad/interfaces.js) */
const inFrame = (i, pts) => (i.side === "B" ? pts.map(([u, v]) => [u, -v]) : pts);

/** Two sets of points, the same within the tolerance (each point used once). */
export function samePoints(P, Q, tol = CLOCK_TOL) {
  if (P.length !== Q.length) return false;
  const used = new Set();
  for (const p of P) { const k = Q.findIndex((q, j) => !used.has(j) && Math.hypot(q[0] - p[0], q[1] - p[1]) <= tol); if (k < 0) return false; used.add(k); }
  return true;
}
/** The turns φ (degrees, −180 < φ ≤ 180) that bring the set Q onto the set P about the origin. [] when none ; null when every point is
    on the axis (any turn fits). */
export function turnsOnto(P, Q, tol = CLOCK_TOL) {
  if (P.length !== Q.length || !P.length) return [];
  const r = (q) => Math.hypot(q[0], q[1]), far = Q.reduce((m, q) => (r(q) > r(m) ? q : m), Q[0]);
  if (r(far) <= tol) return P.every((p) => r(p) <= tol) ? null : [];
  const out = [];
  for (const p of P) {
    if (Math.abs(r(p) - r(far)) > tol) continue;
    const phi = wrap((Math.atan2(p[1], p[0]) - Math.atan2(far[1], far[0])) / rad);
    if (!out.some((x) => Math.abs(wrap(x - phi)) < 0.01) && samePoints(P, Q.map((q) => rot(q, phi)), tol)) out.push(phi);
  }
  return out.sort((a, b) => a - b);
}

/** The holes of side b of the joint as they fall in the frame of side a, for a turn `angle` of the joint (degrees).
    mateMatrix : G = Ta · Fa · (flip ? I : FLIP) · Rz(angle) · inv(Fb) — FLIP being the half turn about u that sets the faces against each other. */
export function bInA(b, angle = 0, flip = false) {
  const q = inFrame(b, ptsOf(b) || []).map((g) => rot(g, angle));
  return flip ? q : q.map(([x, y]) => [x, -y]);
}

/** The clocking of a joint between the interfaces a (of mate.a) and b (of mate.b). null : not a bolt pattern (nothing to clock).
    → { free: true, fits: true }                                       every hole on the axis : any turn
    | { angles: [allowed turns of the joint], angle (what the joint says), fits, best (the allowed turn nearest to it, or null), none, mirror }
    mirror : no turn fits, but the mirror of one side would — one side was written in the frame of its part, not in that of its interface. */
export function clockOf(a, b, mate = {}) {
  if (!a || !b || a.type !== "bolt_pattern" || b.type !== "bolt_pattern") return null;
  const pa = ptsOf(a), pb = ptsOf(b); if (!pa || !pb) return null;
  const P = inFrame(a, pa), flip = !!mate.flip, s = flip ? 1 : -1, angle = wrap(mate.angle || 0);
  const turns = turnsOnto(P, bInA(b, 0, flip));
  if (turns === null) return { free: true, fits: true };
  const angles = turns.map((phi) => wrap(phi / s)).sort((x, y) => x - y);
  const fits = angles.some((x) => Math.abs(wrap(x - angle)) < 0.01);
  const best = angles.length ? angles.reduce((m, x) => (Math.abs(wrap(x - angle)) < Math.abs(wrap(m - angle)) - 1e-9 ? x : m), angles[0]) : null;
  const mirror = !angles.length && !!(turnsOnto(P, bInA(b, 0, flip).map(([x, y]) => [x, -y])) || []).length;
  return { angles, angle, fits, best: fits ? angle : best, none: !angles.length, mirror };
}
/** The joint as the solver uses it : at the allowed turn nearest to what it says. → { mate (the same object when nothing changes), clock } */
export function clockedMate(m, a, b) {
  const clock = clockOf(a, b, m);
  if (!clock || clock.free || clock.fits || clock.none) return { mate: m, clock };
  const mate = { ...m }; if (clock.best) mate.angle = clock.best; else delete mate.angle;
  return { mate, clock };
}
const deg = (x) => `${String(x).replace(".", ",")}°`;
/** What to say of a clocking, in plain words, or null when there is nothing to say. → { level: "check" | "broken", text } */
export function clockNote(clock, partA, partB) {
  if (!clock || clock.free || clock.fits) return null;
  if (clock.none) return { level: "broken", text: `Aucune rotation autour de l'axe du joint ne fait tomber les trous de ${partB} sur ceux de ${partA} : les deux motifs ne sont pas les mêmes${clock.mirror ? " — l'un est le miroir de l'autre : un côté a été écrit dans le repère de sa pièce, pas dans celui de son interface (le côté B est miroité d'office)" : ""}.` };
  return { level: "check", text: `Le joint dit ${deg(clock.angle)} : à cet angle, les trous ne tombent pas les uns sur les autres. Le motif n'entre qu'à ${clock.angles.map(deg).join(", ")} ; la pièce est posée à ${deg(clock.best)}. Écrivez cet angle sur le joint.` };
}
