/* DynamiteOrbit.ai — the marking of a part : a drawing in colour laid on one of its faces — the mark of the platform in its colours, legends,
   pictograms, and clear WINDOWS through which one sees what is under (a LED, a display) (JP, 6 décembre 2026 : « le logo DynamiteOrbit.ai sur le
   couvercle du Rover dans les bonnes couleurs » ; « les LED… on voit les LED par une fenêtre transparente ou une étiquette transparente avec les
   indications des LED (on, off, error, standby) »). Unlike the look of a part (core/part_look.js), a marking is a FINISH of the product : it goes
   on the drawing, and the tool says how it is made — pad printing, screen printing, a label, or a graphic overlay printed on its reverse.
   part.marking = [{ id, name, process, w, h, turn, on: { p, n } (a point of a flat face and its normal, part coordinates),
                     art: { type: "logo" | "text" | "image", text, sub, ink, paper, shape }, legends: [{ x, y, text, size, ink }],
                     icons: [{ x, y, kind, size, ink }], windows: [{ id, x, y, w, h, r, tint }], off }]
   x, y : millimetres from the centre of the mark, along its right and its up. Every picture is drawn by the tool (logo, pictograms) :
   no image enters the repository ; an image the designer brings stays in the project. Pure : no kernel, no DOM. */

import { labelSvg, labelPatch, labelFrame, textEms } from "./labels.js";
import { FACES } from "../cad/vec.js";

const r2 = (x) => Math.round(x * 100) / 100, fr = (x) => String(r2(x)).replace(".", ","), esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** How a marking is made : the trade name (English), its French gloss, what it is, the smallest text and line it holds (of usage — said),
    and whether it carries clear windows. No source was read for these numbers (the pages of printers and overlay makers could not be opened) :
    they are values of usage, to confirm with the printer. */
export const MARK_PROCESSES = {
  pad_print: { label: "Pad printing", fr: "Tampographie", text: "Un tampon de silicone reprend l'encre d'un cliché et la pose sur la pièce : suit une face galbée, une à quelques couleurs", minText: 1, minLine: 0.1, lift: 0.02, windows: false, color: "#d97706" },
  screen_print: { label: "Screen printing", fr: "Sérigraphie", text: "L'encre passe à travers un écran tendu : à plat, des aplats opaques, une couleur par passage", minText: 1.5, minLine: 0.15, lift: 0.03, windows: false, color: "#7c3aed" },
  label: { label: "Printed label", fr: "Étiquette imprimée", text: "Un film adhésif imprimé, posé sur la face : polyester ou polycarbonate, mat ou brillant", minText: 1.2, minLine: 0.1, lift: 0.1, windows: true, color: "#2563eb" },
  overlay: { label: "Graphic overlay", fr: "Façade imprimée au verso", text: "Un film de polycarbonate imprimé au verso (l'encre protégée par le film), ses fenêtres laissées claires ou teintées, collé sur la face", minText: 1.2, minLine: 0.15, lift: 0.18, windows: true, color: "#0891b2", film: 0.18 },
  laser: { label: "Laser marking", fr: "Marquage laser", text: "Le laser change la couleur de la surface : une seule teinte, permanent, aucune épaisseur", minText: 0.8, minLine: 0.05, lift: 0.01, windows: false, color: "#475569", mono: true },
};
/** The pictograms the tool draws (their stroke on a 24 grid) : the usual signs of a front panel. */
export const MARK_ICONS = {
  power: { label: "Power", fr: "Marche", d: "M12 3v9M7 6.5a8 8 0 1 0 10 0" }, warning: { label: "Warning", fr: "Attention", d: "M12 3L22 20H2ZM12 9v5M12 16.5v.5" },
  battery: { label: "Battery", fr: "Batterie", d: "M3 8h16v8H3ZM19 10.5h2v3h-2M6 11v2M9 11v2M12 11v2" }, usb: { label: "USB", fr: "USB", d: "M12 3v15M12 3l-2.5 3M12 3l2.5 3M12 12l-5-3v-2M12 14l5-3v-2M12 21a2 2 0 1 0 0-.1" },
  led: { label: "LED", fr: "Témoin", d: "M8 13a4 4 0 0 1 8 0v4H8ZM6 17h12M12 3v3M5 6l2 2M19 6l-2 2" }, signal: { label: "Signal", fr: "Liaison", d: "M4 18a12 12 0 0 1 16 0M7 15a8 8 0 0 1 10 0M10 12a4 4 0 0 1 4 0M12 9v.1" },
  ground: { label: "Earth", fr: "Masse", d: "M12 3v9M5 12h14M8 15h8M10.5 18h3" }, hot: { label: "Hot surface", fr: "Surface chaude", d: "M3 21h18M7 17c-2-3 2-5 0-9M12 17c-2-3 2-5 0-9M17 17c-2-3 2-5 0-9" },
};
/** The tints of a window : clear, or tinted (a dead-front that hides the LED until it lights). */
export const WINDOW_TINTS = { clear: { label: "Clear window", fr: "Fenêtre claire", fill: "#ffffff", opacity: 0.08 }, smoke: { label: "Smoked window", fr: "Fenêtre fumée", fill: "#30363d", opacity: 0.45 }, red: { label: "Red-tinted window", fr: "Fenêtre teintée rouge", fill: "#d6332f", opacity: 0.35 } };

