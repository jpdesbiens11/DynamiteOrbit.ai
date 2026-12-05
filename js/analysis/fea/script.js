/* DynamiteOrbit.ai — the Orbit script of a simulation (demande de JP, 28 novembre 2026 : « beeing able to change the code underneath the
   analysis dynamically in our own FEA would be very nice even if that overrun the actual parts parameters » ; choix par menu : « un script
   Orbit paramétrique »). The case on the screen written as a short text, one line per thing — the kind, the parameters of the part, the
   matter, the mesh, the planes, each condition — that one reads, changes and applies. Keywords in English (as the trade writes them),
   values in SI and mm, « # » comments. What a line changes :
     - a condition, the mesh, a plane, the kind : the case of the part, as the screen would change it (one undoable step) ;
     - a PARAM or a MATERIAL : the geometry or the matter — the part itself is not touched : a SURROGATE is made (surrogate.js), a copy
       that lives in the Simulation, and that is brought back to the part as a variant once its values are stable.
   The refinement zones and the instruments are not in the script : they stay as they are. Pure : no page. */

import { AXIS_DIRS, loadDir, supportKey, supportDofs, isOff } from "./bc_tree.js";
import { blankCase } from "./case_store.js";

export const SCRIPT_VERSION = 1;
const KINDS = ["structure", "thermal", "thermo"], AX = "XYZ", BC = ["sym", "fixed", "free", "temp"];
const n = (v) => String(Math.round(Number(v) * 1e6) / 1e6), fr = (v) => n(v).replace(".", ",");      // n : in the script ; fr : in the words said to the designer
const def = (raw) => (raw !== null && typeof raw === "object" ? raw : { value: raw });
/** The parameters of a part that a script may set : its own values, not those it calculates (expr). → [[name, def]] */
export const ownParams = (part) => Object.entries((part && part.params) || {}).map(([name, raw]) => [name, def(raw)]).filter(([, d]) => d.expr === undefined && Number.isFinite(Number(d.value)));
const dirWord = (l) => (l.dir === "free" ? `(${(loadDir(l) || [0, 0, -1]).map((c) => n(c)).join(",")})` : l.dir);

/**
 * The script of what the screen shows.
 * @param o { part (the part, or null for an assembly), id, name, st (the case : kind, cells, h, fixed, loads, power, fixedT, conv, thermo, cuts, fsTarget),
 *   material ({ id, name, E, nu, k, alpha, rho, Re, own } — own : values of its own, not a library id), where(regionKey) → its words }
 */
