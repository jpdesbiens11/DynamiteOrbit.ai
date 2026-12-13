/* DynamiteOrbit.ai — the lesson of an entry, in the card of Produit › Mémoire and in Produit › Expérience : where it is filed (four homes, each its
   pictogram and colour), its domain (the skill), its three sentences — context, what happened, what one does now —, then « Confirmer » (a person :
   her name stays on the lesson), On / Off, a copy (born Off), and what it becomes : a house rule of its skill, the task card of a check of the tool.
   Each change is one undoable step of the store. Pure logic : core/lessons.js. */

import { el, btn, field, toast, icon, onOff, copyText, promptBox } from "../core/dom.js";
import { store } from "../core/store.js";
import { LESSON_TO, LESSON_STATES, proposeLesson, confirmLesson, unconfirmLesson, dropLesson, setLessonOn, copyLesson, checkCard, ruleOf, lessonHint } from "../core/lessons.js";
import { editEntry } from "../core/memory.js";
import { SKILLS, SKILL_GROUPS, skillMeta, loadSkill } from "../skills/catalog.js";
import { addOwn } from "../core/skills.js";

const who = (p) => (p && p.team && p.team.owner) || "";
/** The menu of the domains : the skills, by group. */
function domainSelect(value, onChange) {
  return el("select", { "data-lesson-domain": "", onChange: (e) => onChange(e.target.value) }, el("option", { value: "" }, "— aucun domaine —"),
    SKILL_GROUPS.map((g) => el("optgroup", { label: g.label }, SKILLS.filter((s) => s.group === g.id).map((s) => el("option", { value: s.id, selected: s.id === value }, s.fr)))));
}
/** The four homes of a lesson, as a radio group of chips. */
function homeChips(value, onPick) {
  return el("div", { class: "mem-kinds", role: "radiogroup", "aria-label": "Où se range la leçon" }, Object.entries(LESSON_TO).map(([k, T]) => el("button", { type: "button", role: "radio", "aria-checked": value === k ? "true" : "false",
    class: `mem-kind${value === k ? " on" : ""}`, style: { "--g": T.color }, "data-lesson-to": k, "data-tip": T.tip, onClick: () => onPick(k) }, el("span", { class: "mem-badge sm", style: { "--g": T.color } }, icon(T.icon)), el("span", null, T.short))));
}

