/* DynamiteOrbit.ai — ALIGN the requirements of the customer and those of Orbit (JP, 28 novembre 2026 : « les requis complets de DynamiteAgile ne
   sont pas encore gelés, on peut les influencer selon nos findings, et même mettre les requirements d'Orbit (mec, HW, SW) directement à côté des
   requis initiaux du client, et s'assurer qu'ils s'alignent ASAP »).
   Two things, both waiting for a person's click — never applied alone :
   - PROPOSALS on a requirement of the customer : what the bench and the design have learnt, written as a new text for one of its columns —
     two requirements that disagree (a limit of service under the limit that opens the contactor), an acceptance the module cannot hold (more
     ampere-hours than it stores), and what the design of the project decided (`R.decided`, kept with its requirements). Applied, the line keeps its key, its
     text changes, « last_change » and « rationale » say why and when, and its reading by the machine is to be confirmed again.
   - ORBIT REQUIREMENTS, beside the customer's, in the SAME list (the columns of DynamiteAgile) : derived from a requirement of the customer
     (« derived_from »), source « DynamiteOrbit.ai », an id ORB-M / ORB-E / ORB-S-nnn until DynamiteAgile gives a key, a draft (« Received »). They
     come from the blocks of the software that read the module — each limit tied to the requirement whose reading has the same quantity and the
     same value, or said without one — and from the decisions of the design. They go back to DynamiteAgile in the same .csv.
   What was applied or set aside is kept (`R.align.done`) and not proposed again. Pure. */

import { keyOf, isNeed, maturityOf, DISCIPLINES } from "./reqs.js";        // fromSoftware (reqs.js) : what `from` below marks, read by the missions
import { oraclesFor, SIGNALS } from "./req_oracle.js";
import { packLimits } from "../sw/sw_pack.js";
import { monitorOf } from "../sw/sw_monitor.js";
import { modelOf } from "../sw/sw_pack_model.js";
import { liveWires, split } from "../sw/sw_design.js";
import { KINDS } from "../sw/sw_objects.js";

export const ORBIT = { stakeholder: "DynamiteOrbit.ai", source: "DynamiteOrbit.ai" };
const PREFIX = { mech: "M", elec: "E", sw: "S" };
/** A line Orbit wrote. */
export const isOrbit = (r) => !!r && (r.source === ORBIT.source || /^ORB-[MES]-\d{3}$/.test(r.external_id || ""));
const live = (R) => ((R && R.rows) || []).filter((r) => !isNeed(r) && maturityOf(r) !== "out");
const fr = (x, n = 2) => String(+(+x).toFixed(n)).replace(".", ",");
const doneOf = (R) => (R && R.align && R.align.done) || {};
/** What the design of the project decided, written for its requirements and kept with them : `R.decided` = { proposals: [{ key, field, was, to, title,
    why }], requirements: [{ disc, parents, title, category, crit, vm, statement, ac, why, from }] } — the project's own, never the platform's. */
export const decidedOf = (R) => ({ proposals: (R && R.decided && R.decided.proposals) || [], requirements: (R && R.decided && R.decided.requirements) || [] });

/* ---------- PROPOSALS on the customer's requirements ---------- */
/** What the bench and the design propose to change. R : the list ; design : the software (its module, for its capacity). → [{ id, key, field, kind,
    title, why, from, to }] — `to` null : the tool says the disagreement, a person writes the text. */
