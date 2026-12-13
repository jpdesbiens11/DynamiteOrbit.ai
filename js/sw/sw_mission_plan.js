/* DynamiteOrbit.ai — Logiciel : THE PLAN OF THE MISSIONS (JP, 27 novembre 2026 : « que les missions puissent être déplacées et réordonnées dans la
   fenêtre Missions, être classées de fonctionnelle vers performance puis par safety / corner case / malfunction… voir les tags des requis dans le
   graph temporel du profil de mission… disable / enable Mission… attribuer un niveau de difficulté à la mission — une priorité de conception, du
   plus facile au plus difficile »).
   Each mission written from the requirements (sw/sw_req_missions.js) has a CLASS — Functional, Performance, Safety, Corner cases, Malfunction,
   then the holdout set — proposed from what it is and from the category the requirements it aims at carry in DynamiteAgile ; a place in its
   class ; On or Off (Off : kept, never played) ; a DIFFICULTY from 1 (easy) to 5 — the order in which the design takes them on. A difficulty the
   tool proposes is an example until a person sets it. The plan is kept on the software (`design.missionPlan`), each change one undoable step ;
   the AI loop never changes it (the yardstick). The PROFILE GRAPH of a mission : what it imposes on the bench, lane by lane (current, the hottest
   cell, the cell block held by the cell emulator), and, dashed on each lane, the limits of the requirements it aims at, tagged with their key.
   What it follows : a test plan's suites ordered by technique, a reorderable list (drag, or ↑ ↓ on the grip), a priority per test case. Pure. */

import { keyOf, forDiscipline, isNeed } from "../core/reqs.js";
import { oraclesFor } from "../core/req_oracle.js";

/* the oracles of the software's requirements (the same list as sw/sw_req_missions.js reqOracles — written here, the plan is applied there) */
const oraclesOf = (R, kind = "battery") => { const out = []; if (!R) return out; for (const r of kind === "vehicle" ? (R.rows || []).filter((x) => !isNeed(x)) : forDiscipline(R, "sw").reqs) oraclesFor(R, r, kind).list.forEach((o, n) => out.push({ key: keyOf(r), n, o })); return out; };

/** The classes, in the order JP gave them : a colour, a pictogram, the name of the trade. */
export const CLASSES = [
  { key: "functional", fr: "Functional", says: "Le produit fait ce qu'il doit, dans toutes ses limites.", color: "#16a34a", icon: "check" },
  { key: "performance", fr: "Performance", says: "Ce qu'il doit atteindre et tenir.", color: "#0891b2", icon: "flow" },
  { key: "safety", fr: "Safety", says: "Une limite franchie : le logiciel doit protéger.", color: "#dc2626", icon: "warning" },
  { key: "corner", fr: "Corner cases", says: "Deux bords à la fois.", color: "#d97706", icon: "ruler" },
  { key: "malfunction", fr: "Malfunction", says: "Ce que le banc casse exprès : une panne, un capteur, une liaison.", color: "#7c3aed", icon: "bolt" },
  { key: "reserve", fr: "Lot de réserve", says: "Holdout set : joué à chaque campagne, jamais montré à une IA.", color: "#475569", icon: "lock" },
];
const RANK = Object.fromEntries(CLASSES.map((c, i) => [c.key, i]));
export const classOf = (k) => CLASSES[RANK[k]] || CLASSES[0];
/** The difficulty of a mission : the order in which the design takes it on. */
export const LEVELS = [
  { n: 1, fr: "Facile", color: "#16a34a" }, { n: 2, fr: "Simple", color: "#65a30d" }, { n: 3, fr: "Moyen", color: "#ca8a04" }, { n: 4, fr: "Difficile", color: "#ea580c" }, { n: 5, fr: "Très difficile", color: "#dc2626" },
];
const PROPOSED = { functional: 1, performance: 2, safety: 3, corner: 4, malfunction: 4, reserve: 5 };

/** The class the tool proposes for a mission : from what it is, and for a limit from the category of the requirements it aims at. */
export function defaultClass(p, R) {
  const o = p.origin || "project";
  if (o === "reserve") return "reserve"; if (o === "fault") return "malfunction"; if (o === "corner") return "corner"; if (o === "envelope") return "performance";
  if (o === "limit") { const cats = (p.keys || []).map((k) => { const r = R && (R.rows || []).find((x) => keyOf(x) === k); return String((r && r.category) || ""); });
    return cats.some((c) => /safety|sécurité/i.test(c)) ? "safety" : cats.some((c) => /performance/i.test(c)) ? "performance" : "functional"; }
  return "functional";
}
/** The plan a software keeps (or an empty one). */
export const planOf = (d) => (d && d.missionPlan) || {};
/** The missions with their plan : class, On / Off, difficulty (and whether a person set it), in their order — class after class, then the place
    a person gave, then the order they were written in. */
