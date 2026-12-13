/* DynamiteOrbit.ai — DFE (Design for Environment), the tile after DFx in the Produit group (JP, 28 novembre 2026 : « une page dans l'onglet Produit
   après DFX qui s'appelle DFE… commencer une analyse du cycle de vie du produit pour montrer les évidences au niveau écologique du projet en cours »).
   Routes : #/dfe (the analysis, the synthesis table first), #/dfe/findings (key findings & hotspots), #/dfe/ligne/<key> (a line chosen).
   The same three places as every studio. Left, what one enters : the scope, the electricity of each step, the wire bonds and their encapsulant,
   the end of life, the guide. Centre, what one looks at : modules/dfe_view.js. Right, what one chooses and obtains : the line chosen (its
   quantity, its factor, its source — confirm it, or give it back to the tool), the validation by a person, the documents (Word, PDF, PowerPoint),
   the round trip with an AI (modules/dfe_out.js), the legend. The masses come from the kernel, part by part ; every rule is in core/lca*.js. */

import { el, clear, btn, toast, onOff, field, icon, debounce } from "../core/dom.js";
import { busyVeil } from "../core/busy.js";
import { registerModule, setGuide, setStatus, app } from "../core/app.js";
import { store } from "../core/store.js";
import { kernel } from "../cad/client.js";
import { guideBox } from "../core/guide.js";
import { productBoards } from "../pcba/board_role.js";
import { STAGES, TAGS, LIGHTS, CHOICES, studyOf, scopeOf, lcaInventory, massOfBuilt, setSetting, setLine, dropLine, validate } from "../core/lca.js";
import { GRID } from "../core/lca_data.js";
import { lcaGuide } from "../core/lca_findings.js";
import { lcaReport, num, howWord } from "../core/lca_doc.js";
import { cite } from "../core/lca_refs.js";
import { drawAnalysis, drawFindings, tagChips } from "./dfe_view.js";
import { exportButtons, aiButtons, openDfeAi } from "./dfe_out.js";
import { buyPanel } from "./dfe_buy.js";

import { WOOD_ROUTE_WORDS } from "../core/lca_wood.js";
const WORDS = { ...WOOD_ROUTE_WORDS, asia: "Asie de l'Est", world: "Mix mondial", ca: "Canada", qc: "Québec (Hydro-Québec)", silicone: "Silicone gel", epoxy: "Epoxy glob-top", pu: "Polyurethane", none: "Aucun", hydro: "Hydrometallurgy", pyro: "Pyrometallurgy" };
let current = null;      // the reading on screen : what the « IA » button at the head of the left panel hands over
const cache = new Map();      // JSON of a part → its mass and its stock, for the visit : a part that does not change is not built again

/** The masses of the parts the analysis counts, built by the kernel. → { masses, failed: [id] } */
async function massesOf(project, settings, say, alive) {
  const sc = scopeOf(project, settings), ids = new Set([...sc.counts.keys(), ...productBoards(project).map((b) => b.part).filter(Boolean)]), masses = {}, failed = [];
  const list = (project.parts || []).filter((p) => ids.has(p.id));
  for (const [i, p] of list.entries()) {
    if (!alive()) break;
    const k = JSON.stringify(p); if (cache.has(k)) { masses[p.id] = cache.get(k); continue; }
    say(`Masse ${i + 1} / ${list.length} : ${p.id}`, i, list.length);
    try { const m = massOfBuilt(p, await kernel.build(p)); if (m) { cache.set(k, m); masses[p.id] = m; } else failed.push(p.id); } catch (e) { if (e && e.cancelled) throw e; failed.push(p.id); }
  }
  return { masses, failed };
}

