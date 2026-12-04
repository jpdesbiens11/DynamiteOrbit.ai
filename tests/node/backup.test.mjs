/* The backup of a project (JP, 29 novembre 2026) : the project file alone, dated — and, on demand, the complete folder (what goes where, its
   LISEZ-MOI). Reading a backup back — a lone .dwiz, a .zip, a Drive folder — and the check that lets a project be put aside only when its backup
   is the same. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DEMO_DRIVE } from "../../web/js/demo/demo_drive.js";
import { toDwiz, fromDwiz } from "../../web/js/core/dwiz.js";
import { zip } from "../../web/js/core/zip.js";
import { unzip } from "../../web/js/core/unzip.js";
import { addPoint } from "../../web/js/core/history.js";
import { stampText } from "../../web/js/core/brand.js";
import { folderEntries, folderName, folderSummary, backupName, backupFileName, backupStamp, backupFacts, readBackup, checkBackup, FOLDER_TREE, README_NAME } from "../../web/js/core/backup.js";

const project = () => { const p = JSON.parse(JSON.stringify(DEMO_DRIVE)); p.id = "projet-a"; p.name = "Projet A"; addPoint(p, { kind: "manual", label: "Départ", when: "2026-11-29T10:00:00Z" }); return p; };
const when = new Date(2026, 10, 29, 13, 7);
const read = (f) => readFileSync(new URL(`../../web/js/${f}`, import.meta.url), "utf8");

test("a backup is the project file alone : a .project.dwiz, dated in its name, that reads back as the whole project — history included", () => {
  const p = project(), name = backupFileName(p, when);
  assert.equal(backupStamp(when), "2026-11-29 13h07"); assert.equal(backupName(p, when), "Projet A — sauvegarde 2026-11-29 13h07");
  assert.equal(name, "Projet A — sauvegarde 2026-11-29 13h07.project.dwiz", "the extension of a project file : it opens like any .dwiz");
  const text = toDwiz(p), back = readBackup([{ name, text }]);
  assert.equal(back.project.id, "projet-a"); assert.equal(back.project.history.points.length, 1, "the history comes back with the project");
  assert.deepEqual(checkBackup(p, text), { same: true, why: "" });
  assert.deepEqual(checkBackup(p, stampText(name, text)), { same: true, why: "" }, "downloaded, it carries the note of the platform as a comment : it reads back the same");
  assert.equal(fromDwiz(stampText(name, text)).name, "Projet A");
});

test("what the project file weighs : the product and its memory, then its history", () => {
  const p = project(), f = backupFacts(p), size = new TextEncoder().encode(toDwiz(p)).length;
  assert.equal(f.bytes, size); assert.equal(f.points, 1); assert.ok(f.history > 0, "a point keeps the whole product"); assert.equal(f.design + f.history, f.bytes);
  const { history, ...bare } = p; assert.equal(backupFacts(bare).history, 0);
});

test("the complete folder : the project file and its LISEZ-MOI at the root, every artefact in the tree of the project, boards, software and requirements beside", () => {
  const p = project(), part = p.parts[0];
  const items = [{ of: { kind: "part", id: part.id, name: part.name }, name: `${part.id}.step`, mime: "model/step", bytes: "ISO-10303-21;" }, { of: { kind: "assembly", id: "A1", name: "Ensemble" }, name: "A1.step", mime: "model/step", bytes: "x" }, { path: ["03_Analyses"], name: "physique.dwiz", mime: "text/plain", bytes: "y" }];
  const e = folderEntries(p, items, { boards: [{ id: "B-1", files: [{ name: "B-1-revA.GTL", text: "G04*" }] }], software: [{ id: "SW-1", files: [{ name: "bms/src/main.c", text: "int main(void){}" }] }], reqs: { name: "Projet A — exigences.csv", text: "key\n" } }, when, "9.9.9");
  assert.equal(e[0].path, "Projet A.project.dwiz"); assert.equal(e[1].path, README_NAME);
  assert.ok(e.some((x) => x.path === `${FOLDER_TREE.parts}/${part.id} — ${part.name}/${part.id}.step`));
  assert.ok(e.some((x) => x.path === `${FOLDER_TREE.assemblies}/A1 — Ensemble/A1.step`));
  assert.ok(e.some((x) => x.path === "03_Analyses/physique.dwiz"));
  assert.ok(e.some((x) => x.path === `${FOLDER_TREE.boards}/B-1/B-1-revA.GTL`));
  assert.ok(e.some((x) => x.path === `${FOLDER_TREE.software}/SW-1/bms/src/main.c`));
  assert.ok(e.some((x) => x.path === `${FOLDER_TREE.reqs}/Projet A — exigences.csv`));
  const readme = e[1].bytes; assert.match(readme, /DOSSIER COMPLET — « Projet A »/); assert.match(readme, /2026-11-29 13h07 par DynamiteOrbit\.ai v9\.9\.9/); assert.match(readme, /1 point\)/); assert.match(readme, /Rouvrir un projet mis de côté/);
  assert.match(readme, /Une sauvegarde : pour garder le projet, le fichier Projet A\.project\.dwiz seul suffit/); assert.match(readme, /écrits à son gel, dans 06_Revisions/);
  assert.deepEqual(folderSummary(e).find((s) => s.folder === FOLDER_TREE.boards), { folder: FOLDER_TREE.boards, files: 1, bytes: 4 });
  assert.equal(folderName(p, when), "Projet A — dossier complet 2026-11-29 13h07");
});

test("read back : from a complete folder's .zip, from a Drive folder's project file, from a lone .dwiz — and the check against the project", async () => {
  const p = project(), e = folderEntries(p, [], {}, when), name = folderName(p, when);
  const bytes = zip(e.map((x) => ({ name: `${name}/${x.path}`, bytes: x.bytes })), when), back = readBackup((await unzip(bytes, { maxFiles: 100 })).files);
  assert.equal(back.project.name, "Projet A"); assert.equal(back.project.history.points.length, 1);
  assert.deepEqual(checkBackup(p, toDwiz(back.project)), { same: true, why: "" });
  assert.equal(readBackup([{ name: "projet.project.dwiz", text: toDwiz(p) }]).project.id, "projet-a");
  const changed = { ...p, name: "Projet B" }; const c = checkBackup(changed, toDwiz(p)); assert.equal(c.same, false); assert.match(c.why, /diffère/);
  assert.equal(checkBackup(p, "pas un projet").same, false);
  assert.throws(() => readBackup([{ name: "LISEZ-MOI.txt", text: "x" }]), /Aucun projet dans cette sauvegarde/);
});

test("wired : the last tile of Produit, the home button, the screen — a backup writes the project file alone, the complete folder is apart — the identity kept on reopening", () => {
  const app = read("core/app.js"); assert.match(app, /"eco", "skills", "backup"\], tiles: \{ skills: \{[^}]*\}, backup: \{ label: "Sauvegarde", sub: "Le fichier du projet, daté/);      // the Skills (v0.288.0) come just before : the backup stays the last tile
  assert.match(read("modules/home.js"), /reopenDialog\(\)/); assert.match(read("modules/home.js"), /backupReopen/);
  assert.ok(read("modules/remove_project.js").includes("await store.remove(id)"), "putting aside removes the project through removeProject, which says a refusal");
  const m = read("modules/backup.js"); for (const w of ["saveBackupFile", "saveFolder", "backupFileName", "folderEntries", "checkBackup", "removeProject(p.id, p.name)", "keepId", "listBackups", "backupText(b.id, b.kind)", "Sauvegarder et mettre de côté", "Exporter le dossier complet", "backupRun", "backupFolder"]) assert.ok(m.includes(w), w);
  const run = m.slice(m.indexOf("async function runBackup"), m.indexOf("async function runFolder"));
  assert.ok(!/makeEntries|projectArtifacts|zip\(/.test(run), "a backup makes no exchange file : it is the project file alone");
  assert.match(run, /if \(aside && last\.check\.same\)/, "a project is put aside only when its backup reads back the same");
  const fs = read("google/drive_fs.js"); assert.match(fs, /role: "backup-root"/); assert.match(fs, /uploadBig/); assert.match(fs, /role: "backup-project"/);
  assert.match(read("core/store.js"), /o\.keepId \? seed\.id/);
  assert.match(read("main.js"), /modules\/backup\.js/);
  assert.match(readFileSync(new URL("../../web/index.html", import.meta.url), "utf8"), /css\/backup\.css/);
});
