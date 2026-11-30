/* DynamiteOrbit.ai — Labo, the TABLE : several boards on one bench (point 6, JP, 20 novembre 2026). Two views at a switch : « Table » — the
   boards laid side by side as they are (their outline, their connectors where they are), the cables between them, the lab supply drawn above
   and corded to the board it feeds ; « Schéma des liaisons » — one column per board, its connector pins in rows, the cables between them.
   In both, a click on a pin, then on a pin of another board, lays a cable — checked first : the tool refuses the incompatible and says why
   (pcba/lab_table.js). Two boards whose connectors match are linked at once when the second is put on the table. Each cable is On / Off, or
   goes ; every change is one undoable step. Nothing is simulated together : the table says how the boards are wired, the guide what does
   not hold — and the screen says it. Route : #/elab/table. The usage followed : a wiring diagram, pins in columns, a wire drawn from pin to pin.
   COPIES (the node boards of a chain and their main board, connected together) : a board may be on the table several times — one
   design, several boards built — each copy named « #2 », « #3 »… ; « +1 en daisy chain » lays one more, cabled out → in after the last, and
   « Compléter la daisy chain » lays all the bus counts (pcba/lab_table.js chainCopy, completeChain). */

import { el, svg, icon, btn, toast, onOff, confirmBox } from "../core/dom.js";
import { asExample, dropExample } from "../core/examples.js";
import { go, setGuide } from "../core/app.js";
import { store } from "../core/store.js";
import { pickList } from "../core/pick_list.js";
import { boardGroups } from "../core/artefact_groups.js";
import { resolveBoard } from "../pcba/model.js";
import { LIBRARY } from "../pcba/library.js";
import { PORT_KINDS, portsOf, portOf, linkCheck, tableOf, tableLinks, tableIssues, putBoard, takeBoard, addLink, removeLink, setLinkOn, benchFeeds, autoLinks, baseOf, copyNo, boardAt, throughOf, chainCopy, completeChain } from "../pcba/lab_table.js";
import { systemIssues } from "../pcba/lab_system.js";
import { roleOf, BOARD_ROLES } from "../pcba/board_role.js";
import { svgView } from "./svg_view.js";
import { gearPic } from "./elab_gear.js";
import { rs485Board } from "../demo/demo_rs485.js";
import { demoBoard } from "../demo/demo_pcba.js";
import { roverBoard, ROVER_BOARD_ID } from "../demo/demo_rover_board.js";
import { systemRun } from "./elab_system.js";
import { fieldDevices, fieldTaken, fieldIssues, setFieldOn } from "../pcba/lab_field.js";
import { drawFieldTable, fieldHeight, fieldSection } from "./elab_field.js";

const fr = (v) => String(+(+v).toPrecision(3)).replace(".", ",");
const MODES = [["table", "Table", "pcb"], ["schema", "Schéma des liaisons", "branch"], ["run", "En marche", "play"]];      // « En marche » : JP, 27 novembre 2026