function render(main, args) {
  clear(main);
  const tab = args[0] === "findings" ? "findings" : "analyse", left = el("aside", { class: "side" }), view = el("div", { class: "viewport dfe-view" }), right = el("aside", { class: "side right" });
  main.append(el("div", { class: "studio dfe-studio" }, left, view, right));
  const page = el("div", { class: "page dfe-page" }); view.append(page);
  const veil = busyVeil(view, "view-busy");
  const st = { tab, sel: args[0] === "ligne" && args[1] ? args[1] : null, masses: null, R: null };
  let alive = true, token = 0;
  const commit = (label, fn) => store.commit(`DFE : ${label}`, fn);

  function choose(key) { st.sel = key; try { history.replaceState(null, "", key ? `#/dfe/ligne/${encodeURIComponent(key)}` : `#/dfe${st.tab === "findings" ? "/findings" : ""}`); } catch (e) { /* no history */ } drawRight(); page.querySelectorAll("tr[data-line]").forEach((r) => r.classList.toggle("on", r.dataset.line === key)); }
  function drawLeft(p, s) {
    clear(left);
    left.append(el("div", { class: "side-head" }, el("h2", null, "DFE")), el("p", { class: "muted small dfe-lede" }, "Design for Environment : l'analyse du cycle de vie du produit, en GES. L'outil remplit ce qu'il sait ; une IA complète par son paquet ; une personne valide."));
    const body = el("div", { class: "side-scroll" }); left.append(body);
    const sel = (key, value, options, onPick) => el("select", { "data-dfe-set": key, "aria-label": key, onChange: (e) => onPick(e.target.value) }, options.map(([v, label]) => el("option", { value: v, selected: v === value }, label)));
    const asms = p.assemblies || [], sc = scopeOf(p, s), U = st.R ? st.R.inv.unit : null, cells = !!(U && U.kwh), pack = !!(U && U.battery);
    const unitIn = el("input", { type: "text", value: s.unit || "", placeholder: U && !U.typed ? U.one : "une étagère, une table…", "data-dfe-set": "unit", "aria-label": "Unité fonctionnelle", onChange: (e) => commit(`unité fonctionnelle « ${e.target.value.trim() || "d'office"} »`, (x) => setSetting(x, "unit", e.target.value.trim())) });
    body.append(el("div", { class: "side-section", "data-fold-note": sc.asm ? `${U ? U.one : ""} · ${sc.asm.id}` : "aucun" }, el("h3", null, "Périmètre"),
      field("Unité fonctionnelle — ce à quoi tout se rapporte (vide : « un produit », « un module » pour une batterie)", unitIn),
      field("L'assemblage analysé (un exemplaire)", sel("scope", sc.asm ? sc.asm.id : "", asms.map((a) => [a.id, `${a.id} — ${a.name || ""}`]), (v) => commit(`périmètre ${v}`, (x) => setSetting(x, "scope", v)))),
      el("p", { class: "muted small" }, "Phase d'utilisation exclue. Ce qui n'est pas dans l'assemblage n'est pas compté — sauf une carte du produit qui n'y est pas montée, comptée une fois.")));
    const grid = (key) => field(`${CHOICES[key].label} — ${CHOICES[key].fr}`, sel(key, s[key], CHOICES[key].options.map((o) => [o, `${WORDS[o]} · ${num((GRID[o] || GRID.world).v * 1000, 1)} g CO2e/kWh`]), (v) => commit(`${CHOICES[key].fr} : ${WORDS[v]}`, (x) => setSetting(x, key, v))));
    body.append(el("div", { class: "side-section", "data-fold-note": `${cells ? `${WORDS[s.cellsGrid]} · ` : ""}${WORDS[s.buildGrid]}` }, el("h3", null, "Électricité"), cells ? grid("cellsGrid") : null, grid("partsGrid"), grid("buildGrid"),
      cells ? el("p", { class: "muted small" }, "Les cells dominent le bilan : l'électricité de leur usine est le premier levier.") : null));
    if (pack) body.append(el("div", { class: "side-section", "data-fold-note": s.bonds ? WORDS[s.encapsulant] : "Off" }, el("h3", null, "Wirebonds et encapsulant"),
      el("div", { class: "dfe-row" }, onOff(!!s.bonds, (on) => commit(`wirebonds ${on ? "On" : "Off"}`, (x) => setSetting(x, "bonds", on)), "Les wirebonds"), el("span", null, "Wirebonds aluminium, 2 par cell (hypothèse : pas encore dans les pièces)")),
      s.bonds ? field("Encapsulant — le seul polymère de collage ou coating", sel("encapsulant", s.encapsulant, CHOICES.encapsulant.options.map((o) => [o, WORDS[o]]), (v) => commit(`encapsulant ${WORDS[v]}`, (x) => setSetting(x, "encapsulant", v)))) : null,
      el("p", { class: "muted small" }, "L'autre encapsulant est comparé dans les alternatives.")));
    const numIn = (key, v, min, max, step) => el("input", { type: "number", min, max, step, value: String(v), "data-dfe-set": key, onChange: (e) => { const n = Math.max(min, Math.min(max, +e.target.value)); if (Number.isFinite(n)) commit(`${key} ${n}`, (x) => setSetting(x, key, n)); } });
    if (cells) body.append(el("div", { class: "side-section", "data-fold-note": `${WORDS[s.eol]}${s.secondLife ? " · second use" : ""}` }, el("h3", null, "Fin de vie, second use"),
      field(CHOICES.eol.fr, sel("eol", s.eol, CHOICES.eol.options.map((o) => [o, WORDS[o]]), (v) => commit(`recyclage ${WORDS[v]}`, (x) => setSetting(x, "eol", v)))),
      el("div", { class: "dfe-row" }, onOff(!!s.secondLife, (on) => commit(`second use ${on ? "On" : "Off"}`, (x) => setSetting(x, "secondLife", on)), "Le second use"), el("span", null, "Second use en stockage stationnaire (module D)")),
      s.secondLife ? el("div", { class: "form-row" }, field("Part des batteries (0 à 1)", numIn("slShare", s.slShare, 0, 1, 0.05)), field("SoH restant (0 à 1)", numIn("slSoh", s.slSoh, 0.5, 1, 0.05))) : null,
      null));
    const wood = !!(st.R && st.R.inv.lines.some((l) => /^C:wood-/.test(l.key)));
    if (wood) body.append(el("div", { class: "side-section", "data-fold-note": WORDS[s.woodEol] || "" }, el("h3", null, "Le bois"),
      field(`${CHOICES.woodEol.fr} — ${CHOICES.woodEol.label}`, sel("woodEol", s.woodEol, CHOICES.woodEol.options.map((o) => [o, WORDS[o]]), (v) => commit(`fin de vie du bois : ${WORDS[v]}`, (x) => setSetting(x, "woodEol", v)))),
      el("p", { class: "muted small" }, "Le carbone que le bois a pris à l'air (GWP-biogenic) est montré à part, jamais soustrait du total : ce que la fin de vie lui rend dépend de ce choix.")));
    body.append(el("div", { class: "side-section", "data-fold-note": s.transport ? "On" : "Off" }, el("h3", null, "Transport"),
      el("div", { class: "dfe-row" }, onOff(!!s.transport, (on) => commit(`transport ${on ? "On" : "Off"}`, (x) => setSetting(x, "transport", on)), "Le transport"), el("span", null, cells ? "Transport des cells et du bois jusqu'à l'usine ou au magasin (A2)" : "Transport des matières jusqu'à l'atelier ou au magasin (A2)"))));
    const g = st.R ? lcaGuide(p, st.R.inv, s) : []; body.append(el("div", { class: "side-section", "data-fold-note": g.length ? String(g.length) : "rien" }, el("h3", null, "À régler — le guide"), guideBox(g)));
    setGuide(g);
  }
  function drawRight() {
    clear(right); const p = store.project, R = st.R; if (!p) return;
    right.append(el("div", { class: "side-head" }, el("h2", null, "Résultats")));
    const body = el("div", { class: "side-scroll" }); right.append(body);
    if (R) body.append(el("div", { class: "side-section", "data-fold-note": "Word · PDF · PowerPoint" }, el("h3", null, "Les documents"), exportButtons(() => st.R)));
    body.append(el("div", { class: "side-section", "data-fold-note": R && R.study.ai ? "réponse appliquée" : "paquet, réponse" }, el("h3", null, "Avec l'IA"), aiButtons(() => st.R)));
    if (R) body.append(el("div", { class: "side-section", "data-fold-note": R.mob && R.mob.rows.length > 1 ? `${R.mob.rows.length - 1} produit${R.mob.rows.length > 2 ? "s" : ""}` : "à ajouter" }, el("h3", null, "Faire ou acheter"), buyPanel(p, R.inv.kg, commit)));
    const l = R && st.sel ? R.inv.lines.find((x) => x.key === st.sel) : null;
    body.append(el("div", { class: "side-section", "data-fold-note": l ? l.key : "aucune" }, el("h3", null, "La ligne choisie"), l ? lineCard(R, l) : el("p", { class: "muted small" }, "Un clic sur une ligne de l'analyse l'ouvre ici : sa quantité, son facteur, sa source, pourquoi elle porte ses tags.")));
    const s = R ? R.study : studyOf(p), who = el("input", { type: "text", placeholder: "Votre nom", value: (s.validated && s.validated.by) || "", "data-dfe-by": "", "aria-label": "Nom de la personne qui valide" });
    body.append(el("div", { class: "side-section", "data-fold-note": s.validated && s.validated.by ? `par ${s.validated.by}` : "à valider" }, el("h3", null, "Validation"),
      el("p", { class: "small" }, s.validated && s.validated.by ? `Validée par ${s.validated.by} le ${String(s.validated.when).slice(0, 10)}.` : "Pas encore validée : ce qu'une IA a rendu et les exemples restent « à confirmer »."),
      el("div", { class: "dfe-row" }, who, btn("Valider l'analyse", () => { if (!who.value.trim()) { toast("Écrivez votre nom : il va sur le rapport.", "info"); who.focus(); return; } commit(`analyse validée par ${who.value.trim()}`, (x) => validate(x, who.value)); toast("Analyse validée : les valeurs d'exemple et celles de l'IA sont confirmées (Ctrl+Z pour annuler).", "success"); }, { small: true, primary: true, icon: "check" }))));
    body.append(el("div", { class: "side-section", "data-fold-note": "tags, feux" }, el("h3", null, "Légende"),
      el("ul", { class: "dfe-legend" }, Object.entries(TAGS).map(([k, t]) => el("li", null, tagChips([k]), el("span", null, ` ${t.fr}`))), Object.entries(LIGHTS).map(([k, x]) => el("li", null, el("i", { class: `dfe-light ${k}` }), el("span", null, ` ${x.fr}`))),
        el("li", null, el("span", { class: "dfe-ex" }, "1,23"), el("span", null, " valeur d'exemple, à confirmer")))));
  }
  function lineCard(R, l) {
    const isExtra = !!l.added, conf = l.sure === false, q = el("input", { type: "number", step: "any", value: String(+l.qty.toPrecision(6)), class: conf ? "need" : "", "data-dfe-qty": l.key }), f = el("input", { type: "number", step: "any", value: String(+l.factor.toPrecision(6)), class: conf ? "need" : "", "data-dfe-factor": l.key });
    const save = (patch, label) => commit(`${l.key} ${label}`, (x) => { if (isExtra) { const s = x.lca && x.lca[0], e = s && (s.extra || []).find((y) => y.key === l.key); if (e) Object.assign(e, patch); } else setLine(x, l.key, patch); });
    return el("div", { class: "dfe-line-card" }, el("b", null, l.item), el("p", { class: "muted small" }, `${l.term || ""} · ${STAGES.find((s) => s.id === l.stage).code}`), tagChips(l.tags), el("p", { class: "small" }, l.why || ""),
      el("div", { class: "form-row" }, field(`Quantité (${l.unit})`, q), field(`Facteur (${l.fu})`, f)),
      el("p", { class: "small" }, el("b", null, `${num(l.kg)} kg CO2e`), ` — source ${cite(R.refs, l.src)} (lecture : ${howWord(l.how)})${l.changed ? `, changée par ${l.changed === "ai" ? "une IA" : "une personne"}` : ""}`),
      el("div", { class: "form-actions" }, btn(conf ? "Confirmer" : "Enregistrer", () => { const qty = +q.value, factor = +f.value; if (!Number.isFinite(qty) || !Number.isFinite(factor)) { toast("Quantité et facteur : des nombres.", "error"); return; } save({ qty, factor, sure: true }, conf ? "confirmée" : "changée"); }, { small: true, primary: true, icon: "check" }),
        l.changed && !isExtra ? btn("Valeur de l'outil", () => commit(`${l.key} rendue à l'outil`, (x) => dropLine(x, l.key)), { small: true, icon: "undo", tip: "Oublier ce qu'une personne ou une IA a changé sur cette ligne" }) : null,
        isExtra ? btn("Retirer", () => commit(`${l.key} retirée`, (x) => { const s = x.lca && x.lca[0]; if (s) s.extra = (s.extra || []).filter((y) => y.key !== l.key); }), { small: true, icon: "trash" }) : null));
  }
  function drawCenter() {
    clear(page); const R = st.R;
    page.append(el("div", { class: "page-head" }, el("div", { class: "grow" }, el("h1", null, "DFE — Design for Environment"), el("p", { class: "muted" }, "Analyse du cycle de vie, gaz à effet de serre : des matières premières à la fin de vie, second use et recyclage. ISO 14067 · modules EN 15804+A2 · GWP100 IPCC AR6."))),
      el("div", { class: "subtabs" }, el("a", { class: "subtab" + (st.tab === "analyse" ? " active" : ""), href: "#/dfe", "data-dfe-tab": "analyse" }, "Analyse du cycle de vie"), el("a", { class: "subtab" + (st.tab === "findings" ? " active" : ""), href: "#/dfe/findings", "data-dfe-tab": "findings" }, icon("star"), " Key findings & hotspots")));
    if (!R) { page.append(el("p", { class: "muted" }, "Calcul des masses du produit…")); return; }
    if (st.tab === "findings") drawFindings(page, R, { choose }); else drawAnalysis(page, R, { choose, sel: st.sel });
  }
  function compute() {
    const p = store.project; if (!p || !st.masses) return;
    const study = studyOf(p), inv = lcaInventory(p, { masses: st.masses, study });
    st.R = lcaReport(p, { inv, masses: st.masses, study }); current = st.R;
  }
  function draw() { const p = store.project; if (!p) return; compute(); const s = studyOf(p).settings; drawLeft(p, s); drawCenter(); drawRight(); }
  async function refresh() {
    const p = store.project; if (!p) return; const mine = ++token, first = !st.masses;
    const stop = () => { token++; kernel.cancel(); veil.set("Calcul des masses annulé : l'analyse n'est pas affichée.", { stopped: true, retry: refresh }); };
    if (first) veil.set("Masses des pièces…", { cancel: stop });
    try { const r = await massesOf(p, studyOf(p).settings, (t, done, total) => { setStatus(t, "busy"); if (first && mine === token) veil.set(t, { done, total, cancel: stop }); }, () => alive && mine === token);
      if (!alive || mine !== token) return; st.masses = r.masses; veil.set(""); setStatus("Analyse du cycle de vie à jour", "done"); draw(); }
    catch (e) { if (e && e.cancelled) return; veil.set(""); toast(`DFE : ${e.message}`, "error"); }
  }
  draw();
  const off = store.on("change", debounce((e) => { if (!alive) return; if (e && e.history) return; refresh(); }, 300));
  refresh();
  return () => { alive = false; off(); veil.dispose(); };
}

registerModule({ key: "dfe", label: "DFE", icon: "leaf", tip: "Design for Environment : l'analyse du cycle de vie (GES) du produit, ses hotspots et ses recommandations", render });
app.dfeAi = () => openDfeAi(() => current);      // the « IA » button of this screen (core/stairs.js aiTargetOf : « dfe:lca »)