export const blankMarking = (id = "M1") => ({ id, name: "Marquage", process: "pad_print", w: 40, h: 14, turn: 0, on: null, art: { type: "logo", text: "DynamiteOrbit.ai", sub: "", ink: "#26323f", paper: "none", shape: "rect" }, legends: [], icons: [], windows: [] });
/** The mark of the platform in its colours, on a lid : what JP asked for the Rover, offered as a start. */
export const brandMarking = (id = "M1", patch = {}) => ({ ...blankMarking(id), name: "Logo DynamiteOrbit.ai", w: 60, h: 18, ...patch });
/** A status overlay : four windows over four LEDs, each with its legend (on, off, error, standby) — a generic example. */
export const ledOverlay = (id = "M2", patch = {}) => ({ id, name: "Façade des témoins", process: "overlay", w: 44, h: 16, turn: 0, on: null, art: { type: "text", text: "", sub: "", ink: "#f4f4f2", paper: "#26323f", shape: "round" },
  windows: [-15, -5, 5, 15].map((x, k) => ({ id: `W${k + 1}`, x, y: 2.5, w: 4, h: 4, r: 2, tint: "clear" })), legends: [["ON", -15], ["OFF", -5], ["ERROR", 5], ["STBY", 15]].map(([text, x]) => ({ x, y: -4.5, text, size: 2, ink: "#f4f4f2" })), icons: [], ...patch });

export const nextMarkId = (list) => `M${(list || []).reduce((m, l) => Math.max(m, parseInt(String(l.id).replace(/\D/g, ""), 10) || 0), 0) + 1}`;
/** A marking put back in order — what comes from a file or from an AI. */
export function tidyMarking(raw, k = 0) {
  const b = blankMarking(`M${k + 1}`), m = { ...b, ...(raw || {}) }, num = (v, f) => (Number.isFinite(Number(v)) && v !== null && v !== "" ? Number(v) : f);
  m.id = String(m.id || b.id); m.process = MARK_PROCESSES[m.process] ? m.process : "pad_print"; m.w = num(m.w, b.w); m.h = num(m.h, b.h); m.turn = num(m.turn, 0);
  m.art = { ...b.art, ...(m.art && typeof m.art === "object" ? m.art : {}) }; if (!["logo", "text", "image"].includes(m.art.type)) m.art.type = "text";
  const list = (xs) => (Array.isArray(xs) ? xs.filter((x) => x && typeof x === "object") : []);
  m.legends = list(m.legends).map((g) => ({ ...g, x: num(g.x, 0), y: num(g.y, 0), size: num(g.size, 2), text: String(g.text || "") }));
  m.icons = list(m.icons).map((g) => ({ ...g, x: num(g.x, 0), y: num(g.y, 0), size: num(g.size, 5), kind: MARK_ICONS[g.kind] ? g.kind : "power" }));
  m.windows = list(m.windows).map((g, i) => ({ ...g, id: String(g.id || `W${i + 1}`), x: num(g.x, 0), y: num(g.y, 0), w: num(g.w, 4), h: num(g.h, 4), r: num(g.r, 0), tint: WINDOW_TINTS[g.tint] ? g.tint : "clear" }));
  if (m.on && !(Array.isArray(m.on.p) && Array.isArray(m.on.n))) m.on = null;
  return m;
}
/** The live markings of a part. */
export const markingsOf = (spec) => ((spec && spec.marking) || []).filter((m) => m && !m.off).map(tidyMarking);