export function alignProposals(R, design = null) {
  if (!R) return [];
  const out = [], rows = live(R).filter((r) => !isOrbit(r)), byKey = new Map(rows.map((r) => [keyOf(r), r])), seen = new Set();
  const add = (p) => { const id = `${p.key}:${p.field}`; if (seen.has(id) || doneOf(R)[id]) return; seen.add(id); out.push({ id, ...p }); };
  /* what the design of the project decided, kept with its requirements (R.decided) */
  for (const c of decidedOf(R).proposals) { const r = byKey.get(c.key); if (r && String(r[c.field] || "").trim() === c.was) add({ key: c.key, field: c.field, kind: "design", title: c.title, why: c.why, from: r[c.field], to: c.to }); }
  /* two readings that disagree : a bound « at most a » on a quantity, and a reaction that opens the contactor only beyond b > a */
  const O = rows.map((r) => ({ r, list: oraclesFor(R, r).list }));
  for (const { r, list } of O) for (const b of list.filter((o) => o.kind === "bound" && o.max !== undefined)) for (const { r: q, list: L2 } of O) for (const x of L2) {
    if (q === r || x.kind !== "reaction" || !x.then || x.then.signal !== "contactor" || x.then.is !== 0) continue;
    const c = x.if.find((y) => y.signal === b.signal && y.op === ">" && y.value > b.max * 1.002); if (!c) continue;
    const S = SIGNALS[b.signal] || { fr: b.signal, unit: "" };
    add({ key: keyOf(r), field: "statement", kind: "conflict", title: `${keyOf(r)} et ${keyOf(q)} : deux limites pour ${S.fr}`, from: r.statement, to: null,
      why: `${keyOf(r)} veut ${S.fr} sous ${fr(b.max)} ${S.unit} en service ; ${keyOf(q)} n'ouvre le contactor qu'au-delà de ${fr(c.value)} ${S.unit}. Entre les deux, l'une dit « hors service », l'autre « contactor fermé » : écrire laquelle tient, et où.` });
  }
  /* an acceptance the module cannot hold : more ampere-hours than it stores */
  const cap = design && design.plant ? modelOf(design).v.capCell * modelOf(design).v.np : null;
  if (cap) for (const r of rows) for (const f of ["acceptance_criteria", "statement"]) {
    const m = /(\d+(?:[,.]\d+)?)\s*A\s+pendant\s+(\d+(?:[,.]\d+)?)\s*(h|min)\b/i.exec(r[f] || ""); if (!m) continue;
    const A = Number(m[1].replace(",", ".")), T = Number(m[2].replace(",", ".")) / (m[3].toLowerCase() === "h" ? 1 : 60); if (!(A * T > cap * 1.02)) continue;
    add({ key: keyOf(r), field: f, kind: "impossible", title: `${keyOf(r)} : ${fr(A, 0)} A pendant ${m[2]} ${m[3]} demandent ${fr(A * T, 0)} Ah`, from: r[f],
      to: r[f].replace(m[0], `${m[1]} A jusqu'à la fin de la décharge (≈ ${fr((cap / A) * 60, 0)} min pour ${fr(cap, 0)} Ah)`),
      why: `Le module stocke ${fr(cap, 0)} Ah (son modèle, au banc HIL) : ${fr(A, 0)} A le vident en ${fr((cap / A) * 60, 0)} min. L'essai tel qu'écrit ne peut pas se faire.` });
  }
  return out;
}
/** A proposal applied : the column takes the text, « last_change » and « rationale » say it, the reading by the machine is to confirm again. → R (a copy) */
export function applyProposal(R, p, text, when = new Date().toISOString()) {
  const N = JSON.parse(JSON.stringify(R)), r = N.rows.find((x) => keyOf(x) === p.key); if (!r) return N;
  const day = when.slice(0, 10);
  r[p.field] = text; r.last_change = `DynamiteOrbit.ai, ${day} : ${p.title}`; r.rationale = `${r.rationale ? `${r.rationale} — ` : ""}Orbit (${day}) : ${p.why}`;
  if (p.field === "statement" && N.oracles) delete N.oracles[p.key];
  N.align = { ...(N.align || {}), done: { ...doneOf(N), [p.id]: { how: "applied", when } } };
  return N;
}
/** A proposal set aside : not proposed again. → R (a copy) */
export function dismissProposal(R, id, when = new Date().toISOString()) { const N = JSON.parse(JSON.stringify(R)); N.align = { ...(N.align || {}), done: { ...doneOf(N), [id]: { how: "dismissed", when } } }; return N; }

/* ---------- ORBIT REQUIREMENTS ---------- */
const LIMIT_SIGNAL = { vmax: "vblock_max", vmin: "vblock_min", temp: "temp_max", current: "current_abs" };
const scale = (what) => (what === "temp" ? 10 : 1000);
/** The requirements of the customer a limit of the software answers : the same quantity, the same value (1 %), the same way. */
function parentsOfLimit(R, l) {
  const sig = LIMIT_SIGNAL[l.what], v = Math.abs(l.trip) / scale(l.what), near = (x) => Math.abs(Math.abs(x) - v) <= Math.max(0.01 * v, 0.002), keys = [];
  for (const r of live(R).filter((x) => !isOrbit(x))) for (const o of oraclesFor(R, r).list) {
    const hit = o.kind === "reaction" ? o.if.some((c) => c.signal === sig && near(c.value) && (l.what === "current" || (c.op === ">") === !!l.above))
      : o.kind === "bound" ? (l.above ? o.max !== undefined && sig === o.signal && near(o.max) : o.min !== undefined && sig === o.signal && near(o.min)) : false;
    if (hit && !keys.includes(keyOf(r))) keys.push(keyOf(r));
  }
  return keys;
}
/** What the blocks of the software that read the module ask of it, as requirements of the software, each tied to its requirement of the customer. */
function softwareCands(R, design) {
  if (!design || !design.plant) return [];
  const M = monitorOf(design), sev = Object.fromEntries(M.rows.map((x) => [x.id, x.sev])), W = liveWires(design), O = Object.fromEntries((design.objects || []).map((o) => [o.id, o]));
  return packLimits(design).map((l) => {
    const S = SIGNALS[LIMIT_SIGNAL[l.what]], v = Math.abs(l.trip) / scale(l.what), parents = parentsOfLimit(R, l), P = parents.map((k) => R.rows.find((x) => keyOf(x) === k)).filter(Boolean);
    const outs = W.filter((w) => split(w.from)[0] === l.id).map((w) => O[split(w.to)[0]]).filter((o) => o && KINDS[o.kind] && KINDS[o.kind].pin === "dout").map((o) => `« ${o.name} »`);
    const act = sev[l.id] === "red" ? "ouvrir le contactor et retenir le défaut jusqu'à un acquittement" : sev[l.id] === "yellow" ? "passer le module à l'état Derated tant que la condition tient" : outs.length ? `commander ${outs.join(", ")}` : "signaler la condition";
    /* said as a sentence : « la tension du cell block le plus haut », « le courant du module … en décharge » */
    const what = l.what === "current" ? "le courant du module" : `${/^(tension|température)/.test(S.fr) ? "la " : "le "}${S.fr}`, way = l.what === "current" ? (l.above ? " en décharge" : " en charge") : "";
    const how = l.what === "current" || l.above ? "dépasse" : "descend sous";
    return { disc: ["sw"], parents, title: `Logiciel : ${l.name}`, category: (P[0] && P[0].category) || "Functional", crit: (P[0] && P[0].criticality) || "B", vm: "T",
      statement: `Le logiciel du BMS doit ${act} quand ${what} ${how} ${fr(v)} ${S.unit}${way}${l.delay ? ` pendant plus de ${l.delay} ms` : ""}.`,
      ac: `Sur le banc HIL : ${what} porté${l.above || l.what === "current" ? " au-delà" : " en deçà"} de ${fr(v)} ${S.unit}${way} — ${act.replace(/^ouvrir le contactor/, "le contactor s'ouvre").replace(/^passer le module/, "le module passe").replace(/^commander/, "la commande de").replace(/^signaler/, "le signal de")} en moins de ${fr((l.delay + 1000) / 1000, 1)} s.`,
      why: parents.length ? `Le bloc « ${l.name} » du logiciel répond à ${parents.join(", ")} : même grandeur, même valeur.` : `Le bloc « ${l.name} » du logiciel ne répond à aucune exigence du client : à rattacher, ou à demander au client.`,
      from: `DynamiteOrbit.ai — logiciel, bloc ${l.id}`, orphan: !parents.length };
  });
}
/** The requirements Orbit proposes to put beside the customer's : from the software, and from the decisions of the design (`R.decided`). Each says
    whether it is already in the list (`inList`). → [candidate] */
