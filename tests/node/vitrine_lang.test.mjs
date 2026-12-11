/* DynamiteOrbit.ai — the showcase page in two languages : the same sections and pictures, a switch at the top, and the bare domain in the visitor's language. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("showcase — French and English : a switch on both, the same sections and the same pictures", () => {
  const fr = read("web/vitrine.html"), en = read("web/vitrine_en.html");
  assert.match(fr, /<html lang="fr">/); assert.match(en, /<html lang="en">/);
  assert.match(fr, /<a href="vitrine_en\.html" lang="en"/); assert.match(en, /<a href="vitrine\.html" lang="fr"/);
  const ids = (s) => [...s.matchAll(/<section id="([a-z]+)"/g)].map((m) => m[1]).filter((x) => x !== "english"), pics = (s) => [...s.matchAll(/<img [^>]*src="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids(en), ids(fr)); assert.deepEqual(pics(en), pics(fr));
  assert.equal(en.match(/Content-Security-Policy" content="([^"]*)"/)[1], fr.match(/Content-Security-Policy" content="([^"]*)"/)[1]);
});

test("showcase — the bare domain opens it in the browser's language ; the application keeps its own addresses", () => {
  const src = read("web/js/boot.js");
  const go = (hostname, pathname, hash, language) => { let to = null;
    const root = { style: { setProperty() {} }, setAttribute() {} };
    new Function("location", "navigator", "document", "localStorage", "performance", src)({ hostname, pathname, hash, search: "", replace: (u) => { to = u; } }, { language }, { documentElement: root }, { getItem: () => null }, { setResourceTimingBufferSize() {} });
    return to; };
  assert.equal(go("dynamiteorbit.ca", "/", "", "fr-CA"), "/vitrine.html"); assert.equal(go("dynamiteorbit.ca", "/", "", "en-CA"), "/vitrine_en.html"); assert.equal(go("dynamiteorbit.ca", "/", "", undefined), "/vitrine_en.html");
  assert.equal(go("dynamiteorbit.ca", "/", "#/home", "en"), null); assert.equal(go("dynamiteorbit.ca", "/index.html", "", "en"), null); assert.equal(go("127.0.0.1", "/", "", "en"), null);
});
