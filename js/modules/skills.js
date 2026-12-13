/* DynamiteOrbit.ai — Skills : the rule books the AI follows, one per trade (JP, 1er décembre 2026 : « un bouton "Skill" pour chaque module… voir et
   lire les règles que l'IA doit suivre pour bâtir les artéfacts… ajouter des règles… les bonifier et traduire notre expertise dans nos propres
   designs IA + humain » ; « export/import or EDIT functions to manage the skill content »). Route : #/skills[/<skill>[/<the screen one comes from>]] —
   the button « Skill » of every studio leads here (core/skill_ui.js), and the step up leads back.
   The same three places as every studio. Left, what one chooses and does : the skill (the menu under « Tour »), add a house rule, the filter
   (level, origin, words), export and import, the guide. Centre, what one reads : the rules by section, a card each (modules/skills_cards.js).
   Right, what stands behind : the sources and how each was read, the review an expert does, the deliverables, what is not verified.
   Every rule is in core/skills.js ; the industry rules in skills/data/<id>.js. */

import { el, clear, btn, icon, toast } from "../core/dom.js";
import { store } from "../core/store.js";
import { registerModule, setGuide } from "../core/app.js";
import { guideBox } from "../core/guide.js";
import { pickList } from "../core/pick_list.js";
import { skillView, mustChecks, skillGuide, addOwn, bonify, setOwn, copyOwn, removeOwn, setIndustry, localize, LEVELS, LEVEL_KEYS, HOUSE_COLOR } from "../core/skills.js";
import { SKILLS, SKILL_GROUPS, SKILL_FAMILIES, PROCESS_PLAN, skillMeta, groupOf, familyOf, loadSkill, loadSkillFr } from "../skills/catalog.js";
import { drawRules, howChip } from "./skills_cards.js";
import { ioButtons } from "./skills_io.js";
import { lessonsFor, ORIGINS as XP_ORIGINS } from "../core/experience.js";

const memo = { levels: new Set(LEVEL_KEYS), origin: "all", q: "", editing: null, adding: null };      // the filter stays while one goes and comes back, for the visit
/* the language the rules are READ in (JP, 4 décembre 2026 : « les règles en français… pour faciliter la revue ») — kept by the browser ; the AI and the agents keep the English */
const LANG_KEY = "dw.skills.lang";
const langOf = () => { try { return localStorage.getItem(LANG_KEY) === "en" ? "en" : "fr"; } catch (e) { return "fr"; } };
const setLang = (l) => { try { localStorage.setItem(LANG_KEY, l); } catch (e) { /* no storage : for the visit */ } };
const ORIGINS = [["all", "Toutes", "library"], ["house", "Maison", "user"], ["industry", "Industrie", "report"], ["off", "À Off", "eye-off"]];
const enc = encodeURIComponent;

/** The menu of the skills : the two families (JP, 6 décembre 2026 : « par procédés… et le reste par sujet clé de l'industrie »), each by its groups ;
    a process skill not written yet is listed « à venir ». */
function groups() {
  return SKILL_FAMILIES.flatMap((f) => SKILL_GROUPS.filter((g) => g.family === f.id).map((g) => ({ label: `${f.label} · ${g.label}`, color: g.color,
    items: [...SKILLS.filter((s) => s.group === g.id), ...PROCESS_PLAN.filter((s) => s.group === g.id && !s.ready)].map((s) => ({ id: s.id, title: s.fr, sub: s.ready ? s.title : `À venir — ${s.title}`, icon: s.icon, dot: s.ready ? g.color : "#cbd5e1" })) }))).filter((g) => g.items.length);
}

