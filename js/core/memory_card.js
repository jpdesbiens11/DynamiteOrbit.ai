/* DynamiteOrbit.ai — the card of the mini-scrum, drawn ONCE on a sheet (mm) : the same image on the screen (the window « Reprendre » and the head
   of Produit › Mémoire), in the memory.md of a backup and in a conversation with Claude (tools/memory.mjs --svg). JP, 29 novembre 2026 :
   « assure-toi du format visuel du sommaire mini-scrum le plus possible, pas juste du texte, soit tableau, diagramme et/ou label visuelles ».
   Where one stands is the tree of the Historique in small (a lane per branch, the point « ici » ringed, a rejected branch dashed in red) ; what
   waits is a tile per kind with its pictogram and its count, a date of waiting a calendar ; the next actions are steps in a row ; the decisions
   a table (date, who, by menu) ; a question that has numbers its gauge ; what was rejected is struck through in red. Every figure is read from
   scrumOf (core/memory.js). The pictograms are those of the sprite (tools/sketch_icons.py : the same numbers, held equal by a test). Pure. */

import { MEM_KINDS, DONE } from "./memory.js";
import { textWidth } from "../draw/sheet.js";
import { SvgSheet } from "../draw/svg.js";
import { MARK } from "./brand.js";

/** The pictograms of the memory, in the numbers of the sprite (24 × 24). */
export const MEM_SHAPES = {
  play: [["poly", [[7, 4], [20, 12], [7, 20]], true]],
  help: [["ellipse", 12, 12, 9, 9], ["curve", [[9.2, 9.6], [10, 7.4], [12.2, 7.1], [14.6, 8.4], [14.3, 10.7], [12.1, 12.3], [12, 14.2]], false], ["ellipse", 12, 17, 0.6, 0.6]],
  check: [["poly", [[4.5, 12.8], [9.6, 17.8], [19.5, 6.5]], false]],
  flag: [["line", 6, 21, 6, 3.5], ["poly", [[6, 4.5], [18.5, 4.5], [15.5, 8.5], [18.5, 12.5], [6, 12.5]], false]],
  hourglass: [["line", 6.5, 3.5, 17.5, 3.5], ["line", 6.5, 20.5, 17.5, 20.5], ["poly", [[8, 3.5], [8, 6.5], [12, 12], [8, 17.5], [8, 20.5]], false], ["poly", [[16, 3.5], [16, 6.5], [12, 12], [16, 17.5], [16, 20.5]], false]],
  chat: [["poly", [[3, 4.5], [15, 4.5], [15, 13], [7.5, 13], [3, 16.5]], true], ["poly", [[15, 9], [21, 9], [21, 19.5], [17.2, 16.7], [10.5, 16.7], [10.5, 13]], false]],
  shelf: [["rect", 3.5, 8, 17, 12], ["poly", [[5.5, 8], [7, 4.5], [17, 4.5], [18.5, 8]], false], ["line", 10, 12, 10, 16.5], ["line", 14, 12, 14, 16.5]],
  ban: [["ellipse", 12, 12, 8.5, 8.5], ["line", 6, 6, 18, 18]],
  notebook: [["poly", [[5, 3.5], [17, 3.5], [19, 5.5], [19, 20.5], [5, 20.5]], true], ["line", 8.5, 3.5, 8.5, 20.5], ["line", 11.5, 9, 16, 9], ["line", 11.5, 12.5, 16, 12.5], ["line", 11.5, 16, 14.5, 16]],
};
const INK = "#1f2937", MUTED = "#64748b", LINE = "#e2e8f0", PANEL = "#f8fafc", HERE = "#ea580c";
const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
/** « 29 nov. » from an ISO date. */
export const shortDay = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || "")); return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]}` : ""; };
/** A colour mixed with white. */
export function tint(hex, a) { const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || ""); if (!m) return "#f1f5f9"; return `#${[1, 2, 3].map((i) => Math.round(255 - (255 - parseInt(m[i], 16)) * a).toString(16).padStart(2, "0")).join("")}`; }
/** A text cut to a width (mm), with « … ». */
export function fit(s, w, o = {}) { let t = String(s || ""); if (textWidth(t, o) <= w) return t; while (t.length > 1 && textWidth(`${t}…`, o) > w) t = t.slice(0, -1); return `${t.trimEnd()}…`; }
/** Two lines at most, cut to a width. */
function twoLines(s, w, o) { const words = String(s || "").split(/\s+/); let a = ""; while (words.length && textWidth(`${a} ${words[0]}`.trim(), o) <= w) a = `${a} ${words.shift()}`.trim(); return words.length ? [a || fit(words.shift(), w, o), fit(words.join(" "), w, o)] : [a]; }

