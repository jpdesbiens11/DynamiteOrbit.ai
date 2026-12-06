/* DynamiteOrbit.ai — Produit › Programme › Cadre : the program charter of the product, beside the ICD (the step (2) of « Orchestrer un produit
   complet », JP, 6 décembre 2026). Route : #/program, #/program/PRG-004. The usage followed : a program charter (target cost, volumes, processes
   and suppliers, standards, schedule) and the technical budgets of systems engineering (mass, cost, power, thermal — held at the product, shared
   by the work packages, their margin tracked).
   The three places of every studio. Left, what one writes : the document, a line added by its nature, the freeze, the example ; the guide.
   Centre, what one looks at : the budgets as gauges — the limit, what the work packages take, what the product measures (the mass read from the
   kernel, the cost of the components of the boards) —, then the lines grouped by nature. Right, what one sets : the line chosen and the frozen
   revisions. Each change is one undoable step ; a frozen revision never changes. Pure logic : core/program.js. */

import { el, clear, btn, field, toast, badge, icon, onOff, promptBox } from "../core/dom.js";
import { store } from "../core/store.js";
import { registerModule, setGuide, setStatus } from "../core/app.js";
import { guideBox } from "../core/guide.js";
import { busyVeil } from "../core/busy.js";
import { kernel } from "../cad/client.js";
import { scopeOf } from "../core/lca.js";
import { PROGRAM_KINDS, PROGRAM_STATES, MARGIN_STATES, programOf, programState, programLinks, programGuide, programMargins, productMass, productCost,
  addProgramRow, setProgramRow, copyProgramRow, removeProgramRow, freezeProgram, fmt } from "../core/program.js";
import { asExample, examplesIn, dropExample } from "../core/examples.js";
import { roverProgram } from "../demo/demo_rover_program.js";
import { programTabs } from "./program_tabs.js";
import { allocated } from "../core/lots.js";

const memo = { sel: null, mass: null };      // the mass read from the kernel stays for the visit : it is read again on demand
const opt = (v, label, on) => el("option", { value: v, selected: on }, label);
/** What the screens hand to the margins : the mass read (when it was), the cost of the boards (when prices are known). Exported : core/lots.js reads it. */
export function measuredOf(project) {
  const c = productCost(project), out = {};
  if (memo.mass) out.mass = { value: memo.mass.kg, how: `lue du noyau (${memo.mass.scope || "le produit"})${memo.mass.missing.length ? ` — sans ${memo.mass.missing.length} pièce${memo.mass.missing.length > 1 ? "s" : ""} sans masse` : ""}` };
  if (c.cost > 0) out.cost = { value: c.cost, how: `composants des cartes, prix indicatifs de leur bibliothèque${c.unpriced ? ` — ${c.unpriced} sans prix` : ""} ; la mécanique n'est pas comptée` };
  return out;
}
export const marginsOf = (project) => programMargins(project, { measured: measuredOf(project), allocated: allocated(project) });      // what the work packages take (core/lots.js)

