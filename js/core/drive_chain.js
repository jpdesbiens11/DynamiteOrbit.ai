/* DynamiteOrbit.ai — the kinematic chain of a part that drives (PF 12-07 ; JP, 7 décembre 2026, sur le Rover v0.348.0 : « le moteur n'est
   pas couplé à l'axe des roues, c'est voulu ? ça avancera pas fort »). A motor, a servo, a gearbox declares its OUTPUT — an interface
   « drive », side A (cad/interfaces.js) — and what it must drive (`drives` : a part, an interface ; an example until a person confirms it).
   From that output, the chain is walked through what carries a turn :
     a drive coupling (« drive » A ↔ B)                       rigid, turn for turn ;
     a shaft / bore fit                                        by its means of torque (`params.torque` : key, flat, set screw, spline, pin,
                                                               press) or, without one, by the letter of the shaft (ISO 286 : a – h clearance,
                                                               the part turns free on it ; js – n transition, a torque only with a key or a
                                                               set screw : to check ; p – zc interference, a press fit : it carries) ;
     a bolt pattern, dowel pins, a bond, a weld, a cut-out     rigid ;
     a planar contact, a rail, a pressure contact              the joint does not say whether the turn passes : to check ;
     a gear or belt relation of the assembly (`relations`)     with its ratio (turns of a for one turn of b) ;
     geometric mates                                           what the solver leaves free (opts.dof : { [instance] : { rot } }) — no turn
                                                               left : rigid ; a turn left : it turns free ; without the solver : to check.
   Convention (« Conventions établies d'abord ») : the mechanical mates of the modellers — SolidWorks « Gear mate » (it relates the turns
   of two components by a ratio and positions nothing), Inventor « Motion constraints » (Rotation), Onshape « Gear relation » (a relation
   between two mates). Here the relation names the two instances and, on the side that drives, its output interface.
   The output is tied to the frame that holds the part (its carcass and what is rigid with it) : it cannot turn — said. Two paths that
   give two ratios to one part : the chain binds — said. What cannot be followed is said (« à vérifier »), never guessed. Pure. */

import { INTERFACE_TYPES } from "../cad/interfaces.js";
import { WOOD_JOINT_FACTS } from "../cad/interfaces_wood.js";

/** The relations of an assembly, as the trade says them. */
export const RELATION_KINDS = {
  gear: { label: "Gear relation", fr: "relation d'engrenage", note: "deux roues dentées qui engrènent : les tours de l'une font tourner l'autre, au rapport de leurs dents" },
  belt: { label: "Belt / chain relation", fr: "relation de courroie ou de chaîne", note: "deux poulies ou deux pignons reliés : même sens de rotation, au rapport de leurs diamètres" },
};
/** How a fit carries a torque besides its fit (fit `params.torque`). */
export const TORQUE_MEANS = {
  key: { label: "Parallel key", fr: "clavette parallèle" }, flat: { label: "D-flat", fr: "méplat" }, setscrew: { label: "Set screw", fr: "vis de pression" },
  spline: { label: "Spline", fr: "cannelures" }, pin: { label: "Cross pin", fr: "goupille transversale" }, press: { label: "Press fit", fr: "emmanchement serré" },
};
const RIGID = new Set(["drive", "bolt_pattern", "pins", "bond", "weld", "cutout", ...Object.keys(WOOD_JOINT_FACTS).filter((k) => WOOD_JOINT_FACTS[k].rigid)]);
const SAY = { drive: "accouplement d'entraînement", bolt_pattern: "motif de vis", pins: "goupilles", bond: "joint collé", weld: "soudure", cutout: "découpe de panneau", planar: "appui plan", rail: "rail", contact: "contact par pression", fit: "ajustement", ...Object.fromEntries(Object.entries(WOOD_JOINT_FACTS).map(([k, v]) => [k, v.say])) };
const LETTERS = ["a", "b", "c", "cd", "d", "e", "ef", "f", "fg", "g", "h", "js", "j", "k", "m", "n", "p", "r", "s", "t", "u", "v", "x", "y", "z", "za", "zb", "zc"];
const r3 = (x) => Math.round(x * 1000) / 1000;
const fr = (x) => String(r3(x)).replace(".", ",");
const SEP = "~", topOf = (id) => String(id).split(SEP)[0];