export function scriptOf(o) {
  const st = o.st, m = o.material || {}, where = o.where || ((k) => k), L = [], off = (x) => (isOff(x) ? "OFF " : ""), tail = (k) => `   # ${where(k)}`;
  L.push(`# DynamiteOrbit.ai — script Orbit de la Simulation (version ${SCRIPT_VERSION}) : ${o.name || o.id}`,
    "# Changez une ligne, puis « Vérifier » et « Appliquer ».",
    "# Conditions, maillage, plans : ils changent le cas de la pièce.",
    "# PARAM ou MATERIAL changé : un SURROGATE, copie propre à la Simulation,",
    "#   rapporté ensuite à la pièce en variante ; la pièce ne bouge pas.",
    "# Zones de raffinement et instruments : pas ici, ils restent tels qu'ils sont.",
    "# « OFF » devant une ligne : gardée, elle ne compte pas.",
    `PART ${o.id}`, `KIND ${st.kind}`);
  const params = ownParams(o.part);
  if (params.length) { L.push("# Paramètres de la pièce (mm, ou l'unité du paramètre)"); for (const [name, d] of params) L.push(`PARAM ${name} = ${n(d.value)}${d.label || d.min !== undefined ? `   # ${[d.label, d.min !== undefined && d.max !== undefined ? `${n(d.min)} … ${n(d.max)}` : ""].filter(Boolean).join(" · ")}` : ""}`); }
  L.push(m.own ? `MATERIAL E=${n(m.E)} nu=${n(m.nu)} k=${n(m.k)} alpha=${n(m.alpha || 0)} rho=${n(m.rho)}${m.Re ? ` Re=${n(m.Re)}` : ""}   # ${m.name || "valeurs propres"} (MPa, —, W/m·K, 1/K, kg/m³, MPa)`
    : `MATERIAL ${m.id || "?"}   # ${m.name || ""}${m.E ? ` — E ${n(m.E)} MPa, nu ${n(m.nu)}, k ${n(m.k)} W/m·K` : ""}`);
  L.push(Number(st.h) > 0 ? `MESH h=${n(st.h)}` : `MESH cells=${Math.round(st.cells || 3000)}`, `SAFETY ${n(st.fsTarget || 1.5)}`);
  for (const c of st.cuts || []) L.push(`${off(c)}${c.bc === "sym" ? "SYMMETRY" : "CUT"} ${AX[c.axis]} at=${n(c.at)} keep=${c.keep < 0 ? "-" : "+"}${c.bc === "sym" ? "" : ` bc=${c.bc}${c.bc === "temp" ? ` T=${n(c.T ?? 25)}` : ""}`}`);
  if (st.kind !== "thermal") for (const x of st.fixed || []) { const d = supportDofs(x); L.push(`${off(x)}FIX ${supportKey(x)}${d.every(Boolean) ? "" : ` dofs=${AX.split("").filter((_, i) => d[i]).join("")}`}${tail(supportKey(x))}`); }
  if (st.kind === "structure") for (const l of st.loads || []) L.push(l.mode === "pressure" ? `${off(l)}PRESSURE ${l.region} p=${n(l.p)}${tail(l.region)}` : `${off(l)}FORCE ${l.region} F=${n(l.F)} dir=${dirWord(l)}${tail(l.region)}`);
  const heated = st.kind === "thermal" || (st.kind === "thermo" && !(st.thermo && st.thermo.uniform));
  if (heated) {
    for (const x of st.power || []) L.push(`${off(x)}HEAT ${x.region} P=${n(x.P)}${tail(x.region)}`);
    for (const x of st.fixedT || []) L.push(`${off(x)}TEMP ${x.region} T=${n(x.T)}${tail(x.region)}`);
    L.push(st.conv && st.conv.on ? `CONVECTION h=${n(st.conv.h)} Tamb=${n(st.conv.Tamb)}` : "CONVECTION off");
  }
  if (st.kind === "thermo") L.push(st.thermo.uniform ? `THERMAL T=${n(st.thermo.T)} Tref=${n(st.thermo.Tref)}` : `THERMAL field Tref=${n(st.thermo.Tref)}`);
  return L.join("\n") + "\n";
}

/* ---------- reading ---------- */
const REGION = /^(face:[+-][XYZ]|place:[\w-]+|iface:[\w.-]+)$/;
function pairs(words) {
  const out = {}, bad = [];
  for (const w of words) { const m = /^([A-Za-z]+)=(.+)$/.exec(w); if (m) { out[m[1]] = m[2]; if (out[m[1].toLowerCase()] === undefined) out[m[1].toLowerCase()] = m[2]; } else bad.push(w); }      // F= and f= alike
  return { kv: out, bad };
}
const num = (s) => { const v = Number(String(s).replace(",", ".")); return Number.isFinite(v) ? v : NaN; };
/** Reads a script. → { kind, part, params: { name: value }, material: { id } | { E, nu, k, alpha, rho, Re }, mesh: { h } | { cells }, fsTarget,
    cuts, fixed, loads, power, fixedT, conv, thermo, errors: [{ line, text }] } — the lists in the format of the case (bc_tree.js). */
export function readScript(text) {
  const r = { kind: null, part: null, params: {}, material: null, mesh: null, fsTarget: null, cuts: [], fixed: [], loads: [], power: [], fixedT: [], conv: null, thermo: null, errors: [] };
  String(text || "").split(/\r?\n/).forEach((raw, i) => {
    const line = i + 1, err = (t) => r.errors.push({ line, text: t }), body = raw.replace(/#.*$/, "").trim(); if (!body) return;
    let words = body.split(/\s+/), off = false; if (/^off$/i.test(words[0])) { off = true; words = words.slice(1); }
    const key = (words[0] || "").toUpperCase(), rest = words.slice(1), mark = (x) => (off ? (typeof x === "string" ? { region: x, off: true } : { ...x, off: true }) : x);
    const need = (kv, k, what) => { const v = num(kv[k]); if (!Number.isFinite(v)) err(`${key} : « ${k}= » (${what}) manque ou n'est pas un nombre.`); return v; };
    const region = () => { const g = rest[0]; if (!g || !REGION.test(g)) { err(`${key} : un endroit est attendu après le mot — face:-X, place:P1 ou iface:I1 (lu : « ${g || ""} »).`); return null; } return g; };
    if (key === "PART") r.part = rest[0] || null;
    else if (key === "KIND") { if (KINDS.includes(rest[0])) r.kind = rest[0]; else err(`KIND : structure, thermal ou thermo (lu : « ${rest[0] || ""} »).`); }
    else if (key === "PARAM") { const m = /^PARAM\s+([\w.-]+)\s*=\s*(\S+)/i.exec(body.replace(/^off\s+/i, "")); const v = m ? num(m[2]) : NaN; if (!m || !Number.isFinite(v)) err("PARAM : « PARAM nom = valeur » (un nombre)."); else r.params[m[1]] = v; }
    else if (key === "MATERIAL") {
      const { kv, bad } = pairs(rest);
      if (bad.length === 1 && !Object.keys(kv).length) r.material = { id: bad[0] };
      else { const mat = {}; for (const k of ["e", "nu", "k", "alpha", "rho", "re"]) if (kv[k] !== undefined) { const v = num(kv[k]); if (Number.isFinite(v)) mat[k === "e" ? "E" : k === "re" ? "Re" : k] = v; else err(`MATERIAL : « ${k}= » n'est pas un nombre.`); }
        if (!(mat.E > 0) || !(mat.nu > -1 && mat.nu < 0.5)) err("MATERIAL : un nom de la bibliothèque (MATERIAL AL6061-T6), ou E= (MPa, > 0) et nu= (entre −1 et 0,5), avec k=, alpha=, rho= au besoin.");
        else r.material = { E: mat.E, nu: mat.nu, k: mat.k ?? 0, alpha: mat.alpha ?? 0, rho: mat.rho ?? 0, Re: mat.Re ?? null }; }
    } else if (key === "MESH") { const { kv } = pairs(rest); if (kv.h !== undefined) { const h = need(kv, "h", "la taille des cubes, en mm"); if (h > 0) r.mesh = { h }; else if (Number.isFinite(h)) err("MESH : h est positif."); } else if (kv.cells !== undefined) { const c = need(kv, "cells", "le nombre de cubes visé"); if (c >= 100) r.mesh = { cells: Math.round(c) }; else if (Number.isFinite(c)) err("MESH : 100 cubes au moins."); } else err("MESH : « MESH h=2.5 » ou « MESH cells=3000 »."); }
    else if (key === "SAFETY") { const v = num(rest[0]); if (v > 0) r.fsTarget = v; else err("SAFETY : le facteur de sécurité visé, un nombre positif."); }
    else if (key === "SYMMETRY" || key === "CUT") {
      const axis = AX.indexOf(String(rest[0] || "").toUpperCase()), { kv } = pairs(rest.slice(1)), at = need(kv, "at", "la position du plan, en mm"), bc = key === "SYMMETRY" ? "sym" : (kv.bc || "free");
      if (axis < 0) err(`${key} : X, Y ou Z après le mot.`); if (!BC.includes(bc)) err(`CUT : bc=${BC.join(" | ")}.`);
      const T = bc === "temp" ? need(kv, "T", "la température du plan, en °C") : undefined;
      if (axis >= 0 && Number.isFinite(at) && BC.includes(bc)) r.cuts.push(mark({ axis, at, keep: kv.keep === "-" ? -1 : 1, bc, ...(bc === "temp" ? { T } : {}) }));
    } else if (key === "FIX") {
      const g = region(), { kv } = pairs(rest.slice(1)); if (!g) return;
      if (kv.dofs === undefined) { r.fixed.push(mark(g)); return; }
      const d = [0, 1, 2].map((k) => String(kv.dofs).toUpperCase().includes(AX[k])); if (!d.some(Boolean)) { err("FIX : dofs= une ou plusieurs de X, Y, Z."); return; }
      r.fixed.push(mark(d.every(Boolean) ? g : { region: g, dofs: d }));
    } else if (key === "FORCE") {
      const g = region(), { kv } = pairs(rest.slice(1)), F = need(kv, "F", "la force, en N"); if (!g || !Number.isFinite(F)) return;
      const dir = String(kv.dir || ""); let l = null;
      if (AXIS_DIRS[dir]) l = { region: g, mode: "force", F, dir, p: 0.1 };
      else { const v = /^\(([^)]*)\)$/.exec(dir.replace(/\s/g, "")), c = v ? v[1].split(/[,;]/).map(num) : []; if (c.length === 3 && c.every(Number.isFinite) && Math.hypot(...c) > 1e-9) l = { region: g, mode: "force", F, dir: "free", vec: c, p: 0.1 }; }
      if (l) r.loads.push(mark(l)); else err("FORCE : dir= +X, −X, +Y, −Y, +Z, −Z, ou (x,y,z).");
    } else if (key === "PRESSURE") { const g = region(), { kv } = pairs(rest.slice(1)), p = need(kv, "p", "la pression, en MPa"); if (g && Number.isFinite(p)) r.loads.push(mark({ region: g, mode: "pressure", F: 100, dir: "-Z", p })); }
    else if (key === "HEAT") { const g = region(), { kv } = pairs(rest.slice(1)), P = need(kv, "P", "la puissance, en W"); if (g && Number.isFinite(P)) r.power.push(mark({ region: g, P })); }
    else if (key === "TEMP") { const g = region(), { kv } = pairs(rest.slice(1)), T = need(kv, "T", "la température, en °C"); if (g && Number.isFinite(T)) r.fixedT.push(mark({ region: g, T })); }
    else if (key === "CONVECTION") { if (/^off$/i.test(rest[0] || "")) r.conv = { on: false }; else { const { kv } = pairs(rest), h = need(kv, "h", "le coefficient, en W/m²·K"), Ta = need(kv, "Tamb", "la température de l'air, en °C"); if (Number.isFinite(h) && Number.isFinite(Ta)) r.conv = { on: true, h, Tamb: Ta }; } }
    else if (key === "THERMAL") { const field = /^field$/i.test(rest[0] || ""), { kv } = pairs(field ? rest.slice(1) : rest), Tref = need(kv, "Tref", "la température de montage, en °C"); const T = field ? null : need(kv, "T", "la température en service, en °C"); if (Number.isFinite(Tref) && (field || Number.isFinite(T))) r.thermo = field ? { uniform: false, Tref } : { uniform: true, T, Tref }; }
    else err(`« ${words[0]} » n'est pas un mot du script : PART, KIND, PARAM, MATERIAL, MESH, SAFETY, SYMMETRY, CUT, FIX, FORCE, PRESSURE, HEAT, TEMP, CONVECTION, THERMAL (et OFF devant).`);
  });
  const axes = r.cuts.filter((c) => !c.off).map((c) => c.axis); if (new Set(axes).size !== axes.length) r.errors.push({ line: 0, text: "Un seul plan par axe compte : mettez les autres à OFF." });
  return r;
}

/* what a list says, to compare : keys in order, without the « to enter » marks, a pressure without the direction it does not use */
const pick = (l) => (l && typeof l === "object" && l.mode ? (l.mode === "pressure" ? { region: l.region, mode: l.mode, p: l.p, off: !!l.off } : { region: l.region, mode: l.mode, F: l.F, dir: l.dir, vec: l.dir === "free" ? l.vec : undefined, off: !!l.off }) : l);
const canon = (k, v) => JSON.stringify(k === "loads" ? (v || []).map(pick) : v, (key, x) => (key === "ask" ? undefined : x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((y) => [y, x[y]])) : x));
/**
 * What a script would change, before anything is applied.
 * @param read readScript(text) ; o { id, part, st (the case now), material (as scriptOf got it), regionOk(key) → the place exists }
 * @returns { errors, case (the new case, zones, instruments and places kept), params: { name: value } changed, material (null : unchanged ;
 *   { id } or values), surrogate (true : the geometry or the matter changes — a surrogate is made), changes: [text] }
 */
export function planScript(read, o) {
  const errors = [...read.errors], st = o.st, ok = o.regionOk || (() => true), changes = [];
  if (read.part && read.part !== o.id) errors.push({ line: 0, text: `PART ${read.part} : ce script est celui d'une autre pièce que ${o.id}.` });
  for (const [k, list] of [["fixed", read.fixed], ["loads", read.loads], ["power", read.power], ["fixedT", read.fixedT]]) for (const x of list) { const g = k === "fixed" ? supportKey(x) : x.region; if (!ok(g)) errors.push({ line: 0, text: `${g} : cet endroit n'existe pas sur cette pièce. Un endroit nouveau se choisit dans la vue (clic droit) ; le script reprend ses clés.` }); }
  const own = Object.fromEntries(ownParams(o.part).map(([name, d]) => [name, Number(d.value)])), params = {};
  for (const [name, v] of Object.entries(read.params)) { if (!(name in own)) errors.push({ line: 0, text: `PARAM ${name} : la pièce n'a pas ce paramètre (ou il est calculé).` }); else if (v !== own[name]) { params[name] = v; changes.push(`Paramètre ${name} : ${fr(own[name])} → ${fr(v)}`); } }
  const m = o.material || {}; let material = null;
  if (read.material && read.material.id && read.material.id !== m.id) { material = { id: read.material.id }; changes.push(`Matière : ${m.id || m.name} → ${read.material.id}`); }
  if (read.material && read.material.E !== undefined && (!m.own || ["E", "nu", "k", "alpha", "rho", "Re"].some((k) => (read.material[k] ?? null) !== (m[k] ?? null)))) { material = { ...read.material }; changes.push(`Matière : valeurs propres E ${fr(read.material.E)} MPa, nu ${fr(read.material.nu)}`); }
  const b = blankCase(), next = { ...b, ...JSON.parse(JSON.stringify({ zones: st.zones || [], sensors: st.sensors || [], places: st.places || {}, placeSeq: st.placeSeq || 0 })),
    kind: read.kind || st.kind, cells: read.mesh && read.mesh.cells ? read.mesh.cells : st.cells, h: read.mesh ? read.mesh.h || 0 : st.h || 0, fsTarget: read.fsTarget ?? st.fsTarget,
    cuts: read.cuts, fixed: read.fixed, loads: read.loads, power: read.power, fixedT: read.fixedT, conv: read.conv ? { ...st.conv, ...read.conv } : st.conv, thermo: read.thermo ? { ...st.thermo, ...read.thermo } : st.thermo };
  /* what the script does not write for its physics stays as it is : the heat sources of a structural case, the supports of a thermal one */
  const heat = next.kind === "thermal" || (next.kind === "thermo" && !next.thermo.uniform), says = { fixed: next.kind !== "thermal", loads: next.kind === "structure", power: heat, fixedT: heat };
  for (const k of Object.keys(says)) if (!says[k]) next[k] = JSON.parse(JSON.stringify(st[k] || []));
  const say = (k, word) => { if (canon(k, next[k]) !== canon(k, st[k] ?? b[k])) changes.push(word); };
  say("kind", `Physique : ${st.kind} → ${next.kind}`); if (next.h !== (st.h || 0) || next.cells !== st.cells) changes.push(`Maillage : ${st.h > 0 ? `h ${fr(st.h)} mm` : `${st.cells} cubes`} → ${next.h > 0 ? `h ${fr(next.h)} mm` : `${next.cells} cubes`}`);
  say("cuts", "Symétries et coupes"); say("fixed", "Appuis"); say("loads", "Efforts"); say("power", "Sources de chaleur"); say("fixedT", "Températures imposées"); say("conv", "Convection"); say("thermo", "Température de la thermo-mécanique"); say("fsTarget", "Facteur de sécurité visé");
  if (!o.part && (Object.keys(read.params).length || material)) errors.push({ line: 0, text: "Un assemblage n'a pas de surrogate : ici, seuls les conditions, le maillage et les plans se changent. Changez la matière ou les paramètres dans ses pièces." });
  return { errors, case: next, params, material, surrogate: Object.keys(params).length > 0 || !!material, changes };
}
