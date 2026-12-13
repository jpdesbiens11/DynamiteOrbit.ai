/* DynamiteOrbit.ai — the connectors of a board, by their series (JP, 6 décembre 2026 : « vas-t'on voir des connecteurs au bout des harnais de
   type mâle et le même connecteur femelle en 3D sur la carte… difficile de s'imaginer ces interfaces s'ils ne sont pas connectés et dur à
   vérifier aussi » ; par menu : « PF « branchés » d'abord »). The usage it follows : the wire-to-board connection of the great series — a header
   with male pins on the board, a housing with crimped female contacts on the harness — and the way the modelers lay it out (SolidWorks
   Electrical 3D, Creo Cabling) : the connector of the board and the connector of the cable, each a component, « mated ».
   A connector of a board whose land pattern belongs to a series of the Library is drawn on the mechanical twin by the model of its series
   (cad/connector_models.js), each pin on the pad of the same number (fitOnPads : the model is MOVED onto the pads, never stretched) ; it gets
   a « Raccordement » interface whose key names the board and the reference (connectorKey), so that the housing on the other side made for it
   (core/board_mating.js) mates with it alone. How each land pattern is tied to a series is said (`how`, `why`) ; a connector with no series
   stays a box, and the guide says so. Pure : no kernel, no DOM. */

import { SERIES } from "../cad/connector_series.js";
import { modelSolids, modelEnvelope, onBoard } from "../cad/connector_models.js";
import { matingOf } from "../cad/connector_mating.js";
import { solidsBox, extent, placeSolid } from "../cad/connector_solids.js";
import { seriesPackage } from "./footprints.js";
import { libraryOf } from "./model.js";
import { roleOf } from "./board_role.js";
import { FACES, rotateFrame } from "../cad/vec.js";

const r2 = (x) => Math.round(x * 100) / 100 + 0, r4 = (x) => Math.round(x * 1e4) / 1e4 + 0;
const quarter = (rot) => (((Math.round((rot || 0) / 90) % 4) + 4) % 4);

/** The generic land patterns of the board library tied to a series : the pitch and the pin of the land pattern are those of the series ; the
    model of the series is put on its pads. `how` : the words of the register (core/methods.js) — « usage » : a match of the pitch, read on the
    series' data sheet, not the part bought ; the series of the part bought prevails. */
export const PACKAGE_SERIES = [
  { re: /^WTB-(\d+)-2\.0$/, series: "jst-ph", how: "usage", label: "JST PH",
    why: "Le motif générique WTB-n-2,0 de la bibliothèque a le pas de 2,0 mm et le picot de la série JST PH (fiche JST lue : pas 2,0, picot 0,5, trou Ø0,7) : le modèle de la série PH est posé sur ses pastilles. D'usage : la série de la pièce achetée fait foi." },
  { re: /^HDR-1x(\d+)-2\.54$/, series: "samtec-tsw", how: "usage", label: "barrette 2,54",
    why: "Barrette au pas de 0,1 po : le modèle de barrette de la bibliothèque (Samtec TSW, cotes d'usage du pas de 2,54) est posé sur ses pastilles. Son vis-à-vis est une barrette femelle — une fiche de servo ou de variateur en est une, de la même forme." },
];
/** The board connectors that take no housing, and what goes on them instead. */
export const NO_SERIES = [
  { re: /^TB-(\d+)-/, end: "ferrule", label: "bornier à vis", why: "Un bornier à vis reçoit le fil nu, serti dans un embout (ferrule) : aucun boîtier d'en face. Aucune série de bornier n'est dans la bibliothèque : il reste une boîte." },
  { re: /^HDR-2x\d+-1\.27/, end: "tool", label: "programmation", why: "Connecteur de programmation : il reçoit la nappe de la sonde, pas un harnais du produit. Aucune série au pas de 1,27 n'est dans la bibliothèque : il reste une boîte." },
  { re: /^USB-/, end: "tool", label: "USB", why: "Une embase USB reçoit un câble du commerce, pas un harnais. Aucune série USB n'est dans la bibliothèque : elle reste une boîte." },
  { re: /^FLEXJ-/, end: "flex", label: "joint de flex", why: "Un circuit flexible y est soudé : rien ne s'y branche." },
];
/** The trade's names (English) and the French words — for the glossary (core/terms.js). */
export const MATED_WORDS = { header: { label: "Header", fr: "embase (broches mâles, sur la carte)" }, housing: { label: "Receptacle housing", fr: "boîtier de câble (contacts femelles sertis)" },
  crimp: { label: "Crimp contact", fr: "contact à sertir" }, ferrule: { label: "Wire ferrule", fr: "embout de câblage" }, mated: { label: "Mated", fr: "branché" }, unplug: { label: "Unmating access", fr: "accès pour débrancher" } };

