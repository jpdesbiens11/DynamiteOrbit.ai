/* DynamiteOrbit.ai — Produit › Mémoire : what was done, decided, rejected, put aside, the work queue and the open questions of the project
   (JP, 29 novembre 2026 : « un log de mémoire extensif… comme un stagiaire se rappellerait du projet au fil du temps… un petit résumé exécutif
   comme un mini scrum en début de session » ; par menu : « Dans le .dwiz », « Par genre », « La mémoire de l'écran » ; puis « comment le user
   peut jeter un œil à ce qu'il y a dans la mémoire et que ce soit facile à naviguer même si c'est seulement dans le .wiz »).
   Route : #/memory, #/memory/M-024 (an entry), #/memory/<vue>/<clé> (a view, filtered : « artefact/part:ID »).
   The three places of every studio. Left, what one writes : an entry — its kind (a pictogram, a colour), its title, why, what it is linked to
   (the one drop-down list of the artefacts), the fields of its kind — and the filters ; the guide. Centre, what one looks at : the card of the
   mini-scrum (core/memory_card.js), then the entries, found by words, in four views — by kind (the default), day by day, along the structure of
   the product, by branch of the Historique. Right, what one gets : the card of the entry chosen (edit it, close it, reopen it — nothing is
   ever deleted) and what leaves (for an AI, memory.md, the card as an image). Every change is one undoable step. Pure logic : core/memory.js. */

import { el, clear, btn, field, toast, download, copyText, icon, onOff } from "../core/dom.js";
import { store } from "../core/store.js";
import { registerModule, setGuide, app } from "../core/app.js";
import { guideBox } from "../core/guide.js";
import { pickList } from "../core/pick_list.js";
import { partsGroups, asmGroups, boardGroups } from "../core/artefact_groups.js";
import { MEM_KINDS, KIND_ORDER, DONE, CLOSE_WORDS, memoryOf, addEntry, editEntry, closeEntry, reopenEntry, moveNext, scrumOf, searchMemory, byDay, byArtefact, byBranch, memoryGuide, memoryMd, isOpen, recentFirst, SHOW_MAX, linkLabel } from "../core/memory.js";
import { scrumSvg, shortDay } from "../core/memory_card.js";
import { kindBadge, entryRow, linkChips, cardImg, gauge } from "../core/memory_bits.js";
import { openMemoryAi } from "./memory_ai.js";
import { resumeButton } from "../core/memory_ui.js";
import { AUTO_EVENTS, autoOn, byOrbit } from "../core/memory_auto.js";
import { FOOT_NOTE } from "../core/brand.js";
import { lessonHint, lessonGuide } from "../core/lessons.js";
import { lessonSection } from "./lesson_card.js";

