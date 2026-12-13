/* DynamiteOrbit.ai — a Skill and what a project adds to it (JP, 1er décembre 2026 : « voir et lire les règles que l'IA doit suivre pour bâtir les
   artéfacts… ajouter des règles… les bonifier et traduire notre expertise » ; « export/import or EDIT functions to manage the skill content » ;
   par menu : « Projet + fichier skill », « Anglais »).
   Two layers. The INDUSTRY rules come with the platform (skills/data/<id>.js) : each with its level (MUST · SHOULD · TIP), why, its sources and
   how each was read, and the automatic check of the tool that holds it, when there is one ; they are not rewritten in place. The HOUSE rules are
   the project's (project.skills[<id>] : own, off) : added, rewritten, copied (a copy is born Off), removed ; an industry rule is put Off, or
   BONIFIED — a house copy that replaces it, the industry rule kept, Off, and said so. Each change is one undoable step of the store.
   What leaves : the skill as an agent skill (SKILL.md, its references and rules.json — skillFiles), and the block an AI prompt carries
   (skillBrief) : the house rules first — they prevail —, then the industry rules that are On. What comes back : a SKILL.md, a rules.json or a
   .zip, read (readSkillText), previewed rule by rule (importPlan) and applied in one step (applyImport). Pure : no page. */

import { METHOD_HOW } from "./methods.js";
import { RULE_MOVES, SECTION_MOVES, plannedMeta } from "../skills/catalog.js";

export const LEVELS = {
  must: { label: "MUST", fr: "obligatoire", tip: "Une revue d'expert le relève, ou la fonction, la sécurité ou la fabrication en dépend", color: "#dc2626", icon: "warning" },
  should: { label: "SHOULD", fr: "bonne pratique", tip: "Une bonne pratique : un commentaire de revue si elle manque", color: "#d97706", icon: "info" },
  tip: { label: "TIP", fr: "conseil", tip: "Un conseil du métier", color: "#2563eb", icon: "sparkle" },
};
export const LEVEL_KEYS = Object.keys(LEVELS);
export const HOUSE_COLOR = "#7c3aed";
const today = (now) => (now || new Date()).toISOString().slice(0, 10);
const clean = (s, n) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const levelOf = (s) => { const k = String(s || "").toLowerCase(); return LEVELS[k] ? k : "should"; };

/* ---------- rules that moved to another skill ---------- */
/** Whether house layers still name rules or sections that moved (skills/catalog.js RULE_MOVES, SECTION_MOVES). */
export function hasMoves(skills, moves = RULE_MOVES, sections = SECTION_MOVES) {
  for (const [sid, L] of Object.entries(skills || {})) {
    if (((L && L.off) || []).some((x) => moves[x] && moves[x][0] !== sid)) return true;
    if (((L && L.own) || []).some((r) => (r.replaces && moves[r.replaces] && moves[r.replaces][0] !== sid) || (sections[`${sid}/${r.section}`] && sections[`${sid}/${r.section}`] !== sid))) return true;
  }
  return false;
}
/** The house layers of a project with the moved rules carried to their new skill (JP, 6 décembre 2026 : the skills by process — « les règles qui
    existent ne se perdent pas ») : a house rule that bonifies an old id now bonifies the new one, in the new skill, under a house id of its prefix
    (`was` keeps the old « skill/id ») ; an old id put Off is the new id put Off ; a house rule written in a section that left goes with it, in
    « House rules ». Nothing is dropped ; the result has no old id left, so it is the same when read again. → { skills, moved: [« skill/id → skill/id »] } */