/** A pictogram of the memory at (x, y), size mm. */
export function drawShape(sheet, key, x, y, size, o = {}) {
  const k = size / 24, P = ([a, b]) => [x + a * k, y + b * k], st = { color: o.color || INK, w: o.w || Math.max(0.2, size * 0.075), cap: "round" };
  for (const s of MEM_SHAPES[key] || []) {
    if (s[0] === "poly" || s[0] === "curve") sheet.polyline(s[1].map(P), { ...st, close: !!s[2] });
    else if (s[0] === "line") sheet.line(...P([s[1], s[2]]), ...P([s[3], s[4]]), st);
    else if (s[0] === "rect") { const [a, b] = P([s[1], s[2]]); sheet.rect(a, b, s[3] * k, s[4] * k, st); }
    else if (s[0] === "ellipse") sheet.circle(...P([s[1], s[2]]), s[3] * k, s[3] < 1 ? { ...st, fill: st.color } : st);
  }
}
/** A pictogram in a round badge : the disc tinted, the ring of the colour. */
export function drawBadge(sheet, key, cx, cy, r, color) { sheet.circle(cx, cy, r, { fill: tint(color, 0.18), color, w: 0.35 }); drawShape(sheet, key, cx - r * 0.64, cy - r * 0.64, r * 1.28, { color: INK, w: Math.max(0.2, r * 0.13) }); }

const T = (sheet, x, y, s, o = {}) => sheet.text(x, y, s, { size: 2.6, color: INK, baseline: "middle", ...o });
const panel = (sheet, x, y, w, h, title, icon, color) => {
  sheet.rect(x, y, w, h, { fill: PANEL, color: LINE, w: 0.3 });
  if (icon) drawBadge(sheet, icon, x + 4.2, y + 4.4, 2.5, color);
  T(sheet, x + (icon ? 8 : 3), y + 4.4, title.toUpperCase(), { size: 2.3, color: MUTED, font: "bold" });
};
const shortBranch = (b) => { const m = /^(concept\s*\d+\w*)/i.exec(b || ""); return m ? m[1] : String(b || "MAIN"); };

/** The tree of the Historique in small : a lane per branch (the last 7), the last 26 points, « ici » ringed. */
function drawTree(sheet, tree, x, y, w, h) {
  const pts = tree.points.slice(-26), shown = new Set(pts.map((p) => p.id)), lanes = tree.lanes.filter((l) => pts.some((p) => p.branch === l)).slice(-7);
  if (!pts.length) { T(sheet, x + 2, y + h / 2, "Aucun point posé dans l'Historique.", { color: MUTED }); return; }
  const lw = 25, step = Math.min(7.5, (w - lw - 6) / Math.max(1, pts.length)), ly = Math.min(6.4, (h - 6) / Math.max(1, lanes.length));
  const X = (p) => x + lw + 3 + pts.indexOf(p) * step, Y = (b) => y + 2.5 + Math.max(0, lanes.indexOf(b)) * ly;
  const color = (b) => (tree.rejected.has(b) ? "#dc2626" : tree.dropped.has(b) ? "#94a3b8" : b === "MAIN" ? "#334155" : ["#0891b2", "#0f766e", "#2563eb", "#7c3aed", "#ea580c", "#16a34a", "#ca8a04"][Math.max(0, lanes.indexOf(b)) % 7]);
  const here = tree.points.find((p) => p.id === tree.head);
  lanes.forEach((b) => { sheet.line(x + lw, Y(b), x + w - 2, Y(b), { color: LINE, w: 0.2 }); T(sheet, x + lw - 1.5, Y(b), fit(shortBranch(b), lw - 2, { size: 2.2 }), { size: 2.2, align: "right", color: here && here.branch === b ? INK : MUTED, font: here && here.branch === b ? "bold" : "sans" }); });
  for (const p of pts) {
    const q = p.parent && shown.has(p.parent) ? pts.find((z) => z.id === p.parent) : null; if (!q || !lanes.includes(p.branch)) continue;
    const st = { color: color(p.branch), w: 0.55, dash: tree.rejected.has(p.branch) || tree.dropped.has(p.branch) ? [1, 0.8] : null };
    if (Y(q.branch) === Y(p.branch)) sheet.line(X(q), Y(q.branch), X(p), Y(p.branch), st);
    else sheet.path([["M", X(q), Y(q.branch)], ["C", X(q) + step * 0.6, Y(q.branch), X(p) - step * 0.6, Y(p.branch), X(p), Y(p.branch)]], st);
  }
  for (const p of pts) {
    if (!lanes.includes(p.branch)) continue;
    const c = color(p.branch), cx = X(p), cy = Y(p.branch);
    if (tree.rejected.has(p.branch)) { sheet.circle(cx, cy, 1.5, { fill: "#ffffff", color: c, w: 0.4 }); sheet.line(cx - 1, cy - 1, cx + 1, cy + 1, { color: c, w: 0.4 }); }
    else sheet.circle(cx, cy, 1.35, { fill: c, color: "#ffffff", w: 0.25 });
    T(sheet, cx, y + h - 1.2, String(p.n || ""), { size: 1.8, align: "center", color: here && p.id === here.id ? HERE : MUTED, font: here && p.id === here.id ? "bold" : "sans" });
  }
  if (here && shown.has(here.id) && lanes.includes(here.branch)) sheet.circle(X(here), Y(here.branch), 2.5, { color: HERE, w: 0.55 });
}

