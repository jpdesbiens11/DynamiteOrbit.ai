/* DynamiteOrbit.ai — the hand calculation before the simulation. A good analyst never launches a finite-element model
   without first estimating the answer with a simple equivalent model (a beam, a bar, a thermal resistance): it says
   what to expect, and it is what the simulation is checked against. This module reads the load case, picks the
   equivalent model, takes the REAL cross-section from the mesh at the support, and writes the calculation step by
   step. After the solve, compare() says whether the two agree. Pure functions over the model of index.js. */

import { regionInfo, sectionAt, skin, selectNodes } from "./index.js";

const AX = ["X", "Y", "Z"];
const n = (x, d = 3) => {
  if (typeof x !== "number" || !Number.isFinite(x)) return "—";
  const a = Math.abs(x), k = a === 0 || a >= 1000 ? 0 : a >= 100 ? 1 : a >= 10 ? 2 : a >= 1 ? d : Math.min(9, d - Math.floor(Math.log10(a)));
  return (Math.round(x * 10 ** k) / 10 ** k).toLocaleString("fr-CA", { maximumFractionDigits: k });
};
const dominant = (v) => { let a = 0; for (let i = 1; i < 3; i++) if (Math.abs(v[i]) > Math.abs(v[a])) a = i; return a; };
/** Resultant and point of application of the loads (pressures become their resultant on the exposed faces). */
function resultant(model, loads) {
  const F = [0, 0, 0], at = [0, 0, 0];
  let w = 0, pressure = false;
  for (const l of loads || []) {
    const info = regionInfo(model, l.region);
    let f = l.force;
    if (!f && typeof l.pressure === "number" && info.normal) { f = info.normal.map((c) => -c * l.pressure * info.area); pressure = true; }
    if (!f) continue;
    const m = Math.hypot(f[0], f[1], f[2]);
    for (let i = 0; i < 3; i++) { F[i] += f[i]; at[i] += info.centroid[i] * m; }
    w += m;
  }
  return w > 0 ? { F, at: at.map((c) => c / w), pressure } : null;
}

