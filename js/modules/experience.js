/* DynamiteOrbit.ai — Produit › Expérience : what the project has learned that is worth more than it, and what the team and the platform already know
   (JP, 6 décembre 2026 : « ça va en mémoire automatique déjà incluse dans la plateforme et les users se prêtent cette mémoire, qui est l'expérience
   d'équipe en quelque sorte. Sûrement que la première installation de la plateforme viendrait avec une mémoire de base »).
   The usage followed : the lessons learned register of a project and the « retour d'expérience » (REX) of a design office : each lesson its context,
   what happened, what one does now, and WHERE it is filed so that the next project finds it. Route : #/experience, #/experience/M-024.
   The three places of every studio. Left, what one chooses : what shows (this project, the team, the base of the platform), the entries that could
   become a lesson, the guide. Centre, what one looks at : the lessons grouped by domain (the groups of the skills, their colour and pictogram), each
   card its home, its state, its three sentences. Right, what one gets : the lesson chosen — filed, confirmed, made a house rule or a PF card.
   Each change is one undoable step. Pure logic : core/lessons.js. */

import { el, clear, btn, icon, onOff, toast } from "../core/dom.js";
import { store } from "../core/store.js";
import { registerModule, setGuide } from "../core/app.js";
import { guideBox } from "../core/guide.js";
import { memoryOf } from "../core/memory.js";
import { kindBadge } from "../core/memory_bits.js";
import { LESSON_TO, LESSON_STATES, lessonsOf, lessonGuide, lessonCandidates, proposeLesson, lessonHint } from "../core/lessons.js";
import { SKILL_GROUPS, skillMeta, groupOf } from "../skills/catalog.js";
import { lessonSection } from "./lesson_card.js";
import { teamSection } from "./team_experience_ui.js";
import { ORIGINS, allLessons, setLessonOnHere, bonifyLesson, experienceGuide, howText, BASE_WHEN } from "../core/experience.js";

const memo = { sel: null, show: { proposed: true, confirmed: true, off: false, team: true, base: true } };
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

/** A lesson of the base or of the team : its origin, its home, its domain, what one does now, its example, how it was read. */
function sharedTile(x, o) {
  const T = LESSON_TO[x.to], O = ORIGINS[x.origin], k = skillMeta(x.domain);
  return el("button", { type: "button", class: `xp-card${o.selected ? " on" : ""}${x.live ? "" : " off"}`, style: { "--g": T.color }, "data-xp": x.id, onClick: () => o.pick(x.id) },
    el("div", { class: "xp-card-head" }, el("span", { class: "mem-badge sm", style: { "--g": O.color }, "data-tip": O.tip }, icon(O.icon)), el("b", null, O.label),
      el("span", { class: "xp-state confirmed", "data-tip": T.tip }, x.check ? `Vérifiée · ${x.check.split(" ")[0]}` : T.short), el("span", { class: "grow" }), el("small", { class: "muted" }, x.id)),
    el("div", { class: "xp-card-title" }, x.now),
    x.context ? el("div", { class: "small muted" }, x.context) : null,
    el("div", { class: "small muted" }, `${k ? k.fr : "sans domaine"}${x.how ? ` · ${howText(x)}` : ""}${x.live ? "" : " · Off dans ce projet"}`));
}

