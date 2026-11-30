/* DynamiteOrbit.ai — Électronique 7, the HIL rig DRAWN from the model (pcba/hil_rig.js) : the boards of the Table du labo at their real size (the
   outline of the PCBA, its connectors where their pads are), the instruments of the rig in two columns — each on the side its connector faces —, a
   wire from each instrument to its connector, coloured by nature (stimuli, outputs, buses, debug), the fault insertion unit as a dashed relay on
   every wire that has faults, the cable of the table between the boards. A click on an instrument chooses its channel (the right pane says it).
   The usage followed : the block diagram of a HIL test system — the device under test in the middle, the conditioning and the instruments around,
   the FIU in series ; a wiring diagram's rule : a wire leaves its connector square to the board's edge before it turns. */

import { svg } from "../core/dom.js";
import { resolveBoard } from "../pcba/model.js";
import { LIBRARY } from "../pcba/library.js";
import { boardAt } from "../pcba/lab_table.js";
import { NATURES, INSTRUMENTS, channelName, pinsText, boardName } from "../pcba/hil_rig.js";

const K = 5, IW = 270, IH = 34, GAP = 6, LANE = 7;
const DIR = { stimulus: "in", output: "out", bus: "both", debug: "both" };
/** The rig drawn in g. o : { sel (the key of the channel chosen) }. → { w, h } */
export function drawRig(g, project, rig, o = {}) {
  const BX = IW + 150, boards = new Map(); let y = 40, maxW = 0;
  for (const b of rig.dut) { const B = boardAt(project, b.key); if (!B) continue; const R = resolveBoard(B, LIBRARY), bb = R.bbox, w = (bb[2] - bb[0]) * K, h = (bb[3] - bb[1]) * K;
    boards.set(b.key, { x: BX, y, w, h, R, bb, b }); y += h + 140; maxW = Math.max(maxW, w); }
  const RX = BX + maxW + 150, H = y;
  /* a connector : the box of its pads, and the edge of the board it faces */
  const box = (key, ref) => { const B = boards.get(key); if (!B) return null; const P = (B.R.pads || []).filter((q) => q.ref === ref); if (!P.length) return null;
    const xs = P.map((q) => B.x + (q.x - B.bb[0]) * K), ys = P.map((q) => B.y + (B.bb[3] - q.y) * K), r = { x0: Math.min(...xs) - 4, y0: Math.min(...ys) - 4, x1: Math.max(...xs) + 4, y1: Math.max(...ys) + 4 };
    const d = { left: r.x0 - B.x, right: B.x + B.w - r.x1, top: r.y0 - B.y, bottom: B.y + B.h - r.y1 }, edge = Object.entries(d).sort((a, b) => a[1] - b[1])[0][0];
    return { ...r, cx: (r.x0 + r.x1) / 2, cy: (r.y0 + r.y1) / 2, edge, B }; };
  /* the boards */
  for (const [key, B] of boards) {
    g.append(svg("text", { x: B.x, y: B.y - 26, class: "hil-board-name" }, `${boardName(key)} · ${B.b.name}`), svg("text", { x: B.x, y: B.y - 11, class: "hil-small" }, `${fmt(B.bb[2] - B.bb[0])} × ${fmt(B.bb[3] - B.bb[1])} mm · rev ${B.b.rev}${B.b.main ? " · main board" : ""}`),
      svg("rect", { x: B.x, y: B.y, width: B.w, height: B.h, rx: 6, class: "hil-board" }));
    for (const ref of [...new Set((B.R.pads || []).filter((q) => /^J\d/.test(q.ref)).map((q) => q.ref))]) { const c = box(key, ref); if (!c) continue;
      g.append(svg("rect", { x: c.x0, y: c.y0, width: c.x1 - c.x0, height: c.y1 - c.y0, rx: 2, class: "hil-conn" }), svg("text", { x: c.edge === "right" ? c.x0 - 4 : c.x1 + 4, y: c.cy + 4, "text-anchor": c.edge === "right" ? "end" : "start", class: "hil-conn-t" }, ref)); }
    const mcu = (B.R.parts || B.b.parts || []).find((p) => /^U-MCU/i.test(p.comp || "")); if (mcu) g.append(svg("text", { x: B.x + B.w / 2, y: B.y + B.h / 2, "text-anchor": "middle", class: "hil-small" }, `${mcu.ref} · MCU`));
  }
  /* the instruments : on the side the connector faces ; the buses and the probes on the right */
  const items = rig.channels.map((c) => ({ c, k: box(c.board, c.ref) })).filter((x) => x.k), cable = items.filter((x) => x.c.inst === "chain"), cols = { left: [], right: [] };
  for (const it of items.filter((x) => x.c.inst !== "chain")) { const e = it.k.edge, side = it.c.nature === "debug" || it.c.nature === "bus" ? "right" : e === "left" ? "left" : e === "right" ? "right" : it.k.cx < it.k.B.x + it.k.B.w / 2 ? "left" : "right"; cols[side].push(it);
    const B = it.k.B, inner = Math.min(it.k.x0 - B.x, B.x + B.w - it.k.x1, it.k.y0 - B.y, B.y + B.h - it.k.y1) > 6 * K; if (inner || (side === "right" && e === "left") || (side === "left" && e === "right")) it.k = { ...it.k, edge: side };      // inside the board, or facing away : its cable leaves by the edge of its column
  }
  /* each column : the instruments in the order of their connectors, packed, then the pack centred on the connectors it serves ; the lanes ordered so
     that a wire going down never crosses one going down below it, and the same for the wires going up (the classic channel routing of a schematic) */
  for (const side of ["left", "right"]) { const L = cols[side].sort((a, b) => a.k.cy - b.k.cy || a.k.cx - b.k.cx), x = side === "left" ? 20 : RX + 40; let last = -Infinity;
    L.forEach((it, i) => { it.iy = Math.max(last + IH + GAP, it.k.cy - IH / 2); last = it.iy; it.ix = x; it.i = i; it.side = side; });
    const shift = L.length ? L.reduce((s, it) => s + (it.iy - (it.k.cy - IH / 2)), 0) / L.length : 0; for (const it of L) it.iy = Math.max(10, it.iy - shift);
    for (let i = 1; i < L.length; i++) L[i].iy = Math.max(L[i].iy, L[i - 1].iy + IH + GAP);
    const down = L.filter((it) => it.k.cy >= it.iy + IH / 2), up = L.filter((it) => it.k.cy < it.iy + IH / 2).reverse();
    [...up, ...down].forEach((it, j) => { it.dist = j; }); }
  for (const it of cols.left) it.lane = BX - 30 - it.dist * LANE;
  for (const it of cols.right) it.lane = BX + maxW + 30 + it.dist * LANE;
  for (const it of [...cols.left, ...cols.right]) drawItem(g, it, o);
  /* the cable of the table : from the main board to the first node board */
  for (const it of cable) { const a = it.k, to = it.c.to, cab = rig.S && rig.S.cables.find((l) => l.A.board === to || l.B.board === to), ref = cab ? (cab.A.board === to ? cab.A.ref : cab.B.ref) : "", b = box(to, ref);
    if (!b) continue; const A = a.B, Bn = b.B, y1 = A.y + A.h + 34, xr = Bn.x + Bn.w + 18, p0 = [a.cx, a.edge === "top" ? a.y0 : a.y1], p1 = [b.cx, b.edge === "top" ? b.y0 : b.y1];
    /* down out of the main board, to the right of the node board, then into its connector from the edge it faces */
    const d = b.edge === "top" ? `M${p0[0]},${p0[1]} V${y1} H${p1[0]} V${p1[1]}` : `M${p0[0]},${p0[1]} V${y1} H${xr} V${Bn.y + Bn.h + 22} H${p1[0]} V${p1[1]}`;
    g.append(svg("g", { class: `hil-ch bus cable${it.c.on ? "" : " off"}${o.sel === it.c.key ? " sel" : ""}`, "data-hil-ch": it.c.key, role: "button", tabindex: "0", "aria-label": `${channelName(it.c)} : ${boardName(it.c.board)} ${it.c.ref} vers ${boardName(to)} ${ref}` },
      svg("title", null, `${channelName(it.c)} — ${pinsText(it.c)} → ${boardName(to)} ${ref}`), svg("path", { d, class: "line", style: `--n:${NATURES.bus.color}` }),
      svg("text", { x: p0[0] + 8, y: y1 - 6, class: "hil-small" }, `${it.c.ref} → ${boardName(to)} ${ref} · câble de la Table · ${it.c.range}`))); }
  return { w: RX + 40 + IW + 20, h: Math.max(H, ...[...cols.left, ...cols.right].map((it) => it.iy + IH + 30)) };
}
function drawItem(g, it, o) {
  const c = it.c, k = it.k, n = NATURES[c.nature], left = it.side === "left", ex = left ? it.ix + IW : it.ix, ey = it.iy + IH / 2;
  /* the stub : out of the connector, square to the edge of the board, then the lane, then the instrument */
  const st = k.edge === "left" ? [k.B.x - 10 - it.i * 2, k.cy] : k.edge === "right" ? [k.B.x + k.B.w + 10 + it.i * 2, k.cy] : k.edge === "top" ? [k.cx, k.B.y - 10 - it.i * 3] : [k.cx, k.B.y + k.B.h + 10 + it.i * 3];
  const end = k.edge === "left" ? [k.x0, k.cy] : k.edge === "right" ? [k.x1, k.cy] : k.edge === "top" ? [k.cx, k.y0] : [k.cx, k.y1];
  const d = `M${ex},${ey} H${it.lane} V${st[1]} H${st[0]} ${k.edge === "left" || k.edge === "right" ? `H${end[0]}` : `V${end[1]}`}`;
  const dir = DIR[c.nature], grp = svg("g", { class: `hil-ch ${c.nature}${c.on ? "" : " off"}${o.sel === c.key ? " sel" : ""}`, "data-hil-ch": c.key, role: "button", tabindex: "0", "aria-label": `${channelName(c)}, ${boardName(c.board)} ${pinsText(c)}` });
  grp.append(svg("title", null, `${channelName(c)} — ${boardName(c.board)} ${pinsText(c)} · ${c.nets.join(", ")}${c.range ? ` · ${c.range}` : ""}`),
    svg("path", { d, class: "line", style: `--n:${n.color}` }));
  if (dir !== "in") grp.append(svg("circle", { cx: ex, cy: ey, r: 3.5, class: "tip" }));
  if (dir !== "out") grp.append(svg("circle", { cx: end[0], cy: end[1], r: 3.5, class: "tip" }));
  if (c.faults.length) { const fx = left ? it.ix + IW + 22 : it.ix - 38; grp.append(svg("rect", { x: fx, y: ey - 8, width: 16, height: 16, rx: 3, class: "hil-fiu" }, svg("title", null, `Fault insertion : ${c.faults.join(", ")}`))); }
  grp.append(svg("rect", { x: it.ix, y: it.iy, width: IW, height: IH, rx: 7, class: "hil-inst", style: `--n:${n.color}` }),
    svg("circle", { cx: it.ix + 13, cy: it.iy + 13, r: 5, fill: n.color }),
    svg("text", { x: it.ix + 24, y: it.iy + 16, class: "hil-inst-t" }, clip(channelName(c), 34)),
    svg("text", { x: it.ix + 24, y: it.iy + 31, class: "hil-small" }, clip(`${pinsText(c)}${c.range ? ` · ${c.range}` : ""}`, 46)));
  if (c.note) grp.append(svg("text", { x: it.ix + IW - 8, y: it.iy + 16, "text-anchor": "end", class: "hil-small" }, "✎"));
  g.append(grp);
}
const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const fmt = (v) => String(+(+v).toPrecision(4)).replace(".", ",");
export { INSTRUMENTS };
