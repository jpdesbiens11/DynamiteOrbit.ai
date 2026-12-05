/* DynamiteOrbit.ai — PCBA: what a KiCad schematic (.kicad_sch) adds to its board — the value, the fields (MPN, maker, LCSC) and the names
   and electrical types of the pins of each symbol. From « Schematic File Format » and « S-Expression Format » (dev-docs.kicad.org, read on
   5 décembre 2026). The connectivity is NOT taken from the schematic : the file holds wires and labels, not a netlist ; the nets of the board
   (.kicad_pcb) prevail. Pure : no DOM. */

import { parseSexpr, kids, kid, atom, flag, isList } from "./sexpr.js";

/** The library symbols of a schematic : id → [{ n, name, type }] (the pins of every unit). */
function libPins(S) {
  const out = new Map(), L = kid(S, "lib_symbols");
  for (const sym of L ? kids(L, "symbol") : []) {
    const pins = [], walk = (node) => { for (const p of kids(node, "pin")) { const n = atom(p, "number"), name = atom(p, "name"); if (n !== null) pins.push({ n: String(n), name: name && name !== "~" ? String(name) : String(n), type: String(p[1] || "passive") }); } for (const u of kids(node, "symbol")) walk(u); };
    walk(sym);
    out.set(String(sym[1]), pins);
  }
  return out;
}
const yes = (node, key, def = true) => { const v = atom(node, key); return v === null ? def : v === "yes"; };

/** The text of a .kicad_sch → { refs: Map(ref → { value, footprint, fields, pins, dnp, inBom, lib }), sheets: [file names it refers to] }. */
export function readKicadSch(text, file = "schema.kicad_sch") {
  const top = parseSexpr(text), S = top.find((n) => n[0] === "kicad_sch");
  if (!S) throw new Error(`${file} : ce n'est pas un schéma KiCad (aucune liste « kicad_sch »).`);
  const pins = libPins(S), refs = new Map();
  for (const sym of kids(S, "symbol")) {
    const lib = !isList(sym[1]) ? String(sym[1]) : String(atom(sym, "lib_id") || ""), props = {};
    for (const p of kids(sym, "property")) props[String(p[1])] = String(p[2] ?? "");
    const base = { value: props.Value || "", footprint: props.Footprint || "", fields: Object.fromEntries(Object.entries(props).filter(([k]) => !["Reference", "Value", "Footprint", "Datasheet", "Description"].includes(k))),
      pins: pins.get(lib) || [], dnp: flag(sym, "dnp"), inBom: yes(sym, "in_bom"), onBoard: yes(sym, "on_board"), lib };
    /* a sheet used several times gives a symbol one reference per path : each one is a part of the board */
    const inst = kid(sym, "instances"), paths = inst ? kids(inst, "project").flatMap((pr) => kids(pr, "path")) : [];
    const names = new Set([props.Reference, ...paths.map((p) => atom(p, "reference"))].filter((r) => r && !/[?]/.test(r)));
    for (const r of names) refs.set(r, base);
  }
  const sheets = kids(S, "sheet").map((sh) => { const f = kids(sh, "property").find((p) => /^Sheet ?file$/i.test(String(p[1]))); return f ? String(f[2]) : null; }).filter(Boolean);
  return { refs, sheets };
}

/** What the schematics add to the neutral board of the import (ecad.js), in place : the value and the fields of a part that lacks them,
    the name and the type of a pin the board does not name. → { matched, missing: [refs of the board absent from the schematic], extra } */
export function mergeSchematic(E, schs) {
  const all = new Map(); for (const s of schs) for (const [r, v] of s.refs) all.set(r, v);
  let matched = 0; const missing = [];
  for (const C of E.comps) {
    const s = all.get(C.ref); if (!s) { missing.push(C.ref); continue; }
    matched++;
    if (!C.value && s.value) C.value = s.value;
    for (const [k, v] of Object.entries(s.fields)) if (!(k in C.fields) && v) C.fields[k] = v;
    if (s.dnp) C.dnp = true;
    for (const P of C.pads) { const q = s.pins.find((x) => x.n === P.n); if (q) { if (!P.pin) P.pin = q.name; if (!P.type) P.type = q.type; } }
  }
  const onBoard = new Set(E.comps.map((c) => c.ref)), extra = [...all.entries()].filter(([r, v]) => !onBoard.has(r) && v.onBoard && !/^#/.test(r)).map(([r]) => r);
  if (missing.length) E.notes.approx.push(`${missing.length} composant(s) de la carte absent(s) du schéma (${missing.slice(0, 6).join(", ")}${missing.length > 6 ? "…" : ""}) : leurs broches sont nommées par leur numéro.`);
  if (extra.length) E.notes.unread.push(`${extra.length} symbole(s) du schéma sans empreinte sur la carte (${extra.slice(0, 6).join(", ")}${extra.length > 6 ? "…" : ""}) : la carte du fichier fait foi.`);
  return { matched, missing, extra };
}
