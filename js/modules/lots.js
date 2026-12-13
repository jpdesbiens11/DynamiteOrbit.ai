/* DynamiteOrbit.ai — Produit › Programme › Lots : the work packages of the product (the step (4) of « Orchestrer un produit complet », JP,
   6 décembre 2026). Route : #/lots, #/lots/WP-02. The usage followed : a work breakdown structure shown as a KANBAN board — one column per state
   of the lean flow (Backlog, Ready, Doing, Review, Done), one card per work package.
   Left : a lot added, the example, the lean gates of the programme (read from the project, or ticked by a person), the measures, the guide.
   Centre : the board — each card with its owner (a person or a 📐 DSG session), its artefacts, what it still lacks to be ready, its budgets ;
   ← → move it from one column to the next. Right : the lot chosen — its words, its owner, its artefacts, skills, slice of the ICD and of the
   requirements, numbered criteria, budgets (against the program charter), « La consigne de la session » (copied or downloaded), and the checks
   of the integration when its branch comes back, ticked by a person. Each change is one undoable step. Pure logic : core/lots.js. */

import { el, clear, btn, field, toast, badge, icon, onOff, copyText, download, promptBox } from "../core/dom.js";
import { store } from "../core/store.js";
import { registerModule, setGuide } from "../core/app.js";
import { guideBox } from "../core/guide.js";
import { SKILLS, skillMeta, loadSkills } from "../skills/catalog.js";
import { skillsBlock } from "../core/skills_prompt.js";
import { mustChecks } from "../core/skills.js";
import { aiBlock } from "../core/memory.js";
import { BUDGETS, programOf, fmt } from "../core/program.js";
import { icdOf } from "../core/icd.js";
import { LOT_STATES, OWNER_KINDS, ART_KINDS, lotsOf, addLot, setLot, copyLot, removeLot, tickCheck, tickGate, lotLinks, lotSkillIds, readiness, integrationChecks,
  lotBrief, briefNeedsPoint, sessionTitle, branchOf, milestones, measures, lotsGuide, allocated } from "../core/lots.js";
import { addPoint, contextOf, historyOf, pointOf } from "../core/history.js";
import { asExample, examplesIn, dropExample } from "../core/examples.js";
import { roverLots } from "../demo/demo_rover_lots.js";
import { programTabs } from "./program_tabs.js";
import { branchLessons } from "../core/lessons.js";
import { autoNote } from "../core/memory_auto.js";

/** « Capitaliser » ticked : Orbit writes what the lot filed, in the same step (core/memory_auto.js). */
const capitalized = (x, r, by) => { const LL = branchLessons(x, branchOf(r)); autoNote(x, { type: "capitalize", lot: r.id, branch: branchOf(r), by, confirmed: LL.confirmed.map((e) => e.id), proposed: LL.proposed.map((e) => e.id) }); };

const memo = { sel: null, must: null };      // must : the share of MUST the tool checks, for the skills of the lots (loaded once per set of skills)
const ORDER = Object.keys(LOT_STATES);
const opt = (v, label, on) => el("option", { value: v, selected: on }, label);

