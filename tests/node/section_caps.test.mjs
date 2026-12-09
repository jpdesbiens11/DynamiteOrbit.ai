/* A section closes what it cuts (JP, 9 December 2026) : the colour of a cut face, whether a mesh closes, the outline of a cut, and the caps
   an object of the view receives — made, coloured, laid on the plane, traced, taken away.
     node --test tests/node/section_caps.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as THREE from "../../web/vendor/three/three.module.min.js";
import { CAP_LIGHT, HATCH, capTone, inkTone, hatchStep, planeAxes, hatchShader, meshClosed, sectionSegments, syncCap, dropCap, placeCaps, capsFrame } from "../../web/js/core/section_caps.js";
import { boxMesh, cylMesh } from "../../web/js/analysis/physics/scene3d.js";

test("the cut face of a part : its colour, paler", () => {
  assert.equal(capTone("#000000", 0.5), "#808080"); assert.equal(capTone("#ffffff"), "#ffffff"); assert.equal(capTone("#2b6cb0", 0), "#2b6cb0");
  const c = capTone("#c08a20"), ch = (h, i) => parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16);
  for (let i = 0; i < 3; i++) assert.ok(ch(c, i) > ch("#c08a20", i), "every channel nearer white");
  assert.ok(ch(c, 0) > ch(c, 2), "still the hue of the part : gold stays gold, paler");
  assert.equal(capTone("rgb(1,2,3)"), "#d8dde2", "a colour it cannot read : a light grey"); assert.ok(CAP_LIGHT > 0.2 && CAP_LIGHT < 0.6);
});

test("the hatches : a dark shade of the part's colour, a round step for the zoom, lines that lean at 45° on the plane", () => {
  assert.equal(inkTone("#ffffff", 0.5), "#808080"); assert.equal(inkTone("#c08a20", 0), "#c08a20"); assert.equal(inkTone("bleu"), "#3a4048");
  const ch = (h, i) => parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16), ink = inkTone("#c08a20"), cap = capTone("#c08a20");
  for (let i = 0; i < 3; i++) assert.ok(ch(cap, i) - ch(ink, i) > 80, "the lines stand out from the face they cross");
  assert.ok(ch(ink, 0) > ch(ink, 2), "the same colour, darker : gold lines on gold");
  assert.equal(hatchStep(1 / 9), 1, "9 px a millimetre : 1 mm"); assert.equal(hatchStep(0.5), 4, "0,5 mm a pixel : 4,5 mm → 4 mm"); assert.equal(hatchStep(0.01), 0.125, "zoomed in : a fraction of a millimetre, still a power of two");
  assert.equal(hatchStep(2 * 0.5) / hatchStep(0.5), 2, "zoomed out twice : every other line stays where it was"); assert.equal(hatchStep(0), 1); assert.ok(HATCH.px >= 6 && HATCH.width > 0 && HATCH.width < 0.5);
  for (const n of [[0, 0, 1], [0, -1, 0], [1, 0, 0], [0, 0.6, 0.8]]) {
    const { u, v } = planeAxes(n), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    assert.ok(Math.abs(dot(u, n)) < 1e-9 && Math.abs(dot(v, n)) < 1e-9 && Math.abs(dot(u, v)) < 1e-9, "two directions in the plane, square to each other");
    assert.ok(Math.abs(Math.hypot(...u) - 1) < 1e-9 && Math.abs(Math.hypot(...v) - 1) < 1e-9);
  }
  const fy = planeAxes([0, -1, 0]); assert.deepEqual([...fy.u, ...fy.v].map((c) => c + 0), [1, 0, 0, 0, 0, 1], "a Y cut seen from the front : X across, Z up — the lines at 45° on the screen");
  const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader }, own = { ink: { value: 1 }, dir: { value: -1 } }, shared = { step: { value: 2 }, u: { value: 3 }, v: { value: 4 } };
  hatchShader(sh, own, shared);
  assert.match(sh.vertexShader, /vHatchAt = \(modelMatrix/, "the anchors of the shader of three.js r169 are found : the hatch is in"); assert.match(sh.fragmentShader, /diffuseColor\.rgb = mix\(diffuseColor\.rgb, hatchInk/); assert.match(sh.fragmentShader, /uniform float hatchStep;/);
  assert.equal(sh.uniforms.hatchInk, own.ink); assert.equal(sh.uniforms.hatchStep, shared.step, "one step for every cap : the viewer's");
});

/** A mesh without some of its triangles, or with some turned over. */
const edit = (m, { drop = [], flip = [] } = {}) => {
  const idx = []; for (let t = 0; t < m.idx.length / 3; t++) { if (drop.includes(t)) continue; const [a, b, c] = [m.idx[3 * t], m.idx[3 * t + 1], m.idx[3 * t + 2]]; idx.push(...(flip.includes(t) ? [a, c, b] : [a, b, c])); }
  return { ...m, idx: new Uint32Array(idx) };
};
/** An open tube : the side of a cylinder, its two ends left out. */
function tube(r, L, n = 24) {
  const pos = [], idx = [];
  for (let k = 0; k < n; k++) { const q = (2 * Math.PI * k) / n; pos.push(r * Math.cos(q), r * Math.sin(q), 0, r * Math.cos(q), r * Math.sin(q), L); }
  for (let k = 0; k < n; k++) { const a = 2 * k, b = 2 * ((k + 1) % n); idx.push(a, b, b + 1, a, b + 1, a + 1); }
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx) };
}