/** What a fit does to a turn : { pass : "rigid" | "free" | "unknown", why }. fit : « H7/g6 » ; torque : a key of TORQUE_MEANS. */
export function fitPass(fit, torque) {
  if (torque && TORQUE_MEANS[torque]) return { pass: "rigid", why: `ajustement tenu par ${TORQUE_MEANS[torque].fr} (${TORQUE_MEANS[torque].label})` };
  const [hole = "", shaft = ""] = String(fit || "").split("/").map((s) => s.trim()), letter = (s) => (/^([a-zA-Z]+)/.exec(s) || [])[1] || "";
  const h = letter(hole), s = letter(shaft), use = h === "H" || !(s === "h") ? s.toLowerCase() : h.toLowerCase();      // hole basis : the shaft says it ; shaft basis (h) : the hole does
  const k = LETTERS.indexOf(use);
  if (k < 0) return { pass: "unknown", why: `ajustement « ${fit || "?"} » que l'outil ne sait pas lire` };
  if (k <= LETTERS.indexOf("h")) return { pass: "free", why: `ajustement ${fit} avec jeu : la pièce y tourne libre` };
  if (k <= LETTERS.indexOf("n")) return { pass: "unknown", why: `ajustement ${fit} incertain : il ne tient un couple qu'avec une clavette, un méplat ou une vis de pression` };
  return { pass: "rigid", why: `ajustement ${fit} serré : la pièce tourne avec l'arbre` };
}
/** What a joint of interfaces does to a turn. type : the interface type ; params : the shared parameters. */
export function matePass(type, params = {}) {
  if (type === "fit") return fitPass(params.fit || INTERFACE_TYPES.fit.params.fit, params.torque);
  if (RIGID.has(type)) return { pass: "rigid", why: `${SAY[type]} : les deux pièces tournent ensemble` };
  return { pass: "unknown", why: `${SAY[type] || type} : le joint ne dit pas si la rotation passe` };
}

const ifacesOf = (spec) => ((spec && spec.interfaces) || []).map((x, k) => ({ ...x, id: x.id || `IF${k + 1}` })).filter((x) => !x.suppressed && !x.proposed);
const isOutput = (it) => it && it.type === "drive" && it.side !== "B";

/** The outputs of the parts that drive, in an assembly (opened : core/asm_levels.js flatAsm).
    specOf(partId) → the part. → [{ inst, part, iface, name, kind, d, drives, node }] */
export function driveOutputs(asm, specOf) {
  const out = [];
  for (const i of (asm && asm.instances) || []) for (const it of ifacesOf(specOf(i.part))) if (isOutput(it)) {
    const p = { ...INTERFACE_TYPES.drive.params, ...(it.params || {}) };
    out.push({ inst: i.id, part: i.part, iface: it.id, name: it.name || it.id, kind: p.kind, d: p.d, drives: Array.isArray(it.drives) ? it.drives : [], node: `${i.id}#${it.id}` });
  }
  return out;
}

/** The links of an assembly that carry a turn, or might : [{ id, what : "mate" | "geomate" | "relation", a, b (nodes), pass, ratio, why }].
    A node is an instance, or « instance#interface » for the output of a part that drives (it turns, the part does not). */
