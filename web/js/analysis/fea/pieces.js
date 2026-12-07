/* DynamiteOrbit.ai — the pieces of a mesh, and what each one carries. Bodies that touch share the nodes of the grid : they make one
   piece, bonded, each body with its own matter (where two bodies overlap — a shaft pressed through a block drawn solid — the cube goes
   to the smaller one : voxel.js). A piece that no support holds cannot be solved :
     - when it carries nothing (a small component the coarse mesh lost from the rest, a rib that touches the part by one edge), it is left
       out, cube by cube — never the whole body it belongs to — and the result says so ;
     - when an effort, a pressure, a heat source or an imposed temperature is set on it, the run is refused, with a sentence that says
       which body, where, and what it carries : without it, that condition would be lost, or taken by the nearest nodes of another body.
   Before the run, the guide says the same, and names a support or an effort whose place holds no node of the mesh (a hole, a gap, a
   detail smaller than a cube). Pure : the worker and the page share it.
   Why (Rover WP-04, 6 December 2026, on the fictional chassis of the platform) : a piece of the main body touched nothing held, so the
   whole main body was left out ; the efforts set on it went to the nearest nodes of the steel shaft, and the screen showed 10 088 MPa
   where the hand check gave 3,2. */

import { selectNodes, regionFaces } from "./index.js";
import { meshPieces } from "./solve.js";
import { assemble, exposedFaces } from "./voxel.js";
import { reduceModel, cutSetup } from "./symmetry.js";

const num = (v, d = 1) => String(Math.round(v * 10 ** d) / 10 ** d).replace(".", ",");
const int = (n) => Math.round(n).toLocaleString("fr-CA");
const and = (list) => (list.length > 1 ? `${list.slice(0, -1).join(", ")} et ${list[list.length - 1]}` : list[0] || "");
/** « du corps « main » », « des corps « a » et « b » ». */
export const ofBodies = (names) => (names.length > 1 ? `des corps ${and(names.map((x) => `« ${x} »`))}` : `du corps « ${names[0]} »`);
/** « (264 ; 49 ; 15,5) mm » */
export const atWords = (p) => `(${p.map((v) => num(v)).join(" ; ")}) mm`;
const FACE_ORDER = ["-X", "+X", "-Y", "+Y", "-Z", "+Z"];      // the order of FACE_DIRS (voxel.js)
const WHAT = { force: "un effort", pressure: "une pression", power: "une source de chaleur", fixedT: "une température imposée" };

/** The nodes of a region, or none when it cannot be read on this mesh (the solver says why, in its own words). */
function nodesOf(model, region) { try { return selectNodes(model, region); } catch (e) { return []; } }

/** The conditions of a case as the solver reads them (the planes of the cuts included) : what holds the product, the faces where air
    takes the heat (which hold a thermal piece too), and what is set on it. kind : "structure" | "thermal" | "thermo" ; load : what the worker
    receives — an entry may carry `tag` (E2, Q1, T1 : its name in the tree). → { held, films, carried: [{ tag, what, region | nodal }] } */
function conditions(model, kind, load = {}) {
  const tagged = (list, what) => (list || []).map((x) => ({ tag: x.tag || null, what: x.pressure !== undefined && what === "force" ? "pressure" : what, region: x.region, nodal: x.nodal || null }));
  if (kind === "thermal") { const t = cutSetup(model, load, "thermal"); return { held: (t.fixedT || []).map((x) => x.region), films: (t.convection || []).map((x) => x.region), carried: tagged(t.power, "power") }; }
  const s = cutSetup(model, kind === "thermo" ? { fixed: load.fixed, loads: load.loads || [] } : load, "structure"), out = { held: s.fixed || [], films: [], carried: tagged(s.loads, "force") };
  const heat = kind === "thermo" && load.thermal && load.thermal.case;      // a temperature field computed first : its sources and its imposed temperatures are set on the product too
  if (heat) out.carried.push(...tagged(heat.power, "power"), ...tagged(heat.fixedT, "fixedT"));
  return out;
}

/**
 * The pieces of a model, as a load case sees them.
 * @returns {{ piece: Int32Array, pieces: Array, loose: Array }} piece : the piece of every node ; pieces : [{ id, cells, bodies (names),
 *   at (the centre of its cubes), held, carries: [tag or words] }] ; loose : the pieces nothing holds
 */
