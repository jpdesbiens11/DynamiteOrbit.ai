/* DynamiteOrbit.ai — Électronique 7, the HIL RIG (JP, 29 novembre 2026 : « Comment je ferais pour tester le pack logiciel dans le bon
   microprocesseur choisi avec les entrées et sorties de la carte PCBA ? » ; par menu : « Électronique 7 : HIL rig » ; planche validée telle quelle ;
   « ok, passe à l'écran Électronique 7 HIL rig »). The screen of the planche : on the left what one sets — the target on the ladder, the boards of
   the table (the device under test), the channels by nature each On / Off, the faults the FIU can insert ; in the centre what one looks at — the
   ladder of the targets, the rig drawn from the boards, or its wiring list, or its test vectors ; on the right what one gets — what the rig asks,
   the shunt of the busbar to enter, the missions on the virtual bench and on the rig, the records read back, the files, the guide.
   Nothing here is typed twice : the rig comes from the Table du labo (pcba/hil_rig.js) ; the missions from the Banc HIL (pcba/lab_mission.js) ;
   a record of the rig is judged by the oracles of the requirements (pcba/hil_runs.js). The usage followed : the configuration screen of a HIL
   test system — targets, DUT, channel list with its signal conditioning and FIU, then the test sequences and their reports. */

import { el, btn, toast, onOff, icon, download } from "../core/dom.js";
import { registerModule, setGuide, docMeta } from "../core/app.js";
import { store } from "../core/store.js";
import { svgView } from "./svg_view.js";
import { drawRig } from "./hil_rig_view.js";
import { rigOf, rigState, rigIssues, targetStates, byNature, channelName, pinsText, boardName, setTarget, setChannelOn, setNote, setShunt, putRuns, dropRuns, rigSpecCsv, wiringCsv, wiringOf, wiringDoc, NATURES, INSTRUMENTS, FAULTS, TARGETS, setReal } from "../pcba/hil_rig.js";
import { vectorRows, vectorsCsv, readRecord, judgeRecords, classRows, RECORD_FORMAT } from "../pcba/hil_runs.js";
import { benchMissions } from "../pcba/lab_mission.js";
import { lastCampaign } from "./sw_lean_ui.js";
import { pdfDoc } from "../core/pdfdoc.js";

const VIEWS = [["rig", "Rig", "chip"], ["wiring", "Câblage", "link"], ["vectors", "Vecteurs", "flow"]];
const STATE_TONE = { done: "ok", ready: "ok", todo: "warn", none: "muted" };
const fmt = (v) => String(+(+v).toPrecision(4)).replace(".", ",");

