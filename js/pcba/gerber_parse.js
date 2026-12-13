/* DynamiteOrbit.ai — PCBA: a general reader of Gerber files (RS-274X with X2 / X3 attributes) — the ones another tool wrote, for « Importer
   une carte ». From « The Gerber Layer Format Specification », revision 2026.05 (Ucamco, read on 5 décembre 2026 : apertures, macros and
   their arithmetic, plot modes and arcs, regions, polarity and transformations, step and repeat, attributes, component layers). The small
   reader of pcba/gerber_read.js stays the one that checks the files THIS platform writes.

   → { units, attrs (TF), objects, notes } ; every object in millimetres, Y up as in the file :
     { t: "flash", at, ap: { shape, w, h, rot, approx }, dark, fn (.AperFunction), o (object attributes : N, P, C, CRot…) }
     { t: "draw", pts, w, round, dark, fn, o }          a line or an arc (in chords), drawn with a circle (round) or another aperture
     { t: "region", pts, dark, fn, o }                  a filled contour (arcs in chords)
   Pure : no DOM. A deprecated or unknown construction is said in `notes`, never guessed. */

import { arcChords } from "./kicad_pcb.js";

/* ---------- macro arithmetic : + - x / ( ), $n ---------- */
function evalExpr(src, vars) {
  const s = String(src).replace(/\s+/g, ""); let i = 0;
  const num = () => { const m = /^(?:\d+\.?\d*|\.\d+)/.exec(s.slice(i)); if (!m) throw new Error(`expression « ${s} »`); i += m[0].length; return +m[0]; };
  const atom = () => {
    if (s[i] === "+") { i++; return atom(); } if (s[i] === "-") { i++; return -atom(); }
    if (s[i] === "(") { i++; const v = sum(); if (s[i] !== ")") throw new Error(`parenthèse dans « ${s} »`); i++; return v; }
    if (s[i] === "$") { i++; const m = /^\d+/.exec(s.slice(i)); i += m[0].length; return vars[+m[0]] || 0; }
    return num();
  };
  const prod = () => { let v = atom(); while (s[i] === "x" || s[i] === "X" || s[i] === "/") { const op = s[i++]; const w = atom(); v = op === "/" ? v / w : v * w; } return v; };
  const sum = () => { let v = prod(); while (s[i] === "+" || s[i] === "-") { const op = s[i++]; const w = prod(); v = op === "+" ? v + w : v - w; } return v; };
  const v = sum(); if (i !== s.length) throw new Error(`expression « ${s} »`); return v;
}
const rotP = (p, deg) => { const t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
/** The points of the exposure-on primitives of a macro called with its parameters (macro units) → { pts, kinds, holes } */
function macroShape(body, params) {
  const vars = []; params.forEach((v, k) => { vars[k + 1] = v; });
  const pts = [], kinds = new Set(); let holes = 0;
  for (const st of body) {
    const t = st.trim(); if (!t || t.startsWith("0")) { if (/^0(\s|,|$)/.test(t) || t === "0") continue; }
    const def = /^\$(\d+)\s*=\s*(.+)$/.exec(t); if (def) { vars[+def[1]] = evalExpr(def[2], vars); continue; }
    const a = t.split(",").map((x) => evalExpr(x, vars)), code = a[0];
    if (code === 0) continue;
    const on = code === 7 ? true : a[1] >= 1; if (!on) { holes++; continue; }
    kinds.add(code);
    if (code === 1) { const r = a[2] / 2, c = rotP([a[3], a[4]], a[5] || 0); for (let k = 0; k < 16; k++) pts.push([c[0] + r * Math.cos((k * Math.PI) / 8), c[1] + r * Math.sin((k * Math.PI) / 8)]); }
    else if (code === 20 || code === 2) { const w = a[2] / 2, s0 = [a[3], a[4]], e = [a[5], a[6]], d = Math.hypot(e[0] - s0[0], e[1] - s0[1]) || 1, n = [-(e[1] - s0[1]) / d * w, (e[0] - s0[0]) / d * w]; for (const p of [[s0[0] + n[0], s0[1] + n[1]], [e[0] + n[0], e[1] + n[1]], [e[0] - n[0], e[1] - n[1]], [s0[0] - n[0], s0[1] - n[1]]]) pts.push(rotP(p, a[7] || 0)); }
    else if (code === 21) { const w = a[2] / 2, h = a[3] / 2; for (const p of [[-w, -h], [w, -h], [w, h], [-w, h]]) pts.push(rotP([p[0] + a[4], p[1] + a[5]], a[6] || 0)); }
    else if (code === 4) { const n = a[2]; for (let k = 0; k <= n; k++) pts.push(rotP([a[3 + 2 * k], a[4 + 2 * k]], a[5 + 2 * n] || 0)); }
    else if (code === 5) { const n = a[2], r = a[5] / 2, c = rotP([a[3], a[4]], a[6] || 0); for (let k = 0; k < n; k++) pts.push([c[0] + r * Math.cos((2 * Math.PI * k) / n), c[1] + r * Math.sin((2 * Math.PI * k) / n)]); }
    else if (code === 7) { const r = a[3] / 2, c = rotP([a[1], a[2]], a[6] || 0); for (let k = 0; k < 16; k++) pts.push([c[0] + r * Math.cos((k * Math.PI) / 8), c[1] + r * Math.sin((k * Math.PI) / 8)]); }
  }
  return { pts, kinds, holes };
}
/** An aperture as a pad : a circle, a rectangle, an obround — or, for a polygon or a macro, what holds it (approx says so). */
function apertureShape(kind, params, macros) {
  if (kind === "C") return { shape: "round", w: params[0], h: params[0] };
  if (kind === "R") return { shape: "rect", w: params[0], h: params[1] };
  if (kind === "O") return { shape: Math.abs(params[0] - params[1]) < 1e-9 ? "round" : "oval", w: params[0], h: params[1] };
  if (kind === "P") return { shape: "round", w: params[0], h: params[0], approx: "polygone régulier décrit par son cercle" };
  const body = macros.get(kind); if (!body) return null;
  const { pts, kinds, holes } = macroShape(body, params); if (!pts.length) return null;
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const simple = kinds.size === 1 && (kinds.has(21) || kinds.has(4)) && !holes && pts.length <= 5 && pts.every((p) => (Math.abs(p[0] - x0) < 1e-6 || Math.abs(p[0] - x1) < 1e-6) && (Math.abs(p[1] - y0) < 1e-6 || Math.abs(p[1] - y1) < 1e-6));
  return { shape: kinds.size === 1 && kinds.has(1) ? "round" : "rect", w: x1 - x0, h: y1 - y0, off: [(x0 + x1) / 2, (y0 + y1) / 2], approx: simple || (kinds.size === 1 && kinds.has(1)) ? undefined : "macro décrite par le rectangle qui l'englobe" };
}

/** Attribute « .N,GND » / « .P,R1,1,VDD » → [name, [values]]. */
const attr = (s) => { const [k, ...v] = String(s).split(","); return [k.replace(/^\./, ""), v]; };

/** The text of a Gerber file → { units, attrs, objects, notes }. */
export function parseGerber(text) {
  const out = { units: null, attrs: {}, objects: [], notes: [] }, macros = new Map(), aps = new Map(), note = (t) => { if (!out.notes.includes(t)) out.notes.push(t); };
  let fs = null, k = 1, ap = null, pos = [0, 0], mode = "G01", quad = "multi", dark = true, region = null, contour = null, apAttrs = {}, obj = {}, rot = 0, scale = 1, mirror = "N", sr = null, lastMacro = null, last = null;
  const sink = () => (sr ? sr.objs : out.objects);
  const coord = (s, dec) => { if (s === undefined) return undefined; const neg = s[0] === "-", digits = s.replace(/^[+-]/, ""); let v; if (fs.zeros === "T") { const tot = fs.int + fs.dec; v = +digits.padEnd(tot, "0") / 10 ** fs.dec; } else v = +digits / 10 ** dec; return (neg ? -v : v) * k; };
  const words = String(text).replace(/\r/g, "").split(/(%[^%]*%|[^%*]*\*)/).map((w) => w.trim()).filter(Boolean);
  for (const w of words) {
    if (w.startsWith("%")) {
      for (const c of w.slice(1, -1).split("*").map((x) => x.trim()).filter(Boolean)) ext(c);
      continue;
    }
    std(w.replace(/\*$/, "").replace(/\s+/g, ""));
  }
  if (out.units === null) note("Unités absentes : millimètres supposés.");
  for (const o of out.objects) if (o.t === "draw") delete o.ap;
  return out;
  /* ---------- extended commands ---------- */
  function ext(c) {
    let m;
    if ((m = /^FS([LT]?)([AI])X(\d)(\d)Y(\d)(\d)$/.exec(c))) { fs = { zeros: m[1] || "L", int: +m[3], dec: +m[4] }; if (m[2] === "I") note("Coordonnées incrémentales (format ancien) : lues comme absolues — à vérifier."); if (m[1] === "T") note("Zéros de fin omis (format ancien) : lus d'après le format déclaré."); return; }
    if (c === "MOMM") { out.units = "mm"; k = 1; return; } if (c === "MOIN") { out.units = "inch"; k = 25.4; return; }
    if (c.startsWith("AM")) { const [name, ...body] = c.slice(2).split(/\n|(?<=\*)/); macros.set(name.trim(), lastMacro = body); return; }
    if ((m = /^ADD(\d+)([A-Za-z_.$][\w.$-]*)(?:,(.*))?$/.exec(c))) {
      const params = m[3] ? m[3].split("X").map(Number) : [], s = apertureShape(m[2], m[2].length === 1 ? params.map((v) => v * k) : params, macros);
      const shape = s && m[2].length > 1 ? { ...s, w: s.w * k, h: s.h * k, off: s.off ? [s.off[0] * k, s.off[1] * k] : undefined } : s;
      if (!shape) note(`Ouverture D${m[1]} « ${m[2]} » inconnue : ce qu'elle trace est laissé de côté.`); else if (shape.approx) note(`Ouverture ${m[2]} : ${shape.approx}.`);
      aps.set(+m[1], shape ? { ...shape, fn: apAttrs.AperFunction ? apAttrs.AperFunction.join(",") : "" } : null); return;
    }
    if ((m = /^TF(.+)$/.exec(c))) { const [n, v] = attr(m[1]); out.attrs[n] = v.join(","); return; }
    if ((m = /^TA(.+)$/.exec(c))) { const [n, v] = attr(m[1]); apAttrs[n] = v; return; }
    if ((m = /^TO(.+)$/.exec(c))) { const [n, v] = attr(m[1]); obj[n] = v; return; }
    if ((m = /^TD(.*)$/.exec(c))) { const n = m[1].replace(/^\./, ""); if (!n) { apAttrs = {}; obj = {}; } else { delete apAttrs[n]; delete obj[n]; } return; }
    if (c === "LPD") { dark = true; return; } if (c === "LPC") { dark = false; return; }
    if ((m = /^LR(-?[\d.]+)$/.exec(c))) { rot = +m[1]; return; } if ((m = /^LS([\d.]+)$/.exec(c))) { scale = +m[1]; return; } if ((m = /^LM(N|X|Y|XY)$/.exec(c))) { mirror = m[1]; return; }
    if ((m = /^SRX(\d+)Y(\d+)I([\d.]+)J([\d.]+)$/.exec(c))) { if (sr) closeSR(); sr = { nx: +m[1], ny: +m[2], i: +m[3] * k, j: +m[4] * k, objs: [] }; return; }
    if (c === "SR") { if (sr) closeSR(); return; }
    if (/^AB/.test(c)) { note("Ouvertures en bloc (AB) : non lues — ce qu'elles tracent est laissé de côté."); return; }
    if (/^(IP|IN|IR|MI|OF|SF|AS|LN|IJ|IO|KO)/.test(c)) { note(`Commande ancienne « ${c.slice(0, 2)} » : ignorée.`); return; }
    if (/^AM/.test(c)) return;
    if (lastMacro && !/^[A-Z]{2}/.test(c)) { lastMacro.push(c); return; }      // a macro body split over several words
    note(`Commande « ${c.slice(0, 12)} » non lue.`);
  }
  /* ---------- standard commands ---------- */
  function std(c) {
    lastMacro = null;
    if (!c) return;
    if (/^G0?4/.test(c)) { const m = /^G0?4\s*#@!\s*T([FAOD])(.*)$/.exec(c.replace(/\*$/, "")); if (m) ext(`T${m[1]}${m[2].trim()}`); return; }      // X2 written as a comment (older tools)
    if (c === "M02" || c === "M00" || c === "M01") { if (sr) closeSR(); return; }
    let m;
    if ((m = /^G0?([123])(.*)$/.exec(c)) && !/^G0?[123]\d/.test(c)) { mode = `G0${m[1]}`; c = m[2]; if (!c) return; }
    if (c === "G75") { quad = "multi"; return; } if (c === "G74") { quad = "single"; note("Arcs en un seul quadrant (G74, retiré de la spécification) : lus en supposant le sens le plus court."); return; }
    if (c === "G36") { region = []; contour = null; return; }
    if (c === "G37") { if (contour && contour.length > 2) region.push(contour); for (const p of region || []) sink().push({ t: "region", pts: p, dark, fn: "", o: { ...obj } }); region = null; contour = null; return; }
    if (/^G(54|55|70|71|90|91)/.test(c)) { if (/^G7[01]/.test(c)) { k = c.startsWith("G70") ? 25.4 : 1; out.units = k === 1 ? "mm" : "inch"; } c = c.replace(/^G\d\d/, ""); if (!c) return; }
    if ((m = /^D(\d+)$/.exec(c)) && +m[1] >= 10) { ap = aps.get(+m[1]) ?? null; return; }
    if ((m = /^(?:X([+-]?\d+))?(?:Y([+-]?\d+))?(?:I([+-]?\d+))?(?:J([+-]?\d+))?D0?([123])$/.exec(c))) {
      if (!fs) { note("Coordonnée avant le format (FS) : fichier abîmé."); return; }
      const p = [m[1] !== undefined ? coord(m[1], fs.dec) : pos[0], m[2] !== undefined ? coord(m[2], fs.dec) : pos[1]], op = +m[5];
      if (op === 2) { if (region) { if (contour && contour.length > 2) region.push(contour); contour = [p]; } pos = p; return; }
      if (op === 1) {
        let pts = [pos, p];
        if (mode !== "G01") { const i = m[3] !== undefined ? coord(m[3], fs.dec) : 0, j = m[4] !== undefined ? coord(m[4], fs.dec) : 0; pts = arc(pos, p, i, j, mode === "G02"); }
        if (region) { if (!contour) contour = [pos]; contour.push(...pts.slice(1)); }
        else if (ap) {      /* a draw that goes on from where the last one ended, with the same aperture and attributes : the same polyline */
          const L = sink()[sink().length - 1], same = L && L === last && L.t === "draw" && L.dark === dark && L.ap === ap && JSON.stringify(L.o) === JSON.stringify(obj) && Math.hypot(L.pts[L.pts.length - 1][0] - pos[0], L.pts[L.pts.length - 1][1] - pos[1]) < 1e-9;
          if (same) L.pts.push(...pts.slice(1)); else { last = { t: "draw", pts, w: ap.w * scale, round: ap.shape === "round", dark, fn: ap.fn, o: { ...obj }, ap }; sink().push(last); }
        }
        pos = p; return;
      }
      if (op === 3) {
        if (region) { note("Flash dans une région : ignoré."); return; }
        if (ap) { const off = ap.off ? rotP(ap.off, rot) : [0, 0]; sink().push({ t: "flash", at: [p[0] + off[0], p[1] + off[1]], ap: { shape: ap.shape, w: ap.w * scale, h: ap.h * scale, rot: mirror === "N" ? rot : -rot, approx: ap.approx }, dark, fn: ap.fn, o: { ...obj } }); }
        pos = p; return;
      }
    }
    if (/^M\d+$/.test(c)) return;
    if ((m = /^(?:X([+-]?\d+))?(?:Y([+-]?\d+))?(?:I([+-]?\d+))?(?:J([+-]?\d+))?$/.exec(c)) && (m[1] || m[2])) { note("Coordonnées sans opération (D01 implicite, format ancien) : lues comme un tracé."); return std(`${c}D01`); }
    note(`Instruction « ${c.slice(0, 16)} » non lue.`);
  }
  /* an arc from s to e, centre s + (i, j), clockwise or not ; single quadrant : the signs of i, j are chosen for the short way */
  function arc(s, e, i, j, cw) {
    let c = [s[0] + i, s[1] + j];
    if (quad === "single") { let best = null; for (const [a, b] of [[i, j], [-i, j], [i, -j], [-i, -j]]) { const q = [s[0] + a, s[1] + b], d = Math.abs(Math.hypot(e[0] - q[0], e[1] - q[1]) - Math.hypot(a, b)); if (!best || d < best.d) best = { q, d }; } c = best.q; }
    const r = Math.hypot(s[0] - c[0], s[1] - c[1]), a0 = Math.atan2(s[1] - c[1], s[0] - c[0]); let sw = Math.atan2(e[1] - c[1], e[0] - c[0]) - a0;
    if (cw) { while (sw >= -1e-12) sw -= 2 * Math.PI; } else { while (sw <= 1e-12) sw += 2 * Math.PI; }
    if (quad === "single" && Math.abs(sw) > Math.PI / 2 + 1e-6) sw = sw > 0 ? sw - 2 * Math.PI : sw + 2 * Math.PI;
    const mid = [c[0] + r * Math.cos(a0 + sw / 2), c[1] + r * Math.sin(a0 + sw / 2)];
    if (Math.hypot(s[0] - e[0], s[1] - e[1]) < 1e-9) { const q = [c[0] + r * Math.cos(a0 + sw * 0.999), c[1] + r * Math.sin(a0 + sw * 0.999)]; return [...arcChords(s, mid, q, 0.005), e]; }
    return arcChords(s, mid, e, 0.005);
  }
  function closeSR() {
    const { nx, ny, i, j, objs } = sr; sr = null;
    const mv = (o, dx, dy) => (o.t === "flash" ? { ...o, at: [o.at[0] + dx, o.at[1] + dy] } : { ...o, pts: o.pts.map((p) => [p[0] + dx, p[1] + dy]) });
    for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) for (const o of objs) out.objects.push(mv(o, a * i, b * j));
    if (nx * ny > 1) note(`Répétition (SR ${nx} × ${ny}) : objets recopiés — un panneau se lit comme plusieurs cartes, à vérifier.`);
  }
}
