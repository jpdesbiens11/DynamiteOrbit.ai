/* DynamiteOrbit.ai — Produit › ICD : the interface between the product and the OEM that integrates it (JP, 5 décembre 2026 : « l'interface avec
   l'OEM — enveloppe (STEP), fixations, connecteurs et brochage, alimentation, bus, environnement, CEM, sécurité ; chaque ligne avec sa source,
   gelée et versionnée comme une révision, reliée aux exigences, aux interfaces et aux connecteurs des cartes »). Route : #/icd, #/icd/ICD-004.
   The three places of every studio. Left, what one writes : the document (its title, the OEM), a line added by its nature — a pictogram and a
   colour per nature —, the freeze of the revision, the example ; the guide. Centre, what one looks at : the lines grouped by nature, each with its
   value, its source, whether a person confirmed it, what it is tied to in the product (green when it holds, red when it does not). Right, what
   one sets : the line chosen — its words, its confirmation, its requirements, its link to a part and an interface, to a connector of a board and
   its pinout — and the frozen revisions. Each change is one undoable step ; a frozen revision never changes. Pure logic : core/icd.js. */

import { el, clear, btn, field, toast, badge, icon, onOff, promptBox } from "../core/dom.js";
import { store } from "../core/store.js";
import { registerModule, setGuide } from "../core/app.js";
import { guideBox } from "../core/guide.js";
import { ICD_KINDS, ICD_STATES, icdOf, icdState, icdLinks, icdGuide, addRow, setRow, copyRow, removeRow, freezeIcd } from "../core/icd.js";
import { asExample, examplesIn, dropExample } from "../core/examples.js";
import { roverIcd } from "../demo/demo_rover_icd.js";
import { stepSpec, notRead } from "../core/importer.js";

