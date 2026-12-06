/* A standoff grows INTO the matter whatever the face it is on — -Z included — and `level` is its top (where the board sits). Found on a
   real project (kept private) : a lid closed on top, open below, its board hung on standoffs from the ceiling — the standoffs came out of
   the bottom of the lid. Reproduced here on a fictitious lid, built by the real kernel and written in FeatureScript. */
import test from "node:test";
import assert from "node:assert/strict";
import { kernel } from "./kernel_helper.mjs";
import { buildPart } from "../../web/js/cad/build.js";
import { toFeatureScript } from "../../web/js/cad/featurescript.js";

const lid = (face, level) => ({ dw: "part/1", id: "LID", name: "Couvercle", material: "PC-ABS", process: "injection",
  features: [{ op: "box", size: [80, 60, 30] }, { op: "box", at: [3, 3, face === "-Z" ? -1 : 3], size: [74, 54, 28], mode: "cut" }],
  interfaces: [{ id: "IF1", type: "bolt_pattern", side: "B", face, level, params: { screw: "M3", pattern: { type: "rect", nx: 2, ny: 2, dx: 50, dy: 30 } }, opts: { thread: "insert", standoff: { h: 10 } } }] });

test("standoff : on -Z it hangs from the ceiling, inside the part ; on +Z it stands on the floor — level is its top", async () => {
  const K = await kernel();
  const down = buildPart(K, lid("-Z", 17)), up = buildPart(K, lid("+Z", 13));
  assert.deepEqual(down.log.filter((l) => l.level === "error"), []); assert.deepEqual(up.log.filter((l) => l.level === "error"), []);
  for (const b of [down, up]) { assert.ok(Math.abs(b.bbox[2]) < 1e-6 && Math.abs(b.bbox[5] - 30) < 1e-6, `nothing leaves the lid : ${b.bbox.map((x) => Math.round(x * 100) / 100)}`); }
  const boss = down.facts.bosses[0]; assert.equal(boss.h, 10); assert.ok(Math.abs(boss.at[2] - 27) < 1e-6, "it starts at the ceiling (z = 27)…");
  const f = down.interfaces[0].frame; assert.ok(Math.abs(f.o[2] - 17) < 1e-6 && f.n[2] === -1, "…and its top, where the board sits, is the level asked (z = 17), facing down");
  assert.ok(Math.abs(up.facts.bosses[0].at[2] - 3) < 1e-6 && Math.abs(up.interfaces[0].frame.o[2] - 13) < 1e-6, "on +Z : from the floor (z = 3) up to the level (z = 13)");
  const bare = buildPart(K, { ...lid("-Z", 17), interfaces: [] }); assert.ok(down.volume > bare.volume + 4 * Math.PI * 1.5 * 1.5 * 10, "the four standoffs are added matter");
  const hole = down.facts.holes.find((h) => h.inBoss); assert.ok(hole && hole.axis[2] === 1 && Math.abs(hole.at[2] - 17) < 1e-6, "the insert hole opens at the top of the standoff, into it");
});

test("standoff : the FeatureScript sent to Onshape puts it at the same place", () => {
  const fs = toFeatureScript(lid("-Z", 17)).code, fsUp = toFeatureScript(lid("+Z", 13)).code;
  assert.ok(!/error/i.test(fs.slice(0, 200)) && fs.length > 500);
  assert.match(fs, /"bottomCenter" : vector\([^)]*, 27\.05\) \* millimeter/, "the boss starts at the ceiling, 17 + 10 (0,05 mm into it)");
  assert.match(fsUp, /"bottomCenter" : vector\([^)]*, 2\.95\) \* millimeter/, "on +Z, 13 − 10");
});
