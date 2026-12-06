/* « Importer une carte » — an ODB++ product model (JP, 5 décembre 2026 : « PCBA, ajouter à la plateforme import Gerber, ODB++, projet Altium
   ou KiCad »). The sample « capteur » written in ODB++ by tools/ecad_samples_odb.mjs (fictional, from the published specification) is the
   SAME board as the KiCad sample : read, both must give the same pads, nets, tracks, vias, planes, outline and holes. Its archive (.tgz) and
   its « UNIX compress » files (.Z, written by an independent compressor) are read too.
   node --test tests/node/pcba_import_odb.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { importFiles } from "../../web/js/pcba/board_import.js";
import { readOdb, readFeatures, symbolShape, structured, arcPoints } from "../../web/js/pcba/odb_read.js";
import { untar, unlzw, expandArchive, isTar } from "../../web/js/core/untar.js";
import { resolveBoard } from "../../web/js/pcba/model.js";
import { LIBRARY } from "../../web/js/pcba/library.js";
import { erc } from "../../web/js/pcba/erc.js";
import { SAMPLES } from "../../tools/ecad_samples.mjs";
import { longFeatures } from "../../tools/ecad_samples_odb.mjs";

const near = (a, b, t = 1e-3) => Math.abs(a - b) <= t;
const S = SAMPLES(), enc = new TextEncoder();
const odbFiles = () => Object.entries(S).filter(([p]) => p.startsWith("odb/")).map(([p, text]) => ({ name: p.slice(4), text }));
const kicad = () => importFiles(Object.entries(S).filter(([p]) => p.startsWith("kicad/")).map(([p, text]) => ({ name: p.split("/").pop(), text })), { date: new Date("2026-12-05") });
/** A tar written by hand (ustar), as the test's own fixture : name, size in octal, checksum. */
function tar(files) {
  const blocks = [];
  for (const f of files) {
    const h = new Uint8Array(512), put = (s, o) => h.set(enc.encode(s), o), data = enc.encode(f.text);
    put(f.name, 0); put("0000644\0", 100); put("0000000\0", 108); put("0000000\0", 116); put(`${data.length.toString(8).padStart(11, "0")}\0`, 124); put("00000000000\0", 136); h[156] = 48; put("ustar\0", 257); put("00", 263);
    for (let i = 148; i < 156; i++) h[i] = 32; const sum = h.reduce((s, x) => s + x, 0); put(`${sum.toString(8).padStart(6, "0")}\0 `, 148);
    blocks.push(h, data, new Uint8Array((512 - (data.length % 512)) % 512));
  }
  blocks.push(new Uint8Array(1024));
  const out = new Uint8Array(blocks.reduce((s, b) => s + b.length, 0)); let o = 0; for (const b of blocks) { out.set(b, o); o += b.length; } return out;
}

test("the sample files on disk are what the tool writes ; the .Z files decode to what they hold — written by an independent compressor", () => {
  for (const [p, text] of Object.entries(S).filter(([q]) => q.startsWith("odb/"))) assert.equal(readFileSync(new URL(`../fixtures/ecad/${p}`, import.meta.url), "utf8"), text, `${p} : node tools/ecad_samples.mjs`);
  const small = unlzw(readFileSync(new URL("../fixtures/ecad/odb/bottom-features.Z", import.meta.url)));
  assert.equal(new TextDecoder().decode(small), S["odb/capteur/steps/pcb/layers/bottom/features"]);
  const long = unlzw(readFileSync(new URL("../fixtures/ecad/odb/long-features.Z", import.meta.url)));
  assert.equal(long.length, longFeatures().length); assert.equal(new TextDecoder().decode(long), longFeatures(), "codes of growing width, read in their groups");
  assert.throws(() => unlzw(new Uint8Array([1, 2, 3])), /compressé/);
});

