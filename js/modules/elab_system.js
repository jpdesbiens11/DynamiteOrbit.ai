/* DynamiteOrbit.ai — Labo, table : the view « En marche » — the two kinds of boards at work together (JP, 27 novembre 2026 : « 2 pcb types that
   speak to each other when powered with 12 V and do all functions related to HW » ; choix par menu : « Les 2 cartes en marche »).
   Above the main board, the lab supply on its 12 V connector, On / Off ; to the right, the node boards in a daisy chain, each with what it reads
   and its bleed resistor, the one that transmits now lit (the token moves one slot a frame of the screen : slowed down, said) ; under them, ONE
   cycle of the round-robin to scale — each frame, its silence, the cycle in its period. In the right pane, every hardware function of the main
   board — its net, its pin, its value now — and the frame of the node chosen, byte by byte. What runs : the software of the main board against
   the module on its bench (sw/sw_live.js) ; the boards set WAKE and the silence of the round-robin themselves (pcba/lab_system.js). The usage
   followed : a system bench — supplies, boards, harness — with a bus analyser's timing view under it.
   The node boards drawn are the COPIES on the table, in the order of the daisy chain (par menu : « En ligne, comme le module ») : a copy the
   chain no longer reaches is silent and the main goes to timeout ; a slot with no board is a virtual copy, dashed. The connectors named on the
   drawing are read from the boards (the 12 V supply, the cable of the chain, the in and out of a node). */

import { el, svg, btn, onOff, toast } from "../core/dom.js";
import { systemOf, systemPower, roundRobin, nodeReadings, blockFrame, benchFromBoards, hwFunctions, chainSlots, FRAME, SYSTEM_GAPS } from "../pcba/lab_system.js";
import { liveStart, liveSet, liveStep, liveDrive, liveForce } from "../sw/sw_live.js";
import { fieldDevices, fieldForce } from "../pcba/lab_field.js";
import { drawFieldRun, drawBlockPlugs, fieldSection } from "./elab_field.js";
import { portsOf, throughOf } from "../pcba/lab_table.js";
import { cfgOf } from "../sw/sw_objects.js";
import { STATE_NAMES } from "../sw/sw_units.js";
import { gearPic } from "./elab_gear.js";
import { benchMissions, missionStart, missionStep, missionVerdict } from "../pcba/lab_mission.js";
import { missionBar, drawMissionBand, missionSection } from "./elab_mission.js";

const fr = (v, d = 1) => String(+(+v).toFixed(d)).replace(".", ",");
const SPEEDS = [1, 10, 60, 180], DRIVES = [["rest", "Repos", { mode: "rest" }], ["charge", "Charge", { mode: "charge" }], ["discharge", "Décharge 1 C", { mode: "discharge", c: 1 }]];
const STATE_COL = ["#16a34a", "#ca8a04", "#dc2626", "#7f1d1d"];