/** The artwork of a marking : the SVG of its base (core/labels.js labelSvg — the mark, a text, an image), then its pictograms and legends, then
    its windows, cut clear. o.px : pixels per mm for a screen ; without, millimetres (the file for the printer). o.mono : one ink (laser). */
export function markingSvg(m, o = {}) {
  const P = MARK_PROCESSES[m.process] || MARK_PROCESSES.pad_print, base = labelSvg({ ...m, art: { ...m.art, ink: P.mono ? "#2b2f35" : m.art.ink } }, o), w = m.w, h = m.h, X = (x) => r2(w / 2 + x), Y = (y) => r2(h / 2 - y), out = [];
  for (const g of m.icons || []) { const I = MARK_ICONS[g.kind] || MARK_ICONS.power, s = g.size / 24;
    out.push(`<g transform="translate(${r2(X(g.x) - g.size / 2)} ${r2(Y(g.y) - g.size / 2)}) scale(${r2(s * 1000) / 1000})"><path d="${I.d}" fill="none" stroke="${esc(P.mono ? "#2b2f35" : g.ink || m.art.ink)}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></g>`); }
  for (const g of m.legends || []) out.push(`<text x="${X(g.x)}" y="${r2(Y(g.y) + g.size * 0.35)}" font-family="Helvetica, Arial, sans-serif" font-size="${r2(g.size)}" font-weight="700" text-anchor="middle" fill="${esc(P.mono ? "#2b2f35" : g.ink || m.art.ink)}">${esc(g.text)}</text>`);
  for (const g of P.windows ? m.windows || [] : []) { const T = WINDOW_TINTS[g.tint] || WINDOW_TINTS.clear;
    out.push(`<rect x="${r2(X(g.x) - g.w / 2)}" y="${r2(Y(g.y) - g.h / 2)}" width="${r2(g.w)}" height="${r2(g.h)}" rx="${r2(Math.min(g.r || 0, g.w / 2, g.h / 2))}" fill="${T.fill}" fill-opacity="${T.opacity}" stroke="#9aa5b4" stroke-width="0.15"/>`); }
  let svg = base;
  if (m.art.type === "text" && !String(m.art.text || "").trim()) svg = svg.replace(/<text[^>]*fill="#9aa3aa"[^>]*>[^<]*<\/text>\n?/, "");      // no text : no placeholder word on the product
  const win = P.windows ? m.windows || [] : [], paper = m.art.paper || "#ffffff";
  if (win.length && paper !== "none") {      // the windows are holes of the printed ground : what is under shows through
    const hole = (g) => { const x = X(g.x) - g.w / 2, y = Y(g.y) - g.h / 2; return `M${r2(x)} ${r2(y)}h${r2(g.w)}v${r2(g.h)}h${r2(-g.w)}Z`; };
    svg = svg.replace(/<rect x="0" y="0" width="[^"]*" height="[^"]*" rx="[^"]*" fill="[^"]*"\/>/, `<path d="M0 0H${r2(w)}V${r2(h)}H0Z${win.map(hole).join("")}" fill="${esc(paper)}" fill-rule="evenodd"/>`);
  }
  return out.length ? svg.replace(/<\/svg>\s*$/, `${out.join("\n")}\n</svg>`) : svg;
}
/** The patch of a marking on its part : the label's mesh, lifted by the thickness of its process (a film stands proud, a laser mark does not). */
export const markingPatch = (m) => labelPatch(m, { lift: (MARK_PROCESSES[m.process] || MARK_PROCESSES.pad_print).lift + 0.02 });

