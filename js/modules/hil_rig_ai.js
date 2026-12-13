/* DynamiteOrbit.ai — Électronique 7, the « IA » button of the HIL rig (core/stairs.js aiTargetOf : « hil:rig ») : the rig and its settings handed to
   an assistant (pcba/hil_ai.js), its answer brought back, each change previewed with its On / Off, applied in one undoable step at the journal of
   the AI answers (core/ai_door.js). The boards, the table, the missions and the records are never changed by an answer. */

import { el, btn, toast, download, copyText, modal, onOff } from "../core/dom.js";
import { store } from "../core/store.js";
import { snapshotLists, journalChange } from "../core/ai_door.js";
import { rigOf } from "../pcba/hil_rig.js";
import { loadSkills } from "../skills/catalog.js";
import { promptSkillIds } from "../core/skills_prompt.js";
import { hilDoc, hilPrompt, readHilAnswer, hilPlan, applyHilAnswer, HIL_FORMAT } from "../pcba/hil_ai.js";

export function openHilAi() {
  const p = store.project, R = p ? rigOf(p) : null; if (!R || !R.ok) { toast((R && R.why) || "Aucun projet ouvert.", "info", 6000); return null; }
  const ask = el("textarea", { rows: 2, placeholder: "Ce que vous demanderiez à un technicien de banc : « propose les instruments du labo pour chaque channel », « dis ce qui manque pour la cible EVK »…", "data-hil-ask": "" });
  const answer = el("textarea", { rows: 7, placeholder: `Collez ici la réponse de l'assistant (un JSON ${HIL_FORMAT}, ou un texte qui le contient dans un bloc de code)`, "data-hil-answer": "", style: { fontFamily: "var(--mono, monospace)", fontSize: ".78rem" } });
  const file = el("input", { type: "file", accept: ".json,.md,.txt", onChange: async (e) => { const f = e.target.files && e.target.files[0]; if (f) { answer.value = await f.text(); look(); } } });
  const box = el("div", { class: "hil-ai-plan" }), keep = new Map(); let read = null, plan = null;
  function look() {
    box.replaceChildren(); keep.clear(); plan = null; read = readHilAnswer(answer.value); if (!answer.value.trim()) return;
    if (!read.ok) { box.append(el("p", { class: "bad" }, read.problems.join(" "))); return; }
    plan = hilPlan(store.project, rigOf(store.project), read.answer); const go = plan.filter((r) => r.action === "change");
    box.append(...read.problems.map((t) => el("p", { class: "small warn" }, t)), el("p", { class: "small" }, `${go.length} changement(s), ${plan.filter((r) => r.action === "unknown").length} inconnu(s) — écarté(s), ${plan.filter((r) => r.action === "same").length} sans changement.${read.answer.summary ? ` « ${read.answer.summary} »` : ""}`),
      el("div", { class: "table-wrap" }, el("table", { class: "data" }, el("thead", null, el("tr", null, ["", "Ce qui change", "Avant", "Après"].map((h) => el("th", null, h)))),
        el("tbody", null, plan.map((r) => { const can = r.action === "change"; if (can) keep.set(r.key, true);
          return el("tr", { "data-hil-plan": r.key, class: can ? "" : "muted" }, el("td", null, can ? onOff(true, (on, ev) => { keep.set(r.key, on); ev.currentTarget.classList.toggle("on", on); ev.currentTarget.setAttribute("aria-checked", on ? "true" : "false"); }, r.what) : r.action === "unknown" ? "écarté" : "="),
            el("td", null, r.what), el("td", null, r.before), el("td", null, r.after)); })))));
  }
  answer.addEventListener("input", () => { clearTimeout(answer._t); answer._t = setTimeout(look, 250); });
  const books = loadSkills(promptSkillIds("hil", store.project)).catch(() => []);      // the skills the rig follows, house rules first (core/skills_prompt.js)
  const m = modal("IA — le HIL rig", [
    el("p", { class: "muted small" }, "Deux gestes, comme sur chaque écran : donner le rig et la consigne à votre assistant, puis ramener sa réponse. Il peut proposer la cible, les channels à ne pas câbler, une note par channel (l'instrument du labo) et la valeur du shunt — qui revient à confirmer. Les cartes, la table, les missions et les relevés ne changent pas."),
    el("label", { class: "field" }, el("span", { class: "field-label" }, "Ce que je veux"), ask),
    el("div", { class: "form-actions" },
      btn("Rig pour l'IA (.json)", () => { download(`hil_rig_pour_IA.json`, JSON.stringify(hilDoc(store.project, rigOf(store.project)), null, 2), "application/json"); toast("Le rig est téléchargé : donnez-le à votre assistant avec la consigne.", "success", 6000); }, { small: true, primary: true, icon: "download" }),
      btn("Copier la consigne", async () => toast((await copyText(hilPrompt(store.project, rigOf(store.project), ask.value.trim(), { skills: await books }))) ? "Consigne copiée : collez-la dans votre assistant, avec le fichier du rig." : "Copie impossible.", "info", 5000), { small: true, icon: "copy" })),
    el("label", { class: "field" }, el("span", { class: "field-label" }, "La réponse"), answer), file, box,
    el("div", { class: "form-actions" }, btn("Appliquer", () => {
      if (!read || !read.ok || !plan) { toast("Rien à appliquer : collez une réponse lisible.", "info"); return; }
      const said = `HIL rig — ${read.answer.summary || ask.value.trim() || "réponse de l'IA"}`.slice(0, 200);
      store.commit("HIL rig : réponse de l'IA appliquée", (x) => { const before = snapshotLists(x); applyHilAnswer(x, read.answer, plan, (k) => keep.get(k) !== false); journalChange(before, x, { ask: said }); });
      m.close(); toast("Réponse appliquée (Ctrl+Z pour annuler ; le journal des réponses d'IA la défait aussi).", "success", 6000);
    }, { primary: true, icon: "check" }))], { wide: true });
  return m;
}