function render(main, args) {
  clear(main);
  const left = el("aside", { class: "side" }), view = el("div", { class: "page icd-page program-page" }), right = el("aside", { class: "side right" });
  const vp = el("div", { class: "viewport icd-view" }, view); main.append(el("div", { class: "studio" }, left, vp, right));
  const veil = busyVeil(vp, "view-busy"); let alive = true;
  if (args[0]) memo.sel = args[0];
  const commit = (label, fn) => store.commit(`Programme : ${label}`, fn);
  const pick = (id) => { memo.sel = id; try { history.replaceState(null, "", `#/program${id ? `/${encodeURIComponent(id)}` : ""}`); } catch (e) { /* no history */ } draw(); };

  async function readMass() {
    const p = store.project; if (!p) return; const sc = scopeOf(p), ids = [...sc.counts.keys()], list = (p.parts || []).filter((x) => ids.includes(x.id) && !(x.library && Array.isArray(x.library.mass))), masses = {};
    let stop = false; const cancel = () => { stop = true; kernel.cancel(); veil.set("Lecture de la masse annulée.", { stopped: true, retry: readMass }); };
    try {
      for (const [i, x] of list.entries()) { if (stop || !alive) return; veil.set(`Masse ${i + 1} / ${list.length} : ${x.id}`, { done: i, total: list.length, cancel }); const b = await kernel.build(x); if (b && b.mass > 0) masses[x.id] = b.mass; }
      memo.mass = productMass(p, masses); veil.set(""); setStatus(`Masse du produit : ${fmt(memo.mass.kg)} kg`, "done"); draw();
    } catch (e) { if (e && e.cancelled) return; veil.set(""); toast(`Masse : ${e.message}`, "error"); }
  }
  function drawLeft(p) {
    clear(left);
    const I = programOf(p), S = programState(p), ex = examplesIn(p).find((x) => x.kind === "program");
    left.append(el("div", { class: "side-head" }, el("h2", null, "Programme")),
      el("div", { class: "side-actions" }, el("div", { class: "side-actions-row" },
        btn(S.state === "frozen" ? `Gelé — rév. ${S.rev}` : `Geler la révision ${I.rev}`, async () => {
          const by = await promptBox(`Geler la révision ${I.rev} du cadre`, "Votre nom", "", "Le gel fige chaque ligne sous cette lettre ; le prochain changement ira dans la révision suivante."); if (!by) return;
          let r = null; commit(`révision ${I.rev} gelée`, (x) => { r = freezeProgram(x, { by }); }); toast(r && r.ok ? `Cadre gelé en révision ${r.rev}.` : (r && r.why) || "Rien n'a été gelé.", r && r.ok ? "success" : "warn", 7000);
        }, { primary: S.state !== "frozen" && !!I.rows.length, icon: "lock", cls: "program-freeze", disabled: !I.rows.length || S.state === "frozen" }),
        !I.rows.length ? btn("Exemple : le Rover", () => commit("exemple du Rover", (x) => { x.program = asExample(roverProgram(), "roverProgram"); }), { icon: "sparkle", cls: "program-example", tip: "Un cadre fictif : le Rover d'un cours — à retirer quand le vrai arrive" }) : null,
        ex ? btn("Retirer l'exemple", () => commit("exemple retiré", (x) => dropExample(x, "program", "program")), { icon: "trash", small: true }) : null)));
    const body = el("div", { class: "side-scroll" }); left.append(body);
    body.append(el("div", { class: "side-section", "data-fold-note": I.title ? "nommé" : "à nommer" }, el("h3", null, "Le document"),
      field("Titre", el("input", { type: "text", value: I.title || "", placeholder: "Produit — cadre de programme", "data-program-title": "", onChange: (e) => commit("titre", (x) => { const J = (x.program = x.program || { rows: [], revisions: [], rev: "A" }); J.title = e.target.value.trim(); }) })),
      el("p", { class: "muted small" }, "Le cadre dit ce dont le produit part : ce qu'il doit coûter, combien on en fait, avec quels procédés, sous quelles normes, pour quand — et les budgets de masse, de coût, de puissance et de chaleur que les lots se partagent. À côté de l'ICD, qui dit l'interface avec l'OEM.")));
    body.append(el("div", { class: "side-section", "data-fold-note": `${Object.keys(PROGRAM_KINDS).length} natures` }, el("h3", null, "Ajouter une ligne"),
      el("div", { class: "icd-kinds" }, Object.entries(PROGRAM_KINDS).map(([k, K]) => el("button", { type: "button", class: "icd-kind", style: { "--k": K.color }, "data-program-add": k, "data-tip": K.hint, onClick: () => { let r = null; commit(`ligne ${K.label}`, (x) => { r = addProgramRow(x, { kind: k }); }); if (r) pick(r.id); } }, icon(K.icon), el("b", null, K.label), el("small", null, K.fr))))));
    const g = programGuide(p, { margins: marginsOf(p) }); body.append(el("div", { class: "side-section", "data-fold-note": g.length ? `${g.length}` : "rien" }, el("h3", null, "À régler — le guide"), guideBox(g)));
  }
  function gauge(m) {
    const T = MARGIN_STATES[m.state], pct = (v) => (m.limit > 0 && v !== null ? Math.max(0, Math.min(100, (v / m.limit) * 100)) : 0);
    return el("div", { class: `program-gauge ${m.state}`, style: { "--k": m.color }, "data-program-budget": m.id, onClick: () => m.row && pick(m.row) },
      el("div", { class: "program-gauge-head" }, icon(m.icon), el("b", null, ` ${m.label}`), badge(T.fr, T.tone)),
      el("div", { class: "program-bar", role: "img", "aria-label": `${m.fr} : budget ${fmt(m.limit)} ${m.unit}, lots ${fmt(m.allocated)}, mesuré ${fmt(m.measured)}` },
        el("span", { class: "alloc", style: { width: `${pct(m.allocated)}%` } }), m.measured !== null ? el("span", { class: "meas", style: { left: `${pct(m.measured)}%` } }) : null),
      el("p", { class: "small" }, m.limit === null ? "Aucun budget : ajoutez une ligne « " + m.fr + " » avec sa limite." : `Budget ${fmt(m.limit)} ${m.unit} · lots ${fmt(m.allocated)} · mesuré ${fmt(m.measured)}${m.margin !== null ? ` · marge ${fmt(m.margin)} ${m.unit}` : ""}`),
      el("p", { class: "muted small" }, m.how));
  }
  function line(p, r, S) {
    const K = PROGRAM_KINDS[r.kind] || PROGRAM_KINDS.cost, L = programLinks(p, r), changed = S.changed.includes(r.id) && S.last;
    return el("li", { class: `icd-row${r.off ? " off" : ""}${memo.sel === r.id ? " on" : ""}`, style: { "--k": K.color }, "data-program-row": r.id, onClick: () => pick(r.id) },
      el("div", { class: "icd-line" }, onOff(!r.off, (on) => commit(`${r.id} ${on ? "On" : "Off"}`, (x) => setProgramRow(x, r.id, { off: !on })), r.id), el("b", null, r.id), el("span", null, ` ${r.title}`),
        r.sure ? badge("confirmée", "ok") : badge("exemple", "warn"), changed ? badge(`changée depuis ${S.last.rev}`, "warn") : null),
      el("p", { class: "icd-value" }, el("b", null, `${Number.isFinite(r.limit) ? `≤ ${fmt(r.limit)} ${r.unit || ""} ` : ""}${r.value || (Number.isFinite(r.limit) ? "" : "—")}${!Number.isFinite(r.limit) && r.unit ? ` ${r.unit}` : ""}`), el("span", { class: "muted small" }, ` · ${r.source || "source à dire"}`)),
      L.length ? el("p", { class: "icd-links" }, L.map((l) => el("span", { class: `chip ${l.ok ? "ok" : "bad"}`, "data-tip": l.text }, `${l.ok ? "" : "✗ "}${l.key}`))) : null);
  }
  function drawView(p) {
    clear(view);
    const I = programOf(p), S = programState(p);
    view.append(programTabs("program"), el("div", { class: "page-head" }, el("h1", null, I.title || "Cadre de programme"), el("p", { class: "muted" }, badge(`Rév. ${S.rev} — ${PROGRAM_STATES[S.state].fr}`, PROGRAM_STATES[S.state].tone), ` · ${I.rows.length} ligne${I.rows.length > 1 ? "s" : ""}`)));
    if (!I.rows.length) { view.append(el("p", { class: "muted" }, "Aucune ligne : ajoutez-en par nature dans le volet de gauche, ou chargez l'exemple du Rover.")); return; }
    view.append(el("section", { class: "program-budgets" }, el("h3", null, icon("param"), " Budgets et marges ",
      btn(memo.mass ? "Relire la masse du produit" : "Lire la masse du produit", readMass, { small: true, icon: "part", cls: "program-mass", tip: "Construit les pièces de l'assemblage du produit dans le noyau et en somme la masse — celle que la DFE lit" })),
      el("div", { class: "program-gauges" }, marginsOf(p).map(gauge))));
    for (const [k, K] of Object.entries(PROGRAM_KINDS)) {
      const rows = I.rows.filter((r) => r.kind === k); if (!rows.length) continue;
      view.append(el("section", { class: "icd-group", style: { "--k": K.color }, "data-program-kind": k }, el("h3", null, icon(K.icon), ` ${K.label} `, el("small", { class: "muted" }, `${K.fr} · ${rows.length}`)), el("ul", { class: "icd-rows" }, rows.map((r) => line(p, r, S)))));
    }
  }
  function drawRight(p) {
    clear(right);
    const I = programOf(p), r = I.rows.find((x) => x.id === memo.sel);
    right.append(el("div", { class: "side-head" }, el("h2", null, r ? `${r.id} · ${(PROGRAM_KINDS[r.kind] || {}).label || r.kind}` : "Une ligne")));
    const body = el("div", { class: "side-scroll" }); right.append(body);
    if (!r) body.append(el("p", { class: "muted small" }, "Choisissez une ligne ou un budget au centre : ses mots, sa limite, sa source et sa confirmation se règlent ici."));
    else {
      const K = PROGRAM_KINDS[r.kind] || {}, set = (label, patch) => commit(`${r.id} ${label}`, (x) => setProgramRow(x, r.id, patch));
      const txt = (k, label, ph = "") => field(label, el("input", { type: "text", value: r[k] ?? "", placeholder: ph, [`data-program-${k}`]: r.id, onChange: (e) => set(label.toLowerCase(), { [k]: e.target.value }) }));
      body.append(el("div", { class: "side-section" }, el("h3", null, "La valeur"),
        field("Nature", el("select", { onChange: (e) => set("nature", { kind: e.target.value }) }, Object.entries(PROGRAM_KINDS).map(([k, X]) => opt(k, `${X.label} — ${X.fr}`, k === r.kind)))),
        txt("title", "Titre"), txt("value", K.budget ? "Ce que le budget couvre" : "Valeur", K.budget ? "Batterie comprise" : "12 par session"),
        K.budget ? field(`Limite (${r.unit || K.unit})`, el("input", { type: "number", step: "any", value: Number.isFinite(r.limit) ? r.limit : "", "data-program-limit": r.id, onChange: (e) => set("limite", { limit: e.target.value }) })) : null,
        txt("unit", "Unité", K.unit || ""), txt("source", "Source", "l'OEM, le plan d'affaires, une norme — révision, page"), txt("note", "Note"),
        field("Exigences (clés)", el("input", { type: "text", value: (r.reqs || []).join(", "), placeholder: "DEMO2-36", "data-program-reqs": r.id, onChange: (e) => set("exigences", { reqs: e.target.value.split(/[,;\s]+/).filter(Boolean) }) })),
        el("div", { class: "icd-sure" }, onOff(!!r.sure, (on) => set(on ? "confirmée" : "remise en exemple", { sure: on }), "Confirmée", "Une personne confirme la valeur — une réponse d'IA ne la confirme jamais"), el("span", { class: "small" }, r.sure ? " Confirmée" : " Exemple : à confirmer")),
        el("ul", { class: "icd-checks small" }, programLinks(p, r).map((l) => el("li", { class: l.ok ? "ok" : "bad" }, icon(l.ok ? "check" : "warning"), ` ${l.text}`)))),
        el("div", { class: "form-actions" }, btn("Copier", () => { let c = null; commit(`${r.id} copiée`, (x) => { c = copyProgramRow(x, r.id); }); if (c) pick(c.id); }, { small: true, icon: "copy", tip: "La copie naît à Off" }),
          btn("Retirer", () => { commit(`${r.id} retirée`, (x) => removeProgramRow(x, r.id)); pick(null); }, { small: true, icon: "trash" })));
    }
    const R = I.revisions;
    body.append(el("div", { class: "side-section", "data-fold-note": R.length ? `${R.length} gelée${R.length > 1 ? "s" : ""}` : "aucune" }, el("h3", null, "Révisions gelées"),
      R.length ? el("ul", { class: "small" }, [...R].reverse().map((v) => el("li", null, badge(`Rév. ${v.rev}`, "ok"), ` ${String(v.at).slice(0, 10)} · ${v.by} · ${v.rows.length} lignes${v.note ? ` — ${v.note}` : ""}`))) : el("p", { class: "muted small" }, "Aucune : la première se gèle quand chaque ligne est confirmée.")));
  }
  function draw() {
    const p = store.project;
    if (!p) { clear(left); clear(right); clear(view); view.append(el("p", null, "Ouvrez un projet : son cadre de programme s'affiche ici.")); setGuide([]); return; }
    drawLeft(p); drawView(p); drawRight(p);
    setGuide(programGuide(p, { margins: marginsOf(p) }).map((x) => ({ ...x, go: x.id ? () => pick(x.id) : null })));
  }
  const off = store.on("change", () => draw());
  draw();
  return () => { alive = false; off(); veil.dispose(); };
}

registerModule({ key: "program", label: "Programme", icon: "flag", tip: "Le cadre de programme : coût cible, volumes, procédés et fournisseurs, normes, délai, et les budgets que les lots se partagent — gelé en révision", render });