test("ODB++ text files : structured arrays, features with units in inches and mils, symbols, pad orientation clockwise, arcs", () => {
  const M = structured(S["odb/capteur/matrix/matrix"]);
  assert.equal(M.arrays.filter((a) => a.name === "LAYER").length, 10); assert.equal(M.arrays.find((a) => a.name === "STEP").fields.NAME, "pcb");
  const top = readFeatures(S["odb/capteur/steps/pcb/layers/top/features"]);
  assert.equal(top.units, "INCH"); const p = top.feats.find((f) => f.t === "P");
  assert.ok(p.x > 10 && p.x < 50, "inches turned to millimetres");
  assert.deepEqual(symbolShape("r600", "MM"), { shape: "round", w: 0.6, h: 0.6 }); assert.ok(near(symbolShape("rect31.496063x37.401575", "INCH").w, 0.8, 1e-6));
  assert.ok(near(symbolShape("r23.622047 I", "MM").w, 0.6, 1e-6), "a symbol's own unit wins"); assert.equal(symbolShape("my_logo", "MM"), null);
  assert.equal(symbolShape("oval1700x1000", "MM").shape, "oval"); assert.match(symbolShape("oct1000x1000x200", "MM").approx, /rectangle/);
  const f = readFeatures("UNITS=MM\n$0 rect1000x500\nP 1 2 0 P 0 8 30.0;;ID=7\nP 3 4 0 P 0 5\n"); assert.equal(f.feats[0].rot, 30); assert.equal(f.feats[0].id, "7"); assert.equal(f.feats[1].rot, 90); assert.equal(f.feats[1].mir, true);
  const q = arcPoints([1, 0], [0, 1], [0, 0], false); assert.ok(q.every((x) => near(Math.hypot(x[0], x[1]), 1, 1e-9) && x[0] >= -1e-9 && x[1] >= -1e-9), "counter-clockwise : the short way");
  const cw = arcPoints([1, 0], [0, 1], [0, 0], true); assert.ok(cw.some((x) => x[1] < -0.5), "clockwise : the long way round");
});

test("the ODB++ board is the KiCad board : the same pads at the same places, the same nets, tracks, vias, planes, outline and holes", async () => {
  const a = (await kicad()).board, b = (await importFiles(odbFiles().map((f) => ({ name: f.name, text: f.text })), { date: new Date("2026-12-05") })).board;
  const RA = resolveBoard(a, LIBRARY), RB = resolveBoard(b, LIBRARY);
  assert.deepEqual(RB.problems, []); assert.equal(b.imported.from, "odb"); assert.equal(b.imported.tool, "ODB++");
  assert.equal(RB.pads.length, RA.pads.length);
  for (const p of RA.pads) { const q = RB.pads.find((x) => x.pin === p.pin); assert.ok(q, p.pin); assert.ok(near(q.x, p.x) && near(q.y, p.y), `${p.pin} : (${q.x}, ${q.y}) ≠ (${p.x}, ${p.y})`); assert.equal(q.net, p.net, p.pin); assert.ok(near(q.w * q.h, p.w * p.h, 1e-3), `${p.pin} : its area`); assert.equal(q.drill, p.drill, p.pin); }
  assert.deepEqual(b.nets.map((n) => n.name).sort(), a.nets.map((n) => n.name).sort());
  assert.equal(b.tracks.length, a.tracks.length); assert.equal(b.vias.length, a.vias.length);
  for (const t of a.tracks) assert.ok(b.tracks.some((u) => u.net === t.net && u.layer === t.layer && near(u.w, t.w) && near(u.pts[0][0], t.pts[0][0]) && near(u.pts[0][1], t.pts[0][1]) && near(u.pts.at(-1)[0], t.pts.at(-1)[0]) && near(u.pts.at(-1)[1], t.pts.at(-1)[1])), `track ${t.net} on ${t.layer}`);
  for (const v of a.vias) assert.ok(b.vias.some((u) => u.net === v.net && near(u.at[0], v.at[0]) && near(u.at[1], v.at[1]) && near(u.d, v.d) && near(u.drill, v.drill)), `via ${v.net}`);
  assert.deepEqual(b.planes.map((p) => `${p.net}@${p.layer}`), a.planes.map((p) => `${p.net}@${p.layer}`)); assert.equal(b.pours.length, 1);
  assert.deepEqual(b.board.size, a.board.size); assert.deepEqual(b.board.holes, a.board.holes); assert.deepEqual(b.board.cutouts.map((c) => c.pts.length), a.board.cutouts.map((c) => c.pts.length));
  const P = Object.fromEntries(b.parts.map((p) => [p.ref, p]));
  assert.equal(P.C1.side, "bottom"); assert.equal(P.U1.mpn, "EX-SENSOR-01"); assert.equal(P.U1.maker, "Exemple"); assert.equal(P.R1.value, "4.7k"); assert.equal(P.R1.mpn, undefined, "the part name of the EDA system is not a maker part number");
  for (const p of a.parts) assert.ok(near(P[p.ref].at[0], p.at[0]) && near(P[p.ref].at[1], p.at[1]), `${p.ref} : the centre of its body`);
  assert.ok(b.parts.every((p) => p.origin === "externe:ODB++"));
  assert.equal(erc(b, LIBRARY).summary.error, 0);
  for (const re of [/polarité négative/, /sérigraphie/]) assert.ok(b.imported.unread.some((t) => re.test(t)), String(re));
  assert.ok(b.imported.approx.some((t) => /coins arrondis/.test(t)));
});