const memo = { sel: null };
const opt = (v, label, on) => el("option", { value: v, selected: on }, label);
function render(main, args) {
  clear(main);
  const left = el("aside", { class: "side" }), view = el("div", { class: "page icd-page" }), right = el("aside", { class: "side right" });
  main.append(el("div", { class: "studio" }, left, el("div", { class: "viewport icd-view" }, view), right));
  if (args[0]) memo.sel = args[0];
  const commit = (label, fn) => store.commit(`ICD : ${label}`, fn);
  const pick = (id) => { memo.sel = id; try { history.replaceState(null, "", `#/icd${id ? `/${encodeURIComponent(id)}` : ""}`); } catch (e) { /* no history */ } draw(); };

  function drawLeft(p) {
    clear(left);
    const I = icdOf(p), S = icdState(p), ex = examplesIn(p).find((x) => x.kind === "icd");
    left.append(el("div", { class: "side-head" }, el("h2", null, "ICD")),
      el("div", { class: "side-actions" }, el("div", { class: "side-actions-row" },
        btn(S.state === "frozen" ? `Gelée — rév. ${S.rev}` : `Geler la révision ${I.rev}`, async () => {
          const by = await promptBox(`Geler la révision ${I.rev} de l'ICD`, "Votre nom", "", "Le gel fige chaque ligne sous cette lettre ; le prochain changement ira dans la révision suivante."); if (!by) return;
          let r = null; commit(`révision ${I.rev} gelée`, (x) => { r = freezeIcd(x, { by }); }); toast(r && r.ok ? `ICD gelée en révision ${r.rev}.` : (r && r.why) || "Rien n'a été gelé.", r && r.ok ? "success" : "warn", 7000);
        }, { primary: S.state !== "frozen" && !!I.rows.length, icon: "lock", cls: "icd-freeze", disabled: !I.rows.length || S.state === "frozen" }),
        !I.rows.length ? btn("Exemple : le Rover", () => commit("exemple du Rover", (x) => { x.icd = asExample(roverIcd(), "roverIcd"); }), { icon: "sparkle", cls: "icd-example", tip: "Une ICD fictive : la carte d'interface du Rover et le véhicule qui l'intègre — à retirer quand la vraie arrive" }) : null,
        ex ? btn("Retirer l'exemple", () => commit("exemple retiré", (x) => dropExample(x, "icd", "icd")), { icon: "trash", small: true }) : null)));
    const body = el("div", { class: "side-scroll" }); left.append(body);
    const text = (key, label, ph) => field(label, el("input", { type: "text", value: I[key] || "", placeholder: ph, [`data-icd-${key}`]: "", onChange: (e) => commit(label.toLowerCase(), (x) => { const J = (x.icd = x.icd || { rows: [], revisions: [], rev: "A" }); J[key] = e.target.value.trim(); }) }));
    body.append(el("div", { class: "side-section", "data-fold-note": I.oem || "à nommer" }, el("h3", null, "Le document"), text("title", "Titre", "Carte ↔ véhicule"), text("oem", "OEM", "L'intégrateur qui reçoit le produit"),
      el("p", { class: "muted small" }, "Une ICD est l'accord entre le produit et celui qui l'intègre : une ligne par valeur convenue, avec le document d'où elle vient. Gelée, elle ne change plus ; le prochain changement ouvre la révision suivante.")));
    body.append(el("div", { class: "side-section", "data-fold-note": `${Object.keys(ICD_KINDS).length} natures` }, el("h3", null, "Ajouter une ligne"),
      el("div", { class: "icd-kinds" }, Object.entries(ICD_KINDS).map(([k, K]) => el("button", { type: "button", class: "icd-kind", style: { "--k": K.color }, "data-icd-add": k, "data-tip": K.hint, onClick: () => { let r = null; commit(`ligne ${K.label}`, (x) => { r = addRow(x, { kind: k }); }); if (r) pick(r.id); } }, icon(K.icon), el("b", null, K.label), el("small", null, K.fr))))));
    const g = icdGuide(p); body.append(el("div", { class: "side-section", "data-fold-note": g.length ? `${g.length}` : "rien" }, el("h3", null, "À régler — le guide"), guideBox(g)));
  }
  function line(p, r, S) {
    const K = ICD_KINDS[r.kind] || ICD_KINDS.connector, L = icdLinks(p, r), changed = S.changed.includes(r.id) && S.last;
    return el("li", { class: `icd-row${r.off ? " off" : ""}${memo.sel === r.id ? " on" : ""}`, style: { "--k": K.color }, "data-icd-row": r.id, onClick: () => pick(r.id) },
      el("div", { class: "icd-line" }, onOff(!r.off, (on) => commit(`${r.id} ${on ? "On" : "Off"}`, (x) => setRow(x, r.id, { off: !on })), r.id), el("b", null, r.id), el("span", null, ` ${r.title}`),
        r.sure ? badge("confirmée", "ok") : badge("exemple", "warn"), changed ? badge(`changée depuis ${S.last.rev}`, "warn") : null),
      el("p", { class: "icd-value" }, el("b", null, `${r.value || "—"}${r.unit ? ` ${r.unit}` : ""}`), el("span", { class: "muted small" }, ` · ${r.source || "source à dire"}`)),
      L.length ? el("p", { class: "icd-links" }, L.map((l) => el("span", { class: `chip ${l.ok ? "ok" : "bad"}`, "data-tip": l.text }, `${l.ok ? "" : "✗ "}${l.key}`))) : null);
  }
  function drawView(p) {
    clear(view);
    const I = icdOf(p), S = icdState(p);
    view.append(el("div", { class: "page-head" }, el("h1", null, I.title || "Interface avec l'OEM"), el("p", { class: "muted" }, `${I.oem || "OEM à nommer"} · `, badge(`Rév. ${S.rev} — ${ICD_STATES[S.state].fr}`, ICD_STATES[S.state].tone), ` · ${I.rows.length} ligne${I.rows.length > 1 ? "s" : ""}`)));
    if (!I.rows.length) { view.append(el("p", { class: "muted" }, "Aucune ligne : ajoutez-en par nature dans le volet de gauche, ou chargez l'exemple du Rover.")); return; }
    for (const [k, K] of Object.entries(ICD_KINDS)) {
      const rows = I.rows.filter((r) => r.kind === k); if (!rows.length) continue;
      view.append(el("section", { class: "icd-group", style: { "--k": K.color }, "data-icd-kind": k }, el("h3", null, icon(K.icon), ` ${K.label} `, el("small", { class: "muted" }, `${K.fr} · ${rows.length}`)), el("ul", { class: "icd-rows" }, rows.map((r) => line(p, r, S)))));
    }
  }
  function drawRight(p) {
    clear(right);
    const I = icdOf(p), r = I.rows.find((x) => x.id === memo.sel);
    right.append(el("div", { class: "side-head" }, el("h2", null, r ? `${r.id} · ${(ICD_KINDS[r.kind] || {}).label || r.kind}` : "Une ligne")));
    const body = el("div", { class: "side-scroll" }); right.append(body);
    if (!r) body.append(el("p", { class: "muted small" }, "Choisissez une ligne au centre : ses mots, sa confirmation, ses exigences et ce qu'elle relie dans le produit se règlent ici."));
    else {
      const set = (label, patch) => commit(`${r.id} ${label}`, (x) => setRow(x, r.id, patch));
      const txt = (k, label, ph = "") => field(label, el("input", { type: "text", value: r[k] || "", placeholder: ph, [`data-icd-${k}`]: r.id, onChange: (e) => set(label.toLowerCase(), { [k]: e.target.value }) }));
      body.append(el("div", { class: "side-section" }, el("h3", null, "La valeur convenue"),
        field("Nature", el("select", { onChange: (e) => set("nature", { kind: e.target.value }) }, Object.entries(ICD_KINDS).map(([k, K]) => opt(k, `${K.label} — ${K.fr}`, k === r.kind)))),
        txt("title", "Titre"), txt("value", "Valeur", "7,4 nominal, 6,0 à 8,4"), txt("unit", "Unité", "V"), txt("source", "Source", "document de l'OEM, révision, page"), txt("note", "Note"),
        el("div", { class: "icd-sure" }, onOff(!!r.sure, (on) => set(on ? "confirmée" : "remise en exemple", { sure: on }), "Confirmée avec l'OEM", "Une personne confirme la valeur avec l'OEM — une réponse d'IA ne la confirme jamais"), el("span", { class: "small" }, r.sure ? " Confirmée avec l'OEM" : " Exemple : à confirmer"))));
      const P = store.project, reqs = (P.reqs && P.reqs.rows) || [], L = r.link || {}, board = (P.boards || []).find((b) => b.id === L.board), part = (P.parts || []).find((x) => x.id === L.part);
      const link = (patch) => set("lien", { link: { ...L, ...patch } });
      body.append(el("div", { class: "side-section" }, el("h3", null, "Ce qu'elle relie"),
        field("Exigences (clés)", el("input", { type: "text", value: (r.reqs || []).join(", "), placeholder: reqs.slice(0, 2).map((x) => x.key || x.external_id).join(", ") || "DEMO2-31", "data-icd-reqs": r.id, onChange: (e) => set("exigences", { reqs: e.target.value.split(/[,;\s]+/).filter(Boolean) }) })),
        r.kind === "envelope" ? envelopeStep(r, L) : null,
        field("Pièce", el("select", { "data-icd-part": r.id, onChange: (e) => link({ part: e.target.value || undefined, iface: undefined }) }, opt("", "—", !L.part), (P.parts || []).map((x) => opt(x.id, `${x.id} — ${x.name || ""}`, x.id === L.part)))),
        part ? field("Interface", el("select", { onChange: (e) => link({ iface: e.target.value || undefined }) }, opt("", "—", !L.iface), (part.interfaces || []).map((i) => opt(i.id, `${i.id} ${i.type}${i.key ? ` (${i.key})` : ""}`, i.id === L.iface)))) : null,
        field("Carte", el("select", { "data-icd-board": r.id, onChange: (e) => link({ board: e.target.value || undefined, ref: undefined, pins: undefined }) }, opt("", "—", !L.board), (P.boards || []).map((b) => opt(b.id, `${b.id} — ${b.name || ""}`, b.id === L.board)))),
        board ? field("Connecteur", el("select", { onChange: (e) => link({ ref: e.target.value || undefined, pins: undefined }) }, opt("", "—", !L.ref), (board.parts || []).filter((x) => /^(J|P|X|CN)\d/.test(x.ref)).map((x) => opt(x.ref, `${x.ref} — ${x.comp}`, x.ref === L.ref)))) : null,
        board && L.ref ? btn("Brochage lu de la carte", () => link({ pins: (board.nets || []).flatMap((n) => (n.pins || []).filter((q) => q.startsWith(`${L.ref}.`)).map((q) => ({ n: q.split(".")[1], signal: n.name, net: n.name }))).sort((a, b) => String(a.n).localeCompare(String(b.n), undefined, { numeric: true })) }), { small: true, icon: "link", tip: "Chaque broche du connecteur et le net qui y passe, lus de la carte" }) : null,
        (L.pins || []).length ? el("table", { class: "icd-pins" }, el("tr", null, el("th", null, "Broche"), el("th", null, "Signal"), el("th", null, "Net")), L.pins.map((q, i) => el("tr", null, el("td", null, String(q.n)),
          el("td", null, el("input", { type: "text", value: q.signal || "", "aria-label": `Signal de la broche ${q.n}`, onChange: (e) => link({ pins: L.pins.map((x, j) => (j === i ? { ...x, signal: e.target.value } : x)) }) })), el("td", null, q.net)))) : null,
        el("ul", { class: "icd-checks small" }, icdLinks(P, r).map((l) => el("li", { class: l.ok ? "ok" : "bad" }, icon(l.ok ? "check" : "warning"), ` ${l.text}`)))),
        el("div", { class: "form-actions" }, btn("Copier", () => { let c = null; commit(`${r.id} copiée`, (x) => { c = copyRow(x, r.id); }); if (c) pick(c.id); }, { small: true, icon: "copy", tip: "La copie naît à Off" }),
          btn("Retirer", () => { commit(`${r.id} retirée`, (x) => removeRow(x, r.id)); pick(null); }, { small: true, icon: "trash" })));
    }
    const R = I.revisions;
    body.append(el("div", { class: "side-section", "data-fold-note": R.length ? `${R.length} gelée${R.length > 1 ? "s" : ""}` : "aucune" }, el("h3", null, "Révisions gelées"),
      R.length ? el("ul", { class: "small" }, [...R].reverse().map((v) => el("li", null, badge(`Rév. ${v.rev}`, "ok"), ` ${String(v.at).slice(0, 10)} · ${v.by} · ${v.rows.length} lignes${v.note ? ` — ${v.note}` : ""}`))) : el("p", { class: "muted small" }, "Aucune : la première se gèle quand chaque ligne est confirmée.")));
  }
  /* the envelope of the OEM, as it sends it : a STEP, imported as a part of the project (bought, its geometry never changed) and tied to the line,
     in ONE step (core/importer.js stepSpec) */
  function envelopeStep(r, L) {
    const input = el("input", { type: "file", accept: ".step,.stp", hidden: true, "data-icd-step": r.id, onChange: async (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      const no = notRead(f.name); if (no) { toast(`${f.name} : ${no.why}.`, "warn", 8000); return; }
      const text = await f.text(); if (!/^\s*ISO-10303-21/.test(text)) { toast(`${f.name} n'est pas un fichier STEP (ISO 10303-21).`, "warn", 8000); return; }
      const spec = { ...stepSpec(text, f.name), name: `Enveloppe — ${f.name.replace(/\.(step|stp)$/i, "")}`, function: `Enveloppe de l'OEM (ICD ${r.id}) : le volume réservé au produit, tel que l'OEM l'envoie.` };
      commit(`${r.id} : enveloppe STEP importée`, (x) => { x.parts = x.parts || []; x.parts.push(spec); setRow(x, r.id, { link: { ...L, part: spec.id } }); });
      toast(`Enveloppe importée comme pièce ${spec.id}, reliée à ${r.id}. Elle se pose dans l'assemblage comme toute pièce faite ailleurs ; sa forme ne se modifie pas.`, "success", 8000); } });
    return el("div", { class: "form-actions", style: { justifyContent: "flex-start" } }, btn("Importer l'enveloppe (STEP)…", () => input.click(), { small: true, icon: "step", cls: "icd-step", tip: "Le STEP de l'OEM devient une pièce du projet, reliée à cette ligne — en une étape annulable" }), input);
  }
  function draw() {
    const p = store.project;
    if (!p) { clear(left); clear(right); clear(view); view.append(el("p", null, "Ouvrez un projet : son ICD s'affiche ici.")); setGuide([]); return; }
    drawLeft(p); drawView(p); drawRight(p);
    setGuide(icdGuide(p).map((x) => ({ ...x, go: x.id ? () => pick(x.id) : null })));
  }
  const off = store.on("change", () => draw());
  draw();
  return () => off();
}

registerModule({ key: "icd", label: "ICD", icon: "link", tip: "L'interface avec l'OEM : enveloppe, fixations, connecteurs et brochage, alimentation, bus, environnement, CEM, sécurité — chaque ligne avec sa source, gelée en révision", render });