export function migrateSkills(skills, moves = RULE_MOVES, sections = SECTION_MOVES) {
  const out = JSON.parse(JSON.stringify(skills || {})), moved = [];
  if (!hasMoves(skills, moves, sections)) return { skills: out, moved };
  const at = (sk) => { const L = (out[sk] = out[sk] || {}); L.own = L.own || []; L.off = L.off || []; return L; };
  const prefix = (sk, newId) => { const m = plannedMeta(sk); return m ? m.prefix : String(newId || "R-1").replace(/-\d+$/, ""); };
  for (const [sid, L] of Object.entries(skills || {})) {
    for (const r of (L && L.own) || []) {
      const m = r.replaces && moves[r.replaces], to = m ? m[0] : sections[`${sid}/${r.section}`];
      if (!to || to === sid) continue;
      const mine = at(sid), T = at(to), pre = prefix(to, m && m[1]), re = new RegExp(`^${pre}-H(\\d+)$`);
      mine.own = mine.own.filter((x) => x.id !== r.id);
      if (T.own.some((x) => x.text === r.text && (x.replaces || null) === (m ? m[1] : null))) continue;      // already there
      const n = T.own.reduce((k, x) => { const q = re.exec(x.id); return q ? Math.max(k, Number(q[1])) : k; }, 0);
      const c = { ...r, id: `${pre}-H${n + 1}`, was: r.was || `${sid}/${r.id}`, section: "house" };
      if (m) c.replaces = m[1];
      T.own.push(c); moved.push(`${sid}/${r.id} → ${to}/${c.id}`);
    }
    for (const x of (L && L.off) || []) {
      const m = moves[x]; if (!m || m[0] === sid) continue;
      const mine = at(sid), T = at(m[0]); mine.off = mine.off.filter((y) => y !== x);
      if (!T.off.includes(m[1])) T.off.push(m[1]); moved.push(`${sid}/${x} → ${m[0]}/${m[1]} (Off)`);
    }
  }
  for (const [sid, L] of Object.entries(out)) if (!L.own.length && !L.off.length) delete out[sid];
  return { skills: out, moved };
}
const current = (project) => { const S = project && project.skills; return S && hasMoves(S) ? migrateSkills(S).skills : S; };
/** The id of a rule today : an old id that moved → [skill, id] ; otherwise null. */
export const movedTo = (id, moves = RULE_MOVES) => moves[id] || null;

/* ---------- the house layer of a project ---------- */
/** What the project adds to a skill (the moved rules carried to their new skill). → { own: [rule], off: [industry rule id] } (empty when nothing) */
export const layerOf = (project, id) => { const S = current(project), L = S && S[id]; return { own: (L && L.own) || [], off: (L && L.off) || [] }; };
function layer(project, id) { if (project.skills && hasMoves(project.skills)) project.skills = migrateSkills(project.skills).skills; project.skills = project.skills || {}; const L = (project.skills[id] = project.skills[id] || {}); L.own = L.own || []; L.off = L.off || []; return L; }
function tidy(project, id) { const L = project.skills && project.skills[id]; if (L && !L.own.length && !L.off.length) delete project.skills[id]; if (project.skills && !Object.keys(project.skills).length) delete project.skills; }
/** The next id of a house rule : the prefix of the skill, then H and a number (« PCL-H3 »). */
export function nextHouseId(skill, project) {
  const re = new RegExp(`^${skill.prefix}-H(\\d+)$`), n = layerOf(project, skill.id).own.reduce((m, r) => { const x = re.exec(r.id); return x ? Math.max(m, Number(x[1])) : m; }, 0);
  return `${skill.prefix}-H${n + 1}`;
}
const allRules = (skill) => (skill.sections || []).flatMap((s) => s.rules.map((r) => ({ ...r, section: s.id })));
export const industryRule = (skill, id) => allRules(skill).find((r) => r.id === id) || null;

/** A house rule added. o : { section, level, text, why, by, now } → the rule */
export function addOwn(project, skill, o = {}) {
  const L = layer(project, skill.id), sec = (skill.sections || []).some((s) => s.id === o.section) ? o.section : "house";
  const r = { id: nextHouseId(skill, project), section: sec, level: levelOf(o.level), text: clean(o.text, 400), why: clean(o.why, 300), on: o.on !== false, by: clean(o.by, 60) || undefined, when: today(o.now) };
  if (o.replaces) r.replaces = o.replaces;
  if (o.after) { const i = L.own.findIndex((x) => x.id === o.after); L.own.splice(i < 0 ? L.own.length : i + 1, 0, r); } else L.own.push(r);
  return r;
}
/** An industry rule bonified : a house copy that replaces it (its words to rewrite), the industry rule kept and put Off. → the house rule */
export function bonify(project, skill, ruleId, o = {}) {
  const base = industryRule(skill, ruleId); if (!base) return null;
  const r = addOwn(project, skill, { section: base.section, level: o.level || base.level, text: o.text || base.text, why: o.why || base.why, by: o.by, now: o.now, replaces: ruleId });
  const L = layer(project, skill.id); if (!L.off.includes(ruleId)) L.off.push(ruleId);
  return r;
}
/** A house rule changed : text, why, level, section, on. → the rule, or null */
export function setOwn(project, skill, id, patch = {}) {
  const r = layer(project, skill.id).own.find((x) => x.id === id); if (!r) { tidy(project, skill.id); return null; }
  if (patch.text !== undefined) r.text = clean(patch.text, 400);
  if (patch.why !== undefined) r.why = clean(patch.why, 300);
  if (patch.level !== undefined) r.level = levelOf(patch.level);
  if (patch.section !== undefined) r.section = (skill.sections || []).some((s) => s.id === patch.section) ? patch.section : "house";
  if (patch.on !== undefined) r.on = !!patch.on;
  r.when = today(patch.now);
  return r;
}
/** A copy of a house rule, right after it, born Off — to compare two wordings. → the copy */
export function copyOwn(project, skill, id, o = {}) {
  const L = layer(project, skill.id), r = L.own.find((x) => x.id === id); if (!r) return null;
  const c = { ...r, id: nextHouseId(skill, project), on: false, when: today(o.now) }; delete c.replaces;
  L.own.splice(L.own.indexOf(r) + 1, 0, c); return c;
}
/** A house rule removed. The industry rule it replaced comes back On when no other house rule replaces it. → true when removed */
export function removeOwn(project, skill, id) {
  const L = layer(project, skill.id), r = L.own.find((x) => x.id === id); if (!r) { tidy(project, skill.id); return false; }
  L.own = L.own.filter((x) => x !== r);
  if (r.replaces && !L.own.some((x) => x.replaces === r.replaces)) L.off = L.off.filter((x) => x !== r.replaces);
  tidy(project, skill.id); return true;
}
/** An industry rule put On or Off for this project. */
export function setIndustry(project, skill, ruleId, on) {
  if (!industryRule(skill, ruleId)) return false;
  const L = layer(project, skill.id); L.off = on ? L.off.filter((x) => x !== ruleId) : [...new Set([...L.off, ruleId])];
  tidy(project, skill.id); return true;
}

