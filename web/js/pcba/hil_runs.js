/* DynamiteOrbit.ai — Électronique 7, the HIL rig : what it PLAYS and what it BRINGS BACK (pcba/hil_rig.js for the rig itself).
   The TEST VECTORS : the missions of the Banc HIL (drawn from the requirements, in the order and with the On / Off of the plan of the missions —
   pcba/lab_mission.js benchMissions), event by event, each written as what a channel of the rig does, in the units of physics : the plant model
   of the rig's real-time target (mode, current or power, the starting voltage of the cell blocks, the air), the cell simulator and the NTC emulators
   when a mission pushes a limit, the 12 V lines, the auxiliary contact and the restbus when a mission inserts a fault.
   The RECORDS : the rig logs a mission as the Banc HIL records it (sw/sw_live.js recordCsv : one line a second, the same columns, a « mission »
   column first when one file holds several) ; each record read back is judged by the SAME oracles as the virtual bench (sw/sw_req_missions.js
   missionOutcome) — and a record of the virtual bench, read back, gives its own verdict exactly (a test holds it). Only the verdict is kept
   (`hilRig.runs`), with the target it was played on, the file and the time : a record is never written by an AI. Pure. */

import { INSTRUMENTS, mcuReach } from "./hil_rig.js";
import { boardAt } from "./lab_table.js";
import { missionOutcome } from "../sw/sw_req_missions.js";
import { vehicleOf } from "../sw/sw_vehicle.js";

const fr = (v, d = 3) => String(+(+v).toPrecision(d)).replace(".", ",");
/** The real-time target of the rig : it runs the plant model and drives the channels that follow it. */
export const PLANT = "Plant model 1.5D (cible temps réel) → PSU module, shunt, VOUT, cell simulator, NTC";
/** The real-time target of the rig of a VEHICLE (the Rover, v0.285.0) : the vehicle model drives the battery emulator, the encoder emulator, the
    analog source of the distance sensor and the contact relays, and reads the pulses of the ESC and of the servo. */
export const VEH_PLANT = "Modèle du véhicule (cible temps réel) → émulateur de batterie, émulateur de codeur, capteur de distance, relais de contact ; lit les impulsions ESC et servo";
const MODE = { charge: "charge", discharge: "décharge", power: "puissance imposée", rest: "repos" };

