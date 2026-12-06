/* The round trip with KiCad (JP, 5 décembre 2026, programme, session C, step 5) : a board written as a KiCad project (pcba/kicad_write.js)
   comes back the same ; edited « in KiCad » — the edits are made on the written text, as KiCad would write them : a footprint moved, a segment
   dragged (its uuid kept), a segment deleted, a segment and a via added —, it is read back THREE WAYS (pcba/kicad_merge.js, on merge3 of
   core/uid.js) against the base written with it and the board of the project, which Orbit changed meanwhile. Criterion of the programme : a
   track and a position changed in KiCad survive the return AND the regeneration (Placer, Router).
   node --test tests/node/pcba_kicad_roundtrip.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { importFiles } from "../../web/js/pcba/board_import.js";
import { kicadProject, kicadModText } from "../../web/js/pcba/kicad_write.js";
import { kicadMergePlan, applyKicadMerge, readKicadBase } from "../../web/js/pcba/kicad_merge.js";
import { fromKicadMod } from "../../web/js/pcba/footprint_import.js";
import { resolveBoard } from "../../web/js/pcba/model.js";
import { LIBRARY } from "../../web/js/pcba/library.js";
import { placeParts } from "../../web/js/pcba/place.js";
import { clearRoutes } from "../../web/js/pcba/route.js";
import { ensureUids, isLocked } from "../../web/js/core/uid.js";
import { SAMPLES } from "../../tools/ecad_samples.mjs";

const near = (a, b, t = 1e-3) => Math.abs(a - b) <= t;
const S = SAMPLES(), D = { date: new Date("2026-12-05") };
async function project() {
  const r = await importFiles(Object.entries(S).filter(([p]) => p.startsWith("kicad/")).map(([p, text]) => ({ name: p.split("/").pop(), text })), D);
  const p = { boards: [r.board] }; ensureUids(p); return p;
}
const withoutBase = (files) => files.filter((f) => !/\.orbit\.json$/.test(f.name));

test("a board written as a KiCad project comes back the same : pads, nets, parts, tracks, vias, planes, pours, outline, holes", async () => {
  const a = (await project()).boards[0], out = kicadProject(a, LIBRARY, D);
  assert.deepEqual(out.files.map((f) => f.name).filter((n) => !n.includes("/")).sort(), ["CAPTEUR.kicad_pcb", "CAPTEUR.kicad_pro", "CAPTEUR.orbit.json", "fp-lib-table"]);
  assert.match(out.files[0].text, /DynamiteOrbit\.ai™ by DynamiteAgile™/, "the brand, in the title block");
  const b = (await importFiles(withoutBase(out.files), D)).board, RA = resolveBoard(a, LIBRARY), RB = resolveBoard(b, LIBRARY);
  assert.deepEqual(RB.problems, []); assert.equal(RB.pads.length, RA.pads.length);
  for (const p of RA.pads) { const q = RB.pads.find((x) => x.pin === p.pin); assert.ok(q && near(q.x, p.x) && near(q.y, p.y) && q.net === p.net && q.drill === p.drill && near(q.w * q.h, p.w * p.h), p.pin); }
  for (const p of a.parts) { const q = b.parts.find((x) => x.ref === p.ref); assert.ok(q && near(q.at[0], p.at[0]) && near(q.at[1], p.at[1]) && q.rot === p.rot && q.side === p.side, p.ref); assert.deepEqual(q.ext, p.ext, `${p.ref} : KiCad's own uuid kept`); }
  assert.equal(b.tracks.length, a.tracks.length); assert.equal(b.vias.length, a.vias.length);
  assert.deepEqual(b.planes.map((p) => `${p.net}@${p.layer}`), a.planes.map((p) => `${p.net}@${p.layer}`)); assert.deepEqual(b.pours.map((z) => z.pts), a.pours.map((z) => z.pts));
  assert.deepEqual([b.board.size, b.board.holes, b.board.cutouts.length, b.board.t, b.board.copper, b.board.finish], [a.board.size, a.board.holes, a.board.cutouts.length, a.board.t, a.board.copper, a.board.finish]);
  const mod = out.files.find((f) => f.name === "Orbit.pretty/SOIC-8_3.9x4.9mm_P1.27mm.kicad_mod").text, fp = fromKicadMod(mod).fp;
  assert.equal(fp.pads.length, 8); assert.equal(kicadModText(a.library[a.parts.find((p) => p.ref === "U1").comp]), mod, "a footprint of the library, in its own frame");
  assert.equal(readKicadBase(out.files.find((f) => f.name.endsWith(".orbit.json")).text).board, "CAPTEUR");
});

/* what a person does in KiCad, done on the text KiCad would write */
function editInKicad(text) {
  const lines = text.split("\n"), at = (ref) => lines.findIndex((l) => l.includes(`(property "Reference" "${ref}"`));
  const fpAt = (ref) => { for (let i = at(ref); i > 0; i--) if (/^\t\t\(at /.test(lines[i])) return i; return -1; };
  const r2 = fpAt("R2"); lines[r2] = lines[r2].replace(/\(at ([\d.]+) ([\d.]+)/, (m, x, y) => `(at ${+x + 3} ${+y - 2}`);       // R2 moved 3 mm right, 2 mm up
  const sda = lines.findIndex((l) => /^\t\(segment/.test(l) && l.includes('(layer "F.Cu")') && /\(start 103 110\.92\)/.test(l));      // J1.3 → via, on the top : its end dragged
  lines[sda] = lines[sda].replace(/\(end ([\d.]+) ([\d.]+)\)/, (m, x, y) => `(end ${x} ${+y + 1})`);
  const gone = lines.findIndex((l) => /^\t\(segment/.test(l) && l.includes('(layer "B.Cu")')); lines.splice(gone, 1);       // a bottom segment deleted
  const tail = lines.lastIndexOf(")");
  lines.splice(tail, 0, '\t(segment (start 125 100) (end 132 100) (width 0.3) (layer "B.Cu") (net 1) (uuid "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee"))');
  return lines.join("\n");
}

test("the return, three ways : what KiCad changed is taken and locked, what Orbit changed meanwhile stays — and both survive the Placer and the Router", async () => {
  const P = await project(), board = P.boards[0], out = kicadProject(board, LIBRARY, D), base = readKicadBase(out.files.find((f) => f.name.endsWith(".orbit.json")).text).base;
  const files = withoutBase(out.files).map((f) => (f.name.endsWith(".kicad_pcb") ? { ...f, text: editInKicad(f.text) } : f));
  const theirs = (await importFiles(files, D)).board;
  const u1 = board.parts.find((p) => p.ref === "U1"); u1.at = [u1.at[0] - 1, u1.at[1]];      // meanwhile, in Orbit
  const r2Before = [...board.parts.find((p) => p.ref === "R2").at];
  const plan = kicadMergePlan(board, theirs, base);
  assert.equal(plan.conflicts, 0);
  const st = (rows, s) => rows.filter((r) => r.state === s).length;
  assert.equal(st(plan.parts.rows, "theirs"), 1, "R2, moved in KiCad"); assert.equal(st(plan.parts.rows, "mine"), 1, "U1, moved in Orbit");
  assert.equal(st(plan.tracks.rows, "theirs"), 1, "the segment dragged in KiCad"); assert.equal(st(plan.tracks.rows, "removed-theirs"), 1); assert.equal(st(plan.tracks.rows, "added-theirs"), 1);
  const res = applyKicadMerge(board, plan, theirs);
  assert.deepEqual([res.moved, res.added, res.removed], [1, 0, 0]);
  const r2 = board.parts.find((p) => p.ref === "R2");
  assert.ok(near(r2.at[0], r2Before[0] + 3) && near(r2.at[1], r2Before[1] + 2), "R2 where KiCad put it"); assert.equal(r2.origin, "externe:KiCad"); assert.ok(isLocked(r2));
  assert.ok(near(board.parts.find((p) => p.ref === "U1").at[0], u1.at[0]), "U1 where Orbit put it");
  const added = board.tracks.find((t) => t.uid === "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee"); assert.ok(added && isLocked(added) && added.origin === "externe:KiCad", "the segment drawn in KiCad, locked");
  const dragged = board.tracks.find((t) => t.layer === "top" && t.pts.some((p) => near(p[0], 5) && near(p[1], 18.08)));
  assert.ok(dragged && isLocked(dragged) && dragged.origin === "externe:KiCad", "the end of the segment, where KiCad dragged it (1 mm down), locked");
  assert.deepEqual(resolveBoard(board, LIBRARY).problems, []);
  /* the regeneration : the Router clears all it may, the Placer places all it may — what came from KiCad stays */
  const keep = JSON.stringify([r2.at, added.pts]);
  clearRoutes(board, { all: true });
  placeParts(board, LIBRARY, {});
  assert.equal(JSON.stringify([board.parts.find((p) => p.ref === "R2").at, board.tracks.find((t) => t.uid === added.uid).pts]), keep, "a track and a position changed in KiCad survive the regeneration");
  assert.ok(board.tracks.every((t) => isLocked(t) || t.origin !== "externe:KiCad"));
});

test("both moved the same part : a conflict, Orbit's version unless a person chooses KiCad's", async () => {
  const P = await project(), board = P.boards[0], out = kicadProject(board, LIBRARY, D), base = readKicadBase(out.files.find((f) => f.name.endsWith(".orbit.json")).text).base;
  const theirs = (await importFiles(withoutBase(out.files).map((f) => (f.name.endsWith(".kicad_pcb") ? { ...f, text: editInKicad(f.text) } : f)), D)).board;
  const r2 = board.parts.find((p) => p.ref === "R2"), mine = [r2.at[0], r2.at[1] - 3]; r2.at = [...mine];
  const plan = kicadMergePlan(board, theirs, base);
  assert.equal(plan.conflicts, 1); const row = plan.parts.rows.find((r) => r.state === "conflict");
  const b1 = JSON.parse(JSON.stringify(board)); applyKicadMerge(b1, plan, theirs); assert.deepEqual(b1.parts.find((p) => p.ref === "R2").at, mine, "Orbit's version by default");
  const b2 = JSON.parse(JSON.stringify(board)); applyKicadMerge(b2, plan, theirs, { [row.uid]: "theirs" }); assert.notDeepEqual(b2.parts.find((p) => p.ref === "R2").at, mine, "KiCad's when chosen");
  assert.ok(isLocked(b2.parts.find((p) => p.ref === "R2")));
});
