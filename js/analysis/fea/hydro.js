/* DynamiteOrbit.ai — the coolant of a part as a one-dimensional network (v0.352.0 ; JP, 7 décembre 2026 : « du fluidique simple
   (ex. tuyau de cooling rectangulaire avec flow d'eau unidirectionnel comme un waterjacket) pour jauger des pertes de charge en PSI
   (kPa) » ; par menu : « Réseau 1D + couplage »).
   What it is : passages in series — each a rectangular or round duct, its length, its roughness, its minor losses (Σ K) and how many
   identical passages share the flow side by side — crossed by a liquid at a given flow. Per passage : velocity, Reynolds number, friction
   (Darcy) and its pressure drop, the minor losses, the heat transfer coefficient of its walls. For the whole : the pressure drop in kPa
   and psi, the pumping power, the warming of the liquid by the heat it takes, and the h and the temperature the Thermique puts on the
   channel walls (the coupling).
   The laws, said as they are :
   - fully developed flow, incompressible, the properties of the liquid at its mean temperature (inlet + half its warming) ;
   - laminar (Re ≤ 2300) : f Re of a rectangular duct by the fit of Shah & London (Laminar Flow Forced Convection in Ducts, 1978),
     64 for a round one ; Nu of a heated wall (axially constant heat flux, H1) by their fit, 4,364 for a round one ;
   - turbulent (Re ≥ 4000) : Colebrook (1939) on the hydraulic diameter 4 A / P, Nu of Gnielinski (1976) ;
   - between : a straight line in Re from one to the other, said « transition, incertain » ;
   - a minor loss is K ρ v² / 2, K entered ; the usual values offered are values of use (MINOR_K), said so.
   No flow in 3D : the liquid has one velocity per passage, the network has no branch that splits unevenly. Pure : no page. */

import { FLUIDS } from "../physics/props.js";
import { blankNet } from "./case_store.js";

export const PSI = 6894.757;                 // Pa in one psi
const LAMINAR = 2300, TURBULENT = 4000;

/** The liquids a network can carry (the gases are left out : their density changes along the duct). */
export const LIQUIDS = Object.values(FLUIDS).filter((f) => f.phase === "liquid").map((f) => ({ id: f.id, label: f.name, fr: f.fr }));

/** Usual minor-loss coefficients — values of use, written from memory of the usual tables, not read again : the catalogue of a fitting holds. */
export const MINOR_K = [
  { id: "in-sharp", label: "Entrance, sharp-edged", fr: "Entrée à arête vive", K: 0.5 },
  { id: "in-round", label: "Entrance, well rounded", fr: "Entrée bien arrondie", K: 0.05 },
  { id: "out", label: "Exit into a plenum", fr: "Sortie dans un volume", K: 1.0 },
  { id: "elbow-sharp", label: "90° mitre bend", fr: "Coude 90° à angle vif", K: 1.1 },
  { id: "elbow", label: "90° bend, R ≈ 1.5 Dh", fr: "Coude 90° arrondi", K: 0.4 },
  { id: "return", label: "180° return bend", fr: "Retour à 180°", K: 1.5 },
  { id: "fitting", label: "Quick-connect fitting", fr: "Raccord rapide", K: 2.0 },
];

/** Shah & London : f Re (Darcy) and Nu (H1 : heat flux constant along the duct, temperature uniform round it) of a rectangular duct, α = short / long side. */
export const fReRect = (a) => 96 * (1 - 1.3553 * a + 1.9467 * a ** 2 - 1.7012 * a ** 3 + 0.9564 * a ** 4 - 0.2537 * a ** 5);
export const nuH1Rect = (a) => 8.235 * (1 - 2.0421 * a + 3.0853 * a ** 2 - 2.4765 * a ** 3 + 1.0578 * a ** 4 - 0.1861 * a ** 5);
/** Colebrook's friction factor (Darcy), by fixed-point iteration on 1 / √f — ε and Dh in the same unit. */
export function colebrook(Re, rel) {
  let x = 1 / Math.sqrt(0.02);
  for (let k = 0; k < 60; k++) { const n = -2 * Math.log10(rel / 3.7 + 2.51 * x / Re); if (Math.abs(n - x) < 1e-12) { x = n; break; } x = n; }
  return 1 / (x * x);
}
/** Gnielinski's Nusselt number of a turbulent duct, f Darcy. */
export const gnielinski = (Re, Pr, f) => (f / 8) * (Re - 1000) * Pr / (1 + 12.7 * Math.sqrt(f / 8) * (Pr ** (2 / 3) - 1));

