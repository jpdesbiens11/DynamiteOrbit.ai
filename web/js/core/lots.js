/* DynamiteOrbit.ai — the WORK PACKAGES of a product (the step (4) of « Orchestrer un produit complet », JP, 6 décembre 2026 : « un tableau
   d'orchestration — des lots de travail (artéfacts, skills, tranche de l'ICD et des exigences, critères d'acceptation chiffrés, budgets masse /
   coût / puissance / thermique, responsable humain ou session Claude, état), chacun donnant la consigne d'une session 📐 DSG et revenant en
   branche de l'Historique ; une session 🔀 MIX intègre »).
   The usage followed : the WORK BREAKDOWN STRUCTURE of project management (the product cut into work packages, each with its scope, its owner,
   its acceptance criteria and its share of the budgets) shown as a KANBAN board (the columns of the lean flow : backlog, ready, doing, review,
   done). Repris de mémoire (registre des sources, « work-packages »).
   project.lots = { rows: [{ id (WP-01), title, goal?, owner: { kind: "human" | "claude", who }, state (LOT_STATES), artefacts: ["part:ID",
   "assembly:ID", "board:ID", "software:ID"], skills?: [id] (none : proposed from the artefacts), icd?: [ICD-…], reqs?: [key], accept?: [{ id,
   text, op, value, unit }], budgets?: { mass, cost, power, thermal }, branch?, checks?: { <check>: { by, at } }, off?, note?, uid? }],
   gates?: { <gate>: { by, at } } }. What a person ticks (the checks of the integration, the gates) is hers : an answer of an AI never ticks.
   Pure : no page, no store. */

import { skillsOfTarget, skillMeta } from "../skills/catalog.js";
import { ALWAYS } from "./skills_prompt.js";
import { BUDGETS, programOf, programState, programBlock, fmt } from "./program.js";
import { icdOf, icdState, ICD_KINDS } from "./icd.js";
import { branchNames, pointOf, sinceThen, changeCount } from "./history.js";
import { branchLessons } from "./lessons.js";

export const LOT_STATES = {
  backlog: { label: "Backlog", fr: "À faire", color: "#64748b", icon: "flag" },
  ready: { label: "Ready", fr: "Prêt : intrants complets", color: "#0891b2", icon: "check" },
  doing: { label: "Doing", fr: "En cours", color: "#2563eb", icon: "play" },
  review: { label: "Review", fr: "Revenu : à intégrer", color: "#a16207", icon: "branch" },
  done: { label: "Done", fr: "Intégré et revu", color: "#16a34a", icon: "star" },
};
export const OWNER_KINDS = { human: { fr: "Une personne", icon: "user" }, claude: { fr: "Une session Claude (📐 DSG)", icon: "sparkle" } };
export const ART_KINDS = { part: { fr: "Pièce", list: "parts", icon: "part", hash: "#/parts/" }, assembly: { fr: "Assemblage", list: "assemblies", icon: "assembly", hash: "#/assembly/" },
  board: { fr: "Carte", list: "boards", icon: "chip", hash: "#/pcba/" }, software: { fr: "Logiciel", list: "software", icon: "code", hash: "#/lreq/" } };
const OPS = ["≤", "≥", "=", "<", ">"];

const clone = (x) => JSON.parse(JSON.stringify(x));
const clean = (s, n = 400) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const num = (v) => { const n = typeof v === "number" ? v : parseFloat(String(v ?? "").replace(",", ".")); return Number.isFinite(n) ? n : null; };
const list = (v) => [...new Set((Array.isArray(v) ? v : String(v ?? "").split(/[,;\s]+/)).map((x) => clean(x, 120)).filter(Boolean))];
/** The work packages of a project, read with their defaults (nothing written). */
export function lotsOf(project) { const L = (project && project.lots) || {}; return { rows: Array.isArray(L.rows) ? L.rows : [], gates: (L.gates && typeof L.gates === "object" && L.gates) || {} }; }
function own(project) { const L = (project.lots = project.lots && typeof project.lots === "object" ? project.lots : {}); L.rows = Array.isArray(L.rows) ? L.rows : []; return L; }
const nextId = (rows) => `WP-${String(rows.reduce((m, r) => Math.max(m, Number(String(r.id).replace(/\D/g, "")) || 0), 0) + 1).padStart(2, "0")}`;
export const branchOf = (lot) => (lot && lot.branch) || `Lot ${lot && lot.id} — ${clean(lot && lot.title, 40)}`;