/** The key of the « Raccordement » interface of a board connector : the board and its reference — a housing made for it, and only it, takes it. */
export const connectorKey = (boardId, ref) => `pcb_${String(boardId)}_${String(ref)}`.toLowerCase().replace(/[^a-z0-9_.-]+/g, "-");

/** The series of a land pattern. → { series, n, S, how, why, label } | { none: true, end, why, label } | null (not a connector we know) */
export function seriesOfPackage(pkg) {
  const name = String(pkg || ""), direct = seriesPackage(name);
  if (direct) return { series: direct.id, n: direct.n, S: direct.S, how: "series", label: direct.id, why: "Le motif de la carte est celui de la série (connector_series.js) : le modèle va tel quel." };
  for (const P of PACKAGE_SERIES) { const m = P.re.exec(name); if (m) return { series: P.series, n: +m[1], S: SERIES[P.series], how: P.how, label: P.label, why: P.why }; }
  for (const P of NO_SERIES) if (P.re.test(name)) return { none: true, end: P.end, label: P.label, why: P.why };
  return null;
}
/* the pins of a model, by pole : the centre of the contact « p<k> » in the model's frame */
const pinsOf = (S, n) => { const out = new Map(); for (const s of modelSolids(S, n)) { const m = /^p(\d+)$/.exec(s.id || ""); if (m && s.pole) { const [lo, hi] = extent(s); out.set(+m[1], [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2]); } } return out; };
/** Where the model of a series goes over the pads of a land pattern (local, the part centred) : the move d [dx, dy] that puts pin 1 on pad 1, and
    the largest miss of the other pins. → { d, miss } or null (no pin 1, a pad missing). A series model is never stretched : a miss over
    0,05 mm means the land pattern is not the series', and the model is not used. */
export function fitOnPads(S, n, pads) {
  const P = pinsOf(S, n), pad = (k) => (pads || []).find((p) => String(p.n) === String(k));
  if (!P.size || !P.get(1) || !pad(1)) return null;
  const d = [r4(pad(1).x - P.get(1)[0]), r4(pad(1).y - P.get(1)[1])]; let miss = 0;
  for (const [k, [x, y]] of P) { const q = pad(k); if (!q) return null; miss = Math.max(miss, Math.hypot(x + d[0] - q.x, y + d[1] - q.y)); }
  return { d, miss: r4(miss) };
}
/** The frame of a series model on a board, as the board places a footprint (pcba/model.js place : a part on the bottom is mirrored about its own
    Y — with Z, a half-turn about Y —, then turned by quarter turns, then moved to `at`) : R (rows of the rotation), T (translation), board
    coordinates, the bottom of the board at z = 0, its top at t. */
export function modelFrame({ at = [0, 0], rot = 0, side = "top", t = 1.6, d = [0, 0] }) {
  const q = quarter(rot), bot = side === "bottom", c = [1, 0, -1, 0][q], s = [0, 1, 0, -1][q];
  const F = bot ? [[-1, 0, 0], [0, 1, 0], [0, 0, -1]] : [[1, 0, 0], [0, 1, 0], [0, 0, 1]], Q = [[c, -s, 0], [s, c, 0], [0, 0, 1]];
  const R = Q.map((row) => [0, 1, 2].map((j) => r4(row[0] * F[0][j] + row[1] * F[1][j] + row[2] * F[2][j])));
  const D = [R[0][0] * d[0] + R[0][1] * d[1], R[1][0] * d[0] + R[1][1] * d[1]];
  return { R, T: [r4(at[0] + D[0]), r4(at[1] + D[1]), bot ? 0 : t] };
}
const apply = (F, p) => [0, 1, 2].map((i) => F.R[i][0] * p[0] + F.R[i][1] * p[1] + F.R[i][2] * p[2] + F.T[i]);
/** The face and the angle (0, 90, 180, 270) of a « Raccordement » interface whose frame (cad/vec.js FACES, rotateFrame) carries the model's X
    along u and its Z (the way it mates) along n. */
export function mateFace(R) {
  const col = (k) => [R[0][k], R[1][k], R[2][k]], n = col(2), x = col(0), same = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-6);
  const face = Object.keys(FACES).find((k) => same(FACES[k].n, n)) || "+Z", F = FACES[face];
  for (const deg of [0, 90, 180, 270]) if (same(rotateFrame({ o: [0, 0, 0], u: F.u, v: F.v, n: F.n }, deg).u, x)) return { face, rot: deg };
  return { face, rot: 0 };
}
export const mateRot = (R) => mateFace(R).rot;
/** The « Raccordement » interface of a series model placed by frame F : at the middle of the mouth of its housing (as cad/connector_models.js
    gives it to a connector part, core/elec_parts.js IF2), on the face the model mates toward. */
