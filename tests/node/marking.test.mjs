/* The marking of a part (JP, 6 décembre 2026 : « le logo DynamiteOrbit.ai sur le couvercle… dans les bonnes couleurs » ; « une fenêtre transparente
   ou une étiquette transparente avec les indications des LED ») : what it is made with, its picture (the mark in its colours, legends, windows),
   its patch on the face, what the guide says, the drawing, the .dwiz exact, the overlay as a part.   node --test tests/node/marking.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { kernel } from "./kernel_helper.mjs";
import { buildPart } from "../../web/js/cad/build.js";
import { MARK_PROCESSES, MARK_ICONS, brandMarking, ledOverlay, tidyMarking, markingsOf, markingSvg, markingPatch, markingCorners, markingChecks, markingRows, overlayPart, nextMarkId } from "../../web/js/core/marking.js";
import { LOGO } from "../../web/js/core/brand.js";
import { toDwiz, fromDwiz } from "../../web/js/core/dwiz.js";
import { noteList } from "../../web/js/draw/part_drawing.js";
import { partIssues } from "../../web/js/core/guide_checks.js";
import { glossary } from "../../web/js/core/terms.js";

const lid = () => ({ dw: "part/1", id: "LID", name: "Couvercle", material: "PC", process: "injection_molding", features: [{ op: "box", size: [120, 80, 3], at: [0, 0, 0] }],
  marking: [brandMarking("M1", { on: { p: [60, 50, 3], n: [0, 0, 1] } }), ledOverlay("M2", { on: { p: [60, 20, 3], n: [0, 0, 1] } })] });

test("processes : each one its trade name, its gloss, what it is, the smallest text it holds — and only a film carries windows", () => {
  for (const [k, P] of Object.entries(MARK_PROCESSES)) { assert.ok(P.label && P.fr && P.text && P.minText > 0 && /^#[0-9a-f]{6}$/.test(P.color), k); }
  assert.deepEqual(Object.entries(MARK_PROCESSES).filter(([, P]) => P.windows).map(([k]) => k), ["label", "overlay"]);
  for (const I of Object.values(MARK_ICONS)) assert.match(I.d, /^M/);
  assert.equal(nextMarkId([{ id: "M1" }, { id: "M4" }]), "M5");
});

test("the picture : the mark in its colours, the legends ON / OFF / ERROR / STBY, four clear windows — at scale", () => {
  const svg = markingSvg(tidyMarking(brandMarking("M1")));
  for (const c of [LOGO.blue, LOGO.yellow, LOGO.orange]) assert.ok(svg.includes(c), `the mark in its colour ${c}`);
  assert.match(svg, /width="60mm" height="18mm"/);
  const o = markingSvg(tidyMarking(ledOverlay("M2")));
  for (const w of ["ON", "OFF", "ERROR", "STBY"]) assert.ok(o.includes(`>${w}<`), w);
  assert.equal((o.match(/fill-opacity="0.08"/g) || []).length, 4, "four clear windows");
  const laser = markingSvg(tidyMarking({ ...brandMarking("M3"), process: "laser" })); assert.ok(laser.includes("#2b2f35"), "the laser marks in one tint");
});

test("on the face : the patch lies on it, lifted by what its process lays ; its corners ; the build carries the markings", async () => {
  const L = markingsOf(lid()), m1 = L[0], m2 = L[1], P1 = markingPatch(m1), P2 = markingPatch(m2);
  const zs = (P) => [...P.pos].filter((_, i) => i % 3 === 2);
  assert.ok(zs(P1).every((z) => Math.abs(z - (3 + MARK_PROCESSES.pad_print.lift + 0.02)) < 1e-4)); assert.ok(zs(P2).every((z) => Math.abs(z - (3 + MARK_PROCESSES.overlay.lift + 0.02)) < 1e-4), "a film stands proud");
  assert.deepEqual(markingCorners(m1).map((p) => p.map((v) => Math.round(v * 100) / 100)), [[30, 41, 3], [90, 41, 3], [90, 59, 3], [30, 59, 3]]);
  const K = await kernel(), b = buildPart(K, lid()); assert.equal(b.marking.length, 2); assert.deepEqual(b.marking[0].on, { p: [60, 50, 3], n: [0, 0, 1] });
  const off = lid(); off.marking[1].off = true; assert.equal(buildPart(K, off).marking.length, 1, "a marking at Off is not shown");
});

test("the guide : to place, off the part, a legend too small for its process, windows without a film, the colours of the mark asked of a laser", () => {
  const p = lid(); assert.deepEqual(markingChecks(p, [0, 0, 0, 120, 80, 3]), []);
  p.marking.push({ ...brandMarking("M3"), on: null }, { ...ledOverlay("M4", { on: { p: [118, 20, 3], n: [0, 0, 1] } }), process: "pad_print" }, { ...brandMarking("M5", { on: { p: [60, 50, 3], n: [0, 0, 1] } }), process: "laser" });
  p.marking[1].legends[0].size = 0.6;
  const G = markingChecks(p, [0, 0, 0, 120, 80, 3]), has = (re) => G.some((g) => re.test(g.text));
  assert.ok(has(/M3 .*à poser/)); assert.ok(has(/M4 .*déborde/)); assert.ok(has(/M4 .*fenêtres claires demandent un film/)); assert.ok(has(/M2 .*« ON » fait 0,6 mm/)); assert.ok(has(/M5 .*une seule teinte/));
  assert.ok(partIssues(p).some((x) => /marquage — /.test(x.text)), "the guide of the product carries them");
});

test("it goes on the drawing, it reads back exactly from its .dwiz, the overlay becomes a part, its words are in the glossary", () => {
  const p = lid(), notes = noteList(p, { gdt: [], datums: [] }, []).filter((n) => /^marking/.test(n.key));
  assert.equal(notes.length, 2); assert.match(notes[0].text, /^Marking M1 \(Logo DynamiteOrbit\.ai\): Pad printing/); assert.match(notes[1].text, /4 clear window/);
  assert.deepEqual(fromDwiz(toDwiz(p)), p, ".dwiz : read back exactly");
  const rows = markingRows(p); assert.deepEqual(rows[1].legends, ["ON", "OFF", "ERROR", "STBY"]); assert.equal(rows[1].windows, 4);
  const o = overlayPart(markingsOf(p)[1], "OVL-1"); assert.equal(o.process, "purchased"); assert.equal(o.marking.length, 1); assert.equal(o.features.filter((f) => /^fenetre_/.test(f.id)).length, 4); assert.match(o.notes[0], /fenêtres laissées claires \(W1, W2, W3, W4\)/);
  const g = glossary(); assert.ok(g.some((r) => r.en === "Graphic overlay" && /verso/.test(r.fr))); assert.ok(g.some((r) => r.en === "Wire harness"));
});
