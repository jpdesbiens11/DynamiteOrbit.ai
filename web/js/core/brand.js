/* DynamiteOrbit.ai — the mark every document of the platform carries, whatever its format : who made it, and the note
   « Co-Intelligence WorkFlow™ » in the words of DynamiteAgile. One source for the PDF, the Word document, the text
   and data files, the fabrication files and what is sent to Onshape — so that no export goes out without it.
   Pure : the writers and the tests share it. */

export const BRAND = { product: "DynamiteOrbit.ai™", by: "DynamiteAgile™", workflow: "Co-Intelligence WorkFlow™", site: "DynamiteOrbit.ai" };
/** Who made the document. */
export const BRAND_LINE = `${BRAND.product} by ${BRAND.by}`;
/** The mark : the platform, the house, the workflow. */
export const MARK = `${BRAND_LINE} · ${BRAND.workflow}`;
/** The note at the bottom of every document. */
export const FOOT_NOTE = `${MARK} — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence.`;
/** The same note for the formats that only take plain ASCII (DXF, Gerber, drill files, STEP, STL). */
export const FOOT_NOTE_ASCII = "DynamiteOrbit.ai(TM) by DynamiteAgile(TM) - Co-Intelligence WorkFlow(TM) - document genere par DynamiteOrbit.ai. La version electronique fait foi ; la version imprimee est pour reference.";
const KEY = "Co-Intelligence WorkFlow";                        // what tells a file is already marked
/** « Extrait le 2026-11-16 14:02 — DynamiteOrbit.ai v0.42.0 » : when the document left the platform, and from which version. */
export function stampLine(when = new Date(), version = "") {
  const d = when instanceof Date && !Number.isNaN(when.getTime()) ? when : new Date(0), p = (n) => String(n).padStart(2, "0");
  return `Extrait le ${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())} — DynamiteOrbit.ai${version ? ` v${version}` : ""}`;
}

/* ---------- the mark as a vector (64 × 64, the figure of docs/BRAND.md) : the yellow square of the DynamiteAgile family, and in it
   the compass that stands as a launch pad : its two legs, its pivot, and the blue arc it traces as the deck (JP, 11 décembre 2026,
   by menu : « ok pour le compas, sans fusée et pas de pointillé vertical. simple, trademark »). One list of shapes : the PDF, the
   page, the label, the photo and the files of web/img/logo (tools/sketch_logo.py writes the same numbers ; a test holds them equal). */
export const LOGO = { size: 64, ink: "#26323f", blue: "#0c66e4", yellow: "#ffd23f", paper: "#ffffff",
  word: { dynamite: "#15191e", orbit: "#0c66e4", ai: "#0e8a8a" },      // the name : Dynamite black, Orbit blue, .ai the teal of « Agile » on dynamiteagile.ca
  tile: [[50, 6], [53.06, 6.61], [55.66, 8.34], [57.39, 10.94], [58, 14], [58, 50], [57.39, 53.06], [55.66, 55.66], [53.06, 57.39], [50, 58], [14, 58], [10.94, 57.39], [8.34, 55.66], [6.61, 53.06], [6, 50], [6, 14], [6.61, 10.94], [8.34, 8.34], [10.94, 6.61], [14, 6]],
  legs: [[[28.6, 23.2], [18, 45.2]], [[35.4, 23.2], [46, 45.2]]],
  pivot: [[35.2, 19.2], [34.96, 20.42], [34.26, 21.46], [33.22, 22.16], [32.0, 22.4], [30.78, 22.16], [29.74, 21.46], [29.04, 20.42], [28.8, 19.2], [29.04, 17.98], [29.74, 16.94], [30.78, 16.24], [32.0, 16.0], [33.22, 16.24], [34.26, 16.94], [34.96, 17.98]],
  arc: [[13.0, 43.2], [15.38, 44.14], [17.75, 44.95], [20.12, 45.64], [22.5, 46.2], [24.88, 46.64], [27.25, 46.95], [29.62, 47.14], [32.0, 47.2], [34.38, 47.14], [36.75, 46.95], [39.12, 46.64], [41.5, 46.2], [43.88, 45.64], [46.25, 44.95], [48.62, 44.14], [51.0, 43.2]] };
const nf = (v) => String(+v.toFixed(2));
/** The shapes of the mark, in drawing order, on its 64 grid : { kind: "line" | "area", … }. `ink` writes the outlines and the legs
    (light on a dark ground). */
export function logoShapes(ink = LOGO.ink) {
  return [{ kind: "area", pts: LOGO.tile, fill: LOGO.yellow, edge: ink, w: 4 },
    ...LOGO.legs.map((pts) => ({ kind: "line", pts, color: ink, w: 4 })),
    { kind: "area", pts: LOGO.pivot, fill: LOGO.paper, edge: ink, w: 2.4 },
    { kind: "line", pts: LOGO.arc, color: LOGO.blue, w: 4 }];
}
/** Draws the mark on a sheet that has line(), polyline(), circle() (a PdfSheet, or anything that draws the same way) : its top
    left corner at (x, y), `size` wide and high. */
