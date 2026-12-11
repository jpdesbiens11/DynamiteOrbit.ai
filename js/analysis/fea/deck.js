/* DynamiteOrbit.ai — the case of the Simulation as another code reads it (demande de JP, 28 novembre 2026 : « get an equivalent "code"
   that can be copied and sent out to an existing platform (Ansys APDL, Solidworks, Onshape, Altair…) with the simple model and compare
   results with the same mesh size »). This file resolves the case on the mesh EXACTLY as Orbit's solver sees it — the same nodes, the
   same cubes, each held direction of each node, each nodal force, each imposed temperature, each heat flow, each convected face —
   so that the other code solves the same discrete problem : what then differs is the
   element and the solver, which is what is being checked. The writers (deck_apdl.js, deck_ccx.js, deck_nastran.js, deck_sheet.js)
   only spell it in each language.
   Units of the decks : mm, N, MPa, t/mm³ in structure ; mm, W, °C (k in W/mm·K, h in W/mm²·K) in heat — consistent sets.
   What does not leave : the refinement zones (their nodes are tied to the cubes by equations a deck would have to carry) — the
   model alone is written, and the deck says so. Pure : no page. */

import { structureSystem, thermalSystem, regionFaces } from "./index.js";
import { exposedFaces } from "./voxel.js";
import { cutSetup } from "./symmetry.js";

/** Orbit's face of a cube (FACE_DIRS : −X, +X, −Y, +Y, −Z, +Z) as the face number of each code's hexahedron (corner order of voxel.js,
    which is the order of SOLID185 / C3D8 / CHEXA : the bottom face counter-clockwise, then the top). */
export const FACE_NUM = { apdl: [5, 3, 2, 4, 1, 6], ccx: [6, 4, 3, 5, 1, 2] };
const HEAT = (k) => k === "thermal";

/**
 * The case resolved on the mesh.
 * @param model the mesh as Orbit solves it (reduced by its cuts when it has any)
 * @param kind "structure" | "thermal" | "modal" (the supports and `modes`, how many are asked)
 * @param load the case as the screen gives it to the worker (fixed, loads | power, fixedT, convection)
 * @param o { name, title, zones (how many zones were left out), result (Orbit's result of this very case, to write beside) }
 * @returns { kind, name, title, nodes, elems, elemBody, mats, fixed: [[node, dx, dy, dz]], forces: [[node, fx, fy, fz]],
 *   fixedT: [[node, T]], heat: [[node, W]], films: [[elem, face (0…5), h W/mm²K, Tamb]], copies, planes, zones, result }
 */
export function deckData(model, kind, load, o = {}) {
  const out = { kind, name: o.name || "orbit", title: o.title || "", nodes: model.nodes, nNodes: model.nNodes, elems: model.elems, nCells: model.nCells, elemBody: model.elemBody,
    h: model.grid.h, mats: model.bodies.map((b, i) => ({ ...(b.material || {}), id: i + 1, name: (b.material && b.material.name) || b.name || `Corps ${i + 1}` })), copies: model.cut ? model.cut.copies : 1,
    planes: model.cut ? model.cut.planes.map((p) => ({ axis: "XYZ"[p.axis], at: p.at, keep: p.keep, bc: p.bc })) : [], zones: o.zones || 0, result: o.result || null,
    fixed: [], forces: [], fixedT: [], heat: [], films: [], heldKu: [0, 0, 0] };
  if (HEAT(kind)) {
    const setup = cutSetup(model, load, "thermal"), sys = thermalSystem(model, setup);
    for (let i = 0; i < model.nNodes; i++) {
      if (sys.isFixed[i]) out.fixedT.push([i, sys.x[i]]);
      const q = sys.b[i] - sys.filmT[i]; if (Math.abs(q) > 1e-15) out.heat.push([i, q]);
    }
    const faces = exposedFaces(model);
    const lists = (setup.convection || []).map((c) => regionFaces(model, c.region)), own = new Set((setup.convection || []).flatMap((c, j) => (c.region === "exterior" ? [] : lists[j])));      // the walls of a channel : its water only, not the air too
    (setup.convection || []).forEach((c, j) => { for (const f of lists[j]) if (c.region !== "exterior" || !own.has(f)) out.films.push([faces.elem[f], faces.dir[f], c.h / 1e6, c.Tamb]); });
    return out;
  }
  if (kind === "modal") out.modes = Math.max(1, Math.round(Number(load.modes) || 6));      // the natural frequencies : the supports only, no load
  const sys = structureSystem(model, cutSetup(model, kind === "modal" ? { fixed: load.fixed } : load, "structure"));
  for (let i = 0; i < model.nNodes; i++) {
    const d = [0, 1, 2].map((k) => sys.isFixed[3 * i + k]); if (d[0] || d[1] || d[2]) out.fixed.push([i, ...d]);
    const f = [0, 1, 2].map((k) => sys.f[3 * i + k]);
    if (f.some((v) => Math.abs(v) > 1e-12)) out.forces.push([i, ...f]);
    for (let k = 0; k < 3; k++) if (d[k]) out.heldKu[k] += f[k];      // the loads that sit on held directions : a code that prints K u there adds them to the reaction
  }
  if (o.result && o.result.reaction) out.heldKu = out.heldKu.map((v, k) => v + o.result.reaction[k]);      // K u on the held directions = the reaction (K u − f) + those loads
  else out.heldKu = null;
  return out;
}