/** Add a work package. → the lot */
export function addLot(project, o = {}) {
  const L = own(project), r = { id: nextId(L.rows), title: clean(o.title, 120) || "Nouveau lot", state: LOT_STATES[o.state] ? o.state : "backlog", owner: { kind: o.owner && o.owner.kind === "claude" ? "claude" : "human", who: clean(o.owner && o.owner.who, 80) }, artefacts: list(o.artefacts) };
  if (o.goal) r.goal = clean(o.goal, 600);
  L.rows.push(r); return r;
}
/** Change a work package : its words, its owner, its state, its lists, its budgets. → the lot, or null */
export function setLot(project, id, patch = {}) {
  const r = own(project).rows.find((x) => x.id === id); if (!r) return null;
  for (const k of ["title", "goal", "note", "branch"]) if (patch[k] !== undefined) { const v = clean(patch[k], k === "title" ? 120 : 600); if (v || k === "title") r[k] = v || r[k]; else delete r[k]; }
  if (patch.state && LOT_STATES[patch.state]) r.state = patch.state;
  if (patch.owner) r.owner = { kind: patch.owner.kind === "claude" ? "claude" : "human", who: clean(patch.owner.who, 80) };
  for (const k of ["artefacts", "skills", "icd", "reqs"]) if (patch[k] !== undefined) { const l = list(patch[k]); if (l.length || k === "artefacts") r[k] = l; else delete r[k]; }
  if (patch.budgets !== undefined) { const b = {}; for (const B of BUDGETS) { const v = num((patch.budgets || {})[B.id]); if (v !== null) b[B.id] = v; } if (Object.keys(b).length) r.budgets = b; else delete r.budgets; }
  if (patch.accept !== undefined) { const a = (patch.accept || []).map((c, i) => ({ id: clean(c.id, 12) || `C${i + 1}`, text: clean(c.text, 300), ...(OPS.includes(c.op) ? { op: c.op } : {}), ...(num(c.value) !== null ? { value: num(c.value) } : {}), ...(c.unit ? { unit: clean(c.unit, 20) } : {}) })).filter((c) => c.text || c.value !== undefined); if (a.length) r.accept = a; else delete r.accept; }
  if (patch.off !== undefined) { if (patch.off) r.off = true; else delete r.off; }
  return r;
}
/** A copy, born Off, its ticks not copied. */
export function copyLot(project, id) { const L = own(project), r = L.rows.find((x) => x.id === id); if (!r) return null; const { uid, checks, branch, ...rest } = r, c = { ...clone(rest), id: nextId(L.rows), state: "backlog", off: true }; L.rows.splice(L.rows.indexOf(r) + 1, 0, c); return c; }
export function removeLot(project, id) { const L = own(project), n = L.rows.length; L.rows = L.rows.filter((x) => x.id !== id); return L.rows.length < n; }
/** A person ticks (or unticks) a check of a lot, or a gate of the programme. */
export function tickCheck(project, id, check, o = {}) { const r = own(project).rows.find((x) => x.id === id); if (!r) return null; r.checks = r.checks || {}; if (o.off) delete r.checks[check]; else r.checks[check] = { by: clean(o.by, 80), at: o.at || new Date().toISOString().slice(0, 10) }; if (!Object.keys(r.checks).length) delete r.checks; return r; }
export function tickGate(project, gate, o = {}) { const L = own(project); L.gates = L.gates || {}; if (o.off) delete L.gates[gate]; else L.gates[gate] = { by: clean(o.by, 80), at: o.at || new Date().toISOString().slice(0, 10) }; if (!Object.keys(L.gates).length) delete L.gates; return L; }