export function drawLogo(sheet, x, y, size) {
  const k = size / LOGO.size, P = ([px, py]) => [x + px * k, y + py * k];
  for (const s of logoShapes()) {
    if (s.kind === "line") sheet.polyline(s.pts.map(P), { color: s.color, w: s.w * k, cap: "round", close: !!s.close, dash: s.dash ? s.dash.map((v) => v * k) : null });
    else if (s.kind === "dot") sheet.circle(...P(s.c), s.r * k, { w: 0, fill: s.fill });
    else sheet.polyline(s.pts.map(P), { color: s.edge || null, w: s.w * k, fill: s.fill, close: true });
  }
  return sheet;
}
/** The body of the mark in SVG, on its 64 grid (web/img/logo/mark.svg holds the same). */
export function logoSvgBody(ink = LOGO.ink) {
  const pts = (p) => p.map(([px, py]) => `${nf(px)} ${nf(py)}`).join("L");
  return logoShapes(ink).map((s) => s.kind === "line" ? `<path d="M${pts(s.pts)}${s.close ? "Z" : ""}" fill="none" stroke="${s.color}" stroke-width="${s.w}" stroke-linecap="round" stroke-linejoin="round"${s.dash ? ` stroke-dasharray="${s.dash.join(" ")}"` : ""}/>`
    : s.kind === "dot" ? `<circle cx="${nf(s.c[0])}" cy="${nf(s.c[1])}" r="${nf(s.r)}" fill="${s.fill}"/>`
    : `<path d="M${pts(s.pts)}Z" fill="${s.fill}"${s.edge ? ` stroke="${s.edge}" stroke-width="${s.w}" stroke-linejoin="round"` : ""}/>`).join("");
}
/** The mark as an inline SVG, for a page (the report in HTML). */
export function logoSvg(size = 40) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}" role="img" aria-label="DynamiteOrbit.ai">${logoSvgBody()}</svg>`;
}
/** The mark on a 2D canvas (the signature of a photo) : top left at (x, y), `size` wide. */
export function drawLogoCanvas(g, x, y, size, ink = LOGO.ink) {
  const k = size / LOGO.size, P = ([px, py]) => [x + px * k, y + py * k];
  g.lineCap = "round"; g.lineJoin = "round";
  for (const s of logoShapes(ink)) {
    g.beginPath();
    if (s.kind === "dot") { g.arc(...P(s.c), s.r * k, 0, 2 * Math.PI); g.fillStyle = s.fill; g.fill(); continue; }
    s.pts.forEach((p, i) => (i ? g.lineTo(...P(p)) : g.moveTo(...P(p))));
    if (s.kind === "area") { g.closePath(); g.fillStyle = s.fill; g.fill(); if (s.edge) { g.strokeStyle = s.edge; g.lineWidth = s.w * k; g.stroke(); } }
    else { if (s.close) g.closePath(); g.setLineDash?.(s.dash ? s.dash.map((v) => v * k) : []); g.strokeStyle = s.color; g.lineWidth = s.w * k; g.stroke(); g.setLineDash?.([]); }
  }
  return g;
}

