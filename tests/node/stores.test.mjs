/* The Magasins of the Bricoleur (cad/mech_parts_store.js ; JP, 10 décembre 2026, par menu : « Atelier et garage ») : two aisles named by the
   kind of trade, every family says how its dimensions were obtained and the pack it is sold in, the shopping list ranks what is bought by aisle,
   the Quincaillerie of the Bricoleur shows the Magasins whole — and no store is named anywhere : the names looked for are NOT written here, only
   salted fingerprints of them (sha-256, 16 hex digits), like tests/node/no_project_anywhere.test.mjs. CLAUDE.md quotes JP's own words : left out. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { MECH_FAMILIES, MECH_GROUPS, MECH_DIMS, sizesOf, mechPart, designation } from "../../web/js/cad/mech_parts.js";
import { STORE_HARDWARE, STORE_AISLES, aisleOf, AISLE_WORDS } from "../../web/js/cad/mech_parts_store.js";
import { hardwareToBuy, PACKS, AISLE_ORDER, woodLists } from "../../web/js/core/wood_lists.js";
import { shopCsv } from "../../web/js/core/wood_lists_doc.js";
import { makerHardware, MAKER_MECH_GROUPS } from "../../web/js/core/modes.js";
import { NEWS } from "../../web/js/core/whats_new.js";
import { glossary } from "../../web/js/core/terms.js";
import { material } from "../../web/js/cad/materials.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

test("stores : two aisles, groups of the library, each with its colour, its pictogram and its words", () => {
  assert.deepEqual(STORE_AISLES.map((a) => a.id), ["shop", "online"]);
  for (const a of STORE_AISLES) { assert.ok(MECH_GROUPS.some((g) => g.id === a.id), a.id); assert.ok(a.color && a.icon && a.fr && a.label && a.say, a.id);
    const svg = readFileSync(join(ROOT, "web/img/icons.svg"), "utf8"); assert.ok(svg.includes(`id="i-${a.icon}"`), `${a.icon} is in the sprite, drawn by tools/sketch_icons.py`); }
  assert.ok(!MAKER_MECH_GROUPS.includes("shop") && !MAKER_MECH_GROUPS.includes("online"), "the Magasins are a section of their own, not the wood hardware");
  assert.deepEqual(AISLE_ORDER, ["wood", "shop", "online"]);
  assert.ok(Object.values(AISLE_WORDS).every(Boolean));
});

test("stores : every family is merged in the library, has its group, its material, its pack and says where its dimensions come from", () => {
  const fams = Object.keys(STORE_HARDWARE);
  assert.ok(fams.length >= 22, "atelier et garage, leisure, then home storage : twenty-two families");
  for (const k of fams) {
    const F = MECH_FAMILIES[k]; assert.ok(F === STORE_HARDWARE[k], `${k} is in MECH_FAMILIES`);
    assert.ok(["shop", "online"].includes(F.group), k); assert.ok(F.build && F.desig && F.idPrefix && F.pack, `${k} : build, desig, idPrefix, pack`);
    assert.ok(material(F.material), `${k} : ${F.material} is a material of the base`); assert.ok(MECH_DIMS[F.dims], k);
    assert.ok(F.dims !== "read", `${k} : no maker's page was read — a family is never said read here`);
    assert.match(F.basis, /usage|mémoire|non lue/, `${k} says how its dimensions were obtained`);
    assert.ok(F.pack in PACKS || ["rod", "sheet", "profile", "unit"].includes(F.pack), `${k} : its pack (${F.pack}) is a pack of the shopping list, or bought one by one`);
    for (const s of sizesOf(k)) { const L = F.lengths ? F.lengths(s)[0] : undefined; const p = mechPart({ family: k, size: s, length: L }); assert.equal(p.process, "purchased"); assert.ok(designation(k, s, L).length > 3); }
  }
  assert.equal(aisleOf("insert", MECH_FAMILIES.insert), "online", "the heat-set insert, bought online for a 3D printer, shows in that aisle too");
  assert.equal(aisleOf("nailCommon", MECH_FAMILIES.nailCommon), "wood");
  assert.equal(aisleOf("iso4762", MECH_FAMILIES.iso4762), null, "a socket screw of the Concepteur is in no aisle");
  const G = glossary(); for (const k of fams) assert.ok(G.some((t) => t.en === MECH_FAMILIES[k].label && t.fr === MECH_FAMILIES[k].fr), `${k} : its two names in the glossary`);
});

test("stores : nothing out of the bricolage — no 120 V, no motion transmitted, nothing that holds a person", () => {
  for (const [k, F] of Object.entries(STORE_HARDWARE)) {
    const t = `${F.label} ${F.fr}`;
    assert.ok(!/120 ?V|mains|secteur|gear|pulley|belt|engrenage|poulie|courroie|harness|harnais|ladder|échelle|anchor for fall/i.test(t), `${k} : out of the bricolage`);
  }
  assert.match(STORE_HARDWARE.magnetDisc.basis, /enfants/, "a magnet says to keep it away from young children");
});

test("stores : the shopping list counts what the Magasins sell, ranked by aisle, in packs of usage or one by one", () => {
  const P = (family, size, length) => mechPart({ family, size, length });
  const bought = [{ spec: P("magnetDisc", "10x3"), qty: 4 }, { spec: P("threadedRod", "M8", 1000), qty: 1 }, { spec: P("nailCommon", "8d"), qty: 12 }, { spec: P("teeNut", "M8"), qty: 4 }, { spec: P("iso4762", "M3", 12), qty: 2 }];
  const hw = hardwareToBuy([], bought, 2);
  assert.deepEqual(hw.map((r) => r.aisle), ["wood", "shop", "shop", "online"], "the wood hardware, the hardware store, the online order ; the socket screw of no aisle is not on the list");
  const rod = hw.find((r) => r.id.startsWith("THREADROD")), mag = hw.find((r) => r.id.startsWith("MAGNET")), tee = hw.find((r) => r.id.startsWith("TEENUT"));
  assert.deepEqual([rod.qty, rod.buy, rod.pack], [2, 2, "à l'unité"]);
  assert.deepEqual([mag.qty, mag.buy, mag.unitBuy, tee.buy], [8, 1, "paquet", 1]);
  assert.equal(mag.aisleSay, "Commande en ligne");
  const L = woodLists({ parts: bought, hw: [], materialOf: material, prices: { [rod.id]: 9.5 } });
  const lines = L.shop.lines.filter((l) => l.kind === "hardware");
  assert.deepEqual(lines.map((l) => l.aisle), ["wood", "shop", "shop", "online"]);
  assert.equal(L.shop.total, 9.5, "a price only when the person typed it");
  const s = shopCsv(L.shop); assert.ok(s.includes("Rayon;Article") && s.includes("Commande en ligne") && s.includes("Quincaillerie et rénovation"));
});

test("stores : the Quincaillerie of the Bricoleur shows the Magasins whole ; the Concepteur finds them in « Mécanique du commerce »", () => {
  const lib = readFileSync(join(ROOT, "web/js/modules/library.js"), "utf8"), mech = readFileSync(join(ROOT, "web/js/modules/mech_library.js"), "utf8");
  assert.match(lib, /store: true/, "the maker view adds the section of the Magasins");
  assert.match(mech, /data-stores/);
  const only = makerHardware(MECH_FAMILIES, {}); assert.ok(!Object.keys(STORE_HARDWARE).some((k) => only.has(k)), "the Magasins are not mixed into the wood hardware : they are their own section");
  assert.ok(NEWS.some((n) => n.sel === "[data-stores]"), "the new section is tagged on the screen");
});

/* the names of stores looked for are not written here : salted fingerprints only */
const print = (t) => createHash("sha256").update("dynamiteorbit:" + t).digest("hex").slice(0, 16);
const STORES = new Set(["752c278508a2f88c", "c9b6ba36deb3e4dc", "72b4b353719d5d79", "dfa4982be3148113", "85ec8942a0bf269e", "31526f6b14b6c0d4", "bf3727e65a0c2fd8", "c2d52c3e45be4b6c"]);
const BINARY = /\.(png|jpe?g|gif|webp|ico|mp4|webm|mp3|wav|wasm|zip|gz|tgz|Z|pdf|woff2?|ttf|otf|stl|step|stp|glb|bin|dwg|xlsx|docx|pptx)$/i;
const named = (text) => [...text.toLowerCase().matchAll(/[a-z0-9]+/g)].filter((m) => STORES.has(print(m[0]))).map((m) => text.slice(0, m.index).split("\n").length);

