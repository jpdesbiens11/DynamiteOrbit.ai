/* DynamiteOrbit.ai — the cut faces of a section view, closed (JP, 9 December 2026 : « fermer les faces lors d'une vue de coupe et mettre
   la même couleur que la pièce en un peu plus pâle afin de voir que c'est coupé »). Convention : the section view of the mechanical
   modelers (SolidWorks, Inventor, Onshape) — what the plane cuts is filled, in the colour of its part — and HATCHED, as a section is on a
   drawing (JP, the same day : « un patron de la même couleur mais des hachures évidentes qui disent clairement "en vue de coupe" ») :
   thin lines at 45°, in a dark shade of the part's colour, a part's lines turned the other way from the part drawn before it. The lines
   lie on the plane, in millimetres, at a round step chosen from the zoom (about 9 px apart on the screen, halved or doubled as one zooms,
   so the lines stay where they are). The technique is three.js's own
   (example webgl_clipping_stencil), counted by parity : each closed part draws its kept half into the stencil buffer only, every surface
   flipping the count of its pixel ; an odd count is a pixel where the plane lies inside the material. A plane in the part's colour, paler,
   is then drawn on the section plane where the count is odd, and the count is cleared for the next part. Every part has its own cap, at its
   own place in the drawing order (`renderOrder`), before the parts themselves. The outline of each cut is drawn too, in the colour of the
   edges, as the modelers draw it : two parts of one colour side by side stay two (sectionSegments).
   A mesh that is not closed (a label, a model cut by a symmetry plane, a sheet) gets no cap : its count would mean nothing (meshClosed). */

import * as THREE from "../../vendor/three/three.module.min.js";

/** How much paler a cap is than its part : the share of white mixed into its colour (sRGB). */
export const CAP_LIGHT = 0.3;
/** How dark its hatch lines are : the share of black mixed into the part's colour (sRGB). */
export const HATCH_DARK = 0.6;
/** The hatch lines : how far apart on the screen (CSS px, before the step is rounded to a power of two in mm), and how wide (share of a step). */
export const HATCH = { px: 9, width: 0.24 };
const ORDER = -1e6;      // the stencil passes and the caps draw before everything else ; the parts then hide what lies behind their walls

/** The colour of the cut face of a part : its colour, paler. hex "#rrggbb" → "#rrggbb". */
export function capTone(hex, t = CAP_LIGHT) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "").trim()); if (!m) return "#d8dde2";
  const v = parseInt(m[1], 16), mix = (c) => Math.round(c + (255 - c) * Math.max(0, Math.min(1, t)));
  return "#" + [16, 8, 0].map((s) => mix((v >> s) & 255).toString(16).padStart(2, "0")).join("");
}

/** The colour of the hatch lines of a part : its colour, much darker — the same colour, drawn as on a section. hex → "#rrggbb" */
export function inkTone(hex, t = HATCH_DARK) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "").trim()); if (!m) return "#3a4048";
  const v = parseInt(m[1], 16), mix = (c) => Math.round(c * (1 - Math.max(0, Math.min(1, t))));
  return "#" + [16, 8, 0].map((s) => mix((v >> s) & 255).toString(16).padStart(2, "0")).join("");
}

/** The step of the hatch lines, in mm : a power of two near `px` pixels of the screen. mmPerPx : what one pixel shows. */
export function hatchStep(mmPerPx, px = HATCH.px) {
  if (!(mmPerPx > 0) || !Number.isFinite(mmPerPx)) return 1;
  return Math.pow(2, Math.round(Math.log2(mmPerPx * px)));
}

/** Two directions in the section plane : v, the Z of the model laid on the plane (the Y when the plane is horizontal), u = v × n.
    Seen square on, the hatches lean at 45° to the screen. n : [x, y, z], of unit length. → { u, v } */