/* ---------- a text file : the note where its format takes a comment, and nowhere it could break a reader ---------- */
const csvCell = (s) => `"${String(s).replace(/"/g, '""')}"`;
const endWith = (text, tail) => `${text.replace(/\s+$/, "")}\n${tail}\n`;
/* per extension : how the note is written. Each one leaves the data readable by the tools that read the format. */
const WRITERS = {
  txt: (t) => endWith(t, `\n${"—".repeat(24)}\n${FOOT_NOTE}`), md: (t) => endWith(t, `\n---\n\n_${FOOT_NOTE}_`),
  csv: (t) => endWith(t, csvCell(FOOT_NOTE)),
  dwiz: (t) => endWith(t, `\n# ${FOOT_NOTE}`),
  orbit: (t) => endWith(t, `\n# ${FOOT_NOTE}`),      // the Orbit script of a simulation (analysis/fea/script.js)
  fs: (t) => endWith(t, `\n// ${FOOT_NOTE}`),
  dxf: (t) => `999\n${FOOT_NOTE_ASCII}\n${t}`,
  step: (t) => t.replace(/^(ISO-10303-21;\s*\n?)/, `$1/* ${FOOT_NOTE_ASCII} */\n`), stp: (t) => WRITERS.step(t),
  drawio: (t) => xmlNote(t), xml: (t) => xmlNote(t), svg: (t) => xmlNote(t), html: (t) => (/<\/body>/i.test(t) ? t.replace(/<\/body>/i, `<!-- ${FOOT_NOTE} -->\n</body>`) : endWith(t, `<!-- ${FOOT_NOTE} -->`)),
  gbr: (t) => gerberNote(t), drl: (t) => drillNote(t), xln: (t) => drillNote(t), ipc: (t) => `C  ${FOOT_NOTE_ASCII}\n${t}`,
  json: (t) => jsonNote(t),
  /* the decks of the Simulation for other codes (analysis/fea/deck_*.js) : a comment line at the head, in each language */
  mac: (t) => `! ${FOOT_NOTE_ASCII}\n${t}`, inp: (t) => `** ${FOOT_NOTE_ASCII}\n${t}`, bdf: (t) => `$ ${FOOT_NOTE_ASCII}\n${t}`, fem: (t) => WRITERS.bdf(t),
};
function xmlNote(t) { const at = t.search(/<(?!\?)/), note = `<!-- ${FOOT_NOTE} -->\n`; return at < 0 ? endWith(t, note.trim()) : t.slice(0, at) + note + t.slice(at); }      // after the prolog, before the root
function gerberNote(t) { const lines = t.split("\n"), at = lines.findIndex((l) => /^G04/.test(l)); lines.splice(at < 0 ? 0 : at + 1, 0, `G04 ${FOOT_NOTE_ASCII.replace(/[*%]/g, "")}*`); return lines.join("\n"); }
function drillNote(t) { const lines = t.split("\n"), at = lines.findIndex((l) => /^M48/.test(l)); lines.splice(at < 0 ? 0 : at + 1, 0, `; ${FOOT_NOTE_ASCII}`); return lines.join("\n"); }
/* a JSON object takes the note as its first key ; anything else (a list, a broken file) is left alone */
function jsonNote(t) { try { const v = JSON.parse(t); if (!v || typeof v !== "object" || Array.isArray(v)) return t; return JSON.stringify({ _mark: FOOT_NOTE, ...v }, null, /\n/.test(t) ? 2 : 0) + (/\n$/.test(t) ? "\n" : ""); } catch (e) { return t; } }
const GERBER = /\.(g[tbmko][lospdk]?|g[pl]?\d+|gm\d+|gko|gbr)$/i;                  // outer and inner copper (.GTL, .G1, .GP2…), masks, silk, paste, outline
/** The kind of a file, from its name : the key of the writer that marks it ("" when the format is not a text the platform marks here). */
export function markKind(name) {
  const n = String(name || "").toLowerCase(), ext = (n.match(/\.([a-z0-9]+)$/) || [])[1] || "";
  if (/(^|\/)acces\.json$/.test(n)) return "";                 // a setting of the site, read by the page : not a document
  if (GERBER.test(n)) return "gbr";
  return WRITERS[ext] ? ext : "";
}
/** A text file with the note of the platform, written the way its format allows. Marked once : a file that carries the note
    comes back as it is. A format the platform does not know, or data that is not text, comes back untouched. */
export function stampText(name, text) {
  const kind = markKind(name);
  if (!kind || typeof text !== "string" || text.includes(KEY)) return text;
  return WRITERS[kind](text);
}
/** Whether a text carries the note. */
export const isMarked = (text) => typeof text === "string" && text.includes(KEY);
/** The 80 bytes at the head of a binary STL : the mark, in ASCII. */
export const STL_HEADER = "DynamiteOrbit.ai(TM) by DynamiteAgile(TM) - Co-Intelligence WorkFlow(TM)";

/* ---------- the confidentiality note of a deliverable : whose document it is ---------- */
/** owner : the organisation the documents of the project belong to ("" : the issuer, unnamed) ; text : the wording of the project when it has its own. */
export function confidentialNote(owner = "", text = "") {
  const own = String(text || "").trim(); if (own) return own;
  const who = String(owner || "").trim().replace(/\.$/, "");                 // « Atelier inc. » : its own full stop is not doubled
  return `CONFIDENTIEL — ce document et les informations qu'il contient sont la propriété de ${who || "son émetteur"}. Toute reproduction, diffusion ou utilisation sans son autorisation écrite est interdite.`;
}
/** What every document of a project carries beside its content : the names of the approval block, the organisation and the notes.
    From project.drawing (the fields of the title block, shared by the drawings and the documents). */
export function docIdentity(project, when = new Date(), version = "") {
  const d = (project && project.drawing) || {}, day = (when instanceof Date && !Number.isNaN(when.getTime()) ? when : new Date(0)).toISOString().slice(0, 10);
  return { organisation: d.organisation || "", confidential: confidentialNote(d.organisation, d.confidentiality), stamp: stampLine(when, version), project: (project && project.name) || "",
    approvals: [{ role: "Préparé par", name: d.drawnBy || (project && project.author) || "", date: d.drawnBy || (project && project.author) ? day : "" }, { role: "Vérifié par", name: d.checkedBy || "", date: "" }, { role: "Approuvé par", name: d.approvedBy || "", date: "" }] };
}
