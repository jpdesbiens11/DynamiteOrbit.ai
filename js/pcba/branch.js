/* DynamiteOrbit.ai — PCBA : WHAT A BRANCH OF A NET CARRIES (v0.286.0). The design rule of a power net asks the width its whole current needs
   (IPC-2221) ; a branch that feeds only what draws little — a test point, the resistor of a divider or of a pull-up — carries what they draw,
   not the current of the net. The rule said « vérifiez que cette branche porte moins » : this checks it, from the copper itself. The copper of
   the net is joined without the track ; if it falls in two, the side that holds nothing but test points and resistors is a light branch, and it
   carries at most what its resistors let through at the voltage of the net. A net with a plane is never cut in two by one track : no branch.
   Pure. */

import { padShape, discShape, trackShapes, gap } from "./geom2d.js";
import { parseValue } from "./lab_devices.js";

const TOUCH = 1e-3;
/** The light side of a track, if it has one. R : a resolved board (model.js resolveBoard) ; t : one of its tracks.
    → { amps (what it carries at most), refs (what it feeds) } or null */
export function lightBranch(R, t) {
  const net = R.nets.find((n) => n.name === t.net); if (!net || R.planes.some((p) => p.net === t.net)) return null;
  const items = [];
  for (const i of net.pads) items.push({ shape: padShape(R.pads[i]), layers: new Set(R.pads[i].layers), pad: i });
  for (const tr of R.tracks) if (tr.net === t.net) for (const s of trackShapes(tr)) items.push({ shape: s, layers: new Set([tr.layer]), self: tr === t });
  for (const v of R.vias) if (v.net === t.net) items.push({ shape: discShape(v.x, v.y, v.d), layers: null });
  const parent = items.map((_, i) => i), find = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  const shares = (a, b) => !a.layers || !b.layers || [...a.layers].some((l) => b.layers.has(l)), touch = (a, b) => shares(a, b) && gap(a.shape, b.shape) <= TOUCH;
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) if (!items[i].self && !items[j].self && touch(items[i], items[j])) parent[find(i)] = find(j);
  const ends = new Set(); items.forEach((a, i) => { if (a.self) items.forEach((b, j) => { if (!b.self && touch(a, b)) ends.add(find(j)); }); });
  if (ends.size !== 2) return null;
  const parts = new Map((R.parts || []).map((p) => [p.ref, p])), side = (root) => [...new Set(items.filter((it, i) => it.pad !== undefined && find(i) === root).map((it) => R.pads[it.pad].ref))];
  const light = (ref) => { const p = parts.get(ref); if (!p) return null; if (p.kind === "testpoint") return 0; if (p.kind !== "resistor") return null; const v = parseValue(p.value); return v && v.unit === "Ω" && v.v >= 1 ? Math.abs(net.voltage || 0) / v.v : null; };
  let best = null;
  for (const root of ends) { const refs = side(root), amps = refs.map(light); if (!refs.length || amps.some((a) => a === null)) continue; const sum = amps.reduce((s, a) => s + a, 0); if (!best || sum < best.amps) best = { amps: sum, refs }; }
  return best;
}
