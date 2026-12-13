/* DynamiteOrbit.ai — what the tool checks of the ends of a harness against the connectors they plug into (JP, 6 décembre 2026 : « difficile
   de s'imaginer ces interfaces s'ils ne sont pas connectés et dur à vérifier aussi »). An end names its housing in the assembly (`inst`), and the
   board and the reference it plugs into (`board`, `ref`) ; the housing (core/board_mating.js) names the connector it is made for (`library.mates`,
   the key of its « Raccordement »). Checked : the series and the number of ways of the housing against the header (HRN-12) ; the keying and the
   pin 1, held by construction for a housing the tool made, to check for any other (HRN-13) ; a connector of the board that no end reaches, an end
   that reaches none (HRN-14) ; the room to unplug it — the way it is pulled free over its engagement and room for the fingers (HRN-15, of usage) ;
   whether it is mated in the assembly (HRN-16). Pure. */

import { tidyHarness } from "./harness.js";
import { boardConnectors, connectorKey } from "../pcba/board_connectors.js";
import { moduleKey } from "./board_mating.js";
import { SERIES } from "../cad/connector_series.js";
import { flatAsm, finder } from "./asm_levels.js";

const live = (xs) => (xs || []).filter((x) => x && !x.off);
/** The room to unplug a housing, of usage (no standard read gives it) : the stroke past its engagement, the room for the fingers around it. */
export const UNPLUG = { extra: 5, finger: 8, basis: "D'usage : la course de la prise plus 5 mm, et 8 mm autour du boîtier pour la pulpe des doigts (pouce et index de part et d'autre). Aucune norme lue ne le chiffre ; le connecteur et la main de l'assembleur font foi." };

/** Every key a project offers to a housing : the series connectors of its boards and the connectors its modules declare. → Map(key → { label, n, series, board?, part?, ref }) */
export function connectorKeys(project, lib = {}) {
  const m = new Map();
  for (const b of (project && project.boards) || []) for (const c of boardConnectors(b, lib)) m.set(c.key, { label: `${b.id} ${c.ref}`, n: c.n, series: c.series, end: c.end, board: b.id, ref: c.ref, why: c.why });
  for (const p of (project && project.parts) || []) for (const cn of p.connectors || []) m.set(moduleKey(p.id, cn.ref), { label: `${p.id} ${cn.ref}`, n: cn.poles, series: cn.series, end: "housing", part: p.id, ref: cn.ref });
  return m;
}
/* the part of the housing an end names : `part`, else the part of its instance in the assembly of the harness */
/* the assembly of the harness OPENED : every part through every level (core/asm_levels.js) — a board in a sub-assembly (« plateau~carte ») is there */
const openAsm = (def, project) => { const a = def.asm && ((project && project.assemblies) || []).find((x) => x.id === def.asm); return a ? flatAsm(a, finder(project)) || a : null; };
const housingOf = (def, e, project) => {
  const parts = (project && project.parts) || [], a = openAsm(def, project), i = e.inst && a && (a.instances || []).find((x) => x.id === e.inst);
  const id = (i && i.part) || e.part; return id ? parts.find((p) => p.id === id) || null : null;
};
/** The state of each end : « mated » (its housing in the assembly, and the connector it is made for there too, at any level : they mate by their key),
    « free » (a housing, nothing to plug into in the assembly), « none » (no housing). → [{ end, state, to, housing }] */
export function pluggedState(rawDef, project, lib = {}) {
  const def = tidyHarness(rawDef), a = openAsm(def, project), keys = connectorKeys(project, lib);
  const inAsm = new Set(((a && a.instances) || []).filter((i) => !i.off).map((i) => i.part)), boards = (project && project.boards) || [];
  const holds = (k) => { const t = keys.get(k); if (!t) return false; if (t.part) return inAsm.has(t.part); const b = boards.find((x) => x.id === t.board); return !!(b && b.part && inAsm.has(b.part)); };
  return live(def.ends).map((e) => { const h = housingOf(def, e, project), k = h && h.library && h.library.mates, t = k && keys.get(k);
    if (!h) return { end: e.id, state: e.board && e.ref && (keys.get(connectorKey(e.board, e.ref)) || {}).end === "ferrule" ? "ferrule" : "none", to: e.board && e.ref ? `${e.board} ${e.ref}` : null, housing: null };
    return { end: e.id, state: a && e.inst && k && holds(k) ? "mated" : "free", to: t ? t.label : (h.library && h.library.for) || null, housing: h.id }; });
}
/** The words of a state, for the studio and the fiche. */
export const STATE_WORDS = { mated: { label: "Mated", fr: "branché", tone: "done" }, free: { label: "Not mated", fr: "non branché", tone: "warn" }, none: { label: "No housing", fr: "sans boîtier", tone: "bad" }, ferrule: { label: "Ferrules", fr: "embouts sur bornier", tone: "done" } };

