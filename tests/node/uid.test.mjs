/* Stable identifiers, origin and lock (core/uid.js) and the synchronous SHA-256 they rest on (core/sha256.js) : a uid derived from where an
   element is, the same every time ; written once, it survives a rename ; a human or external element is locked, a regeneration keeps it and
   says the conflict ; the three-way merge of a list by uid. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { sha256, canonical } from "../../web/js/core/sha256.js";
import { uidFor, isUid, ensureUids, missingUids, elementsOf, artefactUid, originOf, asOrigin, isLocked, lockState, setOrigin, keepLocked, threeWay, merge3, WAYS, TRACKED, ORIGINS } from "../../web/js/core/uid.js";
import { signature } from "../../web/js/core/review.js";
import { DEMO_ROVER } from "../../web/js/demo/demo_rover.js";

const node = (s) => createHash("sha256").update(s).digest("hex");

test("SHA-256 : the digest of sha256sum, for empty, short, block-sized, long and accented texts, and for bytes", () => {
  for (const s of ["", "abc", "a".repeat(55), "a".repeat(56), "a".repeat(64), "a".repeat(1000), "Pièce « Plaque » — 5 mm", "x".repeat(100003)]) assert.equal(sha256(s), node(s), `longueur ${s.length}`);
  assert.equal(sha256("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  assert.equal(sha256(new Uint8Array([0, 1, 2, 255])), createHash("sha256").update(Buffer.from([0, 1, 2, 255])).digest("hex"));
  assert.equal(canonical({ b: 1, a: [2, { d: undefined, c: 3 }] }), '{"a":[2,{"c":3}],"b":1}');
  assert.equal(canonical({ a: 1, b: 2 }), canonical({ b: 2, a: 1 }), "the order of the keys is not the content");
});

test("a uid is a UUID of version 8, derived from where the element is : the same every time, different elsewhere", () => {
  const u = uidFor("part:PN-0042"); assert.ok(isUid(u)); assert.equal(u[14], "8"); assert.ok("89ab".includes(u[19]));
  assert.equal(uidFor("part:PN-0042"), u); assert.notEqual(uidFor("part:PN-0043"), u);
  assert.equal(artefactUid("part", { id: "PN-0042" }), u); assert.equal(artefactUid("part", { id: "X", uid: u }), u, "a stored uid wins");
});

test("the Rover : every element followed has a uid ; written once, it survives a rename of the artefact and of the element", () => {
  const p = JSON.parse(JSON.stringify(DEMO_ROVER)), missing = missingUids(p);
  assert.ok(missing > 1000, `${missing} uids à poser`); assert.equal(JSON.stringify(p), JSON.stringify(DEMO_ROVER), "counting writes nothing");
  const before = JSON.parse(JSON.stringify(p)), n = ensureUids(p); assert.equal(n, missing); assert.equal(ensureUids(p), 0, "the second time, nothing to write");
  const part = p.parts.find((x) => (x.features || []).length > 2), f = part.features[1], fu = f.uid, pu = part.uid;
  assert.equal(pu, uidFor(`part:${part.id}`)); assert.equal(signature(part), signature(before.parts.find((x) => x.id === part.id)), "a uid is not the design : the review signature does not change");
  part.id = `${part.id}-NEW`; if (f.id) f.id = `${f.id}_renamed`;
  assert.equal(ensureUids(p), 0); assert.equal(part.uid, pu); assert.equal(f.uid, fu, "a rename keeps the uid");
  const E = elementsOf("board", p.boards[0]); assert.ok(E.some((e) => e.list === "tracks") && E.some((e) => e.list === "parts" && e.key === "J1"));
  assert.equal(new Set(E.map((e) => e.uid)).size, E.length, "one uid per element of a board");
  assert.ok(p.reqs === undefined || true); assert.ok(TRACKED.part.features && TRACKED.board.vias);
});

test("an element without a key, or with a repeated key, takes its place in the list", () => {
  const a = { id: "B", tracks: [{ net: "A" }, { net: "A" }], nets: [{ name: "N" }, { name: "N" }] }, E = elementsOf("board", a);
  assert.deepEqual(E.filter((e) => e.list === "nets").map((e) => e.key), ["N", "#1"]); assert.deepEqual(E.filter((e) => e.list === "tracks").map((e) => e.key), ["#0", "#1"]);
});

test("origin and lock : human and external locked by default, the Router's tracks are auto, an old element is unknown and free", () => {
  assert.equal(originOf({ auto: true }), "auto"); assert.equal(originOf({}), null); assert.equal(originOf({ origin: "externe:KiCad" }), "externe:KiCad");
  assert.equal(asOrigin("KiCad"), "externe:KiCad"); assert.equal(asOrigin("Claude"), "ia"); assert.equal(asOrigin("humain"), "humain"); assert.equal(asOrigin(""), null);
  assert.equal(isLocked({ origin: "humain" }), true); assert.equal(isLocked({ origin: "externe:Onshape" }), true); assert.equal(isLocked({ origin: "ia" }), false); assert.equal(isLocked({}), false);
  assert.equal(isLocked({ origin: "humain", locked: false }), false); assert.equal(isLocked({ origin: "auto", locked: true }), true);
  assert.match(lockState({ origin: "externe:KiCad" }).why, /KiCad/); assert.match(lockState({}).why, /inconnue/);
  const x = setOrigin({}, "KiCad"); assert.equal(x.origin, "externe:KiCad"); assert.ok(Object.keys(ORIGINS).length === 4);
});

test("a regeneration keeps a locked element as it was and says the conflict ; the free ones follow the tool", () => {
  const before = [{ ref: "R1", at: [1, 1], origin: "humain" }, { ref: "R2", at: [2, 2] }, { ref: "R3", at: [3, 3], origin: "externe:KiCad" }];
  const after = [{ ref: "R1", at: [9, 9] }, { ref: "R2", at: [8, 8] }, { ref: "R3", at: [3, 3] }, { ref: "R4", at: [4, 4] }];
  const r = keepLocked(before, after, (x) => x.ref, { what: "Placer" });
  assert.deepEqual(r.list.map((x) => `${x.ref}@${x.at}`).sort(), ["R1@1,1", "R2@8,8", "R3@3,3", "R4@4,4"]);
  assert.equal(r.conflicts.length, 1, "R3 was not changed : no conflict"); assert.match(r.conflicts[0].why, /Placer voulait changer R1/); assert.equal(r.kept, 2);
  assert.deepEqual(keepLocked([{ ref: "A" }], [{ ref: "B" }], (x) => x.ref), { list: [{ ref: "B" }], conflicts: [], kept: 0 }, "nothing locked : the tool's list as it is");
});

test("three ways : each state, and the merge of a list by uid with a conflict chosen", () => {
  assert.equal(threeWay("a", "a", "a"), "same"); assert.equal(threeWay("a", "b", "a"), "theirs"); assert.equal(threeWay("a", "a", "b"), "mine");
  assert.equal(threeWay("a", "b", "b"), "both"); assert.equal(threeWay("a", "b", "c"), "conflict"); assert.equal(threeWay(null, "b", null), "added-theirs");
  assert.equal(threeWay("a", null, "a"), "removed-theirs"); assert.equal(threeWay("a", null, "b"), "removed-theirs-changed-mine"); assert.equal(threeWay("a", "b", null), "changed-theirs-removed-mine");
  for (const s of ["same", "theirs", "mine", "both", "conflict", "added-theirs", "added-mine", "added-both", "removed-theirs", "removed-mine", "removed-both"]) assert.ok(WAYS[s], s);
  const U = (n) => uidFor(`t:${n}`);
  const base = [{ uid: U(1), id: "a", v: 1 }, { uid: U(2), id: "b", v: 1 }, { uid: U(3), id: "c", v: 1 }, { uid: U(4), id: "d", v: 1 }];
  const theirs = [{ uid: U(1), id: "a", v: 2 }, { uid: U(2), id: "b", v: 1 }, { uid: U(3), id: "c", v: 5 }, { uid: U(5), id: "e", v: 1 }];
  const mine = [{ uid: U(1), id: "a", v: 1 }, { uid: U(2), id: "b-renamed", v: 1 }, { uid: U(3), id: "c", v: 7 }, { uid: U(4), id: "d", v: 1 }];
  const m = merge3(base, theirs, mine), st = Object.fromEntries(m.rows.map((r) => [r.key, r.state]));
  assert.equal(st.a, "theirs"); assert.equal(st["b-renamed"], "mine"); assert.equal(st.c, "conflict"); assert.equal(st.d, "removed-theirs"); assert.equal(st.e, "added-theirs");
  assert.equal(m.conflicts, 1); assert.deepEqual(m.list.map((x) => `${x.id}:${x.v}`), ["a:2", "b-renamed:1", "c:7", "e:1"], "a conflict keeps mine unless chosen ; a rename here is kept");
  const t = merge3(base, theirs, mine, { choose: (r) => (r.state === "conflict" ? "theirs" : "mine") }); assert.ok(t.list.some((x) => x.id === "c" && x.v === 5));
  assert.equal(merge3(base, base, base).rows.every((r) => r.state === "same"), true);
});

test("the regenerations respect the lock : the Router keeps an external track, the Placer a human part, a locked twin is left as it is", async () => {
  const { clearRoutes } = await import("../../web/js/pcba/route.js"), { placeParts } = await import("../../web/js/pcba/place.js"), { syncTwins } = await import("../../web/js/pcba/twin.js");
  const { LIBRARY } = await import("../../web/js/pcba/library.js"), { firstBoard } = await import("../../web/js/demo/demo_first.js");
  const b = { tracks: [{ net: "A", auto: true }, { net: "B", auto: true, origin: "externe:KiCad" }, { net: "C" }, { net: "D", auto: true, locked: true }], vias: [{ net: "A", auto: true, origin: "humain" }] };
  clearRoutes(b); assert.deepEqual(b.tracks.map((t) => t.net), ["B", "C", "D"], "only the tool's own copper goes"); assert.equal(b.vias.length, 1);
  clearRoutes(b, { all: true }); assert.deepEqual(b.tracks.map((t) => t.net), ["B", "D"], "even « all » keeps what is locked");
  const board = firstBoard(), part = board.parts.find((p) => p.at); assert.ok(part, "the first board has a placed part");
  const at = [...part.at]; setOrigin(part, "humain");
  const r = placeParts(board, LIBRARY, {}); assert.deepEqual(part.at, at, "a part made by a person stays where it is"); assert.ok(r.notes.some((n) => n.includes(part.ref) && /verrouill/.test(n)));
  const project = { parts: [], boards: [firstBoard()] }; syncTwins(project, LIBRARY); const twin = project.parts[0]; assert.ok(twin, "the twin is born");
  twin.origin = "externe:Onshape"; const comps = JSON.stringify(twin.pcb.components); project.boards[0].parts[0].at = [project.boards[0].parts[0].at[0] + 1, project.boards[0].parts[0].at[1]];
  const out = syncTwins(project, LIBRARY); assert.equal(JSON.stringify(twin.pcb.components), comps, "a locked twin does not follow the board"); assert.ok(out.some((x) => x.held && /Onshape/.test(x.why)));
});
