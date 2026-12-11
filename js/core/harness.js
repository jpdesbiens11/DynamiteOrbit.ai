/* DynamiteOrbit.ai — the wire harness, a part of its own (JP, 6 décembre 2026 : « mettre les harnais entre les connecteurs et les sensors et
   le PCBA… attaché le routing des harnais… Ils seront des pièces à part entière comme mes employés font habituellement » ; par menu : routage
   3D attaché, plan à plat, liste des fils, nomenclature du harnais). The usage it follows : the routing modules of the mechanical modelers
   (SolidWorks Routing / Electrical 3D, Creo Cabling) — a harness is a part of the assembly, its ends in the connectors, its route through
   clips — and the documents of the harness makers : the formboard, the wire list (from-to), the bill of materials.
   def (spec.harness) = { asm (the assembly whose frame the route is written in), service, fill,
     ends: [{ id, label, inst (the housing in the assembly), part, board, ref (the header on the board : its nets), poles, at, dir }],
     nodes: [{ id, label, at }]  — where branches leave,
     segments: [{ id, from, to, via: [[x,y,z] | { inst } (a clip of the assembly)], pts (the line, resolved), off }],
     wires: [{ id, from: "P1.2", to: "P2.1", awg, color, net, amps, od, off }],
     coverings: [{ id, kind, segs: [...], off }] }
   The part is written again from it (harnessPart) : one sweep per segment, in the frame of the assembly — its instance stays at the origin.
   Pure : no kernel, no DOM. The attachments are resolved from a solved assembly by core/harness_attach.js. */

import { v3 } from "../cad/vec.js";
import { filletPath, polyLength } from "../cad/route.js";
import { wireOD, bundleDiameter, FILL, BEND, bendKind, SERVICE, SPAN, LEAD, AMPACITY_60C, COVERINGS, tieSpacing, colorOf, COLORS } from "./harness_data.js";

const r1 = (x) => Math.round(x * 10) / 10, r2 = (x) => Math.round(x * 100) / 100, fr = (x, d = 1) => String(Math.round(x * 10 ** d) / 10 ** d).replace(".", ",");
const live = (xs) => (xs || []).filter((x) => x && !x.off);
export const isHarness = (def) => !!(def && Array.isArray(def.ends) && Array.isArray(def.segments));
/** The point of a wire end « P1.3 » → { end: "P1", pin: 3 }. */
export const pinOf = (s) => { const m = /^(.+)\.(\d+)$/.exec(String(s || "")); return m ? { end: m[1], pin: Number(m[2]) } : { end: String(s || ""), pin: null }; };

/** A small harness to start from : two connectors, one branch. */
export const blankHarness = () => ({ service: SERVICE, fill: FILL,
  ends: [{ id: "P1", label: "J1", poles: 2, at: [0, 0, 0], dir: [1, 0, 0] }, { id: "P2", label: "J2", poles: 2, at: [200, 0, 0], dir: [-1, 0, 0] }], nodes: [],
  segments: [{ id: "S1", from: "P1", to: "P2", via: [] }], wires: [{ id: "W1", from: "P1.1", to: "P2.1", awg: 22, color: "RD" }, { id: "W2", from: "P1.2", to: "P2.2", awg: 22, color: "BK" }], coverings: [] });
/** A generic, fictitious harness : a controller connector, a breakout, a sensor and a motor branch — what « Exemple : un harnais » loads. */
export const exampleHarness = () => ({ service: SERVICE, fill: FILL,
  ends: [{ id: "P1", label: "J1 CTRL", poles: 6, at: [0, 0, 20], dir: [1, 0, 0] }, { id: "P2", label: "J2 SENSOR", poles: 3, at: [260, 90, 20], dir: [-1, 0, 0] }, { id: "P3", label: "J3 MOTOR", poles: 2, at: [240, -110, 20], dir: [0, 1, 0] }],
  nodes: [{ id: "N1", label: "BO1", at: [150, 0, 20] }],
  segments: [{ id: "S1", from: "P1", to: "N1", via: [[80, 0, 20]] }, { id: "S2", from: "N1", to: "P2", via: [[180, 90, 20]] }, { id: "S3", from: "N1", to: "P3", via: [[240, 0, 20]] }],
  wires: [{ id: "W1", from: "P1.1", to: "P2.1", awg: 24, color: "RD", net: "+5V" }, { id: "W2", from: "P1.2", to: "P2.2", awg: 24, color: "BK", net: "GND" }, { id: "W3", from: "P1.3", to: "P2.3", awg: 24, color: "WH", net: "SENSE" },
    { id: "W4", from: "P1.5", to: "P3.1", awg: 18, color: "RD/WH", net: "MOT+", amps: 4 }, { id: "W5", from: "P1.6", to: "P3.2", awg: 18, color: "BK/WH", net: "MOT-", amps: 4 }],
  coverings: [{ id: "C1", kind: "sleeve", segs: ["S1"] }, { id: "C2", kind: "heatshrink", segs: ["S3"] }] });

