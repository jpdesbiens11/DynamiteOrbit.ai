/* DynamiteOrbit.ai — the lines of the cost of a product read WITHOUT the kernel (core/dfc.js, the round trip with an AI) : the shopping list of the
   first assembly that holds wood (else of the wood parts), each part sized from its stock or its first box or extrude (core/wood_lists.js
   partSize). The hardware of the joints needs the assembly built : it is not in these lines, and the document says so. Pure. */

import { hwOf } from "./wood_hardwood.js";
import { woodLists, isWood } from "./wood_lists.js";
import { partCounts } from "./asm_levels.js";
import { material } from "../cad/materials.js";

/** The product whose cost a screen shows : « asm:ID », « part:ID », or the first assembly that holds wood, else the first wood part. → { kind, id } or null */
export function costTarget(project, arg = "") {
  const parts = project.parts || [], asms = project.assemblies || [], find = (id) => asms.find((a) => a.id === id), part = (id) => parts.find((p) => p.id === id);
  const a = String(arg || ""), i = a.indexOf(":"), [kind, id] = i > 0 ? [a.slice(0, i), a.slice(i + 1)] : ["", a];
  if (kind === "asm" && find(id)) return { kind, id }; if (kind === "part" && part(id)) return { kind, id };
  const A = asms.find((x) => [...partCounts(x, find).keys()].some((pid) => { const p = part(pid); return p && isWood(p, material); }));
  if (A) return { kind: "asm", id: A.id }; const P = parts.find((p) => isWood(p, material)); return P ? { kind: "part", id: P.id } : null;
}
/** The parts of a product and their quantity for ONE copy. */
export function costParts(project, T) {
  const parts = project.parts || [], asms = project.assemblies || [], find = (id) => asms.find((a) => a.id === id), part = (id) => parts.find((p) => p.id === id);
  if (!T) return [];
  if (T.kind === "asm") return [...partCounts(find(T.id), find)].map(([id, qty]) => ({ spec: part(id), qty })).filter((x) => x.spec);
  const s = part(T.id); return s ? [{ spec: s, qty: Math.max(1, Math.round((s.intent || {}).quantity || 1)) }] : [];
}
/** The shopping list without building : no hardware of the joints. */
export function costListsOf(project, arg = "") {
  const W = project.woodBuy || {}, T = costTarget(project, arg);
  return woodLists({ parts: costParts(project, T), hw: [], materialOf: material, copies: W.copies || 1, prices: W.prices || {}, formats: W.formats || {}, hardwood: hwOf(W) });
}
