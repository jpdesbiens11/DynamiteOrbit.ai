/* DynamiteOrbit.ai — the preview of an answer that brings several artefacts, artefact by artefact : what would be created, changed, set aside and
   why, WHERE each one goes in the product, what a change disturbs elsewhere, a locked element kept — each line On / Off. The same at the door
   « Avec l'IA » of the Shop (modules/shop_ai.js) and in the common loop of every studio (modules/ai_loop.js) ; the plan is core/ai_door.js. */

import { el, icon, onOff } from "../core/dom.js";
import { store } from "../core/store.js";
import { planWords } from "../core/ai_door.js";
import { acceptRows } from "../core/ai_disturb.js";
import { disturbBox } from "./ai_disturb_ui.js";

const MARK = { create: "+", modify: "~", same: "=", skip: "!" }, COLOR = { create: null, modify: "#0f766e", same: "#64748b", skip: "#b91c1c" };
const can = (r) => r.action === "create" || r.action === "modify";
/** Accepted artefact by artefact : a refusal takes with it what needs the refused creation ; taking one back gives back what it had taken. → rows */
export const acceptOne = (rows, r, on) => acceptRows(rows.map((x) => (x === r ? { ...x, off: !on, offBy: undefined } : x.offBy ? { ...x, off: false, offBy: undefined } : x)));

/** One line of the plan. D : what it disturbs (core/ai_disturb.js) ; accept(row, on). */
export function planRow(r, D, accept) {
  return el("div", { class: `ai-art ${r.action}${r.off ? " off" : ""}`, style: { "--g": COLOR[r.action] || (r.nature ? r.nature.color : "#475569") }, "data-art": r.id },
    can(r) ? onOff(!r.off, (on) => accept(r, on), r.name, r.off ? (r.offBy ? `Refusé avec ${r.offBy}, dont il dépend — remettez ${r.offBy} pour le reprendre` : "Refusé : il ne sera pas appliqué — cliquer pour l'accepter") : "Accepté : il sera appliqué — cliquer pour le refuser") : el("span", { class: "s", "aria-hidden": "true" }, MARK[r.action]),
    el("span", { class: "n" }, icon(r.kind === "assembly" ? "assembly" : r.kind === "board" ? "chip" : r.kind === "drawing" ? "drawing" : r.nature ? r.nature.icon : "part"), r.name, el("small", null, r.id)), el("span", { class: "w" }, r.where),
    el("small", { class: "d" }, r.action === "skip" ? `Écarté${r.kind === "assembly" ? "" : "e"} — ${r.why}` : r.off ? (r.offBy ? `Refusé avec ${r.offBy}, dont il dépend.` : "Refusé : le projet garde ce qu'il a.") : r.detail),
    !r.off && (r.locked || []).length ? el("small", { class: "d ai-locked", "data-art-locked": "" }, icon("lock"), ` ${r.locked.length} élément${r.locked.length > 1 ? "s" : ""} verrouillé${r.locked.length > 1 ? "s" : ""} gardé${r.locked.length > 1 ? "s" : ""} tel${r.locked.length > 1 ? "s" : ""} quel${r.locked.length > 1 ? "s" : ""} : ${r.locked.slice(0, 3).map((c) => c.why).join(" ; ")}${r.locked.length > 3 ? "…" : ""}`) : null,
    r.action === "modify" && !r.off ? disturbBox(D || [], { compact: true, links: true, project: store.project }) : null);
}

/** The whole plan : its line of words, then one line per artefact. rows, dist (Map « kind:id » → disturbs), accept(row, on). → [elements] */
export function planView(rows, dist, accept) {
  const kept = rows.filter((r) => !r.off), nOff = rows.length - kept.length;
  return [el("p", { class: "ai-label", "data-door": "plan" }, `Ce que la réponse ferait — ${planWords(kept)}${nOff ? ` · ${nOff} refusé${nOff > 1 ? "s" : ""}` : ""}`),
    ...rows.map((r) => planRow(r, dist ? dist.get(`${r.kind}:${r.id}`) || [] : [], accept))];
}
