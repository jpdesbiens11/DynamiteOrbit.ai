/* DynamiteOrbit.ai — the memory of a project read and written OUTSIDE the browser : how a conversation with Claude starts and ends (JP, 29
   novembre 2026 : « on loaderait cette mémoire avec un petit résumé exécutif comme un mini scrum en début de session… ça permettrait de repartir
   dans une nouvelle conversation… en retournant dans un projet facilement »). The project file comes from the person's Drive (the connector puts it
   on the disk) ; the memory is its section « memory » (core/memory.js).
   Tools only : node.

   node tools/memory.mjs brief <project.dwiz> [--seen ISO] [--svg card.svg] [--png card.png]
       the mini-scrum in text, and the card as an image (the same drawing as Orbit : core/memory_card.js) — --png needs Playwright.
   node tools/memory.mjs md <project.dwiz> [out.md]
       the memory in Markdown.
   node tools/memory.mjs lessons <project.dwiz> [--team <Expérience d'équipe.dwiz>] [--skills wire-harness,assembly]
       the lessons the project starts from (core/experience.js) : those to confirm, then the base, the team's and its own — or, with --skills, the
       block an AI instruction carries for those skills.
   node tools/memory.mjs add <their.project.dwiz> <out.dwiz> --entries <entries.mjs | entries.json> [--by Claude]
       their project, its memory merged with the entries (by id ; core/memory.js mergeMemory) — nothing else changes. Dropped next to theirs,
       it is read in Orbit by Historique › « Depuis Drive… » : the same product, so only its memory comes in, after a preview. */

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { fromDwiz, toDwiz } from "../web/js/core/dwiz.js";
import { scrumOf, scrumText, memoryMd, memoryOf, mergeMemory, tidyEntry, nextId, entryProblems } from "../web/js/core/memory.js";
import { scrumSvg } from "../web/js/core/memory_card.js";
import { FOOT_NOTE } from "../web/js/core/brand.js";
import { unconfirmed, LESSON_TO } from "../web/js/core/lesson_bits.js";
import { allLessons, experienceBlock, ORIGINS } from "../web/js/core/experience.js";
import { lessonsOf } from "../web/js/core/lessons.js";
import { parseExperience } from "../web/js/core/team_experience.js";

const arg = (name, argv) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : undefined; };
const load = (f) => { const d = fromDwiz(readFileSync(f, "utf8")); return Array.isArray(d) ? d[0] : d; };

/** Entries to add, read from a module (export default [...]) or a JSON file, each given the next free id after `list` and signed. → [entry] */
export async function readEntries(file, list = [], by = "Claude") {
  const raw = /\.json$/i.test(file) ? JSON.parse(readFileSync(file, "utf8")) : (await import(pathToFileURL(resolve(file)).href)).default;
  const out = [], all = [...list];
  for (const e of Array.isArray(raw) ? raw : raw.memory || []) {
    const bad = entryProblems(e); if (bad.length) throw new Error(`« ${e && e.title} » : ${bad.join(" ; ")}`);
    const lesson = e.lesson ? { lesson: { ...unconfirmed(e.lesson), from: "session" } } : {};      // a lesson of a session of Claude arrives proposed : a person confirms it (core/lessons.js)
    const x = tidyEntry({ ...e, ...lesson, id: e.id || nextId(all), at: e.at || new Date().toISOString(), by: e.by || by }); out.push(x); all.push(x);
  }
  return out;
}
/** A file of the team experience, read (core/team_experience.js). */
export const readTeam = (file) => parseExperience(readFileSync(file, "utf8"));
/** The lessons of a project, in lines : those to confirm, then what it starts from, by origin. o : { team } → [text] */
export function lessonLines(project, o = {}) {
  const todo = lessonsOf(project, { state: "proposed" }).filter((e) => !e.lesson.off), all = allLessons(project, { all: true, team: o.team || null });
  const by = (k) => all.filter((x) => x.origin === k), live = (l) => l.filter((x) => x.live).length;
  return [`Leçons      ${todo.length} à confirmer · ${Object.keys(ORIGINS).map((k) => `${ORIGINS[k].label.toLowerCase()} ${live(by(k))}${by(k).length > live(by(k)) ? ` (+${by(k).length - live(by(k))} Off)` : ""}`).join(" · ")}`,
    ...todo.slice(0, 6).map((e) => `  ? ${e.id} ${LESSON_TO[e.lesson.to].short} — ${e.lesson.now || e.title}`)];
}
/** Their project with its memory merged with entries. → { project, added, changed, renamed } */
export function withEntries(theirs, entries) {
  const project = JSON.parse(JSON.stringify(theirs)), m = mergeMemory(memoryOf(project), entries);
  project.memory = m.list; return { project, ...m };
}

