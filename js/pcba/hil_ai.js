/* DynamiteOrbit.ai — Électronique 7, the HIL rig handed to an AI and brought back (the round trip every screen has : the artefact in a form an AI
   reads, a short instruction, the answer read back, a preview of each change, one undoable step at the journal of the AI answers).
   What the AI receives : the rig as generated from the Table du labo (read-only : it comes from the boards), the settings kept by the project, the
   format of the records. What it may change : the target, the channels set Off (not wired on the rig), a note per channel — the instrument of a
   lab, a terminal, a range —, the value of the shunt of the busbar, which comes back as an EXAMPLE to confirm by a person. What it never changes :
   the boards, the table, the missions, the requirements, and the verdicts of the records (a record is never written by an AI). Pure. */

import { rigState, channelName, pinsText, boardName, INSTRUMENTS, NATURES, FAULTS, TARGETS } from "./hil_rig.js";
import { recordFormatOf } from "./hil_runs.js";
import { skillsBlock } from "../core/skills_prompt.js";

export const HIL_FORMAT = "dynamiteorbit/hil-rig@1";
/** What is handed over : the rig and its settings. */
export function hilDoc(project, rig) {
  const S = rigState(project);
  return { format: HIL_FORMAT, project: (project && project.name) || "", generated_from: "Table du labo (lecture seule : vient des cartes)",
    dut: rig.dut.map((b) => ({ board: b.key, name: b.name, rev: b.rev, main: b.main })), virtual_nodes: rig.virtual,
    channels: rig.channels.map((c) => ({ key: c.key, nature: NATURES[c.nature].en, instrument: channelName(c), board: boardName(c.board), pins: pinsText(c), nets: c.nets, range: c.range || "", faults: c.faults.map((f) => FAULTS[f].en), software: c.sw.map((o) => o.id), on: c.on, note: c.note })),
    settings: { target: S.target, off: [...S.off], notes: S.notes, shunt_uohm: S.shunt ? S.shunt.uohm : null, shunt_confirmed: !!(S.shunt && S.shunt.sure) },
    targets: TARGETS.map((t) => t.id), record_format: recordFormatOf(rig.d) };      // a module's columns, or a vehicle's
}
/** The instruction, written like a task given to a bench technician. o : { skills (loaded : core/skills_prompt.js promptSkillIds("hil")) } */
export function hilPrompt(project, rig, ask = "", o = {}) {
  return [`Tu prépares le HIL rig du projet « ${(project && project.name) || ""} » (DynamiteOrbit.ai). Le fichier joint (${HIL_FORMAT}) décrit le rig tel que l'outil l'a généré de la Table du labo : ${rig.channels.length} channels, par nature (stimuli, sorties, bus, debug), chacun avec son instrument, ses broches, ses nets, sa plage, ses fautes et l'entrée ou la sortie du logiciel qu'il atteint.`,
    ask ? `Ce que je veux : ${ask}` : "Ce que je veux : relis le rig comme un technicien de banc HIL et dis ce qui manque pour le monter.",
    `Rends UN JSON au format ${HIL_FORMAT}, dans un bloc de code, avec seulement « settings » : { target (un de ${TARGETS.map((t) => t.id).join(", ")}), off (les clés des channels à ne pas câbler), notes ({ clé du channel: texte court — l'instrument du labo, sa borne, sa plage }), shunt_uohm (la valeur du shunt hors carte, en µΩ, si tu en proposes une) }, et « summary » (une phrase).`,
    "Ne change pas les channels eux-mêmes : ils viennent des cartes. Ne rends ni relevé ni verdict. Une valeur du shunt que tu proposes restera un exemple jusqu'à ce qu'une personne la confirme.",
    `Format des relevés que le vrai rig rapportera : ${recordFormatOf(rig.d)}`,
    ...((o.skills || []).length ? [skillsBlock(o.skills, project, { head: "## Les règles du métier (skills)" }).trimEnd()] : [])].join("\n\n");
}
/** The answer read back : a JSON, or a text holding one in a code block. → { ok, answer, problems } */
export function readHilAnswer(text) {
  const t = String(text || ""), m = t.match(/```(?:json)?\s*([\s\S]*?)```/), raw = m ? m[1] : t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1);
  let a; try { a = JSON.parse(raw); } catch (e) { return { ok: false, answer: null, problems: ["La réponse ne contient pas de JSON lisible."] }; }
  if (!a || typeof a !== "object") return { ok: false, answer: null, problems: ["La réponse n'est pas un objet JSON."] };
  const problems = []; if (a.format && a.format !== HIL_FORMAT) problems.push(`Le format annoncé est « ${a.format} » : il est lu comme ${HIL_FORMAT}.`);
  if (a.runs || a.records || a.verdicts) problems.push("La réponse porte des relevés ou des verdicts : ils sont écartés — un relevé vient du vrai rig, jamais d'une IA.");
  if (!a.settings || typeof a.settings !== "object") return { ok: false, answer: null, problems: [...problems, "La réponse n'a pas de « settings »."] };
  return { ok: true, answer: { settings: a.settings, summary: String(a.summary || "").slice(0, 300) }, problems };
}
/** Each change the answer brings, against the rig as it is. → [{ key, what, before, after, action: "change" | "unknown" | "same" }] */
export function hilPlan(project, rig, answer) {
  const S = rigState(project), A = (answer && answer.settings) || {}, rows = [], keys = new Set(rig.channels.map((c) => c.key)), name = (k) => { const c = rig.channels.find((x) => x.key === k); return c ? `${channelName(c)} · ${boardName(c.board)} ${pinsText(c)}` : k; };
  if (A.target !== undefined) { const ok = TARGETS.some((t) => t.id === A.target); rows.push({ key: "target", what: "Cible", before: S.target, after: String(A.target), action: !ok ? "unknown" : A.target === S.target ? "same" : "change" }); }
  if (Array.isArray(A.off)) { const want = new Set(A.off.filter((k) => typeof k === "string"));
    for (const k of want) if (!keys.has(k)) rows.push({ key: `off:${k}`, what: `Channel ${k}`, before: "—", after: "Off", action: "unknown" });
    for (const c of rig.channels) { const was = S.off.has(c.key), now = want.has(c.key); if (was !== now) rows.push({ key: `off:${c.key}`, what: name(c.key), before: was ? "Off" : "On", after: now ? "Off" : "On", action: "change" }); } }
  if (A.notes && typeof A.notes === "object") for (const [k, v] of Object.entries(A.notes)) { const t = String(v || "").slice(0, 300), b = S.notes[k] || "";
    rows.push({ key: `note:${k}`, what: `Note — ${name(k)}`, before: b || "—", after: t || "—", action: !keys.has(k) ? "unknown" : t === b ? "same" : "change" }); }
  if (A.shunt_uohm !== undefined && A.shunt_uohm !== null) { const v = +A.shunt_uohm, b = S.shunt ? S.shunt.uohm : null;
    rows.push({ key: "shunt", what: "Shunt hors carte (µΩ) — revient à confirmer", before: b === null ? "—" : String(b), after: Number.isFinite(v) && v > 0 ? String(v) : String(A.shunt_uohm), action: !(Number.isFinite(v) && v > 0) ? "unknown" : v === b ? "same" : "change" }); }
  return rows;
}
/** Applies the changes kept — INSIDE one step of the store. keep(key) → false to leave a row out. The runs are never touched. */
export function applyHilAnswer(project, answer, plan, keep = () => true) {
  const S = rigState(project), A = (answer && answer.settings) || {};
  for (const r of plan.filter((x) => x.action === "change" && keep(x.key) !== false)) {
    if (r.key === "target") S.target = A.target;
    else if (r.key.startsWith("off:")) { const k = r.key.slice(4); if (r.after === "Off") S.off.add(k); else S.off.delete(k); }
    else if (r.key.startsWith("note:")) S.notes[r.key.slice(5)] = r.after === "—" ? "" : r.after;
    else if (r.key === "shunt") S.shunt = { uohm: +A.shunt_uohm, sure: false };      // an AI never confirms a value
  }
  const o = { target: S.target }; if (S.off.size) o.off = [...S.off].sort(); const n = Object.fromEntries(Object.entries(S.notes).filter(([, v]) => String(v || "").trim())); if (Object.keys(n).length) o.notes = n;
  if (S.shunt) o.shunt = S.shunt; if (S.real) o.real = S.real; if (Object.keys(S.runs).length) o.runs = S.runs; project.hilRig = o; return o;
}
export { INSTRUMENTS };