/** The figure of the mini-scrum. S : scrumOf(project). → { width, height, draw(sheet, x, y) } */
export function scrumFigure(S) {
  const W = 240, P = 4, Lw = 130, Rx = P + Lw + 4, Rw = W - Rx - P, fresh = S.fresh && S.fresh.length;
  const qRows = S.questions.map((e) => (e.gauge ? 10 : 6.5)), midH = Math.max(9 + Math.max(1, S.decided.length) * 6.5, 9 + qRows.reduce((a, b) => a + b, 0) || 15);
  const H = 15 + (fresh ? 11 : 0) + 64 + 4 + 25 + 4 + midH + 4 + 17 + 8;
  const draw = (sh, x0 = 0, y0 = 0) => {
    let y = y0;
    sh.rect(x0, y0, W, H, { fill: "#ffffff", color: LINE, w: 0.3 });
    drawBadge(sh, "chat", x0 + P + 4.5, y + 8, 4.4, MEM_KINDS.session.color);
    T(sh, x0 + P + 11, y + 8, fit(`Reprendre « ${S.name} »`, 160, { size: 4.4, font: "bold" }), { size: 4.4, font: "bold" });
    T(sh, x0 + W - P, y + 8, `mini-scrum · ${shortDay(S.at)}`, { size: 2.6, color: MUTED, align: "right" });
    y += 15;
    if (fresh) {
      sh.rect(x0 + P, y, W - 2 * P, 8, { fill: tint("#0891b2", 0.14), color: null });
      drawShape(sh, "notebook", x0 + P + 2, y + 1.3, 5.4, { color: "#0e7490" });
      T(sh, x0 + P + 9, y + 4, fit(`Nouveau depuis ta dernière ouverture : ${S.fresh.length} entrée${S.fresh.length > 1 ? "s" : ""} — ${S.fresh.slice(0, 3).map((e) => e.title).join(" · ")}`, W - 2 * P - 12, { size: 2.6, font: "bold" }), { font: "bold" });
      y += 11;
    }
    /* where one stands, and what waits */
    panel(sh, x0 + P, y, Lw, 64, "Où on en est", "check", DONE.color);
    drawTree(sh, S.tree, x0 + P + 2, y + 9, Lw - 4, 44);
    if (S.here) { T(sh, x0 + P + 3, y + 57, fit(`Ici : ${S.here.id} · ${S.here.branch}`, Lw - 6, { size: 2.6, font: "bold" }), { font: "bold", color: HERE }); T(sh, x0 + P + 3, y + 61, fit(S.here.label, Lw - 6, { size: 2.3 }), { size: 2.3, color: MUTED }); }
    panel(sh, x0 + Rx, y, Rw, 64, "Ce qui attend", null);
    const tw = (Rw - 8) / 3, tiles = ["next", "waiting", "question", "decided", "rejected", "parked"];
    tiles.forEach((k, i) => {
      const K = MEM_KINDS[k], tx = x0 + Rx + 2 + (i % 3) * (tw + 2), ty = y + 8 + Math.floor(i / 3) * 15;
      sh.rect(tx, ty, tw, 13, { fill: tint(K.color, 0.12), color: null }); sh.line(tx, ty + 13, tx + tw, ty + 13, { color: K.color, w: 0.8 });
      drawBadge(sh, K.icon, tx + 4.2, ty + 6.5, 3, K.color);
      T(sh, tx + 9, ty + 5, String(S.counts[k] || 0), { size: 5.2, font: "bold" });
      T(sh, tx + 9, ty + 10, fit(k === "decided" ? "décidés" : k === "rejected" ? "écartés" : k === "question" ? "questions" : K.label.toLowerCase(), tw - 10, { size: 2.2 }), { size: 2.2, color: MUTED });
    });
    S.waiting.slice(0, 2).forEach((e, i) => {
      const wy = y + 40 + i * 11.5, wx = x0 + Rx + 3, d = /^(\d{4})-(\d{2})-(\d{2})/.exec(e.due || "");
      if (d) { sh.rect(wx, wy, 9, 9.5, { fill: "#ffffff", color: MEM_KINDS.waiting.color, w: 0.35 }); sh.rect(wx, wy, 9, 2.8, { fill: tint(MEM_KINDS.waiting.color, 0.5), color: null });
        T(sh, wx + 4.5, wy + 1.45, MONTHS[Number(d[2]) - 1].toUpperCase().replace(".", ""), { size: 1.7, font: "bold", align: "center" }); T(sh, wx + 4.5, wy + 6.3, String(Number(d[3])), { size: 3.6, font: "bold", align: "center" }); }
      else drawBadge(sh, "hourglass", wx + 4.5, wy + 4.7, 3.6, MEM_KINDS.waiting.color);
      T(sh, wx + 12, wy + 3, fit(e.title, Rw - 17, { size: 2.6, font: "bold" }), { font: "bold" });
      T(sh, wx + 12, wy + 7, fit(e.on ? `${e.on}${e.due ? ` · ${shortDay(e.due)}` : ""}` : "de qui ? à dire", Rw - 17, { size: 2.3 }), { size: 2.3, color: MUTED });
    });
    y += 68;
    /* the next actions, as steps */
    panel(sh, x0 + P, y, W - 2 * P, 25, "Prochaines actions", MEM_KINDS.next.icon, MEM_KINDS.next.color);
    if (!S.next.length) T(sh, x0 + P + 4, y + 15, "Aucune prochaine action : écrivez-la dans Produit › Mémoire.", { color: MUTED });
    const cw = (W - 2 * P - 8 + 8) / 3;
    S.next.forEach((e, i) => {
      const cx = x0 + P + 4 + i * (cw - 2.7), cy = y + 8.5, ch = 14, nt = 5, pts = [[cx, cy], [cx + cw - 4 - nt, cy], [cx + cw - 4, cy + ch / 2], [cx + cw - 4 - nt, cy + ch], [cx, cy + ch]];
      if (i) pts.push([cx + nt, cy + ch / 2]);
      sh.polyline(pts, { fill: tint(MEM_KINDS.next.color, 0.2 + 0.08 * (2 - i)), color: MEM_KINDS.next.color, w: 0.3, close: true });
      T(sh, cx + (i ? nt + 1.5 : 2.5), cy + ch / 2, String(i + 1), { size: 4, font: "bold", color: "#9a3412" });
      twoLines(e.title, cw - 4 - nt - (i ? nt + 7 : 8), { size: 2.5, font: "bold" }).forEach((l, j, all) => T(sh, cx + (i ? nt + 5.5 : 6.5), cy + ch / 2 + (all.length > 1 ? (j ? 1.8 : -1.8) : 0), l, { size: 2.5, font: "bold" }));
    });
    y += 29;
    /* the decisions as a table, the questions with their gauge */
    panel(sh, x0 + P, y, Lw, midH, "Décidé récemment", MEM_KINDS.decided.icon, MEM_KINDS.decided.color);
    if (!S.decided.length) T(sh, x0 + P + 4, y + 12, "Aucune décision écrite.", { color: MUTED });
    S.decided.forEach((e, i) => {
      const ry = y + 11 + i * 6.5, tag = `${e.by || "?"}${e.how === "menu" ? " · menu" : ""}`, tagW = textWidth(tag, { size: 2.1, font: "bold" }) + 3;
      T(sh, x0 + P + 3, ry, shortDay(e.at), { size: 2.2, color: MUTED, font: "mono" });
      T(sh, x0 + P + 17, ry, fit(e.title, Lw - 22 - tagW, { size: 2.6 }));
      sh.rect(x0 + P + Lw - 3 - tagW, ry - 1.9, tagW, 3.8, { fill: tint(MEM_KINDS.decided.color, 0.16), color: null }); T(sh, x0 + P + Lw - 3 - tagW / 2, ry, tag, { size: 2.1, font: "bold", align: "center", color: "#1e40af" });
      if (i < S.decided.length - 1) sh.line(x0 + P + 3, ry + 3.25, x0 + P + Lw - 3, ry + 3.25, { color: LINE, w: 0.2, dash: [0.8, 0.6] });
    });
    panel(sh, x0 + Rx, y, Rw, midH, `Questions ouvertes · ${S.counts.question}`, MEM_KINDS.question.icon, MEM_KINDS.question.color);
    let qy = y + 11;
    if (!S.questions.length) T(sh, x0 + Rx + 4, qy + 1, "Aucune question ouverte.", { color: MUTED });
    for (const e of S.questions) {
      T(sh, x0 + Rx + 3, qy, fit(e.title, Rw - 6, { size: 2.5 }), { size: 2.5 });
      if (e.gauge) {
        const g = e.gauge, gx = x0 + Rx + 3, gw = Rw - 6, r = Math.max(0, Math.min(1.15, g.have / g.need)), full = gw / 1.15;
        sh.rect(gx, qy + 2.6, gw, 2.4, { fill: "#e2e8f0", color: null }); sh.rect(gx, qy + 2.6, full * r, 2.4, { fill: r >= 1 ? "#16a34a" : MEM_KINDS.question.color, color: null });
        sh.line(gx + full, qy + 1.8, gx + full, qy + 5.8, { color: "#dc2626", w: 0.5 });
        T(sh, gx, qy + 7, fit(`${g.haveText ? `${g.haveText} : ` : ""}${g.have} ${g.unit || ""}`, gw / 2, { size: 1.9 }), { size: 1.9, color: MUTED });
        T(sh, gx + gw, qy + 7, fit(`${g.needText ? `${g.needText} : ` : "demandé : "}${g.need} ${g.unit || ""}`, gw / 2, { size: 1.9 }), { size: 1.9, color: "#b91c1c", align: "right" });
        qy += 10;
      } else qy += 6.5;
    }
    y += midH + 4;
    /* what was rejected : struck through */
    panel(sh, x0 + P, y, W - 2 * P, 17, "Ne pas reproposer", MEM_KINDS.rejected.icon, MEM_KINDS.rejected.color);
    let rx = x0 + P + 3;
    if (!S.rejected.length) T(sh, rx + 1, y + 12, "Rien d'écarté pour l'instant.", { color: MUTED });
    for (const e of S.rejected) {
      const t = fit(e.title, 70, { size: 2.4 }), tw2 = textWidth(t, { size: 2.4 }) + 8; if (rx + tw2 > x0 + W - P - 2) break;
      sh.rect(rx, y + 9.5, tw2, 5, { fill: tint(MEM_KINDS.rejected.color, 0.1), color: tint(MEM_KINDS.rejected.color, 0.5), w: 0.25 });
      drawShape(sh, "ban", rx + 1, y + 10.2, 3.6, { color: "#dc2626" }); T(sh, rx + 5.5, y + 12, t, { size: 2.4, color: "#475569" });
      sh.line(rx + 5.3, y + 12.1, rx + tw2 - 1.6, y + 12.1, { color: "#dc2626", w: 0.35 });
      rx += tw2 + 2;
    }
    y += 21;
    T(sh, x0 + P, y, MARK, { size: 1.9, color: MUTED });
    T(sh, x0 + W - P, y, "Mémoire du projet — dans le .dwiz, section « memory »", { size: 1.9, color: MUTED, align: "right" });
  };
  return { width: W, height: H, draw };
}
/** The card as an SVG text (an image on the screen, a file beside memory.md, the conversation of Claude). */
export function scrumSvg(S) { const F = scrumFigure(S), sh = new SvgSheet({ width: F.width, height: F.height, background: "#ffffff" }); F.draw(sh, 0, 0); return sh.toString(); }