async function main(argv) {
  const [cmd, a, b] = argv;
  if (cmd === "brief" && a) {
    const p = load(a), S = scrumOf(p, { seen: arg("seen", argv) || "" });
    console.log([...scrumText(S), ...lessonLines(p, { team: arg("team", argv) ? readTeam(arg("team", argv)) : null })].join("\n"));
    const svg = arg("svg", argv), png = arg("png", argv);
    if (svg) { writeFileSync(svg, scrumSvg(S)); console.log(`carte : ${svg}`); }
    if (png) {
      let pw = null; try { pw = await import("playwright"); } catch (e) { try { pw = (await import("node:module")).createRequire(import.meta.url)("playwright"); } catch (e2) { console.error("--png demande Playwright ; --svg écrit la même carte."); process.exit(2); } }      // require reads NODE_PATH, where a machine may keep it
      const browser = await (pw.chromium || pw.default.chromium).launch(), page = await browser.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 });
      await page.setContent(`<html><body style="margin:0;background:#fff"><img id="c" style="width:1180px" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(scrumSvg(S))}"></body></html>`);
      await page.waitForTimeout(150); await (await page.$("#c")).screenshot({ path: png }); await browser.close(); console.log(`carte : ${png}`);
    }
    return;
  }
  if (cmd === "lessons" && a) {
    const p = load(a), team = arg("team", argv) ? readTeam(arg("team", argv)) : null, skills = arg("skills", argv);
    if (skills) { console.log(experienceBlock(p, skills.split(","), { team })); return; }
    console.log(lessonLines(p, { team }).join("\n"));
    for (const x of allLessons(p, { all: true, team })) console.log(`${x.live ? " " : "-"} ${x.id.padEnd(10)} ${ORIGINS[x.origin].label.padEnd(10)} ${(x.domain || "—").padEnd(18)} ${LESSON_TO[x.to].short.padEnd(13)} ${x.now}`);
    return;
  }
  if (cmd === "md" && a) { const text = memoryMd(load(a), { foot: FOOT_NOTE }); if (b) { writeFileSync(b, text); console.log(b); } else console.log(text); return; }
  if (cmd === "add" && a && b && arg("entries", argv)) {
    const theirs = load(a), entries = await readEntries(arg("entries", argv), memoryOf(theirs), arg("by", argv) || "Claude"), r = withEntries(theirs, entries);
    writeFileSync(b, toDwiz(r.project));
    console.log(`${r.added.length} entrée(s) ajoutée(s), ${r.changed.length} modifiée(s)${r.renamed.length ? `, renumérotées : ${r.renamed.map(([x, y]) => `${x}→${y}`).join(", ")}` : ""} — ${b}`);
    return;
  }
  console.error("usage : node tools/memory.mjs brief <projet.dwiz> [--seen ISO] [--svg carte.svg] [--png carte.png]\n        node tools/memory.mjs md <projet.dwiz> [sortie.md]\n        node tools/memory.mjs lessons <projet.dwiz> [--team <fichier>] [--skills a,b]\n        node tools/memory.mjs add <le sien.project.dwiz> <sortie.dwiz> --entries <entrées.mjs|.json> [--by Claude]");
  process.exit(2);
}
if (import.meta.url === pathToFileURL(process.argv[1] || "").href) await main(process.argv.slice(2));