export function tableScreen(main) {
  const st = { mode: "table", pick: null, open: false }, left = el("aside", { class: "side" }), right = el("aside", { class: "side right" }), host = el("div", { class: "lab-table-host" });
  const centre = el("div", { class: "lab-table-centre" }), root = el("div", { class: "studio" }, left, centre, right); main.append(root);
  const bar = el("div", { class: "lab-table-bar" }); centre.append(bar, host);
  const V = svgView(host, { label: "La table du labo : les cartes et leurs câbles", cls: "lab-table-svg", data: "data-lab-table", grab: "[data-port], [data-cable], [data-field]", maxFit: 3 });
  const P = () => store.project, T = () => tableOf(P()), boards = () => T().boards.map((key) => ({ key, b: boardAt(P(), key) })).filter((x) => x.b);
  const named = (key) => (copyNo(key) > 1 ? `${baseOf(key)} #${copyNo(key)}` : key), mark = (node, attr) => { node.setAttribute(attr, ""); return node; };
  /* a click on a pin : the first one is held, the second lays the cable — or says why not */
  function pickPort(key) {
    if (!st.open) { const q = portOf(P(), key); if (q) toast(`${q.board} · ${q.pin} — ${q.net} (${PORT_KINDS[q.kind].fr.toLowerCase()}${q.volts ? `, ${fr(q.volts)} V` : ""}). Montage verrouillé : « Déverrouiller » pour changer un câble.`, "info", 5000); return; }
    if (!st.pick) { st.pick = key; draw(); return; }
    if (st.pick === key) { st.pick = null; draw(); return; }
    const a = st.pick; st.pick = null; const c = linkCheck(portOf(P(), a), portOf(P(), key));      // checked before anything is written : a refusal is said, nothing changes
    if (!c.ok) { toast(c.why, "warn", 7000); draw(); return; }
    let res = null; store.commit(`Table du labo : câble ${a} ↔ ${key}`, (p) => { res = addLink(p, a, key); });
    if (res && !res.ok) toast(res.why, "warn", 7000); else if (res) toast(`Câble ${res.link.id} posé.`, "success");
  }
  const portDot = (p, x, y, r, label) => svg("g", { class: `lab-port${st.pick === p.key ? " picked" : ""}${p.debug ? " debug" : ""}`, "data-port": p.key, role: "button", tabindex: "0", "aria-label": `${p.board} ${p.pin} — ${p.net}` },
    svg("circle", { cx: x, cy: y, r, fill: PORT_KINDS[p.kind].color, stroke: "#fff", "stroke-width": r * 0.3 }), label ? svg("text", { x: x + r * 1.6, y: y + r * 0.45, "font-size": r * 1.3, class: "lab-port-label" }, label) : null);
  const cable = (l, a, b, sag) => { const off = l.on === false, mid = Math.max(a[1], b[1]) + sag, d = `M${a[0]},${a[1]} C${a[0]},${mid} ${b[0]},${mid} ${b[0]},${b[1]}`;
    return svg("g", { class: `lab-cable${off ? " off" : ""}${l.ok ? "" : " bad"}`, "data-cable": l.id }, svg("path", { d, class: "halo" }), svg("path", { d, stroke: l.ok ? PORT_KINDS[l.kind].color : "#dc2626" })); };
  let drag = null;
  V.svg.addEventListener("pointerdown", (e) => { const n = e.target.closest && e.target.closest("[data-port]"); drag = n && st.open ? n.dataset.port : null; });
  V.svg.addEventListener("pointerup", (e) => { const n = e.target.closest && e.target.closest("[data-port]"); if (drag && n && n.dataset.port !== drag) { st.pick = drag; pickPort(n.dataset.port); } drag = null; });      // a drag from a pin to another : a cable
  function toggleField(key, on = null) {
    const d = fieldDevices(P()).find((x) => x.key === key); if (!d) return;
    if (st.mode !== "run" && !st.open) { toast("Montage verrouillé : « Déverrouiller » pour débrancher un appareil — ou « En marche », pour l'essayer débranché.", "info", 5000); return; }
    const plug = on === null ? d.some : on; store.commit(`Table du labo : ${d.name} ${plug ? "rebranché" : "débranché"} (${named(d.board)})`, (p) => setFieldOn(p, d.wires.map((w) => w.key), plug));
  }
  V.svg.addEventListener("click", (e) => { const fd = e.target.closest && e.target.closest("[data-field]"); if (fd) { toggleField(fd.dataset.field); return; } if (st.mode === "run") { RUN().click(e.target); return; } const port = e.target.closest && e.target.closest("[data-port]"), c = e.target.closest && e.target.closest("[data-cable]"); if (port) pickPort(port.dataset.port); else if (c) selectLink(c.dataset.cable); });
  V.svg.addEventListener("keydown", (e) => { const port = e.target.closest && e.target.closest("[data-port]"); if (port && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pickPort(port.dataset.port); } });
  let chosen = null; const selectLink = (id) => { chosen = id; drawRight(); const row = right.querySelector(`[data-cable-row="${CSS.escape(id)}"]`); if (row) row.scrollIntoView({ block: "nearest" }); };

  /* the table : each board as it is, its pins where its connectors are ; the lab supply above, corded to what it feeds */
  function drawTable(g) {
    const k = 3, gap = 44, at = new Map(), box = new Map(); let x = 44, H = 0, y0 = 90, rowH = 0, W = 0, rowUnder = 0;      // x from 44 : the lane of the field wires left of the first board      // a long table wraps into rows (the node boards of a chain) : it stays readable at « Ajuster »
    /* under each board : the pills of the bundles it receives, then its field devices (pcba/lab_field.js) — the next row starts below them */
    const FD = fieldDevices(P()), devOf = (key) => FD.filter((d) => d.board === key), inTo = new Map();
    for (const l of tableLinks(P()).filter((q) => q.A && q.B)) { const kk = `${l.A.board}:${l.A.ref}>${l.B.board}:${l.B.ref}`; if (!inTo.has(l.B.board)) inTo.set(l.B.board, new Set()); inTo.get(l.B.board).add(kk); }
    const pills = (key) => (inTo.get(key) || new Set()).size, under = (key) => 24 + pills(key) * 28 + fieldHeight(devOf(key).length);
    for (const { key, b } of boards()) { const R = resolveBoard(b, LIBRARY), bb = R.bbox, w = (bb[2] - bb[0]) * k, h = (bb[3] - bb[1]) * k, role = BOARD_ROLES[roleOf(b)];
      if (x > 44 && x + w > 1500) { x = 44; y0 += rowH + Math.max(150, rowUnder + 50); rowH = 0; rowUnder = 0; } rowH = Math.max(rowH, h); rowUnder = Math.max(rowUnder, under(key)); W = Math.max(W, x + w); box.set(key, { x, y: y0 + h + 24, w });
      g.append(svg("rect", { x, y: y0, width: w, height: h, rx: 6, class: "lab-table-board", stroke: role.color }), svg("text", { x, y: y0 - 8, class: "lab-table-name" }, svg("title", null, b.name || b.id), named(key)), svg("text", { x, y: y0 + h + 16, class: "lab-table-role", fill: role.color }, role.fr));
      for (const p of portsOf(b, key)) { const [ref, n] = p.pin.split("."), pad = (R.pads || []).find((q) => q.ref === ref && String(q.n) === n); const px = pad ? x + (pad.x - bb[0]) * k : x + w / 2, py = pad ? y0 + (bb[3] - pad.y) * k : y0 + h / 2; at.set(p.key, [px, py]); g.append(portDot(p, px, py, 3.2, null)); }
      x += w + gap; H = Math.max(H, y0 + h + under(key) + 10); }
    for (const l of tableLinks(P())) { const a = at.get(l.a), b = at.get(l.b); if (a && b) g.prepend(cable(l, a, b, 60)); }
    /* each bundle of cables between two connectors says where it goes (JP, 28 novembre 2026 : « je ne vois pas les liens entre les cartes ») :
       « <out connector> → <in connector> · <its nets> » under the bundle, on a pill */
    const bundles = new Map(); for (const l of tableLinks(P()).filter((x) => x.A && x.B)) { const k = `${l.A.board}:${l.A.ref}>${l.B.board}:${l.B.ref}`; if (!bundles.has(k)) bundles.set(k, []); bundles.get(k).push(l); }
    const short = (key) => (T().boards.some((q) => q !== key && baseOf(q) === baseOf(key)) ? `#${copyNo(key)}` : key), used = new Map();
    for (const [k, L] of bundles) { const to = box.get(L[0].B.board); if (!to) continue; const off = L.every((l) => l.on === false), bad = L.some((l) => !l.ok);
      const nets = L.map((l) => l.A.net), fam = [...new Set(nets.map((n) => (/RS-?485/i.test(n) ? "RS-485" : /^CAN/i.test(n) ? "CAN" : "")).filter(Boolean))];
      /* under the board it feeds : its connector, where the bundle comes from, what it carries */
      const text = `${L[0].B.ref} ← ${short(L[0].A.board)} ${L[0].A.ref} · ${fam.length ? `${fam.join(", ")} · ` : ""}${L.length} fil${L.length > 1 ? "s" : ""}${off ? " · Off" : ""}`, w = text.length * 7.6 + 20, n = used.get(to) || 0; used.set(to, n + 1);
      const x = to.x, y = to.y + n * 28;
      g.append(svg("g", { class: `lab-bundle${off ? " off" : ""}${bad ? " bad" : ""}`, "data-bundle": k }, svg("title", null, `${k.replace(">", " → ")} : ${nets.join(", ")}`), svg("rect", { x, y, width: w, height: 24, rx: 12 }), svg("text", { x: x + w / 2, y: y + 17, "text-anchor": "middle" }, text))); }
    for (const { key } of boards()) { const bx = box.get(key); if (bx && devOf(key).length) drawFieldTable(g, devOf(key), bx.x, bx.y + pills(key) * 28 + 6, bx.w, at); }
    benchFeeds(P(), fieldTaken(P())).forEach((f, i) => { const pic = gearPic({ kind: "supply", v: f.volts, ilim: null, on: true }, `Alimentation de laboratoire — ${f.port.net}`), px = i * 210, py = -80; for (const [k2, v] of Object.entries({ x: px, y: py, width: 190, height: 104 })) pic.setAttribute(k2, v); g.append(pic);
      const plus = at.get(f.port.key), minus = f.ground ? at.get(f.ground.key) : null, jack = (jx, jy) => [px + jx, py + jy];
      if (plus) g.append(cable({ id: `feed-${i}`, ok: true, kind: "power" }, jack(164, 78), plus, 30)); if (minus) g.append(cable({ id: `feed-${i}g`, ok: true, kind: "ground" }, jack(132, 78), minus, 30)); });
    return { w: Math.max(W, 200), h: H + 90, y: -90 };
  }
  /* the schema : one column per board, its connector pins in rows, the cables between columns */
  function drawSchema(g) {
    const colW = 300, rowH = 20, at = new Map(); let H = 0;
    boards().forEach(({ key, b }, i) => { const x = i * colW, ports = portsOf(b, key), role = BOARD_ROLES[roleOf(b)]; g.append(svg("text", { x, y: 0, class: "lab-table-name" }, named(key)), svg("text", { x, y: 14, class: "lab-table-role", fill: role.color }, role.fr));
      let y = 34, last = null; for (const p of ports) { if (p.ref !== last) { g.append(svg("text", { x, y: y + 4, class: "lab-table-conn" }, p.debug ? `${p.ref} — programmation (${ports.filter((q) => q.ref === p.ref).length} broches, à la sonde de débogage)` : p.ref)); y += rowH; last = p.ref; }
        if (p.debug) continue;      // a programming header goes to the debug probe, never to another board : one line says it, its pins are not drawn
        const px = i % 2 ? x + 8 : x + 150; at.set(p.key, [px, y]); g.append(portDot(p, px, y, 5, `${p.pin.split(".")[1]} · ${p.net}${p.volts ? ` (${fr(p.volts)} V)` : ""}`)); y += rowH; }
      H = Math.max(H, y); });
    for (const l of tableLinks(P())) { const a = at.get(l.a), b = at.get(l.b); if (a && b) g.prepend(svg("g", { class: `lab-cable${l.on === false ? " off" : ""}${l.ok ? "" : " bad"}`, "data-cable": l.id }, svg("path", { d: `M${a[0]},${a[1]} C${(a[0] + b[0]) / 2},${a[1]} ${(a[0] + b[0]) / 2},${b[1]} ${b[0]},${b[1]}`, class: "halo" }), svg("path", { d: `M${a[0]},${a[1]} C${(a[0] + b[0]) / 2},${a[1]} ${(a[0] + b[0]) / 2},${b[1]} ${b[0]},${b[1]}`, stroke: l.ok ? PORT_KINDS[l.kind].color : "#dc2626" }))); }
    return { w: Math.max(boards().length * colW, 300), h: H + 20, y: -20 };
  }
  /* « En marche » : the two kinds of boards at work (modules/elab_system.js) — each frame redraws the drawing and the right pane only */
  let run = null; const RUN = () => (run = run || systemRun({ project: P, redraw: () => { if (st.mode === "run") paint(); }, refresh: () => draw(), toggleField }));
  function paint() {
    V.svg.replaceChildren(); const g = svg("g"); V.svg.append(g);
    if (!boards().length) { V.setBox(400, 100); g.append(svg("text", { x: 0, y: 40, class: "lab-table-name" }, "La table est vide : posez une carte, à gauche.")); }
    else { const box = st.mode === "table" ? drawTable(g) : st.mode === "schema" ? drawSchema(g) : RUN().draw(g); g.setAttribute("transform", `translate(0 ${-box.y})`); V.setBox(box.w, box.h); }
    if (st.mode === "run") RUN().right(right);
  }
  function draw() {
    const lock = btn(st.open ? "Montage déverrouillé" : "Montage verrouillé", () => { st.open = !st.open; st.pick = null; draw(); }, { small: true, primary: st.open, icon: st.open ? "edit" : "lock", tip: st.open ? "Les câbles se changent à la souris : un clic sur une broche puis sur une autre, ou un glisser de l'une à l'autre ; chaque câble est vérifié. Cliquer pour verrouiller." : "Le montage est tenu : les câbles viennent des cartes et de l'IA. Déverrouiller pour les changer à la souris, en connaissance de cause.", cls: "lab-lock" }); lock.setAttribute("aria-pressed", st.open ? "true" : "false");
    bar.replaceChildren(lock, el("div", { class: "role-switch", role: "radiogroup", "aria-label": "Vue de la table" }, MODES.map(([k, l, ic]) => el("button", { type: "button", role: "radio", "aria-checked": st.mode === k ? "true" : "false", class: st.mode === k ? "on" : "", style: { "--g": "#0f766e" }, "data-mode": k, onClick: () => { st.mode = k; draw(); } }, icon(ic), el("span", null, l)))),
      ...(st.mode === "run" ? [...RUN().bar(), el("span", { class: "grow" }), el("span", { class: "chip", "data-tip": "La carte principale et les cartes de cell block tournent ensemble : l'alimentation de chacune lue de ses blocs, le round-robin et ses frames, le logiciel de la carte principale contre le module simulé. Ce qui ne l'est pas est dit dans la marge de droite." }, icon("info"), " Frames et fonctions HW simulées")] : [
      el("span", { class: "muted small grow" }, !st.open ? " Montage verrouillé : un clic sur une broche dit ce qu'elle porte." : st.pick ? ` Câble depuis ${st.pick} : cliquez la broche d'arrivée, sur une autre carte (Échap annule).` : " Un clic sur une broche, puis sur une broche d'une autre carte — ou un glisser de l'une à l'autre : un câble, vérifié avant d'être posé."),
      el("span", { class: "chip", "data-tip": "Dans les vues Table et Schéma, les cartes ne sont pas simulées ensemble : la table dit comment elles sont câblées, et le guide ce qui ne tient pas. « En marche » les fait tourner ensemble." }, icon("info"), " Câblage, pas simulation")]));
    if (st.mode !== "run" && run) run.stop();
    paint(); drawLeft(); if (st.mode !== "run") drawRight();
    setGuide([...tableIssues(P()).map((x) => ({ ...x, go: x.link ? () => selectLink(x.link) : null })), ...fieldIssues(P()), ...systemIssues(P()).map((x) => ({ ...x, fix: x.chain ? { label: "Compléter la daisy chain", run: () => complete(x.chain.board, x.chain.n) } : undefined }))]);
  }
  function drawLeft() {
    const t = T(), others = store.boards.filter((b) => !t.boards.some((k) => baseOf(k) === b.id)), sys = systemIssues(P()).find((x) => x.chain);
    left.replaceChildren(el("div", { class: "side-head" }, el("h2", null, "La table du labo")),
      el("div", { class: "side-actions" }, btn("Une carte", () => go("#/elab"), { small: true, icon: "chip", tip: "Revenir au Labo d'une carte : ses essais, ses appareils, ses oscilloscopes" }),
        (() => { const r = btn("Exemple : le Rover", rover, { small: true, primary: !t.boards.length, icon: "cloud", tip: "L'exemple mécatronique : la carte d'interface du Rover sur la table, avec les appareils de son système lus de ses connecteurs — batterie 2S, ESC, servo, codeur, capteur de distance, pare-chocs, arrêt d'urgence, ordinateur de bord" }); r.setAttribute("data-rover-example", ""); return r; })(),
        btn("Exemple : trois cartes", example, { small: true, icon: "cloud", tip: "Deux nœuds RS-485 et la carte de contrôle du variateur : ils se relient d'office par leurs connecteurs" }),
        t.boards.some((k) => { const b = store.board(baseOf(k)); return b && b.example; }) ? (() => { const x = btn("Retirer l'exemple", dropExamples, { small: true, icon: "trash", tip: "Le vrai produit arrive : les cartes d'exemple quittent le projet, en une étape annulable" }); x.dataset.exampleDrop = "table"; return x; })() : null, btn("Relier d'office", relinkAll, { small: true, icon: "link", tip: "Relier les cartes de la table dont les connecteurs portent les mêmes nets — ce qui est déjà posé reste" })));
    const sc = el("div", { class: "side-scroll" }); left.append(sc);
    sc.append(el("div", { class: "side-section", "data-fold-note": `${t.boards.length} carte(s)` }, el("h3", null, "Sur la table"),
      sys ? el("div", { class: "side-actions" }, mark(btn(`Compléter la daisy chain (${sys.chain.n})`, () => complete(sys.chain.board, sys.chain.n), { small: true, primary: true, icon: "link", tip: sys.text }), "data-chain-complete")) : null,
      t.boards.length ? boards().map(({ key: id, b }) => { const role = BOARD_ROLES[roleOf(b)], thru = throughOf(b), lastCopy = !t.boards.some((k) => baseOf(k) === b.id && copyNo(k) > copyNo(id));
        return el("div", { class: "lab-table-row", style: { "--g": role.color } }, icon(role.icon), el("span", { class: "grow" }, el("b", null, named(id)), el("small", null, ` ${b.name || ""}`)),
          thru && lastCopy ? mark(btn("+1", () => one(b.id), { small: true, icon: "link", tip: `Poser une carte ${b.id} de plus, câblée en daisy chain : ${thru.out} de ${named(id)} → ${thru.in} de la nouvelle` }), "data-chain-add") : null,
          btn("", () => store.commit(`Table du labo : ${named(id)} retirée`, (p) => takeBoard(p, id)), { small: true, icon: "trash", tip: `Retirer ${named(id)} de la table, avec ses câbles` })); }) : el("p", { class: "muted small" }, "Aucune carte."),
      others.length ? el("div", { class: "field", "data-put": "", "data-artefact-pick": "board" }, el("span", { class: "field-label" }, "Poser une carte"), pickList({ label: "Poser une carte", value: null, empty: "Choisir…", groups: boardGroups(others), onPick: (id) => { let added = []; store.commit(`Table du labo : ${id} posée`, (p) => { added = putBoard(p, id); }); toast(added.length ? `${id} posée : ${added.length} câble(s) posé(s) d'office — ses connecteurs portent les mêmes nets.` : `${id} posée : aucun connecteur ne correspond, câblez-la à la main.`, "success", 6000); } })) : null));
    sc.append(el("div", { class: "side-section" }, el("h3", null, "Les couleurs"), Object.entries(PORT_KINDS).map(([k, K]) => el("p", { class: "lab-table-key small", style: { "--g": K.color } }, el("i"), ` ${K.fr}`))));
  }
  function drawRight() {
    const L = tableLinks(P()); right.replaceChildren(el("div", { class: "side-head" }, el("h2", null, `Les câbles (${L.length})`)));
    const sc = el("div", { class: "side-scroll" }); right.append(sc);
    for (const [kind, K] of Object.entries(PORT_KINDS)) { const mine = L.filter((l) => l.kind === kind); if (!mine.length) continue;
      sc.append(el("div", { class: "side-section", "data-fold-note": String(mine.length) }, el("h3", { style: { color: K.color } }, K.fr), mine.map((l) => el("div", { class: `lab-cable-row${l.id === chosen ? " sel" : ""}${l.ok ? "" : " bad"}${l.on === false ? " off" : ""}`, "data-cable-row": l.id, style: { "--g": K.color } },
        (() => { const sw = onOff(l.on !== false, (on) => { if (!st.open) { toast("Montage verrouillé : « Déverrouiller » pour changer un câble.", "info"); return; } store.commit(`Câble ${l.id} ${on ? "On" : "Off"}`, (p) => setLinkOn(p, l.id, on)); }, `Le câble ${l.id}`); sw.disabled = !st.open; return sw; })(),
        el("span", { class: "grow" }, el("b", null, `${l.id} `), `${l.a.replace(":", " ")} → ${l.b.replace(":", " ")}`, el("small", null, ` ${(l.A || {}).net || "?"} ↔ ${(l.B || {}).net || "?"}${l.auto ? " · posé d'office" : ""}`), l.ok ? null : el("small", { class: "bad" }, ` ${l.why}`)),
        btn("", () => store.commit(`Câble ${l.id} retiré`, (p) => removeLink(p, l.id)), { small: true, icon: "trash", tip: `Retirer le câble ${l.id}`, disabled: !st.open }))))); }
    if (!L.length) sc.append(el("p", { class: "muted small", style: { padding: "0 .8rem" } }, "Aucun câble : posez deux cartes dont les connecteurs s'accordent, ou câblez à la main."));
    const FD = fieldDevices(P()); if (FD.length) sc.append(fieldSection(FD, { toggle: (d, on) => toggleField(d.key, on) }));
  }
  /* the example boards on the table leave together — the real product arrives (JP, 30 novembre 2026) : one undoable step */
  async function dropExamples() {
    const ids = T().boards.map((k) => baseOf(k)).filter((k, i, a) => a.indexOf(k) === i).filter((k) => { const b = store.board(k); return b && b.example; });
    if (!ids.length || !(await confirmBox("Retirer les exemples", `${ids.join(", ")} : ${ids.length > 1 ? "des exemples" : "un exemple"}. ${ids.length > 1 ? "Ils quittent" : "Il quitte"} le produit, avec ${ids.length > 1 ? "leurs jumeaux mécaniques et leur place" : "son jumeau mécanique et sa place"} sur la table. (Ctrl + Z pour revenir.)`, "Retirer", true))) return;
    store.commit(`Table du labo : ${ids.length} exemple(s) retiré(s)`, (p) => { for (const k of ids) dropExample(p, "board", k); });
    toast("Exemples retirés : la table est prête pour les cartes du produit.", "success", 5000);
  }
  /* the Rover (v0.284.0) : one board and the devices of its system, read from its connectors — put alone, no cable to the boards already there */
  function rover() {
    store.commit("Table du labo : exemple du Rover", (p) => { p.boards = p.boards || []; if (!p.boards.some((x) => x.id === ROVER_BOARD_ID)) p.boards.push(asExample(roverBoard(), "roverBoard")); const t = (p.labTable = tableOf(p)); if (!t.boards.includes(ROVER_BOARD_ID)) t.boards.push(ROVER_BOARD_ID); }, { board: ROVER_BOARD_ID });      // its twin born in the same step
    toast(`${ROVER_BOARD_ID} posée : ses appareils — batterie, ESC, servo, codeur, capteur de distance, pare-chocs, arrêt d'urgence, ordinateur de bord — sont lus de ses connecteurs, chaque fil à sa broche.`, "success", 7000);
  }
  function example() {
    const want = [asExample(rs485Board(), "rs485"), asExample({ ...rs485Board(), id: "NODE-485-B", name: "Nœud de mesure RS-485 (deuxième)" }, "rs485b"), asExample(demoBoard(), "drive")];
    store.commit("Table du labo : exemple de trois cartes", (p) => { p.boards = p.boards || []; for (const b of want) { if (!p.boards.some((x) => x.id === b.id)) p.boards.push(b); putBoard(p, b.id); } });
    toast("Trois cartes posées et reliées d'office : les deux nœuds par leur bus RS-485 et leur 5 V, la carte de contrôle par son 5 V.", "success", 7000);
  }
  function one(id) { let r = null; store.commit(`Table du labo : une carte ${id} de plus, en daisy chain`, (p) => { r = chainCopy(p, id); }); if (r) toast(`${named(r.key)} posée : ${r.links.length} câble(s) en daisy chain.`, "success", 6000); }
  function complete(id, n) { let r = []; store.commit(`Table du labo : la daisy chain complétée (${n} ${id})`, (p) => { r = completeChain(p, id, n); }); toast(r.length ? `${r.length} carte(s) ${id} posée(s), câblées en daisy chain : la table porte les ${n} du bus.` : "La daisy chain est déjà complète.", "success", 7000); }
  function relinkAll() { let n = 0; store.commit("Table du labo : reliées d'office", (p) => { const t = (p.labTable = tableOf(p)); for (let i = 0; i < t.boards.length; i++) for (let j = i + 1; j < t.boards.length; j++) for (const l of autoLinks(boardAt(p, t.boards[i]), boardAt(p, t.boards[j]), t.boards[i], t.boards[j])) if (!t.links.some((x) => (x.a === l.a && x.b === l.b) || (x.a === l.b && x.b === l.a))) { let c = t.links.length + 1; while (t.links.some((x) => x.id === `C${c}`)) c++; t.links.push({ id: `C${c}`, ...l }); n++; } }); toast(n ? `${n} câble(s) posé(s) d'office.` : "Rien de plus à relier d'office.", "info"); }
  const key = (e) => { if (e.key === "Escape" && st.pick) { st.pick = null; draw(); } };
  document.addEventListener("keydown", key);
  const off = store.on("change", () => draw());
  draw();
  return () => { off(); if (run) run.stop(); document.removeEventListener("keydown", key); V.destroy(); setGuide([]); };
}