export function driveLinks(asm, specOf, opts = {}) {
  const inst = new Map(((asm && asm.instances) || []).map((i) => [i.id, i])), outs = new Map(), links = [];
  const iface = (ref) => { const i = ref && inst.get(ref.inst); if (!i) return null; let list = outs.get(i.part); if (!list) { list = ifacesOf(specOf(i.part)); outs.set(i.part, list); } return list.find((x) => x.id === ref.iface) || null; };
  const node = (ref) => (ref && ref.iface && isOutput(iface(ref)) ? `${ref.inst}#${ref.iface}` : ref && ref.inst);
  for (const m of (asm && asm.mates) || []) {
    if (!m.a || !m.b || !inst.has(m.a.inst) || !inst.has(m.b.inst)) continue;
    const ia = iface(m.a), ib = iface(m.b), type = (ia && ia.type) || (ib && ib.type), T = INTERFACE_TYPES[type];
    const params = { ...((T && T.params) || {}), ...((ib && ib.params) || {}), ...((ia && ia.params) || {}) };
    links.push({ id: m.id, what: "mate", a: node(m.a), b: node(m.b), ...matePass(type, params) });
  }
  const dof = opts.dof || null, held = (e) => { const s = e.ref && e.ref.by && e.ref.by.op === "iface" ? e.ref.by.src : null; return s && isOutput(iface({ inst: e.inst, iface: s })) ? `${e.inst}#${s}` : e.inst; };      // a mate held to the face of the output (core/geo_ref.js « iface ») holds the output
  for (const m of (asm && asm.geomates) || []) {
    if (m.off || !m.a || !m.b || !inst.has(m.a.inst) || !inst.has(m.b.inst)) continue;
    const d = dof && [m.a.inst, topOf(m.a.inst), m.b.inst, topOf(m.b.inst)].map((u) => dof[u]).find((x) => x && typeof x.rot === "number");
    links.push({ id: m.id, what: "geomate", a: held(m.a), b: held(m.b), ...(d ? (d.rot > 0 ? { pass: "free", why: "mate géométrique qui laisse un tour libre : la pièce tourne sur son axe" } : { pass: "rigid", why: "mates géométriques sans tour libre : les pièces tournent ensemble" })
      : { pass: "unknown", why: "mate géométrique : il place la pièce, il ne dit pas si la rotation passe (le solveur le dira à l'écran)" }) });
  }
  for (const r of (asm && asm.relations) || []) {
    if (r.off || !r.a || !r.b || !inst.has(r.a.inst) || !inst.has(r.b.inst)) continue;
    const K = RELATION_KINDS[r.kind] || RELATION_KINDS.gear, ratio = Number(r.ratio) > 0 ? Number(r.ratio) : null;
    links.push({ id: r.id, what: "relation", a: node(r.a), b: node(r.b), pass: "ratio", ratio, why: `${K.label}${ratio ? ` ${fr(ratio)} : 1` : ", rapport à entrer"}` });
  }
  return links;
}

/** The words of a ratio of turns (turns of the output for one turn of the part reached). */
export function ratioWords(k) {
  if (k === null || k === undefined || !(k > 0)) return "rapport inconnu";
  return Math.abs(k - 1) < 1e-9 ? "tour pour tour" : k > 1 ? `réduction ${fr(k)} : 1` : `multiplication 1 : ${fr(1 / k)}`;
}

/** The chain of one output. → { ...output, coupled, reached : [{ node, inst, part, k (turns of the output per turn), path }], free, unknown,
    locked, binds, targets : [{ part, iface, n, sure, note, have, got, k, state : ok | partial | none | check | absent }], state } —
    state : free (coupled to nothing, or only to what turns free) | locked | short (a target not reached) | check | todo (nothing to drive) | ok. */