/** What the guide says of the ends against their connectors. o : { access: [{ end, blockers: [name], dir }] (computed on the built assembly :
    unplugAccess) }. → [{ rule, level, text, id, field }] */
export function matingChecks(rawDef, project, lib = {}, o = {}) {
  const def = tidyHarness(rawDef), out = [], keys = connectorKeys(project, lib), state = new Map(pluggedState(def, project, lib).map((s) => [s.end, s])), boards = new Set();
  for (const e of live(def.ends)) {
    const name = e.label || e.id, h = housingOf(def, e, project), L = (h && h.library) || {}, target = e.board && e.ref ? keys.get(connectorKey(e.board, e.ref)) : L.mates ? keys.get(L.mates) : null;
    if (e.board) boards.add(e.board);
    if (e.board && e.ref && !target) { out.push({ rule: "HRN-14", level: "error", text: `${name} : la carte ${e.board} n'a pas de connecteur « ${e.ref} ».`, id: e.id, field: "ref" }); continue; }
    if (target && (target.end === "tool" || target.end === "flex" || target.end === "none")) { out.push({ rule: "HRN-14", level: "warn", text: `${name} : ${target.label} ne reçoit pas un harnais du produit — ${target.why || "aucune série"}`, id: e.id, field: "ref" }); continue; }
    if (target && target.end === "ferrule") { if (target.n && e.poles !== target.n) out.push({ rule: "HRN-12", level: "error", text: `${name} : ${e.poles} pôles, le bornier ${target.label} en a ${target.n}.`, id: e.id, field: "poles" });
      out.push({ rule: "HRN-12", level: "tip", text: `${name} : un bornier à vis (${target.label}) — chaque fil serti dans un embout (ferrule), aucun boîtier.`, id: e.id, field: "inst" }); continue; }
    if (!h) { out.push({ rule: "HRN-14", level: target ? "todo" : "warn", text: target ? `${name} : aucun boîtier sur ${target.label} — « Poser le boîtier d'en face » le fait de la série du connecteur et le branche.` : `${name} n'arrive sur aucun connecteur : choisir la carte et son repère, ou le connecteur d'un module, puis poser son boîtier.`, id: e.id, field: "inst" }); continue; }
    const T = (L.mates && keys.get(L.mates)) || null;
    if (L.mates && !T) out.push({ rule: "HRN-14", level: "error", text: `${name} : son boîtier ${h.id} est fait pour « ${L.for || L.mates} », que le projet n'a plus.`, id: e.id, field: "inst" });
    if (target && L.mates && L.mates !== (e.board && e.ref ? connectorKey(e.board, e.ref) : L.mates)) out.push({ rule: "HRN-12", level: "error", text: `${name} : le boîtier ${h.id} est fait pour ${L.for}, le bout dit ${e.board} ${e.ref}.`, id: e.id, field: "inst" });
    const want = T || target;
    if (want && want.series && L.ref && L.ref !== want.series) out.push({ rule: "HRN-12", level: "error", text: `${name} : boîtier de la série « ${L.ref} » sur un connecteur « ${want.series} » — ils ne s'accouplent pas.`, id: e.id, field: "inst" });
    if (want && want.n && L.poles && L.poles !== want.n) out.push({ rule: "HRN-12", level: "error", text: `${name} : boîtier de ${L.poles} pôles sur un connecteur de ${want.n}.`, id: e.id, field: "poles" });
    if (L.poles && e.poles !== L.poles) out.push({ rule: "HRN-12", level: "error", text: `${name} : le bout dit ${e.poles} pôles, son boîtier ${h.id} en a ${L.poles}.`, id: e.id, field: "poles" });
    if (!L.mating) out.push({ rule: "HRN-13", level: "todo", text: `${name} : le boîtier ${h.id} n'est pas fait par l'outil — vérifier son détrompage et que sa broche 1 tombe sur la broche 1 du connecteur.`, id: e.id, field: "inst" });
    const s = state.get(e.id);
    if (s && s.state === "free") out.push({ rule: "HRN-16", level: "warn", text: `${name} : son boîtier ${h.id} n'est branché sur rien dans ${def.asm || "l'assemblage"} — ${s.to ? `${s.to} n'y est pas` : "le connecteur d'en face n'y est pas"}.`, id: e.id, field: "inst" });
  }
  for (const a of o.access || []) if (a.blockers.length) out.push({ rule: "HRN-15", level: "warn", text: `${a.label || a.end} : pour le débrancher, ${a.blockers.join(", ")} gêne la course de la prise ou la place des doigts (${UNPLUG.extra} mm au-delà de l'engagement, ${UNPLUG.finger} mm autour — d'usage).`, id: a.end, field: "inst" });
  /* a connector of a board this harness reaches that no end of any harness reaches */
  const reached = new Set();
  for (const p of (project && project.parts) || []) if (p.harness && Array.isArray(p.harness.ends)) for (const e of live(p.harness.ends)) if (e.board && e.ref) reached.add(connectorKey(e.board, e.ref));
  for (const [k, t] of keys) if (t.board && boards.has(t.board) && (t.end === "housing" || t.end === "ferrule") && !reached.has(k)) out.push({ rule: "HRN-14", level: "tip", text: `${t.label} : aucun bout de harnais n'y arrive.`, id: t.ref, field: "ends" });
  return out;
}
/** The room to unplug each mated housing, on the built assembly : the box of the housing swept along the way it is pulled (the normal of its
    « Raccordement », away from the header) over its engagement and UNPLUG.extra, widened by UNPLUG.finger — what of the other instances enters it.
    boxes : [{ id, name, part, box: [x0, y0, z0, x1, y1, z1] }] (world) ; ends : [{ end, label, inst, dir }] ; ignore : instance ids not to count
    (the header's part, the harness). → [{ end, label, blockers: [name], dir }] */
export function unplugAccess(ends, boxes, o = {}) {
  const ignore = new Set(o.ignore || []), out = [];
  for (const e of ends) {
    const me = boxes.find((b) => b.id === e.inst); if (!me || !e.dir) { out.push({ end: e.end, label: e.label, blockers: [], dir: e.dir || null }); continue; }
    const B = me.box, H = Math.max(B[3] - B[0], B[4] - B[1], B[5] - B[2]), go = (o.stroke ?? H) + UNPLUG.extra, f = UNPLUG.finger, S = B.slice();
    for (let i = 0; i < 3; i++) { const d = e.dir[i]; if (d > 0.5) S[3 + i] += go; else if (d < -0.5) S[i] -= go; else { S[i] -= f; S[3 + i] += f; } }
    const blockers = boxes.filter((b) => b.id !== e.inst && !ignore.has(b.id) && !(e.skip || []).includes(b.id) && b.box[0] < S[3] && b.box[3] > S[0] && b.box[1] < S[4] && b.box[4] > S[1] && b.box[2] < S[5] && b.box[5] > S[2] && !(b.box[0] <= B[0] && b.box[3] >= B[3] && b.box[1] <= B[1] && b.box[4] >= B[4] && b.box[2] <= B[2] && b.box[5] >= B[5])).map((b) => b.name || b.id);
    out.push({ end: e.end, label: e.label, blockers: [...new Set(blockers)], dir: e.dir });
  }
  return out;
}
/** The series a housing part belongs to (its `library.ref`), for the BOM of the harness : its crimp contacts. */
export const contactsOf = (part) => (part && part.library && part.library.mating && SERIES[part.library.ref] ? { series: part.library.ref, n: part.library.contacts || part.library.poles || 0, label: `${part.library.maker || ""} ${part.library.series || ""}`.trim() } : null);
