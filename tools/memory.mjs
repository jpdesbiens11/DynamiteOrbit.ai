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
   node tools/memory.mjs add <their.project.dwiz> <out.dwiz> --entries <entries.mjs | entries.json> [--by Claude] [--when ISO]
       their project, its memory merged with the entries (by id ; core/memory.js mergeMemory) — nothing else changes. Dropped next to theirs,
       it is read in Orbit by Historique › « Depuis Drive… » : the same product, so only its memory comes in, after a preview.
       An entry without its time takes the file's `when` (export const when = "…", or { when, memory: […] }), else --when, else this run — and
       the tool says so : a replay must give the same time, or its entries are other entries. An entry that names an entry by its id (the same
       kind and title) changes it : a closure closes it ; what does not match is said (readEntriesWith). */

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { fromDwiz, toDwiz } from "../web/js/core/dwiz.js";
import { scrumOf, scrumText, memoryMd, memoryOf, mergeMemory, tidyEntry, nextId, entryProblems, touched } from "../web/js/core/memory.js";
import { scrumSvg } from "../web/js/core/memory_card.js";
import { FOOT_NOTE } from "../web/js/core/brand.js";
import { unconfirmed, tidyLesson, LESSON_TO } from "../web/js/core/lesson_bits.js";
import { allLessons, experienceBlock, ORIGINS } from "../web/js/core/experience.js";
import { lessonsOf } from "../web/js/core/lessons.js";
import { parseExperience } from "../web/js/core/team_experience.js";

const arg = (name, argv) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : undefined; };
const load = (f) => { const d = fromDwiz(readFileSync(f, "utf8")); return Array.isArray(d) ? d[0] : d; };

const isDate = (s) => typeof s === "string" && s.trim() !== "" && Number.isFinite(Date.parse(s));
/** An entries file : a module (export default [...] or { when, memory }, and maybe export const when) or a JSON file ([...] or { when, memory }).
    when : the time of its entries that do not say theirs, read in the file. → { rows, when } */
export async function loadEntries(file) {
  const mod = /\.json$/i.test(file) ? { default: JSON.parse(readFileSync(file, "utf8")) } : await import(pathToFileURL(resolve(file)).href), raw = mod.default;
  const when = (raw && !Array.isArray(raw) && raw.when) || mod.when;
  if (when !== undefined && !isDate(when)) throw new Error(`« when » du fichier d'entrées : une date ISO (2026-12-06T14:00:00Z), pas « ${when} »`);
  return { rows: Array.isArray(raw) ? raw : (raw && raw.memory) || [], when: when || "" };
}
/** Entries to add to the memory `list`, read from a file (loadEntries), signed, and dated so that a REPLAY gives them the same time (v0.346.0 :
    the 🔀 MIX replays the iterations of a 📐 DSG session on the owner's file ; dated at each run, a closure by id became a copy). An entry that does
    not say its time takes the file's `when`, else o.when (the point the iteration poses : tools/mate.mjs --when), else this run — said in `notes`.
    A new entry takes the next free id. An entry that names an entry of `list` — its id with the same date, or with the same kind and title, as
    replayed — is an EDIT of it (a closure included) : the fields it gives, over the entry as it is ; its id, date and author stay ; dated `edited`
    when it changes something. An entry that names an id of `list` that is another entry, or a closure of an id `list` does not have, is said.
    o : { when, now } → { entries, notes: [text], when (the time given to undated entries), fixed (that time is not this run's) } */
