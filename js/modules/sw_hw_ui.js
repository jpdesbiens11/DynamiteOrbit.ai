/* DynamiteOrbit.ai — Logiciel, Banc HIL : the window « Matériel du système » (JP, 28 novembre 2026 : « on devrait pouvoir voir dans un pop-up la
   configuration matériel du système : cartes, sensors, actuators, basée sur la config physique montrée « sur la table » du Labo… on ne doit rien
   chercher à comprendre ; utilise du visuel, des icônes, des diagrammes »). On top, the system DRAWN : the vehicle or the station on the left
   and what it gives the module (12 V, ENABLE, presence) and takes from it (CAN FD), the main board in the middle with what it measures, what it
   drives on the right — contactor, LEDs, buzzer, pump, fan —, and under it the daisy chain of the cell block boards, one box each (solid : on the
   table of the Labo ; dashed : counted by the bus only). Then the same, by nature : boards, sensors, inputs, actuators, vehicle — each with its
   pictogram, its short title, its pin. Read from the lab table and the pins of the software (sw/sw_hw_config.js) ; nothing is set here.
   What it follows : a system block diagram (boards, their I/O, the bus), as a hardware architecture document draws it. */

import { el, svg, icon, btn, modal } from "../core/dom.js";
import { hwConfig } from "../sw/sw_hw_config.js";

const LED = { led_g: "#16a34a", led_y: "#eab308", led_r: "#dc2626" };
const cut = (s, n) => (String(s).length > n ? `${String(s).slice(0, n - 1)}…` : String(s));
const shortName = (s) => String(s).replace(/^(Entrée|Sortie|Banc|Voie)\s*:\s*/i, "");
/* the label of the drawing : an order says its name in brackets (« … (ENABLE) » → ENABLE) ; a measure or an output, what comes before its detail */
const tag = (s, order = false) => { const t = shortName(s), m = /\(([^)]+)\)\s*$/.exec(t); return order && m ? m[1] : t.split(/\s+\(|\s+—\s+/)[0]; };

function diagram(C) {
  const W = 980, k = [], T = (x, y, s, cls = "swhw-t", anchor = "start") => svg("text", { x, y, class: cls, "text-anchor": anchor }, s);
  const box = (x, y, w, h, cls) => svg("rect", { x, y, width: w, height: h, rx: 8, class: cls });
  /* the vehicle or the station */
  const veh = C.inputs.filter((p) => !/contact|acquitter/i.test(p.name));
  k.push(box(16, 30, 210, 190, "swhw-veh"), T(30, 54, "Véhicule ou station", "swhw-h"));
  veh.forEach((p, j) => { const y = 82 + j * 30; k.push(T(30, y, cut(tag(p.name, true), 30), "swhw-s"), svg("line", { x1: 226, y1: y - 4, x2: 300, y2: y - 4, class: "swhw-w in" }), T(296, y - 8, p.net || "", "swhw-net", "end")); });
  if (C.vehicle.length) { const y = 82 + veh.length * 30 + 12; k.push(svg("line", { x1: 300, y1: y - 4, x2: 226, y2: y - 4, class: "swhw-w bus" }), T(30, y, `${C.vehicle.join(", ")} : état, V, I, T, SoC`, "swhw-s b")); }
  /* the main board */
  k.push(box(300, 20, 330, 220, "swhw-main"), T(316, 46, C.main ? cut(C.main.name, 40) : "Carte principale", "swhw-h"), T(316, 64, "main board — le logiciel tourne ici", "swhw-s"));
  C.sensors.forEach((p, j) => { const y = 92 + j * 26; k.push(svg("circle", { cx: 324, cy: y - 4, r: 5, class: "swhw-sense" }), T(336, y, cut(tag(p.name), 40), "swhw-s"), T(614, y, p.net || "", "swhw-net", "end")); });
  /* what it drives */
  C.actuators.forEach((p, j) => { const y = 36 + j * 28; k.push(svg("line", { x1: 630, y1: y - 4, x2: 700, y2: y - 4, class: "swhw-w out" }), T(696, y - 8, p.net || "", "swhw-net", "end"),
    LED[p.id] ? svg("circle", { cx: 712, cy: y - 4, r: 7, fill: LED[p.id], class: "swhw-led" }) : svg("rect", { x: 704, y: y - 11, width: 15, height: 14, rx: 3, class: "swhw-act" }), T(728, y, cut(tag(p.name), 34), "swhw-s")); });
  /* the chain of the cell block boards */
  const n = Math.max(0, C.n), y0 = 300, w = Math.min(104, (W - 60) / Math.max(1, n) - 10);
  if (n) { k.push(svg("line", { x1: 465, y1: 240, x2: 465, y2: 272, class: "swhw-w bus" }), svg("line", { x1: 30 + w / 2, y1: 272, x2: 30 + (n - 1) * (w + 10) + w / 2, y2: 272, class: "swhw-w bus" }), T(475, 262, C.chain || "bus", "swhw-net"));
    for (let j = 0; j < n; j++) { const x = 30 + j * (w + 10), real = j < Math.max(1, C.onTable);
      k.push(svg("line", { x1: x + w / 2, y1: 272, x2: x + w / 2, y2: y0, class: "swhw-w bus" }), box(x, y0, w, 86, `swhw-block${real ? "" : " virtual"}`), T(x + w / 2, y0 + 20, `Bloc ${j + 1}`, "swhw-h c", "middle"),
        ...C.blockSenses.map((s, q) => T(x + w / 2, y0 + 40 + q * 15, cut(s.name.replace(" sous les cells", "").replace(" (passive balancing)", ""), 18), `swhw-s c${s.act ? " act" : ""}`, "middle"))); } }
  return svg("svg", { class: "swhw-svg", viewBox: `0 0 ${W} ${n ? 400 : 250}`, role: "img", "aria-label": `Le système : ${C.main ? C.main.name : "la carte principale"}, ${C.sensors.length} mesures, ${C.actuators.length} sorties commandées, ${n} cartes de cell block en daisy chain` }, ...k);
}
const card = (ic, color, title, items) => el("section", { class: "swhw-group", style: `--g:${color}` }, el("h4", null, icon(ic), ` ${title}`, el("small", null, String(items.length))),
  el("ul", null, items.map((x) => el("li", null, el("b", null, x.title), x.detail ? el("small", null, x.detail) : null))));