/* ---------- what a lot holds ---------- */
const artOf = (project, key) => { const [k, ...rest] = String(key).split(":"), id = rest.join(":"), K = ART_KINDS[k]; const x = K && ((project && project[K.list]) || []).find((y) => String(y.id) === id); return { kind: k, id, K, x }; };
/** The skills a lot follows : those it names, else those its artefacts follow (the skill of their process first), with requirements and co-design. → [id] */
export function lotSkillIds(project, lot) {
  if (lot && Array.isArray(lot.skills) && lot.skills.length) return lot.skills.filter((s) => skillMeta(s));
  const ids = (lot && lot.artefacts || []).flatMap((a) => { const { kind, id } = artOf(project, a); return skillsOfTarget(kind === "software" ? "sw:design" : `${kind}:${id}`, project); });
  return [...new Set([...ids, ...ALWAYS])].filter((s) => skillMeta(s));
}
/** What a lot ties to, and whether it holds. → [{ kind, key, ok, text }] */
export function lotLinks(project, lot) {
  const P = project || {}, out = [], reqs = (P.reqs && P.reqs.rows) || [], icd = icdOf(P).rows;
  for (const a of lot.artefacts || []) { const { K, x, id } = artOf(P, a); out.push({ kind: "artefact", key: a, ok: !!x, text: x ? `${K.fr} ${id} — ${x.name || ""}` : `${a} : artéfact absent du projet` }); }
  for (const s of lot.skills || []) out.push({ kind: "skill", key: s, ok: !!skillMeta(s), text: skillMeta(s) ? `Skill « ${skillMeta(s).fr} »` : `${s} : skill inconnu` });
  for (const i of lot.icd || []) { const r = icd.find((y) => y.id === i); out.push({ kind: "icd", key: i, ok: !!r, text: r ? `${i} — ${r.title}` : `${i} : ligne absente de l'ICD` }); }
  for (const k of lot.reqs || []) { const r = reqs.find((y) => (y.key || y.external_id) === k); out.push({ kind: "req", key: k, ok: !!r, text: r ? `${k} — ${r.title || r.statement || ""}`.slice(0, 120) : `${k} : exigence absente du projet` }); }
  return out;
}
/** What the live lots take of each budget. → { mass, cost, power, thermal } */
export function allocated(project) { const out = {}; for (const r of lotsOf(project).rows.filter((x) => !x.off)) for (const B of BUDGETS) { const v = r.budgets && r.budgets[B.id]; if (Number.isFinite(v)) out[B.id] = (out[B.id] || 0) + v; } return out; }

/** Whether a lot has what a session needs to start : the checks of « Ready ». → [{ id, ok, text }] */
export function readiness(project, lot) {
  return [
    { id: "artefacts", ok: !!(lot.artefacts || []).length, text: "ses artéfacts sont nommés", miss: "ses artéfacts" },
    { id: "owner", ok: !!(lot.owner && lot.owner.who), text: "son responsable est nommé", miss: "son responsable" },
    { id: "scope", ok: !!((lot.icd || []).length || (lot.reqs || []).length), text: "sa tranche de l'ICD ou des exigences est dite", miss: "sa tranche de l'ICD ou des exigences" },
    { id: "accept", ok: (lot.accept || []).some((c) => Number.isFinite(c.value)), text: "un critère d'acceptation au moins est chiffré", miss: "un critère d'acceptation chiffré" },
    { id: "links", ok: lotLinks(project, lot).every((l) => l.ok), text: "tout ce qu'il nomme existe", miss: "des liens qui tiennent" },
  ];
}