export function planeAxes(n) {
  const up = Math.abs(n[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1], k = up[0] * n[0] + up[1] * n[1] + up[2] * n[2];
  const v0 = [up[0] - k * n[0], up[1] - k * n[1], up[2] - k * n[2]], l = Math.hypot(...v0) || 1, v = v0.map((c) => c / l);
  return { u: [v[1] * n[2] - v[2] * n[1], v[2] * n[0] - v[0] * n[2], v[0] * n[1] - v[1] * n[0]], v };
}

/** The shader of a cap : the lit material of three.js, its colour crossed by the hatch lines. Shared by every cap (one program), each with
    its own ink and direction ; the step and the axes of the plane are the viewer's, one value for all. */
export function hatchShader(shader, own, shared) {
  Object.assign(shader.uniforms, { hatchInk: own.ink, hatchDir: own.dir, hatchStep: shared.step, hatchU: shared.u, hatchV: shared.v });
  shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vHatchAt;")
    .replace("#include <project_vertex>", "#include <project_vertex>\nvHatchAt = (modelMatrix * vec4(transformed, 1.0)).xyz;");
  shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vHatchAt;\nuniform vec3 hatchInk;\nuniform float hatchDir;\nuniform float hatchStep;\nuniform vec3 hatchU;\nuniform vec3 hatchV;")
    .replace("#include <color_fragment>", `#include <color_fragment>
  float hatchT = (dot(vHatchAt, hatchU) + hatchDir * dot(vHatchAt, hatchV)) / (1.41421356 * hatchStep);
  float hatchD = abs(fract(hatchT + 0.5) - 0.5), hatchW = fwidth(hatchT);
  diffuseColor.rgb = mix(diffuseColor.rgb, hatchInk, 1.0 - smoothstep(${(HATCH.width / 2).toFixed(3)} - 0.5 * hatchW, ${(HATCH.width / 2).toFixed(3)} + 0.5 * hatchW, hatchD));`);
  return shader;
}

/** Whether a triangle mesh closes on itself — what the parity count needs. Two tests, both from the mesh alone :
    - its oriented triangles add up to no area at all (a closed surface does : what a cut or an open sheet lacks is the area of its hole) ;
    - welded where points meet, almost every edge is used an even number of times (an open tube passes the first test, not this one).
    A small share of odd edges is allowed : a zero-area triangle the kernel leaves out makes three of them, and no pixel is lost.
    → { closed, open (odd edges), edges, gap (|Σ area| / Σ |area|) } */
export function meshClosed(pos, idx) {
  const none = { closed: false, open: 0, edges: 0, gap: 1 };
  if (!pos || !idx || idx.length < 12 || pos.length < 12) return none;
  let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) { const c = pos[i + k]; if (c < lo[k]) lo[k] = c; if (c > hi[k]) hi[k] = c; }
  const diag = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]); if (!(diag > 0)) return none;
  const tol = diag * 1e-6, weld = new Int32Array(pos.length / 3), at = new Map();
  for (let v = 0; v < weld.length; v++) {
    const key = `${Math.round(pos[3 * v] / tol)},${Math.round(pos[3 * v + 1] / tol)},${Math.round(pos[3 * v + 2] / tol)}`;
    let w = at.get(key); if (w === undefined) { w = at.size; at.set(key, w); } weld[v] = w;
  }
  const n = at.size, odd = new Set(); let sx = 0, sy = 0, sz = 0, sum = 0, edges = 0;
  for (let t = 0; t + 2 < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2];
    const ux = pos[3 * b] - pos[3 * a], uy = pos[3 * b + 1] - pos[3 * a + 1], uz = pos[3 * b + 2] - pos[3 * a + 2];
    const vx = pos[3 * c] - pos[3 * a], vy = pos[3 * c + 1] - pos[3 * a + 1], vz = pos[3 * c + 2] - pos[3 * a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    sx += nx; sy += ny; sz += nz; sum += Math.hypot(nx, ny, nz);
    for (const [p, q] of [[a, b], [b, c], [c, a]]) {
      const i = weld[p], j = weld[q]; if (i === j) continue;
      const key = i < j ? i * n + j : j * n + i; edges++;
      if (odd.has(key)) odd.delete(key); else odd.add(key);
    }
  }
  const gap = sum > 0 ? Math.hypot(sx, sy, sz) / sum : 1;
  return { closed: gap <= 1e-3 && odd.size <= Math.max(0, edges * 0.02), open: odd.size, edges, gap };
}

/** Where a plane cuts a triangle mesh : the segments of its outline. n, d : the plane n·p + d = 0, in the frame of the mesh (n need not be
    of unit length). A triangle the plane crosses gives one segment, its ends on the two edges that change side. → Float32Array, 6 per segment */
