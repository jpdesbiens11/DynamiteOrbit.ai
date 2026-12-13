/* DynamiteOrbit.ai — PCBA: the order package for a prototype shop that makes the board AND assembles it — JLCPCB by default, parts from the
   LCSC catalogue (PCBWay stays possible : the Gerbers, the drills and the notes are the same ; only the BOM and CPL columns differ).
   What the shop holds is quoted from its public pages, read on 29 novembre 2026, each value with the page it was read on (JLC_SOURCES) ;
   the shop's page and its DFM check of the uploaded files prevail. Nothing of the shop is copied : no logo, no file of theirs.
   → the .zip to upload : <id>-gerbers.zip (copper, masks, silks, paste, outline, Excellon PTH / NPTH), the BOM and the CPL in the shop's
   columns, and the order notes ; plus orderReady() : what still stops the order, in plain French. */

import { resolveBoard, boardBom, layerCount, libraryOf } from "./model.js";
import { fabPackage } from "./fabfiles.js";
import { checkBoard } from "./drc.js";
import { erc } from "./erc.js";
import { connectivity } from "./connect.js";
import { barrierGaps } from "./iso_gaps.js";
import { gap, padShape, discShape, trackShapes, shapeBox } from "./geom2d.js";
import { zip } from "../core/zip.js";
import { stampText } from "../core/brand.js";
import { isShaped, panelNote } from "./outline.js";
import { buyCheck } from "./library_buy.js";

export const JLC_SOURCES = {
  cap: { url: "https://jlcpcb.com/capabilities/pcb-capabilities", read: "2026-11-29", how: "page lue" },
  bom: { url: "https://jlcpcb.com/help/article/bill-of-materials-for-pcb-assembly", read: "2026-11-29", how: "page lue" },
  cpl: { url: "https://jlcpcb.com/help/article/pick-place-file-for-pcb-assembly", read: "2026-11-29", how: "page lue" },
};
/** What the shop holds at its standard price, 1 oz outer copper (page JLC_SOURCES.cap). mm. */
export const JLC = {
  track: { 2: 0.1, n: 0.09 }, space: { 2: 0.1, n: 0.09 }, viaDrill: 0.15, viaDrillCheap: 0.2, viaPad: 0.25, viaPadCheap: 0.45, ring: { 2: 0.18, n: 0.15 }, ringRec: { 2: 0.25, n: 0.2 },
  npth: 0.5, holeGapVia: 0.2, holeGapPad: 0.45, edge: 0.2, silkW: 0.15, silkH: 1.0, maskBridge: 0.1, thickness: [0.4, 0.6, 0.8, 1.0, 1.2, 1.6, 2.0], finishes: ["HASL", "HASL sans plomb", "ENIG", "OSP"],
};
/* Rotation offsets for the CPL : the shop publishes none (page JLC_SOURCES.cpl : « Positive values are counter clockwise », nothing more). These are
   the corrections commonly applied for the zero orientation of the LCSC footprints, by package family, AS PROPOSALS : the placement preview of
   the order shows every part on its pads — check pin 1 of each polarised part there before paying. */
export const ROT_OFFSET = [[/^SOT-23(-3)?$/, 180], [/^SOT-23-[56]$/, 180], [/^SOT-223/, 180], [/^SOT-363/, 180], [/^SOIC|^SOP|^SSOP|^TSSOP|^HTSSOP/, 270], [/^LQFP|^QFP|^TQFP/, 270], [/^DPAK|^D2PAK/, 180]];
export const rotOffset = (pkg) => (ROT_OFFSET.find(([re]) => re.test(String(pkg || ""))) || [0, 0])[1];