export function applyPlan(list, plan = {}, R = null) {
  const ord = new Map((plan.order || []).map((id, i) => [id, i])), off = new Set(plan.off || []), lv = plan.level || {}, cl = plan.cls || {};
  const out = list.map((p, i) => { const own = defaultClass(p, R), cls = p.origin === "reserve" ? "reserve" : cl[p.id] && cl[p.id] !== "reserve" ? cl[p.id] : own;
    return { ...p, cls, off: off.has(p.id), level: lv[p.id] || PROPOSED[cls] || 3, levelSure: !!lv[p.id], i }; });
  return out.sort((a, b) => RANK[a.cls] - RANK[b.cls] || (ord.has(a.id) ? ord.get(a.id) : 1e6 + a.i) - (ord.has(b.id) ? ord.get(b.id) : 1e6 + b.i));
}
const copy = (plan) => JSON.parse(JSON.stringify(plan || {}));
/** A mission moved : into a class (the holdout set keeps its own), before another (or at the end). list : the missions as shown (applyPlan). → plan */
export function moveMission(plan, list, id, cls, before = null) {
  const P = copy(plan), me = list.find((p) => p.id === id); if (!me) return P;
  const to = me.cls === "reserve" || cls === "reserve" ? me.cls : cls; P.cls = P.cls || {};
  if (to !== defaultClass(me, null) || P.cls[id]) P.cls[id] = to;
  const ids = list.map((p) => p.id).filter((x) => x !== id), at = before && ids.includes(before) ? ids.indexOf(before) : (() => { let k = -1; ids.forEach((x, i) => { const q = list.find((p) => p.id === x); if (q && RANK[q.cls] <= RANK[to]) k = i; }); return k + 1; })();
  ids.splice(at, 0, id); P.order = ids; return P;
}
/** One step up or down inside its class (the keyboard : ↑ ↓ on the grip). → plan */
export function nudgeMission(plan, list, id, step) {
  const me = list.find((p) => p.id === id); if (!me) return copy(plan);
  const same = list.filter((p) => p.cls === me.cls), i = same.indexOf(me), j = i + step; if (j < 0 || j >= same.length) return copy(plan);
  const before = step < 0 ? same[j].id : same[j + 1] ? same[j + 1].id : null;
  return moveMission(plan, list, id, me.cls, before || (step > 0 ? nextAfter(list, same[j]) : null));
}
const nextAfter = (list, p) => { const k = list.indexOf(p); return list[k + 1] ? list[k + 1].id : null; };
/** On or Off. → plan */
export function setOff(plan, id, off) { const P = copy(plan), s = new Set(P.off || []); if (off) s.add(id); else s.delete(id); P.off = [...s]; return P; }
/** The difficulty a person sets (1 to 5). → plan */
export function setLevel(plan, id, n) { const P = copy(plan); P.level = { ...(P.level || {}), [id]: Math.min(5, Math.max(1, Math.round(n))) }; return P; }
/** Every proposed difficulty confirmed as it is. → plan */
export function confirmLevels(plan, list) { let P = copy(plan); for (const p of list) if (!p.levelSure) P = setLevel(P, p.id, p.level); return P; }
/** Each class ordered from the easiest to the hardest — the design's priority. → plan */
export function sortByLevel(plan, list) { const P = copy(plan); P.order = [...list].sort((a, b) => RANK[a.cls] - RANK[b.cls] || a.level - b.level || list.indexOf(a) - list.indexOf(b)).map((p) => p.id); return P; }

/* ---------- the two base buttons of the HIL bench (JP, 29 novembre 2026 : « si on modifie une mission associée à charge ou décharge, on peut loader
   un nouveau profil, désactiver ou effacer l'autre et lier le bouton de l'interface de base charge ou décharge dans HIL pour qu'il soit facilement
   déclenché ») : the « Charge » and « Décharge » buttons of the bench each play ONE mission of their kind, linked here (`plan.bench`) ; unlinked, or
   the linked one gone, the profile of the project of that id, else the first of that kind the project keeps (On first), else the first mission of
   that kind. The link is part of the plan : one undoable step, never changed by the AI loop. What it follows : a default action bound to a button. */
