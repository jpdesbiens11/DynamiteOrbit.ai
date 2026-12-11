/* DynamiteOrbit.ai — Simulation : the coolant network (v0.352.0 ; JP, 7 décembre 2026 : « du fluidique simple (ex. tuyau de cooling
   rectangulaire avec flow d'eau unidirectionnel comme un waterjacket) pour jauger des pertes de charge en PSI (kPa) » ; par menu : « Réseau
   1D + couplage »). Left : the liquid, its flow, the heat it takes, and the passages one after the other — each On / Off, copied (born
   Off), removed. Right : the pressure drop in kPa and psi first, then each passage (velocity, Re, regime, friction, minor losses, h), the
   warming of the liquid, and what the Thermique takes from it : the « Eau du canal » condition puts this h and this temperature on the
   walls of the channel. Nothing is meshed : the network is read at once, as one types. */

import { el, btn, badge, table, icon, fmt, onOff, download } from "../core/dom.js";
import { solveNet, LIQUIDS, MINOR_K, PSI } from "../analysis/fea/hydro.js";
import { ccxNetDeck } from "../analysis/fea/deck_net.js";

const fr = (v, d = 2) => fmt(v, d);
const numIn = (value, set, label, step = "any") => el("input", { type: "number", value, step, "aria-label": label, style: { width: "5.2rem" }, onChange: (e) => { const x = parseFloat(e.target.value); if (Number.isFinite(x)) set(x); } });
const row = (label, ...kids) => el("div", { class: "bc-row" }, el("small", { class: "grow" }, label), ...kids);
const REGIME = { laminar: ["laminaire", "ok"], transition: ["transition", "warn"], turbulent: ["turbulent", "neutral"] };

/** The left panel of a fluid case : [sections]. o : { st, changed } */
export function fluidSections(o) {
  const { st } = o, net = st.net, ch = () => o.changed();
  const liquid = el("select", { "aria-label": "Liquide", onChange: (e) => { net.fluid = e.target.value; ch(); } }, LIQUIDS.map((f) => el("option", { value: f.id, selected: f.id === net.fluid, title: f.fr }, f.label)));
  const head = el("div", { class: "side-section", "data-net": "", "data-fold-note": `${net.Q} L/min` }, el("h3", null, "Le liquide et son débit"),
    row("Liquide", liquid), row("Température d'entrée (°C)", numIn(net.T, (v) => { net.T = v; ch(); }, "Température d'entrée")),
    row("Débit Q (L/min)", numIn(net.Q, (v) => { net.Q = v; ch(); }, "Débit")),
    row("Chaleur prise par le liquide (W)", numIn(net.P, (v) => { net.P = Math.max(0, v); ch(); }, "Chaleur prise")),
    el("p", { class: "muted small" }, "Les propriétés du liquide sont prises à sa température moyenne : l'entrée plus la moitié de son échauffement P / (ṁ cp). La chaleur prise est celle que vos sources donnent au canal — en Thermique, la puissance de la pièce."));
  const segs = el("div", { class: "side-section", "data-net-segs": "" }, el("h3", null, "Les passages, de l'entrée à la sortie"));
  net.segs.forEach((s, i) => {
    const on = !s.off, set = (k) => (v) => { s[k] = v; ch(); };
    const card = el("div", { class: "bc-edit" + (on ? "" : " is-off"), "data-seg": s.id, style: { borderColor: "#0891b2", marginBottom: ".5rem" } },
      el("div", { class: "bc-row" }, onOff(on, (v) => { if (v) delete s.off; else s.off = true; ch(); }, s.id), el("b", null, s.id),
        el("input", { type: "text", value: s.name || "", "aria-label": `Nom de ${s.id}`, class: "grow", onChange: (e) => { s.name = e.target.value; ch(); } }),
        btn("", () => { const c = JSON.parse(JSON.stringify(s)); c.id = nextId(net); c.off = true; net.segs.splice(i + 1, 0, c); ch(); }, { small: true, icon: "copy", tip: `Copier ${s.id} — la copie naît à Off` }),
        btn("", () => { net.segs.splice(i, 1); ch(); }, { small: true, icon: "trash", tip: `Retirer ${s.id}` })),
      row("Section", el("select", { "aria-label": "Section", onChange: (e) => { s.shape = e.target.value; if (s.shape === "round" && !(s.d > 0)) s.d = 8; if (s.shape !== "round" && !(s.a > 0)) { s.a = 10; s.b = 4; } ch(); } },
        el("option", { value: "rect", selected: s.shape !== "round" }, "Rectangulaire a × b"), el("option", { value: "round", selected: s.shape === "round" }, "Ronde Ø d"))),
      s.shape === "round" ? row("Diamètre d (mm)", numIn(s.d, set("d"), "Diamètre")) : row("Côtés a × b (mm)", numIn(s.a, set("a"), "Côté a"), numIn(s.b, set("b"), "Côté b")),
      row("Longueur L (mm)", numIn(s.L, set("L"), "Longueur")), row("Rugosité ε (µm, 0 : lisse)", numIn(s.eps, set("eps"), "Rugosité")),
      row("Pertes singulières Σ K", numIn(s.K, set("K"), "Somme des K")), row("Passages côte à côte", numIn(s.n || 1, (v) => { s.n = Math.max(1, Math.round(v)); ch(); }, "Passages côte à côte", 1)),
      el("label", { class: "check" }, el("input", { type: "checkbox", checked: s.heated !== false, onChange: (e) => { s.heated = e.target.checked; ch(); } }), "Ses parois prennent la chaleur (h pour la Thermique)"));
    segs.append(card);
  });
  segs.append(el("div", { class: "form-actions" }, btn("Ajouter un passage", () => { net.segs.push({ id: nextId(net), name: "", shape: "rect", a: 10, b: 4, L: 100, eps: 1.5, K: 0, n: 1, heated: true }); ch(); }, { small: true, icon: "plus" })),
    el("details", null, el("summary", { class: "small" }, "Valeurs d'usage de K (pertes singulières)"),
      table(["", "K"], MINOR_K.map((k) => [el("span", { "data-tip": k.fr }, k.label), String(k.K).replace(".", ",")])),
      el("p", { class: "muted small" }, "Valeurs d'usage, écrites de mémoire des tables courantes, non relues : la fiche du raccord fait foi. Additionnez celles d'un passage (entrée 0,5 + sortie 1,0 = 1,5).")));
  return [head, segs];
}
const nextId = (net) => { let k = net.segs.length + 1; while (net.segs.some((s) => s.id === `C${k}`)) k++; return `C${k}`; };