/** Numbers as a deck writes them : enough digits, no locale, no « -0 ». */
export const num = (v) => { if (!Number.isFinite(v)) return "0"; const a = Math.abs(v); if (a < 1e-14) return "0"; const s = a >= 1e-3 && a < 1e7 ? String(Number(v.toPrecision(12))) : v.toExponential(11).replace(/\.?0+e/, "e").replace("e+", "e"); return s; };
/** What the head of every deck says, in ASCII comment lines (the prefix of the language) : what it is, its units, what is left out. */
export function deckHead(d, c, tool) {
  const kindWord = { structure: "structure (statique lineaire)", thermal: "thermique (regime permanent)", modal: `frequences propres (modal, ${d.modes || 6} modes, masse coherente)` }[d.kind];
  const L = [`${c} ${tool} - ecrit par DynamiteOrbit.ai a partir du cas de la Simulation : ${ascii(d.title || d.name)}`,
    `${c} Physique : ${kindWord}. Unites : ${HEAT(d.kind) ? "mm, W, degC (k en W/mm.K, h en W/mm2.K)" : "mm, N, MPa, t/mm3"}.`,
    `${c} Maillage : ${d.nCells} hexaedres a 8 noeuds, cubes de ${num(d.h)} mm, ${d.nNodes} noeuds - LE MEME que celui d'Orbit, noeud pour noeud.`,
    `${c} Conditions : resolues sur les noeuds comme Orbit les voit (forces nodales, ddl tenus, temperatures, flux, faces convectees).`];
  if (d.copies > 1.01) L.push(`${c} Symetries / coupes : le modele resolu est 1/${num(Math.round(d.copies * 10) / 10)} du produit (${d.planes.map((p) => `${p.axis} = ${num(p.at)} mm, ${p.bc}`).join(" ; ")}) ; leurs conditions sont dans les ddl tenus.`);
  if (d.zones) L.push(`${c} ${d.zones} zone(s) de raffinement NE sont PAS ecrites : leurs noeuds sont lies aux cubes par des equations. Le deck est le modele seul ; comparez-le au resultat d'Orbit sans zone.`);
  return L;
}
/** Comment lines wrapped at 78 characters : Nastran reads 80 columns, CalculiX 132 — the data lines are left as they are. */
export function wrapComments(lines, c) {
  const out = [];
  for (const line of lines) {
    if (!line.startsWith(c) || line.length <= 78) { out.push(line); continue; }
    let rest = line.slice(c.length).trim(), first = true;
    while (rest.length) { const room = 78 - c.length - (first ? 1 : 3); let cut = rest.length <= room ? rest.length : rest.lastIndexOf(" ", room); if (cut <= 0) cut = room; out.push(`${c}${first ? " " : "   "}${rest.slice(0, cut).trim()}`); rest = rest.slice(cut).trim(); first = false; }
  }
  return out;
}
/** Plain ASCII for a comment line of a solver deck. */
export const ascii = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[«»]/g, "\"").replace(/[–—]/g, "-").replace(/[×]/g, "x").replace(/[²]/g, "2").replace(/[³]/g, "3").replace(/[^\x20-\x7e]/g, "?");
/** What Orbit found on this case, for the comment block of the deck : the figures to compare. */
export function orbitLines(d, c) {
  const r = d.result; if (!r) return [`${c} Resultat d'Orbit : lancez la simulation dans Orbit, puis reprenez ce deck - il portera les valeurs a comparer.`];
  const at = (x) => (x && x.at ? ` en (${x.at.map((v) => num(Math.round(v * 1000) / 1000)).join(", ")})` : "");
  if (d.kind === "modal") return [`${c} Resultat d'Orbit (a comparer) : frequences propres (Hz) et masse effective X / Y / Z (% de la masse du modele) :`,
    ...(r.modes || []).map((m) => `${c}   mode ${m.n} : f = ${num(Math.round(m.f * 1e4) / 1e4)} Hz ; masse effective ${m.part.map((p) => num(Math.round(p * 1000) / 10)).join(" / ")} %`)];
  if (HEAT(d.kind)) return [`${c} Resultat d'Orbit (a comparer) : T max = ${num(r.maxT.value)} degC${at(r.maxT)} ; T min = ${num(r.minT.value)} degC ; chaleur sortie = ${num(r.balance.out)} W.`];
  return [`${c} Resultat d'Orbit (a comparer) : deplacement max (USUM) = ${num(r.maxU.value)} mm${at(r.maxU)} ; von Mises max, moyenne aux noeuds (SEQV) = ${num(r.maxVm.value)} MPa${at(r.maxVm)} ;`,
    `${c}   reaction totale des appuis (K u - f sur les directions tenues) = (${r.reaction.map((v) => num(Math.round(v * 1e4) / 1e4)).join(", ")}) N ;`,
    ...(d.heldKu ? [`${c}   K u sur les directions tenues, charges posees sur ces noeuds comprises - ce qu'un code imprime en RF = (${d.heldKu.map((v) => num(Math.round(v * 1e4) / 1e4)).join(", ")}) N.`] : [])];
}
