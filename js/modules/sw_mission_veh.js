/* DynamiteOrbit.ai — Logiciel, Banc HIL : the MISSION view of a VEHICLE (the Rover, v0.285.0) — the twin of the view of a module of cells
   (modules/sw_mission.js), drawn on the same canvas, read from the same kind of record (sw/sw_vehicle.js, ten lines a second). One chart over
   the whole mission, as a test-bench recorder draws it : the speed of the vehicle and the speed the onboard computer asks ; the distance of the
   obstacle ahead ; the voltage of a cell of the battery ; the steering — each with the limits of the REQUIREMENTS dashed, tagged with their key,
   coloured by their verdict (a speed bound of a zone of distance : its zone dashed on the distance) ; then the state of the vehicle as a band, and
   one lane per thing that is on or off — the traction, the link, an emergency stop, the bumper, ready, the software's stop, and each output the
   software commands — with its duty cycle ; and the PATH seen from above (v0.286.0), with the posts the mission placed. Nothing is computed here. What it follows : the multi-channel chart recorder of a test bench. */

import { chartLines } from "../core/req_oracle.js";
import { VEH_STATES } from "../sw/sw_vehicle.js";

const RQ_COL = { pass: "#4ade80", covered: "#4ade80", fail: "#f87171", none: "#cbd5e1", uncovered: "#fbbf24" }, STATE_COL = ["#16a34a", "#64748b", "#dc2626", "#a16207"];
const fr = (x, n = 1) => String(+(+x).toFixed(n)).replace(".", ",");

