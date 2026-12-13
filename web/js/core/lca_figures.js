/* DynamiteOrbit.ai — DfE : the figures of the analysis, drawn once on a sheet (mm) — vectors in the PDF, an image on the screen, in Word and in
   PowerPoint (JP, 28 novembre 2026 : « y'a pas beaucoup de visuel dans tes documents mais beaucoup de texte… des icônes… une iconographie pour
   tagger les étapes du cycle de vie »). The life cycle as a strip of pictograms — raw material, transport, manufacturing, assembly, use (out of
   the scope), end of life — and the loop back of module D (recycling, second life) ; the stages and the hotspots as bars, each with its
   pictogram and its tags ; the three tags with what they hold ; what the alternatives save ; a banner at the head of each stage. Every number
   is read from the analysis (core/lca_doc.js lcaReport). Pure. */

import { STAGES, TAGS, LIGHTS, round, unitOf } from "./lca.js";
import { drawIcon, drawBadge, STAGE_ICON, tint } from "./lca_icons.js";

const n = (v) => (Number.isFinite(v) ? round(v, Math.abs(v) < 1 ? 3 : Math.abs(v) < 100 ? 2 : 1).toLocaleString("fr-CA").replace(/ | /g, " ") : "—");
const p = (v) => (Number.isFinite(v) ? `${round(v * 100, 1).toLocaleString("fr-CA")} %` : "");
const INK = "#1f2937", MUTED = "#64748b", T = (sheet, x, y, s, o = {}) => sheet.text(x, y, s, { size: 2.6, color: INK, baseline: "middle", ...o });
export const SHORT = { A1: "Matières premières", A2: "Transport", A3p: "Fabrication des pièces", A3a: "Assemblage", B: "Utilisation", C: "Fin de vie" };
const TAG_COLOR = { eco: TAGS.eco.color, waste: TAGS.waste.color, toxic: TAGS.toxic.color }, TAG_ICON = { eco: "leaf", waste: "trash", toxic: "biohazard" };
const unitIn = (R) => (R.inv && R.inv.unit) || unitOf(R.inv || {});
const short = (l) => l.item.split(" — ").slice(0, 2).join(" — ").replace(/ \(× \d+\)$/, "");
const arrow = (sheet, x1, y1, x2, y2, color, o = {}) => { sheet.line(x1, y1, x2, y2, { color, w: o.w || 0.45, dash: o.dash || null }); const a = Math.atan2(y2 - y1, x2 - x1), s = o.head || 1.8;
  sheet.polyline([[x2 - s * Math.cos(a - 0.45), y2 - s * Math.sin(a - 0.45)], [x2, y2], [x2 - s * Math.cos(a + 0.45), y2 - s * Math.sin(a + 0.45)]], { color, w: o.w || 0.45 }); };
/** The tags of a set of lines, as small pictograms with their count, from (x, y) to the right. → the x where they end */
function tagRow(sheet, lines, x, y, size = 3.2) {
  for (const t of ["eco", "waste", "toxic"]) { const k = lines.filter((l) => (l.tags || []).includes(t)).length; if (!k) continue;
    drawIcon(sheet, TAG_ICON[t], x, y - size / 2, size, { color: TAG_COLOR[t], w: 0.25 }); T(sheet, x + size + 0.5, y, String(k), { size: 2.3, color: TAG_COLOR[t], font: "bold" }); x += size + 4.2; }
  return x;
}

