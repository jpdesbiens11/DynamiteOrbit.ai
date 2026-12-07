/* The kinematic chain of a part that drives (PF 12-07 ; JP, 7 décembre 2026, sur le Rover : « le moteur n'est pas couplé à l'axe des roues,
   c'est voulu ? ça avancera pas fort ») — core/drive_chain.js, DFA-12, the guide, the skill. A fictive case : a motor on a plate whose pinion
   meshes nothing is flagged ; the same with a ring gear, a shaft and a wheel coupled to it is not. */
import test from "node:test";
import assert from "node:assert/strict";
import { driveChains, driveOutputs, driveLinks, chainFindings, relationFindings, fitPass, ratioWords, RELATION_KINDS, TORQUE_MEANS } from "../../web/js/core/drive_chain.js";
import { checkAssembly } from "../../web/js/analysis/dfa_rules.js";
import { RULEBOOK } from "../../web/js/analysis/dfx_rules.js";
import { projectIssues, assemblyIssues } from "../../web/js/core/guide_checks.js";
import { INTERFACE_TYPES, DRIVE_KINDS, compileInterface } from "../../web/js/cad/interfaces.js";
import { STEP_READ } from "../../web/js/core/step_interfaces.js";
import { liveAsm, offOf } from "../../web/js/core/asm_live.js";
import { flatAsm } from "../../web/js/core/asm_levels.js";
import { formSub, dissolveSub } from "../../web/js/core/asm_form.js";
import { nextJoint, freeInterfaces } from "../../web/js/core/assembly_logic.js";
import { TRACKED } from "../../web/js/core/uid.js";
import { DEMO_ROVER } from "../../web/js/demo/demo_rover.js";
import SKILL from "../../web/js/skills/data/assembly.js";
import SKILL_FR from "../../web/js/skills/fr/assembly.js";

const clone = (x) => JSON.parse(JSON.stringify(x));
const fit = (id, side, d, f, o = {}) => ({ id, type: "fit", side, key: `k_${id}`, partner: "—", face: "+Z", params: { d, length: 8, fit: f, ...o } });
/* the fictive parts : a plate, a motor with its pinion, a ring gear (couronne), a shaft, a wheel */
const PARTS = [
  { dw: "part/1", id: "DEMO-PLAQUE", name: "Plaque", material: "AL6061-T6", process: "cnc_milling", interfaces: [
    { id: "IF1", type: "bolt_pattern", side: "A", key: "moteur", partner: "Moteur", face: "+Z", params: { screw: "M3", pattern: { type: "points", pts: [[-8, 0], [8, 0]] } } },
    fit("IF2", "B", 6, "H7/g6")] },      // the bearing of the shaft : with clearance, the shaft turns in it
  { dw: "part/1", id: "DEMO-MOTEUR", name: "Moteur", material: "STEEL-1018", process: "purchased", interfaces: [
    { id: "IF1", type: "bolt_pattern", side: "B", key: "moteur", partner: "Plaque", face: "-Z", params: { screw: "M3", pattern: { type: "points", pts: [[-8, 0], [8, 0]] } } },
    { id: "IF2", type: "drive", side: "A", key: "pignon", partner: "Couronne", face: "-Z", name: "Pignon", params: { d: 3, kind: "pinion" }, drives: [{ part: "DEMO-ROUE", sure: true }] }] },
  { dw: "part/1", id: "DEMO-COURONNE", name: "Couronne", material: "POM", process: "injection_molding", interfaces: [fit("IF1", "B", 6, "H7/p6")] },
  { dw: "part/1", id: "DEMO-ARBRE", name: "Arbre", material: "STEEL-1018", process: "cnc_turning", interfaces: [fit("IF1", "A", 6, "H7/g6"), fit("IF2", "A", 6, "H7/p6"), fit("IF3", "A", 6, "H7/k6", { torque: "key" })] },
  { dw: "part/1", id: "DEMO-ROUE", name: "Roue", material: "ABS", process: "injection_molding", interfaces: [fit("IF1", "B", 6, "H7/k6", { torque: "key" })] },
];
const specOf = (id) => PARTS.find((p) => p.id === id) || null;
const alone = () => ({ id: "ASM-SEUL", instances: [{ id: "plaque", part: "DEMO-PLAQUE", fixed: true }, { id: "moteur", part: "DEMO-MOTEUR" }],
  mates: [{ id: "M1", a: { inst: "plaque", iface: "IF1" }, b: { inst: "moteur", iface: "IF1" } }] });