/** Which channel of the rig drives each input of the software : the software id → { channel, net (of the connector) }. */
export function inputMap(project, rig) {
  const out = {}, d = rig.d; if (!d) return out;
  for (const c of rig.channels) { const board = boardAt(project, c.board); if (!board) continue;
    if (c.inst === "restbus" || c.inst === "chain") { for (const o of c.sw) if (!out[o.id] || c.inst === "restbus") out[o.id] = { channel: c, net: c.nets[0] }; continue; }
    c.nets.forEach((net) => { const reach = mcuReach(board, [net]); for (const o of (d.objects || []).filter((x) => x.hw && reach.has(x.hw.net) && x.hw.board === c.design)) if (!out[o.id]) out[o.id] = { channel: c, net }; }); }
  return out;
}
const said = (o, v) => (o === "k_fb" ? { open: "ouvert (fault insertion : fil ouvert)", closed: "fermé, bobine coupée (fault insertion : contactor collé)", follows: "suit la bobine" }[v] || String(v) : null);
/** The test vectors : one line per thing a channel does, mission by mission. missions : benchMissions. → [{ n, id, name, cls, t (s), title, channel, does, keys }] */
export function vectorRows(project, rig, missions) {
  if (vehicleOf(rig.d)) return vehVectorRows(rig, missions);
  const map = inputMap(project, rig), find = (inst, design) => rig.channels.find((c) => c.inst === inst && (!design || c.design === design)) || null, node = rig.node;
  const rows = [];
  missions.forEach((m, i) => { let first = true;
    for (const e of (m.p && m.p.events) || []) { const t = Math.round(e.t / 100) / 10, base = { n: i + 1, id: m.id, name: m.name, cls: m.clsName || m.cls, t, title: e.title || "" };
      const push = (channel, does) => { rows.push({ ...base, channel, does, keys: first ? (m.p.keys || []).join(" ") : "" }); first = false; };
      if (e.plant) { const p = e.plant, bits = p.mode ? [`mode ${MODE[p.mode] || p.mode}`] : [];
        if (p.mode === "power" && p.power !== undefined) bits.push(`P ${fr(p.power)} kW`); else if (p.a && p.mode !== "rest") bits.push(`I ${fr(p.a)} A`);
        if (p.start) bits.push(`cell blocks partis de ${fr(p.start)} V`); if (p.amb !== undefined) bits.push(`air ${fr(p.amb)} °C`); if (p.push) bits.push(`courant poussé ${fr(p.push)} A`); if (p.cMax) bits.push(`charge au plus ${fr(p.cMax)} C`);
        if (bits.length) push(PLANT, bits.join(" · "));
        const cells = find("cells", node), ntc = find("ntc", node);
        if (p.cellHi) push(cells ? `${INSTRUMENTS.cells.en} · ${cells.key}` : "Cell simulator", `un cell block monté à ${fr(p.cellHi, 4)} V`);
        if (p.cellLo) push(cells ? `${INSTRUMENTS.cells.en} · ${cells.key}` : "Cell simulator", `un cell block descendu à ${fr(p.cellLo, 4)} V`);
        if (p.heatTo) push(ntc ? `${INSTRUMENTS.ntc.en} · ${ntc.key}` : "NTC emulator", `les cells chauffées jusqu'à ${fr(p.heatTo)} °C`); }
      for (const [id, v] of Object.entries(e.set || {})) { const m2 = map[id], where = m2 ? `${INSTRUMENTS[m2.channel.inst].en} · ${m2.channel.key}${m2.channel.inst === "dio" ? ` · ${m2.net}` : ""}` : `entrée du logiciel ${id}`;
        const does = said(id, v) || (m2 && m2.channel.inst === "dio" ? `${m2.net} à ${+v ? "12 V" : "0 V"}` : m2 && (m2.channel.inst === "restbus" || m2.channel.inst === "chain") ? (+v ? "plus aucune frame des nœuds (fault insertion : chaîne coupée)" : "les frames des nœuds reprennent") : `${id} = ${v}`);
        push(where, does); }
      for (const [id, ms] of Object.entries(e.pulse || {})) { const m2 = map[id]; push(m2 ? `${INSTRUMENTS[m2.channel.inst].en} · ${m2.channel.key} · ${m2.net}` : `entrée du logiciel ${id}`, `${m2 ? m2.net : id} : une impulsion de 12 V pendant ${fr(ms)} ms`); }
    } });
  return rows;
}
/* the vectors of a VEHICLE : what the onboard computer asks (the UART interface of the rig plays it), where the obstacle is (the analog source of the
   distance sensor follows the model), the contacts and the battery emulator — each on the channel of the rig that does it */