function render(main, args) {
  clear(main);
  const id = skillMeta(args[0]) ? args[0] : SKILLS[0].id, from = args[1] || "";
  const left = el("aside", { class: "side" }), view = el("div", { class: "viewport skill-view", "data-skill-view": id }), right = el("aside", { class: "side right" });
  main.append(el("div", { class: "studio skills-studio" }, left, view, right));
  const host = el("div", { class: "skill-host" }); view.append(host);
  let skill = null, fr = null, lang = langOf(), alive = true, focusSrc = null;
  const shown = () => (lang === "fr" ? localize(skill, fr) : skill);      // what the eyes read ; the actions name rules by their id, on the English skill
  const go = (k) => { location.hash = `#/skills/${enc(k)}${from ? `/${enc(from)}` : ""}`; };
  const step = (label, fn) => { store.commit(`Skill ${skill.id} : ${label}`, fn); };

  function act(kind, r, p = {}) {
    if (!store.project && !["edit", "cancel", "bonify", "add-in"].includes(kind)) { toast("Ouvrez d'abord un projet : les règles maison sont gardées dans le projet.", "info"); return; }
    if (kind === "cancel") { memo.editing = null; memo.adding = null; draw(); return; }
    if (kind === "edit") { memo.editing = r.id; draw(); return; }
    if (kind === "bonify") { if (!store.project) { toast("Ouvrez d'abord un projet : les règles maison sont gardées dans le projet.", "info"); return; } memo.editing = `bonify:${r.id}`; draw(); return; }
    if (kind === "add-in") { if (!store.project) { toast("Ouvrez d'abord un projet : les règles maison sont gardées dans le projet.", "info"); return; } memo.adding = p.section || true; memo.editing = null; draw(); view.scrollTop = 0; return; }
    memo.editing = null; memo.adding = null;
    if (kind === "onoff") step(`${r.id} ${p.on ? "On" : "Off"}`, (x) => (r.origin === "house" ? setOwn(x, skill, r.id, { on: p.on }) : setIndustry(x, skill, r.id, p.on)));
    else if (kind === "save") step(`${r.id} réécrite`, (x) => setOwn(x, skill, r.id, p));
    else if (kind === "copy") step(`${r.id} copiée`, (x) => copyOwn(x, skill, r.id));
    else if (kind === "remove") step(`${r.id} retirée`, (x) => removeOwn(x, skill, r.id));
    else if (kind === "bonified") step(`${r.id} bonifiée`, (x) => bonify(x, skill, r.id, p));
    else if (kind === "add") step("règle maison ajoutée", (x) => addOwn(x, skill, p));
  }
  const pickSource = (sid) => { focusSrc = sid; drawRight(); const n = right.querySelector(`[data-source="${CSS.escape(sid)}"]`); if (n) { n.scrollIntoView({ block: "center" }); n.classList.add("hit"); } };

  function drawLeft(v) {
    clear(left);
    const g = groupOf(skill.id);
    left.append(el("div", { class: "side-head" }, el("h2", null, "Skills")),
      el("div", { class: "side-actions", "data-artefact-pick": "skills" },
        pickList({ label: "Le skill", value: skill.id, groups: groups(), onPick: (k) => (skillMeta(k) ? go(k) : toast("Ce skill de procédé est à venir : ses règles s'écrivent, une étape à la fois.", "info")) }),
        el("small", { class: "muted", style: { display: "block", marginTop: ".25rem" } }, `${familyOf(skill.id).label} · ${g.label} · ${v.counts.on} règles suivies, ${v.counts.house} maison · MUST vérifiés par l'outil : ${mustChecks(skill).checked} / ${mustChecks(skill).must}`)),
      el("div", { class: "side-actions" }, el("div", { class: "side-actions-row" },
        btn("Ajouter une règle maison", () => act("add-in", null, {}), { primary: true, icon: "plus", tip: "Ce que l'expérience de l'équipe a appris : une règle que l'IA suit en premier, gardée dans le projet" }))));
    const body = el("div", { class: "side-scroll" }); left.append(body);
    body.append(el("div", { class: "side-section", "data-fold-note": skill.title }, el("h3", null, "Quand l'IA s'en sert"),
      el("p", { class: "small" }, shown().when || ""),
      el("p", { class: "muted small" }, "Ces règles partent avec l'artéfact chaque fois qu'il est confié à une IA (bouton « IA » de l'écran, paquet de l'Écosystème) : les règles maison d'abord, elles l'emportent ; puis celles de l'industrie qui sont On."),
      from ? el("p", { class: "small" }, el("a", { href: `#/${from}` }, icon("undo"), " Revenir à l'écran d'où vous venez")) : null));
    /* the language of the rules, for the review : French with the technical terms in English, or the English original — the AI always gets the English */
    body.append(el("div", { class: "side-section", "data-fold-note": lang === "fr" ? "Français" : "English" }, el("h3", null, "Langue des règles"),
      el("div", { class: "skill-filter", role: "radiogroup", "aria-label": "Langue des règles", "data-skill-lang": lang }, [["fr", "Français"], ["en", "English"]].map(([k, label]) => el("button", { type: "button", role: "radio", class: `skill-toggle${lang === k ? " on" : ""}`, "aria-checked": lang === k ? "true" : "false", style: { "--c": "#0f766e" }, "data-lang": k, disabled: k === "fr" && !fr,
        onClick: () => { lang = k; setLang(k); memo.editing = null; draw(); } }, label))),
      el("p", { class: "muted small" }, fr ? "En français pour la revue, les termes techniques en anglais comme le métier les dit ; l'original anglais s'affiche au survol d'une règle. L'IA et votre agent reçoivent toujours l'original anglais." : "Ce skill n'a pas encore sa version française : les règles se lisent en anglais.")));
    const lv = el("div", { class: "skill-filter" }, LEVEL_KEYS.map((k) => el("button", { type: "button", class: `skill-toggle${memo.levels.has(k) ? " on" : ""}`, "aria-pressed": memo.levels.has(k) ? "true" : "false", style: { "--c": LEVELS[k].color }, "data-filter-level": k,
      onClick: () => { if (memo.levels.has(k) && memo.levels.size > 1) memo.levels.delete(k); else memo.levels.add(k); draw(); } }, icon(LEVELS[k].icon), LEVELS[k].label)));
    const or = el("div", { class: "skill-filter", role: "radiogroup", "aria-label": "Origine" }, ORIGINS.map(([k, label, ico]) => el("button", { type: "button", role: "radio", class: `skill-toggle${memo.origin === k ? " on" : ""}`, "aria-checked": memo.origin === k ? "true" : "false", style: { "--c": k === "house" ? HOUSE_COLOR : "#475569" }, "data-filter-origin": k, onClick: () => { memo.origin = k; draw(); } }, icon(ico), label)));
    const q = el("input", { type: "search", placeholder: "Chercher : un mot, un id, une source", value: memo.q, "data-skill-search": "", onInput: (e) => { memo.q = e.target.value; drawCentre(); } });
    body.append(el("div", { class: "side-section", "data-fold-note": memo.q ? `« ${memo.q} »` : `${memo.levels.size} niveaux` }, el("h3", null, "Filtrer"), lv, or, q));
    body.append(el("div", { class: "side-section", "data-fold-note": "SKILL.md · rules.json · revue" }, el("h3", null, "Exporter, importer"), ioButtons(skill, shown())));
    const gd = skillGuide(skill, store.project);
    body.append(el("div", { class: "side-section", "data-fold-note": gd.length ? `${gd.length}` : "rien" }, el("h3", null, "À régler — le guide"), store.project ? guideBox(gd) : el("p", { class: "muted small" }, "Ouvrez un projet pour y garder vos règles maison ; les règles de l'industrie se lisent sans projet.")));
  }
  function drawRight() {
    clear(right); const sk = shown();
    right.append(el("div", { class: "side-head" }, el("h2", null, "Sources et revue")));
    const body = el("div", { class: "side-scroll" }); right.append(body);
    const ORDER = ["read", "tested", "page", "excerpt", "typed", "unread", "usual", "own"], S = [...(skill.sources || [])].sort((a, b) => ORDER.indexOf(a.how) - ORDER.indexOf(b.how)), by = (h) => S.filter((s) => s.how === h).length;      // what was read first
    body.append(el("div", { class: "side-section", "data-fold-note": `${S.length}` }, el("h3", null, "Les sources"),
      el("p", { class: "muted small" }, `Comment chacune a été lue — ${["read", "page", "excerpt", "unread", "usual"].map((h) => (by(h) ? `${by(h)} ${howChipWord(h)}` : "")).filter(Boolean).join(", ")}. Une norme non lue est citée par sa désignation ; la règle qui s'y réfère est écrite d'après l'usage ou une source secondaire lue.`),
      el("ul", { class: "skill-sources" }, S.map((s) => el("li", { class: s.id === focusSrc ? "hit" : "", "data-source": s.id }, el("div", null, howChip(s.how), " ", el("b", null, s.title)),
        el("small", { class: "muted" }, [s.id, s.by && s.by !== "—" ? s.by : "", s.date].filter(Boolean).join(" · ")), s.note ? el("small", null, s.note) : null,
        s.url ? el("a", { href: s.url, target: "_blank", rel: "noopener noreferrer", class: "small" }, icon("external"), " Ouvrir la source") : null)))));
    const XL = lessonsFor(store.project || {}, [skill.id]);      // the lessons of this trade : the base, the team, this project (core/experience.js)
    body.append(el("div", { class: "side-section", "data-skill-lessons": "", "data-fold-note": `${XL.length}` }, el("h3", null, "Les leçons de ce métier"),
      el("p", { class: "muted small" }, "Ce que les projets d'avant ont appris dans ce métier — la mémoire de base, l'équipe, ce projet : toute consigne d'IA de ce skill les porte, et le skill exporté aussi."),
      XL.length ? el("ul", { class: "skill-check" }, XL.map((x) => el("li", null, icon(XP_ORIGINS[x.origin].icon), el("span", null, el("b", null, `${x.id} `), x.now)))) : el("p", { class: "muted small" }, "Aucune leçon pour ce métier."),
      el("a", { class: "small", href: "#/experience" }, "Produit › Expérience")));
    body.append(el("div", { class: "side-section", "data-fold-note": `${(sk.review || []).length}` }, el("h3", null, "La revue d'un expert"),
      el("p", { class: "muted small" }, "Les questions qu'un expert du métier pose en revue : l'IA les passe avant de rendre."),
      el("ul", { class: "skill-check" }, (sk.review || []).map((x) => el("li", null, icon("check"), el("span", null, x))))));
    body.append(el("div", { class: "side-section", "data-fold-note": `${(sk.deliverables || []).length}` }, el("h3", null, "Les livrables"),
      el("ul", { class: "skill-check" }, (sk.deliverables || []).map((x) => el("li", null, icon("download"), el("span", null, x))))));
    body.append(el("div", { class: "side-section", "data-fold-note": `${(sk.gaps || []).length}` }, el("h3", null, "Ce qui n'est pas vérifié"),
      el("ul", { class: "skill-check gaps" }, (sk.gaps || []).map((x) => el("li", null, icon("warning"), el("span", null, x))))));
  }
  const howChipWord = (h) => ({ read: "lues", page: "page lue", excerpt: "en extrait", unread: "non lues", usual: "usage" })[h] || h;
  function drawCentre() {
    const sk = shown(), v = skillView(sk, store.project);
    drawRules(host, { skill: sk, view: v, color: groupOf(skill.id).color, filter: memo, editing: memo.editing, adding: memo.adding, act, pickSource });
  }
  function draw() {
    if (!skill || !alive) return;
    const v = skillView(skill, store.project);
    drawLeft(v); drawCentre(); drawRight();
    setGuide(store.project ? skillGuide(skill, store.project) : []);
  }
  host.append(el("p", { class: "muted" }, "Lecture du skill…"));
  Promise.all([loadSkill(id), loadSkillFr(id)]).then(([s, f]) => { skill = s; fr = f; if (!fr) lang = "en"; if (alive) draw(); }).catch((e) => { clear(host); host.append(el("p", { class: "form-error" }, e.message)); });
  const off = store.on("change", (e) => { if (!e || !e.history) draw(); }), off2 = store.on("project", () => draw());
  return () => { alive = false; off(); off2(); };
}

registerModule({ key: "skills", label: "Skills", icon: "library", tip: "Les règles du métier que l'IA suit, module par module : les lire avec leurs sources, les bonifier de votre expertise, les exporter vers votre agent, les réimporter", render });
