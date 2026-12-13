/* DynamiteOrbit.ai — PCBA: a general reader of drill files — Excellon as the board shops read it, and its XNC subset (« XNC Format
   Specification », Ucamco, revision 2021.11, read on 5 décembre 2026 : header M48, METRIC / INCH, tools TnnC<diameter>, end of header %,
   drill mode G05, rout mode G00 / M15 / G01 / M16, end M30, X2 attributes in comments « ; #@! TF… »). Older files are read too : implied
   decimals with leading (LZ) or trailing (TZ) zeros kept, slots in G85, modal coordinates, comments ; what is not read is said.
   → { units, tools: Map(n → { d, plated }), hits: [{ at, d, tool, plated }], slots: [{ a, b, d, tool, plated }], attrs, notes } — mm. */

/** The text of a drill file → its holes, in millimetres. */
export function parseExcellon(text) {
  const out = { units: null, tools: new Map(), hits: [], slots: [], attrs: {}, notes: [] }, note = (t) => { if (!out.notes.includes(t)) out.notes.push(t); };
  /* a file that writes its coordinates with a decimal point and declares no zero suppression (XNC) : a coordinate without a point is a whole number */
  const plainInts = !/^\s*(METRIC|INCH),(LZ|TZ)/m.test(String(text)) && /^[^;]*[XY][+-]?\d*\.\d/m.test(String(text));
  let k = 1, zeros = "TZ", int = 3, dec = 3, head = false, tool = 0, pos = [0, 0], rout = false, down = false, explicitFmt = false, plated = null;
  const num = (s) => {
    if (s === undefined) return undefined;
    if (s.includes(".") || plainInts) return +s * k;
    const neg = s[0] === "-", d = s.replace(/^[+-]/, "");
    const v = zeros === "LZ" ? +d.padEnd(int + dec, "0") / 10 ** dec : +d / 10 ** dec;      // LZ : leading zeros kept, trailing ones dropped
    return (neg ? -v : v) * k;
  };
  const xy = (s) => { const m = /X([+-]?[\d.]+)?(?:Y([+-]?[\d.]+))?|Y([+-]?[\d.]+)/.exec(s); if (!m) return null; const x = m[1] !== undefined ? num(m[1]) : pos[0], y = m[2] !== undefined ? num(m[2]) : m[3] !== undefined ? num(m[3]) : pos[1]; return [x, y]; };
  for (const raw of String(text).replace(/\r/g, "").split("\n")) {
    const l = raw.trim(); if (!l) continue;
    let m;
    if (l.startsWith(";")) {
      if ((m = /#@!\s*TF\.(\w+),(.*)$/.exec(l))) { out.attrs[m[1]] = m[2].trim(); if (m[1] === "FileFunction") plated = /^Plated/i.test(m[2]) ? true : /^NonPlated/i.test(m[2]) ? false : plated; }
      if ((m = /#@!\s*TA\.AperFunction,(\w+)/.exec(l))) plated = m[1] === "Plated" ? true : m[1] === "NonPlated" ? false : plated;
      if ((m = /FORMAT\s*=?\s*\{?-?(\d)[:.](\d)/i.exec(l))) { int = +m[1]; dec = +m[2]; explicitFmt = true; }
      continue;
    }
    if (l === "M48") { head = true; continue; }
    if (l === "%" || l === "M95") { head = false; continue; }
    if ((m = /^(METRIC|INCH)(?:,(LZ|TZ))?(?:,(0*)\.(0*))?/.exec(l))) { out.units = m[1] === "METRIC" ? "mm" : "inch"; k = m[1] === "METRIC" ? 1 : 25.4; if (m[2]) zeros = m[2]; if (m[3] !== undefined) { int = m[3].length; dec = m[4].length; explicitFmt = true; } else if (!explicitFmt) { int = m[1] === "METRIC" ? 3 : 2; dec = m[1] === "METRIC" ? 3 : 4; } continue; }
    if (/^M71$/.test(l)) { out.units = "mm"; k = 1; continue; } if (/^M72$/.test(l)) { out.units = "inch"; k = 25.4; continue; }
    if ((m = /^T(\d+)(?:[FSBHZ][\d.]+)*C([\d.]+)/.exec(l))) { out.tools.set(+m[1], { d: +m[2] * k, plated }); if (!head) tool = +m[1]; continue; }
    if (/^(FMAT|ICI|VER|G90|G93|DETECT|ATC|OSTOP|AFS|BLKD|CCW|CP|M47|R,)/.test(l)) { if (/^ICI,ON/.test(l)) note("Coordonnées incrémentales (ICI) : non prises en charge."); continue; }
    if ((m = /^T(\d+)$/.exec(l))) { tool = +m[1]; if (tool && !out.tools.has(tool)) note(`Outil T${tool} sans diamètre déclaré.`); continue; }
    if (l === "G05" || l === "G81") { rout = false; down = false; continue; }
    if (l === "M15") { down = true; continue; } if (l === "M16" || l === "M17") { down = false; continue; }
    if (l === "M30" || l === "M00") break;
    const T = out.tools.get(tool) || { d: 0, plated }, d = T.d;
    if ((m = /^G00(.*)$/.exec(l))) { rout = true; const p = xy(m[1]); if (p) pos = p; continue; }
    if ((m = /^G0([123])(.*)$/.exec(l))) {
      const p = xy(m[2]); if (!p) continue;
      if (m[1] !== "1") note("Fraisage en arc (G02 / G03) : lu comme une ligne droite.");
      if (rout && down) out.slots.push({ a: pos, b: p, d, tool, plated: T.plated }); pos = p; continue;
    }
    if ((m = /^(.*?)G85(.*)$/.exec(l))) { const a = xy(m[1]), b0 = pos; pos = a || b0; const b = xy(m[2]); if (a && b) out.slots.push({ a, b, d, tool, plated: T.plated }); if (b) pos = b; continue; }
    if (/^[XY]/.test(l)) { const p = xy(l); if (!p) continue; pos = p; if (!rout) out.hits.push({ at: p, d, tool, plated: T.plated }); continue; }
    if (/^R\d+/.test(l)) { note("Répétition de trous (R) : non lue."); continue; }
    if (/^G\d+|^M\d+/.test(l)) continue;
    note(`Ligne « ${l.slice(0, 20)} » non lue.`);
  }
  if (!out.units) note("Unités absentes : millimètres supposés.");
  return out;
}