test("a mesh that closes, and one that does not : what the parity count needs", () => {
  const box = boxMesh([0, 0, 0], [10, 20, 5]), cyl = cylMesh([0, 0, 0], [0, 0, 30], 4);
  const b = meshClosed(box.pos, box.idx); assert.equal(b.closed, true, "a box, its faces kept apart (welded where points meet)"); assert.equal(b.open, 0); assert.ok(b.gap < 1e-6);
  assert.equal(meshClosed(cyl.pos, cyl.idx).closed, true, "a cylinder closed at both ends");
  const cut = meshClosed(edit(box, { drop: [0, 1] }).pos, edit(box, { drop: [0, 1] }).idx); assert.equal(cut.closed, false, "a box with a face missing, like a model cut by a symmetry plane"); assert.ok(cut.gap > 0.05 && cut.open === 4);
  const t = tube(5, 40), tt = meshClosed(t.pos, t.idx); assert.ok(tt.gap < 1e-6, "an open tube adds up to no area…"); assert.equal(tt.closed, false, "…but its rims are edges used once");
  assert.equal(meshClosed(edit(box, { flip: [0, 1] }).pos, edit(box, { flip: [0, 1] }).idx).closed, false, "a face turned inside out : not taken for closed");
  const sheet = { pos: new Float32Array([0, 0, 0, 10, 0, 0, 10, 10, 0, 0, 10, 0]), idx: new Uint32Array([0, 1, 2, 0, 2, 3]) }; assert.equal(meshClosed(sheet.pos, sheet.idx).closed, false, "a sheet without thickness");
  assert.equal(meshClosed(null, null).closed, false); assert.equal(meshClosed(new Float32Array(9), new Uint32Array([0, 1, 2])).closed, false);
});

test("the outline of a cut : where the plane crosses the triangles", () => {
  const box = boxMesh([0, 0, 0], [10, 20, 6]), segs = sectionSegments(box.pos, box.idx, [0, 0, 1], -1);      // z = 1
  assert.equal(segs.length % 6, 0); let len = 0;
  for (let i = 0; i < segs.length; i += 6) { assert.ok(Math.abs(segs[i + 2] - 1) < 1e-6 && Math.abs(segs[i + 5] - 1) < 1e-6, "on the plane"); len += Math.hypot(segs[i + 3] - segs[i], segs[i + 4] - segs[i + 1]); }
  assert.ok(Math.abs(len - 60) < 1e-4, `the perimeter of the 10 × 20 section : ${len}`);
  assert.equal(sectionSegments(box.pos, box.idx, [0, 0, 1], -10).length, 0, "a plane that misses the part : no outline");
  const tilted = sectionSegments(box.pos, box.idx, [0, 0, 2], -2); assert.equal(tilted.length, segs.length, "n need not be of unit length");
});