test("no store is named in the application, the documents, the code, the tests or the docs — checked by fingerprints", () => {
  const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard"], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(Boolean)
    .filter((f) => f !== "CLAUDE.md" && !f.startsWith("web/vendor/") && !BINARY.test(f) && existsSync(join(ROOT, f)) && statSync(join(ROOT, f)).isFile());
  const out = [];
  for (const f of files) for (const line of named(readFileSync(join(ROOT, f), "utf8"))) out.push(`${f}:${line}`);
  assert.deepEqual(out, [], "an aisle says the kind of trade, never a store");
  assert.equal(named("A rod from the hardware store, a magnet ordered online.").length, 0);
});

test("stores : home storage — drawer slides by the pair, casters and cable ties in packs, nothing that holds a person", () => {
  const P = (family, size, length) => mechPart({ family, size, length });
  const bought = [{ spec: P("drawerSlide", "18in"), qty: 6 }, { spec: P("caster", "75mm"), qty: 4 }, { spec: P("cableTie", "200x3.6"), qty: 30 }, { spec: P("cableClip", "6mm"), qty: 8 }];
  const hw = hardwareToBuy([], bought, 1), by = (p) => hw.find((r) => r.id.startsWith(p));
  assert.deepEqual([by("DRAWERSLIDE").buy, by("DRAWERSLIDE").unitBuy], [3, "paire"], "three drawers : three pairs");
  assert.deepEqual([by("CASTER").buy, by("CASTER").aisle], [1, "shop"]);
  assert.deepEqual([by("CABLETIE").buy, by("CABLECLIP").aisle], [1, "online"]);
  for (const k of ["caster", "drawerSlide", "coatHook"]) assert.match(STORE_HARDWARE[k].basis, /emballage/, `${k} : its load is the one its package says`);
  for (const k of ["caster", "coatHook"]) assert.match(STORE_HARDWARE[k].basis, /personne/, `${k} : never what holds a person`);
});
