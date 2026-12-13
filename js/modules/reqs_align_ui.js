/* DynamiteOrbit.ai — the window « Aligner avec Orbit » of the Exigences pages (JP, 28 novembre 2026 : « les requis complets de DynamiteAgile ne sont
   pas encore gelés, on peut les influencer selon nos findings, et même mettre les requirements d'Orbit (mec, HW, SW) directement à côté des requis
   initiaux du client, et s'assurer qu'ils s'alignent ASAP »). Two groups, each item a card with its colour and its pictogram :
   - « Changer une exigence du client » : what the bench and the design propose — the text of today, the text proposed (editable), why ;
     « Appliquer » (one undoable step) or « Écarter » (not proposed again) ;
   - « Exigences d'Orbit », by discipline (M · E · L, the colours of the disciplines) : each with the requirements of the customer it derives
     from, or « sans exigence du client » ; « Ajouter » puts it in the list (one undoable step), « Tout ajouter » the whole discipline.
   Nothing changes without a click ; « Vers DynamiteAgile (.csv) » sends the whole list back, Orbit's lines included. core/req_align.js.
   What it follows : a change request on a requirement (the old text, the new, the reason) and the derived requirements of systems engineering,
   traced to their parents (ISO/IEC/IEEE 29148). */

import { autoNote } from "../core/memory_auto.js";
import { el, btn, icon, modal, toast } from "../core/dom.js";
import { store } from "../core/store.js";
import { DISCIPLINES } from "../core/reqs.js";
import { alignState, applyProposal, dismissProposal, addOrbit } from "../core/req_align.js";

const KIND = { design: { fr: "Conception", color: "#2563eb", icon: "part" }, conflict: { fr: "Deux exigences en désaccord", color: "#dc2626", icon: "warning" }, impossible: { fr: "Impossible à tenir", color: "#ea580c", icon: "ruler" } };
const FIELD = { statement: "Énoncé", acceptance_criteria: "Critère d'acceptation" };

/** The button of the left pane : how many things wait. design() : the software (its module). */
export function alignButton(design) {
  const R = store.project && store.project.reqs, S = R ? alignState(R, design()) : { todo: 0 };
  const b = btn(`Aligner avec Orbit${S.todo ? ` (${S.todo})` : ""}`, () => openAlign(design), { small: true, primary: !!S.todo, icon: "link", tip: "Les exigences de DynamiteAgile ne sont pas gelées : ce que le banc et la conception ont appris, et les exigences d'Orbit à mettre à côté de celles du client" });
  b.setAttribute("data-rq-align", String(S.todo)); return b;
}

