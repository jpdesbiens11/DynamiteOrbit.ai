/* The seat of a screw head on side A of a bolt pattern — a counterbore, a countersink — is cut on the FAR face of the part, where the head
   is, not on the face of the joint ; with a numeric depth (a flange in a bigger part), on the plane that far into the part. Found by the
   Assembler (v0.303.0) when « Poser les vis » put the heads on a face that had no seat. The part built by the real kernel, and in FeatureScript. */
import test from "node:test";
import assert from "node:assert/strict";
import { kernel } from "./kernel_helper.mjs";
import { buildPart } from "../../web/js/cad/build.js";
import { compileInterface, farFace } from "../../web/js/cad/interfaces.js";
import { toFeatureScript } from "../../web/js/cad/featurescript.js";

const plate = (face, head, depth = "through") => ({ dw: "part/1", id: "P", name: "Plaque", material: "AL6061-T6", process: "cnc", features: [{ op: "box", size: [60, 40, 10] }],
  interfaces: [{ id: "IF1", type: "bolt_pattern", key: "k", side: "A", face, at: [30, 20], level: face === "-Z" ? 0 : 10, params: { screw: "M4", pattern: { type: "single" } }, opts: { head, depth } }] });

test("the counterbore and the countersink of side A are cut on the far face — through, or on the plane at a numeric depth", async () => {
  assert.equal(farFace("-Z"), "+Z"); assert.equal(farFace("+X"), "-X");
  for (const [face, level] of [["-Z", 0], ["+Z", 10]]) { const f = compileInterface(plate(face, "cbore").interfaces[0], level).features[0];
    assert.equal(f.face, farFace(face), `${face} : drilled from the far face`); assert.equal(f.start, undefined, "through : from the outside of the far face"); }
  const flange = compileInterface(plate("-Z", "cbore", 6).interfaces[0], 0).features[0]; assert.deepEqual([flange.face, flange.start], ["+Z", 6], "6 mm into the part : the plane at z = 6");
  assert.equal(compileInterface(plate("-Z", "none").interfaces[0], 0).features[0].face, "-Z", "a plain clearance hole is unchanged");
  const K = await kernel();
  for (const [face, head] of [["-Z", "cbore"], ["-Z", "csink"], ["+Z", "cbore"]]) {
    const b = buildPart(K, plate(face, head)), m = K.tessellate(b.bodies[0].shape), far = face === "-Z" ? 10 : 0;
    assert.deepEqual(b.log.filter((l) => l.level === "error").map((l) => l.msg), [], `${face} ${head}`);
    const big = m.faces.filter((x) => x.type === "cone" || (x.type === "cylinder" && x.r > 2.3));      // the counterbore (wider than the Ø 4.5 hole) or the cone of the countersink
    assert.ok(big.length && big.every((x) => Math.abs(x.c[2] - far) < 3.5), `${face} ${head} : the seat by the far face (z = ${far}) : ${big.map((x) => x.c[2].toFixed(2))}`);
  }
  const fs = toFeatureScript(plate("-Z", "cbore")).code; assert.match(fs, /dwLevel\(context, dwMain, 2, true\)/, "FeatureScript : from the top of the part"); assert.match(fs, /cbore/);
});
