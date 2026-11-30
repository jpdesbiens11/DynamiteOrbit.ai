/* DynamiteOrbit.ai — the artefacts of a project grouped for the drop-down list one chooses in (demande de JP, 29 novembre 2026 : « si plusieurs
   pièces ou artéfacts sont accessibles dans une page ou module de Orbit, qu'il soit possible de les sélectionner avec un menu déroulant
   clair similaire à ce dernier » — celui de l'écran Pièces). The parts keep the groups of the part studio (core/part_groups.js : by process) ;
   the assemblies, the boards and the software take the colour and the pictogram of their kind in the map of the product (NODE_KINDS of
   core/eco.js) — one look for one kind of thing, on every screen. Pure : modules/artefact_pick.js draws it with core/pick_list.js. */

import { partGroups } from "./part_groups.js";
import { NODE_KINDS } from "./eco.js";
import { usedIn } from "./asm_levels.js";
import { roleOf } from "../pcba/board_role.js";

const enc = (prefix, id) => (prefix ? `${prefix}:${id}` : id);
const n = (k, one, many) => `${k} ${k > 1 ? many : one}`;

/** The assemblies : those at the head of the product first, then those that are sub-assemblies of another. prefix : the id is
    `${prefix}:${id}` when the list mixes kinds (« asm »). → [{ label, color, items: [{ id, title, sub, icon }] }] */
export function asmGroups(asms, prefix = "") {
  const K = NODE_KINDS.assembly, all = asms || [], item = (a) => ({ id: enc(prefix, a.id), title: a.name || a.id, sub: `${a.id} · ${n((a.instances || []).length, "élément", "éléments")}`, icon: K.icon });
  const sub = (a) => usedIn(all, a.id).length > 0;
  return [{ label: "Assemblages", color: K.color, items: all.filter((a) => !sub(a)).map(item) }, { label: "Sous-assemblages", color: K.color, items: all.filter(sub).map(item) }].filter((g) => g.items.length);
}
/** The boards : the product's first, then the test benches' (pcba/board_role.js). → the groups */
export function boardGroups(boards, prefix = "") {
  const K = NODE_KINDS.board, all = boards || [], item = (b) => ({ id: enc(prefix, b.id), title: b.name || b.id, sub: `${b.id} · rév. ${b.revision || "A"}`, icon: K.icon });
  return [{ label: "Cartes (PCBA) — produit", color: K.color, items: all.filter((b) => roleOf(b) === "product").map(item) }, { label: "Cartes — banc d'essai", color: "#65a30d", items: all.filter((b) => roleOf(b) === "bench").map(item) }].filter((g) => g.items.length);
}
/** The parts, by process (the groups of the part studio), with a prefix when the list mixes kinds (« part »). */
export function partsGroups(parts, prefix = "") {
  return partGroups(parts).map((g) => ({ ...g, items: g.items.map((it) => ({ ...it, id: enc(prefix, it.id) })) }));
}
/** Parts and assemblies in one list (a drawing, a simulation) : the parts by process, then the assemblies. Ids « part:… », « asm:… ». */
export function partAsmGroups(parts, asms) { return [...partsGroups(parts, "part"), ...asmGroups(asms, "asm")]; }
/** The words under the list : how many there are and how they are grouped. */
export function pickCount(groups, one, many, how) {
  const k = (groups || []).reduce((s, g) => s + g.items.length, 0);
  return k > 1 ? `${n(k, one, many)}${how ? `, ${how}` : ""} — tapez pour chercher.` : "";
}