const coupled = () => { const a = alone(); a.id = "ASM-ROUE";
  a.instances.push({ id: "couronne", part: "DEMO-COURONNE" }, { id: "arbre", part: "DEMO-ARBRE" }, { id: "roue", part: "DEMO-ROUE" });
  a.mates.push({ id: "M2", a: { inst: "arbre", iface: "IF1" }, b: { inst: "plaque", iface: "IF2" } }, { id: "M3", a: { inst: "arbre", iface: "IF2" }, b: { inst: "couronne", iface: "IF1" } },
    { id: "M4", a: { inst: "arbre", iface: "IF3" }, b: { inst: "roue", iface: "IF1" } });
  a.relations = [{ id: "M5", kind: "gear", a: { inst: "moteur", iface: "IF2" }, b: { inst: "couronne" }, ratio: 4 }];      // the pinion meshes the ring gear, 4 : 1
  return a; };
const parts = () => Object.fromEntries(PARTS.map((p) => [p.id, { spec: p }]));

test("a motor on a plate whose pinion meshes nothing : the check says it, DFA-12 and the guide", () => {
  const [c] = driveChains(alone(), specOf);
  assert.equal(c.state, "free"); assert.equal(c.kind, "pinion"); assert.deepEqual([c.inst, c.iface, c.node], ["moteur", "IF2", "moteur#IF2"]);
  const f = chainFindings(c); assert.deepEqual(f.map((x) => [x.level, x.code]), [["error", "free"]]); assert.match(f[0].text, /n'est accouplée à rien : son pignon n'engrène rien/);
  const dfa = checkAssembly(alone(), { parts: parts() }).findings.filter((x) => x.id === "DFA-12" || x.rule === "DFA-12");
  assert.equal(dfa.length, 1); assert.equal(dfa[0].severity, "error"); assert.match(dfa[0].message, /^La sortie « Pignon »/);
  const g = assemblyIssues(alone(), new Map(PARTS.map((p) => [p.id, p]))); assert.ok(g.some((x) => x.level === "error" && /ASM-SEUL — la sortie « Pignon » de DEMO-MOTEUR \(moteur\) n'est accouplée à rien/.test(x.text)), "the guide says it");
  assert.ok(!checkAssembly(alone(), { parts: parts() }).findings.some((x) => (x.id === "DFA-02") && /IF2 \(drive/.test(x.message)), "the output is DFA-12's, not a free interface of DFA-02");
});

test("the same with a ring gear and a shaft coupled to a wheel : the chain reaches it, nothing is flagged", () => {
  const [c] = driveChains(coupled(), specOf);
  assert.equal(c.state, "ok"); assert.equal(c.locked, null); assert.deepEqual(c.reached.map((r) => [r.inst, r.k]), [["couronne", 4], ["arbre", 4], ["roue", 4]]);
  assert.deepEqual(c.targets.map((t) => [t.part, t.got, t.n, t.state]), [["DEMO-ROUE", 1, 1, "ok"]]); assert.equal(ratioWords(c.targets[0].k), "réduction 4 : 1");
  assert.deepEqual(c.free.map((x) => x.id), ["M2"], "the shaft turns in its bearing : the plate does not turn with it");
  assert.deepEqual(chainFindings(c), []);
  const dfa = checkAssembly(coupled(), { parts: parts() }); assert.deepEqual(dfa.findings.filter((x) => x.id === "DFA-12"), []); assert.ok(dfa.rules.includes("DFA-12"));
  assert.deepEqual(assemblyIssues(coupled(), new Map(PARTS.map((p) => [p.id, p]))).filter((x) => /sortie|chaîne|relation/.test(x.text)), []);
  assert.ok(!freeInterfaces(coupled(), { "DEMO-MOTEUR": { interfaces: PARTS[1].interfaces } }).some((x) => x.iface.id === "IF2"), "the pinion that meshes by a relation waits for nothing");
});

test("what breaks a chain is said : a wheel that turns free, a shaft pressed in the frame, a joint that cannot be followed, a missing ratio, two ratios", () => {
  const free = coupled(); free.mates[3] = { ...free.mates[3], a: { inst: "arbre", iface: "IF1" } };      // the wheel on the plain journal of the shaft (H7/g6) : it turns free
  const PF = PARTS.map((p) => p.id === "DEMO-ROUE" ? { ...p, interfaces: [fit("IF1", "B", 6, "H7/g6")] } : p), sF = (id) => PF.find((p) => p.id === id);
  let [c] = driveChains(free, sF); assert.equal(c.state, "short"); const f = chainFindings(c); assert.equal(f[0].code, "short"); assert.match(f[0].text, /ne mène pas à DEMO-ROUE : elle s'arrête à couronne, arbre ; M2 .* M4 \(ajustement H7\/g6 avec jeu : la pièce y tourne libre\)/);
  const pressed = coupled(), press = (f) => { PARTS[0].interfaces[1].params.fit = f; PARTS[3].interfaces[0].params.fit = f; };      // the bearing becomes a press fit, on both sides : the shaft is held by the frame
  press("H7/s6"); [c] = driveChains(pressed, specOf); press("H7/g6"); assert.equal(c.state, "locked"); assert.equal(chainFindings(c)[0].code, "locked"); assert.match(chainFindings(c)[0].text, /ne peut pas tourner/);
  const planar = coupled(); planar.mates[3] = { id: "M4", a: { inst: "arbre", iface: "IF9" }, b: { inst: "roue", iface: "IF9" } };
  const PP = PARTS.map((p) => (p.id === "DEMO-ARBRE" || p.id === "DEMO-ROUE" ? { ...p, interfaces: [...p.interfaces, { id: "IF9", type: "planar", side: "A", params: { w: 5, h: 5 } }] } : p));
  [c] = driveChains(planar, (id) => PP.find((p) => p.id === id)); assert.equal(c.state, "check"); assert.deepEqual(c.unknown.map((x) => x.id), ["M4"]); assert.equal(chainFindings(c)[0].level, "warn"); assert.match(chainFindings(c)[0].text, /à vérifier/);
  const noRatio = coupled(); delete noRatio.relations[0].ratio; [c] = driveChains(noRatio, specOf);
  assert.equal(c.targets[0].state, "ok"); assert.equal(c.targets[0].k, null); assert.deepEqual(chainFindings(c).map((x) => x.code), ["ratio"]); assert.deepEqual(relationFindings(noRatio).map((x) => [x.level, x.code]), [["todo", "ratio"]]);
  const two = coupled(); two.relations.push({ id: "M6", kind: "belt", a: { inst: "moteur", iface: "IF2" }, b: { inst: "roue" }, ratio: 3 }); [c] = driveChains(two, specOf);
  assert.ok(c.binds); assert.ok(chainFindings(c).some((x) => x.code === "binds" && x.level === "error"), "4 : 1 by the gear, 3 : 1 by the belt : the chain binds");
  const none = coupled(); none.instances.find((i) => i.id === "moteur").part = "DEMO-MOTEUR-X"; assert.deepEqual(driveChains(none, specOf), [], "no part that drives : nothing to follow");
});

test("the fits, by ISO 286 : clearance turns free, transition needs a key, interference carries ; a declared means carries", () => {
  assert.deepEqual(["H7/g6", "H7/h6", "G7/h6", "H7/k6", "H7/n6", "H7/p6", "H7/s6", "S7/h6", "X"].map((f) => fitPass(f).pass), ["free", "free", "free", "unknown", "unknown", "rigid", "rigid", "rigid", "unknown"]);
  for (const k of Object.keys(TORQUE_MEANS)) assert.equal(fitPass("H7/g6", k).pass, "rigid", k);
  assert.ok(Object.values(RELATION_KINDS).every((K) => K.label && K.fr && K.note)); assert.ok(Object.values(DRIVE_KINDS).every((K) => K.label && K.fr));
});

test("geometric mates : what the solver leaves free decides ; without it, to check", () => {
  const a = alone(); a.instances.push({ id: "roue", part: "DEMO-ROUE" }); a.geomates = [{ id: "M7", kind: "concentric", a: { inst: "roue", ref: { by: { op: "iface", src: "IF1" } } }, b: { inst: "moteur", ref: { by: { op: "iface", src: "IF2" } } } }];
  const l = (o) => driveLinks(a, specOf, o).find((x) => x.id === "M7");
  assert.equal(l().pass, "unknown"); assert.equal(l().b, "moteur#IF2", "held to the face of the output, it holds the output");
  assert.equal(l({ dof: { roue: { rot: 1 } } }).pass, "free"); assert.equal(l({ dof: { roue: { rot: 0 } } }).pass, "rigid");
  assert.equal(driveChains(a, specOf, { dof: { roue: { rot: 0 } } })[0].state, "ok");
});

test("a gear relation is read like every joint : On / Off, the levels, formed and dissolved, the numbers, the round trips", () => {
  const a = coupled(); a.relations[0].off = true;
  assert.deepEqual(liveAsm(a).relations, []); assert.equal(driveChains(a, specOf)[0].state, "free", "at Off it counts for nothing");
  a.relations[0].off = false; a.instances.find((i) => i.id === "couronne").off = true; assert.deepEqual(liveAsm(a).relations, []); assert.ok(offOf(a).mates.includes("M5"), "it waits for its part");
  assert.equal(nextJoint(coupled()), 6, "a relation takes its number in the sequence of the joints"); assert.ok(TRACKED.assembly.relations, "followed by the round trips");
  const p = { parts: clone(PARTS), assemblies: [coupled()] }, r = formSub(p, "ASM-ROUE", ["moteur", "couronne", "arbre", "roue"], { id: "ASM-TRAIN" });
  const sub = p.assemblies.find((x) => x.id === "ASM-TRAIN"); assert.deepEqual(sub.relations.map((x) => x.id), ["M5"]); assert.equal((p.assemblies[0].relations || []).length, 0); assert.ok(r.inner.includes("M5"));
  const find = (id) => p.assemblies.find((x) => x.id === id) || null, flat = flatAsm(p.assemblies[0], find);
  assert.deepEqual(flat.relations.map((x) => [x.id, x.a.inst, x.of]), [[`${r.inst}~M5`, `${r.inst}~moteur`, r.inst]], "opened through the levels, marked `of`");
  assert.equal(driveChains(flat, specOf)[0].state, "ok", "the chain runs through the levels");
  dissolveSub(p, "ASM-ROUE", r.inst); assert.deepEqual(p.assemblies[0].relations.map((x) => [x.id, x.a.inst, x.b.inst]), [["M5", "moteur", "couronne"]]);
  /* the guide reads a chain once, in the assembly that holds the others */
  const q = { parts: clone(PARTS), assemblies: [alone()] }; formSub(q, "ASM-SEUL", ["moteur"], { id: "ASM-MOT" });
  assert.equal(projectIssues(q).filter((x) => /n'est accouplée à rien/.test(x.text)).map((x) => x.ref).join(), "ASM-SEUL");
});

test("the rule : DFA-12 in the rulebook, ASM-71 MUST in the skill with its check, in French too ; a drive interface adds no shape and says it is not read in a STEP", () => {
  const r = RULEBOOK.flatMap((b) => b.rules).find((x) => x.id === "DFA-12"); assert.ok(r); assert.equal(r.title, "Kinematic chain"); assert.match(r.source, /Gear mate.*Motion constraints.*Gear relation/);
  const rule = SKILL.sections.flatMap((s) => s.rules).find((x) => x.id === "ASM-71"); assert.equal(rule.level, "must"); assert.equal(rule.check, "DFA-12"); assert.ok(SKILL_FR.rules["ASM-71"]);
  for (const t of Object.keys(INTERFACE_TYPES)) { assert.ok(STEP_READ[t], `${t} says whether it is read in a STEP`); assert.equal(typeof STEP_READ[t].read, "boolean"); assert.ok(STEP_READ[t].why); }
  assert.equal(STEP_READ.drive.read, false); assert.deepEqual(compileInterface({ type: "drive", side: "A", face: "-Z", params: { d: 3 } }, 0).features, []); assert.equal(INTERFACE_TYPES.drive.gdt({}), null);
});

test("the Rover : its motor and its servo declare their output, the design unchanged — and the check finds what JP found", () => {
  const motor = DEMO_ROVER.parts.find((p) => p.id === "RVR-1020-01"), servo = DEMO_ROVER.parts.find((p) => p.id === "RVR-1040-02");
  for (const p of [motor, servo]) { const o = p.interfaces.find((i) => i.type === "drive"); assert.ok(o && o.side === "A" && o.drives.length, p.id); assert.ok(o.drives.every((t) => t.sure === false && t.part === "RVR-1010-W"), "an example, until a person confirms it"); }
  assert.deepEqual(motor.features.map((f) => f.id), ["carcasse", "flasque", "arbre", "pignon", undefined], "the shape is the same");
  const find = (id) => DEMO_ROVER.assemblies.find((a) => a.id === id) || null, flat = flatAsm(DEMO_ROVER.assemblies[0], find), sOf = (id) => DEMO_ROVER.parts.find((p) => p.id === id);
  const chains = driveChains(flat, sOf); assert.deepEqual(chains.map((c) => [c.part, c.state]), [["RVR-1020-01", "free"], ["RVR-1040-02", "free"]], "12-07 : the pinion meshes nothing, the horn moves nothing");
  assert.equal(driveOutputs(flat, sOf).length, 2);
});