/** o : { project(), redraw() — the drawing and the right pane, each frame ; refresh() — the whole screen, after a click } → { bar(), draw(g) → box, right(pane), click(target), stop() } */
export function systemRun(o) {
  const st = { v12: true, cut: false, run: false, speed: 10, drive: "rest", sel: 1, token: 0, L: null, key: "", timer: 0, ackUntil: 0, fk: null, fL: null, F: { set: {}, coil: false, silent: false, words: [] }, mis: "", M: null, V: null };
  const design = (s) => ((o.project().software) || []).find((d) => d.board === s.main.id && d.plant && d.plant.kind !== "vehicle") || null;      // « En marche » runs a module and its cell block boards ; a vehicle runs on the Banc HIL
  function ensure() {
    const s = systemOf(o.project()), d = s && design(s), k = s && d ? `${s.main.id}|${s.node.id}|${d.id}` : "";
    if (k !== st.key) { st.key = k; st.L = d ? liveStart(d, 10) : null; if (st.L) { liveDrive(st.L, { mode: "rest", start: 3.8 }); force(d); inputs(s, d); liveStep(st.L, 100); } }
    if (st.L && d) force(d);
    return { s, d };
  }
  /* the field devices unplugged on the table (pcba/lab_field.js) : what an open wire gives, held on the inputs of the software — read again when
     the table changes ; WAKE and ACK are the boards' and the bench's, held in inputs() below */
  function force(d) {
    const fk = JSON.stringify(((o.project() || {}).labTable || {}).fieldOff || []); if (fk === st.fk && st.L === st.fL) return;
    st.fk = fk; st.fL = st.L; st.F = fieldForce(o.project(), d.plant || {}, st.L.inputs); const pl = d.plant || {}, set = { ...st.F.set }; delete set[pl.wake]; delete set[pl.ack];
    liveForce(st.L, set, { coil: st.F.coil });
  }
  /* the boards set two inputs of the bench by themselves : WAKE is the 12 V, the round-robin is silent without its bus side or with the chain cut */
  function inputs(s, d) { const P = systemPower(s, { v12: st.v12 }), b = benchFromBoards(P, st.cut || s.out.length > 0), pl = d.plant || {};
    const fs = st.F.set || {}, ms = st.M ? st.M.set : {};      // ms : what the mission played sets on these inputs (pcba/lab_mission.js)
    if (pl.wake) liveSet(st.L, pl.wake, b.wake && !(pl.wake in fs) && ms[pl.wake] !== 0 ? 1 : 0); if (pl.lost) liveSet(st.L, pl.lost, b.lost || st.F.silent || ms[pl.lost] ? 1 : 0);
    if (pl.ack) liveSet(st.L, pl.ack, (Date.now() < st.ackUntil || ms[pl.ack]) && !(pl.ack in fs) ? 1 : 0);
    for (const [id, v] of Object.entries(st.L.force || {})) liveSet(st.L, id, v);      // an unplugged wire holds against an event of the mission
    return P; }
  /* what a field device reads or does now, in the units of physics — what the software is given (an unplugged one : what its open wire gives) */
  function fieldValue(d, s, dd) {
    const L = st.L; if (!L) return null; const pl = dd.plant || {}, S = L.set, m = L.m.last, V = (mv) => `${fr((mv || 0) / 1000, 1)} V`;
    if (d.id === "shunt") return { text: `${fr((S[pl.current] || 0) / 1000, 1)} A` }; if (d.id === "vtap") return { text: V(S[pl.vout]) }; if (d.id === "module") return { text: V(S[pl.vmod]) };
    if (d.id === "ntc") return d.design === s.main.id ? { text: `${fr((S.adc_to || 0) / 10)} °C` } : { text: `${d.wires.filter((w) => /^NTC/.test(w.port.net)).length} NTC, dans la frame` };
    if (d.id === "contactor") { const cmd = !!m[pl.contactor], closed = cmd && !L.coilCut; return { text: `${closed ? "fermé" : "ouvert"} · bobine ${cmd ? 1 : 0}`, on: closed }; }
    if (d.id === "vehicle") return { text: d.wires.some((w) => /^WAKE/.test(w.port.net)) ? `WAKE ${S[pl.wake] ? 1 : 0} · EN ${S.veh_en ? 1 : 0} · PRES ${S.pres ? 1 : 0}` : "CAN FD" };
    if (d.id === "orders") return { text: `WAKE ${S[pl.wake] ? 1 : 0} · EN ${S.veh_en ? 1 : 0} · PRES ${S.pres ? 1 : 0}` };
    if (d.id === "cells") return { text: "alimente la carte" };
    return { text: "commande à venir" };
  }
  function tick() { const { s, d } = ensure(); if (!st.L) return;
    if (st.M && !st.M.done) { missionStep(st.L, st.M, 200 * st.speed, () => inputs(s, d)); if (st.M.done) { st.V = missionVerdict(o.project(), d, st.L, st.M); pause(); toast(st.V.ok ? `Mission terminée : succès (${st.V.held} limite(s) tenue(s)).` : `Mission terminée : exigences en échec — ${st.V.fails.join(", ") || st.V.idle.join(", ")}.`, st.V.ok ? "success" : "warn", 7000); } }
    else { inputs(s, d); liveStep(st.L, Math.max(1, Math.round((200 * st.speed) / st.L.m.dt))); }
    st.token = (st.token + 1) % (s.n + 2); o.redraw(); }
  /* a mission of the Banc HIL on the boards (step 3) : the bench starts afresh — the mission sets its own start — with the table as it is */
  const missions = () => { const { s, d } = ensure(); return s && d ? benchMissions(o.project(), d) : []; };
  function startMission() { const m = missions().find((x) => x.id === st.mis), { s, d } = ensure(); if (!m || !d) return;
    st.L = liveStart(d, 10); st.fL = null; force(d); st.M = missionStart(m.p); st.V = null; st.ackUntil = 0; inputs(s, d); if (st.speed < 60) st.speed = 60; play(); }
  function stopMission() { if (st.M && !st.M.done) { st.M.done = true; const { d } = ensure(); st.V = missionVerdict(o.project(), d, st.L, st.M); } pause(); }
  /* what the table changes against the Banc HIL, said with the verdict */
  const changed = (s) => [...(!st.v12 ? ["12 V coupé"] : []), ...(st.cut ? ["daisy chain débranchée"] : []), ...(s && s.out.length ? [`${s.out.length} nœud${s.out.length > 1 ? "s" : ""} hors chaîne`] : []), ...fieldDevices(o.project()).filter((x) => x.some).map((x) => `${x.name} débranché`)];
  const play = () => { st.run = true; clearInterval(st.timer); st.timer = setInterval(tick, 200); o.refresh(); }, pause = () => { st.run = false; clearInterval(st.timer); st.timer = 0; o.refresh(); };
  const drive = (k) => { st.drive = k; const { s } = ensure(); if (st.L && s) { const p = { ...DRIVES.find((x) => x[0] === k)[2] }; if (p.c) { p.a = Math.round(p.c * st.L.plant.S.capAh * 10) / 10; delete p.c; } liveDrive(st.L, p); } if (!st.run) play(); else o.refresh(); };
  const last = () => (st.L ? st.L.m.last : {});

  function bar() {
    const sw12 = onOff(st.v12, (on) => { st.v12 = on; const { s, d } = ensure(); if (st.L) inputs(s, d); toast(on ? "12 V présent : la carte principale alimente le bus side des cartes de cell block, le round-robin reprend." : "12 V coupé : les cartes de cell block sont silent, la carte principale reste en standby sur le module, le contactor s'ouvre.", "info", 5000); o.refresh(); }, "Alimentation 12 V de la carte principale");
    return [el("label", { class: "sys-12v", "data-sys-12v": "" }, sw12, el("b", null, " 12 V")),
      ...missionBar(missions(), st.mis, !!(st.M && !st.M.done), { pick: (id) => { st.mis = id; o.refresh(); }, start: startMission, stop: stopMission }),
      el("div", { class: "role-switch", role: "radiogroup", "aria-label": "Ce que fait le module" }, DRIVES.map(([k, l]) => el("button", { type: "button", role: "radio", "aria-checked": st.drive === k ? "true" : "false", class: st.drive === k ? "on" : "", style: { "--g": "#2563eb" }, "data-sys-drive": k, disabled: !!(st.M && !st.M.done), onClick: () => { st.M = null; st.V = null; drive(k); } }, l))),
      btn(st.run ? "Pause" : "Marche", () => (st.run ? pause() : play()), { small: true, primary: !st.run, icon: st.run ? "pause" : "play" }),
      el("select", { "aria-label": "Vitesse du temps", style: { width: "auto" }, onChange: (e) => { st.speed = Number(e.target.value); } }, SPEEDS.map((k) => el("option", { value: k, selected: k === st.speed }, `×${k}`))),
      btn(st.cut ? "Rebrancher la daisy chain" : "Débrancher la daisy chain", () => { st.cut = !st.cut; o.refresh(); }, { small: true, icon: "link", tip: "Un connecteur de la daisy chain décroche : la carte principale ne reçoit plus de frames — timeout, puis emergency (avec le 12 V)" }),
      btn("Acquitter", () => { st.ackUntil = Date.now() + 500; }, { small: true, icon: "check", tip: "L'entrée d'acquittement (ACK) de la carte principale, appuyée un instant" })];
  }

  function draw(g) {
    const { s, d } = ensure();
    if (!s || !d) { g.append(svg("text", { x: 0, y: 30, class: "lab-table-name" }, s ? `Le logiciel de ${s.main.id} n'a pas de module simulé : posez-le (Logiciel), puis revenez.` : "Posez une carte principale et une carte qui l'écoute, reliées par leur bus RS-485.")); return { w: 900, h: 60, y: -10 }; }
    const P = systemPower(s, { v12: st.v12 }), m = last(), R = roundRobin(s.n), reads = nodeReadings(st.L.plant, s.n), talk = P.bus && !st.cut;
    const mx = 0, my = 140, mw = 330, mh = 300, cx0 = mw + 90, cw = 118, ch = 120, cgap = 22, cy = my + 40;
    /* the lab supply on the 12 V connector */
    const pic = gearPic({ kind: "supply", v: 12, ilim: null, on: st.v12 }, "Alimentation de laboratoire 12 V"); if (pic) { for (const [k, v] of Object.entries({ x: 0, y: -20, width: 190, height: 104 })) pic.setAttribute(k, v); g.append(pic); }
    g.append(svg("path", { d: `M164,58 C164,110 40,100 40,${my}`, class: `sys-cord${st.v12 ? "" : " off"}` }), svg("text", { x: 48, y: my - 8, class: "sys-small" }, `${supplyRef(s.main) ? `${supplyRef(s.main)} · ` : ""}12 V`));
    /* the main board : its rails, its state, what it drives */
    const state = m["module.state"] || 0, items = hwFunctions(s.main, d, m).flatMap((x) => x.items);
    g.append(svg("rect", { x: mx, y: my, width: mw, height: mh, rx: 8, class: "sys-board" }), svg("text", { x: mx + 12, y: my + 22, class: "sys-title" }, `${s.main.id} — carte principale`));
    const named = (s.main.nets || []).map((n) => n.name), rails = [...new Set(["+12V", ...named.filter((r) => /^\+\d{2,3}V$/.test(r)), "VSYS", "+5V", "+3V3", "+5V_ISO", "+5V_CISO"])].filter((r) => named.includes(r)).slice(0, 8);      // the 12 V, the module's rail, the rails after them : two rows at most
    rails.forEach((r, i) => { const on = P.main.on.has(r), x = mx + 12 + (i % 4) * 78, y = my + 36 + Math.floor(i / 4) * 24; g.append(svg("rect", { x, y, width: 72, height: 18, rx: 9, class: `sys-rail${on ? " on" : ""}` }), svg("text", { x: x + 36, y: y + 13, class: "sys-rail-t", "text-anchor": "middle" }, r)); });
    g.append(svg("rect", { x: mx + 12, y: my + 94, width: mw - 24, height: 44, rx: 6, fill: STATE_COL[state] || "#475569", class: "sys-state" }), svg("text", { x: mx + mw / 2, y: my + 122, "text-anchor": "middle", class: "sys-state-t" }, `${STATE_NAMES[state] || "?"}${st.v12 ? "" : " · standby, sans 12 V"}`));
    items.filter((x) => x.dir === "dout").forEach((x, i) => { const px = mx + 30 + (i % 4) * 76, py = my + 170 + Math.floor(i / 4) * 62, col = x.device === "led" ? (/vert/i.test(x.name) ? "#22c55e" : /jaune/i.test(x.name) ? "#eab308" : "#ef4444") : "#f97316";
      g.append(svg("circle", { cx: px, cy: py, r: 13, class: `sys-lamp${x.on ? " on" : ""}`, fill: x.on ? col : "#334155" }), svg("text", { x: px, y: py + 28, "text-anchor": "middle", class: "sys-small" }, short(x)), svg("text", { x: px, y: py + 40, "text-anchor": "middle", class: "sys-pin" }, x.net)); });
    /* the daisy chain : the four wires, lit when the bus side has its supply and the chain holds */
    const jx = mx + mw, jy = my + 60, xs = (k) => cx0 + (k - 1) * (cw + cgap);
    g.append(svg("path", { d: `M${jx},${jy} C${jx + 50},${jy} ${xs(1) - 50},${cy + 30} ${xs(1)},${cy + 30}`, class: `sys-chain${talk ? "" : " off"}${st.cut ? " cut" : ""}` }), svg("text", { x: jx + 6, y: jy - 8, class: "sys-small" }, chainLabel(s)));
    const slots = chainSlots(s);
    for (const q of slots) { const k = q.slot, x = xs(k), r = reads[k - 1], speaks = talk && q.kind !== "out", now = speaks && st.token === k, sel = st.sel === k;
      if (k > 1) g.append(svg("path", { d: `M${xs(k - 1) + cw},${cy + 30} L${x},${cy + 30}`, class: `sys-chain${speaks ? "" : " off"}${q.kind === "virtual" ? " virtual" : ""}` }));
      g.append(svg("g", { class: `sys-node${now ? " talk" : ""}${sel ? " sel" : ""}${P.bus ? "" : " dark"}${q.kind === "board" ? "" : ` ${q.kind}`}`, "data-node": String(k), "data-node-kind": q.kind, role: "button", tabindex: "0", "aria-label": `Nœud ${k}${q.key ? ` — ${q.key}` : " — copie virtuelle"}` },
        svg("rect", { x, y: cy, width: cw, height: ch, rx: 7 }), svg("text", { x: x + 8, y: cy + 17, class: "sys-title" }, `Nœud ${k}`), svg("text", { x: x + cw - 8, y: cy + 17, class: "sys-pin", "text-anchor": "end" }, q.kind === "virtual" ? "virtuelle" : `#${q.key.includes("#") ? q.key.split("#")[1] : 1}`),
        svg("text", { x: x + 8, y: cy + 38, class: "sys-val" }, `${fr(r.mv / 1000, 3)} V`), svg("text", { x: x + 8, y: cy + 56, class: "sys-small" }, `NTC · ${fr(r.ntc[0] / 10)} °C`),
        svg("path", { d: `M${x + 8},${cy + 76} h8 l3,-6 l5,12 l5,-12 l5,12 l5,-12 l3,6 h8`, class: `sys-bleed${r.bleed ? " on" : ""}` }), svg("text", { x: x + 62, y: cy + 80, class: "sys-small" }, r.bleed ? "balancing ON" : "balancing OFF"),
        svg("text", { x: x + 8, y: cy + 106, class: "sys-small" }, !P.bus ? "silent : pas de 12 V" : q.kind === "out" ? "hors chaîne : silent" : now ? `transmet — slot ${k}` : `slot ${k}`))); }
    /* the field devices of the main board, under it ; the cell block and the flex of each node under it (pcba/lab_field.js) */
    const FD = fieldDevices(o.project()), mine = FD.filter((f) => f.design === s.main.id);
    const fh = drawFieldRun(g, mine, mx, my + mh + 22, (f) => fieldValue(f, s, d));
    if (fh) g.append(svg("text", { x: mx, y: my + mh + 16, class: "sys-small" }, "Les appareils du système, sur les connecteurs de la carte principale — un clic en débranche un"));
    for (const q of slots.filter((x) => x.key)) drawBlockPlugs(g, FD.filter((f) => f.board === q.key), xs(q.slot) + 4, cy + ch + 6);
    /* one cycle of the round-robin, to scale */
    /* the mission and its states band (step 3), across the width of the chain */
    const TW = xs(s.n) + cw, by = my + mh + 70 + (fh ? fh + 34 : 0), m0 = st.M ? missions().find((x) => x.id === st.mis) : null;
    const bh = st.M && st.L ? drawMissionBand(g, mx + 70, by, TW - 70, st.L, st.M, d, m0 ? m0.name : "") + 44 : 0;
    const ty = by + bh, X = (t) => (t / R.period) * TW;
    g.append(svg("text", { x: 0, y: ty - 26, class: "lab-table-name" }, `Un cycle du round-robin, à l'échelle — ${R.baud.toLocaleString("fr-CA")} bauds, frame de ${FRAME.bytes} octets`), svg("line", { x1: 0, y1: ty + 34, x2: TW, y2: ty + 34, class: "sys-axis" }));
    for (const t of [0, 25, 50, 75, 100].filter((x) => x <= R.period)) g.append(svg("line", { x1: X(t), y1: ty + 30, x2: X(t), y2: ty + 38, class: "sys-axis" }), svg("text", { x: X(t), y: ty + 52, "text-anchor": "middle", class: "sys-small" }, `${t} ms`));
    if (talk) for (const q of R.slots.filter((x) => (slots[x.slot - 1] || {}).kind !== "out")) g.append(svg("rect", { x: X(q.t0), y: ty, width: Math.max(2, X(q.t1) - X(q.t0)), height: 26, rx: 2, class: `sys-slot${st.token === q.slot ? " talk" : ""}` }), svg("text", { x: X(q.t0) + 2, y: ty - 4, class: "sys-pin" }, String(q.slot)));
    else g.append(svg("text", { x: 0, y: ty + 18, class: "lab-table-name" }, st.cut ? "Daisy chain débranchée : aucune frame — timeout à la carte principale." : "Aucune frame : sans 12 V, le bus side des cartes de cell block n'est pas alimenté."));
    g.append(svg("line", { x1: X(R.cycle), y1: ty - 8, x2: X(R.cycle), y2: ty + 40, class: "sys-cycle" }), svg("text", { x: X(R.cycle) + 4, y: ty + 10, class: "sys-small" }, `cycle ${fr(R.cycle, 1)} ms sur ${R.period} ms`));
    g.append(svg("text", { x: 0, y: ty + 74, class: "sys-small" }, `Frame ${fr(R.frame, 2)} ms · silence t3,5 et turnaround ${fr(R.gap, 2)} ms · le nœud 1 ouvre le cycle toutes les ${R.period} ms · le token avance d'un slot par image (ralenti) · exemples à confirmer`));
    return { w: Math.max(TW, 900), h: ty + 90 + 30, y: -30 };
  }
  /* the connectors named on the drawing, read from the boards : the 12 V supply of the main, the cable of the chain, the in and out of a node */
  const supplyRef = (main) => { const b = (main.blocks || []).find((x) => x.template === "conn_power" && Math.abs((Number((x.params || {}).v) || 0) - 12) <= 4), net = b && (b.connect || {}).VIN, q = net && portsOf(main).find((x) => x.net === net && !x.debug); return q ? q.ref : ""; };
  const mineOf = (l, s) => (l.A.design === s.main.id ? l.A : l.B);
  const chainLabel = (s) => { const P = s.cables.map((l) => mineOf(l, s)); return P.length ? `${P[0].ref} · ${[...new Set(P.map((q) => q.net))].join(", ")}` : "RS-485"; };
  const chainWords = (s) => { const P = s.cables.map((l) => mineOf(l, s)), t = throughOf(s.node), ref = P.length ? P[0].ref : "";
    return `Depuis ${s.main.id}${ref ? `, ${ref}` : ""}${t ? ` → ${t.in} de la première, puis ${t.out} → ${t.in} de carte en carte` : ", puis de carte en carte"} : l'ordre de la chaîne est celui des slots du round-robin.`; };
  const short = (x) => (x.device ? { led: "LED", buzzer: "buzzer", pump: "pump", fan: "fan" }[x.device] || x.device : /contacteur|coil|bobine/i.test(x.name) ? "contactor" : x.name.split(" ")[0]);

  function right(pane) {
    const { s, d } = ensure(); pane.replaceChildren(el("div", { class: "side-head" }, el("h2", null, "En marche")));
    const sc = el("div", { class: "side-scroll" }); pane.append(sc); if (!s || !d) return;
    sc.append(missionSection({ m: missions().find((x) => x.id === st.mis) || null, M: st.M, L: st.L, V: st.V, changed: st.M ? changed(s) : [] }));
    const m = last(), mod = (d.objects || []).find((x) => x.kind === "module_state"), tl = mod ? cfgOf(mod).t_lost : null;
    sc.append(el("div", { class: "side-section", "data-fold-note": STATE_NAMES[m["module.state"] || 0] }, el("h3", null, "Le module"),
      el("p", { class: "small" }, `État : ${STATE_NAMES[m["module.state"] || 0]} · 12 V ${st.v12 ? "présent" : "absent (standby)"} · daisy chain ${st.cut ? "débranchée" : s.out.length ? `coupée après le nœud ${s.nodes.length} (${s.out.length} hors chaîne)` : "branchée"}${tl ? ` · timeout ${tl} ms` : ""}.`)));
    for (const gr of hwFunctions(s.main, d, m)) sc.append(el("div", { class: "side-section", "data-fold-note": `${gr.items.length}` }, el("h3", null, gr.name),
      gr.items.map((x) => el("div", { class: "sys-fn", "data-sys-fn": x.id }, el("i", { class: `sys-dot${x.on ? " on" : ""}${x.dir === "ain" ? " val" : ""}` }), el("span", { class: "grow" }, x.name, el("small", null, x.net ? ` ${x.net} · ${x.pin}` : " frame des nœuds")), el("b", null, x.text)))));
    const slots = chainSlots(s), words = { board: "dans la daisy chain", out: "hors chaîne — silent, la carte principale manque sa frame", virtual: "copie virtuelle : aucune carte sur la table" };
    sc.append(el("div", { class: "side-section", "data-fold-note": `${s.nodes.length} en chaîne${s.out.length ? ` · ${s.out.length} hors` : ""}${s.virtual ? ` · ${s.virtual} virtuelle(s)` : ""}` }, el("h3", null, "La daisy chain"),
      el("p", { class: "small muted" }, chainWords(s)),
      slots.map((q) => el("div", { class: `sys-fn sys-chain-row ${q.kind}`, "data-chain-slot": String(q.slot) }, el("i", { class: `sys-dot${q.kind === "board" ? " on" : ""}` }), el("span", { class: "grow" }, `Slot ${q.slot} `, el("small", null, words[q.kind])), el("b", null, q.key ? q.key.replace("#", " #") : "—")))));
    const r = nodeReadings(st.L.plant, s.n)[st.sel - 1], bytes = blockFrame(st.sel, r);
    sc.append(el("div", { class: "side-section", "data-fold-note": `${bytes.length} octets` }, el("h3", null, `La frame du nœud ${st.sel}`),
      el("p", { class: "small muted" }, FRAME.what), el("code", { class: "sys-hex", "data-sys-frame": String(st.sel) }, bytes.map((b) => b.toString(16).toUpperCase().padStart(2, "0")).join(" ")),
      el("p", { class: "small" }, `${fr(r.mv / 1000, 3)} V · ${fr(r.ntc[0] / 10)} °C · balancing ${r.bleed ? "ON" : "OFF"} — un clic sur un nœud choisit sa frame.`)));
    const FD = fieldDevices(o.project()); if (FD.length) sc.append(fieldSection(FD, { toggle: (f, on) => o.toggleField && o.toggleField(f.key, on), value: (f) => fieldValue(f, s, d), words: st.F.words }));
    sc.append(el("div", { class: "side-section", "data-fold-note": `${SYSTEM_GAPS.length}` }, el("h3", null, "Ce qui n'est pas simulé"), el("ul", { class: "small" }, SYSTEM_GAPS.map((t) => el("li", null, t)))));
  }
  function click(target) { const c = target.closest && target.closest("[data-node]"); if (!c) return false; st.sel = Number(c.dataset.node); o.redraw(); return true; }
  return { bar, draw, right, click, stop: () => { clearInterval(st.timer); st.timer = 0; st.run = false; }, get state() { return st; } };
}
