/* The examples a project carries, and how they leave (JP, 30 novembre 2026 : « on doit pouvoir montrer chaque exemple de section et aussi
   supprimer ces exemples quand le vrai produit arrive ») : marked when an « Exemple » button puts them in, listed, taken out in one step with what
   hangs on them — and every section that offers an example offers the way out. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { EXAMPLES, asExample, examplesIn, dropExample, dropAllExamples, dropBoard, examplesGuide, exampleName } from "../../web/js/core/examples.js";
import { firstBoard } from "../../web/js/demo/demo_first.js";
import { rs485Board } from "../../web/js/demo/demo_rs485.js";
import { demoBoard } from "../../web/js/demo/demo_pcba.js";
import { tableOf, putBoard, chainCopy, tableLinks } from "../../web/js/pcba/lab_table.js";

const read = (f) => readFileSync(new URL(`../../web/js/${f}`, import.meta.url), "utf8");
const project = () => {
  const p = { id: "p", name: "Essai", parts: [], assemblies: [], boards: [asExample(rs485Board(), "rs485"), asExample({ ...rs485Board(), id: "NODE-485-B" }, "rs485b"), asExample(demoBoard(), "drive"), firstBoard()],
    software: [{ id: "SW-1", name: "Logiciel", example: "software", objects: [], wires: [] }, { id: "SW-2", name: "Le vrai", objects: [], wires: [] }], reqs: { rows: [], example: "rover" } };
  for (const b of p.boards) putBoard(p, b.id);
  return p;
};

test("an example is marked when it comes in, and the project lists what it carries", () => {
  const p = project(), L = examplesIn(p);
  assert.deepEqual(L.map((x) => `${x.kind}:${x.id}:${x.example}`), ["reqs:reqs:rover", `board:${p.boards[0].id}:rs485`, "board:NODE-485-B:rs485b", `board:${p.boards[2].id}:drive`, "software:SW-1:software"], "a board loaded as itself, not as an example, is not listed");
  assert.equal(asExample({ id: "X" }, "first").example, "first"); assert.equal(exampleName("rover"), "le Rover"); assert.equal(exampleName("autre"), "autre");
  for (const [k, v] of Object.entries(EXAMPLES)) assert.ok(v.name && v.what, k);
  assert.match(examplesGuide(p)[0].text, /5 exemples/); assert.deepEqual(examplesGuide({}), []);
});

test("a board leaves with what hangs on it : its twin when no assembly places it, its copies, cables and unplugged wires on the table", () => {
  const p = project(), id = p.boards[0].id;
  p.parts.push({ id: "TW-1", family: "pcb", pcb: {} }); p.boards[0].part = "TW-1";
  chainCopy(p, id); const t = p.labTable; t.fieldOff = [`${id}:J1.1`, "NODE-485-B:J1.1"];
  assert.ok(t.boards.some((k) => k.startsWith(`${id}#`)), "a copy on the table"); assert.ok(tableLinks(p).some((l) => l.a.startsWith(id) || l.b.startsWith(id)));
  const went = dropBoard(p, id);
  assert.ok(!p.boards.some((b) => b.id === id)); assert.ok(!p.parts.some((x) => x.id === "TW-1"), "its twin goes"); assert.match(went.join(" "), /jumeau/);
  assert.ok(!p.labTable.boards.some((k) => k === id || k.startsWith(`${id}#`)), "every copy leaves the table");
  assert.ok(p.labTable.links.every((l) => !l.a.startsWith(`${id}:`) && !l.a.startsWith(`${id}#`) && !l.b.startsWith(`${id}:`) && !l.b.startsWith(`${id}#`)));
  assert.deepEqual(p.labTable.fieldOff, ["NODE-485-B:J1.1"]);
  const q = project(), qid = q.boards[0].id; q.parts.push({ id: "TW-2", family: "pcb", pcb: {} }); q.boards[0].part = "TW-2"; q.assemblies.push({ id: "A", instances: [{ id: "i1", part: "TW-2" }] });
  dropBoard(q, qid); assert.ok(q.parts.some((x) => x.id === "TW-2"), "a twin some assembly places stays : the person put it there");
  assert.deepEqual(dropBoard(q, "NOPE"), []);
});

test("one example out, or all of them : the software, the requirements, the boards — what is not an example stays", () => {
  const p = project();
  assert.match(dropExample(p, "software", "SW-1").join(), /SW-1/); assert.deepEqual(p.software.map((d) => d.id), ["SW-2"]);
  assert.match(dropExample(p, "reqs", "reqs").join(), /exigences/); assert.equal(p.reqs, undefined); assert.deepEqual(dropExample(p, "reqs", "reqs"), []);
  const q = project(), went = dropAllExamples(q);
  assert.ok(went.length >= 5); assert.deepEqual(examplesIn(q), []); assert.deepEqual(q.boards.map((b) => b.id), [firstBoard().id], "the board loaded as itself stays");
  assert.deepEqual(q.software.map((d) => d.id), ["SW-2"]);
});

test("wired : every section that offers an example marks it and offers « Retirer l'exemple »", () => {
  const pcba = read("modules/pcba.js"); assert.match(pcba, /asExample\(rs485Board\(\), "rs485"\)/); assert.match(pcba, /asExample\(firstBoard\(\), "first"\)/); assert.match(pcba, /board\.example \? exampleDrop\(board\)/); assert.match(pcba, /dropExample\(p, "board", id\)/);
  const lab = read("modules/elab.js"); for (const k of ["drive", "first", "rs485"]) assert.match(lab, new RegExp(`asExample\\(\\w+\\(\\), "${k}"\\)`), k); assert.match(lab, /board\(\)\.example \?/);
  const table = read("modules/elab_table.js"); for (const k of ["rs485", "rs485b", "drive"]) assert.match(table, new RegExp(`"${k}"\\)`), k); assert.match(table, /dropExamples/); assert.match(table, /data-example-drop|exampleDrop = "table"/);
  for (const f of ["modules/sw.js", "modules/sw_req.js", "modules/sw_verify.js"]) assert.match(read(f), /\{ \.\.\.demoDesign\(\), example: "software" \}/, f);
  const lean = read("modules/sw_lean_ui.js"); assert.match(lean, /d && d\.example \? swDropExample\(d\)/); assert.match(lean, /dropExample\(p, "software", d\.id\)/);
  assert.match(read("modules/sw.js"), /swDropExample\(d, d\.example \? "Retirer l'exemple" : "Retirer le logiciel…"\)/);
  assert.match(read("modules/reqs_page.js"), /"Retirer l'exemple" : "Retirer la liste…"/);
});