/** What to verify when the branch of a lot comes back (the integration, done by a 🔀 MIX session or a person) : each check with its screen. → [{ id, label, why, hash, done }] */
export function integrationChecks(project, lot) {
  const kinds = new Set((lot.artefacts || []).map((a) => String(a).split(":")[0])), out = [], C = lot.checks || {};
  const put = (id, label, why, hash) => out.push({ id, label, why, hash, done: C[id] || null });
  put("merge", "Fusion dans MAIN", `La branche « ${branchOf(lot)} » lue de Drive, comparée à MAIN et aux exigences, fusionnée (Historique).`, "#/history");
  put("disturb", "Ce que cela dérange", "Interfaces partagées, accouplements, jumeaux, révisions gelées : l'aperçu de la fusion les dit.", "#/eco");
  if (kinds.has("board") || kinds.has("assembly")) put("isolation", "Isolation", "Les distances entre potentiels, sur la carte seule et dans l'assemblage.", "#/creepage");
  if (kinds.has("board")) put("lab", "Table du labo", "Les cartes ensemble : connecteurs, câbles, alimentation du banc.", "#/bench");
  if (kinds.has("software")) put("hil", "Campagne HIL", "Toutes les missions rejouées sur le banc : aucune régression.", "#/swsim");
  if (kinds.has("part") || kinds.has("assembly") || kinds.has("board")) put("dfe", "DFE", "L'analyse du cycle de vie relue avec le produit changé.", "#/dfe");
  for (const s of lotSkillIds(project, lot)) put(`skill:${s}`, `Revue du skill « ${(skillMeta(s) || {}).fr || s} »`, "Ses règles MUST tenues ou dites, sa revue d'un expert faite.", `#/skills/${encodeURIComponent(s)}`);
  const LL = branchLessons(project, branchOf(lot));
  put("capitalize", "Capitaliser", `Ce que le lot a appris, rangé pour le prochain projet : chaque leçon relue, rangée (vérification de l'outil, règle maison, bibliothèque, ce projet seulement) et confirmée par une personne${LL.proposed.length || LL.confirmed.length ? ` — sur la branche : ${LL.confirmed.length} confirmée${LL.confirmed.length > 1 ? "s" : ""}, ${LL.proposed.length} proposée${LL.proposed.length > 1 ? "s" : ""}` : ""}.`, "#/experience");
  for (const c of lot.accept || []) put(`accept:${c.id}`, `Critère ${c.id}`, `${c.text}${Number.isFinite(c.value) ? ` ${c.op || "≤"} ${fmt(c.value)} ${c.unit || ""}` : ""}`.trim(), null);
  return out;
}

/* ---------- the session brief ---------- */
const day = (d) => String(d || new Date().toISOString()).slice(0, 10);
/** The title of the 📐 DSG session that carries a lot (CLAUDE.md : « <icône> <type> <MM-JJ> · <objet> · <sujet> »). */
const shortName = (n) => { const t = clean(n, 200).split(/ [—–-] /)[0]; return t.length <= 30 ? t : `${t.slice(0, 30).replace(/\s+\S*$/, "")}…`; };      // the title is read in a narrow column (CLAUDE.md : « le sujet reste court »)
export const sessionTitle = (project, lot, when) => `📐 DSG ${day(when).slice(5)} · ${shortName(project && project.name) || "Projet"} · ${lot.id} ${clean(lot.title, 50)}`;
/** The complete instruction of the session that does a lot. o : { skillsText (core/skills_prompt.js skillsBlock, the caller loads the skills),
    memory (core/memory.js aiBlock : the memory and what the project has read), when } → text (Markdown) */
/** Does the brief of a lot need a point first (v0.327.0, the dry run of lot WP-01 : the session left « vous êtes ici », which did not hold what
    was loaded since, and its iteration took it out) ? Yes when the project has no point, or changed since « vous êtes ici ». → boolean */