/* ---------- the skill as the project reads it ---------- */
/** The rules of a skill, the house layer merged : each industry rule with its state, each house rule in its section, right after the rule it
    replaces ; house rules without a known section in « House rules », first. → { sections: [{ id, title, house, rules: [row] }], counts } */
export function skillView(skill, project) {
  const L = layerOf(project, skill.id), off = new Set(L.off), by = new Map(), house = [];
  for (const r0 of L.own) { const base = r0.replaces ? industryRule(skill, r0.replaces) : null, r = base ? { ...r0, section: base.section } : r0, row = { ...r, origin: "house", on: r.on !== false }; if (r.section && r.section !== "house" && (skill.sections || []).some((s) => s.id === r.section)) (by.get(r.section) || by.set(r.section, []).get(r.section)).push(row); else house.push(row); }
  const replacedBy = new Map(L.own.filter((r) => r.replaces).map((r) => [r.replaces, r.id]));
  const sections = [];
  if (house.length) sections.push({ id: "house", title: "House rules", house: true, rules: house });
  for (const s of skill.sections || []) {
    const mine = by.get(s.id) || [], rows = [];
    for (const r of s.rules) { rows.push({ ...r, section: s.id, origin: "industry", on: !off.has(r.id), replacedBy: replacedBy.get(r.id) || null }); rows.push(...mine.filter((m) => m.replaces === r.id)); }
    rows.push(...mine.filter((m) => !m.replaces || !s.rules.some((r) => r.id === m.replaces)));
    sections.push({ id: s.id, title: s.title, rules: rows });
  }
  const rows = sections.flatMap((s) => s.rules), on = rows.filter((r) => r.on);
  const counts = { rules: rows.length, on: on.length, must: on.filter((r) => r.level === "must").length, should: on.filter((r) => r.level === "should").length, tip: on.filter((r) => r.level === "tip").length,
    house: rows.filter((r) => r.origin === "house").length, off: rows.filter((r) => !r.on).length, checked: rows.filter((r) => r.check).length, sources: (skill.sources || []).length };
  return { sections, counts };
}
/** How many MUST rules of the industry the tool holds by a check of its own (JP, 6 décembre 2026, par menu : « L'essentiel + vérifications »).
    A MUST without a check says why in `nocheck`. → { must, checked, reasoned } */
export function mustChecks(skill) {
  const m = allRules(skill).filter((r) => r.level === "must");
  return { must: m.length, checked: m.filter((r) => r.check).length, reasoned: m.filter((r) => !r.check && r.nocheck).length };
}
/** The rules that go to an AI : the house rules On first (they prevail), then the industry rules On, section by section. */
export function activeRules(skill, project) {
  const v = skillView(skill, project), rows = v.sections.flatMap((s) => s.rules.map((r) => ({ ...r, sectionTitle: s.title }))).filter((r) => r.on);
  return [...rows.filter((r) => r.origin === "house"), ...rows.filter((r) => r.origin === "industry")];
}
/** How a source was read, in the words of the register of the sources (core/methods.js). */
export const howOf = (how) => { const k = { usual: "usual", read: "read", page: "page", excerpt: "excerpt", unread: "unread", own: "own", tested: "tested" }[how] || "none"; return { key: k, ...(METHOD_HOW[k] || METHOD_HOW.none) }; };
export const sourceOf = (skill, id) => (skill.sources || []).find((s) => s.id === id) || null;

