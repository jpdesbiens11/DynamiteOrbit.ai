/* Decoupling next to its pin : after the automatic placement, each power pin of an integrated circuit (power_in) that has no capacitor pad of
   its net within `reach` mm takes one of the capacitors its block put near that circuit ({ near }) on the same net — the smallest value first,
   the one the block names for that pin (`pin`) before the others — and sets it as close as it fits, in a ring around the pin, where its
   courtyard touches no other courtyard, no isolation band and stays inside the board ; then it is fixed, so the routing keeps it there (a PCBA
   review, 29 novembre 2026 : nine circuits had their decoupling 4,8 to 25,6 mm from their pin — what an expert looks at first ; the check of
   the board, PCBA-36, asks under 4 mm). A pin that finds no room keeps what it had, and PCBA-36 still says it. Tools only. */
import { resolveBoard, turned, place } from "../web/js/pcba/model.js";

const over = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const farads = (v) => { const m = /([\d.,]+)\s*([pnµu]?)F/.exec(v || ""); return m ? parseFloat(m[1].replace(",", ".")) * ({ p: 1e-12, n: 1e-9, µ: 1e-6, u: 1e-6 }[m[2]] || 1) : 1; };
/** → { moved: [ref], kept: ["U4.5", …] } */
export async function placeDecoupling(board, lib, { reach = 3, edge = 0.6, gap = 0.1 } = {}) {
  const { placeParts } = await import("../web/js/pcba/place.js");
  const moved = [], kept = [], [W, H] = board.board.size, used = new Set();
  const R0 = resolveBoard(board, lib), ics = R0.parts.filter((p) => ["ic", "mcu", "sensor"].includes(p.kind));
  for (const ic of ics) for (const pin of R0.pads.filter((q) => q.ref === ic.ref && q.type === "power_in" && q.net)) {
    const R = resolveBoard(board, lib), capPads = R.pads.filter((q) => q.net === pin.net && R.parts.find((x) => x.ref === q.ref)?.kind === "capacitor");
    if (capPads.some((q) => Math.hypot(q.x - pin.x, q.y - pin.y) <= reach)) { for (const q of capPads) if (Math.hypot(q.x - pin.x, q.y - pin.y) <= reach) { const c = board.parts.find((x) => x.ref === q.ref); if (c && !c.fixed) { c.fixed = true; used.add(c.ref); } } continue; }
    const n = String(pin.pin).split(".").pop(), cands = board.parts.filter((c) => c.near === ic.ref && /^C-/.test(c.comp) && !used.has(c.ref) && capPads.some((q) => q.ref === c.ref))
      .sort((a, b) => (String(a.pin) === n ? 0 : 1) - (String(b.pin) === n ? 0 : 1) || farads(a.value) - farads(b.value));
    const cap = cands[0]; if (!cap) { kept.push(pin.pin); continue; }
    const me = R.parts.find((q) => q.ref === cap.ref), def = lib[cap.comp] || {}, cy = def.courtyard || [me.box[2] - me.box[0], me.box[3] - me.box[1]];
    const bands = (R.bands || []).map((b) => b.rect), netPad = (def.pads || [])[R.pads.filter((q) => q.ref === cap.ref).findIndex((q) => q.net === pin.net)] || { x: 0, y: 0 };
    const spot = (skip) => {
      const others = R.parts.filter((q) => q.ref !== cap.ref && q.ref !== skip).map((q) => q.box);
      for (let d = 1.0; d <= reach + 1.5 + 1e-9; d += 0.25) for (let a = 0; a < 24; a++) for (const rot of [0, 90]) {
        const x = Math.round((pin.x + d * Math.cos((a * Math.PI) / 12)) * 20) / 20, y = Math.round((pin.y + d * Math.sin((a * Math.PI) / 12)) * 20) / 20;
        /* what the check of the board measures : the nearer pad of the capacitor to the pin, under `reach` */
        const [u, v] = place([netPad.x, netPad.y], { at: [x, y], rot, side: me.side || "top" });
        if (Math.hypot(u - pin.x, v - pin.y) > reach) continue;
        const [w, h] = turned(cy[0], cy[1], rot), box = [x - w / 2 - gap, y - h / 2 - gap, x + w / 2 + gap, y + h / 2 + gap];
        if (box[0] < edge || box[1] < edge || box[2] > W - edge || box[3] > H - edge) continue;
        if (others.some((o) => over(o, box)) || bands.some((r) => over(r, box))) continue;
        return { x, y, rot };
      }
      return null;
    };
    let s = spot(null), victim = null;
    /* no room : a small two-pad part near the pin that is not fixed gives its place, and is placed again elsewhere */
    if (!s) for (const v of R.parts.filter((q) => q.pads.length <= 2 && q.ref !== cap.ref && !board.parts.find((x) => x.ref === q.ref)?.fixed && Math.hypot(q.x - pin.x, q.y - pin.y) < reach + 1.5).sort((a, b) => Math.hypot(a.x - pin.x, a.y - pin.y) - Math.hypot(b.x - pin.x, b.y - pin.y))) { s = spot(v.ref); if (s) { victim = v.ref; break; } }
    if (!s) { kept.push(pin.pin); continue; }
    Object.assign(cap, { at: [s.x, s.y], rot: s.rot, side: me.side || "top", fixed: true }); used.add(cap.ref); moved.push(cap.ref);
    if (victim) { const v = board.parts.find((x) => x.ref === victim); const old = v.at; delete v.at; const r = placeParts(board, lib, { only: [victim] }); if (r.failed.length) v.at = old; else moved.push(`${victim}→`); }
  }
  return { moved, kept };
}

/* A block whose main part did not fit its zone : the placer put the part beside it, but its satellites ({ near }) stayed in the zone, far from
   it (a board reviewed on 29 novembre 2026 : C26 at 30 mm from U8). Each satellite more than `far` mm from its part is placed again, alone, in a box
   around that part — its block's zone is lent for the time of the call, then given back. → [ref] */
export async function followHubs(board, lib, { far = 6, half = 9 } = {}) {
  const { placeParts } = await import("../web/js/pcba/place.js"), R = resolveBoard(board, lib), at = new Map(R.parts.map((p) => [p.ref, p])), [W, H] = board.board.size, out = [];
  const byHub = new Map();
  for (const s of board.parts) { if (!s.near || s.fixed || s.edge || !at.has(s.near) || !at.has(s.ref)) continue; const h = at.get(s.near), me = at.get(s.ref); if (Math.hypot(h.x - me.x, h.y - me.y) > far) { if (!byHub.has(s.near)) byHub.set(s.near, []); byHub.get(s.near).push(s); } }
  for (const [hub, sats] of byHub) {
    const h = at.get(hub), blocks = new Map();
    for (const s of sats) { const k = board.blocks.find((x) => x.id === s.block); if (k && !blocks.has(k)) blocks.set(k, k.zone); delete s.at; }
    const x0 = Math.max(0.5, h.x - half), y0 = Math.max(0.5, h.y - half), x1 = Math.min(W - 0.5, h.x + half), y1 = Math.min(H - 0.5, h.y + half);
    for (const k of blocks.keys()) k.zone = [x0, y0, x1 - x0, y1 - y0];
    placeParts(board, lib, { only: sats.map((s) => s.ref) });
    for (const [k, z] of blocks) k.zone = z;
    out.push(...sats.map((s) => s.ref));
  }
  return out;
}