/** Where a marking is on its part, for a drawing : its four corners in part coordinates. */
export function markingCorners(m) {
  const F = labelFrame(m); if (!F || F.wrap !== "flat") return null; const t = (m.turn || 0) * Math.PI / 180, ct = Math.cos(t), st = Math.sin(t);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const x = a * m.w / 2, y = b * m.h / 2, al = x * ct - y * st, up = x * st + y * ct; return [0, 1, 2].map((k) => F.o[k] + F.u[k] * al + F.v[k] * up); });
}
/** What the guide says of the markings of a part. bbox : the part's (to tell a marking off its face). → [{ level, text, id, field, rule }] */
export function markingChecks(spec, bbox = null) {
  const out = [], say = (level, text, id, field) => out.push({ level, text, id, field }), seen = new Set();
  for (const m of markingsOf(spec)) {
    const P = MARK_PROCESSES[m.process], name = `${m.id}${m.name ? ` « ${m.name} »` : ""}`;
    if (seen.has(m.id)) say("error", `Deux marquages portent le repère ${m.id}.`, m.id, "id"); seen.add(m.id);
    if (!m.on) say("todo", `${name} : à poser — choisissez-le, puis cliquez la face qui le porte, dans la vue.`, m.id, "on");
    else if (bbox) { const c = markingCorners(m); if (c && c.some((p) => p.some((v, k) => v < bbox[k] - 0.5 || v > bbox[3 + k] + 0.5))) say("error", `${name} : il déborde de la pièce — réduisez-le ou déplacez-le.`, m.id, "w"); }
    for (const g of m.legends) if (g.size < P.minText) say("warn", `${name} : la légende « ${g.text} » fait ${fr(g.size)} mm de haut — ${fr(P.minText)} mm au moins en ${P.label.toLowerCase()} (d'usage, à confirmer avec l'imprimeur).`, m.id, "legends");
    if (m.windows.length && !P.windows) say("error", `${name} : des fenêtres claires demandent un film — une étiquette ou une façade imprimée au verso (overlay), pas la ${P.fr.toLowerCase()}.`, m.id, "process");
    for (const g of m.windows) if (Math.abs(g.x) + g.w / 2 > m.w / 2 + 1e-6 || Math.abs(g.y) + g.h / 2 > m.h / 2 + 1e-6) say("error", `${name} : la fenêtre ${g.id} sort du film.`, m.id, "windows");
    if (m.art.type === "text" && !String(m.art.text || "").trim() && !m.legends.length && !m.icons.length && !m.windows.length) say("todo", `${name} : écrivez son texte, ou donnez-lui une légende.`, m.id, "text");
    if (m.art.type === "logo" && m.process === "laser") say("tip", `${name} : le laser marque d'une seule teinte — la marque n'y a pas ses couleurs ; la tampographie, une étiquette ou une façade les gardent.`, m.id, "process");
    for (const g of m.legends) { const wide = textEms(g.text) * g.size * 0.62; if (Math.abs(g.x) + wide / 2 > m.w / 2 + 0.5) say("warn", `${name} : la légende « ${g.text} » dépasse du marquage.`, m.id, "legends"); }
  }
  return out;
}
/** One row per marking, for the drawing, the screen and the file sent to the printer. */
export function markingRows(spec) {
  return markingsOf(spec).map((m) => { const P = MARK_PROCESSES[m.process]; return { id: m.id, name: m.name || "", process: P.label, fr: P.fr, size: `${fr(m.w)} × ${fr(m.h)} mm`, w: r2(m.w), h: r2(m.h), at: m.on ? m.on.p.map(r2) : null, face: m.on ? m.on.n.map((v) => Math.round(v * 100) / 100) : null,
    windows: m.windows.length, legends: m.legends.map((g) => g.text).filter(Boolean), colors: [...new Set([m.art.ink, ...(m.legends || []).map((g) => g.ink).filter(Boolean)].filter(Boolean))] }; });
}
/** The overlay of a marking as a part of its own : a film of polycarbonate, its printed layers and its windows in its notes — a purchased part.
    The film follows the turn of the marking (90° or 270° : its length and width swap ; any other angle : the box around the turned print), the
    print is centred on it, the cuts of the windows are laid in the turned frame, and its back face carries a bonded interface (a transfer tape)
    whose key, `overlay_<id>`, is the one the face that receives it gives — to mate it without touching anything. */
