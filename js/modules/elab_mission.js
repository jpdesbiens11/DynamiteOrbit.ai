/* DynamiteOrbit.ai — Labo, table, « En marche » : the MISSION played on the boards (pcba/lab_mission.js ; JP, 29 novembre 2026 : l'étape 3 du
   banc du pack). In the bar : the mission, chosen among those the plan of the Banc HIL keeps On, grouped by class, and « Jouer » /
   « Arrêter ». In the drawing : the STATES BAND over the whole mission — Normal, Derating, Emergency, Shutdown, each run in its colour and named
   where it is wide enough — the contactor closed or open under it, a mark at each event (its number, its title on hover), the cursor at the time
   of the bench, the goal when it is reached. In the right pane : the mission, the event that just happened in plain words, and at the end the
   verdict of the oracles — the same reading as the Banc HIL — with what the bench was changed by on the table (12 V, chain, devices).
   The usage followed : the timeline of a test bench run, a state lane over time under the stimulus. */

import { el, svg, btn } from "../core/dom.js";
import { statesBand } from "../pcba/lab_mission.js";
import { STATE_NAMES } from "../sw/sw_units.js";

export const STATE_COL = ["#16a34a", "#ca8a04", "#dc2626", "#7f1d1d"];
const mmss = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

/** The bar : the mission to play and its button. list : benchMissions ; sel : the chosen id ; playing : a mission runs. */
export function missionBar(list, sel, playing, { pick, start, stop }) {
  const groups = []; for (const m of list) { let g = groups.find((x) => x.cls === m.cls); if (!g) groups.push((g = { cls: m.cls, name: m.clsName, items: [] })); g.items.push(m); }
  const select = el("select", { "aria-label": "Mission du Banc HIL à jouer sur les cartes", "data-sys-mission": "", style: { width: "auto", maxWidth: "22rem" }, disabled: playing, onChange: (e) => pick(e.target.value) },
    el("option", { value: "" }, list.length ? "Mission du Banc HIL…" : "Aucune mission : le logiciel n'a pas de module"),
    groups.map((g) => el("optgroup", { label: g.name }, g.items.map((m) => el("option", { value: m.id, selected: m.id === sel }, `${m.name} · ${m.minutes} min`)))));
  const b = playing ? btn("Arrêter la mission", stop, { small: true, icon: "cross", tip: "La mission s'arrête : le banc reprend la main, son constat reste affiché" })
    : btn("Jouer la mission", start, { small: true, primary: !!sel, icon: "play", disabled: !sel, tip: "Les événements de la mission sur ces cartes, avec le 12 V, la daisy chain et les appareils tels qu'ils sont sur la table" });
  b.dataset.sysMissionPlay = ""; return [select, b];
}

