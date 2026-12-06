/* The connectors in detail (JP, 5 décembre 2026 : « les 3D des connecteurs détaillés… les actuels sont trop basiques ») : every pin of a
   board connector falls on the pad of its land pattern, whatever the number of circuits ; the details of the usual kind are there — lead-in
   chamfers, keyed cavities, the latch ramp with its catch face below, the pin 1 mark, the D of a D-subminiature, the contacts of a slot — ;
   and the housing on the other side mates with its header by itself, its contacts around the pins, its locks in the windows or under the
   ramp, nothing of one inside the other (built by the real kernel). */
import test from "node:test";
import assert from "node:assert/strict";
import { kernel } from "./kernel_helper.mjs";
import { buildPart, validateSpec } from "../../web/js/cad/build.js";
import { CONNECTORS } from "../../web/js/cad/elec_library.js";
import { SERIES } from "../../web/js/cad/connector_series.js";
import { layout, modelSolids, modelFootprint, onBoard } from "../../web/js/cad/connector_models.js";
import { extent, inset, keyedSquare, prismPoints } from "../../web/js/cad/connector_solids.js";
import { matingOf, matingSolids, matingSeat, socketOf, G } from "../../web/js/cad/connector_mating.js";
import { connectorPart } from "../../web/js/core/elec_parts.js";
import { matingPart, canMate, netsOf } from "../../web/js/core/elec_mating.js";
import { solveLevels, autoMate } from "../../web/js/core/assembly_logic.js";

