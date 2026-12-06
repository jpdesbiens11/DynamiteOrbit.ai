/* The platform carries no project (JP, 30 novembre 2026 : « la plateforme est partagée mais les projets confidentiels et hébergés chez chacun des
   users dans leur drive ou ailleurs » ; par menu : « Nouveau dépôt public propre »). Nothing in this repository — web/, the tests, the tools, the
   docs, CLAUDE.md — names the project of a user. The words looked for are NOT written here : only salted fingerprints of them (sha-256, 16 hex
   digits), so that this test does not itself publish what it keeps out. A word of a house that the glossary of the batteries lists as a generic
   alias is allowed there only. And nothing under web/ reaches outside it : a project of the tests is never served. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, dirname, resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../.."), WEB = join(ROOT, "web");
const print = (t) => createHash("sha256").update("dynamiteorbit:" + t).digest("hex").slice(0, 16);
/* lowercase words, and word-dash-word names (a trailing number dropped : a key and its number) */
const WORDS = new Set(["06e8dbba9f143d4b", "c5fe89416f372d0a", "d4bbf783e7b0f58d", "8ed6ac89eef64079", "ba1ee2e78debf479", "1eb256ea5be91baf", "88491d1f7dd194ea", "8bf9a94aecdb377b",
  "f96abcb58268b7f5", "d8f9a5a4e6f99b1a", "79a97483614d95a5", "e747311e116310b2", "299475ab6271c388", "a2976090ba3da0f5", "e43bace1b0ca6e61", "faf2e24b38865df3"]);
/* a word of a house, in capitals, allowed only where the glossary lists it as a generic alias (and in a part number of a connector series) */
const HOUSE = "b83c8562b648d8eb", GLOSSARY = new Set(["web/js/core/battery_terms.js", "web/js/cad/connector_series.js", "docs/TERMES.md"]);
/* case-sensitive : a house word written in capitals */
const CAPS = new Set(["b441c7001d2935bf", "bf2659c9f295541b"]);
const BINARY = /\.(png|jpe?g|gif|webp|ico|mp4|webm|mp3|wav|wasm|zip|gz|tgz|Z|pdf|woff2?|ttf|otf|stl|step|stp|glb|bin|dwg|xlsx|docx|pptx)$/i;      // .Z, .gz, .tgz : compressed samples of the board import (tests/fixtures/ecad) — random bytes, no words
/* A compressed file of the repository is ALWAYS made by a generator of tools/ from sources in clear text, which this guard scans — never laid down as it came. */

function files() {
  const out = execFileSync("git", ["ls-files", "-co", "--exclude-standard"], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(Boolean);
  return [...new Set(out)].filter((f) => !f.startsWith("web/vendor/") && !BINARY.test(f) && existsSync(join(ROOT, f)) && statSync(join(ROOT, f)).isFile());
}
function hits(rel, text) {
  const found = [], low = text.toLowerCase(), glossary = GLOSSARY.has(rel);
  for (const m of low.matchAll(/[a-z0-9]+(?:-[a-z0-9]+)*/g)) {
    const t = m[0], forms = new Set([t, t.replace(/(?:-\d+)+$/, ""), ...t.split("-")]);
    for (const x of forms) { const p = print(x); if (WORDS.has(p)) { found.push({ at: m.index, p }); break; } }
  }
  for (const m of text.matchAll(/[A-Za-z0-9]+/g)) { const p = print(m[0]); if (CAPS.has(p) || (p === HOUSE && !glossary)) found.push({ at: m.index, p }); }
  return found.map((x) => `${rel}:${text.slice(0, x.at).split("\n").length} (${x.p})`);
}

test("no file of the repository names the project of a user — checked by fingerprints, the words are not written here", () => {
  const out = [];
  for (const rel of files()) out.push(...hits(rel, readFileSync(join(ROOT, rel), "utf8")));
  assert.deepEqual(out, [], "a project lives with its owner — its Drive, its backup, its private repository — not in the platform");
});

test("the fingerprints find what they stand for, and nothing else", () => {
  assert.equal(hits("x.txt", "A plain sentence about a cell block board and a main board.").length, 0);
  assert.equal(hits("docs/TERMES.md", `${"B"}${"M"}`).length, 0, "the glossary may list a house word as a generic alias");
  assert.equal(hits("x.txt", `the ${"B"}${"M"} of a page`).length, 1, "the same word elsewhere is found");
  assert.equal(print("x").length, 16);
});

test("nothing under web/ reaches outside it : a project of the tests is never served", () => {
  const SPEC = /(?:from|import)\s*\(?\s*["'](\.{1,2}\/[^"']+)["']/g, out = [];
  for (const rel of files().filter((f) => f.startsWith("web/") && /\.m?js$/.test(f))) {
    const f = join(ROOT, rel);
    for (const m of readFileSync(f, "utf8").matchAll(SPEC)) { const t = resolve(dirname(f), m[1]); if (!t.startsWith(WEB)) out.push(`${relative(ROOT, f)} → ${m[1]}`); }
  }
  assert.deepEqual(out, []);
});

test("the examples the platform offers are fictitious ones : the Rover leads the requirements page", () => {
  assert.match(readFileSync(join(WEB, "js/modules/reqs_page.js"), "utf8"), /Exemple : le Rover/);
});
