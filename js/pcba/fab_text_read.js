/* DynamiteOrbit.ai — PCBA: the text files of a fabrication package, read back : the IPC-D-356(A) bare-board test netlist, the
   pick-and-place (CPL) and the bill of materials (BOM) in CSV. The IPC-D-356A standard itself was NOT read (IPC sells it) : its fixed
   columns are read as the platform writes them (pcba/fabfiles.js) and as board tools commonly write them — the record type in columns
   1–3, the net name in 4–17, the reference and the pin around the « - » of column 27, then the drill (D…P|U), the access (A..), the
   coordinates (X±…Y±…), the feature size (X…Y…) and the rotation (R…) found by their letters. Units : « P  UNITS CUST 0 » (inch,
   0.0001 in), « CUST 1 » (mm, 0.001 mm), « CUST 2 » (inch, 0.0001 in, degrees). The CSV columns are found by their header, as JLCPCB,
   KiCad and Altium name them. Pure. */

/** IPC-D-356(A) → { units, points: [{ net, ref, pin, at, d (feature), w, h, drill, plated, side ("top"|"bottom"|"both"), via, tooling }] } */
export function parseIpc356(text) {
  const out = { units: "inch", points: [], notes: [] }; let k = 0.00254;
  for (const raw of String(text).replace(/\r/g, "").split("\n")) {
    const l = raw.replace(/\s+$/, ""); if (!l) continue;
    if (/^P\s+UNITS\s+CUST\s+1/.test(l)) { out.units = "mm"; k = 0.001; continue; }
    if (/^P\s+UNITS\s+CUST\s+[02]/.test(l)) { out.units = "inch"; k = 0.00254; continue; }
    const type = l.slice(0, 3); if (!/^(317|327|367|017|027)$/.test(type)) continue;
    const net = l.slice(3, 17).trim(), refpin = l.slice(20, 32), dash = refpin.indexOf("-"), ref = (dash < 0 ? refpin : refpin.slice(0, dash)).trim(), pin = dash < 0 ? "" : refpin.slice(dash + 1).replace(/M?\s*$/, "").trim();
    const tail = l.slice(32), num = (re) => { const m = re.exec(tail); return m ? m.slice(1) : null; };
    const D = num(/D\s*(\d+)\s*([PU])/), A = num(/A(\d\d)/), XY = num(/X([+-]\s*\d+)\s*Y([+-]\s*\d+)/), S = num(/X([+-]\s*\d+)\s*Y([+-]\s*\d+)\s*X\s*(\d+)\s*Y\s*(\d+)/), R = num(/R\s*(\d+)/);
    if (!XY) continue;
    const v = (s) => +String(s).replace(/\s+/g, "") * k, access = A ? +A[0] : 0;
    out.points.push({ net: net && !/^N\/C$/i.test(net) ? net : null, ref: ref === "VIA" ? "" : ref, pin, at: [v(XY[0]), v(XY[1])], w: S ? +S[2] * k : 0, h: S ? +S[3] * k : 0, drill: D ? +D[0] * k : 0, plated: D ? D[1] === "P" : false,
      side: access === 0 ? "both" : access === 2 ? "bottom" : "top", via: ref === "VIA", tooling: type === "367", rot: R ? +R[0] : 0 });
  }
  return out;
}

/** A CSV (comma, semicolon or tab ; quotes) → rows of cells. */
export function parseCsv(text) {
  const s = String(text).replace(/^﻿/, ""), first = s.split(/\r?\n/)[0] || "", sep = (first.match(/\t/g) || []).length > (first.match(/,/g) || []).length ? "\t" : (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ";" : ",";
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; continue; }
    if (c === '"') q = true; else if (c === sep) { row.push(cell); cell = ""; } else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; } else if (c !== "\r") cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}
const find = (head, ...res) => head.findIndex((h) => res.some((re) => re.test(h.trim())));
const mmOf = (s) => { const t = String(s).trim(); const v = parseFloat(t.replace(",", ".")); return /mil$/i.test(t) ? v * 0.0254 : /in(ch)?$/i.test(t) ? v * 25.4 : v; };

/** A pick-and-place file → [{ ref, at (mm), rot (degrees, counter-clockwise), side }] ; null when the columns are not found. */
export function parseCpl(text) {
  const rows = parseCsv(text), hi = rows.findIndex((r) => find(r, /^(designator|ref(des)?|reference)$/i) >= 0 && find(r, /mid ?x|center-?x|pos ?x|^x/i) >= 0 && find(r, /^(rotation|rot)/i) >= 0);      // a rotation column : a netlist with coordinates is not a placement
  if (hi < 0) return null;
  const h = rows[hi], ref = find(h, /^(designator|ref(des)?|reference)$/i), x = find(h, /^(mid ?x|center-?x|pos ?x|x)/i), y = find(h, /^(mid ?y|center-?y|pos ?y|y)/i), rot = find(h, /^(rotation|rot)/i), side = find(h, /^(layer|side|tb)$/i);
  return rows.slice(hi + 1).filter((r) => r[ref]).filter((r) => r[x] !== undefined && r[y] !== undefined).map((r) => ({ ref: r[ref].trim(), at: [mmOf(r[x]), mmOf(r[y])], rot: rot >= 0 ? parseFloat(r[rot]) || 0 : 0, side: side >= 0 && /^(b|bot|bottom|bottomlayer)/i.test(String(r[side] || "").trim()) ? "bottom" : "top" }));
}
/** A bill of materials → Map(ref → { value, footprint, lcsc, mpn, maker }) ; null when there is no Designator column. */
export function parseBom(text) {
  const rows = parseCsv(text), hi = rows.findIndex((r) => find(r, /^designators?$|^refs?$|^references?$|^repères?$/i) >= 0 && find(r, /^(comment|value|valeur|footprint|package|boîtier)$/i) >= 0 && find(r, /^pin/i) < 0);      // a value or a package, and no pin column : a netlist is not a bill of materials
  if (hi < 0) return null;
  const h = rows[hi], des = find(h, /^designators?$|^refs?$|^references?$|^repères?$/i), val = find(h, /^(comment|value|valeur)$/i), fp = find(h, /^(footprint|package|boîtier)$/i), lcsc = find(h, /lcsc|jlcpcb part/i), mpn = find(h, /^(mpn|manufacturer part|mfr\.? ?part|part number)/i), mk = find(h, /^(manufacturer|mfr|maker)$/i);
  const out = new Map(), cell = (r, i) => (i >= 0 && r[i] ? r[i].trim() : "");
  for (const r of rows.slice(hi + 1)) for (const ref of cell(r, des).split(/[\s,;]+/).filter(Boolean)) out.set(ref, { value: cell(r, val), footprint: cell(r, fp), lcsc: cell(r, lcsc), mpn: cell(r, mpn), maker: cell(r, mk) });
  return out;
}
