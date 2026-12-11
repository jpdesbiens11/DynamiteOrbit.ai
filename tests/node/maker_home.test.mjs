/* The home page of the Bricoleur (modules/home_maker.js, core/maker_examples.js) : the examples grouped by nature, an example that is not there
   yet said « à venir » and never loadable, the line of what the tool does not promise, the same address as the welcome portal.
   node --test tests/node/maker_home.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MAKER_NATURES, MAKER_EXAMPLES, OUTSIDE, YOUTH, AT_HAND, examplesOf } from "../../web/js/core/maker_examples.js";
import { LINKS } from "../../tools/launch/content.mjs";
import { MAKER_SEEDS } from "../../web/js/demo/demo_maker.js";

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");

test("every example has a nature, a short title and a sentence ; every nature has examples", () => {
  const natures = new Set(MAKER_NATURES.map((n) => n.key));
  for (const x of MAKER_EXAMPLES) { assert.ok(natures.has(x.nature), `${x.key} : its nature exists`); assert.ok(x.title.length <= 45, `${x.key} : a short title`); assert.ok(x.text.length > 20, `${x.key} : what it is`); }
  for (const n of MAKER_NATURES) { assert.ok(examplesOf(n.key).length, `${n.key} : not empty`); assert.ok(n.en && n.icon && /^#[0-9a-f]{6}$/.test(n.color)); }
  for (const k of ["gamepad-stand", "bike-hook", "utensil-box", "luthier-jig", "phone-stand", "weather-station"]) assert.ok(MAKER_EXAMPLES.some((x) => x.key === k), `${k} is on the page`);
});

test("an example not there yet is « à venir » : said who brings it, never loadable", () => {
  for (const x of MAKER_EXAMPLES) if (!x.ready) { assert.ok(x.by, `${x.key} : who brings it`); assert.equal(x.seed, undefined, `${x.key} : nothing to load`); }
  for (const x of MAKER_EXAMPLES) if (x.ready) assert.equal(typeof (MAKER_SEEDS[x.seed] || {}).part, "function", `${x.key} : ready, it is put in the project`);
});

test("what the tool does not promise, and the adult who holds the account of a young person, are said", () => {
  for (const w of ["mouvement", "120 V", "sécurité des personnes"]) assert.ok(OUTSIDE.includes(w), w);
  assert.match(YOUTH, /adulte/);
  assert.deepEqual(AT_HAND.map((t) => t.key), ["print", "laser", "saw", "drill"]);
  for (const x of MAKER_EXAMPLES) assert.doesNotMatch(`${x.title} ${x.text}`, /xbox|playstation|nintendo|switch/i, `${x.key} : a game stand is named by what it holds`);
});

test("the welcome portal stays at #/home in both modes ; the home of the Concepteur is kept", () => {
  assert.equal(LINKS.home, "https://dynamiteorbit.ca/", "the code QR opens the showcase page, on the domain");
  const home = read("web/js/modules/home.js");
  assert.match(home, /currentMode\(\) === "maker"\) \{ makerHome\(page/); assert.match(home, /registerModule\(\{ key: "home"/);
  assert.match(home, /De l'", el\("mark", null, "intention"\)/, "the hero of the Concepteur is still there");
  assert.match(read("web/index.html"), /href="css\/maker\.css"/);
});