const csv = (rows) => `${rows.map((r) => r.map((v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v))).join(",")).join("\r\n")}\r\n`;
/* the files the shop's importer reads are plain ASCII, in English (CLAUDE.md « Termes techniques en anglais ») : µ → u, Ω → R or k, 2,2 → 2.2 */
export const ascii = (s) => String(s || "").replace(/(\d),(\d)/g, "$1.$2").replace(/\s*([kMm])Ω/g, "$1").replace(/\s*Ω/g, "R").replace(/µ/g, "u").replace(/×/g, "x").replace(/±/g, "+/-").replace(/°/g, "deg").replace(/(\d)\s+%/g, "$1%")
  .replace(/(\d)\s+(u|n|p|m)?(F|V|A|H|W)\b/g, "$1$2$3").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\x20-\x7e]/g, "").replace(/\s+/g, " ").trim();
const KIND_EN = { resistor: "resistor", capacitor: "capacitor", inductor: "inductor", diode: "diode", led: "LED", mosfet: "MOSFET", transistor: "transistor", ic: "IC", mcu: "microcontroller", sensor: "sensor", connector: "connector",
  terminal: "terminal block", fuse: "fuse", crystal: "crystal", switch: "switch", optocoupler: "optocoupler", relay: "relay", transformer: "transformer", testpoint: "test point", fiducial: "fiducial", other: "part" };
/** The Comment of a BOM line, in English and ASCII : the maker's part number when there is one, the value, the package, what it is. */
export const commentOf = (p, def) => ascii([p.mpn || def.mpn, p.value, def.package, KIND_EN[def.kind] || "part"].filter(Boolean).join(" "));
const fr = (v, d = 2) => String(Math.round(v * 10 ** d) / 10 ** d).replace(".", ",");
const NOT_PLACED = new Set(["testpoint", "fiducial", "mechanical"]);      // copper only, or put by hand : not a line of the assembly
/** The LCSC number of a part : on the part (the designer's choice), else on its component. */
export const lcscOf = (p, def) => String((p && p.lcsc) || (def && def.lcsc) || "").trim();
const assembled = (board, L) => (board.parts || []).filter((p) => L[p.comp] && !p.dnp && !NOT_PLACED.has(L[p.comp].kind) && L[p.comp].buy !== false);

/** BOM in the shop's columns : Comment, Designator, Footprint (required, page JLC_SOURCES.bom), then LCSC Part #, Manufacturer, MPN. One line per part number. */
export function jlcBom(board, lib = {}) {
  const L = libraryOf(board, lib), lines = new Map();
  for (const p of assembled(board, L)) {
    const def = L[p.comp], lc = lcscOf(p, def), key = `${p.comp}|${p.value || ""}|${lc}|${p.mpn || ""}`;
    if (!lines.has(key)) lines.set(key, { comment: commentOf(p, def), refs: [], footprint: ascii(def.package), lcsc: ascii(lc), maker: ascii(p.maker || def.maker), mpn: ascii(p.mpn || def.mpn) });
    lines.get(key).refs.push(String(p.ref).toUpperCase());
  }
  const nat = (a, b) => a.localeCompare(b, "fr", { numeric: true });
  return [...lines.values()].map((l) => ({ ...l, refs: l.refs.sort(nat) })).sort((a, b) => nat(a.refs[0], b.refs[0]));
}
/** CPL in the shop's columns : Designator, Mid X, Mid Y (mm), Layer (Top / Bottom), Rotation (degrees, counter-clockwise ; offset of the package added). */
export function jlcCpl(board, lib = {}) {
  const L = libraryOf(board, lib), R = resolveBoard(board, lib), byRef = new Map(R.parts.map((p) => [p.ref, p]));
  return assembled(board, L).filter((p) => byRef.has(p.ref)).map((p) => {
    /* the centre is the centre of the lands (a DPAK's body is not centred on its pads ; an independent check of the CPL, 29 novembre 2026) */
    const r = byRef.get(p.ref), off = rotOffset(r.def.package), rot = ((r.rot + off) % 360 + 360) % 360, ps = r.pads.map((i) => R.pads[i]);        // a bottom part : the same angle, checked in the preview
    const c = ps.length ? [(Math.min(...ps.map((q) => q.x - q.w / 2)) + Math.max(...ps.map((q) => q.x + q.w / 2))) / 2, (Math.min(...ps.map((q) => q.y - q.h / 2)) + Math.max(...ps.map((q) => q.y + q.h / 2))) / 2] : [r.x, r.y];
    return { ref: ascii(String(p.ref).toUpperCase()), x: c[0], y: c[1], layer: r.side === "bottom" ? "Bottom" : "Top", rot, offset: off, pkg: r.def.package || "" };
  });
}