test("the model comes as a .tgz (a .Z file inside), a .tar or a .zip ; a folder without a matrix is not ODB++", async () => {
  const files = odbFiles();      // capteur/…
  const withZ = files.map((f) => (f.name.endsWith("layers/bottom/features") ? { name: `${f.name}.Z`, bin: readFileSync(new URL("../fixtures/ecad/odb/bottom-features.Z", import.meta.url)) } : f));
  const t = tar(withZ.map((f) => (f.bin ? { name: f.name, text: "" } : f)));
  /* the .Z entry : its bytes put in place of the empty text */
  const blocks = [];
  for (const f of withZ) { const h = tar([{ name: f.name, text: f.bin ? "x".repeat(f.bin.length) : f.text }]).slice(0, 512); blocks.push(h, f.bin ? new Uint8Array(f.bin) : enc.encode(f.text), new Uint8Array((512 - ((f.bin ? f.bin.length : enc.encode(f.text).length) % 512)) % 512)); }
  blocks.push(new Uint8Array(1024)); const tb = new Uint8Array(blocks.reduce((s, b) => s + b.length, 0)); let o = 0; for (const b of blocks) { tb.set(b, o); o += b.length; }
  assert.ok(isTar(t) && isTar(tb));
  const r = untar(tb); assert.equal(r.files.length, files.length); assert.ok(r.files.some((f) => f.name.endsWith("features.Z")));
  const x = await expandArchive(gzipSync(Buffer.from(tb))); assert.ok(x.files.some((f) => f.name === "capteur/steps/pcb/layers/bottom/features"), ".Z decoded, name without .Z");
  const viaTgz = await importFiles([{ name: "capteur.tgz", bytes: new Uint8Array(gzipSync(Buffer.from(tb))) }], { date: new Date("2026-12-05") });
  const plain = await importFiles(odbFiles(), { date: new Date("2026-12-05") });
  assert.equal(viaTgz.kind, "odb"); assert.deepEqual(viaTgz.board.parts.map((p) => [p.ref, p.at]), plain.board.parts.map((p) => [p.ref, p.at])); assert.deepEqual(viaTgz.board.tracks.map((t) => t.pts), plain.board.tracks.map((t) => t.pts));
  assert.equal(viaTgz.board.name, "capteur");
  await assert.rejects(importFiles([{ name: "x.tgz", bytes: new Uint8Array(gzipSync(Buffer.from(tar([{ name: "a/readme.txt", text: "hello" }])))) }]), /Aucun fichier de carte/);
  assert.throws(() => readOdb([{ name: "a/misc/info", text: "UNITS=MM" }]), /matrix\/matrix/);
});