/** The definition put back in order — what comes from a file or an AI : ids, numbers, lists. */
export function tidyHarness(raw) {
  const d = { ...blankHarness(), ...(raw || {}) }, num = (v, f) => (Number.isFinite(Number(v)) && v !== null && v !== "" ? Number(v) : f), pt = (p, f = [0, 0, 0]) => (Array.isArray(p) && p.length >= 3 ? p.slice(0, 3).map((x) => num(x, 0)) : f);
  const list = (xs, pre) => (Array.isArray(xs) ? xs : []).filter((x) => x && typeof x === "object").map((x, k) => ({ ...x, id: String(x.id || `${pre}${k + 1}`) }));
  d.service = num(d.service, SERVICE); d.fill = Math.min(0.9069, Math.max(0.3, num(d.fill, FILL)));
  d.ends = list(d.ends, "P").map((e) => ({ ...e, poles: Math.max(1, Math.round(num(e.poles, 1))), at: pt(e.at), dir: v3.unit(pt(e.dir, [0, 0, 1])) }));
  d.nodes = list(d.nodes, "N").map((n) => ({ ...n, at: pt(n.at) }));
  d.segments = list(d.segments, "S").map((s) => ({ ...s, from: String(s.from || ""), to: String(s.to || ""), via: (Array.isArray(s.via) ? s.via : []).map((v) => (v && !Array.isArray(v) && typeof v === "object" ? { inst: String(v.inst || "") } : pt(v))) }));
  d.wires = list(d.wires, "W").map((w) => ({ ...w, awg: Math.round(num(w.awg, 22)) }));
  d.coverings = list(d.coverings, "C").map((c) => ({ ...c, kind: COVERINGS[c.kind] ? c.kind : "sleeve", segs: (Array.isArray(c.segs) ? c.segs : []).map(String) }));
  return d;
}

/* ---------- the tree ---------- */
/** Every point a segment may join : the ends and the nodes. */
const points = (def) => new Map([...(def.ends || []).map((e) => [e.id, { ...e, isEnd: true }]), ...(def.nodes || []).map((n) => [n.id, { ...n, isEnd: false }])]);
/** The segments a wire runs through, from its first end to its second : the path in the tree of the live segments, or null. */
export function wirePath(def, w) {
  const a = pinOf(w.from).end, b = pinOf(w.to).end, segs = live(def.segments), prev = new Map([[a, null]]), q = [a];
  while (q.length) { const x = q.shift(); if (x === b) break; for (const s of segs) { const y = s.from === x ? s.to : s.to === x ? s.from : null; if (y && !prev.has(y)) { prev.set(y, { s: s.id, x }); q.push(y); } } }
  if (!prev.has(b)) return null;
  const out = []; for (let x = b; prev.get(x); x = prev.get(x).x) out.unshift(prev.get(x).s);
  return out;
}
/** The wires of each segment. → Map(segment id → [wire]) */
export function segmentWires(def) {
  const m = new Map(live(def.segments).map((s) => [s.id, []]));
  for (const w of live(def.wires)) for (const s of wirePath(def, w) || []) m.get(s).push(w);
  return m;
}
/** The diameter of each segment : the bundle of its wires (core/harness_data.js : D = √(Σ dᵢ² / fill)), and the covering over it. */
export function segmentDiameters(def) {
  const by = segmentWires(def), out = new Map(), cov = live(def.coverings);
  for (const [id, ws] of by) { const core = bundleDiameter(ws.map(wireOD), def.fill || FILL), extra = cov.filter((c) => c.segs.includes(id)).reduce((a, c) => Math.max(a, 2 * (COVERINGS[c.kind] || {}).extra || 0), 0);
    out.set(id, { core, D: r2(Math.max(core, 1) + extra), n: ws.length }); }
  return out;
}