/** Opens the window. */
export function openAlign(design) {
  const body = el("div", { class: "rqa", "data-rq-align-window": "" }), commit = (label, fn) => store.commit(`Exigences : ${label}`, (p) => { p.reqs = fn(p.reqs); });
  function draw() {
    const R = store.project && store.project.reqs; if (!R) { body.replaceChildren(el("p", null, "Aucune liste d'exigences.")); return; }
    const S = alignState(R, design());
    const props = S.proposals.map((p) => { const K = KIND[p.kind] || KIND.design, ta = el("textarea", { rows: 3, "aria-label": `Le texte proposé pour ${p.key}`, "data-rqa-text": p.id }, p.to || p.from);
      return el("article", { class: "rqa-card", style: `--c:${K.color}`, "data-rqa-proposal": p.id },
        el("header", null, el("span", { class: "rqa-kind" }, icon(K.icon), K.fr), el("b", null, p.title)),
        el("p", { class: "small" }, p.why),
        el("div", { class: "rqa-two" }, el("div", null, el("small", null, `${FIELD[p.field] || p.field} aujourd'hui`), el("p", { class: "rqa-was" }, p.from)),
          el("div", null, el("small", null, p.to ? "Proposé — vous pouvez le changer" : "À écrire : l'outil dit le désaccord, pas le texte"), ta)),
        el("div", { class: "form-actions" }, el("span", { class: "grow" }),
          btn("Écarter", () => store.commit(`Exigences : ${p.key} — proposition d'Orbit écartée`, (x) => { x.reqs = dismissProposal(x.reqs, p.id); autoNote(x, { type: "align-drop", key: p.key, title: p.title, why: p.why }); }), { small: true, tip: "Ne plus la proposer" }),
          (() => { const b = btn("Appliquer", () => { const t = ta.value.trim(); if (!t || t === p.from) { toast("Le texte n'a pas changé.", "info"); return; } store.commit(`Exigences : ${p.key} changée (Orbit : ${p.title})`, (x) => { x.reqs = applyProposal(x.reqs, p, t); autoNote(x, { type: "align", key: p.key, title: p.title, why: p.why, from: p.from, to: t }); }); toast(`${p.key} changée : elle repartira vers DynamiteAgile avec son nouveau texte.`, "success", 5000); }, { small: true, primary: true, icon: "check", tip: "Une étape annulable ; « last_change » et « rationale » disent pourquoi" }); b.dataset.rqaApply = p.id; return b; })())); });
    const groups = DISCIPLINES.map((D) => { const list = S.candidates.filter((c) => c.disc[0] === D.id); if (!list.length) return null; const wait = list.filter((c) => !c.inList);
      return el("section", { class: "rqa-group", style: `--c:${D.color}`, "data-rqa-disc": D.id },
        el("h4", null, icon(D.icon), ` ${D.fr}`, el("small", null, `${list.length - wait.length} dans la liste · ${wait.length} proposée${wait.length > 1 ? "s" : ""}`),
          wait.length > 1 ? (() => { const b = btn(`Tout ajouter (${wait.length})`, () => commit(`${wait.length} exigences d'Orbit ajoutées (${D.fr})`, (x) => addOrbit(x, wait)), { small: true, icon: "plus" }); b.dataset.rqaAll = D.id; return b; })() : null),
        el("div", { class: "rqa-cands" }, list.map((c) => el("article", { class: `rqa-cand${c.inList ? " in" : ""}${c.orphan ? " orphan" : ""}`, "data-rqa-cand": c.from },
          el("header", null, el("b", null, c.title), c.disc.length > 1 ? el("small", null, c.disc.map((x) => DISCIPLINES.find((d) => d.id === x).short).join(" · ")) : null),
          el("p", null, c.statement),
          el("div", { class: "rqa-parents" }, c.parents.length ? [el("small", null, "Dérivée de "), ...c.parents.map((k) => el("span", { class: "rqa-key" }, k))] : el("span", { class: "rqa-orphan", title: "Aucune exigence du client ne demande ce bloc : la rattacher, ou la demander au client" }, icon("warning"), " sans exigence du client")),
          el("small", { class: "muted" }, c.why),
          c.inList ? el("span", { class: "rqa-done" }, icon("check"), " dans la liste") : (() => { const b = btn("Ajouter", () => commit(`exigence d'Orbit ajoutée : ${c.title}`, (x) => addOrbit(x, [c])), { small: true, icon: "plus", tip: "Une ligne de DynamiteAgile, à côté de celles du client : brouillon, dérivée de ses parents" }); b.dataset.rqaAdd = c.from; return b; })()))));
    }).filter(Boolean);
    body.replaceChildren(
      el("p", { class: "small" }, "Les exigences de DynamiteAgile ne sont pas gelées : ce que le banc et la conception ont appris s'y écrit maintenant. Rien ne change sans votre clic ; « Vers DynamiteAgile (.csv) » renvoie toute la liste, les exigences d'Orbit comprises (sans clé : DynamiteAgile leur en donne une)."),
      el("section", { class: "rqa-block", style: "--c:#dc2626" }, el("h3", null, icon("edit"), ` Changer une exigence du client`, el("small", null, String(S.proposals.length))),
        props.length ? el("div", { class: "rqa-props" }, props) : el("p", { class: "muted small" }, "Rien à proposer : les constats du banc et la conception s'accordent avec les exigences du client.")),
      el("section", { class: "rqa-block", style: "--c:#7c3aed" }, el("h3", null, icon("link"), ` Exigences d'Orbit, à côté de celles du client`, el("small", null, `${S.inList.length} dans la liste · ${S.waiting.length} proposées`)),
        el("p", { class: "small muted" }, "Chacune dérive d'exigences du client (« derived_from ») : celles du logiciel viennent de ses blocs, qui lisent la même grandeur à la même valeur ; les autres des décisions de conception. Un bloc sans exigence du client se voit : à rattacher, ou à demander au client."),
        ...groups));
  }
  const off = store.on("change", () => draw());
  draw();
  return modal("Aligner avec Orbit", [body], { wide: true, onClose: () => off() });
}
