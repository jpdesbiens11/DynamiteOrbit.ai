/* DynamiteOrbit.ai — Produit › Expérience : what the project has learned that is worth more than it, and what the team and the platform already know
   (JP, 6 décembre 2026 : « ça va en mémoire automatique déjà incluse dans la plateforme et les users se prêtent cette mémoire, qui est l'expérience
   d'équipe en quelque sorte. Sûrement que la première installation de la plateforme viendrait avec une mémoire de base »).
   The usage followed : the lessons learned register of a project and the « retour d'expérience » (REX) of a design office : each lesson its context,
   what happened, what one does now, and WHERE it is filed so that the next project finds it. Route : #/experience, #/experience/M-024.
   The three places of every studio. Left, what one chooses : what shows (this project, the team, the base of the platform), the entries that could
   become a lesson, the guide. Centre, what one looks at : the lessons grouped by domain (the groups of the skills, their colour and pictogram), each
   card its home, its state, its three sentences. Right, what one gets : the lesson chosen — filed, confirmed, made a house rule or a PF card.
   Each change is one undoable step. Pure logic : core/lessons.js. */

import { el, clear, btn, icon } from "../core/dom.js";
import { store } from "../core/store.js";
import { registerModule, setGuide } from "../core/app.js";
import { guideBox } from "../core/guide.js";
import { memoryOf } from "../core/memory.js";
import { kindBadge } from "../core/memory_bits.js";
import { LESSON_TO, LESSON_STATES, lessonsOf, lessonGuide, lessonCandidates, proposeLesson, lessonHint } from "../core/lessons.js";
import { SKILL_GROUPS, skillMeta, groupOf } from "../skills/catalog.js";
import { lessonSection } from "./lesson_card.js";

const memo = { sel: null, show: { proposed: true, confirmed: true, off: false } };
const NONE = { id: "none", label: "Sans domaine", icon: "notebook", color: "#64748b" };
const groupOfLesson = (L) => (skillMeta(L.domain) ? groupOf(L.domain) : NONE);

/** One lesson as a card : its home, its state, its domain, its three sentences. */
function lessonTile(e, o) {
  const L = e.lesson, T = LESSON_TO[L.to], k = skillMeta(L.domain);
  return el("button", { type: "button", class: `xp-card${o.selected ? " on" : ""}${L.off ? " off" : ""}`, style: { "--g": T.color }, "data-xp": e.id, onClick: () => o.pick(e.id) },
    el("div", { class: "xp-card-head" }, el("span", { class: "mem-badge sm", style: { "--g": T.color }, "data-tip": T.tip }, icon(T.icon)), el("b", null, T.short),
      el("span", { class: `xp-state ${L.state}`, "data-tip": LESSON_STATES[L.state].tip }, LESSON_STATES[L.state].label), el("span", { class: "grow" }), el("small", { class: "muted" }, e.id)),
    el("div", { class: "xp-card-title" }, L.now || e.title),
    L.context ? el("div", { class: "small muted" }, L.context) : null,
    el("div", { class: "small muted" }, `${k ? k.fr : "sans domaine"}${L.off ? " · Off" : ""}`));
}