/* ---------- the route ---------- */
/** A segment whose line needs the assembly : it passes through a clip (its stored line, `pts`, is then the one the assembly gave). */
const viaClip = (s) => (s.via || []).some((v) => !Array.isArray(v));
/** The line of a segment as the part draws it : computed from its points, or — through a clip — the one the assembly gave. */
export const lineOf = (def, s, D) => (viaClip(s) && s.pts ? s.pts : segmentLine(def, { ...s, pts: undefined }, D));
/** The line of a segment, by its points : the end where the wires leave the housing in its axis (LEAD × D), the way points, the other end. resolve(v) gives
    the point of a way point that names an instance (a clip), or null — the segment then keeps the line it had. */
export function segmentLine(def, seg, D, resolve = () => null) {
  const P = points(def), A = P.get(seg.from), B = P.get(seg.to); if (!A || !B) return seg.pts || null;      // a line from its points ; resolve() gives a clip's point
  const lead = (e) => (e.isEnd ? [v3.add(e.at, v3.mul(v3.unit(e.dir || [0, 0, 1]), Math.max(LEAD * D, 5)))] : []);
  const via = [];
  for (const v of seg.via || []) { const p = Array.isArray(v) ? v : resolve(v); if (!p) return seg.pts || null; via.push(p); }
  return [A.at, ...lead(A), ...via, ...lead(B).reverse(), B.at].map((p) => p.map(r2));
}
/** Everything the route says : per segment its diameter, its bend radius asked and got, its length ; per wire its length (path + service loops) ;
    the spans between supports. → { segs: Map(id → { D, n, R, line, length, tight, spans }), wires: Map(id → { segs, length }), bend, total } */
export function routeFacts(def) {
  const dia = segmentDiameters(def), kind = bendKind(live(def.wires)), ratio = BEND[kind].min, segs = new Map(), wires = new Map();
  for (const s of live(def.segments)) {
    const d = dia.get(s.id) || { D: 1, n: 0, core: 0 }, pts = lineOf(def, s, d.D) || [], R = r2(ratio * d.D), line = filletPath(pts, R);
    const ends = points(def), off = 1 + ((ends.get(s.from) || {}).isEnd ? 1 : 0), clips = new Set((s.via || []).map((v, j) => (Array.isArray(v) ? -1 : off + j)));
    const supports = [0]; let acc = 0;      // the connectors, the breakouts and every clip are supports ; a free way point is not
    for (let i = 1; i < pts.length; i++) { acc += v3.dist(pts[i - 1], pts[i]); if (i === pts.length - 1 || clips.has(i)) supports.push(acc); }
    const spans = supports.slice(1).map((x, i) => r1(x - supports[i])), n = (ends.get(s.from) || {}).isEnd || (ends.get(s.to) || {}).isEnd;
    segs.set(s.id, { ...d, R, line, length: r1(line.length), tight: line.tooTight, spans, toEnd: !!n });
  }
  for (const w of live(def.wires)) { const p = wirePath(def, w); wires.set(w.id, { segs: p, length: p ? r1(p.reduce((a, id) => a + (segs.get(id) || {}).length || 0, 0) + 2 * (def.service ?? SERVICE)) : null }); }
  return { segs, wires, bend: { kind, ratio, best: BEND[kind].best }, total: r1([...segs.values()].reduce((a, x) => a + x.length, 0)) };
}

/* ---------- the part ---------- */
/** The part of the harness, written again from its definition : one sweep per segment (in the frame of the assembly), its facts in the notes.
    base : the part as it was (its id, name, notes kept). */