/** The shop's limits applied to the copper of the board. → [{ what, measured, limit, ok, at }] */
export function jlcChecks(board, lib = {}) {
  const R = resolveBoard(board, lib), n = layerCount((board.board || {}).layers), k = n > 2 ? "n" : 2, out = [], push = (what, measured, limit, at = null, warn = false) => out.push({ what, measured, limit, ok: measured === null || measured >= limit - 1e-6, warn, at });
  const minW = R.tracks.length ? Math.min(...R.tracks.map((t) => t.w)) : null;
  push("Largeur de piste", minW, JLC.track[k]);
  const vias = R.vias, minVD = vias.length ? Math.min(...vias.map((v) => v.drill)) : null, minVP = vias.length ? Math.min(...vias.map((v) => v.d)) : null;
  push("Perçage d'un via", minVD, JLC.viaDrill); push("Diamètre d'un via", minVP, JLC.viaPad);
  const pth = R.pads.filter((p) => p.drill && p.plated), ring = [...pth.map((p) => (Math.min(p.w, p.h) - p.drill) / 2), ...vias.map((v) => (v.d - v.drill) / 2)];
  push("Couronne d'un trou métallisé (minimum absolu)", ring.length ? Math.min(...ring) : null, JLC.ring[k]);
  const npth = [...R.holes.filter((h) => !h.plated).map((h) => h.d), ...R.pads.filter((p) => p.drill && !p.plated).map((p) => p.drill)];
  push("Trou non métallisé", npth.length ? Math.min(...npth) : null, JLC.npth);
  /* the smallest gap between two coppers of different nets, on a layer they share (the board's own DRC already holds its classes ; this is the shop's floor) */
  const items = [...R.pads.map((p) => ({ s: padShape(p), net: p.net, layers: p.layers, ref: p.ref })), ...R.tracks.flatMap((t) => trackShapes(t).map((s) => ({ s, net: t.net, layers: [t.layer] }))), ...vias.map((v) => ({ s: discShape(v.x, v.y, v.d), net: v.net, layers: R.layers }))];
  items.forEach((it) => { it.box = shapeBox(it.s); });
  let minS = null, atS = null;
  const sorted = [...items].sort((a, b) => a.box[0] - b.box[0]);
  for (let i = 0; i < sorted.length; i++) for (let j = i + 1; j < sorted.length && sorted[j].box[0] <= sorted[i].box[2] + 0.5; j++) {
    const a = sorted[i], c = sorted[j]; if ((a.net && a.net === c.net) || (a.ref && a.ref === c.ref) || !a.layers.some((l) => c.layers.includes(l)) || c.box[1] > a.box[3] + 0.5 || a.box[1] > c.box[3] + 0.5) continue;
    const d = gap(a.s, c.s); if (minS === null || d < minS) { minS = d; atS = a.box; }
  }
  push("Espace entre deux cuivres", minS, JLC.space[k], atS);
  push("Cuivre au bord (détourage)", R.fab.edge, JLC.edge);
  push("Épaisseur de carte", (JLC.thickness.includes(R.t) ? 1 : 0), 1);
  return out;
}