/** The section « Leçon » of an entry. */
export function lessonSection(p, e) {
  const commit = (label, fn) => store.commit(`Leçon : ${e.id} — ${label}`, fn), L = e.lesson;
  if (!L) {
    const hint = lessonHint(e, p, "cite");
    return el("div", { class: "side-section", "data-lesson": "", "data-fold-note": "aucune" }, el("h3", null, "Leçon — au-delà de ce projet"),
      el("p", { class: "muted small" }, "Ce que cette entrée apprend vaut-il pour d'autres projets ? Une leçon dit son contexte, ce qui est arrivé et ce qu'on fait maintenant, et où elle se range : une vérification de l'outil, une règle maison, une entrée de bibliothèque, ou ce projet seulement."),
      btn(hint ? "Proposer la leçon (Orbit l'a préparée)" : "En faire une leçon", () => commit("proposée", (x) => proposeLesson(x, e.id, hint || { from: "", context: e.title, happened: e.why || "" })), { small: true, icon: "sparkle", cls: "lesson-make" }));
  }
  const set = (patch, label) => commit(label, (x) => proposeLesson(x, e.id, patch)), T = LESSON_TO[L.to], ok = L.state === "confirmed";
  const text = (k, label, ph) => field(label, el("textarea", { rows: "2", placeholder: ph, "data-lesson-field": k, onChange: (ev) => set({ [k]: ev.target.value }, label.toLowerCase()) }, L[k] || ""));
  const confirm = async () => { const by = (await promptBox("Confirmer la leçon", "Votre nom", who(p), "Une leçon se confirme par une personne : son nom et la date restent sur la leçon. Une réponse d'IA ne confirme jamais.")) || ""; if (by.trim()) commit(`confirmée par ${by.trim()}`, (x) => confirmLesson(x, e.id, {}, { by })); };
  const asRule = async () => { const sk = skillMeta(L.domain); if (!sk) { toast("Dites d'abord son domaine : le skill où la règle maison s'écrit.", "warn"); return; }
    const skill = await loadSkill(sk.id), R = ruleOf(e); let made = null;
    commit(`règle maison de « ${sk.fr} »`, (x) => { made = addOwn(x, skill, { ...R, by: L.by || who(x) }); editEntry(x, e.id, { lesson: { ...L, rule: made.id } }); });
    if (made) toast(`${made.id} écrite dans le skill « ${sk.fr} » : toute consigne de ce domaine la porte en premier.`, "success"); };
  const card = () => { const C = checkCard(e); copyText(`${C.title}\n\n${C.prompt}`); toast(C.warn.length ? `Carte 🛠 PF copiée — ${C.warn.join(" ")}` : "Carte 🛠 PF copiée : collez-la dans une nouvelle tâche.", C.warn.length ? "warn" : "success"); };
  return el("div", { class: "side-section lesson-card", "data-lesson": L.state, style: { "--g": T.color }, "data-fold-note": `${LESSON_STATES[L.state].label} · ${T.short}` }, el("h3", null, "Leçon — au-delà de ce projet"),
    el("p", { class: `small lesson-state ${L.state}`, "data-tip": LESSON_STATES[L.state].tip }, icon(ok ? "check" : "sparkle"), ` ${LESSON_STATES[L.state].label}${ok ? ` par ${L.by}, ${String(L.at || "").slice(0, 10)}` : L.from ? " par Orbit — à relire et confirmer" : ""}`),
    L.replaces ? el("p", { class: "small" }, icon("sparkle"), ` Remplace ${L.replaces} dans ce projet (l'originale reste, à Off).`) : null,
    homeChips(L.to, (k) => set({ to: k }, `rangée : ${LESSON_TO[k].short}`)),
    field("Domaine (le skill)", domainSelect(L.domain, (v) => set({ domain: v }, "domaine"))),
    text("context", "Contexte", "Dans quelle situation — sans nommer une pièce du projet si elle va ailleurs"), text("happened", "Ce qui est arrivé", "Ce qui a coincé, ce qu'on a mesuré"), text("now", "Ce qu'on fait maintenant", "La phrase que le prochain projet lira"),
    el("div", { class: "toggle-line" }, onOff(!L.off, (v) => commit(v ? "On" : "Off", (x) => setLessonOn(x, e.id, v)), "La leçon"), el("span", null, L.off ? " Off : gardée, elle ne part nulle part" : " On")),
    el("div", { class: "row-btns" }, ok ? btn("Remettre à relire", () => commit("remise à relire", (x) => unconfirmLesson(x, e.id)), { small: true, icon: "undo" }) : btn("Confirmer", confirm, { small: true, primary: true, icon: "check", cls: "lesson-confirm" }),
      L.to === "skill" && !L.rule ? btn("En faire une règle maison", asRule, { small: true, icon: "library", tip: "La phrase « ce qu'on fait maintenant » devient une règle maison (SHOULD) du skill de son domaine" }) : null,
      L.rule ? el("a", { class: "btn btn-small", href: `#/skills/${encodeURIComponent(L.domain)}` }, icon("library"), ` ${L.rule}`) : null,
      L.to === "check" ? btn("Carte 🛠 PF", card, { small: true, icon: "copy", tip: "La tâche d'une session de plateforme, écrite des seules phrases de la leçon" }) : null,
      btn("Copier", () => commit("copiée", (x) => copyLesson(x, e.id)), { small: true, icon: "copy", tip: "Une autre façon de la dire : la copie naît à Off" }),
      btn("Retirer la leçon", () => commit("retirée", (x) => dropLesson(x, e.id)), { small: true, icon: "trash", tip: "L'entrée reste ; seule la leçon part" })));
}
