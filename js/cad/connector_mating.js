/* DynamiteOrbit.ai — the housing on the other side (JP, 5 décembre 2026 : « les 3D des connecteurs détaillés… les actuels sont trop
   basiques »). What mates with a board connector — the cable housing of a wire-to-board header, the socket strip of a pin strip — is
   REBUILT from the same numbers as the header (connector_models.js), so that it goes where the header lets it : its socket contacts
   around the pins, its locking bumps in the windows of the header, or its latch hook under the ramp, its towers in the keyed cavities ;
   a gap of G between the two housings, nothing of one inside the other. Its frame is the header's — X along the row, Y the depth, Z up
   — its bottom at z = 0 ; mated, it is at z = seat over the header. Not the maker's housing, nor its crimp contact : a housing of the
   usual kind, drawn in proportion to what was read, and said so (DETAIL). Pure. */

import { r2, box, cyl, prism, METAL, inset, solidsBox } from "./connector_solids.js";
import { layout, each, cavityOf, modelSolids } from "./connector_models.js";

export const G = 0.15;      // the clearance between two housings that slide one in the other, and between a contact and a pin
const WIRE = (k) => ({ body: "wires", color: k === 1 ? "#c23b3b" : "#2b2f36" });      // the wire of circuit 1 red, the others black : the usual cue of pin 1
/** The details a connector is drawn with, and its housing on the other side : the trade's name (English) and the French word — for the glossary. */
export const DETAIL_WORDS = { leadin: { label: "Lead-in chamfer", fr: "chanfrein d'entrée" }, keyed: { label: "Keyed cavity", fr: "alvéole détrompée" }, ramp: { label: "Latch ramp", fr: "rampe de verrouillage" },
  pin1: { label: "Pin 1 mark", fr: "repère de la broche 1" }, standoff: { label: "Stand-off recess", fr: "dégagement sous le corps" }, jack: { label: "Jack post", fr: "colonnette de verrouillage (vis 4-40 UNC)" },
  keyway: { label: "Master keyway", fr: "rainure de détrompage" }, polar: { label: "Polarizing key", fr: "détrompeur" }, actuator: { label: "Actuator", fr: "volet de verrouillage" },
  bump: { label: "Locking bump", fr: "ergot de verrouillage" }, hook: { label: "Latch hook", fr: "crochet de verrou" }, tower: { label: "Terminal tower", fr: "tour de contact" }, socket: { label: "Socket contact", fr: "contact femelle" } };
export const MATING_WORDS = { plug: { label: "Receptacle housing", fr: "boîtier de câble (femelle)", say: "boîtier de câble (femelle), sur l'embase" },
  silo: { label: "Receptacle housing", fr: "boîtier de câble (femelle)", say: "boîtier de câble (femelle), ses tours dans les alvéoles de l'embase" }, socket: { label: "Socket strip", fr: "barrette femelle", say: "barrette femelle, sur la barrette de picots" } };
/** What a series mates with : "plug" (a housing that goes inside the walls of a shrouded header), "silo" (a housing whose towers go in the
    cavities of a dual-row header), "socket" (a socket strip on a pin strip), or null. */
export function matingOf(S) {
  if (!S) return null;
  if (S.model === "shroud") return S.silos ? "silo" : "plug";
  if (S.model === "strip") return "socket";
  return null;
}
/** Where the housing on the other side sits on the header, mated : the height of its bottom over the board. */
export function matingSeat(S) { const k = matingOf(S); return k === "plug" ? r2(S.floor + 0.1) : k === "silo" || k === "socket" ? r2(S.height + 0.1) : null; }
/** The socket contact that takes a pin : its bore clears the pin's diagonal by G, its tube is as thick as the pitch allows. */
export function socketOf(S) {
  const diag = S.lead ? Math.hypot(S.lead[0], 0.3) : S.round ? S.pin : S.pin * Math.SQRT2, inner = r2(diag + 0.12);
  const room = S.silos ? S.silos - 2 * G - 0.5 : S.pitch - 0.45;
  return { inner, outer: r2(Math.max(inner + 0.15, Math.min(room, inner + 0.5))) };
}
/* a housing inside the walls of the header : on its floor, a socket contact per pin, a locking bump in each window of the front wall,
   the wires out of its top */