export function sectionSegments(pos, idx, n, d) {
  const out = []; if (!pos || !idx) return new Float32Array(0);
  const s = (v) => n[0] * pos[3 * v] + n[1] * pos[3 * v + 1] + n[2] * pos[3 * v + 2] + d;
  const cut = (a, b, sa, sb) => { const t = sa / (sa - sb); for (let k = 0; k < 3; k++) out.push(pos[3 * a + k] + (pos[3 * b + k] - pos[3 * a + k]) * t); };
  for (let t = 0; t + 2 < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2], sa = s(a), sb = s(b), sc = s(c), pa = sa >= 0, pb = sb >= 0, pc = sc >= 0;
    if (pa === pb && pb === pc) continue;
    if (pa !== pb) cut(a, b, sa, sb); if (pb !== pc) cut(b, c, sb, sc); if (pc !== pa) cut(c, a, sc, sa);
  }
  return new Float32Array(out);
}

/** Whether an object of the view gets a cap : a part's solid — not a picture laid on a part, not a mesh that does not close. */
function cappable(o) {
  if (!o || !o.def || o.def.map || o.def.cap === false || !o.def.mesh) return false;
  if (o.closed === undefined) o.closed = meshClosed(o.def.mesh.pos, o.def.mesh.idx).closed;      // worked out once, the first time a section asks
  return o.closed;
}

/** The group of the caps : one plane, on the section plane, shared by every cap (viewer.caps). */
function capsOf(viewer) {
  if (!viewer.caps) {
    viewer.caps = new THREE.Group(); viewer.caps.matrixAutoUpdate = false; viewer.caps.name = "section-caps";
    viewer.capPlane = new THREE.PlaneGeometry(1, 1); viewer.scene.add(viewer.caps);
    viewer.capHatch = { step: { value: 1 }, u: { value: new THREE.Vector3(1, 0, 0) }, v: { value: new THREE.Vector3(0, 0, 1) } };      // shared by every cap
  }
  return viewer.caps;
}

/** Puts the caps of an object in step with the view : made when a section is on and the part closes, removed otherwise ; its colour, its
    opacity, whether it shows. Called wherever the viewer changes the state of an object (_applyState, setVisible, setColor). */
export function syncCap(viewer, o) {
  const on = !!viewer.clip && cappable(o);
  if (!on) { dropCap(viewer, o); return; }
  if (!o.cap) {
    viewer._capSlot = (viewer._capSlot || 0) + 1;
    const slot = ORDER + 2 * viewer._capSlot;
    const count = new THREE.Mesh(o.mesh.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false, depthWrite: false, depthTest: false,
      stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilFail: THREE.InvertStencilOp, stencilZFail: THREE.InvertStencilOp, stencilZPass: THREE.InvertStencilOp }));
    count.renderOrder = slot; count.raycast = () => {}; count.userData = { capOf: o.def.id };
    capsOf(viewer);
    const cap = new THREE.Mesh(viewer.capPlane, new THREE.MeshStandardMaterial({ metalness: 0.02, roughness: 0.85, side: THREE.DoubleSide,
      stencilWrite: true, stencilRef: 0, stencilFunc: THREE.NotEqualStencilFunc, stencilFail: THREE.ReplaceStencilOp, stencilZFail: THREE.ReplaceStencilOp, stencilZPass: THREE.ReplaceStencilOp }));
    cap.renderOrder = slot + 1; cap.raycast = () => {}; cap.userData = { capOf: o.def.id, ink: { value: new THREE.Color() }, dir: { value: viewer._capSlot % 2 ? 1 : -1 } };      // a part's lines lean the other way from the part before it
    const own = cap.userData, shared = viewer.capHatch; cap.material.onBeforeCompile = (shader) => hatchShader(shader, own, shared);
    cap.onAfterRender = (renderer) => renderer.clearStencil();      // the count of the next part starts from nothing
    o.group.add(count); viewer.caps.add(cap); o.cap = cap; o.capCount = count;
    viewer._capsStale = true;      // its plane laid and its outline traced before the next picture (placeCaps)
  }
  const m = o.mesh.material, see = m.opacity < 1, cm = o.cap.material;
  o.capCount.material.clippingPlanes = [viewer.clip];
  if (o.capSee !== see) {      // a transparent part : its count and its cap draw with the transparent ones, in the same order
    o.capSee = see; o.capCount.material.transparent = see; cm.transparent = see; cm.depthWrite = !see;
    o.capCount.material.needsUpdate = true; cm.needsUpdate = true;
  }
  const hex = "#" + m.color.getHexString(); cm.color.set(capTone(hex)); o.cap.userData.ink.value.set(inkTone(hex)); if (m.emissive) cm.emissive.copy(m.emissive); cm.opacity = m.opacity;
  o.cap.visible = o.group.visible;
  viewer.dirty = true;
}