/* ---------- what leaves ---------- */
export const agentName = (skill) => `orbit-${skill.id}`;
const tags = (r) => [LEVELS[r.level] ? LEVELS[r.level].label : "SHOULD", r.origin === "house" ? "house" : "", r.replaces ? `replaces ${r.replaces}` : ""].filter(Boolean).join(", ");
/** One rule, as one line of Markdown — the line readSkillText reads back. */
export function ruleLine(r) {
  const tail = [r.src && r.src.length ? `Sources: ${r.src.join(", ")}${r.at ? ` (${r.at})` : ""}` : "", r.check ? `Tool check: ${r.check}` : "", !r.check && r.nocheck ? `Not checked by the tool: ${r.nocheck}` : ""].filter(Boolean);
  return `- **${r.id}** [${tags(r)}] ${r.text}${r.why ? ` — Why: ${r.why}` : ""}${tail.length ? ` · ${tail.join(" · ")}` : ""}`;
}
/** The description an agent reads to decide when to load the skill (≤ 1024 characters, no angle brackets). */
export function agentDescription(skill) {
  const d = `${skill.title}. ${skill.when || ""} Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.`;
  return d.replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 1024);
}
/** The files of the skill as an agent skill : SKILL.md, references/sources.md, references/review.md and rules.json (what an import reads back).
    o : { project name, now, version } → [{ name, text }] (names under « orbit-<id>/ ») */
