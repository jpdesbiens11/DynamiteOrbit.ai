/* The Bricoleur shows nothing electrical where one creates, and its Library is the Quincaillerie (core/modes.js MAKER_HIDE, makerHardware) :
   the wood hardware, then each family a Bricoleur example uses — which enters with that example. The Concepteur is unchanged.
   node --test tests/node/maker_hardware.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { MAKER_HIDE, MAKER_MECH_GROUPS, offers, makerHardware } from "../../web/js/core/modes.js";
import { NATURES } from "../../web/js/core/shop_levels.js";
import { TEMPLATES } from "../../web/js/cad/templates.js";
import { MECH_FAMILIES, MECH_GROUPS } from "../../web/js/cad/mech_parts.js";
import { MAKER_SEEDS } from "../../web/js/demo/demo_maker.js";

test("what the Bricoleur hides exists, and the Concepteur offers everything", () => {
  for (const k of MAKER_HIDE.natures) assert.ok(NATURES.some((n) => n.key === k), `nature ${k}`);
  for (const k of MAKER_HIDE.templates) assert.ok(TEMPLATES.some((t) => t.key === k), `template ${k}`);
  for (const k of MAKER_HIDE.mech) assert.ok(MECH_GROUPS.some((g) => g.id === k), `group ${k}`);
  for (const [kind, keys] of Object.entries(MAKER_HIDE)) for (const k of keys) { assert.equal(offers("designer", kind, k), true); assert.equal(offers("maker", kind, k), false); }
  for (const k of ["wood", "printed", "laser", "machined", "bought"]) assert.equal(offers("maker", "natures", k), true, `${k} stays in the Bricoleur`);
  for (const k of ["pcb", "busbar", "flex", "harness"]) assert.equal(offers("maker", "natures", k), false, `${k} is not offered in the Bricoleur`);
});

test("the Quincaillerie : the wood hardware, and every family a Bricoleur example uses", () => {
  const hw = makerHardware(MECH_FAMILIES, MAKER_SEEDS);
  for (const [k, F] of Object.entries(MECH_FAMILIES)) if (MAKER_MECH_GROUPS.includes(F.group)) assert.ok(hw.has(k), `${k} of the wood hardware`);
  for (const [key, S] of Object.entries(MAKER_SEEDS)) {
    for (const k of S.uses || []) { assert.ok(MECH_FAMILIES[k], `${key} uses ${k}, a family of the Library`); assert.ok(hw.has(k), `${k} of ${key} is in the Quincaillerie`); }
    for (const p of [S.part(), ...(S.parts ? S.parts() : [])]) if (p.library && p.library.mech) assert.ok(hw.has(p.library.mech), `${p.id} of ${key} is in the Quincaillerie`);
  }
  for (const k of hw) assert.ok(!MAKER_HIDE.mech.includes(MECH_FAMILIES[k].group), `${k} : nothing electrical in the Quincaillerie`);
  assert.ok(hw.size < Object.keys(MECH_FAMILIES).length, "the Quincaillerie is not the whole Library");
});

test("a family enters the Quincaillerie with its example", () => {
  const fam = Object.keys(MECH_FAMILIES).find((k) => MECH_FAMILIES[k].group === "bearing");
  assert.equal(makerHardware(MECH_FAMILIES, {}).has(fam), false);
  assert.equal(makerHardware(MECH_FAMILIES, { x: { part: () => ({ id: "X", library: { mech: fam } }) } }).has(fam), true);
  assert.equal(makerHardware(MECH_FAMILIES, { y: { uses: [fam] } }).has(fam), true);
});

test("the interfaces offered step by step in the Bricoleur never speak of a PCB or an electronic board", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../../web/js/modules/shop.js", import.meta.url), "utf8");
  const block = src.slice(src.indexOf("const SHAPES = ["), src.indexOf("];", src.indexOf("const SHAPES = [")));
  const shapes = block.split(/\n  \{ type: /).slice(1);
  assert.ok(shapes.length >= 10, "the shapes are read");
  const str = (s, k) => (s.match(new RegExp(`\\b${k}: "([^"]*)"`)) || [])[1] || "";
  for (const s of shapes) {
    const type = s.match(/^"([^"]+)"/)[1]; if (!offers("maker", "ifaces", type)) continue;
    const mk = s.includes("maker: {") ? s.slice(s.indexOf("maker: {")) : null, words = mk ? `${str(mk, "title")} ${str(mk, "text")}` : `${str(s, "title")} ${str(s, "text")}`;
    assert.doesNotMatch(words, /\bPCB\b|\bcartes?\b/i, `${type} : « ${words} » in the Bricoleur`);
  }
});
