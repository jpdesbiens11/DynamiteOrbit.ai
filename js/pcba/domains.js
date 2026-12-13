/* DynamiteOrbit.ai — PCBA: the galvanic domains of a board and the barriers between them.
   A DOMAIN is a set of nets tied by copper or by a part that conducts (a resistor, a diode, a regulator, a microcontroller…) ; it is named by
   its ground. A BARRIER is a part that crosses an isolation — an isolated DC-DC module, a digital isolator, an optocoupler, an isolated gate
   driver, a Hall current sensor — whose pins belong to two sides. Connectors and test points tie nothing (a harness carries several domains),
   nor does a capacitor between two grounds (a Y capacitor bridges the barrier on purpose).
   Between two domains, the copper keeps the spacing of IPC-2221B Table 6-1 at the WORKING VOLTAGE between them — B2 on an outer layer of a
   bare board, A5 on a coated one, B1 on an inner layer ; that voltage is not on any net (both grounds read 0 V) : the board declares it in
   rules.isolation, else the tool supposes 50 V, an example to confirm ; rules.isolation.bare judges the barriers bare (B2) on a coated board
   (a sample ordered without coating), the nets of one domain keeping the coated judgment. Under every barrier, the strip between its two rows of pins is a
   keep-out band on every layer : no track, via or plane crosses it (the notes of the isolated blocks : « fente ou distance d'isolement sous le
   module, aucun cuivre ne la franchit »). */

import { ipcSpacing } from "../analysis/dfx_rules_pcb.js";

/** The parts of the trade library that cross a barrier : the pin NAMES of each side (side 1 = the side of the supply that feeds it). */
export const BARRIERS = {
  "U-DCDC-ISO-SIP4": { sides: [["GND1", "VIN"], ["GND2", "VOUT"]], what: "Convertisseur isolé" },
  "U-ISO-SOIC16W": { sides: [["VDD1", "GND1", "INA", "INB", "INC", "OUTD", "EN1"], ["VDD2", "GND2", "EN2", "IND", "OUTC", "OUTB", "OUTA"]], what: "Isolateur numérique" },
  "U-ISO2-SOIC8": { sides: [["VDD1", "INA", "INB", "GND1"], ["GND2", "OUTB", "OUTA", "VDD2"]], what: "Isolateur numérique" },
  "U-GATE-ISO-SOIC8W": { sides: [["VCC1", "IN+", "IN-", "GND1"], ["GND2", "OUT", "VCC2"]], what: "Pilote de grille isolé" },
  "U-OPTO-SOP4": { sides: [["A", "K"], ["E", "C"]], what: "Optocoupleur" },
  "U-HALLI-SOIC8": { sides: [["IP+", "IP-"], ["GND", "FILTER", "VIOUT", "VCC"]], what: "Capteur de courant isolé" },
};
/** The barrier of a component : its own `barrier` field (a component of the board), else the table. */
export const barrierOf = (def) => (def && (def.barrier || BARRIERS[def.id])) || null;
const LOOSE = new Set(["connector", "terminal", "testpoint", "fiducial", "mechanical", "heatsink"]);
/** The working voltage supposed between two domains when the board does not declare it : an example, to confirm. */
export const ISO_DEFAULT_V = 50;

/** The band under a barrier : between the boxes of the lands of its two sides ([{ x, y, w, h }]), across the axis where they are apart, as wide
    as the body [x0, y0, x1, y1]. → { rect, width } or null. Placement (place.js) and the domains read it alike. */
export function bandRect(sides, body) {
  if (sides.some((s) => !s.length)) return null;
  const box = (s) => [Math.min(...s.map((q) => q.x - q.w / 2)), Math.min(...s.map((q) => q.y - q.h / 2)), Math.max(...s.map((q) => q.x + q.w / 2)), Math.max(...s.map((q) => q.y + q.h / 2))];
  const A = box(sides[0]), B = box(sides[1]), gx = Math.max(B[0] - A[2], A[0] - B[2]), gy = Math.max(B[1] - A[3], A[1] - B[3]);
  if (gx <= 0 && gy <= 0) return null;
  return { rect: gx >= gy ? [Math.min(A[2], B[2]), Math.min(body[1], A[1], B[1]), Math.max(A[0], B[0]), Math.max(body[3], A[3], B[3])] : [Math.min(body[0], A[0], B[0]), Math.min(A[3], B[3]), Math.max(body[2], A[2], B[2]), Math.max(A[1], B[1])], width: Math.max(gx, gy) };
}
/** Spacing (mm) between two domains at a working voltage : B1 inner, A5 outer coated, B2 outer bare (IPC-2221B Table 6-1). */
export const isoGap = (V, inner = false, coated = false) => ipcSpacing(Math.abs(V || 0), inner ? "B1" : coated ? "A5" : "B2") || 0;

