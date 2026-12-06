/* DynamiteOrbit.ai — PCBA: blocks born from a project, written as DATA in its library (JP, 5 décembre 2026 : « la bonification de la dB de compos
   et fonctions PCBA avec ce qui arrive d'un projet »). A circuit a project has proven — its ports, its parameters, its parts by maker part
   number, their land patterns, its nets, its lab tests — becomes a template like the others, used by the boards of the project :
     { id, name, category, function, desc,
       params: { <key>: { label, unit, default, min, max, options, text } },          // « {key} » in a value or a sentence is replaced
       parts:  [{ id, comp | part (an MPN), footprint, value, role, near, edge, nc }],  // comp : a component of the project or of the trade library
       nets:   [{ name, pins: ["U.1", "C1.2"], class, voltage, current }],
       ports:  { <PORT>: { net, dir, suggest, pool } },
       notes:  [""], tests: [{ id, title, supply, load, measure }] (pcba/lab_bench.js dataTest) }
   compileBlock makes it a template (BLOCKS), registerDataBlocks puts the templates of the project — and of the boards, which carry a copy
   (board.blockTemplates) — into the catalogue, so that every screen sees them : the list of blocks, their sheets, the Labo. A part named by
   its MPN takes the component of the library that carries that MPN (pcba/synth.js steer) ; none : the import says so. Pure but for the
   registry (the catalogue of blocks is shared by the screens). */

import { BLOCKS, BLOCK_CATEGORIES } from "./blocks.js";
import { builder, P } from "./blocks_util.js";
import { setDataTests } from "./lab_bench.js";

const BUILT_IN = new Set(Object.keys(BLOCKS));
const DIRS = new Set(["power_in", "power_out", "gnd", "in", "out", "bidir", "passive"]);
const fill = (s, p) => String(s ?? "").replace(/\{(\w+)\}/g, (_, k) => (p[k] === undefined ? "" : typeof p[k] === "number" ? String(p[k]).replace(".", ",") : String(p[k])));

/** What is wrong with a block written as data, in plain French ; an empty list means it can be used. */
export function blockSpecProblems(spec) {
  const out = [], s = spec || {}, parts = s.parts || [], ids = new Set(parts.map((p) => p.id));
  if (!/^[a-z][a-z0-9_]{1,40}$/.test(String(s.id || ""))) out.push("Identifiant : des minuscules, chiffres et « _ », commençant par une lettre.");
  if (BUILT_IN.has(s.id)) out.push(`« ${s.id} » est déjà un gabarit du métier : choisissez un autre nom.`);
  if (!s.name) out.push("Nom manquant.");
  if (!BLOCK_CATEGORIES.includes(s.category)) out.push(`Catégorie « ${s.category} » inconnue (${BLOCK_CATEGORIES.join(", ")}).`);
  if (!parts.length) out.push("Aucun composant.");
  if (ids.size !== parts.length) out.push("Deux composants portent le même identifiant.");
  for (const p of parts) if (!p.comp && !p.part) out.push(`${p.id} : ni composant (comp) ni référence de fabricant (part).`);
  const nets = new Set((s.nets || []).map((n) => n.name));
  for (const n of s.nets || []) for (const pin of n.pins || []) { const id = String(pin).split(".")[0]; if (!ids.has(id)) out.push(`Net ${n.name} : composant « ${id} » absent du bloc.`); }
  for (const [k, port] of Object.entries(s.ports || {})) { if (!nets.has(port.net)) out.push(`Port ${k} : net « ${port.net} » absent du bloc.`); if (!DIRS.has(port.dir)) out.push(`Port ${k} : sens « ${port.dir} » inconnu (${[...DIRS].join(", ")}).`); if (!port.suggest) out.push(`Port ${k} : net d'office (suggest) manquant.`); }
  if (!Object.keys(s.ports || {}).length) out.push("Aucun port : le bloc ne se relie à rien.");
  return out;
}
/** A block written as data, as a template of the catalogue. Throws when it cannot be used. */
export function compileBlock(spec) {
  const bad = blockSpecProblems(spec); if (bad.length) throw new Error(`Bloc ${spec && spec.id} : ${bad.join(" ")}`);
  const params = Object.fromEntries(Object.entries(spec.params || {}).map(([k, d]) => [k, P(d.label || k, d.unit || "", d.default ?? (d.text ? "" : 0), d.min ?? null, d.max ?? null, { ...(d.options ? { options: d.options } : {}), ...(d.labels ? { labels: d.labels } : {}), ...(d.text ? { text: true } : {}) })]));
  return { id: spec.id, name: spec.name, category: spec.category, function: spec.function || spec.name, desc: spec.desc || "", params, data: true,
    build(p) {
      const b = builder();
      for (const x of spec.parts) b.part(x.id, x.comp || `mpn:${x.part}`, fill(x.value, p), fill(x.role, p), { ...(x.near ? { near: x.near } : {}), ...(x.edge ? { edge: true } : {}), ...(x.nc ? { nc: x.nc } : {}), ...(x.part ? { part: x.part } : {}), ...(x.footprint ? { footprint: x.footprint } : {}) });
      for (const n of spec.nets || []) b.net(n.name, n.pins, { class: n.class, voltage: +fill(n.voltage, p) || 0, current: +fill(n.current, p) || 0 });
      for (const [k, port] of Object.entries(spec.ports)) b.port(k, port.net, port.dir, fill(port.suggest, p), port.pool ? { pool: true } : {});
      for (const t of spec.notes || []) b.note(fill(t, p));
      for (const c of spec.calc || []) b.calc(c.label, +c.value || 0, c.unit || "", fill(c.text, p));
      return b.out();
    } };
}
let registered = new Set();
/** Puts the given blocks into the catalogue (and their lab tests), and takes out the data blocks no longer given. Returns the problems met. */
export function registerDataBlocks(specs) {
  const problems = [], now = new Set();
  for (const s of specs || []) {
    if (!s || now.has(s.id)) continue;
    try { BLOCKS[s.id] = compileBlock(s); setDataTests(s.id, s.tests || []); now.add(s.id); } catch (e) { problems.push(e.message); }
  }
  for (const id of registered) if (!now.has(id) && !BUILT_IN.has(id)) { delete BLOCKS[id]; setDataTests(id, null); }
  registered = now;
  return problems;
}
/** Adds blocks to the catalogue without taking any out (the copies a board document carries, read before it is applied). */
export function addDataBlocks(specs) { for (const s of specs || []) if (s && !BLOCKS[s.id]) { try { BLOCKS[s.id] = compileBlock(s); setDataTests(s.id, s.tests || []); registered.add(s.id); } catch (e) { /* its problems are said where it is used */ } } }
/** Every block written as data that a project uses : its library's, and those its boards carry. */
export function dataBlocksOf(project) {
  const out = new Map();
  for (const b of (project && project.boards) || []) for (const [id, s] of Object.entries(b.blockTemplates || {})) out.set(id, s);
  for (const [id, s] of Object.entries(((project && project.library) || {}).blocks || {})) out.set(id, s);      // the project's wins over a board's copy
  return [...out.values()];
}
/** A block of a board, as data : its parts, nets and ports as its template built them with its parameters of now — the circuit a project
    proved, ready to be a block of its library. The values are fixed (no parameter) ; the MPN each part carries on the board comes with it. */
