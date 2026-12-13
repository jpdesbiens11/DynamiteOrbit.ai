/* DynamiteOrbit.ai — Harnais : brancher un bout (JP, 6 décembre 2026 : « des connecteurs au bout des harnais… et le même connecteur femelle en 3D
   sur la carte »). « Poser le boîtier d'en face » makes, from the series of the connector chosen — a connector of a board, the connector a module
   declares —, the housing that mates with it (core/board_mating.js), puts it in the assembly of the harness mated on its connector, and the end
   names it : one undoable step. The state of each end (mated, not mated, no housing) is said on its row ; the room to unplug each housing is read
   on the built assembly (core/harness_mating.js unplugAccess). */

import { el } from "../core/dom.js";
import { store } from "../core/store.js";
import { LIBRARY } from "../pcba/library.js";
import { nextJoint } from "../core/assembly_logic.js";
import { boardHousing, housingFor, matingTargets } from "../core/board_mating.js";
import { pluggedState, unplugAccess, STATE_WORDS } from "../core/harness_mating.js";
import { tidyHarness } from "../core/harness.js";
import { matPoint } from "../cad/vec.js";

/** The connectors a housing can be made for, for a select : [[key, label]]. */
export const plugOptions = (project) => matingTargets(project, LIBRARY).map((t) => [t.key, `${t.label} — ${t.series} · ${t.n} pôle${t.n > 1 ? "s" : ""}`]);
/** Makes the housing for the connector `key`, puts it in the assembly mated on it, and the end `endId` of the harness `hid` names it. One step. */
export function plugEnd(hid, endId, key) {
  const T = matingTargets(store.project, LIBRARY).find((t) => t.key === key); if (!T) return null;
  const H = store.part(hid), d = tidyHarness(H.harness), e = d.ends.find((x) => x.id === endId); if (!e) return null;
  const pid = store.uniqueId(`${hid}-${endId}-HSG`), spec = T.board ? boardHousing(store.board(T.board), T.ref, LIBRARY, { id: pid }) : housingFor(T, { id: pid });
  store.commit(`Harnais ${hid} : ${endId} branché sur ${T.label}`, (p) => {
    p.parts.push(spec);
    const a = d.asm && (p.assemblies || []).find((x) => x.id === d.asm); let inst = null;
    if (a) { const host = T.board ? ((p.boards || []).find((b) => b.id === T.board) || {}).part : T.part, to = (a.instances || []).find((i) => i.part === host);
      let k = 1; do { inst = `c${k++}`; } while (a.instances.some((i) => i.id === inst));
      a.instances.push({ id: inst, part: pid });
      if (to) { const n = nextJoint(a); a.mates = a.mates || []; a.mates.push({ id: `M${n}`, a: { inst, iface: "IF1" }, b: { inst: to.id, iface: `CN_${T.ref}` }, linked: true, by: "key" }); a.mseq = n; } }
    const x = p.parts.find((q) => q.id === hid), dd = tidyHarness(x.harness), ee = dd.ends.find((q) => q.id === endId);
    Object.assign(ee, { part: pid, poles: T.n, label: ee.label || T.ref, ...(inst ? { inst } : {}) });
    if (T.board) Object.assign(ee, { board: T.board, ref: T.ref }); else { delete ee.board; delete ee.ref; }
    x.harness = dd;
  });
  return pid;
}
/** The chip of the state of an end. */
export function stateChip(s) {
  const W = STATE_WORDS[s.state] || STATE_WORDS.none;
  return el("span", { class: `chip ${W.tone}`, "data-hr-state": s.state, "data-tip": s.to ? `${W.label} — ${s.to}${s.housing ? ` (boîtier ${s.housing})` : ""}` : W.label }, s.to && s.state !== "none" ? `${W.fr} · ${s.to}` : W.fr);
}
export const statesOf = (def) => new Map(pluggedState(def, store.project, LIBRARY).map((s) => [s.end, s]));

/** The room to unplug each mated housing, from a built assembly (core/asm_scene.js buildAssembly) and the harness attached. */
export function accessOf(def, ctx) {
  const a = ctx.asm, boxes = [];
  for (const i of a.instances || []) { const b = ctx.built[i.part], M = ctx.sol.placements[i.id]; if (!b || !M || i.off) continue;
    const bb = b.bbox, P = [0, 1].flatMap((x) => [0, 1].flatMap((y) => [0, 1].map((z) => matPoint(M, [bb[3 * x], bb[1 + 3 * y], bb[2 + 3 * z]]))));
    boxes.push({ id: i.id, name: i.id, part: i.part, routed: !!i.routed, box: [0, 1, 2].map((k) => Math.min(...P.map((p) => p[k]))).concat([0, 1, 2].map((k) => Math.max(...P.map((p) => p[k])))) }); }
  const ends = (def.ends || []).filter((e) => e.inst && !e.off).map((e) => ({ end: e.id, label: e.label || e.id, inst: e.inst, dir: e.dir, skip: (a.mates || []).filter((m) => m.a.inst === e.inst || m.b.inst === e.inst).map((m) => (m.a.inst === e.inst ? m.b.inst : m.a.inst)) }));
  return unplugAccess(ends, boxes, { ignore: boxes.filter((b) => b.routed).map((b) => b.id) });
}
