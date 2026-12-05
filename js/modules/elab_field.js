/* DynamiteOrbit.ai — Labo, table : the FIELD DEVICES drawn (pcba/lab_field.js ; JP, 29 novembre 2026 : l'étape 2 du banc du pack).
   « Table » : under each board, a card per device — its pictogram, its name, its connector — and a wire from each of its terminals to the pin it
   takes, in the colour of the pin. « En marche » : the devices of the main board in a row under it, each with what it reads or does now ; under
   each node board, its cell block and its flex of NTC. A click on a device unplugs it — every wire at once — or plugs it back : one undoable step,
   and « En marche » feeds the software what an unplugged wire gives. The right pane lists them by kind, each with its On / Off.
   The usage followed : the wiring of a system test bench, and the fault insertion of a HIL bench done by hand. */

import { el, svg, icon, onOff } from "../core/dom.js";
import { FIELD_KINDS, sortField } from "../pcba/lab_field.js";
import { PORT_KINDS, baseOf, copyNo } from "../pcba/lab_table.js";

/* the pictograms of the sprite that say each device (no new drawing : the family of the app) */
export const FIELD_ICONS = { shunt: "sensor", probe: "bolt", thermal: "thermal", contactor: "power", relay: "flow", pyro: "warning", battery: "layers", car: "link",
  esc: "power", servo: "settings", encoder: "refresh", distance: "ruler", bumper: "block", estop: "ban", computer: "chip" };      // the devices of a small vehicle (the Rover, v0.284.0)
const CARD = { w: 214, h: 44, gap: 8 };
const named = (key) => (copyNo(key) > 1 ? `${baseOf(key)} #${copyNo(key)}` : key);
const pic = (d, x, y, s) => { const n = icon(FIELD_ICONS[d.icon] || "sensor", "lab-field-ico"); for (const [k, v] of Object.entries({ x, y, width: s, height: s })) n.setAttribute(k, v); return n; };

/** The height the devices of a board take under it, on the table. */
export const fieldHeight = (n) => (n ? n * (CARD.h + CARD.gap) + 10 : 0);

/** « Table » : the devices of one board, a card each under it ; each wire leaves its card on the left, climbs in a lane beside the board and
    enters its pin square — the wires of a harness laid along the board, none across a card. at : Map port key → [x, y]. */
export function drawFieldTable(g, devices, x, y, w, at) {
  const cw = Math.min(CARD.w, Math.max(170, w - 12)), cx = x + 12; let lane = 0;
  devices.forEach((d, i) => {
    const cy = y + i * (CARD.h + CARD.gap), n = d.wires.length, ty = (j) => cy + 6 + ((CARD.h - 12) * (j + 0.5)) / n, K = FIELD_KINDS[d.kind] || FIELD_KINDS.sensor;
    d.wires.forEach((wr, j) => { const p = at.get(wr.key); if (!p) return; const lx = x - 6 - (lane++ % 14) * 2.4, path = `M${cx},${ty(j)} H${lx} V${p[1]} H${p[0]}`;
      g.prepend(svg("g", { class: `lab-cable lab-field-wire${wr.on ? "" : " off"}`, "data-field-wire": wr.key }, svg("title", null, `${named(d.board)} ${wr.port.pin} — ${wr.port.net}${wr.on ? "" : " · débranché"}`), svg("path", { d: path, class: "halo" }), svg("path", { d: path, stroke: PORT_KINDS[wr.port.kind].color }))); });
    g.append(svg("g", { class: `lab-field${d.some ? " off" : ""}`, "data-field": d.key, role: "button", tabindex: "0", style: `--k:${K.color}`, "aria-label": `${d.name}, ${named(d.board)} ${d.ref} — ${d.some ? "débranché : un clic le rebranche" : "un clic le débranche"}` },
      svg("title", null, `${d.name} (${d.en}) — ${d.says}`), svg("rect", { x: cx, y: cy, width: cw, height: CARD.h, rx: 8, class: "lab-field-card" }), svg("rect", { x: cx + cw - 5, y: cy, width: 5, height: CARD.h, rx: 2, class: "lab-field-kind" }), pic(d, cx + 10, cy + 8, 28),
      svg("text", { x: cx + 44, y: cy + 18, class: "lab-field-name" }, d.name), svg("text", { x: cx + 44, y: cy + 33, class: "lab-field-sub" }, `${d.ref} · ${n} fil${n > 1 ? "s" : ""}${d.some ? (d.wires.every((q) => !q.on) ? " · débranché" : " · en partie débranché") : ""}`),
      ...d.wires.map((wr, j) => svg("circle", { cx, cy: ty(j), r: 3, class: `lab-field-pin${wr.on ? "" : " off"}`, fill: PORT_KINDS[wr.port.kind].color }))));
  });
}

