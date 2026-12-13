/* DynamiteOrbit.ai — PCBA: the check of the high-voltage nets (hv.js), PCBA-14. Between a net of the high-voltage class and any other net :
   on an inner layer, B1 everywhere ; on an outer layer, B2 (A5 once coated) wherever the copper of the high-voltage net lies OUTSIDE the
   courtyards of the parts that carry it — the piece inside a courtyard, where the pins leave the body, keeps the package's pitch (the class
   clearance, judged by PCBA-02) ; those approaches are counted in one info line. The same reading as the router (route_grid.js). */

import { gap, shapeBox } from "./geom2d.js";
import { outsideYards } from "./hv.js";

const fr = (v, d = 2) => String(Math.round(v * 10 ** d) / 10 ** d).replace(".", ",");
const centre = (s) => (s.rect ? [(s.rect[0] + s.rect[2]) / 2, (s.rect[1] + s.rect[3]) / 2] : [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2]);

/** R : a resolved board ; items : [{ s, net, layers, ref, what, pad }] (the copper of drc.js) ; add(rule, message, x). → { errors, inside } */
export function hvChecks(R, items, add) {
  const H = R.hv;
  if (!H || !H.any) return { errors: 0, inside: 0 };
  const hvItems = items.filter((it) => H.volts.has(it.net)), worst = new Map();
  let inside = 0;
  const bound = Math.max(...[...H.volts.keys()].map((n) => Math.max(H.gap(n, null, false), H.gap(n, null, true))), 0.1);
  for (const a of hvItems) {
    a.hvBox = a.hvBox || shapeBox(a.s);
    for (const c of items) {
      if (c === a || c.net === a.net || (a.pad && c.pad && a.ref === c.ref)) continue;
      if (H.volts.has(c.net) && c.net < a.net) continue;                                   // a pair of two high-voltage nets is seen once
      const common = a.layers.filter((l) => c.layers.includes(l)); if (!common.length) continue;
      const cb = c.hvBox || (c.hvBox = shapeBox(c.s));
      if (cb[0] > a.hvBox[2] + bound || cb[2] < a.hvBox[0] - bound || cb[1] > a.hvBox[3] + bound || cb[3] < a.hvBox[1] - bound) continue;
      const outer = common.find((l) => !l.startsWith("in")), inner = common.find((l) => l.startsWith("in"));
      const judge = (need, d, layer, where) => {
        if (!need || d >= need - 1e-6) return;
        const key = `${layer.startsWith("in") ? "I" : "O"}|${[a.net, c.net || c.what].sort().join("|")}`, w = worst.get(key);
        if (!w || d < w.d) worst.set(key, { d, a, c, need, layer, where, n: (w ? w.n : 0) + 1 }); else w.n++;
      };
      if (inner) judge(H.gap(a.net, c.net, true), gap(a.s, c.s), inner, "");
      if (!outer) continue;
      const need = H.gap(a.net, c.net, false); if (!need) continue;
      const pa = outsideYards(a.s, H.yards(a.net)), pc = H.volts.has(c.net) ? outsideYards(c.s, H.yards(c.net)) : [c.s];
      let dOut = Infinity; for (const p of pa) for (const q of pc) dOut = Math.min(dOut, gap(p, q));
      judge(need, dOut, outer, "hors de la courtyard des broches");
      if (dOut >= need - 1e-6 && gap(a.s, c.s) < need - 1e-6) inside++;
    }
  }
  for (const w of worst.values()) {
    const V = H.between(w.a.net, w.c.net), names = `${w.a.what}${w.a.pad ? ` (${w.a.net})` : ""} et ${w.c.what}${w.c.pad && w.c.net ? ` (${w.c.net})` : ""}`, more = w.n > 1 ? ` (${w.n} endroits)` : "";
    const col = w.layer.startsWith("in") ? "B1, couche interne" : H.coated ? "A5, externe vernie" : "B2, externe nu";
    add("PCBA-14", `${fr(w.d, 3)} mm entre ${names}${more}, ${w.where || "en couche interne"}, ${fr(V, 1)} V entre eux ; minimum ${fr(w.need)} mm (IPC-2221B Table 6-1, ${col}).`,
      { at: centre(w.a.s), layer: w.layer, nets: [w.a.net, w.c.net].filter(Boolean), refs: [w.a.ref, w.c.ref].filter(Boolean), measured: w.d, limit: w.need });
  }
  if (inside) add("PCBA-14", `${inside} approche(s) de nets haute tension (${[...H.volts.keys()].join(", ")}) sous l'espacement externe, toutes dans la courtyard d'une pièce qui porte le net : la sortie des broches garde le pas du boîtier, que IPC-2221B laisse au fabricant de la pièce (l'espacement de la classe y est vérifié).`, { severity: "info", nets: [...H.volts.keys()] });
  return { errors: worst.size, inside };
}