function render(main, args) {
  clear(main);
  const left = el("aside", { class: "side" }), view = el("div", { class: "page xp-page" }), right = el("aside", { class: "side right" });
  main.append(el("div", { class: "studio" }, left, el("div", { class: "viewport" }, view), right));
  if (/^M-\d+$/.test(args[0] || "")) memo.sel = args[0];
  const pick = (id) => { memo.sel = id; try { history.replaceState(null, "", `#/experience${id ? `/${id}` : ""}`); } catch (e) { /* no history */ } draw(); };

  function drawLeft(p) {
    clear(left);
    const box = (k, label) => el("label", { class: "toggle-line" }, el("input", { type: "checkbox", checked: memo.show[k], "data-xp-show": k, onChange: (e) => { memo.show[k] = e.target.checked; draw(); } }), ` ${label}`);
    left.append(el("div", { class: "side-head" }, el("h2", null, "Expérience")));
    const body = el("div", { class: "side-scroll" }); left.append(body);
    body.append(el("div", { class: "side-section", "data-fold-note": "ce projet" }, el("h3", null, "Ce qui se montre"),
      box("proposed", "Les leçons proposées (à relire, ranger, confirmer)"), box("confirmed", "Les leçons confirmées"), box("off", "Les leçons à Off aussi")));
    const C = lessonCandidates(p);
    body.append(el("div", { class: "side-section", "data-fold-note": String(C.length) }, el("h3", null, "Des entrées qui pourraient en être"),
      C.length ? el("ul", { class: "xp-cands" }, C.slice(0, 12).map((e) => el("li", null, kindBadge(e.kind), el("span", { class: "grow small" }, `${e.id} ${e.title}`),
        btn("Leçon", () => { store.commit(`Leçon : ${e.id} — proposée`, (x) => proposeLesson(x, e.id, lessonHint(e, x, "cite") || { context: e.title, happened: e.why })); pick(e.id); }, { small: true, icon: "sparkle", tip: "Proposer la leçon de cette entrée" }))))
        : el("p", { class: "muted small" }, "Les décisions et les idées écartées qui disent pourquoi apparaissent ici : chacune peut devenir une leçon.")));
    const g = lessonGuide(p); body.append(el("div", { class: "side-section", "data-fold-note": g.length ? String(g.length) : "rien" }, el("h3", null, "À régler — le guide"), guideBox(g, { go: (x) => { if (x.id) pick(x.id); }, quiet: "Les leçons sont en ordre." })));
  }
  function drawView(p) {
    clear(view);
    view.append(el("div", { class: "xp-intro" }, el("h2", null, "Ce que le projet a appris"),
      el("p", { class: "muted" }, "Un modèle d'IA n'apprend rien d'une séance à l'autre : ne reste que ce qui est écrit et relu — les vérifications de l'outil, les règles maison des skills, les bibliothèques, les exemples et la mémoire. Une leçon dit où elle se range pour que le prochain projet la trouve ; Orbit la propose, une personne la confirme."),
      el("div", { class: "xp-homes" }, Object.entries(LESSON_TO).map(([k, T]) => el("span", { class: "xp-home", style: { "--g": T.color }, "data-tip": T.tip }, el("span", { class: "mem-badge sm", style: { "--g": T.color } }, icon(T.icon)), ` ${T.label} · ${lessonsOf(p, { to: k }).length}`)))));
    const all = lessonsOf(p).filter((e) => memo.show[e.lesson.state] && (memo.show.off || !e.lesson.off));
    if (!lessonsOf(p).length) { view.append(el("div", { class: "mem-empty" }, el("h3", null, "Aucune leçon pour l'instant"), el("p", null, "Orbit en propose quand une décision cite une règle, quand une réponse d'IA est défaite, à l'intégration d'un lot (« Capitaliser ») et au retour d'une séance de Claude. Toute entrée de la Mémoire peut aussi en devenir une."))); return; }
    const groups = [...SKILL_GROUPS, NONE].map((G) => ({ G, items: all.filter((e) => groupOfLesson(e.lesson).id === G.id) })).filter((x) => x.items.length);
    view.append(el("div", { class: "mem-board" }, groups.map(({ G, items }) => el("section", { class: "mem-group", style: { "--g": G.color }, "data-xp-group": G.id },
      el("div", { class: "mem-group-head" }, el("span", { class: "mem-badge", style: { "--g": G.color } }, icon(G.icon)), el("h3", null, G.label), el("span", { class: "mem-count" }, String(items.length))),
      items.map((e) => lessonTile(e, { pick, selected: memo.sel === e.id }))))));
  }
  function drawRight(p) {
    clear(right); const e = memoryOf(p).find((x) => x.id === memo.sel) || null;
    right.append(el("div", { class: "side-head" }, el("h2", null, e ? `${e.id} · leçon` : "Une leçon")));
    const body = el("div", { class: "side-scroll" }); right.append(body);
    if (!e) { body.append(el("p", { class: "muted small" }, "Choisissez une leçon : la ranger, la confirmer, en faire une règle maison ou la carte d'une vérification de l'outil.")); return; }
    body.append(el("p", { class: "small" }, el("a", { href: `#/memory/${e.id}` }, `${e.id} — ${e.title}`), el("span", { class: "muted" }, ` (${String(e.at || "").slice(0, 10)}${e.by ? `, ${e.by}` : ""})`)), lessonSection(p, e));
  }
  function draw() {
    const p = store.project;
    if (!p) { clear(left); clear(right); clear(view); view.append(el("p", null, "Ouvrez un projet : ses leçons s'affichent ici.")); setGuide([]); return; }
    if (memo.sel && !memoryOf(p).some((e) => e.id === memo.sel)) memo.sel = null;
    drawLeft(p); drawView(p); drawRight(p);
    setGuide(lessonGuide(p).map((x) => ({ ...x, go: x.id ? () => pick(x.id) : null })));
  }
  const off = store.on("change", () => draw());
  draw();
  return () => { off(); };
}

registerModule({ key: "experience", label: "Expérience", icon: "star", tip: "Les leçons du projet — rangées en vérification de l'outil, règle maison, bibliothèque ou ce projet seulement — pour que le prochain projet reparte plus vite", render });