/** The right panel of a fluid case. o : { st, name, bench (a section, or null), extra: [sections] } */
export function fluidPanel(body, o) {
  const r = solveNet(o.st.net);
  if (!r.ok) { body.append(el("div", { class: "side-section" }, el("h3", null, "Le réseau"), el("p", { class: "atelier-hint warn" }, icon("warning"), ` À entrer : ${r.issues.join(" ; ")}.`)), ...(o.bench ? [o.bench] : []), ...(o.extra || [])); return; }
  const head = el("div", { class: "side-section", "data-net-result": "", "data-fold-note": `${fr(r.kPa, 3)} kPa` }, el("h3", null, "Perte de charge du réseau"),
    el("div", { class: "kpis" }, el("div", { class: "kpi", "data-kpi": "kPa" }, el("b", null, `${fr(r.kPa, r.kPa >= 10 ? 2 : 3)} kPa`), el("span", null, "Entrée → sortie")),
      el("div", { class: "kpi", "data-kpi": "psi" }, el("b", null, `${fr(r.psi, r.psi >= 10 ? 2 : 3)} psi`), el("span", null, "La même, en psi")),
      el("div", { class: "kpi" }, el("b", null, `${fr(r.power, r.power >= 1 ? 2 : 4)} W`), el("span", null, "Puissance de pompage Δp Q"))),
    el("p", { class: "small" }, `${r.F.name} à ${fr(r.Tm, 1)} °C de moyenne : ρ = ${fr(r.F.rho, 1)} kg/m³, μ = ${fr(r.F.mu * 1e3, 4)} mPa·s, Pr = ${fr(r.F.Pr, 2)} ; ṁ = ${fr(r.m * 1000, 2)} g/s.`),
    ...r.warnings.map((w) => el("p", { class: "atelier-hint warn" }, icon("warning"), " ", w)));
  body.append(head, ...(o.bench ? [o.bench] : []));
  body.append(el("div", { class: "side-section", "data-net-rows": "" }, el("h3", null, "Passage par passage"),
    table(["", "v (m/s)", "Re", "Régime", "Frottement (Pa)", "Σ K (Pa)", "h (W/m²·K)"], r.rows.map((x) => [el("b", null, x.id), fr(x.v, 3), fmt(x.Re, 0), badge(REGIME[x.regime][0], REGIME[x.regime][1]), fr(x.dpF, 1), fr(x.dpK, 1), fmt(x.h, 0)])),
    el("p", { class: "muted small" }, "Frottement : Δp = f (L / Dh) ρ v² / 2, f de Darcy — laminaire (Re ≤ 2 300) par f Re de Shah & London pour un rectangle, 64 pour un rond ; turbulent (Re ≥ 4 000) par Colebrook sur le diamètre hydraulique Dh = 4 A / P ; entre les deux, une droite de l'un à l'autre, incertaine. Pertes singulières : K ρ v² / 2. h = Nu k / Dh : Shah & London (flux de chaleur constant, H1) en laminaire, Gnielinski en turbulent.")));
  body.append(el("div", { class: "side-section", "data-net-heat": "" }, el("h3", null, "Ce que la Thermique en prend"),
    el("p", { class: "small" }, `Le liquide entre à ${fr(r.Tin, 1)} °C et sort à ${fr(r.Tout, 2)} °C (+${fr(r.dT, 2)} K pour ${fr(o.st.net.P, 0)} W). Sur les parois chauffées (${fr(r.wall * 1e6, 0)} mm²) : h = ${fmt(r.h, 0)} W/m²·K à ${fr(r.Tm, 2)} °C${r.Twall ? ` ; la chaleur répartie également, la paroi serait vers ${fr(r.Twall, 1)} °C` : ""}.`),
    el("p", { class: "muted small" }, "Le couplage : passez la Physique en « Thermique », ajoutez « Eau du canal » dans les conditions et cliquez les parois du canal — ce h et cette température y sont posés, et l'air de « Toutes les faces exposées » ne les touche plus. Un seul h et une seule température pour tout le canal : l'échauffement le long du canal n'est pas suivi.")));
  const deck = ccxNetDeck(o.st.net, o.name);
  body.append(el("div", { class: "side-section", "data-fold-note": "CalculiX" }, el("h3", null, "Code pour un autre logiciel"),
    el("p", { class: "small" }, "Le réseau en éléments de fluide de CalculiX (PIPE WHITE-COLEBROOK, son facteur de forme φ = f Re / 64) : le frottement d'Orbit y est imposé, CalculiX rend le débit massique, à comparer à celui-ci. Les pertes singulières s'ajoutent à la main."),
    el("div", { class: "form-actions" }, btn("Enregistrer (.inp)", () => download(`${o.name || "reseau"}_reseau.inp`, deck, "text/plain"), { primary: true, icon: "download", tip: "Le réseau pour CalculiX (ccx), en SI" }))), ...(o.extra || []));
}

export { PSI };