export function skillFiles(skill, project, o = {}) {
  const v = skillView(skill, project), c = v.counts, dir = agentName(skill), off = v.sections.flatMap((s) => s.rules).filter((r) => !r.on);
  const md = ["---", `name: ${dir}`, `description: ${agentDescription(skill)}`, "---", "", `# ${skill.title}`, "",
    `> DynamiteOrbit.ai skill \`${skill.id}\` — ${c.on} rules applied (${c.must} MUST, ${c.should} SHOULD, ${c.tip} TIP), ${c.house} house rule${c.house > 1 ? "s" : ""}, ${c.off} not applied. Exported ${today(o.now)}${o.project ? ` from the project « ${clean(o.project, 80)} »` : ""}${o.version ? ` (DynamiteOrbit.ai ${o.version})` : ""}.`, "",
    "## When to use", "", skill.when || "", "",
    "## How to apply", "",
    "1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.",
    "2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.",
    "3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.",
    "4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.",
    "5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.", "",
    "## Rules", ""];
  for (const s of v.sections) { const on = s.rules.filter((r) => r.on); if (!on.length) continue; md.push(`### ${s.title}`, "", ...on.map(ruleLine), ""); }
  if ((o.lessons || []).length) md.push("## Lessons learned", "", "What earlier projects learned in this trade (DynamiteOrbit.ai › Produit › Expérience : the base memory of the platform, the team's, this project's — confirmed by a person ; written in French, as the memory). Take them as house rules ; when one does not apply here, say why.", "",
    ...o.lessons.map((x) => `- **${x.id}** (${x.origin}${x.check ? `, already checked by the tool since ${x.check.split(" ")[0]}` : ""}) ${x.now}${x.context ? ` — *${x.context}*` : ""}${x.source ? ` Source : ${x.source}${x.how ? ` (${x.how})` : ""}` : ""}`), "");      // core/experience.js lessonsFor
  if (off.length) md.push("## Not applied in this project", "", "These rules are kept but not followed here (put Off, or replaced by a house rule):", "", ...off.map((r) => `- ${r.id}${r.replacedBy ? ` (replaced by ${r.replacedBy})` : ""}`), "");
  md.push("## More", "", "- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.", "- [references/sources.md](references/sources.md) — every source, how it was read.", "- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).", "");
  const src = ["# Sources", "", "How each source was read (the register of DynamiteOrbit.ai): `read` the document was opened and read · `page` only its presentation page · `excerpt` seen through a secondary page · `unread` cited by its designation · `usual` common practice.", "",
    ...(skill.sources || []).map((s) => `- **${s.id}** — ${s.title}${s.by && s.by !== "—" ? `, ${s.by}` : ""}${s.date ? `, ${s.date}` : ""}. *${s.how}*${s.note ? ` — ${s.note}` : ""}${s.url ? ` <${s.url}>` : ""}`), ""];
  const rev = ["# Review and deliverables", "", "## The review checklist", "", ...(skill.review || []).map((q) => `- [ ] ${q}`), "", "## Deliverables", "", ...(skill.deliverables || []).map((d) => `- ${d}`), "",
    "## What is not verified", "", ...((skill.gaps || []).length ? skill.gaps.map((g) => `- ${g}`) : ["- (nothing said)"]), ""];
  const L = layerOf(project, skill.id);
  const json = { format: "dynamiteorbit/skill@1", skill: skill.id, title: skill.title, exported: today(o.now), project: o.project ? clean(o.project, 80) : undefined,
    house: L.own, off: L.off, rules: v.sections.flatMap((s) => s.rules.map((r) => ({ id: r.id, section: s.id, level: r.level, origin: r.origin, on: r.on, text: r.text, why: r.why, src: r.src, at: r.at, check: r.check, nocheck: r.nocheck, replaces: r.replaces }))) };
  return [{ name: `${dir}/SKILL.md`, text: md.join("\n") }, { name: `${dir}/references/sources.md`, text: src.join("\n") }, { name: `${dir}/references/review.md`, text: rev.join("\n") }, { name: `${dir}/rules.json`, text: JSON.stringify(json, null, 1) }];
}
/** The whole skill in ONE Markdown file — to attach to a chat : SKILL.md, then the review and the sources. */
export function skillSingle(skill, project, o = {}) {
  const [md, src, rev] = skillFiles(skill, project, o);
  return [md.text.replace(/\n## More[\s\S]*$/, "").trimEnd(), "", "---", "", rev.text.replace(/^# /, "## ").replace(/\n## /g, "\n### ").trimEnd(), "", "---", "", src.text.replace(/^# /, "## ").trimEnd(), ""].join("\n");
}
/** The block an AI prompt carries : the house rules first, then the industry rules On, then the checklist. o : { max } (rules at most) → text */
export function skillBrief(skill, project, o = {}) {
  const rows = activeRules(skill, project), max = o.max || 400, shown = rows.slice(0, max), house = shown.filter((r) => r.origin === "house");
  const line = (r) => `- ${r.id} [${LEVELS[r.level].label}] ${r.text}`;
  return [`SKILL « ${skill.title} » (${agentName(skill)}) — les règles du métier que cet artéfact suit. Les règles maison l'emportent. Une règle MUST se tient, ou tu dis pourquoi elle ne peut pas l'être — jamais en silence ; cite l'id d'une règle quand un choix en découle.`,
    ...(house.length ? ["Règles maison (elles l'emportent) :", ...house.map(line)] : []),
    "Règles de l'industrie :", ...shown.filter((r) => r.origin === "industry").map(line),
    ...(rows.length > max ? [`(… et ${rows.length - max} autres, dans le skill exporté)`] : []),
    ...((skill.review || []).length ? ["Avant de rendre, passe la revue d'un expert : " + skill.review.slice(0, 12).join(" · ")] : [])].join("\n");
}

/* ---------- what comes back ---------- */
const RULE = /^\s*[-*]\s+(?:\[[ xX]\]\s+)?(?:\*\*([A-Z][A-Z0-9]*-H?\d+)\*\*\s*)?(?:\[([^\]]*)\]\s*)?(.+?)\s*$/;
/** One line of Markdown read as a rule. → { id?, level, house, replaces?, text, why } or null */
export function readRuleLine(line) {
  const m = RULE.exec(String(line || "")); if (!m) return null;
  const t = (m[2] || "").split(",").map((x) => x.trim()), lv = t.map((x) => x.toLowerCase()).find((x) => LEVELS[x]);
  const rep = t.map((x) => /^replaces\s+([A-Z][A-Z0-9]*-H?\d+)$/i.exec(x)).find(Boolean);
  let rest = m[3].split(/\s+·\s+(?:Sources|Tool check|Not checked by the tool):/)[0];
  const w = rest.split(/\s+—\s+Why:\s+/); rest = w[0];
  const text = clean(rest.replace(/^\*\*|\*\*$/g, ""), 400); if (!text) return null;
  return { id: m[1] || null, level: lv || "should", house: t.some((x) => /^house$/i.test(x)) || /-H\d+$/.test(m[1] || ""), replaces: rep ? rep[1] : null, text, why: clean(w[1] || "", 300), tagged: !!m[2] };
}
/** A file read : a rules.json (dynamiteorbit/skill@1), or a SKILL.md / single file — its rule lines, section by section, and the list of what is not applied.
    → { skill (id, when the file says it), rules: [{ id?, section?, sectionTitle?, level, house, replaces?, text, why, on }], off: [ids] } or { error } */
export function readSkillText(text) {
  const raw = String(text || "").replace(/^﻿/, "");
  try { const j = JSON.parse(raw); if (j && typeof j === "object" && (j.format === "dynamiteorbit/skill@1" || Array.isArray(j.house))) {
    const rules = [...(j.house || []).map((r) => ({ ...r, house: true, on: r.on !== false })), ...(j.rules || []).filter((r) => r.origin === "industry").map((r) => ({ ...r, house: false }))];
    return { skill: j.skill || null, rules, off: Array.isArray(j.off) ? j.off.filter((x) => typeof x === "string") : [], json: true }; } } catch (e) { /* not JSON : Markdown */ }
  const name = /^---\s*\n[\s\S]*?^name:\s*orbit-([a-z0-9-]+)\s*$/m.exec(raw), lines = raw.split(/\r?\n/), rules = [], off = [];
  let section = null, mode = "rules";
  for (const l of lines) {
    const h = /^(#{2,3})\s+(.*)$/.exec(l);
    if (h) { const t = h[2].trim(); if (/^not applied/i.test(t)) mode = "off"; else if (h[1] === "###" || /^house rules$/i.test(t)) { mode = "rules"; section = t; } else { mode = /^rules$/i.test(t) ? "rules" : "other"; section = /^rules$/i.test(t) ? null : section; } continue; }
    if (mode === "off") { const x = /^\s*[-*]\s+([A-Z][A-Z0-9]*-\d+)\b/.exec(l); if (x) off.push(x[1]); continue; }
    if (mode !== "rules" || !section) continue;
    const r = readRuleLine(l); if (r && (r.id || r.tagged || /^house rules$/i.test(section))) rules.push({ ...r, sectionTitle: section, on: true });
  }
  if (!rules.length && !off.length) return { error: "Aucune règle lue : le fichier doit être un SKILL.md exporté par DynamiteOrbit.ai (lignes « - **ID** [MUST] … »), une section « House rules » en lignes « - … », ou un rules.json." };
  return { skill: name ? name[1] : null, rules, off };
}
/** A file read before some of its rules moved : the ids that moved to this skill take their new id, and the file counts as this skill's when
    they are the only rules it brings here. */
function carryMoved(skill, got) {
  const to = (id) => { const m = id && RULE_MOVES[id]; return m && m[0] === skill.id ? m[1] : null; };
  const rules = (got.rules || []).map((r) => ({ ...r, id: to(r.id) || r.id, replaces: to(r.replaces) || r.replaces, movedHere: !!(to(r.id) || to(r.replaces)) }));
  const off = (got.off || []).map((x) => to(x) || x), here = rules.filter((r) => r.movedHere);
  if (got.skill && got.skill !== skill.id && (here.length || off.some((x, i) => x !== (got.off || [])[i]))) return { ...got, skill: skill.id, rules: here, off: off.filter((x, i) => x !== (got.off || [])[i]) };
  return { ...got, rules, off };
}
/** What an import would do, rule by rule. → { add: [rule], change: [{ id, before, after }], bonify: [{ of, rule }], off: [id], on: [id], same, left: [{ text, why }] } */
export function importPlan(skill, project, got) {
  const out = { add: [], change: [], bonify: [], off: [], on: [], same: 0, left: [] };
  if (!got || got.error) return out;
  got = carryMoved(skill, got);
  if (got.skill && got.skill !== skill.id) { out.left.push({ text: `Le fichier est le skill « ${got.skill} »`, why: `ouvrez le skill « ${got.skill} » pour l'importer` }); return out; }
  const L = layerOf(project, skill.id), mine = new Map(L.own.map((r) => [r.id, r])), secByTitle = new Map((skill.sections || []).map((s) => [s.title.toLowerCase(), s.id]));
  const sec = (r) => (r.section && (skill.sections || []).some((s) => s.id === r.section) ? r.section : secByTitle.get(String(r.sectionTitle || "").toLowerCase()) || "house");
  const seen = new Set();
  for (const r of got.rules || []) {
    const base = r.id ? industryRule(skill, r.id) : null;
    if (base && !r.house) {            // an industry rule : the same words, nothing to do ; other words, a bonification
      if (clean(r.text, 400) === clean(base.text, 400) && levelOf(r.level) === base.level) { if (r.on === false && !L.off.includes(base.id)) out.off.push(base.id); continue; }      // the industry rule as it ships : nothing to count
      if (L.own.some((x) => x.replaces === base.id && clean(x.text, 400) === clean(r.text, 400))) { out.same++; continue; }
      out.bonify.push({ of: base.id, rule: { section: base.section, level: levelOf(r.level), text: clean(r.text, 400), why: clean(r.why || base.why, 300) } }); continue;
    }
    if (r.id && !base && !/-H\d+$/.test(r.id) && !r.house) { out.left.push({ text: r.text, why: `${r.id} n'est pas une règle de ce skill` }); continue; }
    const rule = { section: sec(r), level: levelOf(r.level), text: clean(r.text, 400), why: clean(r.why, 300), on: r.on !== false, replaces: r.replaces && industryRule(skill, r.replaces) ? r.replaces : undefined };
    if (!rule.text) continue;
    const had = r.id ? mine.get(r.id) : null;
    if (had) { seen.add(had.id); const same = had.text === rule.text && (had.why || "") === rule.why && had.level === rule.level && (had.on !== false) === rule.on;
      if (same) out.same++; else out.change.push({ id: had.id, before: had, after: rule }); continue; }
    if ([...L.own, ...out.add].some((x) => x.text === rule.text)) { out.same++; continue; }
    out.add.push({ ...rule, from: r.id || null });
  }
  out.off = out.off.filter((id) => !out.add.some((a) => a.replaces === id));      // a rule replaced by a house rule that comes in goes Off with it, once
  for (const id of got.off || []) if (industryRule(skill, id) && !L.off.includes(id) && !out.off.includes(id) && !out.bonify.some((b) => b.of === id) && !out.add.some((a) => a.replaces === id)) out.off.push(id);      // a rule replaced by a house rule that comes in goes Off with it
  return out;
}
export const planCount = (p) => p.add.length + p.change.length + p.bonify.length + p.off.length + p.on.length;
/** Apply a plan — to be called inside ONE step of the store. o : { by, now } → { added, changed, bonified, off } */
export function applyImport(project, skill, plan, o = {}) {
  const done = { added: 0, changed: 0, bonified: 0, off: 0 };
  for (const c of plan.change) { setOwn(project, skill, c.id, { ...c.after, now: o.now }); done.changed++; }
  for (const a of plan.add) { addOwn(project, skill, { ...a, by: o.by, now: o.now }); if (a.replaces) setIndustry(project, skill, a.replaces, false); done.added++; }
  for (const b of plan.bonify) { bonify(project, skill, b.of, { ...b.rule, by: o.by, now: o.now }); done.bonified++; }
  for (const id of plan.off) { setIndustry(project, skill, id, false); done.off++; }
  for (const id of plan.on) setIndustry(project, skill, id, true);
  return done;
}

/* ---------- the guide of the screen ---------- */
/** What the Skills screen says about a skill and its house layer. → [{ level, text }] */
export function skillGuide(skill, project) {
  const out = [], L = layerOf(project, skill.id), v = skillView(skill, project);
  if (!project) return out;
  if (!L.own.length) out.push({ level: "tip", text: `Aucune règle maison pour « ${skill.fr || skill.title} » : ajoutez ce que l'expérience de l'équipe a appris, ou bonifiez une règle de l'industrie — l'IA la suivra en premier.` });
  for (const r of L.own) {
    if (!String(r.text || "").trim()) out.push({ level: "error", text: `${r.id} n'a pas de texte : écrivez-la ou retirez-la.` });
    else if (!String(r.why || "").trim()) out.push({ level: "todo", text: `${r.id} ne dit pas pourquoi : une règle sans raison se perd à la première exception — écrivez la panne ou le commentaire de revue qu'elle évite.` });
  }
  const bare = L.off.filter((id) => !L.own.some((r) => r.replaces === id));
  if (bare.length) out.push({ level: "warn", text: `${bare.length} règle${bare.length > 1 ? "s" : ""} de l'industrie à Off sans règle maison qui la remplace (${bare.slice(0, 6).join(", ")}${bare.length > 6 ? "…" : ""}) : l'IA ne la suit plus dans ce projet.` });
  const unread = (skill.sources || []).filter((s) => s.how === "unread" || s.how === "page").length;
  if (unread) out.push({ level: "tip", text: `${unread} source${unread > 1 ? "s" : ""} de ce skill n'${unread > 1 ? "ont" : "a"} pas été lue${unread > 1 ? "s" : ""} en entier (page de présentation ou désignation) : la règle qui s'y réfère est écrite d'après l'usage ou une source secondaire, et le dit.` });
  if (v.counts.checked) out.push({ level: "tip", text: `${v.counts.checked} règle${v.counts.checked > 1 ? "s sont tenues" : " est tenue"} par une vérification de l'outil (pastille « Vérifiée ») ; les autres sont des consignes pour l'IA et pour la revue humaine.` });
  return out;
}

/* ---------- two projects, one expertise ---------- */
/** The house layers of two projects merged (a teammate's file, a mirror, an iteration read from Drive) : a rule of theirs comes in — renumbered when
    its id is taken here by another rule —, a rule changed since stands by its date, what they put Off stays Off ; nothing is erased.
    mine, theirs : project.skills. → { skills, added: [ids], changed: [ids] } */
export function mergeSkills(mine, theirs) {
  const out = migrateSkills(mine).skills, added = [], changed = [];
  for (const [id, T] of Object.entries(migrateSkills(theirs).skills)) {
    const L = (out[id] = out[id] || { own: [], off: [] }); L.own = L.own || []; L.off = L.off || [];
    const next = (pre) => { const re = new RegExp(`^${pre}-H(\\d+)$`); return `${pre}-H${L.own.reduce((m, r) => { const x = re.exec(r.id); return x ? Math.max(m, Number(x[1])) : m; }, 0) + 1}`; };
    for (const t0 of (T && T.own) || []) {
      if (!t0 || !String(t0.text || "").trim()) continue;
      const t = JSON.parse(JSON.stringify(t0)), i = L.own.findIndex((r) => r.id === t.id);
      if (L.own.some((r, j) => j !== i && r.text === t.text)) continue;                    // already here, under another id
      if (i >= 0 && L.own[i].text === t.text) { if (String(t.when || "") > String(L.own[i].when || "") && JSON.stringify(t) !== JSON.stringify(L.own[i])) { L.own[i] = t; changed.push(`${id}/${t.id}`); } continue; }
      if (i >= 0) { const pre = String(t.id).replace(/-H\d+$/, "") || "R"; t.was = t.was || t.id; t.id = next(pre); }
      L.own.push(t); added.push(`${id}/${t.id}`);
    }
    for (const x of (T && T.off) || []) if (!L.off.includes(x)) { L.off.push(x); changed.push(`${id}/${x} Off`); }
    if (!L.own.length && !L.off.length) delete out[id];
  }
  return { skills: out, added, changed };
}
/** What the report of the project says of its skills : each house rule, and each industry rule put Off. → [[skill, rule, level, text, state]] */
export function skillRows(project) {
  const out = [];
  for (const [id, L] of Object.entries(current(project) || {})) {
    for (const r of (L && L.own) || []) out.push([id, r.id, (LEVELS[r.level] || LEVELS.should).label, `${r.text}${r.why ? ` — ${r.why}` : ""}`, `${r.on === false ? "Off" : "On"}${r.replaces ? ` · remplace ${r.replaces}` : ""}`]);
    for (const x of (L && L.off) || []) if (!((L.own || []).some((r) => r.replaces === x))) out.push([id, x, "", "Règle de l'industrie mise de côté dans ce projet", "Off"]);
  }
  return out;
}

/* ---------- to read in French ---------- */
/** The skill to READ in another language (fr : skills/fr/<id>.js — JP, 4 décembre 2026 : « les règles en français avec tous les termes
    techniques et les termes "skill" en anglais pour faciliter la revue ») : each rule, section, review line, deliverable and gap in its words,
    the English beside (`en`). What goes to an AI, to an agent and to an import stays the English skill : this copy is for the eyes.
    → a copy (lang « fr »), or the skill itself when there is nothing to put */
export function localize(skill, fr) {
  if (!skill || !fr || !fr.rules) return skill;
  const list = (mine, en) => (Array.isArray(mine) && mine.length === (en || []).length ? mine : en);
  return { ...skill, lang: "fr", en: skill, when: fr.when || skill.when,
    sections: (skill.sections || []).map((s) => ({ ...s, title: (fr.sections || {})[s.id] || s.title, enTitle: s.title,
      rules: s.rules.map((r) => { const t = fr.rules[r.id]; return t ? { ...r, text: t[0], why: t[1], ai: t[2] || r.ai, en: { text: r.text, why: r.why, ai: r.ai } } : r; }) })),
    review: list(fr.review, skill.review), deliverables: list(fr.deliverables, skill.deliverables), gaps: list(fr.gaps, skill.gaps) };
}