export function piecesOf(model, kind, load) {
  const { piece, count } = meshPieces(model), { nodes, elems, elemBody, nCells } = model, cells = new Int32Array(count), sum = new Float64Array(3 * count), owners = Array.from({ length: count }, () => new Set());
  for (let e = 0; e < nCells; e++) {
    const p = piece[elems[8 * e]], a = elems[8 * e], b = elems[8 * e + 6]; cells[p]++; owners[p].add(elemBody[e]);
    for (let d = 0; d < 3; d++) sum[3 * p + d] += (nodes[3 * a + d] + nodes[3 * b + d]) / 2;      // corners 0 and 6 are opposite : their middle is the centre of the cube
  }
  const held = new Uint8Array(count), carries = Array.from({ length: count }, () => []), c = conditions(model, kind, load);
  for (const entry of c.held) {
    const split = entry && entry.region !== undefined, dofs = split && entry.dofs ? entry.dofs : [true, true, true];
    if (entry && entry.cut && !dofs.every(Boolean)) continue;      // a plane of symmetry mirrors the half that is not solved : it holds nothing by itself
    if (dofs.some(Boolean)) for (const i of nodesOf(model, split ? entry.region : entry)) held[piece[i]] = 1;
  }
  if (c.films.length) { const faces = exposedFaces(model); for (const r of c.films) for (const f of regionFaces(model, r)) held[piece[faces.nodes[4 * f]]] = 1; }
  for (const x of c.carried) {
    const word = x.tag || WHAT[x.what], seen = new Set(x.nodal ? Array.from(x.nodal.nodes, (i) => piece[i]) : Array.from(nodesOf(model, x.region), (i) => piece[i]));
    for (const p of seen) if (!carries[p].includes(word)) carries[p].push(word);
  }
  const pieces = Array.from({ length: count }, (_, p) => ({ id: p, cells: cells[p], bodies: [...owners[p]].sort((a, b) => a - b).map((b) => model.bodies[b].name ?? `n° ${b + 1}`),
    at: [0, 1, 2].map((d) => sum[3 * p + d] / Math.max(1, cells[p])), held: !!held[p], carries: carries[p] }));
  return { piece, pieces, loose: pieces.filter((x) => !x.held) };
}

/** The sentence for a piece that nothing holds and that carries a condition : what the run would lose, and the remedy. */
export function looseWords(p) {
  const many = p.carries.length > 1;
  return `${int(p.cells)} cubes ${ofBodies(p.bodies)}, près de ${atWords(p.at)}, ne touchent dans le maillage aucune pièce tenue, et ${and(p.carries)} y ${many ? "sont posés" : "est posé"}. `
    + `Sans ce morceau, ${many ? "ils seraient perdus ou reportés" : "il serait perdu ou reporté"} ailleurs, et le résultat serait faux. Correctif : un appui sur ce corps, ou le relier à la pièce tenue — des corps qui se touchent par une face partagent leurs nœuds ; un jeu, ou un contact par une arête ou un point, ne les relie pas.`;
}

/**
 * The model the solver is given : the whole mesh reduced by its cuts, without the pieces that nothing holds and that carry nothing.
 * A loose piece that carries a condition stops here, with its sentence. When no piece is held at all, nothing is left out : the solver
 * says what is missing.
 * @param whole the model of buildModel ; cuts : the planes that reduce it (symmetry.js) ; kind, load : the case as the worker gets it
 * @returns {{ whole, model, dropped: [{ bodies, cells, at }] }} whole : the mesh without what was left out ; model : the same, reduced
 */
export function settle(whole, cuts, kind, load) {
  const model = reduceModel(whole, cuts || []), rep = piecesOf(model, kind, load);
  if (!rep.loose.length || rep.loose.length === rep.pieces.length) return { whole, model, dropped: [] };
  const bad = rep.loose.find((p) => p.carries.length);
  if (bad) throw new Error(`Calcul refusé : ${looseWords(bad)}`);
  const cells = Int16Array.from(whole.cells), gone = new Uint8Array(rep.pieces.length);
  for (const p of rep.loose) gone[p.id] = 1;
  for (let e = 0; e < model.nCells; e++) if (gone[rep.piece[model.elems[8 * e]]]) cells[model.elemCell[e]] = -1;      // a reduced model keeps the grid of the whole : a cube is the same cell in both
  const kept = assemble(whole.grid, cells, whole.bodies);
  return { whole: kept, model: reduceModel(kept, cuts || []), dropped: rep.loose.map(({ bodies, cells: n, at }) => ({ bodies, cells: n, at })) };
}

/** Does a place hold nodes of the mesh ? A neighbourhood (a screw of an interface) counts only the nodes within its radius, a point the
    nodes within two cubes — the solver would take the nearest node anyway, wherever it is. On a model reduced by cuts, a place wholly on
    the side that is not solved is answered for by its twin. → { count, gap (mm from the place to the nearest node, when it holds none) } */