const VIEWS = { kind: "Par genre", day: "Fil du temps", artefact: "Par artéfact", branch: "Par branche" };
const enc = encodeURIComponent;
const group = (label, content) => el("div", { class: "field" }, el("span", { class: "field-label" }, label), content);      // a field that holds buttons : not a <label>, whose click would press the first one
const fileBase = (p) => String((p && p.name) || "projet").replace(/[\\/:*?"<>|]+/g, "-").trim();
const who = (p) => (p && p.team && p.team.owner) || "";
/** The groups of the drop-down list that links an entry : parts by process, assemblies, boards, the software, the requirements, the points. */
export function linkGroups(p) {
  const reqs = ((p.reqs && p.reqs.rows) || []).map((r) => r.key || r.external_id).filter(Boolean), pts = (((p.history || {}).points) || []).slice().sort((a, b) => b.n - a.n);
  return [...partsGroups(p.parts || [], "part"), ...asmGroups(p.assemblies || [], "assembly"), ...boardGroups(p.boards || [], "board"),
    ...((p.software || []).length ? [{ label: "Logiciel", color: "#0891b2", items: [{ id: "sw", title: "Le logiciel du projet", sub: "sw", icon: "code" }] }] : []),
    ...(reqs.length ? [{ label: "Exigences", color: "#7c3aed", items: reqs.map((k) => ({ id: `req:${k}`, title: k, sub: "exigence", icon: "report" })) }] : []),
    ...(pts.length ? [{ label: "Points de l'Historique", color: DONE.color, items: pts.map((q) => ({ id: `point:${q.id}`, title: `${q.id} — ${q.label || ""}`, sub: q.branch || "MAIN", icon: "history" })) }] : [])];
}

function render(main, args) {
  clear(main);
  const left = el("aside", { class: "side" }), view = el("div", { class: "viewport mem-view" }), right = el("aside", { class: "side right" });
  main.append(el("div", { class: "studio" }, left, view, right));
  const st = { sel: null, view: "kind", key: "", q: "", closed: false, orbit: true, all: false, branch: "", draft: { kind: "next", title: "", why: "", links: [] }, cell: null };
  if (/^M-\d+$/.test(args[0] || "")) st.sel = args[0]; else if (VIEWS[args[0]]) { st.view = args[0]; st.key = args[1] || ""; }
  const mark = () => { try { history.replaceState(null, "", `#/memory${st.sel ? `/${st.sel}` : st.view !== "kind" ? `/${st.view}${st.key ? `/${enc(st.key)}` : ""}` : ""}`); } catch (e) { /* no history */ } };
  const pick = (e) => { st.sel = e.id; mark(); draw(); };
  const commit = (label, fn) => store.commit(label, fn);

  /* ---------- left : write an entry, the filters, the guide ---------- */
  function add() {
    const d = st.draft, p = store.project; if (!d.title.trim()) { const f = left.querySelector("[data-memory-title]"); if (f) { f.focus(); f.classList.add("need"); } toast("Un titre court d'abord : ce que c'est, en quelques mots.", "warn"); return; }
    const head = ((p.history || {}).points || []).find((q) => q.id === (p.history || {}).head);
    let made = null; commit(`Mémoire : ${MEM_KINDS[d.kind].label.toLowerCase()} — ${d.title.trim()}`, (x) => { const e0 = { ...d, by: d.by || who(x), branch: d.branch === undefined ? (head && head.branch !== "MAIN" ? head.branch : "") : d.branch }, lesson = lessonHint(e0, x, "cite"); made = addEntry(x, { ...e0, ...(lesson ? { lesson } : {}) }); });
    st.draft = { kind: d.kind, title: "", why: "", links: [] }; if (made) st.sel = made.id; mark(); draw();
    toast(`${made.id} écrite dans la mémoire du projet.`, "success");
  }
  function drawLeft(p) {
    clear(left); const d = st.draft;
    left.append(el("div", { class: "side-head" }, el("h2", null, "Mémoire")),
      el("div", { class: "side-actions" }, el("div", { class: "side-actions-row" }, btn("Écrire une entrée", () => { const f = left.querySelector("[data-memory-title]"); if (f) f.focus(); }, { primary: true, icon: "notebook", tip: "Une décision, une idée écartée, une prochaine action, une question : ce que le projet doit retenir" }),
        btn("Lire une réponse d'IA", () => openMemoryAi(), { icon: "sparkle", tip: "La mémoire pour une IA, et ses entrées rapportées : aperçu, puis une seule étape annulable (le bouton « IA » de la tête du volet fait de même)" }),
        resumeButton())));
    const body = el("div", { class: "side-scroll" }); left.append(body);
    const kinds = el("div", { class: "mem-kinds", role: "radiogroup", "aria-label": "Genre de l'entrée" }, KIND_ORDER.map((k) => el("button", { type: "button", role: "radio", "aria-checked": d.kind === k ? "true" : "false", class: `mem-kind${d.kind === k ? " on" : ""}`, style: { "--g": MEM_KINDS[k].color }, "data-memory-kind": k,
      onClick: () => { d.kind = k; drawLeft(store.project); } }, kindBadge(k), el("span", null, MEM_KINDS[k].label), MEM_KINDS[k].gtd ? el("small", null, MEM_KINDS[k].gtd) : null)));
    const title = el("input", { type: "text", value: d.title, maxlength: "160", placeholder: "En quelques mots : ce que c'est", "data-memory-title": "", onInput: (e) => { d.title = e.target.value; e.target.classList.remove("need"); }, onKeydown: (e) => { if (e.key === "Enter") { e.preventDefault(); add(); } } });
    const why = el("textarea", { rows: "3", placeholder: "Pourquoi — la raison, ce qui a été vu (la dictée du système tape ici)", "data-memory-why": "", onInput: (e) => { d.why = e.target.value; } }, d.why);
    const extra = kindFields(d, () => drawLeft(store.project));
    const links = el("div", { class: "mem-draft-links" }, linkChips({ links: d.links }, p, { remove: (l) => { d.links = d.links.filter((x) => x !== l); drawLeft(store.project); } }),
      pickList({ label: "Rattacher à", value: "", groups: linkGroups(p), empty: "Ajouter un lien…", onPick: (id) => { if (!d.links.includes(id)) d.links.push(id); drawLeft(store.project); } }));
    body.append(el("div", { class: "side-section", "data-fold-note": MEM_KINDS[d.kind].label }, el("h3", null, "Écrire une entrée"), kinds, field("Titre", title), field("Pourquoi", why), ...extra,
      group("Rattacher à — une pièce, un assemblage, une carte, une exigence, un point", links), el("div", { class: "form-actions" }, btn("Écrire dans la mémoire", add, { primary: true, icon: "check" }))));
    const branches = byBranch(p).map((g) => g.branch).filter(Boolean);
    body.append(el("div", { class: "side-section", "data-fold-note": st.closed || st.branch ? "filtrée" : "tout" }, el("h3", null, "Ce qui se montre"),
      el("label", { class: "toggle-line" }, el("input", { type: "checkbox", checked: st.closed, "data-memory-closed": "", onChange: (e) => { st.closed = e.target.checked; draw(); } }), " Les entrées fermées aussi (faites, répondues, remises en question)"),
      el("label", { class: "toggle-line" }, el("input", { type: "checkbox", checked: st.orbit, "data-memory-orbit": "", onChange: (e) => { st.orbit = e.target.checked; draw(); } }), ` Les entrées écrites par Orbit (${memoryOf(p).filter(byOrbit).length})`),
      branches.length ? field("Branche de l'Historique", el("select", { "data-memory-branch": "", onChange: (e) => { st.branch = e.target.value; draw(); } }, el("option", { value: "" }, "Toutes"), branches.map((b) => el("option", { value: b, selected: st.branch === b }, b)))) : null));
    body.append(el("div", { class: "side-section", "data-memory-auto": "", "data-fold-note": autoOn(p) ? "On" : "Off" }, el("h3", null, "Orbit écrit seul"),
      el("div", { class: "toggle-line" }, onOff(autoOn(p), (v) => store.commit(`Mémoire : Orbit ${v ? "écrit" : "n'écrit plus"} seul`, (x) => { if (v) delete x.memoryAuto; else x.memoryAuto = false; }), "L'écriture par Orbit"), el("span", null, autoOn(p) ? " On" : " Off")),
      el("p", { class: "muted small" }, `Aux moments où une décision se prend dans l'outil, Orbit écrit l'entrée lui-même, signée « Orbit », dans l'étape qui la prend (Ctrl + Z défait les deux) : ${Object.values(AUTO_EVENTS).map((x) => x.label).join(", ")}. Ce qui a changé reste l'Historique ; ajoutez le pourquoi sur l'entrée.`)));
    const g = [...memoryGuide(p), ...lessonGuide(p)]; body.append(el("div", { class: "side-section", "data-fold-note": g.length ? String(g.length) : "rien" }, el("h3", null, "À régler — le guide"), guideBox(g, { go: (x) => { if (x.id) pick({ id: x.id }); }, quiet: "La mémoire est en ordre." })));
  }
  /** The fields of a kind : whom one waits for and until when, when to reopen, the options seen, the numbers of a question. */
  function kindFields(d, redraw) {
    void redraw;
    if (d.kind === "waiting") return [field("En attente de", el("input", { type: "text", value: d.on || "", placeholder: "qui", onInput: (e) => { d.on = e.target.value; } })), field("Pour le", el("input", { type: "date", value: d.due || "", onInput: (e) => { d.due = e.target.value; } }))];
    if (d.kind === "parked") return [field("À rouvrir quand", el("input", { type: "text", value: d.reopen || "", placeholder: "une date, un événement", onInput: (e) => { d.reopen = e.target.value; } }))];
    if (d.kind === "decided") return [field("Options vues (une par ligne, la retenue marquée d'un *)", el("textarea", { rows: "2", placeholder: "Câble plié : +109 mm\n* Pigtail + cosse 90° : +54,5 mm", onInput: (e) => { const L = e.target.value.split("\n").map((s) => s.trim()).filter(Boolean); d.options = L.map((s) => s.replace(/^\*\s*/, "")); const i = L.findIndex((s) => s.startsWith("*")); d.chosen = i >= 0 ? i + 1 : undefined; } }))];
    if (d.kind === "question") return [el("div", { class: "mem-gauge-in" }, field("On tient", el("input", { type: "number", step: "any", onInput: (e) => { d.gauge = { ...(d.gauge || {}), have: Number(e.target.value) }; } })), field("Demandé", el("input", { type: "number", step: "any", onInput: (e) => { d.gauge = { ...(d.gauge || {}), need: Number(e.target.value) }; } })), field("Unité", el("input", { type: "text", maxlength: "8", onInput: (e) => { d.gauge = { ...(d.gauge || {}), unit: e.target.value }; } })))];
    return [];
  }

  /* ---------- centre : the card, the views ---------- */
  function shownList(p) {
    let L = memoryOf(p); if (!st.closed) L = L.filter(isOpen); if (!st.orbit) L = L.filter((e) => !byOrbit(e)); if (st.branch) L = L.filter((e) => e.branch === st.branch);
    return searchMemory(L, st.q);
  }
  function drawCentre(p) {
    clear(view); const page = el("div", { class: "page mem-page" }); view.append(page);
    page.append(cardImg(scrumOf(p)));
    const search = el("input", { type: "search", value: st.q, placeholder: "Chercher : pigtail, 360 A, P13, REQ-003, M-024…", "aria-label": "Chercher dans la mémoire", "data-memory-search": "", onInput: (e) => { st.q = e.target.value; drawViews(p, holder); } });
    const tabs = el("div", { class: "mem-tabs", role: "tablist", "aria-label": "Vues de la mémoire" }, Object.entries(VIEWS).map(([k, label]) => el("button", { type: "button", role: "tab", "aria-selected": st.view === k ? "true" : "false", class: st.view === k ? "on" : "", "data-memory-view": k,
      onClick: () => { st.view = k; st.key = ""; st.cell = null; mark(); drawCentre(store.project); } }, label)));
    const holder = el("div", { class: "mem-views" });
    page.append(el("div", { class: "mem-bar" }, el("label", { class: "mem-search" }, icon("search"), search), tabs), holder);
    drawViews(p, holder);
  }
  function drawViews(p, holder) {
    const R = recentFirst(shownList(p), st.all), L = R.shown; clear(holder);
    if (!memoryOf(p).length) { holder.append(el("div", { class: "mem-empty" }, el("h3", null, "La mémoire est vide"), el("p", null, "Écrivez la prochaine action, ou la dernière décision et pourquoi : le mini-scrum se remplit de ce que vous écrivez, et voyage dans le .dwiz avec le projet."))); return; }
    if (!L.length) { holder.append(el("p", { class: "muted" }, "Aucune entrée ne répond à cette recherche ou à ces filtres.")); return; }
    const row = (e) => entryRow(e, p, { onPick: pick, selected: st.sel === e.id });
    if (R.total > SHOW_MAX) holder.append(el("div", { class: "mem-cap", "data-memory-cap": "" }, icon("history"), el("span", { class: "grow" }, st.all ? `Toute l'histoire : les ${R.total} entrées.` : `Les ${SHOW_MAX} entrées les plus récentes sur ${R.total} — chaque entrée porte sa date ; « Fil du temps » les range jour par jour.`),
      btn(st.all ? `Seulement les ${SHOW_MAX} plus récentes` : `Tout voir (${R.total})`, () => { st.all = !st.all; drawViews(store.project, holder); }, { small: true, primary: !st.all })));
    if (st.view === "kind") {
      const groups = KIND_ORDER.filter((k) => L.some((e) => e.kind === k));
      holder.append(el("div", { class: "mem-board" }, groups.map((k) => { const items = L.filter((e) => e.kind === k), K = MEM_KINDS[k];
        return el("section", { class: "mem-group", style: { "--g": K.color }, "data-memory-group": k }, el("div", { class: "mem-group-head" }, kindBadge(k, false), el("h3", null, K.group), el("span", { class: "mem-count" }, String(items.length))), items.map(row)); })));
      const pts = ((p.history || {}).points || []).slice().sort((a, b) => b.n - a.n).slice(0, 12);
      if (pts.length) holder.append(el("section", { class: "mem-done", style: { "--g": DONE.color } }, el("div", { class: "mem-group-head" }, kindBadge("done", false), el("h3", null, DONE.group), el("a", { class: "btn btn-small", href: "#/history" }, icon("history"), "Historique")),
        el("div", { class: "mem-points" }, pts.map((q) => el("a", { class: `mem-point${q.id === (p.history || {}).head ? " here" : ""}`, href: `#/history/${enc(q.id)}`, "data-tip": q.label }, el("b", null, q.id), el("span", null, q.label || ""), el("small", null, `${shortDay(q.at)} · ${q.branch || "MAIN"}`))))));
    } else if (st.view === "day") {
      const D = byDay(p, L), cell = st.cell;
      holder.append(el("div", { class: "mem-matrix-wrap" }, el("table", { class: "mem-matrix", "data-memory-matrix": "" }, el("thead", null, el("tr", null, el("th"), D.days.map((d) => el("th", null, shortDay(d))))),
        el("tbody", null, D.rows.map((r) => el("tr", null, el("th", null, kindBadge(r.kind), r.kind === "done" ? DONE.label : MEM_KINDS[r.kind].label), r.counts.map((n, i) => el("td", null, n ? el("button", { type: "button", class: `mem-dot${n >= 5 ? " big" : n >= 3 ? " mid" : ""}${cell && cell.kind === r.kind && cell.day === D.days[i] ? " on" : ""}`, style: { "--g": (MEM_KINDS[r.kind] || DONE).color }, "aria-label": `${n} le ${D.days[i]}`,
          onClick: () => { st.cell = { kind: r.kind, day: D.days[i] }; drawViews(store.project, holder); } }, String(n)) : null))))))));
      if (cell && cell.kind === "done") holder.append(el("div", { class: "mem-list" }, ((p.history || {}).points || []).filter((q) => String(q.at).startsWith(cell.day)).map((q) => el("a", { class: "mem-item", href: `#/history/${enc(q.id)}`, style: { "--g": DONE.color } }, kindBadge("done"), el("span", { class: "mem-item-body" }, el("span", { class: "mem-item-title" }, el("b", { class: "mem-id" }, q.id), " ", q.label))))));
      else holder.append(el("div", { class: "mem-list" }, (cell ? L.filter((e) => e.kind === cell.kind && String(e.at).startsWith(cell.day)) : L.slice().sort((a, b) => String(b.at).localeCompare(String(a.at)))).map(row)));
    } else if (st.view === "artefact") {
      const nodeEl = (n) => el("li", { class: st.key === n.key ? "on" : "" }, el("button", { type: "button", class: "mem-node", "data-memory-node": n.key, onClick: () => { st.key = n.key; mark(); drawViews(store.project, holder); } }, el("span", { class: "mem-node-name" }, n.label),
        el("span", { class: "mem-tags" }, KIND_ORDER.map((k) => { const c = n.entries.filter((e) => e.kind === k).length + n.children.reduce((s, x) => s + count(x, k), 0); return c ? el("i", { class: "mem-tag", style: { "--g": MEM_KINDS[k].color }, "data-tip": MEM_KINDS[k].label }, String(c)) : null; }))),
        n.children.length ? el("ul", null, n.children.map(nodeEl)) : null);
      const count = (n, k) => n.entries.filter((e) => e.kind === k).length + n.children.reduce((s, x) => s + count(x, k), 0);
      const tree = byArtefact(p, L), find = (ns) => { for (const n of ns) { if (n.key === st.key) return n; const f = find(n.children); if (f) return f; } return null; }, chosen = st.key ? find(tree) : null;
      const all = (n) => [...n.entries, ...n.children.flatMap(all)];
      holder.append(el("div", { class: "mem-split" }, el("ul", { class: "mem-tree", "data-memory-tree": "" }, tree.map(nodeEl)),
        el("div", { class: "mem-list" }, chosen ? [el("h4", null, chosen.label), ...[...new Map(all(chosen).map((e) => [e.id, e])).values()].map(row)] : el("p", { class: "muted small" }, "Choisissez une pièce, un assemblage, une carte ou une exigence : ses entrées viennent ici, avec celles de ce qu'il contient."))));
    } else {
      holder.append(el("div", { class: "mem-board" }, byBranch(p, L).map((g) => el("section", { class: "mem-group", style: { "--g": "#475569" } }, el("div", { class: "mem-group-head" }, icon("branch"), el("h3", null, g.branch || "Sans branche"), el("span", { class: "mem-count" }, String(g.entries.length))), g.entries.map(row)))));
    }
  }

  /* ---------- right : the entry chosen, what leaves ---------- */
  function drawRight(p) {
    clear(right); const e = memoryOf(p).find((x) => x.id === st.sel) || null;
    right.append(el("div", { class: "side-head" }, el("h2", null, e ? `${e.id} · ${MEM_KINDS[e.kind].label}` : "Une entrée")));
    const body = el("div", { class: "side-scroll" }); right.append(body);
    if (!e) body.append(el("p", { class: "muted small" }, "Choisissez une entrée : la modifier, la rattacher, la fermer (faite, répondue, remise en question) ou la rouvrir. Rien ne s'efface."));
    else body.append(entryCard(p, e), lessonSection(p, e));
    body.append(el("div", { class: "side-section", "data-fold-note": "IA, .md, image" }, el("h3", null, "Ce qui sort"),
      el("div", { class: "row-btns" }, btn("Pour une IA…", () => openMemoryAi(), { icon: "sparkle", small: true, tip: "La mémoire, la consigne et le format des entrées ; la réponse revient avec un aperçu" }),
        btn("memory.md", () => download(`${fileBase(p)} — mémoire.md`, memoryMd(p, { foot: FOOT_NOTE }), "text/markdown"), { icon: "download", small: true, tip: "La mémoire en Markdown : le mini-scrum, puis les entrées par genre" }),
        btn("Carte (.svg)", () => download(`${fileBase(p)} — mini-scrum.svg`, scrumSvg(scrumOf(p)), "image/svg+xml"), { icon: "download", small: true, tip: "La carte du mini-scrum en image (SVG)" })),
      el("p", { class: "muted small" }, "La mémoire vit dans le .dwiz du projet, section « memory », juste après la description : elle voyage avec lui, dans la sauvegarde, le dossier complet et vers une IA. Revenir à un point de l'Historique ne la change pas.")));
  }
  function entryCard(p, e) {
    const K = MEM_KINDS[e.kind], set = (patch, label) => commit(`Mémoire : ${e.id} — ${label}`, (x) => { editEntry(x, e.id, patch); });
    const title = el("input", { type: "text", value: e.title, maxlength: "160", "data-memory-edit": "title", onChange: (ev) => set({ title: ev.target.value }, "titre") });
    const why = el("textarea", { rows: "4", "data-memory-edit": "why", onChange: (ev) => set({ why: ev.target.value }, "pourquoi") }, e.why || "");
    const closeBtn = K.close ? btn(K.close, () => commit(`Mémoire : ${e.id} ${CLOSE_WORDS[K.closeHow]}`, (x) => { closeEntry(x, e.id, K.closeHow, { by: who(x) }); }), { icon: "check", small: true, primary: e.kind === "next" || e.kind === "question" }) : null;
    return el("div", { class: "mem-entry", style: { "--g": K.color }, "data-memory-card-entry": e.id },
      el("div", { class: "mem-entry-head" }, kindBadge(e.kind, false), el("div", null, el("b", null, K.group), el("small", { class: "muted" }, `${shortDay(e.at)}${e.by ? ` · ${e.by}${e.how === "menu" ? " par menu" : e.how === "message" ? " par message" : ""}` : ""}${e.edited ? ` · modifiée ${shortDay(e.edited)}` : ""}`))),
      e.closed ? el("p", { class: "mem-closed-line" }, icon("check"), ` ${CLOSE_WORDS[e.closed.how] || "fermée"} le ${shortDay(e.closed.at)}${e.closed.by ? ` par ${e.closed.by}` : ""}${e.closed.note ? ` — ${e.closed.note}` : ""}`) : null,
      field("Titre", title), field("Pourquoi", why),
      e.options ? el("div", { class: "mem-options" }, el("small", { class: "muted" }, "Options vues"), e.options.map((o, i) => el("div", { class: `mem-option${i + 1 === e.chosen ? " won" : ""}` }, i + 1 === e.chosen ? icon("check") : icon("cross"), el("span", null, o)))) : null,
      e.gauge ? gauge(e.gauge) : null,
      e.kind === "waiting" ? el("p", { class: "small" }, `En attente de ${e.on || "?"}${e.due ? `, pour le ${shortDay(e.due)}` : ""}`) : null,
      e.reopen ? el("p", { class: "small" }, `À rouvrir : ${e.reopen}`) : null,
      group("Rattachée à", el("div", { class: "mem-draft-links" }, linkChips(e, p, { remove: (l) => set({ links: (e.links || []).filter((x) => x !== l) }, `lien ${linkLabel(p, l)} retiré`) }),
        pickList({ label: "Rattacher à", value: "", groups: linkGroups(p), empty: "Ajouter un lien…", onPick: (id) => set({ links: [...(e.links || []), id] }, `rattachée à ${linkLabel(p, id)}`) }))),
      el("div", { class: "row-btns" }, e.closed ? btn("Rouvrir", () => commit(`Mémoire : ${e.id} rouverte`, (x) => { reopenEntry(x, e.id); }), { icon: "undo", small: true }) : closeBtn,
        e.kind === "next" && !e.closed ? btn("", () => commit(`Mémoire : ${e.id} monte dans la file`, (x) => { moveNext(x, e.id, -1); }), { icon: "chevron-down", small: true, cls: "mem-up", tip: "Monter dans la file" }) : null,
        e.kind === "next" && !e.closed ? btn("", () => commit(`Mémoire : ${e.id} descend dans la file`, (x) => { moveNext(x, e.id, 1); }), { icon: "chevron-down", small: true, tip: "Descendre dans la file" }) : null));
  }

  function draw() {
    const p = store.project;
    if (!p) { clear(left); clear(right); clear(view); view.append(el("div", { class: "page" }, el("p", null, "Ouvrez un projet : sa mémoire s'affiche ici."))); setGuide([]); return; }
    if (st.sel && !memoryOf(p).some((e) => e.id === st.sel)) st.sel = null;
    drawLeft(p); drawCentre(p); drawRight(p);
    setGuide([...memoryGuide(p), ...lessonGuide(p)].map((x) => ({ ...x, go: () => { if (x.id) pick({ id: x.id }); else { const f = left.querySelector("[data-memory-title]"); if (f) f.focus(); } } })));
  }
  const off = store.on("change", () => draw());
  draw();
  return () => { off(); };
}

registerModule({ key: "memory", label: "Mémoire", icon: "notebook", tip: "La mémoire du projet : décidé, écarté, mis de côté, la file de travail, les questions ouvertes — et le mini-scrum pour reprendre", render });
app.memoryAi = () => openMemoryAi();
