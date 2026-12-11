/* DynamiteOrbit.ai — the case of the Simulation in Ansys APDL (Mechanical APDL batch input). From deckData (deck.js) : the same nodes and
   hexahedra as Orbit, the same nodal conditions. Element : SOLID185 with KEYOPT(2) = 3 (simplified enhanced strain — the incompatible
   modes formulation, the closest to Orbit's Wilson-Taylor element) in structure, SOLID70 in heat. Modal (v0.351.0) : ANTYPE,MODAL, MODOPT,LANB,
   MXPAND, LUMPM,OFF — written from the usual commands, not run here. Read in the Ansys 18.2 help (a public
   copy) : the face numbers of SOLID185 / SOLID70, SFE,CONV (KVAL 0 : film, 2 : bulk temperature), the names of the KEYOPT(2) options —
   KEYOPT(2) = 3 is only named there, KEYOPT(2) = 2 is described (9 + 4 internal dof) : the deck says both. Pure : no page. */

import { num, wrapComments, deckHead, orbitLines, FACE_NUM } from "./deck.js";

const DOF = ["UX", "UY", "UZ"], FOR = ["FX", "FY", "FZ"];
/** The APDL input file (.mac) of a resolved case. */
export function apdlDeck(d) {
  const heat = d.kind === "thermal", L = [...deckHead(d, "!", "Ansys Mechanical APDL"), ...orbitLines(d, "!"),
    heat ? "! Element : SOLID70 (brique thermique a 8 noeuds), comme le DC3D8 / l'hexaedre trilineaire d'Orbit." : "! Element : SOLID185, KEYOPT(2) = 3 (simplified enhanced strain : modes incompatibles), le plus proche de l'element d'Orbit (Wilson-Taylor).",
    heat ? "! Convection : SFE,CONV sur les faces (KVAL 0 : h ; KVAL 2 : T ambiante), matrice coherente ; Orbit la repartit en quart de face par coin - ecart minime." : "! Aide Ansys 18.2 lue : KEYOPT(2) = 3 y est nomme 'simplified enhanced strain', sans plus ; KEYOPT(2) = 2 ('enhanced strain') y ajoute 9 ddl internes contre le shear locking - les modes incompatibles - et 4 contre le volumetric locking. Essayez les deux ; KEYOPT(2) = 0 (integration complete) se raidit en flexion avec 1-2 cubes dans l'epaisseur.",
    "! Lancer : ansys -b -i <ce fichier> -o out.txt   ou, dans la session : /INPUT,<ce fichier>", "", "FINISH", "/CLEAR,NOSTART", "/PREP7"];
  L.push(heat ? "ET,1,SOLID70" : "ET,1,SOLID185", ...(heat ? [] : ["KEYOPT,1,2,3"]));
  for (const m of d.mats) {
    L.push(`! Materiau ${m.id} : ${String(m.name).replace(/[^\x20-\x7e]/g, "?")}`);
    if (heat) L.push(`MP,KXX,${m.id},${num((m.k || 0) / 1000)}`);
    else { L.push(`MP,EX,${m.id},${num(m.E)}`, `MP,PRXY,${m.id},${num(m.nu)}`, `MP,DENS,${m.id},${num((m.rho || 0) * 1e-12)}`); }
  }
  L.push("! Noeuds (mm)");
  for (let i = 0; i < d.nNodes; i++) L.push(`N,${i + 1},${num(d.nodes[3 * i])},${num(d.nodes[3 * i + 1])},${num(d.nodes[3 * i + 2])}`);
  L.push("! Hexaedres : I J K L (dessous, sens direct vu de dessus) puis M N O P (dessus), comme Orbit", "TYPE,1");
  let mat = -1;
  for (let e = 0; e < d.nCells; e++) {
    if (d.elemBody[e] + 1 !== mat) { mat = d.elemBody[e] + 1; L.push(`MAT,${mat}`); }
    const n = Array.from(d.elems.subarray(8 * e, 8 * e + 8), (k) => k + 1); L.push(`E,${n.join(",")}`);
  }
  if (heat) {
    L.push("! Temperatures imposees (degC)"); for (const [i, T] of d.fixedT) L.push(`D,${i + 1},TEMP,${num(T)}`);
    L.push("! Flux de chaleur aux noeuds (W)"); for (const [i, q] of d.heat) L.push(`F,${i + 1},HEAT,${num(q)}`);
    L.push("! Convection sur les faces exposees : h (W/mm2.K), puis T ambiante (degC)");
    for (const [e, f, h, Ta] of d.films) L.push(`SFE,${e + 1},${FACE_NUM.apdl[f]},CONV,0,${num(h)}`, `SFE,${e + 1},${FACE_NUM.apdl[f]},CONV,2,${num(Ta)}`);
  } else if (d.kind !== "modal") {
    L.push("! Directions tenues (appuis, et plans de symetrie)"); for (const [i, ...dd] of d.fixed) dd.forEach((on, k) => { if (on) L.push(`D,${i + 1},${DOF[k]},0`); });
    L.push("! Forces aux noeuds (N), telles qu'Orbit les repartit"); for (const [i, ...f] of d.forces) f.forEach((v, k) => { if (Math.abs(v) > 1e-12) L.push(`F,${i + 1},${FOR[k]},${num(v)}`); });
  }
  if (d.kind === "modal") {
    L.push("! Directions tenues (appuis, et plans de symetrie)"); for (const [i, ...dd] of d.fixed) dd.forEach((on, k) => { if (on) L.push(`D,${i + 1},${DOF[k]},0`); });
    L.push("FINISH", "/SOLU", "ANTYPE,MODAL", `MODOPT,LANB,${d.modes || 6}`, `MXPAND,${d.modes || 6},,,YES`, "LUMPM,OFF   ! masse coherente, comme Orbit", "SOLVE", "FINISH",
      "/POST1", "SET,LIST   ! les frequences (Hz) ; les facteurs de participation et masses effectives sont dans la sortie de la resolution", "SET,1,1", "PLNSOL,U,SUM");
    return wrapComments(L, "!").join("\n") + "\n";
  }
  L.push("FINISH", "/SOLU", "ANTYPE,STATIC", "SOLVE", "FINISH", "/POST1", "SET,LAST", "ALLSEL");
  if (heat) L.push("NSORT,TEMP", "*GET,TMAX,SORT,0,MAX", "*GET,TMIN,SORT,0,MIN", "*MSG,INFO,TMAX,TMIN", "T max = %G degC ; T min = %G degC", "PRRSOL,HEAT");
  else L.push("NSORT,U,SUM", "*GET,UMAX,SORT,0,MAX", "NSORT,S,EQV", "*GET,SMAX,SORT,0,MAX", "*MSG,INFO,UMAX,SMAX", "USUM max = %G mm ; SEQV max (moyenne aux noeuds) = %G MPa", "PRRSOL", "PLNSOL,S,EQV");
  return wrapComments(L, "!").join("\n") + "\n";
}