export function captureBlock(board, blockId, id, o = {}) {
  const blk = (board.blocks || []).find((b) => b.id === blockId); if (!blk) throw new Error(`Bloc « ${blockId} » introuvable.`);
  const t = BLOCKS[blk.template]; if (!t) throw new Error(`Gabarit « ${blk.template} » inconnu.`);
  const built = t.build({ ...blk.params }), mine = new Map((board.parts || []).filter((p) => p.block === blockId).map((p) => [p.local, p]));
  return { id, name: o.name || `${t.name} (${board.id})`, category: t.category, function: o.function || (typeof t.function === "string" ? fill(t.function, blk.params) : t.name), desc: o.desc || `Repris du bloc ${blockId} de ${board.id} (${blk.template}), ses paramètres d'alors figés.`,
    parts: built.parts.map((p) => { const b = mine.get(p.id) || {}; return { id: p.id, comp: b.comp || p.comp, ...(b.mpn ? { part: b.mpn } : {}), value: b.value ?? p.value ?? "", role: p.role || "", ...(p.near ? { near: p.near } : {}), ...(p.edge ? { edge: true } : {}), ...(p.nc ? { nc: p.nc } : {}) }; }),
    nets: built.nets.map((n) => ({ name: n.name, pins: n.pins, class: n.class, voltage: n.voltage, current: n.current })),
    ports: Object.fromEntries(Object.entries(built.ports).filter(([, p]) => !p.lazy).map(([k, p]) => [k, { net: p.net, dir: p.dir, suggest: p.suggest, ...(p.pool ? { pool: true } : {}) }])),
    notes: built.notes, source: { how: "board", note: `Bloc ${blockId} de ${board.id}` } };
}
/** Copies into each board the data blocks it uses (board.blockTemplates), equal to the project's — so that a board read alone still builds. Mutates ; → ids of the boards changed. */
export function syncBoardBlocks(project) {
  const lib = ((project && project.library) || {}).blocks || {}, changed = [];
  for (const b of (project && project.boards) || []) {
    let t = false;
    for (const blk of b.blocks || []) { const s = lib[blk.template]; if (!s) continue; const cur = (b.blockTemplates || {})[blk.template]; if (cur && JSON.stringify(cur) === JSON.stringify(s)) continue; b.blockTemplates = { ...(b.blockTemplates || {}), [blk.template]: JSON.parse(JSON.stringify(s)) }; t = true; }
    if (t) changed.push(b.id);
  }
  return changed;
}
