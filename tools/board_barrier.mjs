/* The isolation barriers of a routed board, measured — what a board generator writes in board.review.open (a PCBA review, 28 novembre
   2026 : « ce qui n'est pas corrigé est DIT »). A net belongs to the domain of the ground it shares a part with (an isolator or an isolated supply
   crosses the barrier, it joins nothing) ; the smallest copper gap between two domains is measured on each layer, outer and inner apart, and set
   against IPC-2221B, table 6-1, 31–50 V : 0,6 mm on an outer layer without coating (B2), 0,1 mm on an inner layer (B1) — values of usage, the
   standard is not read here. A functional barrier, not a safety one. Tools only : node, never the browser. */
import { outsideYards } from "../web/js/pcba/hv.js";
import { resolveBoard } from "../web/js/pcba/model.js";
import { padShape, discShape, trackShapes, gap } from "../web/js/pcba/geom2d.js";
import { isoGap } from "../web/js/pcba/domains.js";

export const IPC_31_50 = { outer: 0.6, inner: 0.1 };
const fr = (v) => String(Math.round(v * 100) / 100).replace(".", ",");

/** → [{ a, b, outer: { gap, near }, inner: { gap, near } }] : one row per pair of domains, the smallest gap found. */
export function barrierGaps(board, lib) {
  const R = resolveBoard(board, lib), refsOf = new Map(R.nets.map((n) => [n.name, new Set(n.pads.map((i) => R.pads[i].ref))]));
  const crossing = new Set(R.parts.filter((p) => /^U-(ISO|DCDC-ISO)/.test(p.comp)).map((p) => p.ref)), dom = new Map();
  for (const n of R.nets) if (/^GND/.test(n.name)) dom.set(n.name, n.name);
  for (let grew = true; grew;) { grew = false;
    for (const n of R.nets) { if (dom.has(n.name)) continue;
      for (const ref of refsOf.get(n.name)) { if (crossing.has(ref)) continue; const m = R.nets.find((x) => dom.has(x.name) && refsOf.get(x.name).has(ref)); if (m) { dom.set(n.name, dom.get(m.name)); grew = true; break; } } } }
  const items = [], outer = new Set([R.layers[0], R.layers[R.layers.length - 1]]);
  R.pads.forEach((p) => items.push({ s: padShape(p), net: p.net, layers: p.layers, what: p.pin }));
  R.tracks.forEach((t) => { for (const s of trackShapes(t)) items.push({ s, net: t.net, layers: [t.layer], what: `piste ${t.net}` }); });
  R.vias.forEach((v) => items.push({ s: discShape(v.x, v.y, v.d), net: v.net, layers: R.layers, what: `via ${v.net}` }));
  const rows = new Map();
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const a = items[i], c = items[j], da = dom.get(a.net), dc = dom.get(c.net); if (!da || !dc || da === dc) continue;
    const both = a.layers.filter((l) => c.layers.includes(l)); if (!both.length) continue;
    const g = gap(a.s, c.s), key = [da, dc].sort().join("|"), row = rows.get(key) || { a: [da, dc].sort()[0], b: [da, dc].sort()[1], outer: null, inner: null };
    for (const side of [both.some((l) => outer.has(l)) ? "outer" : null, both.some((l) => !outer.has(l)) ? "inner" : null].filter(Boolean))
      if (!row[side] || g < row[side].gap) row[side] = { gap: Math.max(0, g), near: `${a.what} – ${c.what}` };
    rows.set(key, row);
  }
  return [...rows.values()];
}
/** The copper that crosses the band between the two rows of pins of an isolator, under its body : → [{ ref, what: [nets] }] */
export function underIsolators(board, lib) {
  const R = resolveBoard(board, lib), out = [];
  for (const u of R.parts.filter((p) => /^U-ISO/.test(p.comp))) {
    const pads = u.pads.map((i) => R.pads[i]), xs = [...new Set(pads.map((p) => Math.round(p.x * 10)))], ax = xs.length === 2 ? "x" : "y", o = ax === "x" ? "y" : "x", cw = ax === "x" ? "w" : "h", co = ax === "x" ? "h" : "w";
    const mid = (Math.min(...pads.map((p) => p[ax])) + Math.max(...pads.map((p) => p[ax]))) / 2, lo = pads.filter((p) => p[ax] < mid), hi = pads.filter((p) => p[ax] > mid);
    const a0 = Math.max(...lo.map((p) => p[ax] + p[cw] / 2)), a1 = Math.min(...hi.map((p) => p[ax] - p[cw] / 2)), b0 = Math.min(...pads.map((p) => p[o] - p[co] / 2)), b1 = Math.max(...pads.map((p) => p[o] + p[co] / 2));
    const band = ax === "x" ? { rect: [a0, b0, a1, b1] } : { rect: [b0, a0, b1, a1] }, nets = new Set();
    for (const t of R.tracks) for (const sh of trackShapes(t)) if (gap(sh, band) <= 0) nets.add(t.net);
    for (const v of R.vias) if (gap(discShape(v.x, v.y, v.d), band) <= 0) nets.add(v.net);
    if (nets.size) out.push({ ref: u.ref, nets: [...nets] });
  }
  return out;
}
/** The sentence of board.review.open : each barrier, its smallest gaps, set against what IPC-2221B asks at the working voltage the board
    declares (rules.isolation, the rule of pcba/domains.js : B2 outer bare, A5 outer coated, B1 inner) — the same rule as the check of the tool,
    so the review and the check never disagree. A board that declares nothing is read at 31–50 V, bare. */
