/* DynamiteOrbit.ai — Produit › Programme › Sources : the library of sources of the project (the step (3) of « Orchestrer un produit complet »,
   JP, 6 décembre 2026). Route : #/sources, #/sources/SRC-004. The usage followed : a project's reference list — each document with its
   designation and revision, how it was read, by whom and when, what it covers, what cites it.
   The three places of every studio. Left : a source added by its nature, the example, the guide. Centre : the sources grouped by nature — each
   with its reading as a coloured mark (the words of the register of sources), its file and its link, what cites it (a click goes there).
   Right : the source chosen — its words, its reading, its file (its name and SHA-256 : the file itself is never copied into the project). Each
   change is one undoable step. CONFIDENTIAL : the library lives in the project, never in the platform. Pure logic : core/project_sources.js. */

import { el, clear, btn, field, toast, badge, icon, onOff } from "../core/dom.js";
import { store } from "../core/store.js";
import { registerModule, setGuide } from "../core/app.js";
import { guideBox } from "../core/guide.js";
import { METHOD_HOW } from "../core/methods.js";
import { SOURCE_KINDS, SOURCE_HOW, howWord, sourcesOf, sourceCites, sourcesGuide, addSource, setSource, copySource, removeSource } from "../core/project_sources.js";
import { asExample, examplesIn, dropExample } from "../core/examples.js";
import { roverSources } from "../demo/demo_rover_sources.js";
import { programTabs } from "./program_tabs.js";