/** The section of a passage, in m : area, wetted perimeter, hydraulic diameter, aspect ratio (1 for a round one). */
export function sectionOf(s) {
  if (s.shape === "round") { const d = s.d * 1e-3; return { A: Math.PI * d * d / 4, P: Math.PI * d, Dh: d, alpha: 1, round: true }; }
  const a = s.a * 1e-3, b = s.b * 1e-3, A = a * b, P = 2 * (a + b);
  return { A, P, Dh: 4 * A / P, alpha: Math.min(a, b) / Math.max(a, b), round: false };
}
const ok = (v) => Number.isFinite(v) && v > 0;
/** What makes a passage unreadable : [words]. */
export function segIssues(s) {
  const out = [];
  if (s.shape === "round" ? !ok(s.d) : !(ok(s.a) && ok(s.b))) out.push("sa section (les côtés a et b, ou le diamètre d, en mm)");
  if (!ok(s.L)) out.push("sa longueur L (mm)");
  if (!(Number(s.eps ?? 0) >= 0)) out.push("sa rugosité ε (µm, 0 : lisse)");
  if (!(Number(s.K || 0) >= 0)) out.push("ses pertes singulières Σ K (0 ou plus)");
  if (!(Math.round(Number(s.n || 1)) >= 1)) out.push("le nombre de passages côte à côte (1 ou plus)");
  return out;
}

/** One passage crossed by Q (m³/s) of a liquid of state F : velocity, Re, regime, f, Δp, h. */
export function passage(s, F, Q) {
  const g = sectionOf(s), n = Math.max(1, Math.round(Number(s.n) || 1)), L = s.L * 1e-3, v = Q / (n * g.A), Re = F.rho * v * g.Dh / F.mu;
  const lam = { f: (g.round ? 64 : fReRect(g.alpha)) / Math.max(Re, 1e-9), Nu: g.round ? 4.364 : nuH1Rect(g.alpha) };
  const turb = (R) => { const f = colebrook(R, (Number(s.eps) || 0) * 1e-6 / g.Dh); return { f, Nu: gnielinski(R, F.Pr, f) }; };
  let f, Nu, regime;
  if (Re <= LAMINAR) ({ f, Nu } = lam), regime = "laminar";
  else if (Re >= TURBULENT) ({ f, Nu } = turb(Re)), regime = "turbulent";
  else {      // the transition : a straight line between the laminar law at 2300 and the turbulent one at 4000 — not a law, a bridge
    const w = (Re - LAMINAR) / (TURBULENT - LAMINAR), a = { f: (g.round ? 64 : fReRect(g.alpha)) / LAMINAR, Nu: lam.Nu }, b = turb(TURBULENT);
    f = a.f + w * (b.f - a.f); Nu = a.Nu + w * (b.Nu - a.Nu); regime = "transition";
  }
  const q = F.rho * v * v / 2, dpF = f * (L / g.Dh) * q, dpK = (Number(s.K) || 0) * q, h = Nu * F.k / g.Dh;
  const Le = regime === "laminar" ? 0.05 * Re * g.Dh : 10 * g.Dh;      // the length over which the flow develops (laminar : 0,05 Re Dh ; turbulent : about 10 Dh)
  return { id: s.id, name: s.name, n, ...g, v, Re, regime, f, Nu, h, dpF, dpK, dp: dpF + dpK, L, Le, wall: n * g.P * L, phi: g.round ? 1 : fReRect(g.alpha) / 64 };
}