function render(main, args) {
  clear(main);
  const left = el("aside", { class: "side" }), view = el("div", { class: "page xp-page" }), right = el("aside", { class: "side right" });
  main.append(el("div", { class: "studio" }, left, el("div", { class: "viewport" }, view), right));
  if (args[0]) memo.sel = args[0];
  const pick = (id) => { memo.sel = id; try { history.replaceState(null, "", `#/experience${id ? `/${id}` : ""}`); } catch (e) { /* no history */ } draw(); };

  function drawLeft(p) {
    clear(left);
    const box = (k, label) => el("label", { class: "toggle-line" }, el("input", { type: "checkbox", checked: memo.show[k], "data-xp-show": k, onChange: (e) => { memo.show[k] = e.target.checked; draw(); } }), ` ${label}`);
    left.append(el("div", { class: "side-head" }, el("h2", null, "Expérience")));
    const body = el("div", { class: "side-scroll" }); left.append(body);
    body.append(el("div", { class: "side-section", "data-fold-note": "ce projet" }, el("h3", null, "Ce qui se montre"),
      box("proposed", "Ce projet : les leçons proposées (à relire, ranger, confirmer)"), box("confirmed", "Ce projet : les leçons confirmées"), box("team", "L'équipe : les leçons partagées"), box("base", `La base de la plateforme (${BASE_WHEN})`), box("off", "Les leçons à Off aussi")));
    const C = lessonCandidates(p);
    body.append(el("div", { class: "side-section", "data-fold-note": String(C.length) }, el("h3", null, "Des entrées qui pourraient en être"),
      C.length ? el("ul", { class: "xp-cands" }, C.slice(0, 12).map((e) => el("li", null, kindBadge(e.kind), el("span", { class: "grow small" }, `${e.id} ${e.title}`),
        btn("Leçon", () => { store.commit(`Leçon : ${e.id} — proposée`, (x) => proposeLesson(x, e.id, lessonHint(e, x, "cite") || { context: e.title, happened: e.why })); pick(e.id); }, { small: true, icon: "sparkle", tip: "Proposer la leçon de cette entrée" }))))
        : el("p", { class: "muted small" }, "Les décisions et les idées écartées qui disent pourquoi apparaissent ici : chacune peut devenir une leçon.")));
    body.append(teamSection(p, () => draw()));
    const g = [...lessonGuide(p), ...experienceGuide(p)]; body.append(el("div", { class: "side-section", "data-fold-note": g.length ? String(g.length) : "rien" }, el("h3", null, "À régler — le guide"), guideBox(g, { go: (x) => { if (x.id) pick(x.id); }, quiet: "Les leçons sont en ordre." })));
  }
  function drawView(p) {
    clear(view);
    view.append(el("div", { class: "xp-intro" }, el("h2", null, "Ce que le projet a appris"),
      el("p", { class: "muted" }, "Un modèle d'IA n'apprend rien d'une séance à l'autre : ne reste que ce qui est écrit et relu — les vérifications de l'outil, les règles maison des skills, les bibliothèques, les exemples et la mémoire. Une leçon dit où elle se range pour que le prochain projet la trouve ; Orbit la propose, une personne la confirme."),
      el("div", { class: "xp-homes" }, Object.entries(LESSON_TO).map(([k, T]) => el("span", { class: "xp-home", style: { "--g": T.color }, "data-tip": T.tip }, el("span", { class: "mem-badge sm", style: { "--g": T.color } }, icon(T.icon)), ` ${T.label} · ${lessonsOf(p, { to: k }).length}`))),
      el("div", { class: "xp-homes" }, Object.entries(ORIGINS).map(([k, O]) => el("span", { class: "xp-home", style: { "--g": O.color }, "data-tip": O.tip, "data-xp-origin": k }, el("span", { class: "mem-badge sm", style: { "--g": O.color } }, icon(O.icon)), ` ${O.label} · ${allLessons(p).filter((x) => x.origin === k).length} On`)))));
    const mine = lessonsOf(p).filter((e) => memo.show[e.lesson.state] && (memo.show.off || !e.lesson.off)).map((e) => ({ key: e.id, domain: e.lesson.domain, tile: () => lessonTile(e, { pick, selected: memo.sel === e.id }) }));
    const shared = allLessons(p, { all: true }).filter((x) => x.origin !== "project" && memo.show[x.origin] && (memo.show.off || x.live)).map((x) => ({ key: x.id, domain: x.domain, tile: () => sharedTile(x, { pick, selected: memo.sel === x.id }) }));
    const all = [...mine, ...shared];
    if (!all.length) { view.append(el("div", { class: "mem-empty" }, el("h3", null, "Aucune leçon ne se montre"), el("p", null, "Orbit en propose quand une décision cite une règle, quand une réponse d'IA est défaite, à l'intégration d'un lot (« Capitaliser ») et au retour d'une séance de Claude ; toute entrée de la Mémoire peut aussi en devenir une. Cochez « La base » pour voir la mémoire livrée avec la plateforme."))); return; }
    const groups = [...SKILL_GROUPS, NONE].map((G) => ({ G, items: all.filter((x) => groupOfLesson({ domain: x.domain }).id === G.id) })).filter((x) => x.items.length);
    view.append(el("div", { class: "mem-board" }, groups.map(({ G, items }) => el("section", { class: "mem-group", style: { "--g": G.color }, "data-xp-group": G.id },
      el("div", { class: "mem-group-head" }, el("span", { class: "mem-badge", style: { "--g": G.color } }, icon(G.icon)), el("h3", null, G.label), el("span", { class: "mem-count" }, String(items.length))),
      items.map((x) => x.tile())))));
  }
  function drawRight(p) {
    clear(right); const e = memoryOf(p).find((x) => x.id === memo.sel) || null, x = e ? null : allLessons(p, { all: true }).find((y) => y.id === memo.sel && y.origin !== "project") || null;
    right.append(el("div", { class: "side-head" }, el("h2", null, e ? `${e.id} · leçon` : x ? `${x.id} · ${ORIGINS[x.origin].label.toLowerCase()}` : "Une leçon")));
    const body = el("div", { class: "side-scroll" }); right.append(body);
    if (x) { body.append(sharedCard(p, x)); return; }
    if (!e) { body.append(el("p", { class: "muted small" }, "Choisissez une leçon : la ranger, la confirmer, en faire une règle maison ou la carte d'une vérification de l'outil.")); return; }
    body.append(el("p", { class: "small" }, el("a", { href: `#/memory/${e.id}` }, `${e.id} — ${e.title}`), el("span", { class: "muted" }, ` (${String(e.at || "").slice(0, 10)}${e.by ? `, ${e.by}` : ""})`)), lessonSection(p, e));
  }
  /** A lesson of the base or of the team : read-only — On / Off in this project, or bonified (a lesson of the project that replaces it). */
  function sharedCard(p, x) {
    const T = LESSON_TO[x.to], k = skillMeta(x.domain), row = (label, text) => (text ? el("div", { class: "field" }, el("span", { class: "field-label" }, label), el("p", { class: "small" }, text)) : null);
    return el("div", { class: "side-section lesson-card", style: { "--g": T.color }, "data-xp-shared": x.origin }, el("h3", null, `${ORIGINS[x.origin].label} — ${T.label}`),
      el("p", { class: "muted small" }, x.origin === "base" ? "La mémoire de base de la plateforme : en lecture seule, comme les règles de l'industrie. Mettez-la à Off dans ce projet, ou bonifiez-la : une leçon du projet la remplace." : "L'expérience de l'équipe : confirmée par une personne d'un autre projet. Mettez-la à Off dans ce projet, ou bonifiez-la."),
      row("Domaine", k ? `${k.fr} — orbit-${k.id}` : "—"), row("Contexte", x.context), row("Ce qui est arrivé", x.happened), row("Ce qu'on fait maintenant", x.now),
      row("Déjà une vérification de l'outil", x.check), row("L'exemple qui l'a montrée", x.example || x.project), row("Source", x.source ? `${x.source} (${howText(x)})` : ""), row("Confirmée par", x.by ? `${x.by}${x.at ? `, ${String(x.at).slice(0, 10)}` : ""}` : ""),
      el("div", { class: "toggle-line" }, onOff(x.live, (v) => store.commit(`Expérience : ${x.id} ${v ? "On" : "Off"}`, (q) => setLessonOnHere(q, x.id, v)), "La leçon dans ce projet"), el("span", null, x.live ? " On : l'IA la reçoit" : " Off : gardée, l'IA ne la reçoit plus")),
      el("div", { class: "row-btns" }, btn("Bonifier", () => { let made = null; store.commit(`Expérience : ${x.id} bonifiée`, (q) => { made = bonifyLesson(q, x, { by: (q.team && q.team.owner) || "" }); }); if (made) { toast(`${made.id} la remplace dans ce projet : réécrivez-la, puis confirmez.`, "success"); pick(made.id); } }, { small: true, icon: "sparkle", tip: "Une leçon du projet qui la remplace : ses mots à réécrire ; l'originale reste, à Off" })));
  }
  function draw() {
    const p = store.project;
    if (!p) { clear(left); clear(right); clear(view); view.append(el("p", null, "Ouvrez un projet : ses leçons s'affichent ici.")); setGuide([]); return; }
    if (memo.sel && !memoryOf(p).some((e) => e.id === memo.sel) && !allLessons(p, { all: true }).some((x) => x.id === memo.sel)) memo.sel = null;
    drawLeft(p); drawView(p); drawRight(p);
    setGuide([...lessonGuide(p), ...experienceGuide(p)].map((x) => ({ ...x, go: x.id ? () => pick(x.id) : null })));
  }
  const off = store.on("change", () => draw());
  draw();
  return () => { off(); };
}

registerModule({ key: "experience", label: "Expérience", icon: "star", tip: "Les leçons du projet — rangées en vérification de l'outil, règle maison, bibliothèque ou ce projet seulement — pour que le prochain projet reparte plus vite", render });