/** The life cycle : a strip of the stages, the use phase dashed (out of the scope), and the loop of module D back to the raw materials. */
export function drawCycle(sheet, x, y, w, h, R) {
  const steps = ["A1", "A2", "A3p", "A3a", "B", "C"], col = w / steps.length, r = Math.min(7.5, col * 0.28), cy = y + 13;
  const U = unitIn(R);
  T(sheet, x, y + 2.5, `Le cycle de vie, ${U.per} — ${n(R.tot.total)} kg CO2e du berceau à la fin de vie${U.kwh ? `, ${n(R.tot.perKwh)} kg CO2e par kWh` : ""}`, { size: 3.1, font: "bold" });
  steps.forEach((id, i) => {
    const cx = x + col * (i + 0.5), st = STAGES.find((s) => s.id === id), out = id === "B", color = out ? "#94a3b8" : st.color, kg = out ? null : R.tot.byStage[id];
    drawBadge(sheet, STAGE_ICON[id], cx, cy, r, color, { dash: out });
    if (i < steps.length - 1) arrow(sheet, cx + r + 1, cy, cx + col - r - 1.2, cy, "#94a3b8", { w: 0.35, dash: steps[i + 1] === "B" || out ? [1, 0.8] : null });
    T(sheet, cx, cy + r + 3, out ? "B" : st.code, { size: 2.6, font: "bold", color, align: "center" });
    T(sheet, cx, cy + r + 6.2, SHORT[id], { size: 2.4, align: "center", color: out ? MUTED : INK });
    T(sheet, cx, cy + r + 9.6, out ? "hors périmètre" : `${n(kg)} kg CO2e`, { size: out ? 2.3 : 2.7, font: out ? "italic" : "bold", align: "center", color: out ? MUTED : INK });
    if (!out && R.tot.total > 0) { const sh = kg / R.tot.total, bw = col * 0.62; sheet.rect(cx - bw / 2, cy + r + 11.8, bw, 1.6, { fill: "#e5e7eb", color: null }); sheet.rect(cx - bw / 2, cy + r + 11.8, Math.max(0.2, bw * Math.min(1, sh)), 1.6, { fill: color, color: null }); T(sheet, cx, cy + r + 15.4, p(sh), { size: 2.2, align: "center", color: MUTED }); }
    if (!out) { const ls = R.inv.lines.filter((l) => l.stage === id), tags = ["eco", "waste", "toxic"].filter((t) => ls.some((l) => (l.tags || []).includes(t))).length; tagRow(sheet, ls, cx - tags * 3.7, cy + r + 19.6, 2.8); }
  });
  /* module D : the loop back, from the end of life to the raw materials */
  const yl = y + h - 9, xA = x + col * 0.5, xC = x + col * 5.5, d = R.inv.lines.filter((l) => l.stage === "D"), sl = d.filter((l) => /second-life|wood-reuse/.test(l.key)).reduce((s, l) => s + l.kg, 0), slWord = R.inv.kwh > 0 ? "Second life" : "Réemploi", rc = R.tot.credits - sl, g = STAGES.find((s) => s.id === "D").color;
  sheet.polyline([[xC, cy + r + 22.5], [xC, yl], [xA, yl]], { color: g, w: 0.45, dash: [1.4, 0.9] }); arrow(sheet, xA, yl, xA, cy + r + 22.5, g, { w: 0.45, dash: [1.4, 0.9] });
  const mid = (xA + xC) / 2;
  drawBadge(sheet, "recycle", mid - col * 0.75, yl, 4.6, g, { fill: "#ffffff" }); T(sheet, mid - col * 0.75 + 5.6, yl - 4.6, "Recyclage", { size: 2.4, font: "bold", color: g }); T(sheet, mid - col * 0.75 + 5.6, yl - 1.9, `${n(rc)} kg CO2e`, { size: 2.3, color: g });
  drawBadge(sheet, "second", mid + col * 0.55, yl, 4.6, g, { fill: "#ffffff" }); T(sheet, mid + col * 0.55 + 5.6, yl - 4.6, slWord, { size: 2.4, font: "bold", color: g }); T(sheet, mid + col * 0.55 + 5.6, yl - 1.9, `${n(sl)} kg CO2e`, { size: 2.3, color: g });
  T(sheet, x, y + h - 2, "D — charges évitées, déclarées à part (EN 15804+A2) : jamais soustraites du total.", { size: 2.2, font: "italic", color: MUTED });
}
/** The stages, one bar each, with their pictogram ; D apart. */
export function drawStages(sheet, x, y, w, h, R) {
  const rows = R.synth, max = Math.max(1e-9, ...rows.map((r) => Math.abs(r.kg))), lab = 58, bar = w - lab - 30, rh = (h - 6) / rows.length;
  T(sheet, x, y + 2.5, `Bilan GES par étape — kg CO2e ${unitIn(R).per} (total A1–C4 : ${n(R.tot.total)} ; D à part)`, { size: 3.1, font: "bold" });
  rows.forEach((r, i) => { const yy = y + 6 + rh * i, c = yy + rh / 2, bw = (Math.abs(r.kg) / max) * bar;
    drawBadge(sheet, STAGE_ICON[r.stage.id], x + 3, c, Math.min(3, rh * 0.42), r.stage.color);
    T(sheet, x + 7.5, c, `${r.stage.code} ${SHORT[r.stage.id] || (R.inv.kwh > 0 ? "Recyclage, second life" : "Réemploi, recyclage")}`.slice(0, 34), { size: 2.5, color: "#334155" });
    sheet.rect(x + lab, c - rh * 0.28, Math.max(0.3, bw), rh * 0.56, { fill: r.stage.color, color: null });
    T(sheet, x + lab + bw + 2, c, `${n(r.kg)}${r.share !== null ? ` (${p(r.share)})` : " (à part)"}`, { size: 2.5 }); });
}
/** The hotspots : the lines that weigh most, their stage, their light, their tags. */
export function drawHotspots(sheet, x, y, w, h, R, k = 8) {
  const top = R.tot.hotspots.slice(0, k), max = Math.max(1e-9, ...top.map((l) => l.kg)), lab = 72, bar = w - lab - 44, rh = (h - 6) / Math.max(1, top.length);
  T(sheet, x, y + 2.5, "Hotspots — les lignes qui pèsent le plus (kg CO2e, part du total)", { size: 3.1, font: "bold" });
  top.forEach((l, i) => { const c = y + 6 + rh * (i + 0.5), bw = (l.kg / max) * bar, st = STAGES.find((s) => s.id === l.stage);
    drawBadge(sheet, STAGE_ICON[l.stage], x + 3, c, Math.min(2.8, rh * 0.4), st.color);
    T(sheet, x + 7.2, c, short(l).slice(0, 44), { size: 2.4, color: "#334155" });
    sheet.rect(x + lab, c - rh * 0.27, Math.max(0.3, bw), rh * 0.54, { fill: LIGHTS[l.light].color, color: null });
    T(sheet, x + lab + bw + 1.6, c, `${n(l.kg)} (${p(l.share)})`, { size: 2.4 });
    tagRow(sheet, [l], x + w - 12, c, 3); });
}
/** The three tags : the pictogram, the count, what they hold. */
export function drawTags(sheet, x, y, w, h, R) {
  const colW = w / 3; T(sheet, x, y + 2.5, "eco · waste · toxic — ce qui est favorable, néfaste, nocif", { size: 3.1, font: "bold" });
  ["eco", "waste", "toxic"].forEach((t, i) => { const x0 = x + colW * i + 2, ls = [...new Map(R.inv.lines.filter((l) => l.stage !== "D" && (l.tags || []).includes(t)).map((l) => [short(l).split(" — ")[0], l])).values()];
    sheet.rect(x0 - 1, y + 6, colW - 3, h - 7, { fill: tint(TAG_COLOR[t], 0.07), color: tint(TAG_COLOR[t], 0.5), w: 0.3 });
    drawBadge(sheet, TAG_ICON[t], x0 + 7, y + 14, 6, TAG_COLOR[t]);
    T(sheet, x0 + 15, y + 11.5, `${TAGS[t].label} · ${ls.length}`, { size: 3.4, font: "bold", color: TAG_COLOR[t] });
    T(sheet, x0 + 15, y + 16, TAGS[t].fr.split(" (")[0].slice(0, 30), { size: 2.2, color: MUTED });
    ls.slice(0, Math.floor((h - 24) / 4.2)).forEach((l, j) => T(sheet, x0 + 1.5, y + 24 + j * 4.2, `• ${short(l).split(" — ")[0].slice(0, 32)}`, { size: 2.3 })); });
}
/** What the alternatives save, per module, coloured by when they are available. horizon : "now", "2-3y" or none for both. */
export function drawAlternatives(sheet, x, y, w, h, R, horizon = null) {
  const alts = R.alts.filter((a) => a.delta < -0.005 && (!horizon || a.horizon === horizon)), max = Math.max(1e-9, ...alts.map((a) => -a.delta)), lab = 78, bar = w - lab - 28, rh = (h - 10) / Math.max(1, alts.length);
  T(sheet, x, y + 2.5, `Ce que les alternatives économisent — kg CO2e ${unitIn(R).per}${horizon ? (horizon === "now" ? ", disponibles maintenant" : ", dans 2 à 3 ans") : ""}`, { size: 3.1, font: "bold" });
  if (!alts.length) { T(sheet, x, y + 10, "Aucune alternative de cet horizon ne réduit le total.", { size: 2.6, color: MUTED }); return; }
  alts.forEach((a, i) => { const c = y + 7 + rh * (i + 0.5), bw = (-a.delta / max) * bar, col = a.horizon === "now" ? "#16a34a" : "#2563eb";
    T(sheet, x, c, a.title.slice(0, 52), { size: 2.4, color: "#334155" });
    sheet.rect(x + lab, c - rh * 0.27, Math.max(0.3, bw), rh * 0.54, { fill: col, color: null });
    T(sheet, x + lab + bw + 1.6, c, `-${n(-a.delta)} (${p(-a.share)})`, { size: 2.4, font: "bold", color: col }); });
  T(sheet, x, y + h - 1.8, "Vert : disponible maintenant · bleu : dans 2 à 3 ans. Une alternative change une chose à la fois, sur le même produit.", { size: 2.1, font: "italic", color: MUTED });
}
/** The banner at the head of a stage : its pictogram, its name, its total, its share and its tags. */
export function drawBanner(sheet, x, y, w, h, R, id) {
  const st = STAGES.find((s) => s.id === id), ls = R.inv.lines.filter((l) => l.stage === id), kg = R.tot.byStage[id], sh = id === "D" || R.tot.total <= 0 ? null : kg / R.tot.total;
  sheet.rect(x, y, w, h, { fill: tint(st.color, 0.08), color: tint(st.color, 0.45), w: 0.3 });
  drawBadge(sheet, STAGE_ICON[id], x + h / 2 + 1, y + h / 2, h * 0.38, st.color, { fill: "#ffffff" });
  T(sheet, x + h + 3, y + h * 0.36, `${st.code} — ${st.label}`, { size: 3, font: "bold", color: st.color });
  T(sheet, x + h + 3, y + h * 0.72, `${n(kg)} kg CO2e${sh === null ? " — à part" : ` — ${p(sh)} du total`} · ${ls.length} ligne${ls.length > 1 ? "s" : ""}`, { size: 2.5 });
  tagRow(sheet, ls, x + w - 30, y + h / 2, 3.4);
}