/** Structure: the equivalent beam or bar of a load case. material = { E (MPa), Re (MPa or null), name }. */
export function precheckStructure(model, load, material) {
  const none = (why) => ({ kind: "none", title: "Pas de modèle équivalent simple", steps: [why], values: {}, warnings: [] });
  if (!load.fixed || !load.fixed.length) return none("Aucun appui défini : ajoutez un encastrement.");
  const R = resultant(model, load.loads);
  if (!R) return none("Aucun effort défini : ajoutez une force ou une pression.");
  const sups = load.fixed.map((r) => regionInfo(model, r && r.region !== undefined ? r.region : r).centroid), mean = [0, 1, 2].map((i) => sups.reduce((t, c) => t + c[i], 0) / sups.length);
  const h = model.grid.h, E = material.E, steps = [], warnings = [];
  // several supports with the load between them along their longest spread: a beam on two supports
  const spread = [0, 1, 2].map((i) => Math.max(...sups.map((c) => c[i])) - Math.min(...sups.map((c) => c[i]))), sa = dominant(spread);
  const lo = Math.min(...sups.map((c) => c[sa])), hi = lo + spread[sa], between = sups.length > 1 && spread[sa] > 2 * h && R.at[sa] > lo + 0.05 * spread[sa] && R.at[sa] < hi - 0.05 * spread[sa];
  let a, L, S, where, title, kind, factorM, factorD, model1;
  if (between) {
    a = sa; L = spread[sa]; S = sectionAt(model, a, R.at[a]); where = R.at;
    const xi = (R.at[a] - lo) / L;
    // a pressure is a load spread over the span (M = F L / 8, 5 F L^3 / 384 E I); a force is a point load at xi
    factorM = R.pressure ? 1 / 8 : xi * (1 - xi); factorD = R.pressure ? 5 / 384 : xi * xi * (1 - xi) * (1 - xi) / 3; kind = "span";
    model1 = R.pressure ? "poutre sur deux appuis simples, charge répartie" : "poutre sur deux appuis simples, charge ponctuelle";
    title = "Modèle équivalent : poutre sur deux appuis, chargée entre les deux";
    steps.push(`Lecture du cas : ${sups.length} appuis écartés de ${n(L)} mm le long de ${AX[a]}, effort résultant (${R.F.map((x) => n(x)).join(" ; ")}) N appliqué entre eux, à ${n(xi * 100, 0)} % de la portée.`);
    warnings.push("Des appuis vissés tiennent entre l'appui simple et l'encastrement : le calcul donne donc une fourchette, des appuis encastrés (borne basse) aux appuis simples (borne haute).");
  } else {
    const sup = sups.length > 1 ? sups.reduce((m, c) => (Math.hypot(...c.map((x, i) => x - R.at[i])) < Math.hypot(...m.map((x, i) => x - R.at[i])) ? c : m)) : sups[0];
    const d = R.at.map((c, i) => c - sup[i]);
    a = dominant(d); L = Math.abs(d[a]); where = sup; factorM = 1; factorD = 1 / 3; model1 = "poutre encastrée";
    S = sectionAt(model, a, sup[a] + (Math.sign(d[a]) || 1) * 0.5 * h);
    steps.push(`Lecture du cas : appui en ${AX[a]} = ${n(sup[a])} mm, effort résultant (${R.F.map((x) => n(x)).join(" ; ")}) N appliqué à ${n(L)} mm de l'appui le long de ${AX[a]}.`);
    if (sups.length > 1) warnings.push("Plusieurs appuis du même côté de l'effort : l'estimation ne retient que le plus proche (encastrement unique).");
  }
  if (!S || !(S.area > 0)) return none("Section introuvable au droit de l'appui.");
  if (!(L > 0.5 * h)) return none("L'effort s'applique sur l'appui lui-même : aucun bras de levier, pas de poutre équivalente.");
  const others = [0, 1, 2].filter((i) => i !== a), [p, q] = others, Fa = R.F[a], Fp = R.F[p], Fq = R.F[q];
  // a force along p bends about the axis parallel to q (second moment Ib, fibre distance cb) ; along q : Ia, ca
  const bend = [[Fp, S.Ib, S.cb, AX[p]], [Fq, S.Ia, S.ca, AX[q]]].filter(([f]) => Math.abs(f) > 1e-9);
  steps.push(`Section réelle ${between ? "sous l'effort" : "au droit de l'appui"} (lue sur le maillage) : A = ${n(S.area)} mm², ${n(S.size[0])} × ${n(S.size[1])} mm ; I = ${n(S.Ia)} et ${n(S.Ib)} mm⁴.`);
  let sigma = 0, d2 = 0;
  for (const [f, I, c, name] of bend) {
    const M = Math.abs(f) * L * factorM, sg = M * c / I, del = Math.abs(f) * L ** 3 * factorD / (E * I);
    sigma += sg; d2 += del * del;
    steps.push(`Flexion sous F${name} = ${n(Math.abs(f))} N : M = ${n(M)} N·mm ; σ = M c / I = ${n(M)} × ${n(c)} / ${n(I)} = ${n(sg)} MPa ; δ = ${between ? (R.pressure ? "5 F L³ / (384 E I)" : "F L³ ξ²(1−ξ)² / (3 E I)") : "F L³ / (3 E I)"} = ${n(del)} mm (${model1}, Roark).`);
  }
  let delta = Math.sqrt(d2);
  if (Math.abs(Fa) > 1e-9 && !between) {
    const sg = Math.abs(Fa) / S.area, del = Math.abs(Fa) * L / (E * S.area);
    sigma += sg; delta = Math.hypot(delta, del);
    steps.push(`Effort normal F${AX[a]} = ${n(Math.abs(Fa))} N : σ = F / A = ${n(sg)} MPa ; δ = F L / (E A) = ${n(del)} mm (barre en traction-compression).`);
  }
  if (!bend.length && between) return none("Effort dans l'axe des appuis : pas de modèle simple pour ce cas.");
  kind = kind || (bend.length ? "cantilever" : "axial");
  const depth = !bend.length ? Math.max(S.size[0], S.size[1]) : Math.abs(Fp) >= Math.abs(Fq) ? S.size[0] : S.size[1];   // the section size in the direction of the bending force
  if (bend.length && L < 2 * depth) warnings.push(`Pièce trapue (portée ${n(L)} mm pour ${n(depth)} mm de section) : le modèle de poutre est grossier, le cisaillement compte.`);
  if (R.pressure && !between) warnings.push("La pression est ramenée à sa résultante : la contrainte à l'appui est juste, la flèche est celle du point d'application.");
  const sf = material.Re ? material.Re / sigma : null;
  // clamped ends instead of simple supports: the moment drops to 2/3 (spread load) or 1/2 (point load), the deflection to 1/5 or 1/4
  const low = between ? { sigma: sigma * (R.pressure ? 2 / 3 : 1 / 2), delta: delta * (R.pressure ? 1 / 5 : 1 / 4) } : null;
  if (low) steps.push(`Avec des appuis encastrés, la contrainte tombe à ${n(low.sigma)} MPa et la flèche à ${n(low.delta)} mm : la réalité est entre les deux.`);
  steps.push(`Attendu : contrainte maximale ≈ ${n(sigma)} MPa ${between ? "sous l'effort" : "à l'appui"}, sur la fibre la plus éloignée ; déplacement ≈ ${n(delta)} mm au point d'application${sf ? ` ; marge Re / σ = ${n(material.Re)} / ${n(sigma)} = ${n(sf)}` : ""}.`);
  return { kind, title: title || (kind === "cantilever" ? "Modèle équivalent : poutre encastrée chargée en bout" : "Modèle équivalent : barre en traction-compression"),
    values: { sigma, delta, L, area: S.area, sf, ...(low ? { sigmaLow: low.sigma, deltaLow: low.delta } : {}) }, where, at: R.at, axis: a, steps, warnings };
}

