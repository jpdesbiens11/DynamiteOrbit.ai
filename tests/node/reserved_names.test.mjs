/* A name the expressions keep for themselves (« floor », « min », « pi »…) cannot be a parameter : the part says why and proposes a name that
   can — found on a real project (kept private) whose « floor » thickness made the part refused without a word of why. The list is written where
   a person and an AI read the language. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolveParams, RESERVED, reservedWhy, evaluate } from "../../web/js/cad/expr.js";
import { validateSpec } from "../../web/js/cad/build.js";
import { LANGUAGE_REFERENCE } from "../../web/js/cad/language_doc.js";

test("reserved : « floor » is refused with its reason and two names that are free", () => {
  assert.ok(RESERVED.includes("floor") && RESERVED.includes("pi") && RESERVED.includes("min"));
  assert.throws(() => resolveParams({ floor: 3 }), (e) => /floor_t/.test(e.message) && /h_floor/.test(e.message) && /fonction des expressions/.test(e.message) && /Noms réservés : min, max/.test(e.message));
  assert.throws(() => resolveParams({ pi: 3 }), /une constante des expressions/);
  assert.equal(reservedWhy("floor_t"), null); assert.deepEqual(resolveParams({ floor_t: 3 }).scope, { floor_t: 3 }, "the name proposed is accepted");
  const v = validateSpec({ dw: "part/1", id: "P", name: "P", features: [{ op: "box", size: [1, 1, 1] }], params: { floor: 2 }, material: "AL-6061", process: "cnc" });
  assert.ok(v.errors.some((e) => /floor_t/.test(e)), "a pasted part says it before building");
  assert.equal(evaluate("floor(2.7) + floor_t", { floor_t: 1 }), 3, "and the function keeps its name in an expression");
});

test("reserved : the list is written for the AI and in the language reference", () => {
  const line = LANGUAGE_REFERENCE.split("\n").find((l) => l.startsWith("Reserved names"));
  for (const w of RESERVED) assert.ok(line.includes(w), w);
  assert.ok(readFileSync(new URL("../../docs/PART_LANGUAGE.md", import.meta.url), "utf8").includes(line), "docs/PART_LANGUAGE.md is written from it (node tools/gen_docs.mjs)");
});