/** Draws the mission of a vehicle. o : { canvas, L (the live run), story, RQ (the requirements), res (verdicts on this record), names, full, top0 } */
export function drawVehicleMission(o) {
  const { canvas, L, story, RQ, res, names } = o, R = L.rec, refs = L.recRefs, nm = names || {};
  const w = Math.max(320, ((canvas.parentNode && canvas.parentNode.clientWidth) || 900) - 4);
  const lanes = [["Traction", (x) => x.traction, "#38bdf8"], ["Liaison avec l'ordinateur", (x) => x.link, "#22c55e"], ["Arrêt d'urgence", (x) => x.estop, "#ef4444"], ["ESC alimenté (relais)", (x) => x.esc ?? 1, "#a3e635"], ["Pare-chocs ouvert", (x) => x.bump || x.contact, "#f97316"],
    ["Prêt (logiciel)", (x) => x.ready, "#22c55e"], ["Arrêt (logiciel)", (x) => x.stop, "#ef4444"], ...refs.map((r, k) => [nm[r] || r, (x) => x.out[k], /rouge|buzz|fault/i.test(nm[r] || r) ? "#ef4444" : "#22c55e"])];
  const LBL = Math.round(Math.min(190, Math.max(96, w * 0.22))), X0 = LBL + 8, X1 = w - 10, top = 34, gap = 30, laneH = 17, H = { s: 104, d: 86, b: 76, a: 60, p: 150 };
  const h = top + 40 + Object.values(H).reduce((a, b) => a + b + gap, 0) + 22 + lanes.length * laneH + 34, dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
  const g = canvas.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = "#0b1220"; g.fillRect(0, 0, w, h); g.font = "11px system-ui, sans-serif"; g.textBaseline = "middle";
  const T = Math.max(story.total, L.t, 1000), X = (t) => X0 + (X1 - X0) * Math.min(1, t / T), yEnd = h - 24;
  /* the time axis, in seconds or minutes */
  const minutes = T > 300000, unit = minutes ? 60000 : 1000, steps = minutes ? [1, 2, 5, 10, 15, 30, 60] : [5, 10, 20, 30, 60], st = steps.find((m) => (X1 - X0) / (T / unit / m) >= 56) || steps[steps.length - 1];
  g.strokeStyle = "#16213a"; for (let m = 0; m * unit <= T; m += st) { const x = X(m * unit); g.beginPath(); g.moveTo(x, top - 14); g.lineTo(x, yEnd); g.stroke(); g.fillStyle = "#94a3b8"; g.textAlign = m ? "center" : "left"; g.fillText(`${m} ${minutes ? "min" : "s"}`, x, h - 12); }
  g.textAlign = "right"; g.fillStyle = "#64748b"; g.fillText("temps", X0 - 6, h - 12); g.textAlign = "left";
  /* the events of the mission, numbered */
  let n = 0; g.strokeStyle = "#334155"; g.setLineDash([2, 4]); for (const e of story.events) { if (e.hidden) continue; n++; const x = X(e.t); g.beginPath(); g.moveTo(x, top - 14); g.lineTo(x, yEnd); g.stroke(); g.fillStyle = "#a78bfa"; g.textAlign = "center"; g.fillText(String(n), x, 9); } g.setLineDash([]); g.textAlign = "left";
  const tagged = (y0, hh, lo, hi, Y, lines) => { const tags = [];
    for (const ln of lines) { if (ln.value < lo || ln.value > hi) continue; const yy = Y(ln.value), col = RQ_COL[ln.verdict] || "#cbd5e1"; g.strokeStyle = col; g.globalAlpha = ln.sure ? 1 : 0.65; g.lineWidth = ln.sure ? 1.4 : 1; g.setLineDash(ln.sure ? [9, 4] : [2, 3]);
      g.beginPath(); g.moveTo(X0, yy); g.lineTo(X1, yy); g.stroke(); g.setLineDash([]); g.lineWidth = 1; const txt = `${ln.key}${ln.note ? ` · ${ln.note}` : ""}`, tw = g.measureText(txt).width + 10, ty = Math.max(y0 + 7, Math.min(y0 + hh - 7, yy));
      let tx = X0 + 4; while (tags.some((t) => Math.abs(t.y - ty) < 14 && tx < t.x + t.w + 4 && t.x < tx + tw + 4)) tx = Math.max(...tags.filter((t) => Math.abs(t.y - ty) < 14).map((t) => t.x + t.w + 6)); tags.push({ x: tx, y: ty, w: tw });
      g.fillStyle = "#0b1220"; g.fillRect(tx, ty - 6, tw, 13); g.strokeStyle = col; g.strokeRect(tx, ty - 6, tw, 13); g.fillStyle = col; g.fillText(txt, tx + 5, ty + 0.5); g.globalAlpha = 1; } };
  const panel = (y0, hh, lo, hi, step, label, series, lines) => {
    const Y = (v) => y0 + hh - (hh * (Math.max(lo, Math.min(hi, v)) - lo)) / (hi - lo);
    g.fillStyle = "#e2e8f0"; g.font = "600 12px system-ui, sans-serif"; g.fillText(label, 6, y0 - 12); g.font = "11px system-ui, sans-serif";
    for (let v = lo; v <= hi + 1e-9; v += step) { const yy = Y(v); g.strokeStyle = "#16213a"; g.beginPath(); g.moveTo(X0, yy); g.lineTo(X1, yy); g.stroke(); g.fillStyle = "#94a3b8"; g.textAlign = "right"; g.fillText(fr(v, step < 1 ? 1 : 0), X0 - 6, yy); g.textAlign = "left"; }
    g.strokeStyle = "#334155"; g.strokeRect(X0, y0, X1 - X0, hh); tagged(y0, hh, lo, hi, Y, lines);
    for (const [col, f, lw = 1.6, dash = null] of series) { g.strokeStyle = col; g.lineWidth = lw; if (dash) g.setLineDash(dash); g.beginPath(); R.forEach((x, j) => { const yy = Y(f(x)); if (!j) g.moveTo(X(x.t), yy); else g.lineTo(X(x.t), yy); }); g.stroke(); g.setLineDash([]); g.lineWidth = 1; }
  };
  /* the zones of distance a speed bound names (« sous 1,2 m ») : dashed on the distance */
  const zones = res.filter((x) => x.oracle.kind === "bound" && x.oracle.if).flatMap((x) => x.oracle.if.filter((c) => c.signal === "dist").map((c) => ({ key: x.key, value: c.value, sure: x.sure, verdict: x.verdict, note: "zone" })));
  const uniq = (L2) => L2.filter((a, i) => L2.findIndex((b) => b.key === a.key && b.value === a.value) === i);
  const vHi = Math.max(1.2, Math.ceil(Math.max(0, ...R.map((x) => Math.max(x.v, x.sp))) / 500) * 0.5), cLo = Math.min(3.2, Math.floor(Math.min(...R.map((x) => x.cell)) / 100) / 10), cHi = Math.max(4.3, Math.ceil(Math.max(...R.map((x) => x.cell)) / 100) / 10);
  const sMax = Math.max(10, Math.ceil(Math.max(0, ...R.map((x) => Math.abs(x.steer) / 10)) / 10) * 10);
  let y = top + 40;
  panel(y, H.s, 0, vHi, vHi > 1.5 ? 0.5 : 0.25, "Vitesse — m/s : le véhicule, et la consigne de l'ordinateur de bord (pointillé)", [["#94a3b8", (x) => x.sp / 1000, 1.2, [4, 3]], ["#60a5fa", (x) => x.v / 1000, 2]], uniq(chartLines(RQ, res, "s").map((l) => ({ ...l, note: "" })))); y += H.s + gap;
  panel(y, H.d, 0, 4, 1, "Distance de l'obstacle devant — m (au-delà de 4 m : rien devant)", [["#22d3ee", (x) => Math.min(4, x.dist / 1000), 1.8]], uniq(zones)); y += H.d + gap;
  panel(y, H.b, cLo, cHi, 0.2, "Batterie — V par élément", [["#fbbf24", (x) => x.cell / 1000, 1.6]], uniq(chartLines(RQ, res, "b").map((l) => ({ ...l, note: "" })))); y += H.b + gap;
  panel(y, H.a, -sMax, sMax, sMax / 2, "Braquage — ° (+ à gauche)", [["#c084fc", (x) => x.steer / 10, 1.4]], []); y += H.a + gap;
  y = drawPath(g, R, X0, X1, y, H.p) + gap;
  /* the state of the vehicle, as a band ; then one lane per thing on or off, with its duty cycle */
  g.fillStyle = "#e2e8f0"; g.font = "600 12px system-ui, sans-serif"; g.fillText("État du véhicule", 6, y - 12); g.font = "11px system-ui, sans-serif";
  VEH_STATES.forEach((s0, k) => { g.fillStyle = STATE_COL[k]; g.fillRect(X0 + k * 118, y - 17, 9, 9); g.fillStyle = "#94a3b8"; g.fillText(s0, X0 + k * 118 + 13, y - 12); });
  R.forEach((x, j) => { const nx = R[j + 1] ? R[j + 1].t : x.t + 100; g.fillStyle = STATE_COL[x.state] || "#64748b"; g.fillRect(X(x.t), y, Math.max(1, X(nx) - X(x.t)), 14); }); y += 22;
  const cut = (t, k) => (t.length > k ? `${t.slice(0, k - 1)}…` : t), chars = Math.max(10, Math.floor((LBL - 40) / 6)), N = R.length || 1;
  lanes.forEach(([label, on, col], r) => { const y0 = y + r * laneH, dc = R.reduce((s, x) => s + (on(x) ? 1 : 0), 0) / N;
    g.fillStyle = "#94a3b8"; g.fillText(cut(label, chars), 6, y0 + 7); g.fillStyle = "#e2e8f0"; g.textAlign = "right"; g.fillText(`${Math.round(dc * 100)} %`, X0 - 6, y0 + 7); g.textAlign = "left";
    g.fillStyle = "#111c33"; g.fillRect(X0, y0 + 2, X1 - X0, laneH - 5); g.fillStyle = col;
    R.forEach((x, j) => { if (!on(x)) return; const nx = R[j + 1] ? R[j + 1].t : x.t + 100; g.fillRect(X(x.t), y0 + 2, Math.max(1, X(nx) - X(x.t)), laneH - 5); }); });
  g.fillStyle = "#64748b"; g.textAlign = "right"; g.fillText("taux de marche", X0 - 6, y - 8); g.textAlign = "left";
  g.strokeStyle = "#f8fafc"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(L.t), top - 14); g.lineTo(X(L.t), yEnd); g.stroke(); g.lineWidth = 1;
}
/* the path seen from above (v0.286.0) : the front of the vehicle, the posts the mission placed (a red ring where it touched), equal scales —
   x along the heading at power-on, + to the left upward */