/** Modal (v0.351.0) : the first bending frequency of the equivalent beam — clamped at one end (cantilever), or at both when the
    supports sit at the two ends of the longest side. f = (λ² / 2π) √(E I / (ρ A L⁴)), λ = 1,8751 (clamped-free) or 4,7300 (clamped-
    clamped) : Euler-Bernoulli, as Blevins tabulates it. material = { E (MPa), rho (kg/m³) }. */
export function precheckModal(model, load, material) {
  const none = (why) => ({ kind: "none", title: "Pas de modèle équivalent simple", steps: [why], values: {}, warnings: [] });
  if (!load.fixed || !load.fixed.length) return none("Aucun appui défini : une fréquence propre demande que la pièce soit tenue.");
  if (!(material.rho > 0)) return none("Le matériau n'a pas de masse volumique : une fréquence propre en demande une.");
  const b = model.bbox, dims = [b[3] - b[0], b[4] - b[1], b[5] - b[2]], a = dominant(dims), Lbox = dims[a], h = model.grid.h, steps = [], warnings = [];
  const sups = load.fixed.map((r) => regionInfo(model, r && r.region !== undefined ? r.region : r).centroid);
  const near = (v) => Math.abs(v - b[a]) <= 0.1 * Lbox ? -1 : Math.abs(v - b[a + 3]) <= 0.1 * Lbox ? 1 : 0, ends = new Set(sups.map((c) => near(c[a])));
  if (ends.has(0)) return none(`Un appui n'est pas au bout de la pièce le long de ${AX[a]} : pas de poutre équivalente simple.`);
  const both = ends.size === 2, end = both ? -1 : [...ends][0], lam = both ? 4.73 : 1.8751, L = Lbox;
  const S = sectionAt(model, a, end < 0 ? b[a] + 0.5 * h : b[a + 3] - 0.5 * h); if (!S || !(S.area > 0)) return none("Section introuvable au droit de l'appui.");
  const rho = material.rho * 1e-12, I = Math.min(S.Ia, S.Ib), f = (lam * lam / (2 * Math.PI)) * Math.sqrt(material.E * I / (rho * S.area * L ** 4)), f2 = (lam * lam / (2 * Math.PI)) * Math.sqrt(material.E * Math.max(S.Ia, S.Ib) / (rho * S.area * L ** 4));
  steps.push(`Lecture du cas : la pièce est tenue ${both ? "à ses deux bouts" : "à un bout"} le long de ${AX[a]} ; longueur L = ${n(L)} mm.`);
  steps.push(`Section réelle à l'appui (lue sur le maillage) : A = ${n(S.area)} mm² ; I = ${n(S.Ia)} et ${n(S.Ib)} mm⁴ ; ρ = ${n(material.rho, 0)} kg/m³, E = ${n(material.E / 1000, 1)} GPa.`);
  steps.push(`Poutre d'Euler-Bernoulli ${both ? "encastrée aux deux bouts (λ = 4,730)" : "encastrée-libre (λ = 1,875)"} : f₁ = (λ² / 2π) √(E I / (ρ A L⁴)) = ${n(f)} Hz dans le sens le plus souple ; ${n(f2)} Hz dans l'autre (Blevins).`);
  if (L < 5 * Math.max(S.size[0], S.size[1])) warnings.push(`Pièce trapue (${n(L)} mm pour ${n(Math.max(S.size[0], S.size[1]))} mm de section) : le cisaillement et l'inertie de rotation abaissent la fréquence, le modèle de poutre la surestime.`);
  if (Math.abs(S.area * L - model.volume) > 0.2 * model.volume) warnings.push("La section n'est pas constante sur la longueur : le modèle de poutre ne donne qu'un ordre de grandeur.");
  steps.push(`Attendu : premier mode de flexion ≈ ${n(f)} Hz ; la simulation donne en plus la torsion, les modes de traction et les modes plus hauts.`);
  return { kind: both ? "clamped" : "cantilever", title: both ? "Modèle équivalent : poutre encastrée aux deux bouts" : "Modèle équivalent : poutre encastrée-libre", values: { f1: f, f1b: f2, L }, where: sups[0], axis: a, steps, warnings };
}

