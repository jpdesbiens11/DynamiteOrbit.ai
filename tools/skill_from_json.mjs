// Writes the data of a skill (web/js/skills/data/<id>.js) from the JSON of a research pass — the shape given to the researchers : skill, when,
// sources [{ id, title, by, url, date, how, note }], sections [{ id, title, rules: [{ id, text, why, level, src, at, check, ai }] }], review,
// deliverables, gaps. It checks what a skill must hold — ids unique and of the skill's prefix, levels known, every source cited exists, every
// « check » is a check the tool really has — and says what it fixed. After that, the .js file is the source : edit it there.
//   node tools/skill_from_json.mjs <research.json> [--date 2026-12-01]
// A French pass ({ skill, when, sections: { id: title }, rules: { id: [text, why, ai?] }, review, deliverables, gaps }) writes web/js/skills/fr/<id>.js
// instead, refused when a rule, a line or a number is missing.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HOW = new Set(["read", "page", "excerpt", "unread", "usual", "own", "tested"]), LV = new Set(["must", "should", "tip"]);
const q = (s) => JSON.stringify(String(s ?? ""));

/** The checks the tool has : PCBA, ERC and the DFx rule books. → Set of ids */
export async function toolChecks() {
  const ids = new Set(), web = path.join(root, "web/js");
  const { PCBA_RULES } = await import(path.join(web, "pcba/drc_rules.js")); Object.keys(PCBA_RULES).forEach((k) => ids.add(k));
  const { ERC_RULES } = await import(path.join(web, "pcba/erc.js")); ERC_RULES.forEach((r) => ids.add(r.id));
  try { const { RULEBOOK } = await import(path.join(web, "analysis/dfx_rules.js")); for (const b of RULEBOOK || []) for (const r of b.rules) ids.add(r.id); } catch (e) { /* the DfX books need a browser : leave them */ }
  return ids;
}

/** The text of the data file, and what was fixed. j : the research JSON ; meta : the catalogue line (prefix) */
export function dataFile(j, meta, checks, o = {}) {
  const notes = [], srcIds = new Set((j.sources || []).map((s) => s.id));
  if (!srcIds.has("practice")) { (j.sources = j.sources || []).push({ id: "practice", title: "Common industry practice (rule of thumb)", by: "—", url: "", date: "", how: "usual", note: "Written from general practice; the fab, vendor or datasheet prevails." }); srcIds.add("practice"); }
  const seen = new Set(), out = [];
  out.push(`/* DynamiteOrbit.ai — skill « ${j.skill} » : ${meta.title}.`, `   Industry best practice gathered on ${o.date || "2026-12-01"} from the sources below, each with how it was read (the words of core/methods.js) ;`,
    "   rules paraphrased, never copied ; numbers with where they come from. One rule per line ; edit here. House rules belong to the projects (project.skills), not here. */",
    "const S = (id, title, by, url, date, how, note) => ({ id, title, by, url, date, how, note });",
    "const R = (id, level, text, why, src, x = {}) => ({ id, level, text, why, src, ...x });",
    "export default {", `  when: ${q(j.when)},`, "  sources: [");
  for (const s of j.sources || []) { const how = HOW.has(s.how) ? s.how : (notes.push(`source ${s.id} : how « ${s.how} » → unread`), "unread"); out.push(`    S(${[s.id, s.title, s.by, s.url, s.date, how, s.note].map(q).join(", ")}),`); }
  out.push("  ],", "  sections: [");
  let n = 0;
  for (const sec of j.sections || []) {
    out.push(`    { id: ${q(sec.id)}, title: ${q(sec.title)}, rules: [`);
    for (const r of sec.rules || []) {
      let id = String(r.id || "");
      if (!new RegExp(`^${meta.prefix}-\\d+$`).test(id) || seen.has(id)) { const was = id; do { n++; id = `${meta.prefix}-${String(n).padStart(2, "0")}`; } while (seen.has(id)); notes.push(`rule ${was || "(no id)"} → ${id}`); }
      seen.add(id); n = Math.max(n, Number(id.split("-")[1]) || 0);
      const level = LV.has(r.level) ? r.level : (notes.push(`${id} : level « ${r.level} » → should`), "should");
      let src = (r.src || []).filter((x) => srcIds.has(x)); if (src.length !== (r.src || []).length) notes.push(`${id} : unknown sources dropped (${(r.src || []).filter((x) => !srcIds.has(x)).join(", ")})`); if (!src.length) src = ["practice"];
      const x = {}; if (r.at) x.at = r.at; if (r.check) { if (checks.has(r.check)) x.check = r.check; else notes.push(`${id} : check « ${r.check} » is not a check of the tool — dropped`); } if (r.ai) x.ai = r.ai;
      const extra = Object.keys(x).length ? `, { ${Object.entries(x).map(([k, v]) => `${k}: ${q(v)}`).join(", ")} }` : "";
      out.push(`      R(${q(id)}, ${q(level)}, ${q(r.text)}, ${q(r.why)}, ${JSON.stringify(src)}${extra}),`);
    }
    out.push("    ] },");
  }
  out.push("  ],");
  for (const k of ["review", "deliverables", "gaps"]) { out.push(`  ${k}: [`); for (const t of j[k] || []) out.push(`    ${q(t)},`); out.push("  ],"); }
  out.push("};", "");
  return { text: out.join("\n"), notes };
}