/** The live passages of a network : those not put aside (off). */
export const liveSegs = (net) => ((net && net.segs) || []).filter((s) => s && !s.off);

/**
 * The network solved : net { fluid, T (inlet, °C), Q (L/min), P (W the liquid takes), segs [...] }.
 * → { ok, issues: [words], F (state at the mean temperature), Q m³/s, m kg/s, Tin, Tout, Tm, dT, rows [passage], dp Pa, kPa, psi,
 *     power W (Δp Q), h (wall-weighted mean of the heated passages), wall m², Twall (a wall temperature, the heat spread evenly) }
 */
export function solveNet(net) {
  const issues = [], base = FLUIDS[net && net.fluid];
  if (!base || base.phase !== "liquid") issues.push("un liquide (eau, eau-glycol, huile) — un gaz n'est pas lu par ce réseau");
  if (!ok(Number(net && net.Q))) issues.push("le débit Q (L/min)");
  if (!Number.isFinite(Number(net && net.T))) issues.push("la température d'entrée (°C)");
  const segs = liveSegs(net);
  if (!segs.length) issues.push("au moins un passage à On");
  segs.forEach((s, i) => { const w = segIssues(s); if (w.length) issues.push(`le passage ${s.id || i + 1} : ${w.join(", ")}`); });
  if (issues.length) return { ok: false, issues };
  const Q = net.Q / 60000, P = Math.max(0, Number(net.P) || 0);
  let Tm = net.T, F = base.at(Tm), m = F.rho * Q, dT = 0;
  for (let k = 0; k < 4; k++) { dT = P / (m * F.cp); Tm = net.T + dT / 2; F = base.at(Tm); m = F.rho * Q; }      // the properties of the mean temperature, which depends on them
  const rows = segs.map((s) => passage(s, F, Q)), dp = rows.reduce((a, r) => a + r.dp, 0);
  const hot = segs.map((s, i) => [s, rows[i]]).filter(([s]) => s.heated !== false), wall = hot.reduce((a, [, r]) => a + r.wall, 0), h = wall ? hot.reduce((a, [, r]) => a + r.h * r.wall, 0) / wall : 0;
  const Twall = h && wall ? Tm + P / (h * wall) : null;
  const warnings = [];
  for (const r of rows) {
    if (r.regime === "transition") warnings.push(`${r.id} : Re = ${Math.round(r.Re)}, entre laminaire et turbulent — la perte de charge et h y sont incertains (± 30 % d'usage).`);
    if (r.Le > 0.5 * r.L) warnings.push(`${r.id} : l'écoulement s'établit sur environ ${Math.round(r.Le * 1e3)} mm, plus que la moitié du passage — la perte de charge et h réels y sont plus grands que ceux de l'écoulement établi.`);
  }
  if (base.range && (Tm < base.range[0] || Tm > base.range[1])) warnings.push(`Température moyenne ${Math.round(Tm)} °C hors de la plage des propriétés du liquide (${base.range[0]} à ${base.range[1]} °C).`);
  if (base.id === "water" && net.T + dT >= 100) warnings.push("L'eau sort à 100 °C ou plus : elle bout à la pression atmosphérique — ce réseau ne lit pas l'ébullition.");
  return { ok: true, issues: [], F, Q, m, Tin: net.T, Tout: net.T + dT, Tm, dT, rows, dp, kPa: dp / 1e3, psi: dp / PSI, power: dp * Q, h, wall, Twall, warnings };
}

/** The convection the Thermique puts on the channel walls (the coupling) : { h, Tamb } — null while the network does not solve. */
export function coolantFilm(net) { const r = solveNet(net || {}); return r.ok && r.h > 0 ? { h: r.h, Tamb: r.Tm } : null; }

/** A blank network (it lives with the blank case). */
export { blankNet };