/** Opens the window. project, design : what the bench shows. */
export function openHardware(project, design) {
  const C = hwConfig(project, design);
  const boards = [...(C.main ? [{ title: C.main.name, detail: `${C.main.id} · main board : le logiciel du BMS central` }] : []),
    ...(C.node ? [{ title: `${C.node.name} × ${C.n}`, detail: `${C.node.id} · ${C.onTable} sur la table du Labo${C.virtual ? `, ${C.virtual} comptée${C.virtual > 1 ? "s" : ""} par le bus` : ""} · ${C.chain}` }] : [])];
  const body = el("div", { class: "swhw", "data-sw-hw": "" },
    el("p", { class: "small" }, C.table ? "Le système tel que la table du Labo le câble, et les broches que le logiciel lit et commande. Le banc HIL simule ce matériel ; les codes de la main board et des cartes de cell block partent pour lui." : "Aucune chaîne de cartes sur la table du Labo : la carte et ses broches viennent du logiciel seul."),
    diagram(C),
    el("div", { class: "swhw-groups" },
      card("pcb", "#475569", "Cartes", boards),
      card("sensor", "#0891b2", "Mesures de la main board", C.sensors.map((p) => ({ title: shortName(p.name), detail: p.net }))),
      card("link", "#7c3aed", "Venant des cartes de cell block", [...C.blockSenses.filter((s) => !s.act).map((s) => ({ title: s.name, detail: "par carte de cell block, dans sa frame" })), ...C.fromBlocks.map((p) => ({ title: shortName(p.name), detail: "lu dans le round-robin" }))]),
      card("power", "#16a34a", "Entrées logiques", C.inputs.map((p) => ({ title: shortName(p.name), detail: p.net }))),
      card("bolt", "#dc2626", "Actuators", [...C.actuators.map((p) => ({ title: shortName(p.name), detail: [p.net, p.what].filter(Boolean).join(" · ") })), ...C.blockSenses.filter((s) => s.act).map((s) => ({ title: s.name, detail: "sur chaque carte de cell block" }))]),
      card("export", "#2563eb", "Vers le véhicule", C.vehicle.map((v) => ({ title: v, detail: "l'état du module, sa tension, son courant, sa température la plus haute, son SoC" })))));
  const m = modal("Matériel du système", [body, el("div", { class: "form-actions" }, (() => { const b = btn("Ouvrir la table du Labo", () => { m.close(); location.hash = "#/elab/table"; }, { icon: "pcb", tip: "Les cartes posées et leurs câbles, où la configuration se change" }); b.dataset.swHwTable = ""; return b; })(), el("span", { class: "grow" }), btn("Fermer", () => m.close()))], { wide: true });
  return m;
}