/** What still stops the order. → { ok, items: [{ level: "error" | "warn" | "ok", text }], parts, missing } */
export function orderReady(board, lib = {}) {
  const L = libraryOf(board, lib), R = resolveBoard(board, lib), items = [], say = (level, text) => items.push({ level, text });
  const parts = assembled(board, L), missing = parts.filter((p) => !lcscOf(p, L[p.comp])), open = connectivity(R).open, drc = checkBoard(board, lib), e = erc(board, lib);
  if (missing.length) say("error", `${missing.length} composant(s) sur ${parts.length} sans référence LCSC : ${missing.slice(0, 12).map((p) => p.ref).join(", ")}${missing.length > 12 ? "…" : ""}. L'assembleur ne peut pas les acheter.`);
  else say("ok", `${parts.length} composants, tous avec leur référence LCSC.`);
  /* a bill of materials is buyable when every line has its maker part number AND its LCSC number (JP, 5 décembre 2026) ; the class basic / extended said */
  const noMpn = parts.filter((p) => !(p.mpn || L[p.comp].mpn)); if (noMpn.length) say("error", `${noMpn.length} composant(s) sans référence du fabricant (MPN) : ${noMpn.slice(0, 12).map((p) => p.ref).join(", ")}${noMpn.length > 12 ? "…" : ""} — la nomenclature n'est pas achetable telle quelle (Nomenclature › « Rendre achetable »).`);
  const bc = buyCheck(board, lib); if (bc.counts.extended) say("warn", `${bc.counts.extended} ligne(s) JLCPCB « extended » : frais de chargement par ligne.`); if (bc.counts.unknown) say("warn", `${bc.counts.unknown} ligne(s) dont la classe JLCPCB (basic ou extended) n'est pas dite : à lire sur la page de la pièce.`);
  if (open) say("error", `${open} liaison(s) à router.`); else say("ok", "Toutes les liaisons sont routées.");
  const errs = drc.findings.filter((f) => f.severity === "error" && f.rule !== "PCBA-04");
  if (errs.length) say("error", `${errs.length} erreur(s) du contrôle de la carte : ${[...new Set(errs.map((f) => `${f.rule} ${f.title}`))].slice(0, 6).join(" ; ")}.`); else say("ok", "Contrôle de la carte : aucune erreur.");
  /* the sample is ordered BARE : every barrier holds the spacing of a bare board, whatever coating the product declares */
  for (const g of barrierGaps(R)) for (const [side, need, ok, where] of [["outer", g.needOuter, g.okOuter, "en externe (B2)"], ["inner", g.needInner, g.okInner, "en interne (B1)"]]) {
    if (!g[side]) continue;
    say(ok ? "ok" : "error", ok ? `Barrière ${g.a} ↔ ${g.b} : ${fr(g[side].gap, 3)} mm à nu ${where}, ${fr(need)} mm demandés (${fr(g.V, 1)} V).` : `Barrière ${g.a} ↔ ${g.b} : ${fr(g[side].gap, 3)} mm à nu ${where}, ${fr(need)} mm demandés (IPC-2221B, ${fr(g.V, 1)} V) — l'échantillon part sans vernis ; au plus près : ${g[side].near}.`);
  }
  if (e.summary.error) say("error", `${e.summary.error} erreur(s) du contrôle électrique (ERC).`); else say("ok", "Contrôle électrique : aucune erreur.");
  for (const c of jlcChecks(board, lib)) if (c.measured !== null) say(c.ok ? "ok" : "error", c.what === "Épaisseur de carte" ? `Épaisseur de ${fr(R.t)} mm ${c.ok ? "dans" : "hors de"} la liste de l'atelier (${JLC.thickness.map((t) => fr(t, 1)).join(" · ")} mm).` : `${c.what} : ${fr(c.measured, 3)} mm ; l'atelier tient ${fr(c.limit, 3)} mm${c.ok ? "." : " — à corriger."}`);
  const ringMin = Math.min(Infinity, ...R.vias.map((v) => (v.d - v.drill) / 2), ...R.pads.filter((p) => p.drill && p.plated).map((p) => (Math.min(p.w, p.h) - p.drill) / 2)), k = layerCount((board.board || {}).layers) > 2 ? "n" : 2;
  if (Number.isFinite(ringMin) && ringMin < JLC.ringRec[k] - 1e-6) say("warn", `Couronne de ${fr(ringMin, 3)} mm : tenue par l'atelier (minimum absolu ${fr(JLC.ring[k])} mm), sous les ${fr(JLC.ringRec[k])} mm qu'il recommande — des vias de 0,6 / 0,3 mm donneraient 0,15 mm ; 0,7 / 0,3 mm donnent 0,2 mm.`);
  const vias = R.vias; if (vias.some((v) => v.drill < JLC.viaDrillCheap - 1e-6 || v.d < JLC.viaPadCheap - 1e-6)) say("warn", `Des vias sous ${fr(JLC.viaDrillCheap)} mm de perçage ou ${fr(JLC.viaPadCheap)} mm de diamètre : supplément de prix chez l'atelier.`);
  const polar = parts.filter((p) => L[p.comp].polar && !rotOffset(L[p.comp].package) && (L[p.comp].pads || []).length > 2); if (polar.length) say("warn", `Rotation à vérifier dans l'aperçu de placement : ${[...new Set(polar.map((p) => L[p.comp].package))].join(", ")} (aucune correction connue de l'outil pour ces boîtiers).`);
  if (parts.some((p) => p.side === "bottom")) say("warn", "Des composants dessous : leur rotation est donnée telle que vue de dessus ; à vérifier dans l'aperçu de placement.");
  const panel = panelNote(board.board || {}); if (panel) say("warn", `${panel} Commande à l'unité : rien à faire ; en panneau, le demander à l'atelier ou le dessiner.`);
  say("warn", "Dans l'aperçu de placement de la commande, vérifier la broche 1 de chaque composant polarisé : l'atelier ne publie aucune table de rotation, les corrections de l'outil sont des propositions.");
  return { ok: !items.some((x) => x.level === "error"), items, parts: parts.length, missing: missing.map((p) => p.ref) };
}

