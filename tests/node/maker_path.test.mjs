/* The path « Une pièce » of the Bricoleur (core/maker_path.js) : four steps, each lit on its screens ; « ça tient ? » said in clear, the
   margin and what is not checked always said ; the files a maker takes, by how the part is made.
   node --test tests/node/maker_path.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PATH_STEPS, stepOfScreen, pathState, holdsPlain, makesPlain, lastHold, makeFiles, NOT_CHECKED, MAKER_TARGET } from "../../web/js/core/maker_path.js";
import { MAKER_BAR, MAKER_UNDER, outOfMode } from "../../web/js/core/modes.js";
import { NAV } from "../../web/js/core/app.js";
import { ARTIFACTS } from "../../web/js/core/artifacts.js";

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");

test("four steps, in order ; each screen of the path lights its step", () => {
  assert.deepEqual(PATH_STEPS.map((s) => s.title), ["Décrire", "Proposer", "Vérifier", "Fabriquer"]);
  assert.equal(stepOfScreen("shop", ["new"]), "describe"); assert.equal(stepOfScreen("shop", ["ai"]), "describe"); assert.equal(stepOfScreen("shop", []), null);
  assert.equal(stepOfScreen("parts", ["P"]), "propose"); assert.equal(stepOfScreen("fea", []), "verify"); assert.equal(stepOfScreen("check", []), "verify");
  assert.equal(stepOfScreen("make", []), "make"); assert.equal(stepOfScreen("fab", []), "make"); assert.equal(stepOfScreen("pcba", []), null);
  assert.deepEqual(MAKER_BAR.filter((t) => ["check", "make"].includes(t.key)).map((t) => t.label), ["ça tient ?", "Fabriquer"]);
  for (const k of Object.keys(MAKER_UNDER)) assert.equal(outOfMode("maker", k, NAV), null, `${k} stands under a tab of the Bricoleur : no band`);
});

test("« ça tient ? » : not tried, unknown, holds, tight, fails — the margin in words, what is not checked always said", () => {
  const none = holdsPlain(null); assert.equal(none.state, "none"); assert.deepEqual(none.notChecked, NOT_CHECKED);
  assert.equal(holdsPlain({ result: { sf: null, delta: 0.3 } }).state, "unknown");
  const ok = holdsPlain({ result: { sf: 5.7, delta: 0.2576 } }); assert.equal(ok.state, "holds"); assert.equal(ok.title, "Ça tient");
  assert.match(ok.lines[0], /5,7 fois cet effort/); assert.ok(ok.lines.some((l) => /0,26 mm/.test(l)), "how far it moves");
  assert.equal(holdsPlain({ result: { sf: 1.4 } }).state, "tight"); assert.equal(holdsPlain({ result: { sf: 0.6 } }).state, "fails");
  assert.equal(holdsPlain({ result: { sf: 1.4 } }, 1.25).state, "holds", "the aim of the Simulation is read");
  assert.ok(holdsPlain({ result: { sf: 3 }, verdict: "fail" }).lines.some((l) => /calcul à la main/.test(l)), "a hand check that disagrees is said");
  for (const w of ["vis", "couches", "fatigue", "maillage", "typiques"]) assert.ok(NOT_CHECKED.some((l) => l.includes(w)), w);
  assert.equal(MAKER_TARGET, 2);
  for (const l of [...ok.lines, ...NOT_CHECKED]) assert.doesNotMatch(l, /von Mises|MPa|Re\b|limite élastique/, "said in the words of someone of 16");
});

test("the path reads the project : a part, its errors, its last kept structural result", () => {
  const part = { id: "P1", name: "Crochet", process: "fdm", material: "PLA", params: {}, operations: [{ op: "box" }], stock: { form: "block" } };
  const P = { parts: [part], simulations: [{ id: "S1", kind: "thermal", target: "P1", result: { Tmax: 50 } }, { id: "S2", kind: "structure", target: "P1", result: { sf: 3 } }] };
  assert.equal(lastHold(P, "P1").id, "S2"); assert.equal(lastHold(P, "P9"), null);
  const S = pathState(P, "P1"); assert.deepEqual(S.map((s) => s.done), [true, true, true, false], "made : never said done by the tool");
  assert.equal(S[2].hash, "#/check/P1"); assert.equal(S[3].hash, "#/make/P1");
  const none = pathState({ parts: [] }, null); assert.equal(none[0].done, false); assert.ok(none.slice(1).every((s) => s.hash === null));
});

test("« se fabrique-t-elle ? » from the DFx ; the files by how the part is made", () => {
  assert.equal(makesPlain(null).state, "none"); assert.equal(makesPlain({ findings: [] }).state, "ok");
  assert.equal(makesPlain({ findings: [{ severity: "warning", id: "AM-01", title: "Paroi", message: "mince" }] }).state, "warn");
  assert.equal(makesPlain({ findings: [{ severity: "error", id: "AM-02", title: "Porte-à-faux", message: "trop long" }] }).title, "Pas encore : à corriger");
  assert.equal(makeFiles({ process: "fdm" })[0], "stl"); assert.equal(makeFiles({ process: "laser_cut" })[0], "flat"); assert.equal(makeFiles({ process: "woodworking" })[0], "pdf");
  for (const p of ["fdm", "laser_cut", "woodworking", "cnc_milling"]) for (const k of makeFiles({ process: p })) assert.ok(ARTIFACTS.some((a) => a.key === k), `${k} is an artefact`);
});

test("the Simulation says its structural result to the band ; the screens are registered and reached", () => {
  assert.match(read("web/js/modules/fea.js"), /dispatchEvent\(new CustomEvent\("dw:fea-result"/);
  assert.match(read("web/js/modules/maker_path_ui.js"), /addEventListener\("dw:fea-result"/);
  assert.match(read("web/js/main.js"), /import "\.\/modules\/maker_screens\.js"/);
  assert.match(read("web/js/core/app.js"), /makerPathBand\(key, parts\.slice\(1\)\)/);
});