function render(main, args) {
  clear(main);
  const left = el("aside", { class: "side" }), view = el("div", { class: "page icd-page lots-page" }), right = el("aside", { class: "side right" });
  main.append(el("div", { class: "studio" }, left, el("div", { class: "viewport icd-view" }, view), right));
  if (args[0]) memo.sel = args[0];
  const commit = (label, fn) => store.commit(`Lots : ${label}`, fn);
  const pick = (id) => { memo.sel = id; try { history.replaceState(null, "", `#/lots${id ? `/${encodeURIComponent(id)}` : ""}`); } catch (e) { /* no history */ } draw(); };
  const who = async (what) => promptBox(what, "Votre nom", "", "Une coche est celle d'une personne : son nom et la date restent sur la ligne.");

  function drawLeft(p) {
    clear(left);
    const L = lotsOf(p), ex = examplesIn(p).find((x) => x.kind === "lots");
    left.append(el("div", { class: "side-head" }, el("h2", null, "Lots")),
      el("div", { class: "side-actions" }, el("div", { class: "side-actions-row" },
        btn("Nouveau lot", () => { let r = null; commit("nouveau lot", (x) => { r = addLot(x, {}); }); if (r) pick(r.id); }, { primary: true, icon: "plus", cls: "lots-add" }),
        !L.rows.length ? btn("Exemple : le Rover", () => commit("exemple du Rover", (x) => { x.lots = asExample(roverLots(), "roverLots"); }), { icon: "sparkle", cls: "lots-example", tip: "Les lots fictifs du Rover — à retirer quand les vrais arrivent" }) : null,
        ex ? btn("Retirer l'exemple", () => commit("exemple retiré", (x) => dropExample(x, "lots", "lots")), { icon: "trash", small: true }) : null)));
    const body = el("div", { class: "side-scroll" }); left.append(body);
    const M = milestones(p);
    body.append(el("div", { class: "side-section", "data-fold-note": `${M.filter((m) => m.ok).length} / ${M.length}` }, el("h3", null, "Jalons lean"),
      el("ol", { class: "lots-gates" }, M.map((m) => el("li", { class: m.ok ? "ok" : "", "data-lots-gate": m.id }, icon(m.ok ? "check" : "hourglass"), el("b", null, ` ${m.label}`),
        el("p", { class: "muted small" }, m.tick ? `Coché par ${m.tick.by}, ${m.tick.at}` : m.how),
        m.tick !== null || m.how.startsWith("à cocher") ? btn(m.ok ? "Décocher" : "Cocher", async () => { if (m.ok) { commit(`jalon ${m.label} décoché`, (x) => tickGate(x, m.id, { off: true })); return; } const by = await who(m.label); if (by) commit(`jalon ${m.label}`, (x) => tickGate(x, m.id, { by })); }, { small: true }) : null))),
      el("p", { class: "muted small" }, "Exigences et ICD gelés → architecture et budgets → chaque lot vérifié et revu → échantillons → labo et HIL réels → revue de l'OEM. L'outil lit les trois premiers ; une personne coche les autres.")));
    const ids = [...new Set(L.rows.filter((r) => !r.off).flatMap((r) => lotSkillIds(p, r)))].sort(), sig = ids.join(",");
    if (ids.length && (!memo.must || memo.must.sig !== sig)) { memo.must = { sig, books: null }; loadSkills(ids).then((books) => { if (memo.must && memo.must.sig === sig) { memo.must.books = books; if (store.project) drawLeft(store.project); } }).catch(() => {}); }
    const books = memo.must && memo.must.sig === sig ? memo.must.books : null;
    body.append(el("div", { class: "side-section", "data-fold-note": "mesures" }, el("h3", null, "Mesures"), el("ul", { class: "small lots-measures" }, measures(p, books ? { skills: books, mustOf: mustChecks } : {}).map((m) => el("li", { "data-tip": m.text }, el("b", null, m.of === null ? `${m.value}` : `${m.value} / ${m.of}`), ` ${m.label}`)))));
    const g = lotsGuide(p); body.append(el("div", { class: "side-section", "data-fold-note": g.length ? `${g.length}` : "rien" }, el("h3", null, "À régler — le guide"), guideBox(g)));
  }
  function card(p, r) {
    const R = readiness(p, r), miss = R.filter((x) => !x.ok), at = ORDER.indexOf(r.state), O = OWNER_KINDS[(r.owner || {}).kind] || OWNER_KINDS.human;
    const move = (d) => (e) => { e.stopPropagation(); const s = ORDER[at + d]; if (s) commit(`${r.id} → ${LOT_STATES[s].label}`, (x) => setLot(x, r.id, { state: s })); };
    return el("li", { class: `lots-card${r.off ? " off" : ""}${memo.sel === r.id ? " on" : ""}`, "data-lots-card": r.id, onClick: () => pick(r.id), tabindex: 0, onKeydown: (e) => { if (e.key === "ArrowRight") move(1)(e); if (e.key === "ArrowLeft") move(-1)(e); } },
      el("div", { class: "icd-line" }, onOff(!r.off, (on) => commit(`${r.id} ${on ? "On" : "Off"}`, (x) => setLot(x, r.id, { off: !on })), r.id), el("b", null, r.id), el("span", null, ` ${r.title}`)),
      el("p", { class: "small" }, icon(O.icon), ` ${(r.owner && r.owner.who) || "responsable à nommer"}`),
      el("p", { class: "icd-links" }, (r.artefacts || []).map((a) => { const K = ART_KINDS[String(a).split(":")[0]]; return el("span", { class: "chip" }, K ? icon(K.icon) : null, ` ${String(a).split(":").slice(1).join(":")}`); })),
      miss.length ? el("p", { class: "muted small" }, `Manque : ${miss.map((x) => x.miss).join(", ")}`) : el("p", { class: "small lots-ready" }, icon("check"), " Intrants complets"),
      el("div", { class: "lots-move" }, at > 0 ? el("button", { type: "button", class: "btn small", "aria-label": `${r.id} vers ${LOT_STATES[ORDER[at - 1]].label}`, onClick: move(-1) }, "←") : null,
        at < ORDER.length - 1 ? el("button", { type: "button", class: "btn small", "aria-label": `${r.id} vers ${LOT_STATES[ORDER[at + 1]].label}`, onClick: move(1) }, "→") : null));
  }
  function drawView(p) {
    clear(view);
    const L = lotsOf(p), al = allocated(p), lim = programOf(p).rows.filter((r) => !r.off && Number.isFinite(r.limit));
    view.append(programTabs("lots"), el("div", { class: "page-head" }, el("h1", null, "Lots de travail"), el("p", { class: "muted" }, `${L.rows.length} lot${L.rows.length > 1 ? "s" : ""} · `,
      ...BUDGETS.flatMap((B) => { const r = lim.find((x) => x.kind === B.kind); return r ? [badge(`${B.fr} : ${fmt(al[B.id] || 0)} / ${fmt(r.limit)} ${r.unit || B.unit}`, (al[B.id] || 0) > r.limit ? "bad" : "ok"), " "] : []; }))));
    if (!L.rows.length) { view.append(el("p", { class: "muted" }, "Aucun lot : « Nouveau lot » dans le volet de gauche, ou l'exemple du Rover. Un lot nomme ses artéfacts, sa tranche de l'ICD et des exigences, ses critères chiffrés, sa part des budgets et son responsable — et donne la consigne d'une session 📐 DSG.")); return; }
    view.append(el("div", { class: "lots-board" }, ORDER.map((s) => { const S = LOT_STATES[s], rows = L.rows.filter((r) => r.state === s);
      return el("section", { class: "lots-col", style: { "--k": S.color }, "data-lots-col": s }, el("h3", null, icon(S.icon), ` ${S.label} `, el("small", { class: "muted" }, `${S.fr} · ${rows.length}`)), el("ul", null, rows.map((r) => card(p, r)))); })));
  }
  async function brief(p, r, how) {
    let skillsText = ""; try { const books = await loadSkills(lotSkillIds(p, r)); skillsText = skillsBlock(books, p, { files: false }); } catch (e) { /* the brief names the skills */ }
    /* the session leaves « vous êtes ici » : a point that holds the whole product, posed first when the product changed since (v0.327.0) */
    let posed = null; if (briefNeedsPoint(store.project)) store.writeHistory(`Consigne de ${r.id}`, (x) => { posed = addPoint(x, { kind: "lot", label: `Consigne de ${r.id} — ${r.title}`.slice(0, 120), by: (x.team && x.team.owner) || "", context: contextOf(x) }).point; });
    p = store.project; const h = historyOf(p), here = pointOf(h, h.head);
    const text = lotBrief(p, r.id, { skillsText, memory: aiBlock(p), point: here ? { id: here.id, label: here.label } : null });
    if (posed) toast(`Point ${posed.id} « ${posed.label} » posé : il tient tout le produit, la session en part.`, "info", 7000);
    if (how === "copy") { const ok = await copyText(text); toast(ok ? `Consigne copiée. Ouvrez une session « ${sessionTitle(p, r)} » et collez-la.` : "La copie n'a pas pris : téléchargez-la.", ok ? "success" : "warn", 9000); }
    else download(`${r.id} — consigne de la session.md`, text, "text/markdown");
  }
  function drawRight(p) {
    clear(right);
    const r = lotsOf(p).rows.find((x) => x.id === memo.sel);
    right.append(el("div", { class: "side-head" }, el("h2", null, r ? `${r.id} · ${r.title}` : "Un lot")));
    const body = el("div", { class: "side-scroll" }); right.append(body);
    if (!r) { body.append(el("p", { class: "muted small" }, "Choisissez un lot sur le tableau : ses intrants, sa consigne et son intégration se règlent ici.")); return; }
    const set = (label, patch) => commit(`${r.id} ${label}`, (x) => setLot(x, r.id, patch));
    const txt = (k, label, ph = "") => field(label, el("input", { type: "text", value: r[k] || "", placeholder: ph, [`data-lots-${k}`]: r.id, onChange: (e) => set(label.toLowerCase(), { [k]: e.target.value }) }));
    const chips = (k, items, text) => el("p", { class: "icd-links" }, items.map((v) => el("span", { class: "chip" }, `${text ? text(v) : v} `, el("button", { type: "button", class: "chip-x", "aria-label": `Retirer ${v}`, onClick: () => set(k, { [k]: (r[k] || []).filter((x) => x !== v) }) }, "×"))));
    body.append(el("div", { class: "side-section" }, el("h3", null, "Le lot"), txt("title", "Titre"), txt("goal", "But", "ce que le lot livre, en une phrase"),
      field("État", el("select", { onChange: (e) => set("état", { state: e.target.value }) }, ORDER.map((s) => opt(s, `${LOT_STATES[s].label} — ${LOT_STATES[s].fr}`, s === r.state)))),
      field("Responsable", el("div", { class: "lots-owner" }, el("select", { onChange: (e) => set("responsable", { owner: { ...(r.owner || {}), kind: e.target.value } }) }, Object.entries(OWNER_KINDS).map(([k, O]) => opt(k, O.fr, k === (r.owner || {}).kind))),
        el("input", { type: "text", value: (r.owner || {}).who || "", placeholder: "un rôle, un nom, une session", "data-lots-who": r.id, onChange: (e) => set("responsable", { owner: { ...(r.owner || {}), who: e.target.value } }) })))));
    const P = store.project, arts = Object.entries(ART_KINDS).flatMap(([k, K]) => (P[K.list] || []).map((x) => [`${k}:${x.id}`, `${K.fr} ${x.id} — ${x.name || ""}`]));
    const proposed = !(r.skills || []).length, sk = lotSkillIds(P, r);
    body.append(el("div", { class: "side-section" }, el("h3", null, "Ses intrants"),
      field("Artéfacts", el("select", { "data-lots-art": r.id, onChange: (e) => { if (e.target.value) set("artéfact", { artefacts: [...(r.artefacts || []), e.target.value] }); } }, opt("", "Ajouter un artéfact…", true), arts.filter(([k]) => !(r.artefacts || []).includes(k)).map(([k, t]) => opt(k, t, false)))),
      chips("artefacts", r.artefacts || []),
      field(`Skills${proposed ? " (proposés d'après les artéfacts)" : ""}`, el("select", { onChange: (e) => { if (e.target.value) set("skill", { skills: [...(r.skills || sk), e.target.value] }); } }, opt("", "Ajouter un skill…", true), SKILLS.filter((s) => !sk.includes(s.id)).map((s) => opt(s.id, s.fr, false)))),
      proposed ? el("p", { class: "icd-links" }, sk.map((s) => el("span", { class: "chip proposed", "data-tip": "Proposé : ajoutez ou retirez un skill pour fixer la liste" }, (skillMeta(s) || {}).fr || s))) : chips("skills", r.skills || [], (s) => (skillMeta(s) || {}).fr || s),
      field("Tranche de l'ICD", el("div", { class: "lots-icd" }, icdOf(P).rows.map((x) => el("label", { class: "small" }, el("input", { type: "checkbox", checked: (r.icd || []).includes(x.id), onChange: (e) => set("ICD", { icd: e.target.checked ? [...(r.icd || []), x.id] : (r.icd || []).filter((y) => y !== x.id) }) }), ` ${x.id} ${x.title}`)))),
      field("Exigences (clés)", el("input", { type: "text", value: (r.reqs || []).join(", "), placeholder: "DEMO2-31, DEMO2-43", "data-lots-reqs": r.id, onChange: (e) => set("exigences", { reqs: e.target.value }) })),
      el("ul", { class: "icd-checks small" }, lotLinks(P, r).filter((l) => !l.ok).map((l) => el("li", { class: "bad" }, icon("warning"), ` ${l.text}`)))));
    const acc = r.accept || [], setAcc = (i, k, v) => set("critère", { accept: acc.map((c, j) => (j === i ? { ...c, [k]: v } : c)) });
    body.append(el("div", { class: "side-section", "data-fold-note": `${acc.length}` }, el("h3", null, "Critères d'acceptation chiffrés"),
      el("table", { class: "icd-pins lots-accept" }, acc.map((c, i) => el("tr", null, el("td", null, c.id), el("td", null, el("input", { type: "text", value: c.text || "", "aria-label": `Critère ${c.id}`, onChange: (e) => setAcc(i, "text", e.target.value) })),
        el("td", null, el("select", { "aria-label": "Sens", onChange: (e) => setAcc(i, "op", e.target.value) }, ["≤", "≥", "=", "<", ">"].map((o) => opt(o, o, o === (c.op || "≤"))))),
        el("td", null, el("input", { type: "number", step: "any", value: Number.isFinite(c.value) ? c.value : "", "aria-label": "Valeur", onChange: (e) => setAcc(i, "value", e.target.value) })),
        el("td", null, el("input", { type: "text", value: c.unit || "", "aria-label": "Unité", onChange: (e) => setAcc(i, "unit", e.target.value) })),
        el("td", null, el("button", { type: "button", class: "chip-x", "aria-label": `Retirer ${c.id}`, onClick: () => set("critère retiré", { accept: acc.filter((_, j) => j !== i) }) }, "×"))))),
      btn("Ajouter un critère", () => set("critère", { accept: [...acc, { id: `C${acc.length + 1}`, text: "Nouveau critère", op: "≤" }] }), { small: true, icon: "plus" })));
    const lim = programOf(P).rows.filter((x) => !x.off && Number.isFinite(x.limit)), al = allocated(P);
    body.append(el("div", { class: "side-section" }, el("h3", null, "Sa part des budgets"), BUDGETS.map((B) => { const L = lim.find((x) => x.kind === B.kind), mine = (r.budgets || {})[B.id];
      return field(`${B.fr} (${(L && L.unit) || B.unit})${L ? ` — lots ${fmt(al[B.id] || 0)} / ${fmt(L.limit)}` : " — aucun budget au cadre"}`, el("input", { type: "number", step: "any", value: Number.isFinite(mine) ? mine : "", "data-lots-budget": B.id, onChange: (e) => set(`budget ${B.id}`, { budgets: { ...(r.budgets || {}), [B.id]: e.target.value } }) })); })));
    body.append(el("div", { class: "side-section" }, el("h3", null, "La consigne de la session"),
      el("p", { class: "small" }, el("b", null, sessionTitle(P, r)), el("br"), el("span", { class: "muted" }, `Branche : « ${branchOf(r)} »`)),
      el("p", { class: "muted small" }, "Tout ce que la session doit savoir : ses artéfacts, sa tranche de l'ICD et des exigences, ses critères, sa part des budgets, le cadre, les règles MUST de ses skills, la mémoire et les sources du projet, et comment rendre le travail en branche de l'Historique."),
      el("div", { class: "form-actions", style: { justifyContent: "flex-start" } }, btn("Copier la consigne", () => brief(P, r, "copy"), { small: true, primary: true, icon: "copy", cls: "lots-brief" }), btn(".md", () => brief(P, r, "file"), { small: true, icon: "download", tip: "La consigne en Markdown" })),
      txt("branch", "Nom de la branche", branchOf(r))));
    const C = integrationChecks(P, r);
    body.append(el("div", { class: "side-section", "data-fold-note": `${C.filter((c) => c.done).length} / ${C.length}` }, el("h3", null, "L'intégration, au retour de la branche"),
      el("ul", { class: "lots-checks" }, C.map((c) => el("li", { class: c.done ? "ok" : "", "data-lots-check": c.id }, el("label", { class: "small" }, el("input", { type: "checkbox", checked: !!c.done, onChange: async (e) => {
        if (!e.target.checked) { commit(`${r.id} : ${c.label} décochée`, (x) => tickCheck(x, r.id, c.id, { off: true })); return; } const by = await who(c.label); if (by) commit(`${r.id} : ${c.label}`, (x) => { tickCheck(x, r.id, c.id, { by }); if (c.id === "capitalize") capitalized(x, r, by); }); else draw(); } }),
        " ", c.hash ? el("a", { href: c.hash }, c.label) : el("b", null, c.label), el("span", { class: "muted" }, ` — ${c.why}`), c.done ? el("span", { class: "muted" }, ` (${c.done.by}, ${c.done.at})`) : null)))),
      el("div", { class: "form-actions" }, btn("Copier", () => { let c = null; commit(`${r.id} copié`, (x) => { c = copyLot(x, r.id); }); if (c) pick(c.id); }, { small: true, icon: "copy", tip: "La copie naît à Off, en Backlog, sans coches" }),
        btn("Retirer", () => { commit(`${r.id} retiré`, (x) => removeLot(x, r.id)); pick(null); }, { small: true, icon: "trash" }))));
  }
  function draw() {
    const p = store.project;
    if (!p) { clear(left); clear(right); clear(view); view.append(el("p", null, "Ouvrez un projet : ses lots s'affichent ici.")); setGuide([]); return; }
    drawLeft(p); drawView(p); drawRight(p);
    setGuide(lotsGuide(p).map((x) => ({ ...x, go: x.id ? () => pick(x.id) : null })));
  }
  const off = store.on("change", () => draw());
  draw();
  return () => off();
}

registerModule({ key: "lots", label: "Lots", icon: "branch", tip: "Les lots de travail : chacun ses artéfacts, ses skills, sa tranche de l'ICD et des exigences, ses critères chiffrés, sa part des budgets, son responsable — et la consigne de sa session", render });
