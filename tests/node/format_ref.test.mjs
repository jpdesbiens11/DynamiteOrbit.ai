/* One reference of the formats (core/format_ref.js, docs/FORMAT.md, Aide › « Les formats ») : every kind the platform reads and writes is in it,
   docs/FORMAT.md says the same — every kind, every convention, every reserved name —, and the Help shows it. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FORMAT_GROUPS, PACKAGE_KINDS, CONVENTIONS, IMPORT_RULES, RESERVED, kindWords } from "../../web/js/core/format_ref.js";
import { KINDS } from "../../web/js/core/dwiz_names.js";
import { EXCHANGE_KINDS } from "../../web/js/core/exchange_kinds.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const all = () => [...FORMAT_GROUPS.flatMap((g) => g.kinds.map((k) => k.dw)), ...PACKAGE_KINDS.map((k) => k.dw)];

test("every kind of document the platform writes is in the reference : the .dwiz kinds, the files of the exchange package, the AI round trips", () => {
  const dws = new Set(all());
  for (const k of Object.keys(KINDS)) assert.ok([...dws].some((d) => d.split("/")[0] === k), `KINDS.${k} : absent de la référence des formats`);
  for (const [k, K] of Object.entries(EXCHANGE_KINDS)) assert.ok(dws.has(K.own || K.dw), `EXCHANGE_KINDS.${k} (${K.own || K.dw}) : absent de la référence`);
  for (const d of ["drawing/1", "loadcase/1", "isolation/1", "dynamiteorbit/exchange@1"]) assert.ok(dws.has(d), d);
  for (const g of FORMAT_GROUPS) for (const k of g.kinds) assert.ok(k.file && k.what && k.where, k.dw);
  assert.ok(kindWords("board").includes("track") && kindWords("icd").includes("pin") && kindWords("software").includes("object"));
  assert.ok(CONVENTIONS.length >= 8 && CONVENTIONS.every((c) => c.id && c.title && c.text.length > 40));
  assert.ok(IMPORT_RULES.accepts.length && IMPORT_RULES.refuses.length && IMPORT_RULES.migrates.length); assert.ok(RESERVED.some((r) => r.kind === "harness"));
});

test("docs/FORMAT.md says the same : every kind, every convention, every reserved name, the three rules of an import", () => {
  const md = read("docs/FORMAT.md");
  for (const d of all()) assert.ok(md.includes(`\`${d}\``), `docs/FORMAT.md ne nomme pas \`${d}\``);
  for (const c of CONVENTIONS) assert.ok(md.includes(`| ${c.title} |`), `docs/FORMAT.md : la convention « ${c.title} »`);
  for (const r of RESERVED) assert.ok(md.includes(`\`${r.kind}\``), `docs/FORMAT.md : le nom réservé « ${r.kind} »`);
  for (const w of ["Il accepte", "Il refuse", "Il met à jour"]) assert.ok(md.includes(w), w);
  assert.match(md, /antihoraire/); assert.match(md, /matFromPlacement/); assert.match(md, /board\.holes/);
});

test("the Help shows it : « Les formats », opened by #/help/format", () => {
  assert.match(read("web/js/modules/help.js"), /formatCard\(args\[0\] === "format"\)/);
  const ui = read("web/js/modules/help_format.js"); assert.match(ui, /FORMAT_GROUPS\.map\(group\)/); assert.match(ui, /CONVENTIONS\.map/); assert.match(ui, /IMPORT_RULES\.refuses/);
});