const memo = { sel: null };
const opt = (v, label, on) => el("option", { value: v, selected: on }, label);
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const kb = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1).replace(".", ",")} Mo` : `${Math.max(1, Math.round(n / 1024))} ko`);
const howBadge = (how) => badge(howWord(how), (METHOD_HOW[how] || METHOD_HOW.none).tone);

function render(main, args) {
  clear(main);
  const left = el("aside", { class: "side" }), view = el("div", { class: "page icd-page sources-page" }), right = el("aside", { class: "side right" });
  main.append(el("div", { class: "studio" }, left, el("div", { class: "viewport icd-view" }, view), right));
  if (args[0]) memo.sel = args[0];
  const commit = (label, fn) => store.commit(`Sources : ${label}`, fn);
  const pick = (id) => { memo.sel = id; try { history.replaceState(null, "", `#/sources${id ? `/${encodeURIComponent(id)}` : ""}`); } catch (e) { /* no history */ } draw(); };

  function drawLeft(p) {
    clear(left);
    const S = sourcesOf(p), ex = examplesIn(p).find((x) => x.kind === "sources");
    left.append(el("div", { class: "side-head" }, el("h2", null, "Sources")),
      el("div", { class: "side-actions" }, el("div", { class: "side-actions-row" },
        !S.rows.length ? btn("Exemple : le Rover", () => commit("exemple du Rover", (x) => { x.sources = asExample(roverSources(), "roverSources"); }), { icon: "sparkle", cls: "sources-example", tip: "Les sources fictives du Rover — à retirer quand les vraies arrivent" }) : null,
        ex ? btn("Retirer l'exemple", () => commit("exemple retiré", (x) => dropExample(x, "sources", "sources")), { icon: "trash", small: true }) : null)));
    const body = el("div", { class: "side-scroll" }); left.append(body);
    body.append(el("div", { class: "side-section", "data-fold-note": `${Object.keys(SOURCE_KINDS).length} natures` }, el("h3", null, "Ajouter une source"),
      el("div", { class: "icd-kinds" }, Object.entries(SOURCE_KINDS).map(([k, K]) => el("button", { type: "button", class: "icd-kind", style: { "--k": K.color }, "data-sources-add": k, "data-tip": K.hint, onClick: () => { let r = null; commit(`source ${K.label}`, (x) => { r = addSource(x, { kind: k }); }); if (r) pick(r.id); } }, icon(K.icon), el("b", null, K.label), el("small", null, K.fr)))),
      el("p", { class: "muted small" }, "Les documents sur lesquels la conception repose. Confidentielle, la bibliothèque vit dans le projet — son .dwiz, son Drive — jamais dans la plateforme ; un fichier est cité par son nom et son empreinte, jamais recopié. Une ligne de l'ICD, du cadre ou une règle maison cite une source par son id (SRC-001) ou par sa référence.")));
    const g = sourcesGuide(p); body.append(el("div", { class: "side-section", "data-fold-note": g.length ? `${g.length}` : "rien" }, el("h3", null, "À régler — le guide"), guideBox(g)));
  }
  function line(p, r) {
    const K = SOURCE_KINDS[r.kind] || SOURCE_KINDS.other, C = sourceCites(p, r);
    return el("li", { class: `icd-row${r.off ? " off" : ""}${memo.sel === r.id ? " on" : ""}`, style: { "--k": K.color }, "data-sources-row": r.id, onClick: () => pick(r.id) },
      el("div", { class: "icd-line" }, onOff(!r.off, (on) => commit(`${r.id} ${on ? "On" : "Off"}`, (x) => setSource(x, r.id, { off: !on })), r.id), el("b", null, r.id), el("span", null, ` ${r.title}`), howBadge(r.how),
        r.owned ? badge("copie au projet", "info") : null),
      el("p", { class: "icd-value" }, el("b", null, r.ref || "—"), el("span", { class: "muted small" }, ` · ${[r.publisher, r.by && `${r.by}${r.at ? `, ${r.at}` : ""}`].filter(Boolean).join(" · ") || "personne ne l'a encore lue"}`)),
      r.covers ? el("p", { class: "small" }, r.covers) : null,
      el("p", { class: "icd-links" }, r.file ? el("span", { class: "chip", "data-tip": r.file.sha256 ? `SHA-256 ${r.file.sha256}` : "" }, icon("folder"), ` ${r.file.name}${r.file.sha256 ? ` · ${r.file.sha256.slice(0, 10)}…` : ""}`) : null,
        r.link ? el("a", { class: "chip", href: r.link, target: "_blank", rel: "noopener", onClick: (e) => e.stopPropagation() }, icon("external"), " lien") : null,
        C.map((c) => el("a", { class: "chip ok", href: c.hash, "data-tip": `${c.label}${c.by === "ref" ? " (par sa référence)" : ""}`, onClick: (e) => e.stopPropagation() }, c.key))));
  }
  function drawView(p) {
    clear(view);
    const S = sourcesOf(p), live = S.rows.filter((r) => !r.off), counts = SOURCE_HOW.map((h) => [h, live.filter((r) => r.how === h).length]).filter(([, n]) => n);
    view.append(programTabs("sources"), el("div", { class: "page-head" }, el("h1", null, "Sources du projet"), el("p", { class: "muted" }, `${S.rows.length} source${S.rows.length > 1 ? "s" : ""} · `, ...counts.flatMap(([h, n]) => [howBadge(h), ` ${n} `]))));
    if (!S.rows.length) { view.append(el("p", { class: "muted" }, "Aucune source : ajoutez-en par nature dans le volet de gauche, ou chargez l'exemple du Rover.")); return; }
    for (const [k, K] of Object.entries(SOURCE_KINDS)) {
      const rows = S.rows.filter((r) => r.kind === k); if (!rows.length) continue;
      view.append(el("section", { class: "icd-group", style: { "--k": K.color }, "data-sources-kind": k }, el("h3", null, icon(K.icon), ` ${K.label} `, el("small", { class: "muted" }, `${K.fr} · ${rows.length}`)), el("ul", { class: "icd-rows" }, rows.map((r) => line(p, r)))));
    }
  }
  function fileInput(r) {
    const input = el("input", { type: "file", hidden: true, "data-sources-file": r.id, onChange: async (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      let sha = ""; try { sha = hex(await crypto.subtle.digest("SHA-256", await f.arrayBuffer())); } catch (err) { toast(`Empreinte non calculée : ${err.message}`, "warn"); }
      commit(`${r.id} : fichier ${f.name}`, (x) => setSource(x, r.id, { file: { name: f.name, sha256: sha, size: f.size } }));
      toast(`${f.name} cité par son nom et son empreinte — le fichier lui-même n'entre pas dans le projet : rangez-le dans le Drive du projet et collez son lien.`, "success", 9000); } });
    return el("div", { class: "form-actions", style: { justifyContent: "flex-start" } }, btn(r.file ? "Changer le fichier…" : "Citer le fichier…", () => input.click(), { small: true, icon: "folder", tip: "Son nom, sa taille et son empreinte SHA-256 — rien de son contenu" }),
      r.file ? btn("Retirer", () => commit(`${r.id} : fichier retiré`, (x) => setSource(x, r.id, { file: null })), { small: true, icon: "trash" }) : null, input,
      r.file ? el("p", { class: "muted small" }, `${r.file.name}${r.file.size ? ` · ${kb(r.file.size)}` : ""}${r.file.sha256 ? ` · SHA-256 ${r.file.sha256}` : ""}`) : null);
  }
  function drawRight(p) {
    clear(right);
    const r = sourcesOf(p).rows.find((x) => x.id === memo.sel);
    right.append(el("div", { class: "side-head" }, el("h2", null, r ? `${r.id} · ${(SOURCE_KINDS[r.kind] || {}).label || r.kind}` : "Une source")));
    const body = el("div", { class: "side-scroll" }); right.append(body);
    if (!r) { body.append(el("p", { class: "muted small" }, "Choisissez une source au centre : sa référence, sa lecture, son fichier et ce qui la cite se règlent ici.")); return; }
    const set = (label, patch) => commit(`${r.id} ${label}`, (x) => setSource(x, r.id, patch));
    const txt = (k, label, ph = "") => field(label, el("input", { type: "text", value: r[k] || "", placeholder: ph, [`data-sources-${k}`]: r.id, onChange: (e) => set(label.toLowerCase(), { [k]: e.target.value }) }));
    body.append(el("div", { class: "side-section" }, el("h3", null, "Le document"),
      field("Nature", el("select", { onChange: (e) => set("nature", { kind: e.target.value }) }, Object.entries(SOURCE_KINDS).map(([k, K]) => opt(k, `${K.label} — ${K.fr}`, k === r.kind)))),
      txt("title", "Titre"), txt("ref", "Référence", "désignation, révision — ICD-OEM-012 rév. C"), txt("publisher", "Éditeur", "le fabricant, l'OEM, l'organisme"), txt("covers", "Ce qu'elle couvre", "le composant, les articles, les sujets"),
      el("div", { class: "icd-sure" }, onOff(!!r.owned, (on) => set(on ? "copie au projet" : "sans copie", { owned: on }), "Le projet possède sa copie"), el("span", { class: "small" }, r.owned ? " Le projet possède sa copie" : " Citée par sa désignation"))));
    body.append(el("div", { class: "side-section" }, el("h3", null, "Sa lecture"),
      field("Comment elle a été lue", el("select", { "data-sources-how": r.id, onChange: (e) => set("lecture", { how: e.target.value }) }, SOURCE_HOW.map((h) => opt(h, `${METHOD_HOW[h].label} — ${METHOD_HOW[h].text}`, h === r.how)))),
      txt("by", "Lue par"), field("Le", el("input", { type: "date", value: r.at || "", onChange: (e) => set("date", { at: e.target.value }) })),
      el("p", { class: "muted small" }, "Une réponse d'IA ne dit jamais qu'une source a été lue : la lecture est celle qu'une personne écrit ici.")));
    body.append(el("div", { class: "side-section" }, el("h3", null, "La retrouver"), txt("link", "Lien (Drive du projet)", "https://drive.google.com/…"), fileInput(r), txt("note", "Note")));
    const C = sourceCites(p, r);
    body.append(el("div", { class: "side-section", "data-fold-note": `${C.length}` }, el("h3", null, "Ce qui la cite"),
      C.length ? el("ul", { class: "icd-checks small" }, C.map((c) => el("li", { class: "ok" }, icon("link"), " ", el("a", { href: c.hash }, c.label), c.by === "ref" ? el("span", { class: "muted" }, " — par sa référence") : null)))
        : el("p", { class: "muted small" }, `Rien encore : une ligne de l'ICD, du cadre, une exigence ou une règle maison la cite en écrivant « ${r.id} »${r.ref && r.ref.length >= 5 ? ` ou « ${r.ref} »` : ""}.`),
      el("div", { class: "form-actions" }, btn("Copier", () => { let c = null; commit(`${r.id} copiée`, (x) => { c = copySource(x, r.id); }); if (c) pick(c.id); }, { small: true, icon: "copy", tip: "La copie naît à Off, non lue" }),
        btn("Retirer", () => { commit(`${r.id} retirée`, (x) => removeSource(x, r.id)); pick(null); }, { small: true, icon: "trash" }))));
  }
  function draw() {
    const p = store.project;
    if (!p) { clear(left); clear(right); clear(view); view.append(el("p", null, "Ouvrez un projet : ses sources s'affichent ici.")); setGuide([]); return; }
    drawLeft(p); drawView(p); drawRight(p);
    setGuide(sourcesGuide(p).map((x) => ({ ...x, go: x.id ? () => pick(x.id) : null })));
  }
  const off = store.on("change", () => draw());
  draw();
  return () => off();
}

registerModule({ key: "sources", label: "Sources", icon: "library", tip: "La bibliothèque de sources du projet : fiches techniques, normes possédées, documents de l'OEM — comment chacune a été lue, par qui, quand, ce qui la cite", render });
