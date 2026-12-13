/* DynamiteOrbit.ai — PCBA: the high-voltage nets of a board and the spacing they keep (JP, 29 novembre 2026, par menu : « Corriger avant de
   commander » — a board ordered bare had nets above 30 V at 0,2 mm of their neighbours on its outer layers).
   A net is HIGH VOLTAGE when its declared voltage is above 30 V, or when the board names it in rules.hv. Between it and another net, the copper
   keeps the spacing of IPC-2221B Table 6-1 at the voltage between them : B2 on an outer layer of a bare board (A5 once coated — not when the
   board says rules.isolation.bare, a sample ordered bare), B1 on an inner layer. Those values are of usage ; the standard is not read here.
   Where the pins of a part leave its body, the package sets the pitch : INSIDE the courtyard of a part that carries the net, the spacing is the
   class clearance — the pitch IPC-2221B leaves to the maker of the part (its column A6, 0,4 mm at 31–50 V, is wider than the pads of a
   SOT-23-6 at 0,95 mm : the tool does not apply it there, and says so).
   So the router leads these nets on the inner layers and keeps on the outer ones only the stubs from the pins ; the check judges alike. Pure. */

import { ipcSpacing } from "../analysis/dfx_rules_pcb.js";
import { ISO_DEFAULT_V } from "./domains.js";

/** Above this declared voltage (V), a net is of the high-voltage class. */
export const HV_V = 30;
/** The voltage of a net of the high-voltage class (V), else 0. board : the board document ; net : { name, voltage }. */
export function hvVolts(board, net) {
  if (!net) return 0;
  const v = Math.abs(+net.voltage || 0), listed = ((board && board.rules && board.rules.hv) || []).includes(net.name);
  if (v > HV_V) return v;
  if (!listed) return 0;
  const iso = (board.rules && board.rules.isolation) || {};
  return v || (iso.V > 0 ? +iso.V : ISO_DEFAULT_V);
}
/** Is the outer copper judged coated (A5) ? Only when the board is coated and does not ask to be judged bare. */
export const hvCoated = (board) => !!(board && board.board && board.board.coating && board.board.coating.type && board.board.coating.type !== "none") && !(board.rules && board.rules.isolation && board.rules.isolation.bare);

/** The high-voltage nets of a resolved board. nets : [{ name, voltage, pads }] ; parts : [{ ref, box, pads }]. →
    { volts: Map name → V, any, gap(a, c, inner) (0 when neither is HV), yards(name) (the
    courtyards of the parts that carry the net : [x0, y0, x1, y1]), coated } */
export function hvOf(board, nets, parts, pads) {
  const volts = new Map(), byName = new Map(nets.map((n) => [n.name, n])), coated = hvCoated(board), yardsOf = new Map();
  for (const n of nets) { const v = hvVolts(board, n); if (v) volts.set(n.name, v); }
  /* the voltage between two nets : the difference of what they declare when both do, else the voltage of the high-voltage one */
  const between = (a, c) => {
    const va = volts.get(a) || 0, vc = volts.get(c) || 0; if (!va && !vc) return 0;
    const na = byName.get(a), nc = byName.get(c), da = na && +na.voltage, dc = nc && +nc.voltage;
    return da && dc ? Math.abs(da - dc) : Math.max(va, vc);
  };
  const gap = (a, c, inner = false) => { if (!a || a === c) return 0; const V = between(a, c); return V ? ipcSpacing(V, inner ? "B1" : coated ? "A5" : "B2") || 0 : 0; };
  const yards = (name) => {
    if (!volts.has(name)) return [];
    if (!yardsOf.has(name)) yardsOf.set(name, parts.filter((p) => p.box && p.pads.some((i) => pads[i] && pads[i].net === name)).map((p) => p.box));
    return yardsOf.get(name);
  };
  return { volts, any: volts.size > 0, between, gap, yards, coated };
}

const inRect = (p, r) => p[0] >= r[0] - 1e-9 && p[0] <= r[2] + 1e-9 && p[1] >= r[1] - 1e-9 && p[1] <= r[3] + 1e-9;
/** The part of [0, 1] of the segment a → b inside a rectangle (Liang–Barsky), or null. */
function clipIn(a, b, r) {
  let t0 = 0, t1 = 1; const dx = b[0] - a[0], dy = b[1] - a[1];
  for (const [p, q] of [[-dx, a[0] - r[0]], [dx, r[2] - a[0]], [-dy, a[1] - r[1]], [dy, r[3] - a[1]]]) {
    if (Math.abs(p) < 1e-12) { if (q < 0) return null; continue; }
    const t = q / p; if (p < 0) { if (t > t1) return null; if (t > t0) t0 = t; } else { if (t < t0) return null; if (t < t1) t1 = t; }
  }
  return t1 - t0 > 1e-9 ? [t0, t1] : null;
}
/** The pieces of a copper shape OUTSIDE every rectangle : a pad or a via (a point, a rectangle) is in or out by its centre ; a track segment is cut.
    → [shape] (empty when all of it lies inside). */
export function outsideYards(s, rects) {
  if (!rects || !rects.length) return [s];
  if (s.rect) { const c = [(s.rect[0] + s.rect[2]) / 2, (s.rect[1] + s.rect[3]) / 2]; return rects.some((r) => inRect(c, r)) ? [] : [s]; }
  const L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
  if (L < 1e-9) return rects.some((r) => inRect(s.a, r)) ? [] : [s];
  const cuts = rects.map((r) => clipIn(s.a, s.b, r)).filter(Boolean).sort((p, q) => p[0] - q[0]), out = [];
  let t = 0;
  for (const [u, v] of cuts) { if (u > t + 1e-9) out.push([t, u]); t = Math.max(t, v); }
  if (t < 1 - 1e-9) out.push([t, 1]);
  const at = (k) => [s.a[0] + (s.b[0] - s.a[0]) * k, s.a[1] + (s.b[1] - s.a[1]) * k];
  return out.map(([u, v]) => ({ a: at(u), b: at(v), r: s.r }));
}