export function overlayPart(m, id) {
  const P = MARK_PROCESSES.overlay, t = P.film, a = (m.turn || 0) * Math.PI / 180, ct = Math.round(Math.cos(a) * 1e9) / 1e9, st = Math.round(Math.sin(a) * 1e9) / 1e9;
  const span = (w, h) => [r2(Math.abs(w * ct) + Math.abs(h * st)), r2(Math.abs(w * st) + Math.abs(h * ct))], [L, W] = span(m.w, m.h);
  const cut = (g) => { const [gw, gh] = span(g.w, g.h), cx = L / 2 + g.x * ct - g.y * st, cy = W / 2 + g.x * st + g.y * ct; return { op: "box", id: `fenetre_${g.id}`, size: [gw, gh, t + 0.2], at: [r2(cx - gw / 2), r2(cy - gh / 2), -0.1], mode: "cut", suppressed: true }; };
  return { dw: "part/1", id, name: `${m.name || "Façade"} — overlay`, function: `Façade imprimée au verso, collée sur sa pièce (${m.id}) : ${m.windows.length} fenêtre${m.windows.length > 1 ? "s" : ""} claire${m.windows.length > 1 ? "s" : ""}`, family: "purchased", process: "purchased", material: "PC",
    params: { L: { value: L, unit: "mm", label: "Longueur du film" }, W: { value: W, unit: "mm", label: "Largeur du film" }, t: { value: t, unit: "mm", label: "Épaisseur du film" } },
    interfaces: [{ id: "IF1", type: "bond", name: "Appui adhésif du film", key: `overlay_${m.id}`, partner: "Face qui reçoit la façade", side: "A", face: "-Z", at: [r2(L / 2), r2(W / 2)], level: 0,
      params: { w: L, h: W, gap: 0.25, adhesive: "tape", prep: "degrease", cure: "" }, opts: {} }],
    features: [{ op: "box", id: "film", size: ["L", "W", "t"], at: [0, 0, 0] }, ...m.windows.map(cut)],
    marking: [{ ...m, on: { p: [r2(L / 2), r2(W / 2), t], n: [0, 0, 1] } }],
    notes: [`Couches d'impression au verso, dans l'ordre : les couleurs (${[...new Set([m.art.ink, ...m.legends.map((g) => g.ink).filter(Boolean)])].join(", ")}), puis le fond ${m.art.paper && m.art.paper !== "none" ? m.art.paper : "—"}, les fenêtres laissées claires (${m.windows.map((g) => g.id).join(", ") || "aucune"}) ; un adhésif transparent sous les fenêtres.`,
      `Film de polycarbonate de ${String(t).replace(".", ",")} mm, d'usage (aucune page de fabricant de façades n'a pu être lue) : la fiche du fabricant fait foi. Les fenêtres sont des zones claires du film, pas des trous (leurs découpes, à Off, se mettent à On pour une découpe).`,
      `Collée par un adhésif transfert (interface IF1, clé overlay_${m.id}) : la face qui la reçoit porte la même clé, côté B.`] };
}
/** The face that RECEIVES an overlay : on the part that carries the marking, the bonded interface of the overlay's back, side B — its key and its
    parameters —, laid at the place of the marking and turned as its frame. Mated (the same key : the automatic mating takes it), the overlay
    lands on its marking, its place and its turn kept (v0.336.0 — the overlay made a part came back at the origin : 14 mm off on the Rover). A
    transfer tape adds no geometry on side B. null when the marking is not laid flat on a face square to an axis. part : the part, for a free id. */
export function overlaySeat(m, part = null) {
  const F = m && m.on ? labelFrame(m) : null; if (!F || F.wrap !== "flat") return null;
  const k = F.n.findIndex((x) => Math.abs(Math.abs(x) - 1) < 1e-9); if (k < 0) return null;
  const face = `${F.n[k] > 0 ? "+" : "-"}${"XYZ"[k]}`, G = FACES[face], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const rot = r2(Math.atan2(dot(F.u, G.v), dot(F.u, G.u)) * 180 / Math.PI) + 0, I = overlayPart(m, "OVERLAY").interfaces[0];      // the overlay's back : its u along the marking's right
  const ids = new Set(((part && part.interfaces) || []).map((i) => i.id)); let n = ids.size + 1; while (ids.has(`IF${n}`)) n++;
  return { id: `IF${n}`, type: "bond", name: `Accueil de la façade ${m.id}`, key: I.key, partner: `${m.name || "Façade"} — overlay`, side: "B", face, at: [r2(F.o[G.plane[0]]) + 0, r2(F.o[G.plane[1]]) + 0], level: r2(F.o[k]) + 0, ...(rot ? { rot } : {}), params: { ...I.params }, opts: {} };
}
