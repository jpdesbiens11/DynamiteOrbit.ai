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

const fr = (v, d = 3) => String(+(+v).toPrecision(d)).replace(".", ",");
/** The real-time target of the rig : it runs the plant model and drives the channels that follow it. */
export const PLANT = "Plant model 1.5D (cible temps réel) → PSU module, shunt, VOUT, cell simulator, NTC";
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
const cell = (x) => { const s = String(x ?? ""); return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export const vectorsCsv = (rows) => `${[["n", "mission", "mission name", "class", "t (s)", "event", "channel", "does", "requirements aimed"], ...rows.map((r) => [r.n, r.id, r.name, r.cls, r.t, r.title, r.channel, r.does, r.keys])].map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`;

/* ---------- the records brought back ---------- */
/** What a record of the rig must hold, said to the lab and to an AI. */
export const RECORD_FORMAT = "Un relevé par mission, une ligne par seconde, comme le relevé du Banc HIL (Logiciel › Banc HIL › Exporter le relevé) : « t (s) », « Vmax (V) », « Vmin (V) », « T max (°C) », « I (A, + discharge) », « state » (0 Normal, 1 Derated, 2 Emergency, 3 Shutdown), « bleeding block » (une colonne d'un relevé d'avant dont le nom commence par « bleeding » se lit de même), puis une colonne par sortie du logiciel (k_drv.level : 1 bobine commandée). Plusieurs missions dans un fichier : une colonne « mission » en tête, l'identifiant de la mission des vecteurs. Un fichier d'une seule mission peut porter cet identifiant dans son nom.";
const HEAD = { t: /^t(\s*\(s\)|_s)?$/i, vmax: /^vmax/i, vmin: /^vmin/i, temp: /^t\s*max/i, current: /^i(\s|$|\()/i, state: /^state$/i, bleed: /^bleeding\b/i, mission: /^mission$/i };
const splitCsv = (line) => { const out = []; let cur = "", q = false; for (let i = 0; i < line.length; i++) { const ch = line[i];
  if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; } else if (ch === '"') q = true; else if (ch === ",") { out.push(cur); cur = ""; } else cur += ch; }
  out.push(cur); return out.map((x) => x.trim()); };
/** A record file read back. → { groups: [{ mission (id or ""), L: { rec, recRefs } }], error } — the values back in the units of the bench (mV, 0,1 °C, mA, ms) */
export function readRecord(text) {
  const lines = String(text || "").split(/\r?\n/).filter((l) => l.trim() && !/^\s*(#|;)/.test(l)), head = lines.length ? splitCsv(lines[0].replace(/I \(A, \+ discharge\)/, "I (A + discharge)")) : [];      // quoted since v0.270.0 ; a record written before has it unquoted
  const col = {}; head.forEach((h, i) => { for (const [k, re] of Object.entries(HEAD)) if (col[k] === undefined && re.test(h)) { col[k] = i; return; } });
  if (col.t === undefined || col.vmax === undefined) return { groups: [], error: "La première ligne ne nomme pas les colonnes d'un relevé : il faut au moins « t (s) » et « Vmax (V) »." };
  const named = new Set(Object.values(col)), outs = head.map((h, i) => ({ h, i })).filter((x) => !named.has(x.i)), by = new Map();
  for (const l of lines.slice(1)) { const c = splitCsv(l), n = (k, f = 1) => (col[k] === undefined ? 0 : Math.round((+String(c[col[k]]).replace(",", ".") || 0) * f));
    const id = col.mission === undefined ? "" : c[col.mission]; if (!by.has(id)) by.set(id, []);
    by.get(id).push({ t: n("t", 1000), vmax: n("vmax", 1000), vmin: n("vmin", 1000), temp: n("temp", 10), current: n("current", 1000), state: n("state"), bleed: n("bleed"), out: outs.map((x) => +c[x.i] || 0) }); }
  return { groups: [...by].map(([mission, rec]) => ({ mission, L: { rec: rec.sort((a, b) => a.t - b.t), recRefs: outs.map((x) => x.h) } })), error: "" };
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