export function driveChain(asm, specOf, out, opts = {}) {
  const links = opts.links || driveLinks(asm, specOf, opts), inst = new Map(((asm && asm.instances) || []).map((i) => [i.id, i]));
  const at = (n) => String(n).split("#")[0], partOf = (n) => (inst.get(at(n)) || {}).part;
  /* the frame that holds the part : its carcass, and what is rigid with it, and the fixed base */
  const ground = new Set([out.inst, ...[...inst.values()].filter((i) => i.fixed).map((i) => i.id)]), gq = [...ground];
  while (gq.length) { const n = gq.shift(); for (const l of links) if (l.pass === "rigid" && (l.a === n || l.b === n)) { const o = l.a === n ? l.b : l.a; if (!ground.has(o) && o !== out.node) { ground.add(o); gq.push(o); } } }
  const k = new Map([[out.node, 1]]), path = new Map([[out.node, []]]), q = [out.node], free = [], unknown = [], seenL = new Set();
  let locked = null, binds = null;
  while (q.length) {
    const n = q.shift();
    for (const l of links) {
      if (l.a !== n && l.b !== n) continue; const o = l.a === n ? l.b : l.a;
      if (l.pass === "free" || l.pass === "unknown") { if (!seenL.has(l.id) && !k.has(o)) { seenL.add(l.id); (l.pass === "free" ? free : unknown).push({ id: l.id, from: n, to: o, why: l.why }); } continue; }
      const kn = k.get(n), ko = l.pass === "ratio" ? (kn === null || l.ratio === null ? null : l.a === n ? kn * l.ratio : kn / l.ratio) : kn;
      if (ground.has(o)) { if (!locked) locked = { id: l.id, to: o, why: l.why }; continue; }
      if (k.has(o)) { const was = k.get(o); if (!binds && was !== null && ko !== null && Math.abs(was - ko) > 1e-6 * Math.max(1, was)) binds = { id: l.id, to: o, a: was, b: ko }; continue; }
      k.set(o, ko); path.set(o, [...path.get(n), l.id]); q.push(o);
    }
  }
  const touching = links.filter((l) => l.a === out.node || l.b === out.node), coupled = touching.some((l) => l.pass !== "free");
  const reached = [...k.keys()].filter((n) => n !== out.node).map((n) => ({ node: n, inst: at(n), part: partOf(n), k: k.get(n), path: path.get(n) }));
  const targets = (out.drives || []).map((t) => {
    const have = [...inst.values()].filter((i) => i.part === t.part).length, mine = reached.filter((r) => r.part === t.part), got = new Set(mine.map((r) => r.inst)).size, n = Math.max(1, Math.min(have || 1, Number(t.n) > 0 ? Number(t.n) : have || 1));
    const state = !have ? "absent" : got >= n ? "ok" : got > 0 ? "partial" : unknown.length ? "check" : "none";
    return { part: t.part, iface: t.iface || null, n, sure: !!t.sure, note: t.note || "", have, got, k: mine.length ? mine[0].k : null, state };
  });
  const state = !coupled ? "free" : locked ? "locked" : targets.some((t) => t.state === "none") ? "short" : !targets.length ? "todo" : targets.some((t) => t.state !== "ok") || unknown.length || binds ? "check" : "ok";
  return { ...out, coupled, touching: touching.map((l) => l.id), reached, free, unknown, locked, binds, targets, state };
}

/** Every chain of the assembly (opened). opts.dof : what the solver leaves free, by unit. */
export function driveChains(asm, specOf, opts = {}) {
  const links = driveLinks(asm, specOf, opts);
  return driveOutputs(asm, specOf).map((o) => driveChain(asm, specOf, o, { ...opts, links }));
}

/** What the solver leaves free, by unit, as driveLinks reads it (sol.geo of core/geo_mates.js geoStage). */
export const dofOf = (geo) => Object.fromEntries(Object.entries((geo && geo.units) || {}).filter(([, u]) => u && u.dof).map(([id, u]) => [id, { rot: u.dof.rot }]));