/** Thermal: the equivalent resistance of a load case. material = { k (W/m.K), name }. */
export function precheckThermal(model, load, material) {
  const none = (why) => ({ kind: "none", title: "Pas de modèle équivalent simple", steps: [why], values: {}, warnings: [] });
  const P = (load.power || []).reduce((s, x) => s + (x.P || 0), 0), k = material.k / 1000, steps = [], warnings = [];
  if (!(P > 0)) return none("Aucune puissance définie : ajoutez une source de chaleur.");
  const src = regionInfo(model, load.power[0].region);
  if (load.fixedT && load.fixedT.length) {
    const sink = regionInfo(model, load.fixedT[0].region), d = src.centroid.map((c, i) => c - sink.centroid[i]), a = dominant(d), L = Math.abs(d[a]);
    let A = 0, m = 0;
    for (const t of [0.25, 0.5, 0.75]) { const S = sectionAt(model, a, sink.centroid[a] + d[a] * t); if (S && S.area > 0) { A += S.area; m++; } }
    if (!m || !(L > 0)) return none("Chemin de conduction introuvable entre la source et la température imposée.");
    A /= m;
    const dT = P * L / (k * A), T0 = load.fixedT[0].T;
    steps.push(`Lecture du cas : ${n(P)} W entrent à ${n(L)} mm de la face tenue à ${n(T0)} °C, le long de ${AX[a]}.`);
    steps.push(`Section moyenne du chemin (lue sur le maillage) : A = ${n(A)} mm² ; conductivité k = ${n(material.k)} W/m·K.`);
    steps.push(`Résistance de conduction : R = L / (k A) = ${n(L)} / (${n(k)} × ${n(A)}) = ${n(L / (k * A))} K/W ; ΔT = P R = ${n(dT)} K (mur plan, Incropera).`);
    if (load.convection && load.convection.length) warnings.push("Une partie de la chaleur part aussi par convection : cette estimation majore la température.");
    steps.push(`Attendu : température maximale ≈ ${n(T0 + dT)} °C à la source.`);
    return { kind: "conduction", title: "Modèle équivalent : conduction 1-D vers la température imposée", values: { Tmax: T0 + dT, dT, R: L / (k * A) }, where: src.centroid, steps, warnings };
  }
  if (load.convection && load.convection.length) {
    const c = load.convection[0], hc = c.h / 1e6, ext = c.region && c.region !== "exterior" ? regionInfo(model, c.region).area : skin(model, null).faces * model.grid.h ** 2;
    const Tm = c.Tamb + P / (hc * ext), Lc = model.volume / ext, Bi = hc * Lc / k, dTin = Bi * (Tm - c.Tamb);
    steps.push(`Lecture du cas : ${n(P)} W à évacuer par convection, h = ${n(c.h)} W/m²·K, ${c.region && c.region !== "exterior" ? "liquide" : "air"} à ${n(c.Tamb)} °C, surface d'échange A = ${n(ext)} mm².`);
    steps.push(`Température moyenne : T = T∞ + P / (h A) = ${n(c.Tamb)} + ${n(P)} / (${n(c.h)} × ${n(ext / 1e6, 4)} m²) = ${n(Tm)} °C (bilan global).`);
    steps.push(`Nombre de Biot : Bi = h Lc / k = ${n(Bi, 4)} avec Lc = V / A = ${n(Lc)} mm. ${Bi < 0.1 ? "Bi < 0,1 : la pièce est quasi isotherme, le bilan global suffit presque." : "Bi ≥ 0,1 : la température varie nettement dans la pièce, la simulation est utile."}`);
    steps.push(`Attendu : température maximale ≈ ${n(Tm + dTin)} °C (moyenne + écart interne ≈ Bi × échauffement = ${n(dTin)} K).`);
    return { kind: "convection", title: "Modèle équivalent : bilan global de convection", values: { Tmax: Tm + dTin, Tmean: Tm, biot: Bi, dT: Tm - c.Tamb }, where: src.centroid, steps, warnings };
  }
  return none("Ni température imposée ni convection : la chaleur n'a pas de sortie, la température n'est pas définie.");
}