export const BENCH_KEYS = [{ key: "charge", fr: "Charge", icon: "power" }, { key: "discharge", fr: "Décharge", icon: "bolt" }];      // the pictograms of the cards of the Missions
/** The mission each base button plays. list : the missions (applyPlan). → { charge: mission | null, discharge: mission | null, linked: { charge, discharge } (a person chose it) } */
export function benchLinks(list, plan = {}) {
  const out = { linked: {} }, B = plan.bench || {};
  for (const { key } of BENCH_KEYS) { const kind = (list || []).filter((m) => m.kind === key), own = kind.filter((m) => m.origin === "project"), set = kind.find((m) => m.id === B[key]);
    out[key] = set || own.find((m) => m.id === key) || own.find((m) => !m.off) || own[0] || kind.find((m) => !m.off) || kind[0] || null; out.linked[key] = !!set; }
  return out;
}
/** A mission linked to the base button of its kind. → plan */
export function linkBench(plan, key, id) { const P = copy(plan); P.bench = { ...(P.bench || {}), [key]: id }; return P; }
/** A mission removed from the project : its place, its switch, its difficulty, its class and its link go with it. → plan */
export function dropMission(plan, id) {
  const P = copy(plan); if (P.order) P.order = P.order.filter((x) => x !== id); if (P.off) P.off = P.off.filter((x) => x !== id);
  for (const k of ["level", "cls"]) if (P[k]) delete P[k][id]; if (P.bench) for (const k of Object.keys(P.bench)) if (P.bench[k] === id) delete P.bench[k];
  return P;
}
/** A new profile for a base button (JP : « loader un nouveau profil, désactiver ou effacer l'autre et lier le bouton ») : it enters the profiles of
    the project with the kind of the button, the button plays it, and the one it played before is kept On, set Off or removed (`was` : "on" | "off" | "drop" ;
    a mission written from the requirements is never removed : it goes Off). d : the software ; prev : the mission the button played. → { profiles, plan } */
export function replaceBench(d, key, profile, prev = null, was = "off") {
  const ids = new Set((d.profiles || []).map((p) => p.id)); let id = profile.id || key; for (let n = 2; ids.has(id); n++) id = `${profile.id || key}-${n}`;
  let profiles = [...(d.profiles || []), { ...profile, id, kind: key }], plan = linkBench(d.missionPlan || {}, key, id);
  if (prev && was === "drop" && ids.has(prev.id)) { profiles = profiles.filter((p) => p.id !== prev.id); plan = dropMission(plan, prev.id); }
  else if (prev && was !== "on") plan = setOff(plan, prev.id, true);
  return { profiles, plan, id };
}

/* ---------- the profile graph ---------- */
export const LANES = {
  i: { label: "Courant imposé", unit: "A", note: "+ décharge, − charge" },
  p: { label: "Puissance imposée", unit: "kW", note: "+ décharge, − charge" },
  t: { label: "Cell la plus chaude", unit: "°C", note: "chaleur du dehors" },
  v: { label: "Cell block tenu", unit: "V", note: "cell emulator" },
};
const ORDER = ["i", "p", "t", "v"];
/** What a mission imposes on the bench, lane by lane, as steps in time (s) ; C1 : 1 C in A ; amb : the ambient (°C). A current while the module is
    charged or discharged, a POWER (kW) while it is asked one (a mission by phases : the profile « Décharge » of use), never both at the same time ;
    a profile whose charger and vehicle follow the thermal ceiling (`tlim`) says it on its lane.
    → { end, lanes: [{ key, label, unit, note, pts: [[t, value | null]] }], marks: [{ t, title, cross }] } */
