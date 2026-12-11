/* DynamiteOrbit.ai — Simulation : the natural frequencies (v0.351.0 ; JP, 7 décembre 2026 : « ajouter la capacité de faire du
   modal / fréquence nat »). What the designer sets (how many modes) and what the right panel shows once a modal run is done :
   each mode, its frequency, how much of the mass it moves along X, Y and Z — the table an engineer reads before a shaker test or a
   shock — and the mode shown in the view, chosen by a click. A mode shape has no scale : it is drawn with its largest displacement
   set to 1 and amplified for the eye ; its colours say where the part moves most, not by how much. */

import { el, btn, badge, table, icon, fmt } from "../core/dom.js";
import { VERDICT, show } from "../analysis/fea/summary.js";
import { ofBodies, atWords } from "../analysis/fea/pieces.js";

const pc = (v) => `${fmt(100 * v, v >= 0.1 ? 1 : 2)} %`;
const hz = (f) => `${f.toFixed(f >= 100 ? 1 : f >= 10 ? 2 : 3).replace(".", ",")} Hz`;

/** The field of the left panel : how many modes the case asks. o : { st, changed } */
export function modalFields(o) {
  const input = el("input", { type: "number", min: 1, max: 20, step: 1, value: o.st.modes || 6, "aria-label": "Nombre de modes", "data-modes": "",
    onChange: (e) => { const v = Math.round(parseFloat(e.target.value)); if (v >= 1 && v <= 20) { o.st.modes = v; o.changed(); } } });
  return [el("div", { class: "bc-row" }, el("small", { class: "grow" }, "Modes cherchés (les plus bas)"), input),
    el("p", { class: "muted small" }, "Une fréquence propre ne dépend que des appuis, de la forme et de la matière (E, ν, ρ) : les efforts et les sources du cas ne comptent pas. Masse cohérente, comme CalculiX et Ansys d'office.")];
}