/** « Faire ou acheter » : one stacked bar per product (the stages A1 to C4, their colours), its total ; D and the biogenic carbon written apart. */
export function drawMakeBuy(sheet, x, y, w, h, R) {
  const rows = (R.mob && R.mob.rows) || [], lab = 54, bar = w - lab - 48, rh = (h - 12) / Math.max(1, rows.length), max = Math.max(1e-9, ...rows.map((r) => r.perService));
  T(sheet, x, y + 2.5, `Faire ou acheter — kg CO2e par produit, A1 à C4 (D et biogénique à part)`, { size: 3.1, font: "bold" });
  rows.forEach((r, i) => { const c = y + 7 + rh * (i + 0.5); let x0 = x + lab;
    T(sheet, x, c, `${r.made ? "Fait : " : ""}${r.name}`.slice(0, 34), { size: 2.4, font: r.made ? "bold" : null, color: "#334155" });
    if (r.kind === "published") { const bw = (r.total / max) * bar; sheet.rect(x0, c - rh * 0.27, Math.max(0.3, bw), rh * 0.54, { fill: "#94a3b8", color: null }); x0 += bw; }
    else for (const st of STAGES.filter((s) => s.id !== "D")) { const v = Math.max(0, r.byStage[st.id] || 0) * r.life, bw = (v / max) * bar; if (bw <= 0) continue; sheet.rect(x0, c - rh * 0.27, bw, rh * 0.54, { fill: st.color, color: null }); x0 += bw; }
    T(sheet, x0 + 1.6, c - 1.2, `${n(r.perService)}${r.life !== 1 ? ` (× ${n(r.life)} de durée)` : ""}`, { size: 2.4, font: "bold" });
    T(sheet, x0 + 1.6, c + 1.8, `D ${n(r.credits)} · biogénique ${n(r.bio)}`, { size: 2, color: MUTED }); });
  T(sheet, x, y + h - 1.8, "Mêmes facteurs, mêmes étapes des deux côtés. La phase d'utilisation n'est pas comptée ; la durée de vie est un rapport que la personne entre.", { size: 2.1, font: "italic", color: MUTED });
}