export function barrierSentence(board, lib) {
  const iso = (board.rules && board.rules.isolation) || {}, coated = !iso.bare && !!(board.board && board.board.coating && board.board.coating.type && board.board.coating.type !== "none");
  const volts = (a, b) => { const p = (iso.pairs || []).find((q) => (q.a === a && q.b === b) || (q.a === b && q.b === a)); return p ? +p.V : iso.V > 0 ? +iso.V : 50; };
  const need = (r) => ({ V: volts(r.a, r.b), outer: isoGap(volts(r.a, r.b), false, coated) || IPC_31_50.outer, inner: isoGap(volts(r.a, r.b), true) || IPC_31_50.inner });
  const all = barrierGaps(board, lib), rows = all.filter((r) => { const n = need(r); return (r.outer && r.outer.gap < n.outer) || (r.inner && r.inner.gap < n.inner); }), under = underIsolators(board, lib);
  const cross = under.length ? ` Du cuivre passe entre les deux rangées de broches, sous ${under.map((u) => `${u.ref} (${u.nets.join(", ")})`).join(", ")} : la ligne de fuite de l'isolateur n'y est plus.` : "";
  const ipc = `IPC-2221B (tableau 6-1 ; ${coated ? "A5 sur une couche externe vernie" : "B2 sur une couche externe nue"}, B1 sur une couche interne ; valeurs d'usage, norme non relue ici)`;
  const say = (r) => { const n = need(r); return `${r.a} / ${r.b} (${n.V} V de travail, ${fr(n.outer)} mm dehors, ${fr(n.inner)} mm dedans) : ${[r.outer && `${fr(r.outer.gap)} mm sur une couche externe (${r.outer.near})`, r.inner && `${fr(r.inner.gap)} mm sur une couche interne`].filter(Boolean).join(", ")}`; };
  const bare = coated ? all.filter((r) => r.outer && r.outer.gap < isoGap(volts(r.a, r.b), false, false)) : [];
  const nude = bare.length ? ` Sans son vernis — un échantillon assemblé arrive nu, le vernis se pose avant le module — une couche externe demande ${fr(isoGap(34, false, false))} mm (B2) : ${bare.map((r) => `${r.a} / ${r.b} à ${fr(r.outer.gap)} mm`).join(", ")} ; à l'essai sur table, rester sous ces tensions ou vernir d'abord.` : "";
  if (!rows.length && !under.length) return `Barrières d'isolation tenues, mesurées sur le cuivre routé — ${all.map(say).join(" ; ")}, au moins ce que demande ${ipc}. Les tensions de travail sont déclarées par la carte (rules.isolation) ; une bande sans cuivre sous chaque isolateur, sur toutes les couches.${nude} Barrière fonctionnelle, pas de sécurité.`;
  return `Barrières d'isolation sans zone interdite (keep-out) : ${rows.length ? `${rows.map(say).join(" ; ")}, sous ce que demande ${ipc}.` : `les écarts de cuivre mesurés entre domaines tiennent ${ipc}.`}${cross} À corriger au placement : une bande sans cuivre sous chaque composant qui franchit la barrière, sur toutes les couches, et le routeur tenu hors d'elle. Barrière fonctionnelle, pas de sécurité.`;
}

