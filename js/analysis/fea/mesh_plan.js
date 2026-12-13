/* DynamiteOrbit.ai — how fine the mesh of the simulation is, and what it costs (demande de JP, 28 novembre 2026 : « improve the mesh
   parameters so we can go a little more finer… and compare results with the same mesh size » ; choix par menu : « ~100 000 cubes
   + h tapé »). Two ways to set it, as the mechanical FEA tools do (a global element size, or a density slider) :
     - `cells` : the number of cubes aimed at, on a slider that goes by ratios (500 → 100 000) ;
     - `h` : the size of the cubes typed in mm — it wins over `cells`, so that the same mesh can be built in another code.
   Then what the mesh is — cubes, nodes, unknowns (dof) — and how long the solver takes, an order of magnitude measured on this
   solver : the machine changes it, and a thin part takes longer than a stocky one. Pure : no page. */

export const MESH = { min: 500, max: 100000, hard: 300000 };
const STEPS = 1000, SPAN = Math.log(MESH.max / MESH.min);
/** Two significant digits : what a slider shows is a round number. */
export const nice = (n) => { const p = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, n))) - 1); return Math.round(n / p) * p; };
/** The number of cubes at a position of the slider (0 … 1000) — each step is the same ratio, coarse and fine get the same room. Not rounded
    to a round number : the slider is drawn again at posOf(cells), and a rounded count brought it back where it was — around 3 000 cubes, five
    steps of the keyboard or a short drag came back to 3 000 (« la finesse du maillage est bloquée ici », JP, 29 novembre 2026). The screen
    shows nice(cells). */
export const cellsAt = (pos) => Math.round(MESH.min * Math.exp(SPAN * Math.max(0, Math.min(STEPS, pos)) / STEPS));
/** The position of the slider for a number of cubes. */
export const posOf = (cells) => Math.round(STEPS * Math.log(Math.max(MESH.min, Math.min(MESH.max, cells || MESH.min)) / MESH.min) / SPAN);
export const SLIDER = { min: 0, max: STEPS, step: 1 };

/** What buildModel is asked : the size typed when there is one, else the number of cubes. */
export const meshSpec = (st) => (Number(st && st.h) > 0 ? { target: st.cells, h: Number(st.h) } : { target: (st && st.cells) || 3000 });
/** Is the size typed ? */
export const typedH = (st) => Number(st && st.h) > 0;

/** The unknowns the solver has to find : 3 displacements per node in structure, 1 temperature per node in heat. */
export function dofsOf(kind, nNodes) {
  return kind === "thermal" ? nNodes : 3 * nNodes;
}
/* measured on this solver (Node.js, one core) : one iteration costs 0,65 µs per cube in structure, 0,14 µs in heat. The iterations
   of the conjugate gradient follow the slenderness of the part : a 200 × 40 × 20 mm beam took 442 iterations at 14 580 cubes, 685 at
   54 880 ; a 200 × 200 × 5 mm plate 2 170 at 12 800, 3 258 at 43 200 — about 0,6 × (L / h) × (L / t) in structure, 1,5 × L / h in
   heat, L and t being the longest and the shortest side of the box of the part. Within 20 % on those four ; a hollow part is slower.
   With the multigrid preconditioner of v0.351.0 (mg.js, every structure of more than about 1 500 cubes) an iteration costs about
   6 µs per cube and their number no longer follows the mesh : the same beam took 21 iterations (1,8 s) and 23 (7,3 s), the plate 194
   (12,8 s) and 154 (33,7 s) — about 20 + 0,1 × (L / t)². A modal case solves about 1,3 ms per cube for six modes (5 000 cubes : 6,6 s). */
const PER = { structure: 0.65e-6, thermal: 0.14e-6, mg: 6e-6 }, MG_FROM = 1500;
/** Seconds the solver should take, an order of magnitude. mesh : { cells, h, box: [dx, dy, dz] } (the model : modelSize) ;
    zones : the fine cubes of the refinement zones — the model is solved twice then, the second time with them. modes : of a modal case. */
export function solveSeconds(kind, mesh, { zones = 0, modes = 6 } = {}) {
  const { cells = 0, h = 1, box = [1, 1, 1] } = mesh || {}, L = Math.max(...box), t = Math.max(h, Math.min(...box)), n = L / Math.max(1e-9, h);
  if (kind === "modal") return 2.2e-4 * cells * Math.max(1, modes);
  const it = { structure: Math.max(20, 0.6 * n * L / t), thermal: Math.max(10, 1.5 * n) };
  const one = (k, c, x = 1) => (k === "structure" && c >= MG_FROM ? PER.mg * c * (20 + 0.1 * (L / t) ** 2) * x : PER[k] * c * it[k] * x), each = (c, x) => one(kind === "thermal" ? "thermal" : "structure", c, x);
  return each(cells) + (zones > 0 ? each(cells + zones, 1.5) : 0);
}
/** What solveSeconds reads of a model. */
export const modelSize = (model) => ({ cells: model.nCells, h: model.grid.h, box: [0, 1, 2].map((d) => model.bbox[d + 3] - model.bbox[d]) });
/** « 0,4 s », « 25 s », « 1 min 40 s ». */
export function duration(s) {
  if (!(s >= 0)) return "—"; if (s < 1) return `${String(Math.max(0.1, Math.round(s * 10) / 10)).replace(".", ",")} s`;
  if (s < 60) return `${Math.round(s)} s`; const m = Math.floor(s / 60), r = Math.round(s - 60 * m); return r ? `${m} min ${r} s` : `${m} min`;
}
const int = (n) => Math.round(n).toLocaleString("fr-CA");
/** The mesh in a line : « 54 880 cubes de 2 mm · 61 335 nœuds · 184 005 ddl · ≈ 25 s ». */
export function meshWords(model, kind, o = {}) {
  const { heated = false, zones = 0 } = o;
  if (!model) return "";
  const h = String(Math.round(model.grid.h * 100) / 100).replace(".", ",");
  return `${int(model.nCells)} cubes de ${h} mm · ${int(model.nNodes)} nœuds · ${int(dofsOf(kind, model.nNodes, heated))} ddl · ≈ ${duration(solveSeconds(kind, modelSize(model), { heated, zones, modes: o.modes }))}`;
}
/** What the guide says of the mesh : too fine for the page (it blocks), long to solve, a size typed that the slider no longer follows.
    → [{ level, id: null, text, field }] in the format of case_check.js */
export function meshIssues(model, st, { heated = false, zones = 0 } = {}) {
  const out = []; if (!model) return out;
  if (model.nCells > MESH.hard) out.push({ level: "error", id: null, field: "mesh", text: `Maillage de ${int(model.nCells)} cubes : au-delà de ${int(MESH.hard)}, la page ne tient plus le calcul. Correctif : une taille h plus grande, une symétrie, ou une zone de raffinement là où l'on regarde.` });
  else { const s = solveSeconds(st.kind, modelSize(model), { heated, zones, modes: st.modes }); if (s > 20) out.push({ level: "tip", id: null, field: "mesh", text: `Maillage de ${int(model.nCells)} cubes : la résolution prend environ ${duration(s)} (ordre de grandeur ; une plaque mince en demande plus). La page reste utilisable, « Annuler » l'arrête.` }); }
  return out;
}
