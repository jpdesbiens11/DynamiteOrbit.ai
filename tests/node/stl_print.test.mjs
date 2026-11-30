// The STL for a quick prototype (v0.278.0, JP : « ajouter le format .stl à droite de export .stp pour les pièces et les assemblages pour
// faire du proto rapide de pièce plastique et métallique ») : the kernel meshes finer for a file than for the screen, an assembly is written
// where the STEP puts its parts, through its levels, and the two buttons sit right after « STEP ».
//   node --test tests/node/stl_print.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { kernel } from "./kernel_helper.mjs";
import { meshesToStl, stlStats, placedMeshes, STL_MESH, STL_MESH_ASM } from "../../web/js/cad/stl.js";
import { solveLevels, placedTree } from "../../web/js/core/assembly_logic.js";
import { matPoint } from "../../web/js/cad/vec.js";
import { METHODS, methodProblems } from "../../web/js/core/methods.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

/* the wall of a cylinder : how far the middle of each facet edge falls inside the true surface, how many facets go round, the widest of them */
function wall(mesh, r) {
  const rad = (i) => Math.hypot(mesh.pos[i * 3], mesh.pos[i * 3 + 1]), onWall = (i) => Math.abs(rad(i) - r) < 1e-3;
  let sag = 0, out = 0; const around = new Set();
  for (let i = 0; i < mesh.pos.length / 3; i++) { out = Math.max(out, rad(i) - r); if (onWall(i) && Math.abs(mesh.pos[i * 3 + 2]) < 1e-6) around.add(Math.atan2(mesh.pos[i * 3 + 1], mesh.pos[i * 3])); }
  for (let t = 0; t < mesh.idx.length; t += 3) for (let k = 0; k < 3; k++) {
    if (mesh.faces[mesh.faceOf[t / 3]].type !== "cylinder") continue;      // the facets of the wall, not the chords of the two discs
    const a = mesh.idx[t + k], b = mesh.idx[t + ((k + 1) % 3)];
    if (!onWall(a) || !onWall(b)) continue;
    sag = Math.max(sag, r - Math.hypot((mesh.pos[a * 3] + mesh.pos[b * 3]) / 2, (mesh.pos[a * 3 + 1] + mesh.pos[b * 3 + 1]) / 2));
  }
  const ang = [...around].sort((x, y) => x - y), gaps = ang.map((x, k) => (k ? x - ang[k - 1] : x + 2 * Math.PI - ang[ang.length - 1]));
  return { sag, out, around: ang.length, widest: (Math.max(...gaps) * 180) / Math.PI };
}

test("a file is meshed finer than the screen : 0.02 mm and 2° between facets, inside what the page read publishes for a mechanical part", async () => {
  assert.equal(STL_MESH.deflection, 0.02); assert.equal(STL_MESH.facet, 2); assert.ok(Math.abs(STL_MESH.angle - Math.PI / 45) < 1e-12, "4° asked of the kernel for 2° between facets");
  const src = METHODS.find((m) => m.id === "stl-mesh"); assert.ok(src, "its source is in the register"); assert.equal(src.how, "read"); assert.match(src.title, /Alibre/);
  assert.ok(STL_MESH.deflection >= 0.01 && STL_MESH.deflection <= 0.05, "chord height of a mechanical part : 0.01–0.05 mm");
  assert.ok(STL_MESH.facet >= 1 && STL_MESH.facet <= 3, "normal deviation of a general print : 1–3°");
  assert.deepEqual(methodProblems().filter((p) => p.startsWith("stl-mesh")), []);
  /* an assembly in one file is the whole product : the large prints (0.1–0.3 mm) and large models (3–10°) of the same page */
  assert.ok(STL_MESH_ASM.deflection >= 0.1 && STL_MESH_ASM.deflection <= 0.3 && STL_MESH_ASM.facet >= 3 && STL_MESH_ASM.facet <= 10);
  assert.ok(Math.abs(STL_MESH_ASM.angle - (2 * STL_MESH_ASM.facet * Math.PI) / 180) < 1e-12, "twice the facet asked of the kernel");

  const K = await kernel();
  /* a shaft, Ø20 × 150 : the screen meshes a part of this size at 0.15 mm ; the same shape meshed again for the file */
  const cyl = K.cylinder([0, 0, 0], [0, 0, 1], 10, 150), screen = K.tessellate(cyl), fine = K.tessellate(cyl, STL_MESH.deflection, STL_MESH.angle);
  const S = wall(screen, 10), F = wall(fine, 10);
  assert.ok(screen.deflection > 0.1 && S.around < 64, `the screen : ${S.around} facets, ${S.sag.toFixed(3)} mm of flats on a radius of 10 mm`);
  assert.ok(F.sag <= STL_MESH.deflection && F.sag < S.sag / 10, `the file stays within ${STL_MESH.deflection} mm of the surface (${F.sag.toFixed(4)} mm)`);
  assert.ok(F.out < 1e-4, "no vertex outside the surface");
  assert.ok(F.around >= 180 && F.widest <= STL_MESH.facet + 1e-3, `${F.around} facets round, none wider than ${STL_MESH.facet}° (${F.widest.toFixed(3)}°)`);
  const st = stlStats(meshesToStl(fine, { name: "CYL" }));
  assert.equal(st.triangles, fine.idx.length / 3);
  [-10, -10, 0, 10, 10, 150].forEach((v, k) => assert.ok(Math.abs(st.bbox[k] - v) < 1e-3, `bbox[${k}]`));
  const A = wall(K.tessellate(cyl, STL_MESH_ASM.deflection, STL_MESH_ASM.angle), 10);
  assert.ok(A.around >= 72 && A.widest <= STL_MESH_ASM.facet + 1e-3 && A.around < F.around, `the assembly : ${A.around} facets round, none wider than ${STL_MESH_ASM.facet}°`);
  /* a small part : the screen already meshes it at 0.02 mm — the file must not keep the screen's mesh for that (the mesher is incremental) */
  const pin = K.cylinder([0, 0, 0], [0, 0, 1], 1.5, 10), small = wall(K.tessellate(pin), 1.5), again = wall(K.tessellate(pin, STL_MESH.deflection, STL_MESH.angle), 1.5);
  assert.ok(small.around < 64 && again.around >= 180, `a pin Ø3 : ${small.around} facets on the screen, ${again.around} in the file`);
  K.flush();
});