/** Largest von Mises stress away from the supports and from concentrated loads (two cells clear): the NOMINAL stress a
    hand calculation predicts. The peak under a support is singular and depends on the mesh. */
export function nominalStress(model, load, vm) {
  const h = model.grid.h, keepOut = [], X = model.nodes, r2 = (2 * h) ** 2;
  for (const f of load.fixed || []) keepOut.push(...selectNodes(model, f.region || f));
  for (const l of load.loads || []) if (l.force) { const ns = selectNodes(model, l.region); if (ns.length <= 30) keepOut.push(...ns); }
  let best = -1, node = -1;
  for (let i = 0; i < model.nNodes; i++) {
    if (vm[i] <= best) continue;
    let clear = true;
    for (const k of keepOut) { const dx = X[3 * i] - X[3 * k], dy = X[3 * i + 1] - X[3 * k + 1], dz = X[3 * i + 2] - X[3 * k + 2]; if (dx * dx + dy * dy + dz * dz < r2) { clear = false; break; } }
    if (clear) { best = vm[i]; node = i; }
  }
  return node < 0 ? null : { value: best, node, at: [X[3 * node], X[3 * node + 1], X[3 * node + 2]] };
}

const dev = (fea, ref) => (ref ? (fea - ref) / ref : null);
/** Deviation from a bracket [low, high]: zero inside it, relative to the nearer bound outside. */
const devRange = (fea, low, high) => (fea >= low && fea <= high ? 0 : fea < low ? dev(fea, low) : dev(fea, high));
/** Simulation against hand calculation: rows { label, analytic, fea, unit, deviation } and a plain verdict. */
export function compare(kind, estimate, result) {
  const rows = [], notes = [];
  if (kind === "modal") {
    const f = result.modes && result.modes[0] ? result.modes[0].f : null;
    if (estimate.values.f1 !== undefined && f !== null) rows.push({ label: "Première fréquence propre", analytic: estimate.values.f1, fea: f, unit: "Hz", deviation: dev(f, estimate.values.f1) });
  } else if (kind === "thermal") {
    if (estimate.values.Tmax !== undefined) rows.push({ label: "Température maximale", analytic: estimate.values.Tmax, fea: result.maxT.value, unit: "°C", deviation: dev(result.maxT.value - (estimate.values.Tmax - estimate.values.dT), estimate.values.dT) });
  } else {
    const v = estimate.values, range = v.deltaLow !== undefined;
    if (v.delta !== undefined) rows.push({ label: "Déplacement maximal", analytic: v.delta, low: range ? v.deltaLow : undefined, fea: result.maxU.value, unit: "mm", deviation: range ? devRange(result.maxU.value, v.deltaLow, v.delta) : dev(result.maxU.value, v.delta) });
    const nominal = result.nominalVm ? result.nominalVm.value : result.maxVm.value;      // a hand calculation predicts the nominal stress, not the peak under a support
    if (v.sigma !== undefined) rows.push({ label: result.nominalVm ? "Contrainte nominale, hors appuis (von Mises)" : "Contrainte maximale (von Mises)", analytic: v.sigma, low: range ? v.sigmaLow : undefined, fea: nominal, unit: "MPa", deviation: range ? devRange(nominal, v.sigmaLow, v.sigma) : dev(nominal, v.sigma) });
  }
  const worst = rows.reduce((m, r) => (r.deviation === null ? m : Math.max(m, Math.abs(r.deviation))), 0);
  const verdict = !rows.length ? "none" : worst <= 0.2 ? "ok" : worst <= 0.5 ? "warn" : "fail";
  const text = { none: "Pas de modèle simple à comparer : le résultat n'est pas recoupé.", ok: "Le calcul à la main et la simulation concordent (écart de 20 % ou moins) : le résultat est crédible.",
    warn: "Écart notable entre le calcul à la main et la simulation : regardez où la simulation concentre la contrainte, et si la pièce ressemble vraiment au modèle simple.",
    fail: "Le calcul à la main et la simulation ne concordent pas : ne retenez ni l'un ni l'autre avant d'avoir compris pourquoi (appuis, efforts, section, maillage trop grossier)." }[verdict];
  return { rows, worst, verdict, text, notes };
}