/** The order notes, in English for the shop and in French for the person who orders. */
export function orderNotes(board, lib = {}, opts = {}) {
  const R = resolveBoard(board, lib), b = board.board || {}, n = layerCount(b.layers), date = (opts.date || new Date(0)).toISOString().slice(0, 10), q = opts.quantity || 5;
  /* the sides to assemble are those of the parts the assembler fits — the lines of the CPL —, not of the test points on the back (an assembly on
     both sides costs much more : an independent review of the notes, 29 novembre 2026) ; the colours in English, the shop's words */
  const sides = [...new Set(jlcCpl(board, lib).map((c) => c.layer))], COLOUR = { vert: "green", noir: "black", blanc: "white", rouge: "red", bleu: "blue", jaune: "yellow", violet: "purple" }, en = (c, d) => COLOUR[String(c || d).toLowerCase()] || ascii(c || d);
  return [`ORDER NOTES — ${board.id || "board"} "${board.name || ""}", revision ${board.revision || "A"} — ${date}`, "",
    "PCB", `  Layers: ${n}. Size: ${R.w.toFixed(2)} x ${R.h.toFixed(2)} mm${isShaped(b) ? " (bounding box ; the outline is not a rectangle : routed to the outline file, GKO" + (R.cutouts.length ? `, with ${R.cutouts.length} inner cut-out(s)` : "") + ")" : ""}. Thickness: ${R.t} mm. Material: FR-4 TG150 or better.`,
    ...(panelNote(b) ? ["  Panel : the outline is not a rectangle ; if the boards are delivered in a panel, add rails and break-off tabs (mouse bites) around it."] : []),
    `  Outer copper: ${b.copper > 35 ? "2 oz" : "1 oz"}.${n > 2 ? " Inner copper: 1 oz (the shop's default inner copper is 0.5 oz : choose 1 oz)." : ""} Stack-up: the shop's standard ${n}-layer, ${R.t} mm, impedance control not required.`,
    `  Surface finish: ${/enig/i.test(b.finish || "ENIG") ? "ENIG" : "HASL lead-free"}. Solder mask: ${en(b.mask, "green")}. Silkscreen: ${en(b.silk, "white")}. Vias tented.`,
    "  Mark on the board : the shop's order number may be placed by the shop ; the boards carry no space for it — choose \"specify a location\" or the option without it.",
    "  Electrical test : 100 % (flying probe). Quality : IPC-A-600 class 2. No conformal coating on this order : the boards are judged bare.", "",
    "ASSEMBLY", `  Side(s) : ${sides.length === 2 ? "top + bottom (both sides)" : sides[0] === "Bottom" ? "bottom side only" : "Top side only"}. Quantity : ${q} boards.`,
    `  Files : BOM (Comment, Designator, Footprint, LCSC Part #) and CPL (Designator, Mid X, Mid Y, Layer, Rotation ; mm, degrees counter-clockwise, origin = the origin of the Gerbers, the lower-left corner of the board${isShaped(b) ? "'s bounding box" : ""} ; Mid X / Mid Y = centre of the pads).`,
    "  Parts whose body is not centred on their pads (DPAK, D2PAK, connectors) : check their position in the placement preview.",
    "  Check every polarised part (pin 1) in the placement preview before payment ; parts marked DNP are not fitted. Through-hole parts : hand soldering if the shop offers it, else fitted by us.", "",
    "— En français —", "  Téléverser d'abord le fichier « -gerbers.zip » (carte nue), cocher l'assemblage, puis donner la BOM et la CPL de ce dossier.",
    "  Ce que l'outil ne sait pas : le prix, le stock des pièces LCSC, le nom exact de l'empilage de l'atelier (non nommé sur sa page des capacités) ; son devis et son contrôle DFM font foi.", ""].join("\n");
}