/* the levels of asm_levels_out.test.mjs : BASE carries the module SUB twice, a cap P3 placed at this level ; what is Off is left out */
const up = (id, x, y, z, key) => ({ id, name: id, type: "planar", side: "A", key, params: {}, opts: {}, frame: { o: [x, y, z], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1] } });
const down = (id, x, y, z, key) => ({ id, name: id, type: "planar", side: "B", key, params: {}, opts: {}, frame: { o: [x, y, z], u: [1, 0, 0], v: [0, -1, 0], n: [0, 0, -1] } });
const part = (interfaces, mass = 10) => ({ interfaces, bodies: [], bbox: [0, 0, 0, 10, 10, 5], mass, cog: [5, 5, 2.5] });
const built = { BASE: part([up("IF1", 0, 0, 10, "k1"), up("IF2", 50, 0, 10, "k1")], 100), P1: part([down("IF1", 0, 0, 0, "k1"), up("IF3", 0, 0, 5, "k3")]), P2: part([down("IF3", 0, 0, 0, "k3")], 4), P3: part([], 2) };
const SUB = { id: "SUB", name: "Module", instances: [{ id: "i1", part: "P1", fixed: true }, { id: "i2", part: "P2" }, { id: "i3", part: "P3", off: true }], mates: [{ id: "M1", a: { inst: "i1", iface: "IF3" }, b: { inst: "i2", iface: "IF3" } }] };
const TOP = { id: "TOP", name: "Produit", instances: [{ id: "i1", part: "BASE", fixed: true }, { id: "s1", asm: "SUB" }, { id: "s2", asm: "SUB" }, { id: "i4", part: "P3", placement: { t: [0, 80, 0], r: [0, 0, 0] } }, { id: "i5", part: "P1", off: true }],
  mates: [{ id: "J1", a: { inst: "i1", iface: "IF1" }, b: { inst: "s1~i1", iface: "IF1" } }, { id: "J2", a: { inst: "i1", iface: "IF2" }, b: { inst: "s2~i1", iface: "IF1" } }] };
const MID = { id: "MID", name: "Étage", instances: [{ id: "a", asm: "SUB", placement: { t: [0, 0, 30], r: [0, 0, 0] } }, { id: "b", part: "P3", fixed: true }], mates: [] };
const BIG = { id: "BIG", name: "Machine", instances: [{ id: "m", asm: "MID", placement: { t: [200, 0, 0], r: [0, 0, 90] } }], mates: [] };
const ASMS = [SUB, TOP, MID, BIG], find = (id) => ASMS.find((a) => a.id === id) || null;
const itemsOf = (tree) => tree.map((n) => (n.asm ? { key: `asm:${n.asm}`, matrix: n.matrix, children: itemsOf(n.children) } : { key: n.part, matrix: n.matrix }));      // as core/asm_scene.js stepItems makes them