function vehVectorRows(rig, missions) {
  const ch = (inst, what) => { const c = rig.channels.find((x) => x.inst === inst && (!what || x.what === what)); return c ? `${INSTRUMENTS[inst].en} · ${c.key}` : INSTRUMENTS[inst].en; }, rows = [];
  missions.forEach((m, i) => { let first = true;
    for (const e of (m.p && m.p.events) || []) { const p = e.plant; if (!p) continue; const base = { n: i + 1, id: m.id, name: m.name, cls: m.clsName || m.cls, t: Math.round(e.t / 100) / 10, title: e.title || "" };
      const push = (channel, does) => { rows.push({ ...base, channel, does, keys: first ? (m.p.keys || []).join(" ") : "" }); first = false; };
      if (e.t === 0) push(VEH_PLANT, `mise sous tension${p.boot !== undefined ? ` · l'ordinateur de bord démarre en ${fr(p.boot)} s` : ""}${p.soc ? ` · batterie à ${fr(p.soc)} %` : ""}${p.cellV ? ` · émulateur à ${fr(p.cellV)} V par élément` : ""}`);
      if (e.t > 0 && (p.speed !== undefined || p.steer !== undefined || p.link !== undefined || p.appStop !== undefined)) { const bits = [];
        if (p.link === 0) bits.push("plus aucune trame (fault insertion : consignes absentes)"); else if (p.link === 1 && e.t > 0) bits.push("les trames reprennent");
        if (p.speed !== undefined) bits.push(`consigne de vitesse ${fr(p.speed)} m/s`); if (p.steer) bits.push(`braquage ${fr(p.steer)} ‰`); if (p.appStop) bits.push("arrêt d'urgence de l'application");
        if (bits.length) push(ch("uart"), bits.join(" · ")); }
      if (p.obstacle) push(ch("analog"), `un obstacle à ${fr(p.obstacle)} m devant : la tension suit la distance du modèle`); else if (p.obstacle === 0 && e.t > 0) push(ch("analog"), "plus d'obstacle : la tension de la portée");
      if (p.dsens === 0) push(ch("analog"), "fil ouvert (fault insertion) : 0 V"); if (p.enc === 0) push(ch("encoder"), "voies A et B figées (fault insertion : codeur débranché)");
      if (p.estop) push(ch("contact", "Emergency stop"), "relais ouvert : arrêt d'urgence enfoncé"); else if (p.estop === 0 && e.t > 0) push(ch("contact", "Emergency stop"), "relais fermé : relâché");
      if (p.bump) push(ch("contact", "Bumper"), "relais ouvert : le pare-chocs s'ouvre"); else if (p.bump === 0 && e.t > 0) push(ch("contact", "Bumper"), "relais fermé");
      if (p.cellV && e.t > 0) push(ch("battery"), `${fr(p.cellV)} V par élément, tenus quelle que soit la charge`); else if (p.cellV === 0 && e.t > 0) push(ch("battery"), "suit la batterie du modèle"); }
  });
  return rows;
}
const cell = (x) => { const s = String(x ?? ""); return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export const vectorsCsv = (rows) => `${[["n", "mission", "mission name", "class", "t (s)", "event", "channel", "does", "requirements aimed"], ...rows.map((r) => [r.n, r.id, r.name, r.cls, r.t, r.title, r.channel, r.does, r.keys])].map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`;

/* ---------- the records brought back ---------- */
/** What a record of the rig must hold, said to the lab and to an AI. */
export const RECORD_FORMAT = "Un relevé par mission, une ligne par seconde, comme le relevé du Banc HIL (Logiciel › Banc HIL › Exporter le relevé) : « t (s) », « Vmax (V) », « Vmin (V) », « T max (°C) », « I (A, + discharge) », « state » (0 Normal, 1 Derated, 2 Emergency, 3 Shutdown), « bleeding block » (une colonne d'un relevé d'avant dont le nom commence par « bleeding » se lit de même), puis une colonne par sortie du logiciel (k_drv.level : 1 bobine commandée). Plusieurs missions dans un fichier : une colonne « mission » en tête, l'identifiant de la mission des vecteurs. Un fichier d'une seule mission peut porter cet identifiant dans son nom.";
/** What a record of a VEHICLE's rig must hold : the columns of the record of the Banc HIL for a vehicle (sw/sw_vehicle.js vehRecordCsv). */
export const VEH_RECORD_FORMAT = "Un relevé par mission, dix lignes par seconde, comme le relevé du Banc HIL d'un véhicule (Logiciel › Banc HIL › Exporter l'enregistrement) : « t (s) », « speed (m/s) » (le codeur, sur le rig), « setpoint (m/s) », « distance (m) », « cell (V) », « battery (V) », « current (A) », « contact », « bumper », « estop », « link », « traction » (1 : l'ESC pousse), « esc powered » (1 : l'ESC alimenté, 0 : coupé par l'arrêt d'urgence — facultatif), « ready » et « stop » (ce que le logiciel dit, lu par la sonde de debug), « driven (s) », « state » (0 roule, 1 à l'arrêt, 2 arrêt de sécurité, 3 pas prêt), puis une colonne par sortie du logiciel. Plusieurs missions dans un fichier : une colonne « mission » en tête, l'identifiant de la mission des vecteurs.";
/** The format of the records a rig brings back, for the plant of the software on its bench. */
export const recordFormatOf = (d) => (vehicleOf(d) ? VEH_RECORD_FORMAT : RECORD_FORMAT);
const VHEAD = { t: /^t(\s*\(s\)|_s)?$/i, v: /^speed/i, sp: /^setpoint/i, dist: /^distance/i, cell: /^cell/i, vb: /^battery/i, ia: /^current/i, contact: /^contact$/i, bump: /^bumper$/i, estop: /^estop$/i, link: /^link$/i, traction: /^traction$/i, esc: /^esc powered$/i, ready: /^ready$/i, stop: /^stop$/i, drv: /^driven/i, state: /^state$/i, mission: /^mission$/i };
const HEAD = { t: /^t(\s*\(s\)|_s)?$/i, vmax: /^vmax/i, vmin: /^vmin/i, temp: /^t\s*max/i, current: /^i(\s|$|\()/i, state: /^state$/i, bleed: /^bleeding\b/i, mission: /^mission$/i };
const splitCsv = (line) => { const out = []; let cur = "", q = false; for (let i = 0; i < line.length; i++) { const ch = line[i];
  if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; } else if (ch === '"') q = true; else if (ch === ",") { out.push(cur); cur = ""; } else cur += ch; }
  out.push(cur); return out.map((x) => x.trim()); };
/** A record file read back. → { groups: [{ mission (id or ""), L: { rec, recRefs } }], error } — the values back in the units of the bench (mV, 0,1 °C, mA, ms) */
export function readRecord(text) {
  const lines = String(text || "").split(/\r?\n/).filter((l) => l.trim() && !/^\s*(#|;)/.test(l)), head = lines.length ? splitCsv(lines[0].replace(/I \(A, \+ discharge\)/, "I (A + discharge)")) : [];      // quoted since v0.270.0 ; a record written before has it unquoted
  const col = {}; head.forEach((h, i) => { for (const [k, re] of Object.entries(HEAD)) if (col[k] === undefined && re.test(h)) { col[k] = i; return; } });
  if (col.t !== undefined && col.vmax === undefined && head.some((h) => VHEAD.v.test(h))) return readVehicleRecord(lines, head);      // a vehicle's record
  if (col.t === undefined || col.vmax === undefined) return { groups: [], error: "La première ligne ne nomme pas les colonnes d'un relevé : il faut au moins « t (s) » et « Vmax (V) » (un module), ou « t (s) » et « speed (m/s) » (un véhicule)." };
  const named = new Set(Object.values(col)), outs = head.map((h, i) => ({ h, i })).filter((x) => !named.has(x.i)), by = new Map();
  for (const l of lines.slice(1)) { const c = splitCsv(l), n = (k, f = 1) => (col[k] === undefined ? 0 : Math.round((+String(c[col[k]]).replace(",", ".") || 0) * f));
    const id = col.mission === undefined ? "" : c[col.mission]; if (!by.has(id)) by.set(id, []);
    by.get(id).push({ t: n("t", 1000), vmax: n("vmax", 1000), vmin: n("vmin", 1000), temp: n("temp", 10), current: n("current", 1000), state: n("state"), bleed: n("bleed"), out: outs.map((x) => +c[x.i] || 0) }); }
  return { groups: [...by].map(([mission, rec]) => ({ mission, L: { rec: rec.sort((a, b) => a.t - b.t), recRefs: outs.map((x) => x.h) } })), error: "" };
}
/* a record of a vehicle read back : the values in the units of the bench (mm/s, mm, mV, mA, ms) */
function readVehicleRecord(lines, head) {
  const col = {}; head.forEach((h, i) => { for (const [k, re] of Object.entries(VHEAD)) if (col[k] === undefined && re.test(h)) { col[k] = i; return; } });
  const named = new Set(Object.values(col)), outs = head.map((h, i) => ({ h, i })).filter((x) => !named.has(x.i)), by = new Map(), K = { t: 1000, v: 1000, sp: 1000, dist: 1000, cell: 1000, vb: 1000, ia: 1000, drv: 1000 };
  for (const l of lines.slice(1)) { const c = splitCsv(l), n = (k) => (col[k] === undefined ? 0 : Math.round((+String(c[col[k]]).replace(",", ".") || 0) * (K[k] || 1)));
    const id = col.mission === undefined ? "" : c[col.mission]; if (!by.has(id)) by.set(id, []);
    by.get(id).push({ t: n("t"), v: n("v"), sp: n("sp"), dist: n("dist"), cell: n("cell"), vb: n("vb"), ia: n("ia"), contact: n("contact"), bump: n("bump"), estop: n("estop"), link: n("link"), traction: n("traction"), esc: col.esc === undefined ? 1 : n("esc"), ready: n("ready"), stop: n("stop"), drv: n("drv"), state: n("state"), powered: 1, out: outs.map((x) => +c[x.i] || 0) }); }
  return { groups: [...by].map(([mission, rec]) => ({ mission, L: { rec: rec.sort((a, b) => a.t - b.t), recRefs: outs.map((x) => x.h) } })), error: "", kind: "vehicle" };
}
/** The records judged : each group matched to its mission (its column, or the name of the file), its verdict by the oracles of the requirements.
    o : { target, file, when }. → { runs: { [missionId]: { ok, fails, idle, held, judged, target, file, when, seconds } }, unknown: [ids not matched] } */
export function judgeRecords(project, d, missions, read, o = {}) {
  const runs = {}, unknown = [], file = String(o.file || "");
  for (const g of read.groups || []) {
    const m = missions.find((x) => x.id === g.mission) || (!g.mission ? missions.filter((x) => file.includes(x.id)).sort((a, b) => b.id.length - a.id.length)[0] : null);
    if (!m) { unknown.push(g.mission || file || "?"); continue; }
    const V = missionOutcome(m.p, project && project.reqs, g.L, d && d.plant), last = g.L.rec[g.L.rec.length - 1];
    runs[m.id] = { ok: V.ok, fails: V.fails, idle: V.idle, held: V.held, judged: V.judged, target: o.target || "proto", file, when: o.when || "", seconds: last ? Math.round(last.t / 1000) : 0 };
  }
  return { runs, unknown };
}
/** The verdict of each mission in the last campaign of the Banc HIL. → { [missionId]: "pass" | "fail" | "none" } */
export function virtualOf(C) {
  const out = {}; if (!C) return out;
  for (const p of C.profiles || []) { const v = (C.rows || []).map((r) => r.by[p.id]).filter(Boolean); out[p.id] = v.includes("fail") ? "fail" : v.some((x) => x === "pass" || x === "covered") ? "pass" : "none"; }
  return out;
}
/** The missions by class : how many, how many held on the virtual bench, how many read back from the rig and held there. → [{ cls, name, color, n, vPass, vFail, rRun, rPass }] */
export function classRows(missions, runs = {}, C = null) {
  const V = virtualOf(C), out = [];
  for (const m of missions) { let r = out.find((x) => x.cls === m.cls); if (!r) out.push((r = { cls: m.cls, name: m.clsName || m.cls, color: m.color, n: 0, vPass: 0, vFail: 0, rRun: 0, rPass: 0 }));
    r.n++; if (V[m.id] === "pass") r.vPass++; else if (V[m.id] === "fail") r.vFail++; const k = runs[m.id]; if (k) { r.rRun++; if (k.ok) r.rPass++; } }
  return out;
}