/** The numbers of a text, in order of value (a decimal comma read as a point) : a translation keeps them all. */
export const numbersOf = (t) => (String(t || "").match(/\d+(?:[.,]\d+)?/g) || []).map((x) => x.replace(",", ".")).sort().join(" ");
/** The French words of a skill (web/js/skills/fr/<id>.js) from a translation pass — { skill, when, sections: { id: title }, rules: { id: [text, why, ai?] },
    review, deliverables, gaps } — checked against the English : every rule, section and line, the same numbers in each rule. → { text, problems } */
export function frFile(j, en, o = {}) {
  const problems = [], rules = en.sections.flatMap((s) => s.rules), out = [];
  for (const s of en.sections) if (!(j.sections || {})[s.id]) problems.push(`section ${s.id} : no title`);
  for (const r of rules) { const t = (j.rules || {})[r.id]; if (!t || !t[0] || !t[1]) { problems.push(`${r.id} : missing`); continue; }
    if (numbersOf(r.text) !== numbersOf(t[0]) || numbersOf(r.why) !== numbersOf(t[1])) problems.push(`${r.id} : numbers differ`); }
  for (const k of ["review", "deliverables", "gaps"]) if ((j[k] || []).length !== (en[k] || []).length) problems.push(`${k} : ${(j[k] || []).length} lines for ${(en[k] || []).length}`);
  out.push(`/* DynamiteOrbit.ai — skill « ${j.skill} » en français, pour le LIRE (JP, 4 décembre 2026 : « les règles en français avec tous les termes techniques`,
    `   et les termes "skill" en anglais pour faciliter la revue ») — translated on ${o.date || "2026-12-04"} from skills/data/${j.skill}.js, the technical terms`,
    "   kept in English as the trade says them, the same numbers. The AI and the agents receive the English : a rule changed there is changed here. */",
    "export default {", `  when: ${q(j.when)},`, `  sections: { ${en.sections.map((s) => `${q(s.id)}: ${q((j.sections || {})[s.id] || s.title)}`).join(", ")} },`, "  rules: {");
  for (const r of rules) { const t = (j.rules || {})[r.id]; if (t) out.push(`    ${q(r.id)}: [${[t[0], t[1], ...(t[2] ? [t[2]] : [])].map(q).join(", ")}],`); }
  out.push("  },");
  for (const k of ["review", "deliverables", "gaps"]) { out.push(`  ${k}: [`); for (const t of j[k] || []) out.push(`    ${q(t)},`); out.push("  ],"); }
  out.push("};", "");
  return { text: out.join("\n"), problems };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = process.argv[2], at = process.argv.indexOf("--date"), date = at > 0 ? process.argv[at + 1] : "2026-12-01";
  if (!file) { console.error("node tools/skill_from_json.mjs <research.json> [--date YYYY-MM-DD]"); process.exit(1); }
  const j = JSON.parse(readFileSync(file, "utf8")), { skillMeta } = await import(path.join(root, "web/js/skills/catalog.js")), meta = skillMeta(j.skill);
  if (!meta) { console.error(`skill « ${j.skill} » is not in web/js/skills/catalog.js`); process.exit(1); }
  if (j.rules && !Array.isArray(j.rules)) {
    const en = (await import(path.join(root, "web/js/skills/data", `${j.skill}.js`))).default, { text, problems } = frFile(j, en, { date });
    if (problems.length) { console.error(problems.slice(0, 30).join("\n")); process.exit(1); }
    const out = path.join(root, "web/js/skills/fr", `${j.skill}.js`); writeFileSync(out, text); console.log(`${path.relative(root, out)} written — ${text.split("\n").length} lines`); process.exit(0);
  }
  const { text, notes } = dataFile(j, meta, await toolChecks(), { date });
  const out = path.join(root, "web/js/skills/data", `${j.skill}.js`); writeFileSync(out, text);
  console.log(`${path.relative(root, out)} written — ${text.split("\n").length} lines`); for (const x of notes) console.log(`  fixed: ${x}`);
}
