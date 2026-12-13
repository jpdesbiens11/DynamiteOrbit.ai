/* DynamiteOrbit.ai — the coolant network (hydro.js) written for CalculiX (v0.352.0), so that another code checks it : a chain of
   fluid elements (type D, three nodes : end, middle, end), one PIPE WHITE-COLEBROOK per passage — its area (all its passages side by
   side), its hydraulic diameter, its length, its roughness, and its form factor φ = f Re / 64, which CalculiX applies to the laminar
   friction of a duct that is not round — between a PIPE INOUT at each end.
   What it checks : CalculiX gets the pressure drop of FRICTION that Orbit finds, imposed between inlet and outlet, and gives back the mass
   flow ; Orbit's is the one it was given. The minor losses (Σ K) are left out : CalculiX's own fittings (entrance, bend, contraction)
   follow their own correlations, not a K — they are added by hand, K ρ v² / 2, and the deck says so. The liquid has the properties of
   its mean temperature, constant. SI throughout : m, kg, s, Pa, K. Pure. */

import { solveNet, liveSegs, PSI } from "./hydro.js";

const e = (v) => Number(v).toExponential(7);

/** The .inp of a network. net : the case's network ; name : the part. → text, or null when the network does not solve. */
export function ccxNetDeck(net, name = "net") {
  const r = solveNet(net); if (!r.ok) return null;
  const segs = liveSegs(net), rows = r.rows, T = r.Tm + 273.15, dpF = rows.reduce((a, x) => a + x.dpF, 0), P0 = 1e5;
  /* nodes : 1 the middle of the inlet, then per passage its start corner and its middle, the last corner, the middle of the outlet */
  const nodes = [], els = [], corner = (i) => 2 * i + 2;      // corner of passage i (its start) ; corner(segs.length) : the outlet
  let x = 0; nodes.push([1, 0]);
  segs.forEach((s, i) => { nodes.push([corner(i), x]); nodes.push([corner(i) + 1, x + s.L * 5e-4]); x += s.L * 1e-3; });
  const last = corner(segs.length); nodes.push([last, x], [last + 1, x]);
  els.push(`*ELEMENT,TYPE=D,ELSET=EIN\n1,0,1,2`);
  segs.forEach((s, i) => els.push(`*ELEMENT,TYPE=D,ELSET=EP${i + 1}\n${i + 2},${corner(i)},${corner(i) + 1},${corner(i + 1)}`));
  els.push(`*ELEMENT,TYPE=D,ELSET=EOUT\n${segs.length + 2},${last},${last + 1},0`);
  const sections = segs.map((s, i) => { const p = rows[i]; return `** ${s.id}${s.name ? ` — ${s.name}` : ""} : ${p.n} passage(s) ${s.shape === "round" ? `Ø ${s.d} mm` : `${s.a} × ${s.b} mm`}, L ${s.L} mm ; Orbit : Re ${p.Re.toFixed(0)}, ${p.regime}, Δp frottement ${p.dpF.toFixed(3)} Pa, Σ K ${Number(s.K) || 0} (hors de ce fichier : ${p.dpK.toFixed(3)} Pa)
*FLUID SECTION,ELSET=EP${i + 1},TYPE=PIPE WHITE-COLEBROOK,MATERIAL=LIQUID
${e(p.n * p.A)},${e(p.Dh)},${e(p.L)},${e(Math.max((Number(s.eps) || 0) * 1e-6, 1e-9))},${e(p.phi)}`; });
  return [`** DynamiteOrbit.ai — réseau de refroidissement ${name}, pour CalculiX (réseau de fluide, éléments D)`,
    `** ${r.F.name} à ${r.Tm.toFixed(3)} °C (température moyenne) : ρ = ${r.F.rho.toFixed(4)} kg/m³, μ = ${r.F.mu.toExponential(5)} Pa·s ; débit ${net.Q} L/min = ${r.m.toFixed(6)} kg/s`,
    `** Orbit : Δp total ${r.dp.toFixed(3)} Pa (${r.kPa.toFixed(4)} kPa, ${(r.dp / PSI).toFixed(4)} psi), dont frottement ${dpF.toFixed(3)} Pa — imposé ci-dessous ; CalculiX doit rendre le débit massique ${r.m.toFixed(6)} kg/s (nœuds du milieu, colonne 1)`,
    "** Les pertes singulières (Σ K ρ v² / 2) ne sont pas dans ce fichier : ajoutez-les à la main.",
    "*NODE,NSET=NALL", ...nodes.map(([id, px]) => `${id},${e(px)},0.,0.`), ...els,
    `*ELSET,ELSET=EALL\nEIN,${segs.map((_, i) => `EP${i + 1}`).join(",")},EOUT`,
    "*MATERIAL,NAME=LIQUID", "*DENSITY", e(r.F.rho), "*FLUID CONSTANTS", `${e(r.F.cp)},${e(r.F.mu)},${e(T)}`, "*SPECIFIC HEAT", e(r.F.cp), "*CONDUCTIVITY", e(r.F.k),
    "*FLUID SECTION,ELSET=EIN,TYPE=PIPE INOUT,MATERIAL=LIQUID", "*FLUID SECTION,ELSET=EOUT,TYPE=PIPE INOUT,MATERIAL=LIQUID", ...sections,
    "*INITIAL CONDITIONS,TYPE=TEMPERATURE", `NALL,${e(T)}`,
    "*INITIAL CONDITIONS,TYPE=MASSFLOW", ...nodes.filter(([id]) => id % 2 === 1).map(([id]) => `${id},${e(r.m)}`),
    "*INITIAL CONDITIONS,TYPE=PRESSURE", `2,${e(P0 + dpF)}`, `${last},${e(P0)}`,
    "*STEP", "*HEAT TRANSFER,STEADY STATE", "*BOUNDARY", `2,0,0,${e(T)}`, `2,2,2,${e(P0 + dpF)}`, `${last},2,2,${e(P0)}`,
    "*NODE PRINT,NSET=NALL", "U", "*END STEP", ""].join("\n");
}

/** The mass flow CalculiX printed (the first middle node, column 1 of its .dat), kg/s — null when the text has none. */
export function ccxNetFlow(dat) { const m = /displacements[\s\S]*?\n\s+1\s+(\S+)/.exec(dat || ""); return m ? Number(m[1]) : null; }
