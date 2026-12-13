/* DynamiteOrbit.ai — the wood lists of a product, built : the parts of an assembly (or a part alone) built by the kernel for their size and their
   surface area, the hardware of the joints, then core/wood_lists.js. Shared by « Liste d'achat » (modules/wood_buy.js) and « Coût »
   (modules/cost.js). Returns what was built, or the lists read from the stocks only when the build fails (said). */

import { hwOf } from "../core/wood_hardwood.js";
import { store } from "../core/store.js";
import { kernel } from "../cad/client.js";
import { material } from "../cad/materials.js";
import { buildAssembly } from "../core/asm_scene.js";
import { partCounts } from "../core/asm_levels.js";
import { woodLists } from "../core/wood_lists.js";
import { jointCounts } from "../core/assembly_notice.js";
import { el } from "../core/dom.js";

const find = (id) => (store.project.assemblies || []).find((a) => a.id === id);
const areaOf = (b) => (b.bodies || []).reduce((m, x) => m + (x.area || 0), 0) || null;      // the surface area the kernel read (all faces), for a finish

/** T : { kind: "asm" | "part", id } ; S : project.woodBuy → { L, ctx, error } */
export async function buildWoodLists(T, S = {}) {
  let parts = [], hw = [], ctx = null, error = null, joints = {}; const bboxes = {}, areas = {};
  try {
    if (T.kind === "asm") { ctx = await buildAssembly(find(T.id)); hw = ctx.hardware || []; joints = jointCounts(ctx.asm || {}, ctx.built || {}); for (const [id, b] of Object.entries(ctx.built || {})) { bboxes[id] = b.bbox; areas[id] = areaOf(b); }
      parts = [...partCounts(find(T.id), find)].map(([id, qty]) => ({ spec: store.part(id), qty })).filter((x) => x.spec); }
    else { const spec = store.part(T.id), b = await kernel.build(spec); bboxes[spec.id] = b.bbox; areas[spec.id] = areaOf(b); parts = [{ spec, qty: Math.max(1, Math.round((spec.intent || {}).quantity || 1)) }]; }
  } catch (e) { if (e && e.cancelled) throw e; error = e.message || String(e); if (!parts.length) parts = T.kind === "part" ? [{ spec: store.part(T.id), qty: 1 }] : [...partCounts(find(T.id), find)].map(([id, qty]) => ({ spec: store.part(id), qty })).filter((x) => x.spec); }
  const L = woodLists({ parts, hw, bboxes, areas, materialOf: material, copies: S.copies || 1, prices: S.prices || {}, formats: S.formats || {}, hardwood: hwOf(S), joints });
  return { L, ctx, error };
}

/** The pack (pieces) or the container (mL) the person bought, typed next to its price : a line that counts pieces or millilitres has one.
    l : a line of the shopping list ; S : project.woodBuy ; save(per | null). */
export function formatInput(l, S, save) {
  if (!l.need) return null;
  const v = ((S.formats || {})[l.key] || {}).per;
  return el("input", { type: "number", min: 1, step: 1, value: v ?? "", placeholder: l.needUnit === "mL" ? "mL" : "par paquet", class: "wb-format", "data-format": l.key, style: { maxWidth: "6rem" },
    "aria-label": `${l.needUnit === "mL" ? "Contenant acheté, en mL" : "Pièces par paquet acheté"} : ${l.key}`, title: "Le format que vous achetez au prix tapé : la quantité suit (vide : le format d'usage)",
    onChange: (e) => { const n = e.target.value === "" ? null : Math.round(Number(e.target.value)); save(n > 0 ? n : null); } });
}
/** Write a format into project.woodBuy (inside a step of the store). */
export const putFormat = (w, key, per) => { const f = { ...(w.formats || {}) }; if (per) f[key] = { per }; else delete f[key]; w.formats = f; };
