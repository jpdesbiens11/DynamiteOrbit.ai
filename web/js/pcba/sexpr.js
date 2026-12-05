/* DynamiteOrbit.ai — PCBA: the s-expressions of the KiCad files (.kicad_pcb, .kicad_sch, .kicad_mod, .kicad_sym), read and written.
   One reader for every KiCad file the platform takes in — the board import (kicad_pcb.js, kicad_sch.js) and the footprints of a library
   (.kicad_mod) share it. The grammar is the one KiCad publishes (« S-Expression Format », dev-docs.kicad.org, read on 5 décembre 2026) :
   tokens between parentheses, lowercase symbols, strings in double quotes, UTF-8, millimetres ; nothing of KiCad's code is used.

   A list is a JS array : its head (a string) first, then its atoms (strings — a number stays a string until it is asked for) and its lists.
   Each list keeps where it sits in the text (`span`, not enumerable) so that a reader can keep an item as it was written. A quoted atom is
   a string like any other : what is written back is quoted unless it is a symbol (sym()). Pure : no DOM. */

/** A bare symbol for the writer : written without quotes (smd, thru_hole, yes). */
export class Sym { constructor(s) { this.s = String(s); } toString() { return this.s; } }
export const sym = (s) => new Sym(s);

const WS = new Set([32, 9, 10, 13, 12]);
/** Text → the top-level lists. Throws a French message with the line when the text is not well formed. */
export function parseSexpr(text) {
  const s = String(text), n = s.length, top = [], stack = [];
  let i = 0;
  const line = (at) => s.slice(0, at).split("\n").length;
  const push = (v) => { if (!stack.length) throw new Error(`S-expression : « ${String(v).slice(0, 20)} » hors de toute parenthèse (ligne ${line(i)}).`); stack[stack.length - 1].push(v); };
  while (i < n) {
    const c = s.charCodeAt(i);
    if (WS.has(c)) { i++; continue; }
    if (c === 40) { const a = []; Object.defineProperty(a, "span", { value: [i, -1], writable: true }); stack.push(a); i++; continue; }      // (
    if (c === 41) {                                                                                                                        // )
      const a = stack.pop(); if (!a) throw new Error(`S-expression : parenthèse fermante en trop (ligne ${line(i)}).`);
      a.span[1] = ++i; if (stack.length) stack[stack.length - 1].push(a); else top.push(a); continue;
    }
    if (c === 34) {                                                                                                                        // "
      let j = i + 1, out = "";
      for (;;) {
        if (j >= n) throw new Error(`S-expression : chaîne non fermée (ligne ${line(i)}).`);
        const d = s[j];
        if (d === "\\" && j + 1 < n) { const e = s[j + 1]; out += e === "n" ? "\n" : e === "t" ? "\t" : e === "r" ? "\r" : e; j += 2; continue; }
        if (d === '"') break;
        out += d; j++;
      }
      push(out); i = j + 1; continue;
    }
    let j = i; while (j < n && !WS.has(s.charCodeAt(j)) && s[j] !== "(" && s[j] !== ")") j++;
    push(s.slice(i, j)); i = j;
  }
  if (stack.length) throw new Error(`S-expression : ${stack.length} parenthèse(s) non fermée(s) — le fichier est tronqué.`);
  return top;
}

/* ---------- reading helpers : a list's children by their head ---------- */
export const isList = (v) => Array.isArray(v);
/** The children lists of a list whose head is `head` (one head, or several). */
export function kids(node, head) { const H = Array.isArray(head) ? head : [head]; return (node || []).filter((v, i) => i > 0 && isList(v) && H.includes(v[0])); }
/** The first child list whose head is `head`, or null. */
export const kid = (node, head) => kids(node, head)[0] || null;
/** The i-th atom of the first child `head` (as a string), or def. */
export function atom(node, head, i = 1, def = null) { const k = kid(node, head); return k && k.length > i && !isList(k[i]) ? k[i] : def; }
/** The same, as a number. */
export function num(node, head, i = 1, def = null) { const v = atom(node, head, i, null); const x = v === null ? NaN : +v; return Number.isFinite(x) ? x : def; }
/** [x, y] of a child such as (start X Y), (at X Y ANGLE) — and the angle as a third value when there is one. */
export function xy(node, head) { const k = kid(node, head); if (!k) return null; const out = [+k[1] || 0, +k[2] || 0]; if (k.length > 3 && !isList(k[3]) && Number.isFinite(+k[3])) out.push(+k[3]); return out; }
/** True when a bare atom (locked, hide, oval…) stands among the atoms of a list, or when a child (head yes) says so. */
export function flag(node, name) { if (!node) return false; if (node.some((v, i) => i > 0 && v === name)) return true; const k = kid(node, name); return !!k && (k.length === 1 || k[1] === "yes" || k[1] === "true"); }
/** The atoms of a list after its head (strings), lists left aside. */
export const atoms = (node) => (node || []).slice(1).filter((v) => !isList(v));
/** Points of a (pts (xy X Y) …) list ; an (arc (start) (mid) (end)) inside it is given as { arc: [s, m, e] }. */
export function points(node) {
  const p = kid(node, "pts"); if (!p) return [];
  return p.slice(1).filter(isList).map((q) => (q[0] === "xy" ? [+q[1], +q[2]] : q[0] === "arc" ? { arc: [xy(q, "start"), xy(q, "mid"), xy(q, "end")] } : null)).filter(Boolean);
}
/** The text of a list as it was written (from its span). */
export const rawOf = (text, node) => (node && node.span ? String(text).slice(node.span[0], node.span[1]) : "");

/* ---------- writing ---------- */
const numText = (v) => { const r = Math.round(v * 1e6) / 1e6; return Object.is(r, -0) ? "0" : String(r); };
const quote = (s) => `"${String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n")}"`;
const atomText = (v) => (v instanceof Sym ? v.s : typeof v === "number" ? numText(v) : typeof v === "boolean" ? (v ? "yes" : "no") : quote(v));
/** A list → text. Its head is written bare ; numbers as KiCad writes them (6 decimals at most) ; strings quoted ; Sym bare.
    A list whose children are all atoms stays on one line ; otherwise each child list goes on its own line, indented by a tab. */
export function writeSexpr(node, depth = 0) {
  if (!isList(node)) return atomText(node);
  const head = String(node[0]), rest = node.slice(1).filter((v) => v !== null && v !== undefined);
  const lists = rest.filter(isList);
  const one = `(${[head, ...rest.map((v) => (isList(v) ? writeSexpr(v, depth + 1) : atomText(v)))].join(" ")})`;
  if (!lists.length || (one.length < 96 && !one.includes("\n"))) return one;
  const pad = "\t".repeat(depth + 1);
  /* atoms before the first list stay on the head line ; the lists (and any atom after them) go below */
  const lead = [], body = []; let seen = false;
  for (const v of rest) { if (isList(v)) seen = true; (seen ? body : lead).push(v); }
  return `(${[head, ...lead.map(atomText)].join(" ")}\n${body.map((v) => pad + writeSexpr(v, depth + 1)).join("\n")}\n${"\t".repeat(depth)})`;
}