export const FIGURES = {
  cycle: { width: 170, height: 72, draw: drawCycle, caption: "Figure — Le cycle de vie du produit : les étapes et leur part, les tags, la boucle du module D." },
  stages: { width: 170, height: 62, draw: drawStages, caption: "Figure — Bilan GES par étape (EN 15804+A2), kg CO2e par unité fonctionnelle." },
  hotspots: { width: 170, height: 74, draw: drawHotspots, caption: "Figure — Hotspots : rouge ≥ 20 % du total, orange 5 à 20 %, vert < 5 %." },
  tags: { width: 170, height: 62, draw: drawTags, caption: "Figure — eco (la feuille), waste (la poubelle), toxic (le biohazard)." },
  makebuy: { width: 170, height: 50, draw: drawMakeBuy, caption: "Figure — Faire ou acheter : le produit fait et les produits achetés, par étape." },
  alternatives: { width: 170, height: 58, draw: drawAlternatives, caption: "Figure — Ce que chaque alternative économise par unité fonctionnelle." },
};
/** A figure block of the document model. key : a FIGURES key, or "stage:<id>" for a banner ; o.horizon for the alternatives. */
export function figureOf(key, R, o = {}) {
  if (key.startsWith("stage:")) { const id = key.slice(6); return { type: "figure", key, width: 170, height: 13, draw: (s, x, y, w, h) => drawBanner(s, x, y, w, h, R, id) }; }
  const F = FIGURES[key]; return { type: "figure", key, width: F.width, height: F.height, caption: o.caption === false ? undefined : F.caption, draw: (s, x, y, w, h) => F.draw(s, x, y, w, h, R, o.horizon) };
}
