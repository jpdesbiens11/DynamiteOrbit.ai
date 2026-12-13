/* DynamiteOrbit.ai — the table of the lab, step 3 of the bench of the pack (JP, 28 novembre 2026 : « rouler les profiles de mission sur le pack
   complet » ; par menu : « En étapes, maquette d'abord », ordre 1 → 2 → 3).
   The MISSION PROFILES of the Banc HIL (the missions drawn from the requirements, in the order and with the On / Off of the plan of the missions,
   sw/sw_req_missions.js, sw/sw_mission_plan.js) played in « En marche » on the boards of the table : the same events, the same goal, the same
   oracles as the Banc HIL and the campaign (sw/sw_campaign.js missionRun) — but on the live bench of the table, where the boards keep what is
   theirs : the 12 V, the daisy chain, the field devices unplugged by hand (pcba/lab_field.js). Before each slice of steps, `hold` gives them back
   their inputs ; what the mission sets on an input the boards own (WAKE, ACK, the silence of the chain) is kept in `M.set` for them to combine.
   The STATES BAND reads the record of the bench, one line a second (L.rec) : Normal, Derating, Emergency, Shutdown, and the contactor. Pure. */

import { liveStep, liveSet, liveDrive } from "../sw/sw_live.js";
import { expandProfile } from "../sw/sw_story.js";
import { campaignMissions, goalOf, goalReached, missionOutcome } from "../sw/sw_req_missions.js";
import { applyPlan, planOf, classOf } from "../sw/sw_mission_plan.js";

/** The missions of the Banc HIL that the plan keeps On, in its order. → [{ id, name, cls, clsName, color, minutes, p (the mission) }] */
export function benchMissions(project, d) {
  if (!d || !d.plant) return [];
  return applyPlan(campaignMissions(project, d), planOf(d), project && project.reqs).filter((p) => !p.off)
    .map((p) => ({ id: p.id, name: p.name, cls: p.cls, clsName: classOf(p.cls).fr, color: classOf(p.cls).color, minutes: Math.max(1, Math.round(endOf(p) / 60000)), p }));
}
const endOf = (p) => { const E = (p && p.events) || []; return (E.length ? E[E.length - 1].t : 0) + 1000; };

/** A mission about to be played on a live bench that has just started (its time at 0). → M */
export function missionStart(p) {
  return { p, E: expandProfile((p && p.events) || []), i: 0, end: endOf(p), G: goalOf(p), set: {}, log: [], goal: null, done: false };
}

/** Plays ms of the mission on the live bench L : the events due, in order, then the steps up to the next event — a second at a time where the
    goal may be reached ; hold() before each slice gives the boards their inputs back. → M (done when the goal is reached or the mission is over) */
export function missionStep(L, M, ms, hold = () => {}) {
  if (!L || !M || M.done) return M;
  const dt = L.m.dt, to = L.t + ms, sec = Math.max(1, Math.round(1000 / dt));
  while (L.t < to && !M.done) {
    while (M.i < M.E.length && M.E[M.i].t <= L.t) { const e = M.E[M.i++];
      if (e.plant) liveDrive(L, e.plant);
      for (const [id, v] of Object.entries(e.set || {})) { liveSet(L, id, v); M.set[id] = v; }
      if (!e.hidden && e.title) M.log.push({ t: e.t, title: e.title, says: e.says || "" }); }
    const watch = L.plant && (M.G.kind !== "events" || L.t >= M.G.last), next = Math.min(to, M.i < M.E.length ? M.E[M.i].t : M.end);
    const n = Math.max(1, Math.min(watch ? sec : Infinity, Math.round((next - L.t) / dt)));
    hold(); liveStep(L, n);
    const g = watch ? goalReached(M.G, L) : null; if (g) { M.goal = { t: L.t, ...g }; M.done = true; }
    else if (L.t >= M.end) M.done = true;
  }
  return M;
}

/** The verdict at the end, by the oracles of the requirements — the same reading as the Banc HIL. → { ok, fails, idle, held, judged } */
export const missionVerdict = (project, d, L, M) => missionOutcome(M.p, project && project.reqs, L, d && d.plant);

/** The states band : the record cut into runs of one state, and the contactor closed or open, each run { from, to (ms), state | on }.
    refs : the output read for the contactor (d.plant.contactor). → { states: [], contactor: [], t (ms of the record) } */
export function statesBand(L, contactorRef = "") {
  const R = (L && L.rec) || [], k = L && L.recRefs ? L.recRefs.indexOf(contactorRef) : -1, states = [], contactor = [];
  const push = (list, key, v, t) => { const last = list[list.length - 1]; if (last && last[key] === v) last.to = t; else list.push({ from: last ? last.to : t, to: t, [key]: v }); };
  for (const r of R) { push(states, "state", r.state || 0, r.t); if (k >= 0) push(contactor, "on", r.out[k] ? 1 : 0, r.t); }
  return { states, contactor, t: R.length ? R[R.length - 1].t : 0 };
}