export function briefNeedsPoint(project) {
  const h = project && project.history, head = h && pointOf(h, h.head); if (!head) return true;
  return changeCount(sinceThen(project, head.id)) > 0;
}
export function lotBrief(project, id, o = {}) {
  const P = project || {}, lot = lotsOf(P).rows.find((x) => x.id === id); if (!lot) return "";
  const name = clean(P.name, 80) || "Projet", reqs = (P.reqs && P.reqs.rows) || [], icd = icdOf(P), S = icdState(P), progLimits = new Map(programOf(P).rows.filter((r) => !r.off && Number.isFinite(r.limit)).map((r) => [r.kind, r]));
  const L = [`# ${sessionTitle(P, lot, o.when)}`, "", `Tu es la session 📐 DSG qui fait le lot ${lot.id} « ${lot.title} » du produit « ${name} », dans DynamiteOrbit.ai. Le produit est découpé en lots ; d'autres sessions font les autres en parallèle. Tu ne touches QUE ce que ton lot nomme ; ce qui manque à la plateforme part en tâche 🛠 PF, tu ne le corriges pas.`, ""];
  if (lot.goal) L.push("## Le but", "", lot.goal, "");
  L.push("## Tes artéfacts", "", ...(lot.artefacts || []).map((a) => { const { K, x, id: i } = artOf(P, a); return `- ${a}${x ? ` — ${K.fr} « ${x.name || i} »` : " (à créer)"}`; }), "");
  const myIcd = icd.rows.filter((r) => (lot.icd || []).includes(r.id));
  if (myIcd.length) L.push(`## Ta tranche de l'ICD (rév. ${S.rev}, ${S.state === "frozen" ? "gelée" : "en travail"}${icd.oem ? `, avec ${icd.oem}` : ""})`, "", ...myIcd.map((r) => `- ${r.id} ${(ICD_KINDS[r.kind] || {}).label || r.kind} — ${r.title} : ${r.value}${r.unit ? ` ${r.unit}` : ""}${r.sure ? "" : " [EXEMPLE, à confirmer]"} — source : ${r.source || "à dire"}`), "");
  const myReqs = reqs.filter((r) => (lot.reqs || []).includes(r.key || r.external_id));
  if (myReqs.length) L.push("## Tes exigences", "", ...myReqs.map((r) => `- ${r.key || r.external_id} — ${clean(r.statement || r.title, 300)}${r.verification_method ? ` (preuve : ${r.verification_method})` : ""}`), "");
  if ((lot.accept || []).length) L.push("## Tes critères d'acceptation — chacun se montre, avec sa mesure", "", ...lot.accept.map((c) => `- ${c.id} — ${c.text}${Number.isFinite(c.value) ? ` : ${c.op || "≤"} ${fmt(c.value)} ${c.unit || ""}` : ""}`), "");
  const bud = BUDGETS.filter((B) => lot.budgets && Number.isFinite(lot.budgets[B.id]));
  if (bud.length) L.push("## Ta part des budgets", "", ...bud.map((B) => { const r = progLimits.get(B.kind); return `- ${B.label} : ${fmt(lot.budgets[B.id])} ${(r && r.unit) || B.unit}${r ? ` (sur ${fmt(r.limit)} pour le produit, ${r.id})` : ""}`; }), "");
  const pb = programBlock(P); if (pb) L.push(pb);
  if (o.skillsText) L.push(o.skillsText, ""); else L.push("## Les règles du métier", "", `Ce lot suit les skills ${lotSkillIds(P, lot).map((s) => `\`orbit-${s}\``).join(", ")} : charge-les (\`.claude/skills/\`) avant de concevoir.`, "");
  if (o.memory) L.push("## La mémoire et les sources du projet", "", o.memory, "");
  L.push("## Comment rendre le travail", "",
    `1. Lis le projet dans le Drive de son propriétaire (« DynamiteOrbit.ai › ${name} », le \`${name}.project.dwiz\`) ; jamais dans le dépôt public de la plateforme, qui ne porte aucun projet.`,
    `2. Itère avec \`node tools/mate.mjs <le sien> <le tien> --script <itération.mjs> --label "${lot.id} — …" --note "…" --branch "${branchOf(lot)}"\` : ta branche part de son « vous êtes ici »${o.point ? ` — le point ${o.point.id} « ${o.point.label} », posé quand cette consigne est partie : il tient tout le produit` : ""}. S'il a changé le produit depuis sans poser de point, l'outil le garde d'abord par un point « Avant l'itération » et ta branche en part : rien de son travail n'est retiré. Ne passe \`--from\` que pour partir exprès d'un point plus ancien.`,
    `3. Dépose le fichier dans le même dossier, nommé \`${name} — Claude — AAAA-MM-JJ itération n.dwiz\` ; écris tes entrées de mémoire (décidé, écarté, mis de côté, questions) avec \`--memory\`, leur fichier daté (\`export const when = "…"\`, ou \`--when\`) : rejouée, l'itération redonne les mêmes entrées ; une entrée qui en ferme une la nomme par son numéro, son genre et son titre. Ce qui vaut au-delà de ce projet porte une leçon (\`lesson\` : où elle se range — check, skill, library, project —, son domaine, contexte, ce qui est arrivé, ce qu'on fait maintenant), écrite sans aucune donnée du projet quand elle va ailleurs : elle arrive « proposée », une personne la confirme à « Capitaliser ».`,
    `4. Dis, critère par critère, ce qui est tenu et la mesure qui le montre ; ce qui ne l'est pas, et pourquoi. Le propriétaire lit ta branche par « Depuis Drive… » de l'Historique, puis l'intégration vérifie :`, "",
    ...integrationChecks(P, lot).map((c) => `   - ${c.label} — ${c.why}`), "");
  return L.join("\n");
}

