/* DynamiteOrbit.ai — the switch of the two modes in the top bar, and the band of a screen opened out of its mode (core/modes.js).
   What it follows : a segmented control — role radiogroup, one radio per mode, ← → move and choose, the chosen one in the tab order. */

import { el, icon } from "./dom.js";
import { MODES, MODE_ORDER, readMode, writeMode, modeOf } from "./modes.js";

let held = null;      // the mode chosen when the browser cannot keep it : it holds until the page is left
const store = () => { try { return typeof localStorage !== "undefined" ? localStorage : null; } catch (e) { return null; } };
/** The mode of this browser. */
export const currentMode = () => held || readMode(store());

/** The switch « Bricoleur · Concepteur ». changed(mode) : redraw the shell. */
export function modeSwitch(changed) {
  const cur = currentMode();
  const pick = (k) => { if (k === currentMode()) return; if (!writeMode(store(), k)) held = k; else held = null; document.documentElement.dataset.mode = k; changed(k); };
  const row = el("div", { class: "mode-switch", role: "radiogroup", "aria-label": "Mode de l'application", "data-mode": cur },
    MODE_ORDER.map((k) => { const M = MODES[k], on = k === cur;
      return el("button", { type: "button", role: "radio", class: "mode-opt" + (on ? " on" : ""), "aria-checked": on ? "true" : "false", tabindex: on ? "0" : "-1", "data-mode-opt": k, style: `--mode:${M.color}`,
        "data-tip": `${M.label}${M.en !== M.label ? ` (${M.en})` : ""} — ${M.says}`, onClick: () => pick(k) }, icon(M.icon), el("span", null, M.label)); }));
  row.addEventListener("keydown", (e) => { if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return; e.preventDefault();
    const i = MODE_ORDER.indexOf(currentMode()), k = MODE_ORDER[(i + (e.key === "ArrowRight" ? 1 : MODE_ORDER.length - 1)) % MODE_ORDER.length]; pick(k);
    requestAnimationFrame(() => { const b = document.querySelector(`.mode-switch [data-mode-opt="${k}"]`); if (b) b.focus(); }); });
  return row;
}

/** The band at the head of a screen of the Concepteur opened in the Bricoleur : what it is, and one button to pass to the Concepteur. */
export function modeBand(said, changed) {
  return el("div", { class: "mode-band", role: "note", "data-mode-band": said.key }, icon("info"),
    el("span", { class: "grow" }, said.text),
    el("button", { type: "button", class: "btn btn-small", onClick: () => { if (!writeMode(store(), "designer")) held = "designer"; else held = null; document.documentElement.dataset.mode = "designer"; changed("designer"); } }, icon(MODES.designer.icon), `Passer en ${MODES.designer.label}`));
}
export { modeOf };
