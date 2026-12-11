/* DynamiteOrbit.ai — PCBA: the smallest copper gap between each pair of galvanic domains (domains.js), per kind of layer, measured on the
   resolved board, and what IPC-2221B Table 6-1 asks of it on a BARE board (B2 outside, B1 inside) at the working voltage of the pair.
   The order of a sample reads it : the shop does not coat what it is sent (JP, 29 novembre 2026, par menu : « l'échantillon est commandé nu »),
   so a board that counts on its coating for the product is still judged bare for the sample ; the rule check of the board keeps the
   coating of the product, and says the bare gap beside it. */

import { padShape, discShape, trackShapes, gap, shapeBox } from "./geom2d.js";
import { isoGap } from "./domains.js";

/** → [{ a, b, V, outer: { gap, near } | null, inner: …, needOuter, needInner, okOuter, okInner }] for every pair of domains a barrier separates. */
export function barrierGaps(R) {
  const D = R.domains; if (!D || !D.barriers.length || D.domains.length < 2) return [];
  const items = [];
  R.pads.forEach((p) => { if (D.of(p.net)) items.push({ s: padShape(p), net: p.net, layers: p.layers, what: p.pin }); });
  R.tracks.forEach((t) => { if (D.of(t.net)) for (const s of trackShapes(t)) items.push({ s, net: t.net, layers: [t.layer], what: `piste ${t.net}` }); });
  R.vias.forEach((v) => { if (D.of(v.net)) items.push({ s: discShape(v.x, v.y, v.d), net: v.net, layers: R.layers, what: `via ${v.net}` }); });
  items.forEach((it) => { it.box = shapeBox(it.s); it.dom = D.of(it.net); });
  const reach = Math.max(...D.domains.flatMap((x) => D.domains.map((y) => (x === y ? 0 : isoGap(D.V(x.name, y.name)))))) + 0.5, rows = new Map();
  const sorted = items.sort((p, q) => p.box[0] - q.box[0]);
  for (let i = 0; i < sorted.length; i++) for (let j = i + 1; j < sorted.length && sorted[j].box[0] <= sorted[i].box[2] + reach; j++) {
    const a = sorted[i], c = sorted[j]; if (a.dom === c.dom || sorted[j].box[1] > a.box[3] + reach || a.box[1] > sorted[j].box[3] + reach) continue;
    const both = a.layers.filter((l) => c.layers.includes(l)); if (!both.length) continue;
    const g = Math.max(0, gap(a.s, c.s)), [da, dc] = [a.dom, c.dom].sort(), key = `${da}|${dc}`;
    if (!rows.has(key)) { const V = D.V(da, dc); rows.set(key, { a: da, b: dc, V, outer: null, inner: null, needOuter: isoGap(V, false, false), needInner: isoGap(V, true, false) }); }
    const row = rows.get(key);
    for (const side of [both.some((l) => !l.startsWith("in")) && "outer", both.some((l) => l.startsWith("in")) && "inner"].filter(Boolean)) if (!row[side] || g < row[side].gap) row[side] = { gap: g, near: `${a.what} – ${c.what}` };
  }
  return [...rows.values()].map((r) => ({ ...r, okOuter: !r.outer || r.outer.gap >= r.needOuter - 1e-6, okInner: !r.inner || r.inner.gap >= r.needInner - 1e-6 }));
}
