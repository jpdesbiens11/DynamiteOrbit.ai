/* Commercial mechanical parts (cad/mech_parts.js) : every family and every size builds in the real kernel, where its frame says, with the
   dimensions of its table ; the designation and the part number ; how each family says its dimensions were checked. */
import test from "node:test";
import assert from "node:assert/strict";
import { kernel } from "./kernel_helper.mjs";
import { buildPart, validateSpec } from "../../web/js/cad/build.js";
import { MECH_FAMILIES, MECH_GROUPS, MECH_DIMS, sizesOf, mechPart, mechId, designation } from "../../web/js/cad/mech_parts.js";

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what} : ${a} ≠ ${b}`);
const lengthOf = (fam, size) => { const F = MECH_FAMILIES[fam]; return F.lengths ? F.lengths(size)[Math.min(2, F.lengths(size).length - 1)] : F.ids ? F.ids(size)[0] : undefined; };

test("mech : each family says what it is, its group, its standard and how its dimensions were checked", () => {
  for (const [k, F] of Object.entries(MECH_FAMILIES)) {
    assert.ok(F.label && F.fr && F.basis && F.material, k); assert.ok(MECH_DIMS[F.dims], `${k} : ${F.dims}`); assert.ok(MECH_GROUPS.some((g) => g.id === F.group), k);
    if (F.dims === "read") assert.match(F.basis, /https:\/\//, `${k} : a table said read names the page it was compared with`);
    assert.ok(sizesOf(k).length, k);
  }
  for (const g of MECH_GROUPS) assert.ok(g.color && g.icon && g.fr, g.id);
  assert.equal(mechId("iso4762", "M3", 12), "ISO4762-M3x12", "the same number as the hardware of a bolt pattern"); assert.equal(mechId("iso4032", "M3"), "ISO4032-M3"); assert.equal(mechId("insert", "M3"), "INSERT-M3");
  assert.equal(designation("iso4762", "M3", 12), "ISO 4762 M3 × 12"); assert.equal(designation("ball6", "608"), "608 — Deep groove ball bearing (ISO 15)");
  const p = mechPart({ family: "iso4762", size: "M3", length: 12 }); assert.deepEqual([p.family, p.process, p.library.std, p.library.dims], ["purchased", "purchased", "ISO 4762", "read"]);
  assert.deepEqual(validateSpec(p).errors, []); assert.throws(() => mechPart({ family: "iso4762", size: "M7", length: 10 }), /taille/); assert.throws(() => mechPart({ family: "iso4762", size: "M3" }), /longueur/);
});

test("mech : every size of every family builds, nothing outside what its frame says", async () => {
  const K = await kernel();
  for (const fam of Object.keys(MECH_FAMILIES)) for (const size of sizesOf(fam)) {
    const L = lengthOf(fam, size), b = buildPart(K, mechPart({ family: fam, size, length: L }));
    assert.deepEqual(b.log.filter((l) => l.level === "error").map((l) => l.msg), [], `${fam} ${size}`);
    assert.ok(b.volume > 0 && b.mass > 0, `${fam} ${size} : a volume`);
    assert.ok(Math.abs(b.bbox[0] + b.bbox[3]) < 0.05 + (MECH_FAMILIES[fam].shape === "ring" ? 99 : 0) && Math.abs(b.bbox[1] + b.bbox[4]) < 0.05 + (["ring", "pclip", "peghook", "bikehook", "guitarhanger", "cableclip"].includes(MECH_FAMILIES[fam].shape) ? 99 : 0), `${fam} ${size} : centred on its axis`);
  }
});

test("mech : the dimensions are those of the table — a screw M3 × 12, a nut, a washer, a bearing", async () => {
  const K = await kernel(), bb = (o) => buildPart(K, mechPart(o)).bbox;
  let b = bb({ family: "iso4762", size: "M3", length: 12 }); near(b[3] - b[0], 5.5, 1e-3, "head dk"); near(b[5], 3, 1e-3, "head k above the bearing face"); near(b[2], -12, 1e-3, "the shank down to −L");
  b = bb({ family: "iso10642", size: "M4", length: 16 }); near(b[5], 0, 1e-3, "flush at z = 0"); near(b[2], -16, 1e-3, "length counted head included"); near(b[3] - b[0], 8.96, 1e-3, "dk");
  b = bb({ family: "iso4032", size: "M5" }); near(b[3] - b[0], 8, 1e-3, "across flats along X"); near(b[5], 4.7, 1e-3, "m");
  b = bb({ family: "iso7089", size: "M6" }); near(b[3] - b[0], 12, 1e-3, "d2"); near(b[5], 1.6, 1e-3, "h");
  b = bb({ family: "ball6", size: "608" }); near(b[3] - b[0], 22, 1e-3, "D"); near(b[5], 7, 1e-3, "B");
  b = bb({ family: "oring", size: "2.62", length: 10.77 }); near(b[3] - b[0], 10.77 + 2 * 2.62, 1e-3, "ID + 2 d2"); near(b[5] - b[2], 2.62, 1e-3, "d2");
  const screw = buildPart(K, mechPart({ family: "iso4762", size: "M3", length: 12 })), mesh = K.tessellate(screw.bodies[0].shape);
  assert.ok(mesh.faces.some((f) => f.type === "cylinder" && Math.abs(f.r - 1.5) < 1e-6), "the shank is a cylinder of Ø 3 : a geometric mate holds to it");
  assert.ok(mesh.faces.some((f) => f.type === "plane" && f.n[2] < -0.99 && Math.abs(f.o[2]) < 1e-6), "the bearing face under the head is a plane at z = 0, facing −Z");
});