export function regionReach(model, region) {
  if (region && Array.isArray(region.near) && !region.any) {
    const base = model.cut ? model.cut.full : model, r = region.r > 0 ? region.r : 0, reach = r > 0 ? r : 2 * base.grid.h, [px, py, pz] = region.near, { nodes, nNodes } = base;
    let count = 0, best = Infinity;
    for (let i = 0; i < nNodes; i++) { const d = Math.hypot(nodes[3 * i] - px, nodes[3 * i + 1] - py, nodes[3 * i + 2] - pz); if (d <= reach) count++; if (d < best) best = d; }
    return count ? { count: r > 0 ? count : 1 } : { count: 0, gap: Number.isFinite(best) ? best - r : null };
  }
  const sel = nodesOf(model, region);
  return { count: sel.length || sel.whole || 0 };
}

/** The bodies an extreme face of the product falls on (« -Z » : the cubes at the bottom of its box) — said when a part has several bodies. → [name] */
export function faceBodies(model, face) {
  const d = FACE_ORDER.indexOf(face); if (d < 0 || !model) return [];
  const mark = new Uint8Array(model.nNodes), faces = exposedFaces(model), names = new Set();
  for (const i of nodesOf(model, { face })) mark[i] = 1;
  for (let f = 0; f < faces.count; f++) if (faces.dir[f] === d && mark[faces.nodes[4 * f]] && mark[faces.nodes[4 * f + 1]] && mark[faces.nodes[4 * f + 2]] && mark[faces.nodes[4 * f + 3]]) names.add(model.bodies[model.elemBody[faces.elem[f]]].name);
  return [...names];
}
/** The words a side of the product adds to its name when the part has several bodies : « — sur le corps « arbres » ». A face of the box is
    the extreme of the whole part : it may fall on a shaft that sticks out, not on the body one thinks of. */
export function faceOn(model, face) {
  if (!model || model.bodies.length < 2) return "";
  const b = faceBodies(model, face).map((x) => `« ${x} »`);
  return b.length ? ` — sur ${b.length > 1 ? `les corps ${and(b)}` : `le corps ${b[0]}`}` : "";
}

/**
 * What the mesh says of a case before it is solved, in the format of case_check.js : a support or a load whose place holds no node
 * (« à corriger » — the run waits) ; a piece that nothing holds and that carries a condition (the run would be refused : « à corriger ») ;
 * a piece that carries nothing and will be left out, a body thinner than a cube (« à vérifier »).
 * @param model the model as it is solved (reduced by its cuts, when it is)
 * @param conds [{ id (A1, E2…), what (« l'effort »…), where (the words of its place), regions: [region] }] — the conditions that are On
 * @param load the case as the worker gets it (with the tags of its entries)
 */
export function meshCaseIssues(model, kind, conds, load) {
  const out = []; if (!model) return out;
  for (const c of conds || []) {
    const reach = (c.regions || []).map((r) => regionReach(model, r)), empty = reach.filter((x) => !x.count); if (!empty.length) continue;
    const gaps = empty.map((x) => x.gap).filter((g) => Number.isFinite(g)), gap = gaps.length ? Math.min(...gaps) : null;
    const which = reach.length > 1 ? `${empty.length} des ${reach.length} endroits de ${c.where} ne portent` : `${c.where} ne porte`;
    out.push({ level: "error", id: c.id, text: `${c.id} : ${which} aucun nœud du maillage${gap !== null ? ` (le plus proche est à ${num(gap)} mm)` : ""} — ${c.what} n'aurait rien où s'appliquer, ou serait reporté ailleurs sans le dire. L'endroit tombe dans un vide : un trou, un jeu, un détail plus petit qu'un cube. Correctif : « Choisir dans la vue », puis cliquez la face qui porte ${c.what} (la paroi d'un alésage, un épaulement), ou affinez le maillage.` });
  }
  const whole = model.cut ? model.cut.full : model;
  for (const b of whole.bodies) if (!b.cells) out.push({ level: "warn", id: null, field: "mesh", text: `Le corps « ${b.name} » est plus mince qu'un cube : le maillage ne le voit pas, il ne compte pas dans le calcul. Correctif : une taille h plus petite que son épaisseur.` });
  let rep = null; try { rep = piecesOf(model, kind, load); } catch (e) { return out; }
  if (rep.loose.length < rep.pieces.length) for (const p of rep.loose) {
    if (p.carries.length) out.push({ level: "error", id: /^[AEQT]\d+$/.test(p.carries[0]) ? p.carries[0] : null, text: looseWords(p) });
    else out.push({ level: "warn", id: null, text: `${int(p.cells)} cubes ${ofBodies(p.bodies)}, près de ${atWords(p.at)}, ne touchent dans le maillage aucune pièce tenue : ils seront laissés de côté, et le résultat le dira. Ils ne portent ni effort ni appui ; s'ils doivent travailler, reliez-les à la pièce tenue.` });
  }
  return out;
}