export async function readEntriesWith(file, list = [], by = "Claude", o = {}) {
  const { rows, when: fileWhen } = await loadEntries(file);
  if (o.when !== undefined && o.when !== "" && !isDate(o.when)) throw new Error(`--when : une date ISO (2026-12-06T14:00:00Z), pas « ${o.when} »`);
  const when = fileWhen || o.when || o.now || new Date().toISOString(), fixed = !!(fileWhen || o.when), entries = [], notes = [], all = [...list];
  let undated = 0;
  for (const e of rows) {
    const bad = entryProblems(e); if (bad.length) throw new Error(`« ${e && e.title} » : ${bad.join(" ; ")}`);
    const shut = e.closed && typeof e.closed === "object", title = tidyEntry(e).title, byId = e.id ? list.find((x) => x.id === e.id) : null;
    const t = shut ? { ...e, closed: { by, ...e.closed, at: e.closed.at || when } } : e;      // a closure without its date takes the file's time
    let here = byId && ((e.at && e.at === byId.at) || (byId.kind === e.kind && byId.title === title)) ? byId : null;
    if (e.id && !here) {      // numbered otherwise in this file : the same entry (date, author, kind, title) under another id
      here = list.find((x) => x.at === (e.at || when) && x.by === (e.by || by) && x.kind === e.kind && x.title === title) || null;
      if (here) notes.push(`${e.id} « ${title} » est ici ${here.id} (même date, même auteur) : ${shut ? "fermée" : "changée"} sous ce numéro.`);
    }
    if (here) {      // an edit of an entry of the memory : a closure by id
      const same = t.lesson !== undefined && here.lesson && JSON.stringify(tidyLesson(t.lesson)) === JSON.stringify(here.lesson);
      const lesson = t.lesson === undefined ? {} : { lesson: same ? here.lesson : { ...unconfirmed(t.lesson), from: "session" } };
      const x = tidyEntry({ ...here, ...t, ...lesson, id: here.id, at: here.at, by: here.by, edited: here.edited });
      if (JSON.stringify(x) === JSON.stringify(tidyEntry(here))) continue;      // already so : nothing to change
      const at = t.edited || (shut ? t.closed.at : when);      // when the file changes it
      if (touched(here) > at) { notes.push(`${here.id} « ${here.title} » a changé ici le ${touched(here).slice(0, 10)}, après ce que le fichier lui apporte (${String(at).slice(0, 10)}) : gardée telle quelle.`); continue; }
      if (!e.edited && !(shut && e.closed.at)) undated++;
      entries.push(tidyEntry({ ...x, edited: at })); continue;
    }
    if (byId) notes.push(`${e.id} est ici « ${byId.title} » (${byId.kind}), pas « ${title} » (${e.kind}) : elle entre sous un autre numéro${shut ? ", et rien d'ici n'est fermé" : ""}.`);
    else if (e.id && shut) notes.push(`${e.id} « ${title} » n'est pas dans cette mémoire : elle entre telle quelle, fermée — rien d'ici n'est fermé.`);
    if (!e.at || (shut && !e.closed.at)) undated++;
    const lesson = e.lesson ? { lesson: { ...unconfirmed(e.lesson), from: "session" } } : {};      // a lesson of a session of Claude arrives proposed : a person confirms it (core/lessons.js)
    const x = tidyEntry({ ...t, ...lesson, id: e.id || nextId(all), at: e.at || when, by: e.by || by }); entries.push(x); all.push(x);
  }
  if (undated && !fixed) notes.push(`${undated} entrée${undated > 1 ? "s" : ""} sans heure, datée${undated > 1 ? "s" : ""} de cette exécution (${when}) : un rejeu les daterait autrement — « when » dans le fichier d'entrées, ou --when, fixe l'heure.`);
  return { entries, notes, when, fixed };
}
/** The entries alone (readEntriesWith). → [entry] */
export async function readEntries(file, list = [], by = "Claude", o = {}) { return (await readEntriesWith(file, list, by, o)).entries; }
/** A file of the team experience, read (core/team_experience.js). */
export const readTeam = (file) => parseExperience(readFileSync(file, "utf8"));
/** The lessons of a project, in lines : those to confirm, then what it starts from, by origin. o : { team } → [text] */
export function lessonLines(project, o = {}) {
  const todo = lessonsOf(project, { state: "proposed" }).filter((e) => !e.lesson.off), all = allLessons(project, { all: true, team: o.team || null });
  const by = (k) => all.filter((x) => x.origin === k), live = (l) => l.filter((x) => x.live).length;
  return [`Leçons      ${todo.length} à confirmer · ${Object.keys(ORIGINS).map((k) => `${ORIGINS[k].label.toLowerCase()} ${live(by(k))}${by(k).length > live(by(k)) ? ` (+${by(k).length - live(by(k))} Off)` : ""}`).join(" · ")}`,
    ...todo.slice(0, 6).map((e) => `  ? ${e.id} ${LESSON_TO[e.lesson.to].short} — ${e.lesson.now || e.title}`)];
}
/** Their project with its memory merged with entries. → { project, added, changed, renamed, unmatched } */
export function withEntries(theirs, entries) {
  const project = JSON.parse(JSON.stringify(theirs)), m = mergeMemory(memoryOf(project), entries);
  project.memory = m.list; return { project, ...m };
}
/** What the tool says of a merge of entries : the counts, the ids renumbered, then each note of readEntriesWith. → [text] */
export function entriesReport(r, notes = []) {
  return [`${r.added.length} entrée(s) ajoutée(s), ${r.changed.length} modifiée(s)${r.renamed.length ? `, renumérotées : ${r.renamed.map(([x, y]) => `${x}→${y}`).join(", ")}` : ""}`, ...notes.map((n) => `  ! ${n}`)];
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
    const theirs = load(a), got = await readEntriesWith(arg("entries", argv), memoryOf(theirs), arg("by", argv) || "Claude", { when: arg("when", argv) }), r = withEntries(theirs, got.entries);
    writeFileSync(b, toDwiz(r.project));
    const [head, ...more] = entriesReport(r, got.notes); console.log([`${head} — ${b}`, ...more].join("\n"));
    return;
  }
  console.error("usage : node tools/memory.mjs brief <projet.dwiz> [--seen ISO] [--svg carte.svg] [--png carte.png]\n        node tools/memory.mjs md <projet.dwiz> [sortie.md]\n        node tools/memory.mjs lessons <projet.dwiz> [--team <fichier>] [--skills a,b]\n        node tools/memory.mjs add <le sien.project.dwiz> <sortie.dwiz> --entries <entrées.mjs|.json> [--by Claude] [--when ISO]");
  process.exit(2);
}
if (import.meta.url === pathToFileURL(process.argv[1] || "").href) await main(process.argv.slice(2));