/** A stand-in for the viewer : what core/section_caps.js reads of it, with real three.js objects. */
function fakeViewer(defs) {
  const v = { scene: new THREE.Scene(), root: new THREE.Group(), objects: new Map(), clip: null, edgeColor: new THREE.Color("#26323f"), dirty: false };
  v.scene.add(v.root);
  v.bbox = () => { const bb = new THREE.Box3(); v.root.updateMatrixWorld(true); for (const o of v.objects.values()) bb.union(new THREE.Box3().copy(o.mesh.geometry.boundingBox).applyMatrix4(o.group.matrixWorld)); return bb; };
  for (const d of defs) {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(d.mesh.pos, 3)); g.setIndex(new THREE.BufferAttribute(d.mesh.idx, 1)); g.computeBoundingBox();
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: d.color || "#3366cc", transparent: (d.opacity ?? 1) < 1, opacity: d.opacity ?? 1 })), group = new THREE.Group(); group.matrixAutoUpdate = false; group.add(mesh);
    if (d.at) group.matrix.makeTranslation(...d.at);
    v.root.add(group); v.objects.set(d.id, { group, mesh, def: d });
  }
  return v;
}

test("the caps of the view : made where a section is on, in the part's colour, laid on the plane, traced, then taken away", () => {
  const box = boxMesh([0, 0, 0], [10, 10, 10]), open = edit(box, { drop: [0, 1] });
  const v = fakeViewer([{ id: "a", mesh: box, color: "#c08a20" }, { id: "b", mesh: box, color: "#202020", at: [30, 0, 0], opacity: 0.4 }, { id: "lbl", mesh: box, map: {} }, { id: "open", mesh: open }]);
  for (const o of v.objects.values()) syncCap(v, o);
  assert.ok([...v.objects.values()].every((o) => !o.cap), "no section : no cap");
  v.clip = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1);      // keeps z ≤ 1
  for (const o of v.objects.values()) syncCap(v, o);
  const A = v.objects.get("a"), B = v.objects.get("b");
  assert.ok(A.cap && B.cap, "a closed part has its cap"); assert.equal(v.objects.get("lbl").cap, undefined, "a picture laid on a part : none"); assert.ok(!v.objects.get("open").cap, "a mesh that does not close : none");
  assert.equal(A.cap.material.color.getHexString(), capTone("#c08a20").slice(1), "the part's colour, paler");
  assert.equal(A.cap.userData.ink.value.getHexString(), inkTone("#c08a20").slice(1), "its hatch lines : the part's colour, darker"); assert.equal(typeof A.cap.material.onBeforeCompile, "function");
  assert.equal(A.cap.userData.dir.value, -B.cap.userData.dir.value, "the lines of a part lean the other way from those of the part before it");
  assert.ok(A.capCount.renderOrder < A.cap.renderOrder && A.cap.renderOrder < B.capCount.renderOrder, "each part counts, then paints, before the next one counts");
  assert.ok(A.cap.renderOrder < 0, "before the parts themselves");
  assert.equal(A.capCount.material.colorWrite, false); assert.equal(A.capCount.material.stencilZPass, THREE.InvertStencilOp); assert.equal(A.capCount.material.side, THREE.DoubleSide);
  assert.deepEqual(A.capCount.material.clippingPlanes, [v.clip], "the count sees the kept half only");
  assert.equal(A.cap.material.stencilFunc, THREE.NotEqualStencilFunc); assert.ok(!A.cap.material.clippingPlanes, "the cap lies on the plane : never clipped by it");
  assert.equal(B.cap.material.transparent, true); assert.equal(B.cap.material.opacity, 0.4); assert.equal(B.capCount.material.transparent, true, "a transparent part : its count draws with the transparent ones");
  assert.equal(A.cap.material.transparent, false);
  const hits = []; A.cap.raycast(new THREE.Raycaster(), hits); A.capCount.raycast(new THREE.Raycaster(), hits); assert.equal(hits.length, 0, "a click picks the part, not its cap");
  assert.ok(v._capsStale, "laid on the plane before the next picture");
  v.span = 90; v.h = 900; capsFrame(v); assert.equal(v._capsStale, false, "laid before the picture"); assert.equal(v.capHatch.step.value, 1, "90 mm on 900 px : a line every millimetre");
  assert.deepEqual(v.capHatch.v.value.toArray(), [0, 1, 0], "a horizontal plane : the hatch axes are X and Y");
  const p = new THREE.Vector3().setFromMatrixPosition(v.caps.matrix); assert.ok(Math.abs(v.clip.distanceToPoint(p)) < 1e-9, "the plane of the caps lies on the section plane");
  const nz = new THREE.Vector3(0, 0, 1).applyQuaternion(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(v.caps.matrix))); assert.ok(Math.abs(Math.abs(nz.z) - 1) < 1e-9, "square to it");
  const segs = A.capLine.geometry.getAttribute("position").array; let len = 0; for (let i = 0; i < segs.length; i += 6) len += Math.hypot(segs[i + 3] - segs[i], segs[i + 4] - segs[i + 1]);
  assert.ok(Math.abs(len - 40) < 1e-3, `the outline of the 10 × 10 cut : ${len}`); assert.ok(segs[2] > 1 && segs[2] < 1.1, "a hair on the side cut away (z > 1 here : n = −z)");
  const bSegs = B.capLine.geometry.getAttribute("position").array; assert.ok(bSegs.length > 0 && Math.abs(bSegs[0]) <= 5 + 1e-6, "traced in the frame of its object : it follows the object moved");
  const before = A.capLine.geometry; placeCaps(v); assert.equal(A.capLine.geometry, before, "nothing moved : not traced again");
  A.group.matrix.makeTranslation(0, 0, 50); placeCaps(v); assert.equal(A.capLine.geometry.getAttribute("position").count, 0, "moved out of the plane : no outline");
  A.mesh.material.color.set("#000000"); A.mesh.material.opacity = 0.5; syncCap(v, A); assert.equal(A.cap.material.color.getHexString(), capTone("#000000").slice(1)); assert.equal(A.cap.material.transparent, true);
  A.group.visible = false; syncCap(v, A); assert.equal(A.cap.visible, false, "a hidden part : its cap too");
  v.clip = null; for (const o of v.objects.values()) syncCap(v, o);
  assert.ok([...v.objects.values()].every((o) => !o.cap && !o.capCount && !o.capLine), "the section off : nothing left"); assert.equal(v.caps.children.length, 0);
  assert.ok([...v.objects.values()].every((o) => o.group.children.length === 1), "the groups hold their mesh alone again");
  dropCap(v, A); dropCap(v, null);      // twice, or nothing : no harm
});

test("the view asks the engine for a stencil buffer, and every state change of an object passes by its cap", () => {
  const src = readFileSync(new URL("../../web/js/core/viewer.js", import.meta.url), "utf8");
  assert.match(src, /new THREE\.WebGLRenderer\(\{[^}]*stencil: true/, "without it, three.js r169 has no stencil and no cap is drawn");
  for (const where of ["_applyState(o) {", "setVisible(id, on)", "setColor(id, color)"]) { const at = src.indexOf(where); assert.ok(at >= 0 && src.slice(at, at + 520).includes("syncCap(this, o)"), where); }
  assert.match(src, /dropCap\(this, o\);\s*o\.group\.traverse/, "a removed object takes its cap away"); assert.match(src, /placeCaps\(this\)/);
});