function plug(S, n) {
  const P = layout(S, n), { L, W, H } = P, t = S.wall, f = S.floor, seat = matingSeat(S), x0 = t + G, x1 = L - t - G, y0 = t + G, y1 = W - t - G;
  const Hp = r2(H - seat + Math.max(1.2, (H - f) * 0.5)), col = { color: S.mateColor || S.color }, { inner, outer } = socketOf(S), dw = r2(Math.min(S.pitch * 0.85, (y1 - y0) * 0.8));
  const out = [box("corps", "Housing", [x0, y0, 0], [x1 - x0, y1 - y0, Hp], col)];
  for (const [i, u] of (typeof S.slots === "function" ? S.slots(n) : S.slots || []).entries()) { const zw = H - (H - f) * 0.55;
    out.push(box(`loquet${i + 1}`, "Locking bump", [L * u - S.slotW / 2 + 0.08, t * 0.35, zw + 0.1 - seat], [S.slotW - 0.16, y0 - t * 0.35 + 0.05, Math.min(0.8, (H - zw) * 0.45)], col)); }
  return [...out, ...each(P, (c, r, k) => contact(P.xy(c, r), k, -0.05, Hp, inner, outer, dw))];
}
/* a socket contact in its housing, from z0 up to the top of the housing at `top` : the bore, the tube, its bore, the wire */
function contact([x, y], k, z0, top, inner, outer, dw) {
  const M = { ...METAL, pole: k };
  return [cyl(`b${k}`, "", [x, y, z0], "Z", outer, top - z0 - 0.3, { cut: true }), cyl(`p${k}`, "Socket contact", [x, y, z0 + 0.2], "Z", outer, top - z0 - 0.6, M),
    cyl(`a${k}`, "", [x, y, z0 + 0.15], "Z", inner, top - z0 - 0.65, { cut: true, ...M }), cyl(`w${k}`, "Wire", [x, y, top - 0.3], "Z", dw, 6, WIRE(k))];
}
/* a housing over the header : a tower in each keyed cavity, the tower's socket contact, the latch arm and its hook under the ramp */
function silo(S, n) {
  const P = layout(S, n), { L, W, H } = P, f = S.floor, seat = matingSeat(S), Hb = r2(Math.max(3, (H - f) * 0.6)), col = { color: S.mateColor || S.color }, { inner, outer } = socketOf(S);
  const zb = r2(f + 0.6 - seat), dw = r2(Math.min(S.pitch, S.rowPitch || S.pitch) * 0.7), out = [box("corps", "Housing", [0, 0, 0], [L, W, Hb], col)];
  out.push(...each(P, (c, r, k) => [prism(`t${k}`, "Terminal tower", "XY", inset(cavityOf(S, P, c, r), G), zb, -zb + 0.05, col), ...contact(P.xy(c, r), k, zb, Hb, inner, outer, dw)]));
  if (S.latch) { const [w, d, , z] = S.latch, s = S.latchSide === "+Y" ? 1 : -1, ta = 0.8, yIn = s < 0 ? -(d + G) : W + d + G, yOut = yIn + s * ta, za = z - 1.2 - seat, wa = w + 1.2;
    out.push(box("bras", "Latch arm", [L / 2 - wa / 2, Math.min(yIn, yOut), za], [wa, ta, Hb - za], col), box("pont", "", [L / 2 - wa / 2, Math.min(yOut, s < 0 ? 0.5 : W - 0.5), Hb * 0.4], [wa, Math.abs((s < 0 ? 0.5 : W - 0.5) - yOut), Hb * 0.6], col),
      box("crochet", "Latch hook", [L / 2 - w / 2, s < 0 ? yIn - 0.05 : W + 0.1, z - 1 - seat], [w, d + G - 0.05, 0.9], col)); }
  return out;
}
/* a socket strip on a pin strip : a cell per post, its square hole, two contact blades joined at the top */
function socket(S, n) {
  const P = layout(S, n), a = S.pitch, Hs = 8.5, col = { color: S.mateColor || S.color }, h = r2(Math.max(0.9, S.pin + 2 * G + 0.04)) / 2, b = 0.1;
  return each(P, (c, r, k) => { const [x, y] = P.xy(c, r), M = { ...METAL, pole: k };
    return [box(`c${k}`, c + r ? "" : "Housing", [x - a / 2 + 0.05, y - a / 2 + 0.05, 0], [a - 0.1, a - 0.1, Hs], col), box(`h${k}`, "", [x - h, y - h, -0.05], [2 * h, 2 * h, Hs + 0.1], { cut: true }),
      box(`p${k}`, "Socket contact", [x - h + 0.02, y - 0.3, 0.3], [b, 0.6, Hs - 1.1], M), box(`q${k}`, "", [x + h - 0.02 - b, y - 0.3, 0.3], [b, 0.6, Hs - 1.1], M), box(`r${k}`, "", [x - h + 0.02, y - 0.3, Hs - 0.9], [2 * h - 0.04, 0.6, 0.1], M)]; });
}
const MAKE = { plug, silo, socket };
/** The solids of the housing on the other side, for n circuits, in its frame (bottom at z = 0) ; [] when the series has none. */
export function matingSolids(S, n) { const k = matingOf(S); return k ? MAKE[k](S, Math.max(1, Math.round(n))) : []; }
/** Where the mating plane of the header is in the frame of the housing on the other side : the top of the housing of the header — its +Z
    face, where the header's « Raccordement » interface is (the pins are a body of their own) —, less the seat. */
export function matingLevel(S, n) { const B = solidsBox(modelSolids(S, n).filter((s) => !s.body)); return r2(B.min[2] + B.H - matingSeat(S)); }