function drawPath(g, R, X0, X1, y0, hh) {
  g.fillStyle = "#e2e8f0"; g.font = "600 12px system-ui, sans-serif"; g.fillText("Trajectoire, vue de dessus — m (l'avant du véhicule ; les poteaux posés par la mission)", 6, y0 - 12); g.font = "11px system-ui, sans-serif";
  g.strokeStyle = "#334155"; g.strokeRect(X0, y0, X1 - X0, hh); const P = R.filter((x) => Number.isFinite(x.x)); if (!P.length) return y0 + hh;
  const posts = []; for (const x of R) if (x.or > 0 && !posts.some((o) => o.x === x.ox && o.y === x.oy)) posts.push({ x: x.ox, y: x.oy, r: x.or, hit: R.some((z) => z.contact && z.ox === x.ox && z.oy === x.oy) });
  const xs = [...P.map((x) => x.x), ...posts.flatMap((o) => [o.x - o.r, o.x + o.r])], ys = [...P.map((x) => x.y), ...posts.flatMap((o) => [o.y - o.r, o.y + o.r])];
  const lo = [Math.min(...xs) - 300, Math.min(...ys) - 300], span = [Math.max(1000, Math.max(...xs) + 300 - lo[0]), Math.max(600, Math.max(...ys) + 300 - lo[1])];
  const k = Math.min((X1 - X0 - 8) / span[0], (hh - 8) / span[1]), PX = (v) => X0 + 4 + (v - lo[0]) * k, PY = (v) => y0 + hh - 4 - (v - lo[1]) * k;
  g.strokeStyle = "#16213a"; for (let m = Math.ceil(lo[0] / 1000) * 1000; m <= lo[0] + span[0]; m += 1000) { g.beginPath(); g.moveTo(PX(m), y0); g.lineTo(PX(m), y0 + hh); g.stroke(); g.fillStyle = "#64748b"; g.fillText(fr(m / 1000, 0), PX(m) + 2, y0 + hh - 6); }
  for (const o of posts) { g.beginPath(); g.arc(PX(o.x), PY(o.y), Math.max(2, o.r * k), 0, 2 * Math.PI); g.fillStyle = "#475569"; g.fill(); g.strokeStyle = o.hit ? "#f87171" : "#94a3b8"; g.lineWidth = o.hit ? 2 : 1; g.stroke(); g.lineWidth = 1; }
  g.strokeStyle = "#60a5fa"; g.lineWidth = 2; g.beginPath(); P.forEach((x, j) => (j ? g.lineTo(PX(x.x), PY(x.y)) : g.moveTo(PX(x.x), PY(x.y)))); g.stroke(); g.lineWidth = 1;
  const e = P[P.length - 1], h = ((e.head || 0) / 10) * (Math.PI / 180); g.fillStyle = "#f8fafc"; g.beginPath(); g.moveTo(PX(e.x) + 7 * Math.cos(h), PY(e.y) - 7 * Math.sin(h)); g.lineTo(PX(e.x) + 5 * Math.cos(h + 2.4), PY(e.y) - 5 * Math.sin(h + 2.4)); g.lineTo(PX(e.x) + 5 * Math.cos(h - 2.4), PY(e.y) - 5 * Math.sin(h - 2.4)); g.closePath(); g.fill();
  return y0 + hh;
}