/** The right panel of a modal result. o : { last, st, runs, named, keep(), pick(run), show(mode) } */
export function modalPanel(body, o) {
  const { last } = o, r = last.result, c = last.compare, m0 = r.modes[0], on = last.mode || 0;
  const head = el("div", { class: "side-section", "data-fold-note": m0 ? `f₁ ${hz(m0.f)}` : "" }, el("h3", null, `Résultat ${last.n} — fréquences propres`, last.stale ? badge("d'avant", "warn") : null));
  body.append(head);
  if (last.case && last.case.text) head.append(el("p", { class: "small", style: { margin: "0 0 .35rem" } }, el("b", null, o.named && last.case.name ? `Cas calculé — ${last.case.name} : ` : "Cas calculé : "), last.case.text));
  if (last.stale) head.append(el("p", { class: "atelier-hint warn" }, icon("warning"), " Ce résultat est celui d'avant : le cas ou le maillage a changé depuis. Relancez pour le mettre à jour."));
  head.append(el("div", { class: "kpis" }, el("div", { class: "kpi", "data-kpi": "f1" }, el("b", null, m0 ? hz(m0.f) : "—"), el("span", null, "Premier mode")),
    el("div", { class: "kpi" }, el("b", null, String(r.modes.length)), el("span", null, "Modes trouvés")), el("div", { class: "kpi" }, el("b", null, `${fmt(r.mass, r.mass >= 10 ? 2 : 3)} kg`), el("span", null, "Masse du modèle"))));
  if (!r.converged) head.append(el("p", { class: "atelier-hint warn" }, icon("warning"), ` Les modes n'ont pas tous convergé en ${r.iterations} itérations : les fréquences des derniers sont approchées.`));
  /* the table : one line per mode, its frequency and the share of the mass it moves along each axis — a click shows it */
  const sum = [0, 0, 0], rows = r.modes.map((m, i) => { m.part.forEach((p, d) => { sum[d] += p; });
    return [el("b", null, `${m.n}${i === on ? " ◂" : ""}`), hz(m.f), ...m.part.map((p) => el("span", { class: p >= 0.1 ? "" : "muted" }, pc(p))), i === on ? "" : btn("Voir", () => o.show(i), { small: true, icon: "eye", tip: `Montrer la forme du mode ${m.n}` })]; });
  rows.push([el("b", null, "Σ"), "", ...sum.map((s) => el("b", null, pc(s))), ""]);
  body.append(el("div", { class: "side-section", "data-modes-table": "" }, el("h3", null, "Les modes"), table(["Mode", "Fréquence", "Masse X", "Masse Y", "Masse Z", ""], rows),
    el("p", { class: "muted small" }, "Masse effective : la part de la masse que le mode met en mouvement dans chaque direction — un mode qui en déplace beaucoup est celui qu'un pot vibrant ou un choc excite. Le cumul Σ dit si assez de modes ont été cherchés : l'usage demande d'en couvrir environ 80 à 90 % dans les directions qui comptent ; sinon, demandez plus de modes."),
    el("p", { class: "muted small" }, `La vue montre le mode ${on + 1}, déformé selon sa forme ; ses couleurs disent où la pièce bouge le plus. Une forme propre n'a pas d'échelle : son plus grand déplacement est mis à 1 et amplifié pour l'œil. ${fmt(r.held, 3)} kg de la masse sont sur les appuis et ne bougent pas.`)));
  body.append(el("div", { class: "side-section" }, el("h3", null, "Le recoupement ", badge(VERDICT[c.verdict][0], VERDICT[c.verdict][1])),
    c.rows.length ? table(["", "À la main", "Simulation", "Écart"], c.rows.map((x) => [x.label, `${show(x.analytic, 2)} ${x.unit}`, `${show(x.fea, 2)} ${x.unit}`, x.deviation === null ? "—" : `${x.deviation > 0 ? "+" : ""}${Math.round(x.deviation * 100)} %`])) : null,
    el("p", { class: "small" }, c.text),
    ...(last.info.dropped || []).slice(0, 6).map((d) => el("p", { class: "atelier-hint warn", "data-dropped": "" }, icon("warning"), ` ${d.cells.toLocaleString("fr-CA")} cubes ${ofBodies(d.bodies)}, près de ${atWords(d.at)}, laissés de côté : le maillage ne les relie à aucune pièce tenue.`)),
    ...((r.zones || []).length ? [el("p", { class: "atelier-hint warn" }, icon("warning"), " Les zones de raffinement ne sont pas prises en modal : le modèle seul est résolu.")] : []),
    el("p", { class: "muted small" }, `${last.info.cells.toLocaleString("fr-CA")} cubes, ${r.dofs.toLocaleString("fr-CA")} inconnues, ${r.iterations} itérations (LOBPCG, préconditionné par multigrille), ${fmt(r.ms / 1000, 2)} s. Comme en statique, un maillage grossier rend la pièce un peu trop raide : les fréquences baissent quand on affine, surtout celles des modes hauts.`),
    el("div", { class: "form-actions" }, btn("Ajouter au rapport", () => o.keep(), { small: true, icon: "plus" }))));
  const mine = o.runs.filter((x) => x.kind === "modal");
  if (mine.length > 1) body.append(el("div", { class: "side-section" }, el("h3", null, "Les essais modaux de cette séance"),
    table(["", "Cas", "Cubes", "f₁", "f₂", ""], mine.map((x) => [el("b", null, `${x.n}${x === last ? " ◂" : ""}`), x.case ? x.case.ids : "—", x.info.cells.toLocaleString("fr-CA"), x.result.modes[0] ? hz(x.result.modes[0].f) : "—", x.result.modes[1] ? hz(x.result.modes[1].f) : "—", x.skins && x !== last ? btn("Voir", () => o.pick(x), { small: true, icon: "eye" }) : ""])),
    el("p", { class: "muted small" }, "Une fréquence qui ne bouge plus quand on affine le maillage est une fréquence sur laquelle on peut s'appuyer.")));
}

/** What the report keeps of a modal run. */
export const modalKept = (last) => ({ modes: last.result.modes.map((m) => ({ n: m.n, f: Math.round(m.f * 1e4) / 1e4, part: m.part.map((p) => Math.round(p * 1e4) / 1e4) })), mass: last.result.mass });
