/* Geometric mates in the round trips (core/uid.js TRACKED.assembly.geomates) : each one has its stable uid, written once, kept when it is
   renamed ; a copy gets its own ; the exchange package written and read back gives the same geomates with the same uids. */
import test from "node:test";
import assert from "node:assert/strict";
import { ensureUids, elementsOf, isUid } from "../../web/js/core/uid.js";
import { exchangeFiles, valueOfDoc } from "../../web/js/core/exchange.js";
import { fromDwiz } from "../../web/js/core/dwiz.js";
import { copyGeoMate } from "../../web/js/core/geo_mates.js";

const part = (id) => ({ dw: "part/1", id, name: id, material: "AL6061-T6", process: "cnc", features: [{ op: "box", id: "b", size: [20, 20, 10] }] });
const project = () => ({ id: "P", name: "Essai", parts: [part("A"), part("B")], assemblies: [{ dw: "assembly/1", id: "ASM", name: "Ensemble", instances: [{ id: "a", part: "A", fixed: true }, { id: "b", part: "B" }], mates: [],
  geomates: [{ id: "M1", kind: "coincident", a: { inst: "b", ref: { kind: "face", geo: "plane", body: "main", by: { op: "side", t: "-Z" } } }, b: { inst: "a", ref: { kind: "face", geo: "plane", body: "main", by: { op: "side", t: "+Z" } } }, aligned: false },
    { id: "M2", kind: "concentric", a: { inst: "b", ref: { kind: "edge", geo: "circle", body: "main" } }, b: { inst: "a", ref: { kind: "edge", geo: "circle", body: "main" } }, off: true }] }] });

test("a geometric mate has its stable uid, like a mate of interfaces ; a copy has its own", () => {
  const p = project(); ensureUids(p); const g = p.assemblies[0].geomates;
  assert.ok(g.every((m) => isUid(m.uid)) && g[0].uid !== g[1].uid, "each geomate its uid");
  assert.deepEqual(elementsOf("assembly", p.assemblies[0]).filter((e) => e.list === "geomates").map((e) => [e.key, e.uid]), g.map((m) => [m.id, m.uid]), "elementsOf follows them by id");
  const was = g[0].uid; g[0].id = "M9"; ensureUids(p); assert.equal(g[0].uid, was, "written once : it stays when the id changes");
  const c = copyGeoMate(g[0], "M3"); assert.ok(!c.uid && c.off, "a copy is a new element"); g.push(c); ensureUids(p); assert.ok(isUid(c.uid) && c.uid !== was);
});

test("the exchange package written and read back gives the same geomates, with their uids", () => {
  const p = project(); ensureUids(p); const { manifest, files } = exchangeFiles(p, { when: "2026-12-06T00:00:00.000Z" }), l = manifest.artefacts.find((x) => x.key === "assembly:ASM");
  const back = valueOfDoc("assembly", fromDwiz(files.find((f) => f.name === l.file).text));
  assert.deepEqual(back.geomates.map((m) => [m.id, m.uid, m.kind, !!m.off]), p.assemblies[0].geomates.map((m) => [m.id, m.uid, m.kind, !!m.off]));
  assert.deepEqual(back.geomates[0].a.ref, p.assemblies[0].geomates[0].a.ref, "the faces named as they were");
});