/** « En marche » : the devices of the main board in a row from (x, y), each with its value now ; → the height taken. value(d) → { text, on } */
export function drawFieldRun(g, devices, x, y, value) {
  const w = 150, h = 62, gap = 10;
  devices.forEach((d, i) => { const cx = x + i * (w + gap), v = value(d) || { text: "—" }, K = FIELD_KINDS[d.kind] || FIELD_KINDS.sensor;
    g.append(svg("g", { class: `sys-field${d.some ? " off" : ""}${v.on ? " on" : ""}`, "data-field": d.key, role: "button", tabindex: "0", style: `--k:${K.color}`, "aria-label": `${d.name} — ${v.text} — ${d.some ? "débranché : un clic le rebranche" : "un clic le débranche"}` },
      svg("title", null, `${d.name} — ${d.says} Un clic : ${d.some ? "le rebrancher" : "le débrancher (fault insertion)"}.`), svg("rect", { x: cx, y, width: w, height: h, rx: 8 }), svg("rect", { x: cx, y, width: w, height: 5, rx: 2, class: "sys-field-kind" }), pic(d, cx + 8, y + 12, 22),
      svg("text", { x: cx + 36, y: y + 24, class: "sys-field-name" }, d.name.length > 17 ? `${d.name.slice(0, 16)}…` : d.name), svg("text", { x: cx + 36, y: y + 38, class: "sys-pin" }, d.ref),
      svg("text", { x: cx + 8, y: y + 54, class: "sys-field-val" }, d.some ? "débranché" : v.text))); });
  return devices.length ? h : 0;
}
/** « En marche » : under a node board, its cell block and its flex, two small plugs. */
export function drawBlockPlugs(g, devices, x, y) {
  devices.forEach((d, i) => { const px = x + i * 60;
    g.append(svg("g", { class: `sys-plug${d.some ? " off" : ""}`, "data-field": d.key, role: "button", tabindex: "0", style: `--k:${(FIELD_KINDS[d.kind] || FIELD_KINDS.sensor).color}`, "aria-label": `${d.name}, ${named(d.board)} — ${d.some ? "débranché" : "branché"}` },
      svg("title", null, `${d.name} de ${named(d.board)} — un clic le ${d.some ? "rebranche" : "débranche"}`), svg("rect", { x: px, y, width: 54, height: 18, rx: 9 }), svg("text", { x: px + 27, y: y + 13, "text-anchor": "middle", class: "sys-plug-t" }, d.id === "cells" ? "cells" : "NTC"))); });
}

/** The right pane : the devices by kind, each with its On / Off. toggle(device, on) ; value(d) → { text } (En marche) ; words : what the unplugged ones do. */
export function fieldSection(devices, { toggle, value = null, words = [] } = {}) {
  const list = sortField(devices), off = list.filter((d) => d.some).length;
  return el("div", { class: "side-section", "data-field-list": "", "data-fold-note": `${list.length}${off ? ` · ${off} débranché${off > 1 ? "s" : ""}` : ""}` }, el("h3", null, "Les appareils du système"),
    el("p", { class: "small muted" }, "Lus des connecteurs des cartes : chaque fil va à sa broche. Off, l'appareil est débranché — « En marche » donne au logiciel ce qu'un fil ouvert donne."),
    ...Object.entries(FIELD_KINDS).map(([k, K]) => { const mine = list.filter((d) => d.kind === k); if (!mine.length) return null;
      return el("div", null, el("h4", { class: "lab-field-h", style: { color: K.color } }, K.fr), mine.map((d) => el("div", { class: `lab-cable-row${d.some ? " off" : ""}`, style: { "--g": K.color }, "data-field-row": d.key },
        onOff(!d.some, (on) => toggle(d, on), `${d.name} — ${named(d.board)}`), icon(FIELD_ICONS[d.icon] || "sensor"),
        el("span", { class: "grow" }, el("b", null, d.name), el("small", null, ` ${named(d.board)} · ${d.ref} · ${d.wires.map((w) => w.port.net).join(", ")}${value && !d.some ? ` — ${(value(d) || {}).text || ""}` : ""}`))))); }),
    words.length ? el("ul", { class: "small", "data-field-words": "" }, words.map((t) => el("li", null, t))) : null);
}
