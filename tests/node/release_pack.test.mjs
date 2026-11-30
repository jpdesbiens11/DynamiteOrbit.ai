/* The files of a frozen revision, written at its freeze (JP, 29 novembre 2026) : beside the frozen .dwiz, each exchange file stamped once, a
   LISEZ-MOI of their SHA-256 — checked here against node:crypto, an implementation of its own — and the rule that they are made again only while
   the artefact is the frozen one. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { DEMO_DRIVE } from "../../web/js/demo/demo_drive.js";
import { release, releaseName } from "../../web/js/core/plm.js";
import { stampText } from "../../web/js/core/brand.js";
import { toDwiz, fromDwiz } from "../../web/js/core/dwiz.js";
import { releasePack, canPack, packFolder, sha256Hex, PACK_README } from "../../web/js/core/release_pack.js";

const read = (f) => readFileSync(new URL(`../../web/js/${f}`, import.meta.url), "utf8");
const frozen = () => { const p = JSON.parse(JSON.stringify(DEMO_DRIVE)), part = p.parts[0], r = release(p, `part:${part.id}`, { date: new Date(2026, 10, 29, 19, 42), by: "JP" }); assert.ok(r.done, "the part freezes"); return { p, part, rec: r.release }; };
const sha = (b) => createHash("sha256").update(typeof b === "string" ? Buffer.from(b, "utf8") : Buffer.from(b)).digest("hex");

test("SHA-256 : the same as node:crypto, for a text and for bytes", async () => {
  assert.equal(await sha256Hex(""), "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  assert.equal(await sha256Hex("Ångström — 1000 V"), sha("Ångström — 1000 V"));
  const bytes = new Uint8Array([0, 1, 2, 250, 255]); assert.equal(await sha256Hex(bytes), sha(bytes));
});

test("the folder of a revision : the frozen .dwiz first, the files of the freeze stamped once, a LISEZ-MOI of their fingerprints last", async () => {
  const { rec } = frozen(), folder = packFolder(rec), pdf = new Uint8Array([37, 80, 68, 70, 45, 49]);
  assert.equal(folder, releaseName(rec.pn, rec.rev, rec.name));
  const pack = await releasePack(rec, [{ name: "P.step", mime: "application/step", bytes: "ISO-10303-21;\nEND-ISO-10303-21;\n" }, { name: "P.pdf", mime: "application/pdf", bytes: pdf }, { name: "P.step", bytes: "a second one" }, { name: "P_gamme.txt", text: "Phase 10" }],
    { errors: [{ label: "DXF — vues", message: "le noyau n'a pas répondu" }], version: "9.9.9", when: new Date(2026, 10, 29, 19, 43) });
  assert.equal(pack.folder, folder);
  assert.deepEqual(pack.entries.map((e) => e.name), [`${folder}.dwiz`, "P.step", "P.pdf", "P_gamme.txt", PACK_README], "a name met twice keeps its first file");
  for (const e of pack.entries) assert.deepEqual(e.path, ["06_Revisions", folder]);
  assert.deepEqual(fromDwiz(pack.entries[0].bytes), fromDwiz(toDwiz(rec.doc)), "the frozen artefact, as the record keeps it");
  for (const e of pack.entries) assert.equal(stampText(e.name, e.bytes), e.bytes, `${e.name} : stamped once — the put of Drive leaves it as it is, its fingerprint holds`);
  assert.equal(pack.rows.length, 4); assert.deepEqual(pack.entries[2].bytes, pdf, "a binary file is left as it is");
  const readme = pack.entries.at(-1).bytes;
  for (const [i, r] of pack.rows.entries()) { assert.equal(r.sha256, sha(pack.entries[i].bytes), r.name); assert.ok(readme.includes(`${r.sha256}`) && readme.includes(r.name), `${r.name} is listed with its SHA-256`); }
  assert.match(readme, new RegExp(`RÉVISION GELÉE — ${rec.pn} rév\\. ${rec.rev}`)); assert.match(readme, /Gelée le 2026-11-29 19h42 par JP/); assert.match(readme, /État : Gelée \(Frozen\)/);
  assert.match(readme, /par DynamiteOrbit\.ai v9\.9\.9/); assert.match(readme, /Ils font foi : on ne les refait pas/); assert.match(readme, /DXF — vues : le noyau n'a pas répondu/); assert.match(readme, /sha256sum/);
});

test("made again only while the artefact is the frozen one", () => {
  const { p, part, rec } = frozen();
  assert.deepEqual(canPack(p, rec), { ok: true, why: "" });
  part.name = `${part.name} (modifiée)`; const c = canPack(p, rec); assert.equal(c.ok, false); assert.match(c.why, /a changé depuis le gel/);
  p.parts = p.parts.filter((x) => x.id !== part.id); assert.match(canPack(p, rec).why, /n'est plus dans le projet/);
  assert.equal(canPack(p, null).ok, false);
});

test("wired : freezing files its revision, « Ranger ses fichiers » follows canPack, to Drive's 06_Revisions or one .zip", () => {
  const plm = read("modules/plm.js"), files = read("modules/plm_files.js");
  assert.match(plm, /rec = release\(x, key, .*\); m\.close\(\); open = key; if \(rec && rec\.done\) \{ toast\(.*\); fileRevision\(rec\.release, \{ atFreeze: true \}\); \}/, "right after the freeze, in the same click");
  assert.match(plm, /canPack\(store\.project, rec\)/); assert.match(plm, /b\.dataset\.revFiles/); assert.match(plm, /data-freeze-files/);
  for (const w of ["releasePack", "canPack", "session.fs.publish", "zip(", "partArtifacts", "assemblyArtifacts", "fabPackage", 'f.key !== "dwiz"', "cancelled:"]) assert.ok(files.includes(w), w);
  assert.match(read("google/drive_fs.js"), /written at its freeze, with their SHA-256/);
});