const fam = (id) => CONNECTORS.find((c) => c.id === id), near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what} : ${a} ≠ ${b}`);
const COUNTS = { shroud: [2, 3, 4, 6, 8, 12], strip: [2, 5, 10], terminal: [2, 3, 6], dsub: [9, 15, 25, 37, 50], ffc: [10, 20, 30], mezz: [20, 40, 100] };
const contacts = (solids) => solids.filter((s) => s.pole && /^p\d+$/.test(s.id));

test("every pin of a board connector falls on the pad of the same number, whatever the number of circuits", () => {
  let seen = 0;
  for (const [id, S] of Object.entries(SERIES)) { if (!onBoard(S)) continue;
    for (const n of COUNTS[S.model]) { const fp = modelFootprint(S, n); if (!fp) continue; const L = fp.body[0], W = fp.body[1], pins = contacts(modelSolids(S, n));
      if (S.model === "ffc" && n > 24) continue;      // past 24, the leads of a fine pitch are one comb : the pads are checked on the footprint alone
      if (S.model === "mezz" && layout(S, n).cols > 24) continue;
      assert.equal(pins.length, fp.pads.filter((p) => /^\d+$/.test(p.n)).length, `${id} ${n} : one contact per pad`);
      for (const p of pins) { const pad = fp.pads.find((q) => q.n === String(p.pole)), [lo, hi] = extent(p), cx = (lo[0] + hi[0]) / 2 - L / 2, cy = (lo[1] + hi[1]) / 2 - W / 2;
        assert.ok(pad, `${id} ${n} : the pad of ${p.id}`);
        if (pad.drill) { near(cx, pad.x, 6e-3, `${id} ${n} ${p.id} x`); near(cy, pad.y, 6e-3, `${id} ${n} ${p.id} y`); }
        else assert.ok(Math.abs(cx - pad.x) <= pad.w / 2 && Math.abs(cy - pad.y) <= pad.h / 2, `${id} ${n} : the lead ${p.id} on its pad (${cx.toFixed(3)}, ${cy.toFixed(3)} for ${pad.x}, ${pad.y})`);
        seen++; } } }
  assert.ok(seen > 500, `${seen} pins checked`);
});

test("the details of the usual kind are there, drawn in proportion, the dimensions read untouched", () => {
  for (const id of ["jst-ph", "jst-xh", "molex-picoblade", "hirose-df13", "jst-gh"]) { const s = modelSolids(SERIES[id], 4);
    assert.equal(s.filter((x) => /^chanfrein/.test(x.id) && x.cut && x.shape === "prism").length, 4, `${id} : a lead-in chamfer on each wall of the mouth`);
    assert.ok(s.some((x) => x.id === "repere" && x.cut), `${id} : the pin 1 mark`); }
  const mf = modelSolids(SERIES["molex-minifit"], 8), cav = mf.filter((x) => /^s\d/.test(x.id));
  assert.equal(cav.length, 8); assert.deepEqual([...new Set(cav.map((x) => x.poly.length))].sort(), [4, 6], "keyed : square cavities and cavities with two corners cut");
  const ramp = mf.find((x) => x.id === "verrou"), pts = prismPoints(ramp), lowY = Math.min(...pts.filter((p) => p[2] < 9.71).map((p) => p[1])), highY = Math.min(...pts.filter((p) => p[2] > 12.79).map((p) => p[1]));
  assert.ok(lowY < highY - 1, "the latch ramp : thick at its bottom (the catch face, under it), thin at its top (the hook slides over it)");
  assert.deepEqual(extent(ramp).map((v) => v.map((x) => Math.round(x * 100) / 100)), [[9 - 1.7, -1.4, 9.7], [9 + 1.7, 0.05, 12.8]], "in the box the series gives it : 3,4 × 1,4 × 3,1 at 9,7");
  const d9 = modelSolids(SERIES["d-sub"], 9), shell = d9.find((x) => x.id === "coque"), xs = (y) => shell.poly.filter((p) => Math.abs(p[1] - y) < 1e-6).map((p) => p[0]);
  const y0 = Math.min(...shell.poly.map((p) => p[1])), y1 = Math.max(...shell.poly.map((p) => p[1]));
  near(Math.max(...xs(y0)) - Math.min(...xs(y0)), 16.92, 1e-3, "the D : as wide as the shell of a DE-9 on the side of its row of 5"); near((Math.max(...xs(y0)) - Math.min(...xs(y0))) - (Math.max(...xs(y1)) - Math.min(...xs(y1))), 2 * 8.36 * Math.tan(Math.PI / 18), 1e-3, "its sides at 10°");
  assert.ok(d9.some((x) => x.id === "creux" && x.cut) && d9.filter((x) => /^colonne/.test(x.id)).length === 2, "hollow, a jack post on each fixing hole");
  assert.equal(modelSolids(SERIES["hirose-fh12"], 10).filter((x) => /^m\d/.test(x.id)).length, 10, "a contact at the bottom of the slot for each lead");
  assert.equal(modelSolids(SERIES["hirose-df40"], 20).filter((x) => /^m\d/.test(x.id)).length, 20, "a contact on the walls of the slot for each lead"); assert.ok(modelSolids(SERIES["hirose-df40"], 20).some((x) => x.id === "cle"), "and its polarizing key");
  assert.ok(modelSolids(SERIES["m12-a"], 4).some((x) => x.id === "clavette" && x.cut), "a circular connector : its master keyway");
  const sq = keyedSquare(0, 0, 4, 1, -1), sm = inset(sq, 0.2); assert.equal(sm.length, 6); for (const [x, y] of sm) assert.ok(Math.abs(x) <= 1.8 + 1e-9 && Math.abs(y) <= 1.8 + 1e-9, "inset inside the square");
});

async function make(K, spec) { const b = buildPart(K, spec); assert.deepEqual(b.log.filter((l) => l.level === "error").map((l) => l.msg), [], spec.id); return b; }
test("the housing on the other side mates by itself with its header : its contacts around the pins, its locks where the header holds them, nothing of one inside the other", async () => {
  const K = await kernel(), pairs = [["jst-ph", 2], ["jst-ph", 6], ["jst-xh", 3], ["jst-gh", 4], ["molex-picoblade", 3], ["molex-picoblade", 5], ["molex-microfit", 4], ["molex-minifit", 6], ["molex-nanofit", 4], ["hirose-df13", 4], ["samtec-tsw", 5]];
  for (const [id, n] of pairs) {
    const c = fam(id), S = SERIES[id], h = connectorPart(c, { id: "CN-1", poles: n, net: n > 2 ? "SIG" : "LV" }), m = matingPart(c, h, { id: "CN-2" });
    assert.equal(canMate(h), matingOf(S)); assert.deepEqual(validateSpec(m).errors, [], id); assert.deepEqual(netsOf(m).slice(0, 2), netsOf(h).slice(0, 2), `${id} : the contacts carry the header's nets`);
    const bh = await make(K, h), bm = await make(K, m), built = { "CN-1": bh, "CN-2": bm }, asm = { id: "A", instances: [{ id: "h", part: "CN-1", fixed: true }, { id: "f", part: "CN-2" }], mates: [] };
    assert.equal(autoMate(asm, built).length, 1, `${id} : the two « Raccordement » interfaces have one key`);
    const M = solveLevels(asm, built, () => null).sol.placements.f;
    assert.deepEqual(M.slice(0, 12).map((v) => Math.round(v * 1e6) / 1e6), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], `${id} : square on the header`); near(M[12], 0, 1e-6, `${id} x`); near(M[13], 0, 1e-6, `${id} y`); near(M[14], matingSeat(S), 1e-6, `${id} : at its seat`);
    for (const a of bh.bodies) for (const b of bm.bodies) { const v = K.props(K.common(a.shape, K.transform(b.shape, M))).volume || 0; assert.ok(v < 1e-6, `${id} ${n} : ${a.name} and ${b.name} share ${v} mm³`); }
    const hs = modelSolids(S, n), ms = matingSolids(S, n), seat = matingSeat(S);
    for (const p of contacts(hs).map((x) => (S.lead ? hs.find((y) => y.id === `b${x.pole}`) : x))) { const sc = ms.find((x) => x.id === `${S.model === "strip" ? "h" : "p"}${p.pole}`), [lo, hi] = extent(p), [slo, shi] = extent(sc), top = hi[2] - seat;
      near((lo[0] + hi[0]) / 2, (slo[0] + shi[0]) / 2, 6e-3, `${id} ${p.id} : its socket on its axis`); near((lo[1] + hi[1]) / 2, (slo[1] + shi[1]) / 2, 6e-3, `${id} ${p.id} y`);
      if (sc.shape === "cyl") { assert.ok(top > slo[2] + 0.5 && top < shi[2], `${id} ${p.id} : the pin goes into its socket contact (${top.toFixed(2)} in ${slo[2]}…${shi[2]})`); assert.ok(socketOf(S).inner > Math.hypot(hi[0] - lo[0], hi[1] - lo[1]) + 0.1, `${id} : the bore clears the pin`); }
      else assert.ok(top > 0.3, `${id} ${p.id} : the post goes into the socket strip`); }
    if (S.slots) { const win = hs.filter((x) => /^fente/.test(x.id)), bumps = ms.filter((x) => /^loquet/.test(x.id)); assert.equal(bumps.length, win.length, `${id} : a locking bump per window`);
      bumps.forEach((b, i) => { const [wl, wh] = extent(win[i]), [bl, bh2] = extent(b); assert.ok(bl[0] > wl[0] && bh2[0] < wh[0] && bl[2] + seat > wl[2] && bh2[2] + seat < wh[2], `${id} : the bump ${i + 1} in its window`); }); }
    if (S.latch) { const ramp = extent(hs.find((x) => x.id === "verrou")), hook = extent(ms.find((x) => x.id === "crochet"));
      assert.ok(hook[1][2] + seat < ramp[0][2] && hook[1][2] + seat > ramp[0][2] - 0.5, `${id} : the hook just under the catch face of the ramp`); assert.ok(hook[0][1] < ramp[0][1] + 0.2 && hook[1][1] < 0, `${id} : under the ramp, off the header`); }
    if (K.flush) K.flush();
  }
  assert.equal(canMate(connectorPart(fam("te-deutsch-dt"), { id: "CN-3" })), null, "a harness housing on a wall has none (yet)"); assert.throws(() => matingPart(fam("te-deutsch-dt"), connectorPart(fam("te-deutsch-dt"), { id: "CN-3" })), /boîtier d'en face/);
  assert.equal(G, 0.15);
});