export function profileSeries(p, C1 = 36, amb = 25) {
  if (p && p.veh) return vehSeries(p);      // a vehicle's mission : the speed asked, the obstacle, the cell held
  const st = { mode: "rest", a: 0, push: 0, cMax: 2, power: 0, heatTo: 0, amb, cellHi: 0, cellLo: 0, tlim: 0 }, pts = { i: [], p: [], t: [], v: [] }, used = { i: false, p: false, t: false, v: false }, marks = [];
  const val = () => ({ i: st.mode === "discharge" ? st.a : st.mode === "charge" ? -(st.push || st.cMax * C1) : st.mode === "power" ? null : 0, p: st.mode === "power" ? st.power || 0 : st.mode === "rest" ? 0 : null, t: st.heatTo || st.amb, v: st.cellHi || st.cellLo || null });
  for (const e of p.events || []) { if (e.hidden) continue; const t = e.t / 1000, P = e.plant || {};
    Object.assign(st, P);
    if (P.mode || P.a !== undefined || P.push !== undefined || P.cMax !== undefined || P.power !== undefined) { if (st.mode === "power") used.p = true; else if (st.mode !== "rest" || P.a !== undefined || P.push !== undefined) used.i = true; }
    if (P.heatTo) used.t = true; if (P.cellHi || P.cellLo) used.v = true;
    const v = val(); for (const k of ORDER) pts[k].push([t, v[k]]);
    if (e.title) marks.push({ t, title: e.title, cross: !!e.cross || !!e.target, set: !!(e.set && Object.keys(e.set).length) }); }
  const end = (p.events || []).length ? p.events[p.events.length - 1].t / 1000 : 0, lim = (p.events || []).some((e) => e.plant && e.plant.tlim);
  /* a charge whose current the module decides (CC, then the slow CV) : the current the tool expects from the module alone (sw/sw_pack.js chargeCurve) */
  const X = p.expect && Array.isArray(p.expect.i) && p.expect.i.length ? p.expect : null; if (X) { pts.i = X.i.map(([t, a]) => [t, a]); used.i = true; }
  const note = (k) => (X && k === "i" ? { label: "Courant attendu", note: X.note || LANES.i.note } : lim && (k === "i" || k === "p") ? { note: `${LANES[k].note} · plafond thermique suivi` } : {});
  /* the phases of a mission by phases (sw/sw_phases.js) or of a charge (CHARGE_PHASES) : a name and a colour each, from their event to the next */
  const E = (p.events || []).filter((e) => !e.hidden), phases = [];
  E.forEach((e, k) => { if (!e.phase) return; const nx = E.slice(k + 1).find((x) => x.phase || x.plant); phases.push({ t0: e.t / 1000, t1: nx ? nx.t / 1000 : end, name: e.phase.name, color: e.phase.color }); });      // a phase ends where the next one starts, or where the module is driven otherwise
  return { end, marks, phases, lanes: ORDER.filter((k) => used[k]).map((k) => ({ key: k, ...LANES[k], ...note(k), pts: pts[k] })) };
}
/* a VEHICLE's mission (sw/sw_vehicle_missions.js) : what the bench imposes — the speed the onboard computer asks, the obstacle placed ahead (its distance
   when it is placed : the vehicle then closes on it), the cell the battery emulator holds */
export const VEH_LANES = { sp: { label: "Consigne de l'ordinateur de bord", unit: "m/s", note: "vitesse demandée" }, d: { label: "Obstacle posé devant", unit: "m", note: "sa distance à la pose" }, b: { label: "Élément tenu", unit: "V", note: "émulateur de batterie" } };
function vehSeries(p) {
  const st = { speed: 0, obstacle: 0, cellV: 0 }, pts = { sp: [], d: [], b: [] }, used = { sp: false, d: false, b: false }, marks = [];
  for (const e of p.events || []) { if (e.hidden) continue; const t = e.t / 1000, P = e.plant || {}; Object.assign(st, P);
    if (P.speed !== undefined) used.sp = true; if (P.obstacle) used.d = true; if (P.cellV) used.b = true;
    pts.sp.push([t, st.speed]); pts.d.push([t, st.obstacle || null]); pts.b.push([t, st.cellV || null]);
    if (e.title) marks.push({ t, title: e.title, cross: !!e.cross || !!e.target, set: false }); }
  const end = (p.events || []).length ? p.events[p.events.length - 1].t / 1000 : 0;
  return { end, marks, phases: [], lanes: ["sp", "d", "b"].filter((k) => used[k]).map((k) => ({ key: k, ...VEH_LANES[k], pts: pts[k] })) };
}
/* which lane draws a quantity of the bench */
const LANE_OF = { current: "i", current_abs: "i", temp_max: "t", vblock_max: "v", vblock_min: "v" }, VEH_LANE_OF = { speed: "sp", dist: "d", vcell: "b" };
/** The limits of the requirements a mission aims at, for its graph : one dashed line per value, tagged with the key, coloured by its verdict on
    this mission when the campaign gave one. C : the last campaign or null. → [{ lane, value, key, n, verdict }] */
export function tagLines(p, R, C = null) {
  const veh = !!(p && p.veh), keys = new Set(p.keys || []), aims = p.aims ? new Set(p.aims.map((a) => `${a.key}#${a.n}`)) : null, out = [], put = (x, sig, v) => { const lane = (veh ? VEH_LANE_OF : LANE_OF)[sig]; if (!lane || v === undefined) return; const row = C && C.rows.find((r) => r.key === x.key && r.n === x.n);
    out.push({ lane, value: v, key: x.key, n: x.n, verdict: row ? row.by[p.id] || "none" : null }); if (sig === "current_abs") out.push({ lane, value: -v, key: x.key, n: x.n, verdict: row ? row.by[p.id] || "none" : null }); };
  for (const x of oraclesOf(R, veh ? "vehicle" : "battery").filter((y) => (aims ? aims.has(`${y.key}#${y.n}`) : keys.has(y.key)))) { const o = x.o;      // the limits it aims at, else every limit of its requirements
    if (o.kind === "reaction") { for (const c of o.if) put(x, c.signal, c.value); }
    else { if (o.min !== undefined) put(x, o.signal, o.min); if (o.max !== undefined) put(x, o.signal, o.max); } }
  return out;
}
