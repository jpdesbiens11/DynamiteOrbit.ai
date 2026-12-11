/* DynamiteOrbit.ai — Logiciel, Banc HIL : the RIGHT PANE of a VEHICLE on the bench (the Rover, v0.285.0) — the twin of the pane of a module of
   cells (modules/sw_plant_ui.js). On top, the vehicle drawn as a bench draws it — the battery, the ESC and its motor, the servo, the encoder, the
   distance sensor and the obstacle ahead, the onboard computer on its link — and what follows from the values (energy, cruise power, autonomy).
   Then one group per nature : Traction, Direction, Batterie, Capteurs, Ordinateur de bord — each value with its unit, its name in the trade (on
   hover) and where it comes from ; a value the tool proposes is an EXAMPLE, dashed and blinking until it is entered or confirmed. Each change is
   one undoable step on the software's vehicle (`design.plant.model`, sw/sw_vehicle.js) ; the bench starts again with it, the campaign plays with
   it. An AI never changes it. What it follows : the parameter panel of a system-simulation tool, grouped by component, beside a sketch. */

import { el, svg, icon, btn } from "../core/dom.js";
import { VEHICLE_GROUPS, VEHICLE_PARAMS, VEHICLE_GAPS, vehModelOf, setVehParam, confirmVehAll, vehSummary } from "../sw/sw_vehicle.js";

const f = (x, d = 1) => String(+(+x).toFixed(d)).replace(".", ",");

/* the vehicle, as a bench sketches it : what the software reads on the left, what it drives on the right */
function sketch() {
  const box = (x, y, w, t, cls = "") => [svg("rect", { x, y, width: w, height: 18, rx: 4, class: `swp-block ${cls}` }), svg("text", { x: x + w / 2, y: y + 12.5, class: "swp-t c", "text-anchor": "middle" }, t)];
  const ln = (x1, y1, x2, y2, cls = "") => svg("line", { x1, y1, x2, y2, class: `swp-link ${cls}` });
  return svg("svg", { class: "swp-sketch", viewBox: "0 0 300 112", role: "img", "aria-label": "Le véhicule sur le banc : la batterie, l'ESC et son moteur, le servo, le codeur, le capteur de distance devant l'obstacle, l'ordinateur de bord sur sa liaison série — le logiciel au milieu" },
    ...box(112, 46, 76, "logiciel"), ...box(6, 6, 76, "batterie 2S"), ...box(6, 46, 76, "distance →"), ...box(6, 86, 76, "codeur"), ...box(218, 6, 76, "ordinateur"), ...box(218, 46, 76, "ESC · moteur"), ...box(218, 86, 76, "servo"),
    svg("rect", { x: 92, y: 40, width: 10, height: 30, class: "swp-case" }), svg("text", { x: 97, y: 80, class: "swp-t", "text-anchor": "middle" }, "obstacle"),
    ln(82, 15, 112, 52), ln(82, 55, 112, 55), ln(82, 95, 112, 60), ln(188, 52, 218, 15, "cool"), ln(188, 55, 218, 55), ln(188, 60, 218, 95));
}
/** The sections of the right pane for a vehicle. d : the software ; change(label, fn(design)) : one undoable step. */
export function vehicleSections(d, change) {
  const M = vehModelOf(d), v = M.v, S = vehSummary(v), guess = VEHICLE_PARAMS.filter((p) => !M.sure.includes(p.key));
  const put = (p, value) => change(`Véhicule simulé : ${p.fr} = ${value}${p.unit ? ` ${p.unit}` : ""}`, (x) => { x.plant = { ...x.plant, model: setVehParam(x.plant.model, p.key, value) }; });
  const head = el("div", { class: "side-section swp", "data-fold-note": guess.length ? `${guess.length} exemples` : "confirmé", "data-sw-vehicle": "" }, el("h3", null, "Véhicule simulé"),
    el("p", { class: "small" }, "Le véhicule sur le banc : sa traction, sa direction, sa batterie, ses capteurs et l'ordinateur de bord, à chaque pas du logiciel ; relevé dix fois par seconde. Le logiciel le commande par l'ESC et le servo ; la mission pose l'obstacle, demande la vitesse, coupe la liaison, presse les arrêts d'urgence."),
    sketch(),
    el("div", { class: "swp-figs" }, [["Tension nominale", `${f(S.vNom)} V`], ["Énergie", `${f(S.eWh, 1)} Wh`], ["À 0,8 m/s", `${f(S.pCruise, 1)} W`], ["Autonomie à 0,8 m/s, 80 % utilisés", `${f(S.minutes, 0)} min`], ["Vitesse à pleine commande", `${f(v.vFull, 1)} m/s`], ["Démarrage de l'ordinateur", `${f(v.boot, 0)} s`]]
      .map(([a, b]) => el("div", null, el("small", null, a), el("b", null, b)))),
    el("div", { class: "swp-acts" }, guess.length ? (() => { const b = btn(`Confirmer ${guess.length} valeur${guess.length > 1 ? "s" : ""}`, () => change("Véhicule simulé : valeurs confirmées telles quelles", (x) => { x.plant = { ...x.plant, model: confirmVehAll(x.plant.model) }; }), { small: true, icon: "check", tip: "Les valeurs proposées par l'outil, prises telles quelles" }); b.dataset.swVehicleConfirm = ""; return b; })() : null));
  const groups = VEHICLE_GROUPS.map((G) => el("div", { class: "side-section swp-group", style: `--g:${G.color}`, "data-fold-note": `${VEHICLE_PARAMS.filter((p) => p.group === G.key).length}`, "data-sw-vehicle-group": G.key },
    el("h3", null, icon(G.icon), ` ${G.fr}`), el("p", { class: "small muted" }, G.says),
    VEHICLE_PARAMS.filter((p) => p.group === G.key).map((p) => { const sure = M.sure.includes(p.key);
      const input = el("input", { type: "number", value: String(v[p.key]), min: p.min, max: p.max, step: p.step, "aria-label": `${p.fr} (${p.unit})`, "data-sw-param": p.key, onChange: (e) => { const x = Number(e.target.value); if (Number.isFinite(x)) put(p, x); } });
      return el("label", { class: `swp-row${sure ? "" : " guess"}`, "data-tip": `${p.en} — ${p.basis}${sure ? "" : " · exemple : à entrer ou à confirmer"}` }, el("span", null, p.fr), input, el("small", null, p.unit)); })));
  const gaps = el("div", { class: "side-section", "data-fold-note": `${VEHICLE_GAPS.length}` }, el("h3", null, "Ce que le modèle ne fait pas"), el("ul", { class: "small" }, VEHICLE_GAPS.map((t) => el("li", null, t))));
  return [head, ...groups, gaps];
}