/* ---------- the lean gates and the measures ---------- */
/** The lean gates of the programme, in order : read from the project where the tool can, ticked by a person otherwise. → [{ id, label, ok, how, tick }] */
export function milestones(project) {
  const P = project || {}, G = lotsOf(P).gates, live = lotsOf(P).rows.filter((r) => !r.off), al = allocated(P), lim = programOf(P).rows.filter((r) => !r.off && Number.isFinite(r.limit));
  const reqsN = ((P.reqs && P.reqs.rows) || []).length, icdF = icdOf(P).revisions.length && icdState(P).state === "frozen";
  const overB = lim.filter((r) => { const B = BUDGETS.find((b) => b.kind === r.kind); return B && (al[B.id] || 0) > r.limit + 1e-9; });
  const g = (id, label, auto, how) => ({ id, label, ok: auto === null ? !!G[id] : auto, how, tick: auto === null ? G[id] || null : null });
  return [
    g("frozen", "Exigences et ICD gelés", !!(reqsN && icdF), reqsN ? (icdF ? `${reqsN} exigences ; ICD gelée en rév. ${icdState(P).rev}` : "l'ICD n'est pas gelée") : "aucune exigence"),
    g("budgets", "Architecture et budgets", programState(P).state === "frozen" && live.length > 0 && !overB.length, `${live.length} lot${live.length > 1 ? "s" : ""} ; cadre ${programState(P).state === "frozen" ? "gelé" : "pas gelé"}${overB.length ? ` ; budget dépassé par les lots : ${overB.map((r) => r.id).join(", ")}` : ""}`),
    g("lots", "Chaque lot vérifié et revu", live.length > 0 && live.every((r) => r.state === "done"), `${live.filter((r) => r.state === "done").length} / ${live.length} intégrés et revus`),
    g("samples", "Échantillons commandés", null, "à cocher par une personne : la commande passée"),
    g("bench", "Labo et HIL réels", null, "à cocher par une personne : les relevés du vrai banc"),
    g("oem", "Revue de l'OEM", null, "à cocher par une personne : la décision de l'OEM"),
  ];
}
/** The measures of the programme that the tool can read. o : { skills (loaded skills : the share of MUST the tool checks) } → [{ id, label, value, of, text }] */
export function measures(project, o = {}) {
  const P = project || {}, rows = (P.reqs && P.reqs.rows) || [], byTest = rows.filter((r) => /T/i.test(String(r.verification_method || ""))), oracles = (P.reqs && P.reqs.oracles) || {};
  const out = [{ id: "oracles", label: "Exigences lues par la machine", value: byTest.filter((r) => oracles[r.key || r.external_id]).length, of: byTest.length, text: "exigences prouvées par essai dont un oracle est confirmé" }];
  const names = P.history ? branchNames(P.history) : new Map(), pts = ((P.history && P.history.points) || []);
  for (const r of lotsOf(P).rows.filter((x) => !x.off)) { const n = pts.filter((p) => names.get(p.id) === branchOf(r)).length; out.push({ id: `iter:${r.id}`, label: `Itérations — ${r.id}`, value: n, of: null, text: `points sur la branche « ${branchOf(r)} »` }); }
  if (o.skills) { const m = o.skills.reduce((a, k) => { const c = o.mustOf ? o.mustOf(k) : { must: 0, checked: 0 }; return { must: a.must + c.must, checked: a.checked + c.checked }; }, { must: 0, checked: 0 }); out.push({ id: "must", label: "MUST tenus par l'outil", value: m.checked, of: m.must, text: "règles MUST des skills des lots que l'outil vérifie lui-même" }); }
  return out;
}