/** The tracks and vias of a net above 30 V within the bare spacing of IPC-2221B B2 (0,6 mm at 31–50 V) of another net on an OUTER layer, the
    difference of voltage above 30 V — the pads of the parts themselves are left to their package (the spacing of their leads is the maker's).
    A net with no declared voltage takes the highest one it meets through a resistor, an inductor or a ferrite, unless a resistor ties it to a
    ground (a divider). → { places (pairs of nets), min, by: [{ net, n, min }] } */
export function hvGaps(board, lib, need = 0.6) {
  const R = resolveBoard(board, lib), V = new Map(R.nets.filter((n) => n.voltage || n.class === "ground").map((n) => [n.name, Math.abs(n.voltage || 0)]));
  const grounds = new Set(R.nets.filter((n) => n.class === "ground").map((n) => n.name)), series = R.parts.filter((p) => /^(R|L|FB)-/.test(p.comp)).map((p) => p.pads.map((i) => R.pads[i].net).filter(Boolean));
  const divider = (n) => series.some((ns) => /^R-/.test("R-") && ns.includes(n) && ns.some((x) => grounds.has(x)));
  for (let k = 0; k < 6; k++) for (const ns of series) { const known = ns.filter((n) => V.has(n)).map((n) => V.get(n)); if (known.length) for (const n of ns) if (!V.has(n) && !divider(n)) V.set(n, Math.max(...known)); }
  const outer = new Set([R.layers[0], R.layers[R.layers.length - 1]]), dV = (a, c) => Math.abs((V.get(a) || 0) - (V.get(c) || 0)), items = [];
  R.pads.forEach((p) => { if (p.net && p.layers.some((l) => outer.has(l))) items.push({ pad: true, s: padShape(p), net: p.net, layers: p.layers.filter((l) => outer.has(l)) }); });
  R.tracks.forEach((t) => { if (outer.has(t.layer)) for (const s of trackShapes(t)) items.push({ s, net: t.net, layers: [t.layer] }); });
  R.vias.forEach((v) => items.push({ s: discShape(v.x, v.y, v.d), net: v.net, layers: [...outer] }));
  const seen = new Map();
  for (const a of items) { if (a.pad || (V.get(a.net) || 0) <= 30) continue;
    for (const c of items) { if (c === a || c.net === a.net || dV(a.net, c.net) <= 30 || !a.layers.some((l) => c.layers.includes(l))) continue;
      /* outside the courtyards of the pins of the high-voltage net, as PCBA-14 judges it (pcba/hv.js) : inside, IPC-2221B B1 holds */
      const pa = R.hv && R.hv.yards ? outsideYards(a.s, R.hv.yards(a.net)) : [a.s], g = Math.min(Infinity, ...pa.map((p) => gap(p, c.s))); if (g < need - 1e-6) { const k = [a.net, c.net].sort().join("|"); if (!seen.has(k) || g < seen.get(k).g) seen.set(k, { net: a.net, g }); } } }
  const rows = [...seen.values()], by = new Map(); for (const r of rows) { const x = by.get(r.net) || { net: r.net, n: 0, min: 9 }; x.n++; x.min = Math.min(x.min, r.g); by.set(r.net, x); }
  return { places: rows.length, min: rows.length ? Math.min(...rows.map((r) => r.g)) : null, by: [...by.values()].sort((a, b) => a.min - b.min) };
}