export function mateInterface(S, n, F, o = {}) {
  const E = modelEnvelope(S, n), top = solidsBox(modelSolids(S, n).filter((s) => !s.body)), z = top.min[2] + top.H, P = apply(F, [E.L / 2, E.W / 2, z]), { face, rot } = mateFace(F.R), G = FACES[face];
  return { id: o.id || "CN", type: "planar", name: o.name || "Raccordement", key: o.key || null, partner: o.partner || "Boîtier de câble", side: "A", face, at: [r2(P[G.plane[0]]), r2(P[G.plane[1]])], level: r2(P[G.axis]), rot, params: { w: E.L, h: E.W }, connector: true };
}
/** The solids of a series model placed by frame F, in board (or part) coordinates. */
export const placedSolids = (S, n, F) => modelSolids(S, n).map((s) => placeSolid(s, F.R, F.T));

/* the net of each pin of a placed part : « J5.1 » or « J5.<pin name> » in the nets of the board */
function netsByPin(board, ref, def, n) {
  const out = Array(n).fill(null), name = new Map((def.pins || []).map((p, i) => [p.name || String(i + 1), String(p.n || i + 1)]));
  for (const net of board.nets || []) for (const pin of net.pins || []) { const s = String(pin), k = s.indexOf("."); if (s.slice(0, k) !== ref) continue; const key = s.slice(k + 1), num = /^\d+$/.test(key) ? +key : +(name.get(key) || 0); if (num >= 1 && num <= n) out[num - 1] = net.name; }
  return out;
}
/** The connectors of a board, each with its series, its fit on the pads, its nets and the key of its « Raccordement ».
    → [{ ref, comp, pkg, at, rot, side, n, series, S, mating ("plug" | "silo" | "socket" | null), how, why, label, fit, d, key, nets, end ("housing" |
    "ferrule" | "tool" | "flex" | "none"), problem }] */
export function boardConnectors(board, lib = {}) {
  const L = libraryOf(board, lib), out = [];
  for (const p of (board && board.parts) || []) {
    const def = L[p.comp]; if (!def || !["connector", "terminal"].includes(def.kind)) continue;
    const pkg = def.package || "", info = seriesOfPackage(pkg), base = { ref: p.ref, comp: p.comp, pkg, at: p.at || null, rot: p.rot || 0, side: p.side || "top", key: connectorKey(board.id, p.ref) };
    if (!info) { out.push({ ...base, n: (def.pads || []).length, series: null, end: "none", why: `Le motif « ${pkg} » n'est lié à aucune série de la bibliothèque : le connecteur reste une boîte.` }); continue; }
    if (info.none) { out.push({ ...base, n: (def.pads || []).filter((x) => /^\d+$/.test(String(x.n))).length, series: null, end: info.end, label: info.label, why: info.why }); continue; }
    const fit = onBoard(info.S) ? fitOnPads(info.S, info.n, def.pads) : null, ok = fit && fit.miss <= 0.05, mating = matingOf(info.S);
    out.push({ ...base, n: info.n, series: ok ? info.series : null, S: ok ? info.S : null, mating: ok ? mating : null, how: info.how, label: info.label, why: info.why, fit, d: ok ? fit.d : null,
      nets: netsByPin(board, p.ref, def, info.n), end: ok && mating ? "housing" : "none",
      ...(ok ? {} : { problem: fit ? `les broches de la série ${info.label} manquent les pastilles de ${fit.miss} mm : le motif n'est pas celui de la série — il reste une boîte` : `la série ${info.label} ne se pose pas sur ce motif — il reste une boîte` }) });
  }
  return out;
}
/** The component of the twin a series connector becomes (pcba/twin.js) : what cad/family_pcb.js draws instead of the box. */
export const twinModel = (c) => (c && c.series ? { series: c.series, n: c.n, d: c.d, key: c.key, nets: c.nets } : null);
/** The connectors of the PRODUCT boards of a project that a harness should reach : those with a housing or a ferrule end. */
export function harnessConnectors(project, lib = {}) {
  const out = [];
  for (const b of (project && project.boards) || []) { if (roleOf(b) === "bench") continue; for (const c of boardConnectors(b, lib)) if (c.end === "housing" || c.end === "ferrule") out.push({ ...c, board: b.id }); }
  return out;
}