/** The order package. → { files: [{ name, label, bytes|text, mime }], ready, bom, cpl } */
export function jlcPackage(board, lib = {}, opts = {}) {
  const date = opts.date || new Date(0), base = `${board.id || "carte"}-rev${board.revision || "A"}`, pk = fabPackage(board, lib, { date });
  const fab = pk.files.filter((f) => /\.(G[TB][LOSP]|G\d+|GKO|DRL)$/i.test(f.name));                 // copper, masks, silks, paste, outline, drills : what the shop reads
  const gerbers = zip(fab.map((f) => ({ name: f.name, bytes: f.text })), date), bom = jlcBom(board, lib), cpl = jlcCpl(board, lib), ready = orderReady(board, lib);
  /* the BOM and the CPL are read by the shop's importer line by line : the note of the platform would come back as a part without a designator.
     They are left unmarked, and the notes and every Gerber carry it (core/brand.js) */
  const files = [
    { name: `${base}-gerbers.zip`, label: "Carte nue : Gerbers et perçages (à téléverser tel quel)", bytes: gerbers, mime: "application/zip" },
    { name: `${base}-BOM-JLCPCB.csv`, label: "Nomenclature au format de l'atelier", text: csv([["Comment", "Designator", "Footprint", "LCSC Part #", "Manufacturer", "MPN"], ...bom.map((l) => [l.comment, l.refs.join(","), l.footprint, l.lcsc, l.maker, l.mpn])]), mime: "text/csv" },
    { name: `${base}-CPL-JLCPCB.csv`, label: "Placement au format de l'atelier", text: csv([["Designator", "Mid X", "Mid Y", "Layer", "Rotation"], ...cpl.map((c) => [c.ref, `${c.x.toFixed(3)}mm`, `${c.y.toFixed(3)}mm`, c.layer, c.rot])]), mime: "text/csv" },
    { name: `${base}-commande.txt`, label: "Notes de commande", text: stampText(`${base}-commande.txt`, `${orderNotes(board, lib, opts)}\nREADY TO ORDER / PRÊT À COMMANDER\n${ready.items.map((x) => `  [${x.level === "ok" ? "ok" : x.level === "warn" ? "!" : "X"}] ${x.text}`).join("\n")}\n`), mime: "text/plain" },
  ];
  return { files, ready, bom, cpl };
}
/** The package as one archive. */
export const jlcZip = (board, lib = {}, opts = {}) => zip(jlcPackage(board, lib, opts).files.map((f) => ({ name: f.name, bytes: f.bytes || f.text })), opts.date || new Date(0));