/** Domains of a resolved board (parts, pads, nets already resolved). → { domains, of(net), gap(a, b, inner), V(a, b), bands, islands, main, sure } */
export function domainsOf(board, parts, pads, nets) {
  const ix = new Map(nets.map((n, i) => [n.name, i])), up = nets.map((_, i) => i), find = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  const join = (list) => { const ids = [...new Set(list.filter((n) => ix.has(n)).map((n) => find(ix.get(n))))]; for (const i of ids.slice(1)) up[find(i)] = find(ids[0]); };
  const cls = new Map(nets.map((n) => [n.name, n.class])), barriers = [], bridges = [];
  for (const p of parts) {
    const ps = p.pads.map((i) => pads[i]), b = barrierOf(p.def);
    if (b) { const sides = b.sides.map((names) => ps.filter((q) => names.includes(q.name))); sides.forEach((s) => join(s.map((q) => q.net))); barriers.push({ ref: p.ref, part: p, what: b.what, sides }); continue; }
    if (LOOSE.has(p.kind)) continue;
    const ns = [...new Set(ps.map((q) => q.net).filter(Boolean))];
    if (p.kind === "capacitor" && ns.length === 2 && ns.every((n) => cls.get(n) === "ground")) { bridges.push({ ref: p.ref, nets: ns }); continue; }
    join(ns);
  }
  const groups = new Map();
  nets.forEach((n, i) => { const r = find(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(n); });
  const domains = [...groups.values()].map((ns) => { const g = ns.find((n) => n.class === "ground"); return { name: g ? g.name : null, nets: ns.map((n) => n.name), pads: ns.reduce((s, n) => s + n.pads.length, 0) }; })
    .filter((d) => d.name).sort((a, b) => b.pads - a.pads);
  const dom = new Map(); for (const d of domains) for (const n of d.nets) dom.set(n, d);
  /* bare : the barriers are judged without coating (B2 outside) even on a board declared coated — a sample ordered bare (JP, 29 novembre 2026,
     par menu : « Tenir 0,6 mm à nu ») ; the nets of one domain keep the judgment of the coated product (model.js netRules) */
  const iso = (board.rules && board.rules.isolation) || {}, sure = iso.V > 0 && iso.sure !== false, coated = !iso.bare && !!(board.board && board.board.coating && board.board.coating.type && board.board.coating.type !== "none");
  const V = (a, b) => { const pr = (iso.pairs || []).find((p) => (p.a === a && p.b === b) || (p.a === b && p.b === a)); return pr && pr.V > 0 ? pr.V : iso.V > 0 ? iso.V : ISO_DEFAULT_V; };
  const sep = (a, b) => { const x = dom.get(a), y = dom.get(b); return x && y && x !== y && barriers.length ? [x, y] : null; };
  const gap = (a, b, inner = false) => { const s = sep(a, b); return s ? isoGap(V(s[0].name, s[1].name), inner, coated) : 0; };
  /* the band under a barrier : between the boxes of its two sides, across the axis where they are apart, as wide as the part */
  const bands = [];
  for (const br of barriers) {
    if (!br.part || br.sides.some((s) => !s.length)) continue;
    const p = br.part, band = bandRect(br.sides, [p.x - p.w / 2, p.y - p.h / 2, p.x + p.w / 2, p.y + p.h / 2]);
    if (!band) continue;
    bands.push({ ref: br.ref, what: br.what, rect: band.rect, width: band.width, domains: br.sides.map((s) => (dom.get((s.find((q) => q.net) || {}).net) || {}).name || null) });
  }
  /* the island of a domain : the box of the parts that are wholly its own (connectors and test points left out : a harness pin may sit
     anywhere on the edge) and of the pads of its side of each barrier */
  const islands = domains.map((d) => {
    const own = new Set(d.nets), whole = parts.filter((p) => !barrierOf(p.def) && !LOOSE.has(p.kind) && p.pads.some((i) => pads[i].net) && p.pads.every((i) => !pads[i].net || own.has(pads[i].net)));
    const side = barriers.flatMap((br) => br.sides.filter((s) => s.some((q) => own.has(q.net))).flat()), rs = [...whole.map((p) => p.box), ...side.map((q) => [q.x - q.w / 2, q.y - q.h / 2, q.x + q.w / 2, q.y + q.h / 2])];
    return { name: d.name, rect: rs.length ? [Math.min(...rs.map((r) => r[0])), Math.min(...rs.map((r) => r[1])), Math.max(...rs.map((r) => r[2])), Math.max(...rs.map((r) => r[3]))] : null, parts: whole.map((p) => p.ref) };
  });
  return { domains, barriers, bridges, bands, islands, main: domains[0] ? domains[0].name : null, sure, declared: iso, coated, of: (n) => (dom.get(n) || {}).name || null, V, gap, separated: (a, b) => !!sep(a, b) };
}

/** The domain of each part of a board document, from its nets alone (placement needs it before anything is placed) : ref → domain name. A
    barrier part belongs to none. */
export function partDomains(D, parts, pads) {
  const out = new Map();
  for (const p of parts) { if (barrierOf(p.def)) continue; const ns = p.pads.map((i) => D.of(pads[i].net)).filter(Boolean); if (ns.length) out.set(p.ref, ns[0]); }
  return out;
}

/** Where a plane of `net` has copper, once cut by domain : { rect (its island, for an isolated domain ; null = the whole board), cuts
    (the islands of the other domains and the bands, for the main one) } — and inside(pt). Art (art.js), connectivity and the router read it. */
export function planeRegion(D, net, inner = true) {
  const mine = D ? D.of(net) : null;
  if (!D || !mine || !D.barriers.length) return { rect: null, cuts: [], inside: () => true };
  const rect = mine !== D.main ? (D.islands.find((x) => x.name === mine) || {}).rect || null : null;
  const cuts = [...(mine === D.main ? D.islands.filter((x) => x.rect && x.name !== mine).map((x) => grow(x.rect, D.gap(net, x.name, inner))) : []), ...D.bands.map((b) => grow(b.rect, 0.25))];
  const inR = (p, r) => p[0] >= r[0] && p[0] <= r[2] && p[1] >= r[1] && p[1] <= r[3];
  return { rect, cuts, inside: (p) => (!rect || inR(p, rect)) && !cuts.some((r) => inR(p, r)) };
}
const grow = (r, m) => [r[0] - m, r[1] - m, r[2] + m, r[3] + m];