/** The states band of a mission from (x, y), w wide. → the height taken */
export function drawMissionBand(g, x, y, w, L, M, d, name) {
  const B = statesBand(L, (d && d.plant && d.plant.contactor) || ""), T = Math.max(M.end, L.t, 1), X = (t) => x + (Math.min(t, T) / T) * w, H = 26;
  g.append(svg("text", { x, y: y - 8, class: "lab-table-name" }, `Mission : ${name} — ${mmss(L.t)} sur ${mmss(M.end)}${M.goal ? ` · objectif atteint à ${mmss(M.goal.t)}` : M.done ? " · terminée" : ""}`));
  const band = svg("g", { class: "sys-mission", "data-sys-band": "" });
  band.append(svg("text", { x: x - 6, y: y + 17, "text-anchor": "end", class: "sys-small" }, "États"), svg("rect", { x, y, width: w, height: H, rx: 3, class: "sys-band-bg" }));
  for (const r of B.states) { const x0 = X(r.from), x1 = Math.max(x0 + 1.5, X(r.to + 1000)), nm = STATE_NAMES[r.state] || "";
    band.append(svg("rect", { x: x0, y, width: x1 - x0, height: H, fill: STATE_COL[r.state] || "#475569", "data-state": String(r.state) }, svg("title", null, `${nm} — de ${mmss(r.from)} à ${mmss(r.to + 1000)}`)));
    if (x1 - x0 > nm.length * 6.5 + 8) band.append(svg("text", { x: x0 + 6, y: y + 17, class: "sys-band-t" }, nm)); }
  const cy = y + H + 6; band.append(svg("text", { x: x - 6, y: cy + 10, "text-anchor": "end", class: "sys-small" }, "Contactor"), svg("rect", { x, y: cy, width: w, height: 12, rx: 2, class: "sys-band-bg" }));
  for (const r of B.contactor.filter((q) => q.on)) band.append(svg("rect", { x: X(r.from), y: cy, width: Math.max(1.5, X(r.to + 1000) - X(r.from)), height: 12, rx: 2, class: "sys-band-k" }, svg("title", null, `fermé de ${mmss(r.from)} à ${mmss(r.to + 1000)}`)));
  const ey = cy + 20; M.E.filter((e) => !e.hidden && e.title).forEach((e, i) => { const ex = X(e.t);
    band.append(svg("g", { class: `sys-ev${e.t <= L.t ? " past" : ""}` }, svg("title", null, `${mmss(e.t)} — ${e.title}${e.says ? ` : ${e.says}` : ""}`), svg("path", { d: `M${ex},${ey} l-5,9 h10 z` }), svg("text", { x: ex, y: ey + 20, "text-anchor": "middle", class: "sys-small" }, String(i + 1)))); });
  for (const f of [0, 0.25, 0.5, 0.75, 1]) band.append(svg("text", { x: x + f * w, y: ey + 36, "text-anchor": f === 0 ? "start" : f === 1 ? "end" : "middle", class: "sys-small" }, mmss(f * T)));
  band.append(svg("line", { x1: X(L.t), y1: y - 4, x2: X(L.t), y2: ey + 10, class: "sys-cursor" }));
  if (M.goal) band.append(svg("path", { d: `M${X(M.goal.t)},${y - 4} v-14 l10,4 l-10,4`, class: "sys-goal" }, svg("title", null, `Objectif atteint : ${M.goal.why}`)));
  g.append(band);
  return ey + 40 - y;
}

/** The right pane : the mission chosen or played, its event now, its verdict. info : { m (benchMissions row), M, L, V (verdict), changed: [what the table changed] } */
export function missionSection({ m, M, L, V, changed = [] }) {
  if (!m) return el("div", { class: "side-section", "data-sys-mission-box": "", "data-fold-note": "aucune" }, el("h3", null, "La mission"),
    el("p", { class: "small muted" }, "Choisissez une mission du Banc HIL dans la barre : elle se joue sur ces cartes, avec les mêmes événements, le même objectif et les mêmes oracles que le Banc HIL — et avec le 12 V, la daisy chain et les appareils tels qu'ils sont sur la table."));
  const lastEv = M && M.log.length ? M.log[M.log.length - 1] : null, st = L ? STATE_NAMES[L.m.last["module.state"] || 0] : "";
  return el("div", { class: "side-section", "data-sys-mission-box": "", "data-fold-note": M ? (M.done ? (V && V.ok ? "succès" : "à voir") : "en cours") : "prête" }, el("h3", null, "La mission"),
    el("p", { class: "small" }, el("span", { class: "chip", style: { "--g": m.color, borderColor: m.color, color: m.color } }, m.clsName), " ", el("b", null, m.name)),
    M ? el("p", { class: "small" }, `${mmss(L.t)} sur ${mmss(M.end)} · état ${st}`) : el("p", { class: "small muted" }, `${m.minutes} min au plus ; elle s'arrête à son objectif.`),
    lastEv ? el("p", { class: "small", "data-sys-mission-event": "" }, el("b", null, `${mmss(lastEv.t)} — ${lastEv.title}`), lastEv.says ? el("small", { class: "muted", style: { display: "block" } }, lastEv.says) : null) : null,
    M && M.done && V ? el("p", { class: `small sys-verdict${V.ok ? " ok" : " bad"}`, "data-sys-verdict": V.ok ? "ok" : "fail" },
      V.ok ? `Succès : ${V.held} limite${V.held > 1 ? "s" : ""} tenue${V.held > 1 ? "s" : ""} sur ${V.judged} jugée${V.judged > 1 ? "s" : ""}.` : `Exigences en échec : ${V.fails.join(", ") || "—"}${V.idle.length ? ` ; non exercées : ${V.idle.join(", ")}` : ""}.`) : null,
    changed.length ? el("p", { class: "small muted", "data-sys-mission-changed": "" }, `Jouée avec, sur la table : ${changed.join(" ; ")} — le constat n'est donc pas celui du Banc HIL.`) : null);
}