const IDLE = { pinion: "son pignon n'engrène rien", pulley: "sa poulie n'entraîne rien", spline: "sa sortie cannelée n'entraîne rien", shaft: "son arbre n'entraîne rien" };
/** What a chain lacks or gets wrong, in words : [{ level : error | todo | warn | tip, code, text }]. nameOf(instance id) → its name ; partOf(part id) → how the part is named. */
export function chainFindings(c, nameOf = (i) => i, partOf = (p) => p) {
  const out = [], add = (level, code, text) => out.push({ level, code, text }), who = `la sortie « ${c.name} » de ${nameOf(c.inst)}`;
  const ids = (list) => list.map((x) => `${x.id} (${x.why})`).join(", ");
  if (!c.coupled) add("error", "free", c.free.length ? `${who} n'entraîne rien : ${ids(c.free)}. Correctif : un accouplement qui transmet le couple (clavette, méplat, ajustement serré), ou une relation d'engrenage.`
    : `${who} n'est accouplée à rien : ${IDLE[c.kind] || IDLE.shaft}. Correctif : accouplez-la (interface « Drive coupling » côté B sur ce qu'elle entraîne) ou ajoutez une relation d'engrenage dans Assemblage › Chaînes cinématiques.`);
  else if (c.locked) add("error", "locked", `${who} est liée rigidement à ce qui tient la pièce (${c.locked.id} : ${c.locked.why}) : elle ne peut pas tourner. Correctif : un palier ou un ajustement avec jeu entre ce qui tourne et le bâti.`);
  if (c.binds) add("error", "binds", `${who} : deux chemins donnent deux rapports à ${nameOf(c.binds.to.split("#")[0])} (${ratioWords(c.binds.a)} et ${ratioWords(c.binds.b)}, par ${c.binds.id}) : la chaîne se bloque. Correctif : vérifiez les rapports des relations.`);
  if (c.coupled && !c.targets.length) add("todo", "target", `${who} : ce qu'elle doit entraîner est à entrer (une pièce, une interface). Correctif : la fiche de l'interface, « Entraîne ».`);
  for (const t of c.targets) {
    const what = `${partOf(t.part)}${t.iface ? ` (${t.iface})` : ""}`;
    if (!c.coupled || c.locked) break;
    if (t.state === "absent") add("warn", "absent", `${who} doit entraîner ${what}, qui n'est pas dans cet assemblage : à vérifier dans l'assemblage qui les tient ensemble.`);
    else if (t.state === "none") add("error", "short", `la chaîne de ${who} ne mène pas à ${what}${c.reached.length ? ` : elle s'arrête à ${[...new Set(c.reached.map((r) => nameOf(r.inst)))].join(", ")}` : ""}${c.free.length ? ` ; ${ids(c.free)}` : ""}. Correctif : accouplez ce qui manque, ou corrigez ce qu'elle doit entraîner.`);
    else if (t.state === "check") add("warn", "check", `la chaîne de ${who} vers ${what} passe par ce que l'outil ne sait pas suivre : ${ids(c.unknown)} — à vérifier.`);
    else if (t.state === "partial") add("warn", "partial", `la chaîne de ${who} mène à ${t.got} ${what} sur ${t.n}${c.unknown.length ? ` ; le reste passe par ${ids(c.unknown)}` : ""} — à vérifier.`);
    else if (c.reached.some((r) => r.part === t.part && r.k === null)) add("todo", "ratio", `la chaîne de ${who} mène à ${what}, mais un rapport est à entrer sur une relation d'engrenage.`);
    if (!t.sure && t.state !== "absent") add("warn", "unsure", `${who} : « entraîne ${what} » est un exemple, à confirmer par une personne.`);
  }
  if (c.coupled && !c.locked && c.unknown.length && c.targets.every((t) => t.state === "ok")) add("tip", "unknown", `${who} : la chaîne atteint ce qu'elle doit entraîner ; ${ids(c.unknown)} reste à vérifier.`);
  return out;
}

/** The relations of an assembly that are wrong in themselves : [{ level, code, text }]. */
export function relationFindings(asm) {
  const out = [], inst = new Set(((asm && asm.instances) || []).map((i) => i.id));
  for (const r of (asm && asm.relations) || []) {
    if (r.off) continue;
    for (const e of [r.a, r.b]) if (!e || !inst.has(e.inst)) out.push({ level: "error", code: "gone", text: `la relation ${r.id} vise l'instance « ${e && e.inst} », qui n'existe plus. Correctif : supprimez-la.` });
    if (r.a && r.b && r.a.inst === r.b.inst) out.push({ level: "error", code: "self", text: `la relation ${r.id} relie ${r.a.inst} à elle-même.` });
    if (!RELATION_KINDS[r.kind]) out.push({ level: "warn", code: "kind", text: `la relation ${r.id} est d'un genre inconnu (« ${r.kind} ») : elle est lue comme un engrenage.` });
    if (!(Number(r.ratio) > 0)) out.push({ level: "todo", code: "ratio", text: `la relation ${r.id} : son rapport est à entrer (tours de ${r.a && r.a.inst} pour un tour de ${r.b && r.b.inst}).` });
  }
  return out;
}
