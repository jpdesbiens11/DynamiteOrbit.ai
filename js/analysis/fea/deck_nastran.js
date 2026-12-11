/* DynamiteOrbit.ai — the case of the Simulation as a Nastran bulk data deck (MSC / Simcenter Nastran ; Altair OptiStruct reads the same
   cards). From deckData (deck.js) : the same nodes and hexahedra as Orbit, the same nodal conditions. Structure
   (SOL 101) and natural frequencies (SOL 103, v0.351.0) ; a steady heat case is not written in this language here — the APDL and CalculiX
   decks carry it. The CHEXA formulation (and PSOLID's options for it) differ from one solver to the next : the deck says to choose the
   one closest to an incompatible-modes brick. Real values go in large-field cards (16 characters), integers in small-field ones. Pure. */

import { num, wrapComments, deckHead, orbitLines } from "./deck.js";

const F8 = (v) => String(v).padEnd(8).slice(0, 8), F16 = (v) => String(v).padEnd(16).slice(0, 16);
/* a real value in 16 characters at most, never cut */
const r16 = (v) => { let s = num(v); if (s.length > 16) s = Number(v).toExponential(9); while (s.length > 16) s = Number(v).toExponential(Math.max(1, s.length - 8)); return s; };
/** A large-field card : the name with its star, four fields per line, continuation lines joined by their markers — mark() gives a
    marker no other card of the deck uses. */
export function largeCard(name, fields, mark) {
  const out = []; let line = F8(`${name}*`);
  fields.forEach((f, i) => { if (i && i % 4 === 0) { const c = `*${mark()}`.slice(0, 8); out.push((line + c).trimEnd()); line = F8(c); } line += F16(f); });
  out.push(line.trimEnd()); return out;
}
/** The Nastran bulk data deck (.bdf) of a resolved structural case ; null for a heat case. */
export function nastranDeck(d) {
  if (d.kind === "thermal") return null;
  let seq = 0; const mark = () => (++seq).toString(36).toUpperCase();      // continuation markers, unique in the deck
  const L = [...deckHead(d, "$", "Nastran (MSC / Simcenter) - Altair OptiStruct"), ...orbitLines(d, "$"),
    "$ Element : CHEXA a 8 noeuds. Choisissez dans PSOLID la formulation la plus proche d'une brique a modes incompatibles (l'element d'Orbit) :",
    "$ les options different d'un solveur a l'autre - voyez sa documentation. Ecrit de memoire, a verifier.",
    ...(d.kind === "modal"
      ? ["$ SOL 103 : les frequences propres (EIGRL, Lanczos), masse coherente (PARAM COUPMASS 1). Ecrit de l'usage, a verifier.",
        "SOL 103", "CEND", `TITLE = DynamiteOrbit.ai - ${d.name}`, "ECHO = NONE", "SUBCASE 1", "  SPC = 1", "  METHOD = 1", "  DISPLACEMENT = ALL",
        "BEGIN BULK", "PARAM   POST    -1", "PARAM   COUPMASS1", `${F8("EIGRL")}${F8(1)}${F8("")}${F8("")}${F8(d.modes || 6)}`]
      : ["SOL 101", "CEND", `TITLE = DynamiteOrbit.ai - ${d.name}`, "ECHO = NONE", "SUBCASE 1", "  SPC = 1", "  LOAD = 1",
        "  DISPLACEMENT = ALL", "  STRESS(PLOT) = ALL", "  SPCFORCES = ALL", "BEGIN BULK", "PARAM   POST    -1"])];
  for (const m of d.mats) L.push(...largeCard("MAT1", [m.id, r16(m.E), "", r16(m.nu), r16((m.rho || 0) * 1e-12), r16(0), r16(0)], mark), `${F8("PSOLID")}${F8(m.id)}${F8(m.id)}`);
  for (let i = 0; i < d.nNodes; i++) L.push(...largeCard("GRID", [i + 1, "", r16(d.nodes[3 * i]), r16(d.nodes[3 * i + 1]), r16(d.nodes[3 * i + 2])], mark));
  for (let e = 0; e < d.nCells; e++) {
    const n = Array.from(d.elems.subarray(8 * e, 8 * e + 8), (k) => k + 1), c = `+H${e + 1}`.slice(0, 8);
    L.push(`${F8("CHEXA")}${F8(e + 1)}${F8(d.elemBody[e] + 1)}${n.slice(0, 6).map(F8).join("")}${F8(c)}`, `${F8(c)}${n.slice(6).map(F8).join("")}`);
  }
  for (const [i, ...dd] of d.fixed) { const comp = dd.map((on, k) => (on ? k + 1 : "")).join(""); if (comp) L.push(`${F8("SPC1")}${F8(1)}${F8(comp)}${F8(i + 1)}`); }
  if (d.kind !== "modal") for (const [i, ...f] of d.forces) L.push(...largeCard("FORCE", [1, i + 1, 0, r16(1), r16(f[0]), r16(f[1]), r16(f[2])], mark));
  L.push("ENDDATA");
  return wrapComments(L, "$").join("\n") + "\n";
}