test("an assembly : each part where the solved assembly puts it, through two levels — a part placed twice is two copies of one mesh", () => {
  const tri = Object.fromEntries(Object.keys(built).map((k, n) => [k, [{ pos: new Float32Array([n, 0, 0, n + 1, 0, 0, n, 1, 0]), idx: new Uint32Array([0, 1, 2]) }]]));
  for (const asm of [TOP, BIG]) {
    const out = placedMeshes(itemsOf(placedTree(asm, built, find)), (k) => tri[k]), { asm: opened, sol } = solveLevels(asm, built, find);
    assert.equal(out.length, opened.instances.length, `${asm.id} : one mesh per part placed, what is Off left out`);
    for (const key of Object.keys(built)) {
      const got = out.filter((m) => m.pos === tri[key][0].pos).map((m) => matPoint(m.matrix, [1, 2, 3]).map((x) => x.toFixed(6)).join(" ")).sort();
      const want = opened.instances.filter((i) => i.part === key).map((i) => matPoint(sol.placements[i.id], [1, 2, 3]).map((x) => x.toFixed(6)).join(" ")).sort();
      assert.deepEqual(got, want, `${asm.id} : ${key} where the solver puts it`);
    }
  }
  assert.equal(placedMeshes(itemsOf(placedTree(TOP, built, find)), (k) => tri[k]).filter((m) => m.pos === tri.P1[0].pos).length, 2, "the module twice : its P1 twice, the one at Off not at all");
  assert.deepEqual(placedMeshes([{ key: "GONE", matrix: null }], () => null), [], "a part without a mesh adds nothing");
});

test("an assembly with real meshes : the file's box is that of the parts where they are", async () => {
  const K = await kernel(), box = K.tessellate(K.box([0, 0, 0], [10, 20, 5]), STL_MESH.deflection, STL_MESH.angle);
  const move = (x, y, z, turn = false) => (turn ? [0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1, 0, x, y, z, 1] : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  const items = [{ key: "B", matrix: null }, { key: "asm:S", matrix: move(100, 0, 0, true), children: [{ key: "B", matrix: move(0, 0, 10) }] }];      // a sub-assembly turned a quarter round Z, its box raised by 10 inside it
  const st = stlStats(meshesToStl(placedMeshes(items, (k) => (k === "B" ? [box] : null)), { name: "ASM" }));
  assert.equal(st.triangles, 2 * (box.idx.length / 3));
  [-0, 0, 0, 100, 20, 15].forEach((v, k) => assert.ok(Math.abs(st.bbox[k] - [0, 0, 0, 100, 20, 15][k]) < 1e-3, `bbox[${k}] = ${st.bbox[k]}`));
  K.flush();
});

test("wired : « STL » right after « STEP » in the Part studio and the Assembly ; one maker ; « Partager » lists it", () => {
  const part = read("web/js/modules/part_studio.js"), asm = read("web/js/modules/assembly.js");
  assert.match(part, /btn\("STEP", [\s\S]*?\n\s+btn\("STL", [^\n]*makeArtifact\(s\.id, "stl"\)[\s\S]*?download\(f\.name, f\.bytes, f\.mime\)[^\n]*icon: "stl", cls: "stl-out"[^\n]*\n\s+btn\("Supprimer"/, "the part : right after STEP, the artefact of the part (named after its variant)");
  assert.match(asm, /btn\("STEP", \(\) => exportStep\(\)[^\n]*\n\s+btn\("STL", \(\) => exportStl\(\), \{ small: true, icon: "stl", cls: "asm-stl-out"[^\n]*\n\s+btn\("Envoyer vers Onshape"/, "the assembly : right after STEP");
  assert.match(asm, /const items = stepItems\(asm\(\), st\.ctx\.built\)[^\n]*\n[^\n]*asmStl\(items, /, "the parts the STEP writes, where it writes them");
  assert.match(asm, /download\(`\$\{id\}\$\{tagNow\(\)\}\.stl`, bytes, "model\/stl"\)/, "the file says which variant of the assembly it is");
  assert.match(asm, /label: "Assemblage : exporter le STL"[^}]*run: exportStl \}/);
  assert.match(read("web/js/core/artifacts.js"), /key: "stl"[^\n]*\n\s+make: async \(spec, out\) => partStl\(spec, out\.at\)/, "Drive, the full folder and a frozen revision write the same STL");
  const out = read("web/js/core/stl_out.js"); assert.match(out, /partStl[\s\S]*?kernel\.mesh\(key, STL_MESH\)/); assert.match(out, /asmStl[\s\S]*?kernel\.mesh\(key, STL_MESH_ASM\)/); assert.match(out, /placedMeshes\(items, /);
  assert.match(read("web/js/cad/worker.js"), /mesh\(\{ key, deflection, angle \}\) \{[\s\S]*?K\.tessellate\(b\.shape, deflection, angle\)/);
  assert.match(read("web/js/cad/client.js"), /mesh: \(key, tol\) => call\("mesh", \{ key, deflection: tol\.deflection, angle: tol\.angle \}\)/);
  assert.match(read("web/js/cad/occ.js"), /function tessellate\(shape, deflection, angle\)[\s\S]*?BRepMesh_IncrementalMesh\(shape, defl, false, angle \|\| 0\.35, false\)/, "the screen keeps its mesh");
  assert.match(read("web/js/core/share_ui.js"), /const EXPORT_ICONS = \[[^\]]*"stl"[^\]]*\]/, "an export with the STL pictogram is in « Partager »");
});