export function orbitCandidates(R, design = null) {
  if (!R) return [];
  const have = new Set(R.rows.filter(isOrbit).map((r) => r.source_doc)), keys = new Set(R.rows.map(keyOf));
  const design0 = decidedOf(R).requirements.filter((c) => c.parents.every((k) => keys.has(k))).map((c) => ({ ...c, from: `DynamiteOrbit.ai — ${c.from}` }));
  return [...design0, ...softwareCands(R, design)].map((c) => ({ ...c, inList: have.has(c.from) }));
}
/** The next id of an Orbit requirement of a discipline : ORB-S-001… */
export function nextOrbitId(rows, disc) { const p = `ORB-${PREFIX[disc]}-`; let n = 0; for (const r of rows) { const m = new RegExp(`^${p}(\\d+)$`).exec(r.external_id || ""); if (m) n = Math.max(n, Number(m[1])); } return `${p}${String(n + 1).padStart(3, "0")}`; }
/** Candidates put in the list, as lines of DynamiteAgile beside the customer's. → R (a copy) */
export function addOrbit(R, cands, when = new Date().toISOString()) {
  const N = JSON.parse(JSON.stringify(R)), day = when.slice(0, 10), head = N.head && N.head.length ? N.head : [];
  for (const c of cands) { if (N.rows.some((r) => isOrbit(r) && r.source_doc === c.from)) continue;
    const id = nextOrbitId(N.rows, c.disc[0]), row = Object.fromEntries(head.map((h) => [h, ""])); N.alloc = N.alloc || {};
    Object.assign(row, { key: "", external_id: id, kind: "Requirement", stakeholder: ORBIT.stakeholder, derived_from: c.parents.join(", "), title: c.title, statement: c.statement, status: "Received",
      source: ORBIT.source, source_doc: c.from, category: c.category, lifecycle: "Operation (Use)", criticality: c.crit, verification_method: c.vm, acceptance_criteria: c.ac,
      allocation: DISCIPLINES.filter((d) => c.disc.includes(d.id)).map((d) => d.label).join(", "), rationale: c.why, received_at: day, last_change: `DynamiteOrbit.ai, ${day} : ajoutée à côté des exigences du client` });
    N.rows.push(row); N.alloc[id] = { mech: c.disc.includes("mech"), elec: c.disc.includes("elec"), sw: c.disc.includes("sw"), sure: true }; }
  return N;
}
/** Where the alignment stands : the proposals waiting, the Orbit requirements in the list and those still proposed, the blocks of the software no
    requirement of the customer asks for. */
export function alignState(R, design = null) {
  const P = alignProposals(R, design), C = orbitCandidates(R, design);
  return { proposals: P, candidates: C, waiting: C.filter((c) => !c.inList), inList: (R ? R.rows : []).filter(isOrbit), orphans: C.filter((c) => c.orphan), todo: P.length + C.filter((c) => !c.inList).length };
}