export function harnessPart(rawDef, base = {}) {
  const def = tidyHarness(rawDef), F = routeFacts(def), features = [];
  for (const s of live(def.segments)) { const f = F.segs.get(s.id), pts = lineOf(def, s, f.D); if (pts && pts.length >= 2) features.push({ op: "sweep", id: s.id, name: `Segment ${s.id}`, d: f.D, r: f.R, path: pts }); }
  const n = live(def.wires).length, kept = (base.notes || []).filter((x) => !/^(Harnais|Harness) :|^Rayon de courbure|^Longueurs/.test(x));
  return { dw: "part/1", ...base, id: base.id || "HRN-001", name: base.name || "Harnais", function: base.function || `Relie ${live(def.ends).map((e) => e.label || e.id).join(", ")} : ${n} fil${n > 1 ? "s" : ""}`,
    family: "harness", process: "harness", material: base.material || "WIRE-BUNDLE", harness: def, features,
    notes: [`Harnais : ${n} fil${n > 1 ? "s" : ""}, ${live(def.segments).length} segment${live(def.segments).length > 1 ? "s" : ""}, ${fr(F.total)} mm de toron ; diamètre d'un toron = √(Σ d² / ${fr(def.fill || FILL, 2)}) (remplissage d'usage).`,
      `Rayon de courbure : au moins ${F.bend.ratio} × le diamètre du toron, ${F.bend.best} × de préférence (NASA-STD-8739.4A, tableau 7-1, lu).`,
      `Longueurs : le long du toron, plus ${fr(def.service ?? SERVICE, 0)} mm de réserve à chaque bout (d'usage) ; le plan à plat les cote.`, ...kept] };
}

/* ---------- what is checked ---------- */
/** The net of a pin, read from the board (its nets name « REF.pin ») when the end names a board and a reference, else from the housing part's poles. */
export function netAt(project, end, pin) {
  const b = end.board && ((project && project.boards) || []).find((x) => x.id === end.board);
  if (b && end.ref) { const key = `${end.ref}.${pin}`, n = (b.nets || []).find((x) => (x.pins || []).map(String).includes(key)); return n ? n.name : null; }
  const p = end.part && ((project && project.parts) || []).find((x) => x.id === end.part), body = p && (p.bodies || {})[`pole${pin}`];
  return body && body.net ? body.net : null;
}
/** What the guide says of a harness : wires against the nets of the board, free or doubled pins, bend radius, spans, current, what is not attached.
    → [{ level: "error" | "todo" | "warn" | "tip", text, id, field }] */
