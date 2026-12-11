/* DynamiteOrbit.ai — the case of the Simulation for CalculiX (ccx), in the Abaqus input language that CalculiX reads. From deckData
   (deck.js) : the same nodes and hexahedra as Orbit, the same nodal conditions. Element : C3D8I (incompatible modes — the same idea as
   Orbit's Wilson-Taylor element) in structure ; in heat, C3D8 under *HEAT TRANSFER, the temperature being the dof 11 (Abaqus would take
   DC3D8). CalculiX is free (GPL) : the deck can be run without a licence. Read in the CalculiX manual (public copies of v2.5 and v2.7) :
   C3D8I, the faces F1–F6, *FILM, *CFLUX and *BOUNDARY (dof 11), *NODE PRINT TOTALS=ONLY ; *FREQUENCY (v0.351.0 : the natural frequencies,
   checked against ccx 2.21 here). Pure : no page. */

import { num, wrapComments, deckHead, orbitLines, FACE_NUM } from "./deck.js";

/** Lines of at most 16 numbers, as the language takes them. */
function rows(list, per = 16) { const out = []; for (let i = 0; i < list.length; i += per) out.push(list.slice(i, i + per).join(", ")); return out; }
/** The CalculiX / Abaqus input file (.inp) of a resolved case. */
export function ccxDeck(d) {
  const heat = d.kind === "thermal", L = [...deckHead(d, "**", "CalculiX (ccx) / Abaqus"), ...orbitLines(d, "**"),
    heat ? "** Element : C3D8 ; en *HEAT TRANSFER, la temperature est le ddl 11 (manuel de CalculiX). Pour Abaqus : DC3D8. Convection : *FILM sur les faces (Orbit la repartit en quart de face par coin - ecart minime)." : "** Element : C3D8I, 'incompatible mode eight-node brick' du manuel de CalculiX (version de Taylor) - le plus proche de l'element d'Orbit ; le C3D8 a integration complete se raidit en flexion.",
    "** Lu dans le manuel de CalculiX (v2.5, v2.7) : C3D8I, faces F1-F6, *FILM, *CFLUX et *BOUNDARY (ddl 11), *NODE PRINT TOTALS=ONLY. Lancer : ccx -i <nom sans .inp> ; resultats : <nom>.dat (totaux) et <nom>.frd (CalculiX GraphiX).",
    "*HEADING", `DynamiteOrbit.ai - ${d.name}`, "*NODE, NSET=NALL"];
  for (let i = 0; i < d.nNodes; i++) L.push(`${i + 1}, ${num(d.nodes[3 * i])}, ${num(d.nodes[3 * i + 1])}, ${num(d.nodes[3 * i + 2])}`);
  for (const m of d.mats) {
    const els = []; for (let e = 0; e < d.nCells; e++) if (d.elemBody[e] + 1 === m.id) els.push(e);
    if (!els.length) continue;
    L.push(`*ELEMENT, TYPE=${heat ? "C3D8" : "C3D8I"}, ELSET=B${m.id}`);
    for (const e of els) L.push(`${e + 1}, ${Array.from(d.elems.subarray(8 * e, 8 * e + 8), (k) => k + 1).join(", ")}`);
    L.push(`*MATERIAL, NAME=M${m.id}`, ...(heat ? ["*CONDUCTIVITY", num((m.k || 0) / 1000)] : ["*ELASTIC", `${num(m.E)}, ${num(m.nu)}`, "*DENSITY", num((m.rho || 0) * 1e-12)]),
      `*SOLID SECTION, ELSET=B${m.id}, MATERIAL=M${m.id}`);
  }
  const held = [0, 1, 2].map((k) => d.fixed.filter((x) => x[k + 1]).map(([i]) => i + 1));      // the nodes held in X, in Y, in Z : one set each, so that each total is that of one direction
  if (!heat) held.forEach((list, k) => { if (list.length) L.push(`*NSET, NSET=NFIX${"XYZ"[k]}`, ...rows(list)); });
  if (d.kind === "modal") {
    L.push("*BOUNDARY"); for (const [i, ...dd] of d.fixed) dd.forEach((on, k) => { if (on) L.push(`${i + 1}, ${k + 1}, ${k + 1}, 0.`); });
    L.push("** *FREQUENCY (manuel de CalculiX) : les N premieres valeurs propres par ARPACK, masse coherente. Le fichier .dat imprime les frequences (cycles/temps, ici Hz : mm, t, s)",
      "** et les facteurs de participation et masses effectives par direction ; le .frd porte les formes propres.",
      "*STEP", "*FREQUENCY", String(d.modes || 6), "*NODE FILE", "U", "*END STEP");
    return wrapComments(L, "**").join("\n") + "\n";
  }
  L.push("*STEP", heat ? "*HEAT TRANSFER, STEADY STATE" : "*STATIC");
  if (heat) {
    if (d.fixedT.length) L.push("*BOUNDARY", ...d.fixedT.map(([i, T]) => `${i + 1}, 11, 11, ${num(T)}`));
    if (d.heat.length) L.push("*CFLUX", ...d.heat.map(([i, q]) => `${i + 1}, 11, ${num(q)}`));
    if (d.films.length) L.push("*FILM", ...d.films.map(([e, f, h, Ta]) => `${e + 1}, F${FACE_NUM.ccx[f]}, ${num(Ta)}, ${num(h)}`));
    L.push("*NODE PRINT, NSET=NALL", "NT", "*NODE FILE", "NT");
  } else {
    L.push("*BOUNDARY"); for (const [i, ...dd] of d.fixed) dd.forEach((on, k) => { if (on) L.push(`${i + 1}, ${k + 1}, ${k + 1}, 0.`); });
    if (d.forces.length) { L.push("*CLOAD"); for (const [i, ...f] of d.forces) f.forEach((v, k) => { if (Math.abs(v) > 1e-12) L.push(`${i + 1}, ${k + 1}, ${num(v)}`); }); }
    L.push("** RF de CalculiX = K u : la reaction plus les charges posees sur ces noeuds. Lisez la composante X du total de NFIXX, Y de NFIXY, Z de NFIXZ, et comparez a la ligne K u d'Orbit en tete.");
    held.forEach((list, k) => { if (list.length) L.push(`*NODE PRINT, NSET=NFIX${"XYZ"[k]}, TOTALS=ONLY`, "RF"); });
    L.push("*NODE FILE", "U, RF", "*EL FILE", "S");
  }
  L.push("*END STEP");
  return wrapComments(L, "**").join("\n") + "\n";
}