/** The outline of the cut of one object, in its own frame (it follows the object exploded or dragged), lifted a hair off the cap towards
    the side that is cut away : drawn after the cap, it is never lost in it. */
function traceCap(viewer, o, lift) {
  const g = o.group.matrix.elements, n = viewer.clip.normal, c = viewer.clip.constant;
  const key = `${n.x},${n.y},${n.z},${c},${lift},${g.join(",")}`; if (key === o.capKey) return; o.capKey = key;
  const nl = [g[0] * n.x + g[1] * n.y + g[2] * n.z, g[4] * n.x + g[5] * n.y + g[6] * n.z, g[8] * n.x + g[9] * n.y + g[10] * n.z];      // Rᵀ n
  const dl = n.x * g[12] + n.y * g[13] + n.z * g[14] + c + lift, bb = o.mesh.geometry.boundingBox;
  let segs = new Float32Array(0);
  if (bb) {
    let lo = Infinity, hi = -Infinity;
    for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) { const v = nl[0] * x + nl[1] * y + nl[2] * z + dl; if (v < lo) lo = v; if (v > hi) hi = v; }
    if (lo < 0 && hi > 0) segs = sectionSegments(o.def.mesh.pos, o.def.mesh.idx, nl, dl);      // the plane meets its box : worth the look
  }
  if (!o.capLine) {
    o.capLine = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: viewer.edgeColor.clone(), transparent: true, opacity: 0.85 }));
    o.capLine.raycast = () => {}; o.capLine.userData = { capOf: o.def.id }; o.group.add(o.capLine);
  }
  o.capLine.geometry.dispose(); o.capLine.geometry = new THREE.BufferGeometry(); o.capLine.geometry.setAttribute("position", new THREE.BufferAttribute(segs, 3));
  o.capLine.material.color.copy(viewer.edgeColor);
}

/** Takes the caps of an object away (the section is off, the object is removed or no longer closes). */
export function dropCap(viewer, o) {
  if (!o || !o.cap) return;
  o.group.remove(o.capCount); o.capCount.material.dispose();
  if (o.capLine) { o.group.remove(o.capLine); o.capLine.geometry.dispose(); o.capLine.material.dispose(); o.capLine = null; }
  if (viewer.caps) viewer.caps.remove(o.cap); o.cap.material.dispose();
  o.cap = null; o.capCount = null; o.capSee = undefined; o.capKey = null; viewer.dirty = true;
}

/** Before each picture : the plane laid and the outlines traced if something moved, and the step of the hatches for the zoom of the view. */
export function capsFrame(viewer) {
  if (viewer._capsStale) placeCaps(viewer);
  if (!viewer.clip || !viewer.capHatch || !(viewer.h > 0)) return;
  viewer.capHatch.step.value = hatchStep(viewer.span / viewer.h);
}

/** Lays the plane of the caps on the section plane, large enough to cover the whole model wherever its parts stand (exploded or not),
    and traces the outline of every cut whose part or plane moved since. */
export function placeCaps(viewer) {
  viewer._capsStale = false;
  if (!viewer.clip || !viewer.caps) return;
  const bb = viewer.bbox(), c = bb.getCenter(new THREE.Vector3()), size = Math.min(1.5e5, Math.max(2000, 20 * bb.getSize(new THREE.Vector3()).length()));
  const n = viewer.clip.normal, p = c.clone().addScaledVector(n, -viewer.clip.distanceToPoint(c));
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
  viewer.caps.matrix.compose(p, q, new THREE.Vector3(size, size, 1)); viewer.caps.matrixWorldNeedsUpdate = true;
  const ax = planeAxes([n.x, n.y, n.z]); viewer.capHatch.u.value.set(...ax.u); viewer.capHatch.v.value.set(...ax.v);
  const lift = Math.max(0.03, size * 4e-6);      // the outline sits where n·p + d = −lift, on the side cut away : more than a step of the depth buffer
  for (const o of viewer.objects.values()) if (o.cap) traceCap(viewer, o, lift);
  viewer.dirty = true;
}