function render(main) {
  const st = { view: "rig", sel: null }, left = el("aside", { class: "side" }), right = el("aside", { class: "side right" });
  const ladder = el("div", { class: "hil-ladder", role: "list", "aria-label": "Échelle des cibles", "data-hil-ladder": "" }), bar = el("div", { class: "hil-bar" }), host = el("div", { class: "hil-host" }), sheet = el("div", { class: "hil-sheet" });
  const centre = el("div", { class: "hil-centre" }, ladder, bar, host, sheet); main.append(el("div", { class: "studio", "data-hil": "" }, left, centre, right));
  const V = svgView(host, { label: "Le HIL rig : les cartes de la table, les instruments du rig, leurs fils", cls: "hil-svg", data: "data-hil-rig", grab: "[data-hil-ch]", maxFit: 2 });
  const P = () => store.project, d = () => ((P() && P().software) || []).find((x) => x.plant && x.board) || null, missions = () => benchMissions(P(), d());
  let R = null;
  const commit = (label, fn) => store.commit(`HIL rig : ${label}`, fn);
  const choose = (key) => { st.sel = st.sel === key ? null : key; paint(); drawRight(); };
  V.svg.addEventListener("click", (e) => { const n = e.target.closest && e.target.closest("[data-hil-ch]"); if (n) choose(n.dataset.hilCh); });
  V.svg.addEventListener("keydown", (e) => { const n = e.target.closest && e.target.closest("[data-hil-ch]"); if (n && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); choose(n.dataset.hilCh); } });

  function draw() {
    R = rigOf(P(), { missions: missions() }); if (st.sel && !R.channels.some((c) => c.key === st.sel)) st.sel = null;
    drawLadder(); drawBar(); paint(); drawLeft(); drawRight();
    setGuide(rigIssues(P(), R));
  }
  function drawLadder() {
    const S = rigState(P()), T = targetStates(P(), R, lastCampaign(d()));
    ladder.replaceChildren(...T.map((t) => el("div", { role: "listitem", class: `hil-step ${t.state}${S.target === t.id ? " cur" : ""}`, "data-target": t.id, "aria-current": S.target === t.id ? "step" : null },
      el("span", { class: "hil-step-k" }, `${t.n} · ${t.short}`), el("b", null, t.title), el("span", { class: "small" }, t.text))));
  }
  function drawBar() {
    bar.replaceChildren(el("div", { class: "role-switch", role: "radiogroup", "aria-label": "Vue du rig" }, VIEWS.map(([k, l, ic]) => el("button", { type: "button", role: "radio", "aria-checked": st.view === k ? "true" : "false", class: st.view === k ? "on" : "", style: { "--g": "#16a34a" }, "data-hil-view": k, onClick: () => { st.view = k; paint(); } }, icon(ic), el("span", null, l)))),
      el("span", { class: "hil-legend" }, Object.entries(NATURES).map(([k, n]) => el("span", { "data-nature": k }, el("i", { style: { background: n.color } }), n.fr.toLowerCase())), el("span", null, el("i", { class: "fiu" }), "fault insertion")),
      el("span", { class: "grow" }), el("span", { class: "chip", "data-tip": "Le rig est un rig de PRINCIPE, généré des cartes : les instruments réels, leurs références et leurs bornes sont ceux du laboratoire. Rien ici n'a tourné sur du vrai matériel ; les relevés que le rig rapporte sont jugés par les mêmes oracles que le Banc HIL." }, icon("info"), " Rig de principe, généré des cartes"));
  }
  /* the centre : the rig drawn, or the wiring list, or the vectors */
  function paint() {
    host.hidden = st.view !== "rig"; sheet.hidden = st.view === "rig";
    if (st.view === "rig") { V.svg.replaceChildren(); if (!R.ok) { V.setBox(400, 60); return; } const g = document.createElementNS("http://www.w3.org/2000/svg", "g"); V.svg.append(g); const s = drawRig(g, P(), R, { sel: st.sel }); V.setBox(s.w, s.h); return; }
    if (!R.ok) { sheet.replaceChildren(el("p", { class: "muted" }, R.why)); return; }
    if (st.view === "wiring") sheet.replaceChildren(el("p", { class: "muted small" }, "Un fil par ligne, faisceau par faisceau (un connecteur d'une carte). « FIU » : le fil passe par un relais de la fault insertion unit, en série."),
      ...wiringOf(R).map((h) => el("div", { class: "hil-harness", "data-harness": h.harness }, el("h3", null, `${boardName(h.board)} · ${h.ref}`), table(["Broche", "Net", "Va à", "FIU"], h.rows.map((r) => [r.pin, r.net, r.to, r.fiu ? "oui" : "—"])))));
    else { const rows = vectorRows(P(), R, missions());
      sheet.replaceChildren(...[el("p", { class: "muted small" }, `${missions().length} missions du Banc HIL, ${rows.length} gestes du rig, en unités de la physique : ce que la test automation joue. La cible temps réel du rig fait tourner le modèle 1.5D du module ; il mène l'alimentation du module, le shunt, la tension de sortie, le cell simulator et les NTC.`),
        table(["n", "Mission", "t (s)", "Événement", "Channel", "Ce qu'il fait"], rows.slice(0, 400).map((r) => [String(r.n), r.name, fmt(r.t), r.title, r.channel, r.does])), rows.length > 400 ? el("p", { class: "muted small" }, `… et ${rows.length - 400} de plus dans le fichier .csv.`) : null].filter(Boolean)); }
  }
  const table = (head, rows) => el("div", { class: "table-wrap" }, el("table", { class: "data" }, el("thead", null, el("tr", null, head.map((h) => el("th", null, h)))), el("tbody", null, rows.map((r) => el("tr", null, r.map((c) => el("td", null, c)))))));

  function drawLeft() {
    const S = rigState(P());
    left.replaceChildren(el("div", { class: "side-head" }, el("h2", null, "HIL rig")),
      el("div", { class: "side-actions" }, recordsButton(), btn("Vecteurs d'essai (.csv)", vectors, { small: true, icon: "download", tip: "Les missions du Banc HIL, geste par geste, en unités de la physique : ce que la test automation du rig joue" }),
        el("span", { class: "small muted" }, `${missions().length} missions du Logiciel, jugées par les mêmes oracles que le banc virtuel.`)));
    const sc = el("div", { class: "side-scroll" }); left.append(sc);
    if (!R.ok) { sc.append(el("div", { class: "side-section" }, el("h3", null, "Le rig"), el("p", { class: "muted small" }, R.why), btn("Ouvrir la Table du labo", () => { location.hash = "#/bench"; }, { small: true, primary: true, icon: "link" }))); return; }
    sc.append(el("div", { class: "side-section", "data-fold-note": TARGETS.find((t) => t.id === S.target).short, "data-hil-targets": "" }, el("h3", null, "Cible"),
      el("div", { role: "radiogroup", "aria-label": "Cible des missions", class: "hil-targets" }, targetStates(P(), R, lastCampaign(d())).map((t) => el("button", { type: "button", role: "radio", "aria-checked": S.target === t.id ? "true" : "false", class: `hil-target${S.target === t.id ? " on" : ""}`, "data-target-pick": t.id,
        onClick: () => commit(`cible ${t.short}`, (p) => setTarget(p, t.id)) }, el("b", null, `${t.n} · ${t.short}`), el("small", null, t.what), el("span", { class: `badge ${STATE_TONE[t.state] || "muted"}` }, t.text))))));
    sc.append(el("div", { class: "side-section", "data-fold-note": `${R.dut.length} réelle(s)${R.virtual ? ` · ${R.virtual} virtuelles` : ""}` }, el("h3", null, "DUT · Table du labo"),
      ...R.dut.map((b) => el("div", { class: "hil-row" }, icon("chip"), el("span", { class: "grow" }, el("b", null, boardName(b.key)), el("small", null, `${b.main ? "main board" : "réelle"} · rev ${b.rev}${b.fw ? "" : " · firmware hors de l'outil"}`)))),
      R.virtual ? el("div", { class: "hil-row virtual" }, icon("link"), el("span", { class: "grow" }, el("b", null, `${R.S.node.id} #${R.virtualFrom} à #${R.S.n}`), el("small", null, "virtuelles : le RS-485 restbus les joue")), el("span", { class: "count" }, String(R.virtual))) : null,
      R.onTable > 1 ? el("label", { class: "small hil-real" }, "Nœuds réels sur le rig ", el("input", { type: "number", min: "1", max: String(R.onTable), step: "1", value: String(R.real), "aria-label": "Combien de nœuds de la table sont réels sur le rig", "data-hil-real": "",
        onChange: (e) => { const n = Math.max(1, Math.min(R.onTable, Math.round(Number(e.target.value) || 1))); commit(`${n} nœud${n > 1 ? "s" : ""} réel${n > 1 ? "s" : ""} sur le rig`, (p) => setReal(p, n >= R.onTable ? null : n)); } }),
        ` sur ${R.onTable} de la table — les autres joués par le RS-485 restbus`) : null,
      btn("Ouvrir la Table du labo", () => { location.hash = "#/bench"; }, { small: true, icon: "link", tip: "Le rig se génère de la table : une carte posée, un câble ou un appareil changé là change le rig ici" })));
    for (const G of byNature(R.channels)) sc.append(el("div", { class: "side-section", "data-fold-note": `${G.list.reduce((s, c) => s + (c.on ? c.n : 0), 0)}`, "data-nature-list": G.nature }, el("h3", null, `${G.fr} · ${G.sub}`),
      ...G.list.map((c) => el("div", { class: `hil-row ch${st.sel === c.key ? " sel" : ""}${c.on ? "" : " off"}`, "data-hil-row": c.key, style: { "--n": G.color }, onClick: () => choose(c.key) },
        el("i", { class: "dot" }), el("span", { class: "grow" }, el("b", null, channelName(c)), el("small", null, `${boardName(c.board)} · ${pinsText(c)}`)),
        INSTRUMENTS[c.inst].cable ? null : onOff(c.on, (on) => commit(`${channelName(c)} ${on ? "câblé" : "non câblé"}`, (p) => setChannelOn(p, [c.key], on)), channelName(c), c.on ? "Câblé sur le rig — cliquer : non câblé (le logiciel y lit un fil ouvert)" : "Non câblé — cliquer pour le câbler")))));
    const used = [...new Set(R.channels.flatMap((c) => c.faults))], played = (f) => R.channels.filter((c) => c.plays && c.plays[f] && c.plays[f].length).flatMap((c) => c.plays[f]);
    sc.append(el("div", { class: "side-section", "data-fold-note": `${used.filter((f) => played(f).length).length} / ${used.length} jouées` }, el("h3", null, "Fault insertion"), el("div", { class: "hil-chips", "data-hil-played": "" }, used.map((f) => { const m = [...new Set(played(f))];
      return el("span", { class: `chip warn${m.length ? " played" : ""}`, "data-tip": `${FAULTS[f].en} : ${FAULTS[f].does}.${m.length ? ` ★ Déjà jouée par ${m.length} mission${m.length > 1 ? "s" : ""} du Banc HIL : ${m.join(", ")}.` : " Aucune mission ne la joue encore."}` }, `${m.length ? "★ " : ""}${FAULTS[f].fr}`); })),
      el("p", { class: "muted small" }, "La FIU est en série sur chaque fil marqué d'un carré pointillé : elle coupe, met à la masse ou au 12 V, colle un contact — ce que les missions « Malfunction » demandent.")));
  }

  function drawRight() {
    right.replaceChildren(el("div", { class: "side-head" }, el("h2", null, "Ce que le rig demande")));
    const sc = el("div", { class: "side-scroll" }); right.append(sc); if (!R.ok) return;
    const c = st.sel && R.channels.find((x) => x.key === st.sel);
    if (c) sc.append(channelSheet(c));
    sc.append(el("div", { class: "side-section", "data-hil-counts": "" }, el("h3", null, "Channels"), el("div", { class: "hil-kpis" }, Object.entries(NATURES).map(([k, n]) => el("div", { class: "hil-kpi", style: { "--n": n.color }, "data-kpi": k }, el("span", null, n.fr), el("b", null, String(R.counts[k]))))),
      R.S ? el("p", { class: "small muted" }, `Avec les ${R.S.n} nœuds réels : ${R.all.stimulus} stimuli, ${R.all.output} sorties, ${R.all.bus} bus, ${R.all.debug} probes — sans restbus.`) : null));
    const sh = shuntBox(); if (sh) sc.append(sh);
    const C = lastCampaign(d()), S = rigState(P()), M = missions(), rows = classRows(M, S.runs, C);
    sc.append(el("div", { class: "side-section", "data-hil-missions": "" }, el("h3", null, "Missions sur le rig"),
      rows.length ? el("table", { class: "data hil-mtable" }, el("thead", null, el("tr", null, ["Classe", "n", "Virtuel", "Rig"].map((h) => el("th", null, h)))),
        el("tbody", null, rows.map((r) => el("tr", { "data-cls": r.cls }, el("td", null, el("span", { class: "hil-cls", style: { "--n": r.color } }, el("i"), r.name)), el("td", null, String(r.n)),
          el("td", null, C ? `${r.vPass}/${r.n}${r.vFail ? ` · ${r.vFail} échec` : ""}` : "—"), el("td", null, r.rRun ? `${r.rPass}/${r.rRun}` : "à jouer"))))) : el("p", { class: "muted small" }, "Aucune mission : le logiciel n'a pas de module sur son banc."),
      el("p", { class: "small muted" }, C ? "Virtuel : la dernière campagne de cette session (Logiciel › Constats). Rig : les relevés lus du vrai rig, jugés par les mêmes oracles." : "Virtuel : jouez la campagne dans Logiciel › Constats. Rig : les relevés lus du vrai rig, jugés par les mêmes oracles."),
      el("p", { class: "small muted" }, "La réserve reste cachée à l'IA, sur le rig comme sur le banc virtuel."), btn("Jouer la campagne virtuelle", () => { location.hash = "#/swfind"; }, { small: true, icon: "play", tip: "Logiciel › Constats : toutes les missions sur le banc virtuel" })));
    const runs = Object.entries(S.runs);
    sc.append(el("div", { class: "side-section", "data-fold-note": `${runs.length}`, "data-hil-runs": "" }, el("h3", null, "Relevés lus du rig"),
      runs.length ? runs.map(([id, r]) => { const m = M.find((x) => x.id === id); return el("div", { class: `hil-run ${r.ok ? "ok" : "bad"}`, "data-run": id }, el("b", null, m ? m.name : id),
        el("small", null, `${TARGETS.find((t) => t.id === r.target) ? TARGETS.find((t) => t.id === r.target).short : r.target} · ${r.seconds} s · ${r.ok ? `succès, ${r.held}/${r.judged} limites tenues` : `en échec : ${[...r.fails, ...r.idle].join(", ")}`}${r.file ? ` · ${r.file}` : ""}`)); }) : el("p", { class: "muted small" }, "Aucun relevé : jouez les vecteurs sur le rig, puis « Lire les relevés du rig… »."),
      el("p", { class: "muted small" }, RECORD_FORMAT), runs.length ? btn("Effacer les relevés", () => commit("relevés effacés", (p) => dropRuns(p)), { small: true, icon: "trash" }) : null));
    sc.append(el("div", { class: "side-section", "data-hil-out": "" }, el("h3", null, "Sorties"),
      btn("Rig spec (.csv)", () => save(`${base()}_rig_spec.csv`, rigSpecCsv(R), "text/csv"), { small: true, icon: "download", tip: "Une ligne par channel : broche ↔ instrument ↔ plage ↔ fautes ↔ logiciel — ce qu'il faut acheter ou monter" }),
      btn("Wiring list (PDF)", () => { try { download(`${base()}_wiring_list.pdf`, pdfDoc({ ...wiringDoc(R, P()), ...docMeta() }), "application/pdf"); } catch (e) { toast(`Wiring list : ${e.message}`, "error"); } }, { small: true, icon: "pdf", tip: "Au gabarit des documents : une section par faisceau" }),
      btn("Wiring list (.csv)", () => save(`${base()}_wiring_list.csv`, wiringCsv(R), "text/csv"), { small: true, icon: "download", tip: "Un fil par ligne, faisceau par faisceau" }),
      btn("Test vectors (.csv)", vectors, { small: true, icon: "download", tip: "Les missions, geste par geste, en unités de la physique" })));
  }
  /* the sheet of one channel : what the instrument does, its pins, its range, its faults, the software it reaches, a note of the lab */
  function channelSheet(c) {
    const I = INSTRUMENTS[c.inst], n = NATURES[c.nature];
    const note = el("textarea", { rows: 2, placeholder: "L'instrument du labo, sa borne, sa plage…", "aria-label": `Note du channel ${channelName(c)}`, value: c.note });
    note.addEventListener("change", () => commit(`note de ${channelName(c)}`, (p) => setNote(p, c.key, note.value)));
    return el("div", { class: "side-section hil-chsheet", "data-hil-sheet": c.key, style: { "--n": n.color } }, el("h3", null, channelName(c)),
      el("p", { class: "small" }, el("span", { class: "chip", style: { borderColor: n.color, color: n.color } }, n.fr), ` ${I.fr} — ${I.says}`),
      el("dl", { class: "hil-dl" }, el("dt", null, "Carte"), el("dd", null, `${boardName(c.board)} · ${pinsText(c)}`), el("dt", null, "Nets"), el("dd", null, c.nets.join(", ")), el("dt", null, "Plage"), el("dd", null, c.range || "—"),
        el("dt", null, "Fautes"), el("dd", null, c.faults.length ? c.faults.map((f) => `${FAULTS[f].fr}${c.plays && c.plays[f] && c.plays[f].length ? ` ★ ${c.plays[f].length} mission${c.plays[f].length > 1 ? "s" : ""}` : ""}`).join(", ") : "—"),
        el("dt", null, "Logiciel"), el("dd", null, c.sw.length ? c.sw.map((o) => `${o.id} — ${o.name}`).join(" ; ") : c.fw ? `${c.reach.join(", ") || "—"} : aucun bloc du logiciel` : "le firmware de cette carte n'est pas dans l'outil")),
      el("label", { class: "field" }, el("span", { class: "field-label" }, "Note du labo"), note),
      INSTRUMENTS[c.inst].cable ? null : el("div", { class: "form-actions" }, onOff(c.on, (on) => commit(`${channelName(c)} ${on ? "câblé" : "non câblé"}`, (p) => setChannelOn(p, [c.key], on)), channelName(c)), el("span", { class: "small" }, c.on ? " Câblé sur le rig" : " Non câblé : le logiciel y lit un fil ouvert")));
  }
  /* the shunt of the busbar : an example from the block of the board, until a person enters or confirms it */
  function shuntBox() {
    const ch = R.channels.find((x) => x.inst === "shunt"); if (!ch) return null;
    const S = rigState(P()), sure = !!(S.shunt && S.shunt.sure), inp = el("input", { type: "number", step: "any", min: "0", value: ch.uohm ?? "", class: sure ? "" : "need", "aria-label": "Shunt de la barre de retour, en µΩ", "data-hil-shunt": "" });
    const put = (sureNow) => { const v = +inp.value; if (!(v > 0)) { toast("Une résistance positive, en µΩ.", "warn"); return; } commit(`shunt de la barre ${fmt(v)} µΩ`, (p) => setShunt(p, v, sureNow)); };
    inp.addEventListener("change", () => put(true)); inp.addEventListener("keydown", (e) => { if (e.key === "Enter") put(true); });
    return el("div", { class: "side-section", "data-fold-note": sure ? "entré" : "exemple" }, el("h3", null, "Shunt de la barre"),
      el("label", { class: "field" }, el("span", { class: "field-label" }, "Résistance (µΩ)"), inp),
      el("p", { class: "small muted" }, sure ? `Entré : le shunt emulator écrit ± ${fmt((ch.uohm * ch.imax) / 1000)} mV à ± ${fmt(ch.imax)} A.` : "Un exemple : la valeur que le bloc de la carte a dimensionnée. Entrez celle du shunt réel de la barre, ou confirmez-la (Entrée)."),
      sure ? null : btn("Confirmer", () => put(true), { small: true, primary: true, icon: "check" }));
  }
  /* the records of the rig, read back : one or more files ; each judged and kept, in one step */
  function recordsButton() {
    const file = el("input", { type: "file", accept: ".csv,.txt", multiple: true, hidden: true, "data-hil-records": "", onChange: async (e) => { const F = [...(e.target.files || [])]; e.target.value = ""; if (F.length) readFiles(F); } });
    const b = btn("Lire les relevés du rig…", () => file.click(), { small: true, primary: true, icon: "upload", tip: "Un relevé par mission (ou plusieurs dans un fichier, avec une colonne « mission ») : chacun est jugé par les oracles des exigences, comme au Banc HIL" });
    return el("span", { class: "hil-rec" }, b, file);
  }
  async function readFiles(F) {
    const S = rigState(P()), M = missions(), all = {}, unknown = [], bad = [];
    for (const f of F) { const r = readRecord(await f.text()); if (r.error) { bad.push(`${f.name} : ${r.error}`); continue; }
      const J = judgeRecords(P(), d(), M, r, { target: S.target, file: f.name, when: new Date().toISOString() }); Object.assign(all, J.runs); unknown.push(...J.unknown); }
    const n = Object.keys(all).length;
    if (n) commit(`${n} relevé${n > 1 ? "s" : ""} lu${n > 1 ? "s" : ""}`, (p) => putRuns(p, all));
    toast([n ? `${n} relevé${n > 1 ? "s" : ""} jugé${n > 1 ? "s" : ""} : ${Object.values(all).filter((x) => x.ok).length} succès.` : "Aucun relevé jugé.", unknown.length ? `Mission inconnue : ${[...new Set(unknown)].join(", ")}.` : "", ...bad].filter(Boolean).join(" "), n && !bad.length ? "success" : "warn", 8000);
  }
  const base = () => `hil_rig_${String((P() && P().name) || "projet").replace(/[^\w-]+/g, "_").toLowerCase()}`;
  const save = (name, text, mime) => { download(name, text, mime); toast(`${name} écrit.`, "success", 3000); };
  const vectors = () => { if (!R.ok) { toast(R.why, "info"); return; } save(`${base()}_test_vectors.csv`, vectorsCsv(vectorRows(P(), R, missions())), "text/csv"); };

  draw();
  const off = store.on("change", () => draw());
  return () => { off(); V.destroy(); setGuide([]); };
}
registerModule({ key: "hilrig", label: "HIL rig", icon: "sensor", tip: "Électronique 7 : la vraie carte sur le banc — le rig généré de la Table du labo, ses channels par nature, la fault insertion, les cibles SIL → EVK → proto → finale, les missions et leurs relevés", render });