export function harnessChecks(rawDef, project, o = {}) {
  const def = tidyHarness(rawDef), out = [], E = new Map(def.ends.map((e) => [e.id, e])), F = routeFacts(def), used = new Map();
  if (!live(def.ends).length) out.push({ rule: "HRN-01", level: "todo", text: "Aucun connecteur : un harnais part d'un connecteur et va à un autre.", field: "ends" });
  for (const w of live(def.wires)) {
    for (const side of ["from", "to"]) {
      const { end, pin } = pinOf(w[side]), e = E.get(end);
      if (!e || !pin) { out.push({ rule: "HRN-01", level: "error", text: `${w.id} : son bout « ${w[side] || "?"} » ne nomme pas une broche d'un connecteur du harnais (« P1.2 »).`, id: w.id, field: side }); continue; }
      if (pin > e.poles) out.push({ rule: "HRN-01", level: "error", text: `${w.id} : la broche ${pin} de ${e.label || e.id} n'existe pas (${e.poles} pôle${e.poles > 1 ? "s" : ""}).`, id: w.id, field: side });
      const k = `${end}.${pin}`; used.set(k, [...(used.get(k) || []), w.id]);
      const net = netAt(project, e, pin);
      if (net && w.net && net !== w.net) out.push({ rule: "HRN-03", level: "error", text: `${w.id} : il porte « ${w.net} », la broche ${k} (${e.label || e.id}) est sur le net « ${net} » de la carte.`, id: w.id, field: "net" });
      else if (net && !w.net) out.push({ rule: "HRN-03", level: "tip", text: `${w.id} : la broche ${k} est sur le net « ${net} » — le donner au fil.`, id: w.id, field: "net" });
    }
    if (!wirePath(def, w)) out.push({ rule: "HRN-07", level: "error", text: `${w.id} : aucun chemin du harnais ne va de ${pinOf(w.from).end} à ${pinOf(w.to).end}.`, id: w.id, field: "to" });
    if (!colorOf(w.color).main) out.push({ rule: "HRN-08", level: "todo", text: `${w.id} : sa couleur (${Object.keys(COLORS).join(", ")} ; « WH/RD » pour un fil rayé).`, id: w.id, field: "color" });
    const amp = AMPACITY_60C[w.awg];
    if (Number(w.amps) > 0 && amp && Number(w.amps) > amp) out.push({ rule: "HRN-06", level: "error", text: `${w.id} : ${fr(w.amps)} A dans un AWG ${w.awg}, qui en porte ${fr(amp)} A à 60 °C (seul, à l'air) — prendre une section plus forte.`, id: w.id, field: "awg" });
    else if (Number(w.amps) > 0 && amp && Number(w.amps) > 0.8 * amp) out.push({ rule: "HRN-06", level: "warn", text: `${w.id} : ${fr(w.amps)} A, plus de 80 % des ${fr(amp)} A d'un AWG ${w.awg} seul — dans un toron, il chauffe davantage (aucun déclassement n'est compté ici).`, id: w.id, field: "awg" });
  }
  for (const [k, ws] of used) if (ws.length > 1) out.push({ rule: "HRN-02", level: "error", text: `La broche ${k} est prise ${ws.length} fois (${ws.join(", ")}) : un contact reçoit un fil — une épissure se dessine à part.`, id: ws[1], field: "from" });
  for (const e of live(def.ends)) { const free = []; for (let i = 1; i <= e.poles; i++) if (!used.has(`${e.id}.${i}`)) free.push(i);
    if (free.length) out.push({ rule: "HRN-09", level: "tip", text: `${e.label || e.id} : broche${free.length > 1 ? "s" : ""} ${free.join(", ")} libre${free.length > 1 ? "s" : ""} — un bouchon d'étanchéité si le connecteur est scellé.`, id: e.id, field: "poles" });
    if (o.attached && !e.inst) out.push({ rule: "HRN-10", level: "warn", text: `${e.label || e.id} n'est attaché à aucun connecteur de l'assemblage : son bout reste où il a été tapé.`, id: e.id, field: "inst" }); }
  for (const s of live(def.segments)) {
    const f = F.segs.get(s.id); if (!f) continue;
    if (!f.n) out.push({ rule: "HRN-07", level: "warn", text: `${s.id} : aucun fil n'y passe.`, id: s.id, field: "wires" });
    for (const c of f.tight) out.push({ rule: "HRN-04", level: "error", text: `${s.id} : un coude de ${fr(c.turn, 0)}° ne prend que ${fr(c.r)} mm de rayon, il en faut ${fr(f.R)} (${F.bend.ratio} × ${fr(f.D)} mm) — éloigner les points de passage.`, id: s.id, field: "via" });
    const long = f.spans.filter((x) => x > (o.span || SPAN));
    if (long.length) out.push({ rule: "HRN-05", level: "warn", text: `${s.id} : ${long.map((x) => fr(x, 0)).join(", ")} mm sans support — un clip ou un collier au moins tous les ${o.span || SPAN} mm (d'usage).`, id: s.id, field: "via" });
  }
  if (o.clash && o.clash.length) for (const c of o.clash) out.push({ rule: "HRN-11", level: "error", text: `Le harnais traverse ${c.name || c.inst} (${fr(c.volume, 0)} mm³ en commun) : le faire passer à côté.`, id: c.inst, field: "via" });
  return out;
}
/** The ties along each segment, by the spacing of its diameter (NASA-STD-8739.4A, tableau 9-1), and one on each side of a breakout (9.6.2). */
export function tieCount(def) { const F = routeFacts(def); let n = 0; for (const [, f] of F.segs) n += Math.max(f.toEnd ? 1 : 2, Math.ceil(f.length / tieSpacing(f.D))); return n; }
/** Polyline length of a stored line (no fillet), for what reads it without the facts. */
export const lineLength = polyLength;
/** In the step that changes a harness (its definition, by a screen, a file or an AI), its part follows : the sweeps and the notes written again
    from the definition — the definition itself is kept as it was written. A hook of the store (main.js) and of the loaders. */
export function syncHarnesses(project) {
  for (const p of (project && project.parts) || []) {
    if (!isHarness(p.harness)) continue;
    const w = harnessPart(p.harness, p);
    if (JSON.stringify(w.features) !== JSON.stringify(p.features)) p.features = w.features;
    if (JSON.stringify(w.notes) !== JSON.stringify(p.notes)) p.notes = w.notes;
    if (p.family !== "harness") p.family = "harness";
    if (p.process !== "harness") p.process = "harness";
  }
}