/** What the guide says of the work packages. → [{ level, text, id? }] */
export function lotsGuide(project) {
  const L = lotsOf(project), live = L.rows.filter((r) => !r.off), out = [];
  if (!L.rows.length) return [{ level: "tip", text: "Aucun lot : découpez le produit en lots — chacun ses artéfacts, sa tranche de l'ICD et des exigences, ses critères chiffrés, sa part des budgets, son responsable — et chacun donne la consigne d'une session." }];
  for (const r of live) {
    for (const l of lotLinks(project, r)) if (!l.ok) out.push({ level: "error", id: r.id, text: `${r.id} : ${l.text}.` });
    const R = readiness(project, r).filter((x) => !x.ok && x.id !== "links");
    if (r.state !== "backlog" && R.length) out.push({ level: "todo", id: r.id, text: `${r.id} « ${r.title} » est « ${LOT_STATES[r.state].fr} » sans ${R.map((x) => x.miss).join(", ")}.` });
    if (r.state === "done") { const open = integrationChecks(project, r).filter((c) => !c.done); if (open.length) out.push({ level: "warn", id: r.id, text: `${r.id} est « Intégré » avec ${open.length} vérification${open.length > 1 ? "s" : ""} de l'intégration non cochée${open.length > 1 ? "s" : ""} : ${open.slice(0, 3).map((c) => c.label).join(", ")}.` }); }
  }
  const al = allocated(project);
  for (const r of programOf(project).rows.filter((x) => !x.off && Number.isFinite(x.limit))) { const B = BUDGETS.find((b) => b.kind === r.kind); if (B && (al[B.id] || 0) > r.limit + 1e-9) out.push({ level: "error", text: `${B.label} : les lots se partagent ${fmt(al[B.id])} ${r.unit || B.unit}, plus que les ${fmt(r.limit)} du cadre (${r.id}).` }); }
  return out;
}
/** The lines of the report : [[lot, titre, état, responsable, artéfacts, critères, budgets]] */
export function lotRows(project) {
  return lotsOf(project).rows.map((r) => [r.id, r.title, r.off ? "Off" : LOT_STATES[r.state].fr, `${r.owner && r.owner.kind === "claude" ? "Claude" : "Personne"}${r.owner && r.owner.who ? ` — ${r.owner.who}` : ""}`,
    (r.artefacts || []).join(", ") || "—", (r.accept || []).map((c) => `${c.id} ${c.op || ""} ${Number.isFinite(c.value) ? fmt(c.value) : ""} ${c.unit || ""}`.replace(/\s+/g, " ").trim()).join(" ; ") || "—",
    BUDGETS.filter((B) => r.budgets && Number.isFinite(r.budgets[B.id])).map((B) => `${B.id} ${fmt(r.budgets[B.id])}`).join(", ") || "—"]);
}

/* ---------- the AI round trip (core/ai_more.js) ---------- */
export function lotsDoc(project) { return { dw: "lots/1", id: "lots", rows: clone(lotsOf(project).rows) }; }
export function lotsCheck(project, d) {
  const out = [], ids = new Set();
  if (!d || !Array.isArray(d.rows)) return [{ severity: "block", text: "Les lots portent leurs lignes dans « rows »." }];
  for (const r of d.rows) {
    if (!r || !r.id) { out.push({ severity: "block", text: "Un lot sans « id »." }); continue; } if (ids.has(r.id)) out.push({ severity: "block", text: `${r.id} est donné deux fois.` }); ids.add(r.id);
    if (r.state && !LOT_STATES[r.state]) out.push({ severity: "block", text: `${r.id} : état « ${r.state} » inconnu (${Object.keys(LOT_STATES).join(", ")}).` });
    if (r.checks) out.push({ severity: "warn", text: `${r.id} : une réponse d'IA ne coche pas une vérification de l'intégration — les coches restent celles d'une personne.` });
  }
  return out;
}
/** Write an answer : the lots as it gives them ; what a person ticked stays hers, the gates too. */
export function lotsApply(project, d) {
  const L = own(project), was = new Map(L.rows.map((r) => [r.id, r]));
  L.rows = d.rows.filter((r) => r && r.id).map((r) => { const { checks, ...rest } = clone(r), w = was.get(r.id); return { ...rest, state: LOT_STATES[rest.state] ? rest.state : "backlog", ...(w && w.checks ? { checks: w.checks } : {}) }; });
  return L;
}
export const LOTS_HELP = [
  "Les lots de travail : une ligne par lot — title, goal, owner { kind: human | claude, who }, state (backlog, ready, doing, review, done), artefacts (part:ID, assembly:ID, board:ID, software:ID), skills, icd (ids de l'ICD), reqs (clés), accept ([{ id, text, op, value, unit }] : des critères CHIFFRÉS), budgets { mass, cost, power, thermal } pris dans le cadre de programme.",
  "Garde les id (WP-01…) et les uid. Les coches de l'intégration (checks) et les jalons sont ceux d'une personne : ne les écris pas. La somme des budgets des lots ne dépasse pas celui du cadre.",
];
