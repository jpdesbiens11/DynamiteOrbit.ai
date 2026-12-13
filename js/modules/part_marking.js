/* DynamiteOrbit.ai — Pièces › Marquage : the markings of a part — its logo in its colours, a legend, pictograms, a front panel printed on its reverse
   with clear windows over LEDs (core/marking.js). A finish of the product : it goes on the drawing. Laid by a right click on a flat face of the part
   in the view (« Poser … ici »), set in its group of the left panel : how it is made, its size, its turn, its words, its colours, its windows.
   Every change one undoable step. */

import { el, btn, field, toast, onOff, icon } from "../core/dom.js";
import { store } from "../core/store.js";
import { go } from "../core/app.js";
import { validateSpec } from "../cad/build.js";
import { surfaceAt, moveLabel } from "../core/labels.js";
import { MARK_PROCESSES, MARK_ICONS, WINDOW_TINTS, blankMarking, brandMarking, ledOverlay, nextMarkId, tidyMarking, markingChecks, overlayPart, overlaySeat } from "../core/marking.js";

const fr = (x) => String(Math.round(x * 100) / 100).replace(".", ",");
/** « En faire une pièce » : the overlay as a part of its own AND, on the part that carries the marking, the face that receives it at the place of
    the marking (overlaySeat) — one step : mated by its key in an assembly, the overlay lands where its marking is, turned as it. */
function makeOverlay(id, m) {
  const o = overlayPart(m, store.nextPartId()), v = validateSpec(o); if (v.errors.length) { toast(v.errors.join(" "), "error"); return; }
  let seat = null;
  store.commit(`${id} : la façade ${m.id}, une pièce à part (${o.id})`, (p) => { p.parts.push(o); const host = p.parts.find((x) => x.id === id); seat = host ? overlaySeat(m, host) : null; if (!seat) return;
    const L = host.interfaces || (host.interfaces = []), old = L.find((i) => i.key === seat.key); if (old) Object.assign(old, { ...seat, id: old.id }); else L.push(seat); }, { part: o.id });
  toast(`${o.id} : la façade, une pièce du commerce à part (film, couches, fenêtres)${seat ? ` ; ${id} porte la face qui la reçoit (clé ${seat.key}) — dans un assemblage, elle tombe sur son marquage` : " ; le marquage n'est pas posé à plat sur une face d'équerre : à placer à la main"}.`, "success", 6000);
  go(`#/parts/${encodeURIComponent(o.id)}`);
}
/** One step that changes the markings of a part. */
const change = (id, label, fn) => store.updatePart(id, (x) => { const L = (x.marking || []).map((m, k) => tidyMarking(m, k)); fn(L); x.marking = L; if (!L.length) delete x.marking; }, `${id} : ${label}`);
/** Where a point picked in the view sits on the part : a flat face only (a marking is laid flat). → { p, n } or null */
export function markWhere(hit) {
  if (!hit || !hit.normal) return null; const s = surfaceAt({ local: hit.local || hit.point, normal: hit.normal, face: hit.face });
  return s.n && !s.tangent ? { p: s.p, n: s.n } : null;
}
/** The right click on a face : lay a marking there, or move the chosen one there. */
export function markingMenu(id, hit, chosen) {
  const on = markWhere(hit); if (!on) return [];
  const add = (make, what) => ({ label: `Poser ${what} ici`, icon: "edit", run: () => change(id, `${what} posé`, (L) => { const m = make(nextMarkId(L)); m.on = on; L.push(m); }) });
  const out = [add((k) => brandMarking(k), "le logo"), add((k) => ledOverlay(k), "une façade des témoins"), add((k) => ({ ...blankMarking(k), name: "Légende", art: { type: "text", text: "TEXTE", sub: "", ink: "#26323f", paper: "none", shape: "rect" } }), "un texte")];
  if (chosen) out.push({ label: `Déplacer ${chosen} ici`, icon: "mate", run: () => change(id, `${chosen} déplacé`, (L) => { const m = L.find((q) => q.id === chosen); if (m) m.on = on; }) });
  return out;
}
/** The group of the left panel. o : { spec, id, chosen, choose (mid) } */
export function markingSection(o) {
  const { spec, id } = o, L = (spec.marking || []).map((m, k) => tidyMarking(m, k)), G = markingChecks(spec);
  const sec = el("div", { class: "side-section", "data-marking": "", "data-fold-note": String(L.length) }, el("h3", null, el("span", { class: "grow" }, `Marquage (${L.length})`)));
  if (!L.length) sec.append(el("p", { class: "muted small" }, "Le logo, une légende, une façade imprimée au verso avec ses fenêtres : clic droit sur une face plane de la pièce, « Poser … ici ». C'est une finition du produit : elle va sur le dessin."));
  for (const m of L) {
    const P = MARK_PROCESSES[m.process], set = (label, fn) => change(id, `${m.id} : ${label}`, (X) => { const q = X.find((x) => x.id === m.id); if (q) fn(q); });
    const num = (label, v, f, step = 0.5) => field(label, el("input", { type: "number", step, value: v, onChange: (e) => { const n = Number(e.target.value); if (Number.isFinite(n)) set(label, (q) => f(q, n)); } }));
    const card = el("div", { class: "mk-card" + (o.chosen === m.id ? " on" : ""), "data-mark": m.id, style: { borderLeft: `4px solid ${P.color}` } },
      el("div", { class: "hr-line" }, onOff(!m.off, (v) => set(v ? "On" : "Off", (q) => { q.off = !v; }), m.id), el("b", { style: { cursor: "pointer" }, onClick: () => o.choose && o.choose(m.id) }, m.id),
        el("input", { type: "text", value: m.name, "aria-label": `Nom de ${m.id}`, onChange: (e) => set("nom", (q) => { q.name = e.target.value; }) }), m.on ? el("small", { class: "muted" }, "posé") : el("small", { class: "form-error" }, "à poser")),
      field("Comment il se fait", el("select", { "aria-label": `Procédé de ${m.id}`, onChange: (e) => set("procédé", (q) => { q.process = e.target.value; }) }, Object.entries(MARK_PROCESSES).map(([k, v]) => el("option", { value: k, selected: k === m.process, title: v.text }, `${v.label} (${v.fr.toLowerCase()})`))), P.text),
      el("div", { class: "form-row tight" }, num("Largeur (mm)", m.w, (q, n) => { if (n > 0) q.w = n; }), num("Hauteur (mm)", m.h, (q, n) => { if (n > 0) q.h = n; }), num("Rotation (°)", m.turn, (q, n) => { q.turn = n; }, 5)),
      el("div", { class: "form-row tight" }, field("Motif", el("select", { onChange: (e) => set("motif", (q) => { q.art.type = e.target.value; }) }, [["logo", "Marque DynamiteOrbit.ai, en couleurs"], ["text", "Texte"]].map(([k, l]) => el("option", { value: k, selected: k === m.art.type }, l)))),
        field("Texte", el("input", { type: "text", value: m.art.text || "", onChange: (e) => set("texte", (q) => { q.art.text = e.target.value; }) }))),
      el("div", { class: "form-row tight" }, field("Encre", el("input", { type: "color", value: m.art.ink || "#26323f", onChange: (e) => set("encre", (q) => { q.art.ink = e.target.value; }) })),
        field("Fond", el("select", { onChange: (e) => set("fond", (q) => { q.art.paper = e.target.value; }) }, [["none", "Aucun (la pièce)"], ["#ffffff", "Blanc"], ["#26323f", "Encre sombre"], ["#ffd23f", "Jaune de la marque"]].map(([k, l]) => el("option", { value: k, selected: k === m.art.paper }, l))))),
      el("div", { class: "mk-list" }, el("small", { class: "muted" }, `Légendes : ${m.legends.map((g) => g.text).join(", ") || "aucune"} · pictogrammes : ${m.icons.map((g) => (MARK_ICONS[g.kind] || {}).fr).join(", ") || "aucun"} · fenêtres : ${m.windows.map((g) => `${g.id} ${(WINDOW_TINTS[g.tint] || {}).fr.toLowerCase()}`).join(", ") || "aucune"}`)),
      el("div", { class: "form-actions", style: { justifyContent: "flex-start", flexWrap: "wrap" } },
        btn("Légende", () => set("légende ajoutée", (q) => { q.legends.push({ x: 0, y: -q.h / 4, text: "LEGEND", size: Math.max(P.minText, 2), ink: q.art.ink }); }), { small: true, icon: "plus", tip: "Un mot sous le marquage : ON, OFF, ERROR…" }),
        el("select", { "aria-label": `Pictogramme pour ${m.id}`, onChange: (e) => { if (e.target.value) set("pictogramme ajouté", (q) => { q.icons.push({ x: -q.w / 2 + 5, y: 0, kind: e.target.value, size: Math.min(6, q.h * 0.6), ink: q.art.ink }); }); } }, el("option", { value: "" }, "+ pictogramme"), Object.entries(MARK_ICONS).map(([k, v]) => el("option", { value: k }, `${v.label} (${v.fr.toLowerCase()})`))),
        P.windows ? btn("Fenêtre", () => set("fenêtre ajoutée", (q) => { q.windows.push({ id: `W${q.windows.length + 1}`, x: 0, y: 0, w: 4, h: 4, r: 2, tint: "clear" }); }), { small: true, icon: "plus", tip: "Une zone claire du film : on voit la DEL dessous" }) : null,
        ...[[-1, 0, "←"], [1, 0, "→"], [0, 1, "↑"], [0, -1, "↓"]].map(([dx, dy, a]) => btn(a, () => set("déplacé", (q) => { if (q.on) moveLabel(q, dx, dy); }), { small: true, tip: "Glisser de 1 mm sur sa face" })),
        m.process === "overlay" ? btn("En faire une pièce", () => makeOverlay(id, m), { small: true, icon: "part", cls: "overlay-part", tip: "La façade comme pièce achetée : un film de polycarbonate, ses couches d'impression et ses fenêtres dans ses notes — et, sur cette pièce, la face qui la reçoit, à la place du marquage : dans un assemblage, elle s'y accouple" }) : null,
        btn("", () => change(id, `${m.id} retiré`, (X) => { const k = X.findIndex((q) => q.id === m.id); if (k >= 0) X.splice(k, 1); }), { small: true, icon: "trash", danger: true, tip: `Retirer ${m.id}` })));
    sec.append(card);
  }
  for (const g of G) sec.append(el("p", { class: g.level === "error" ? "form-error" : "atelier-hint warn", style: { fontSize: ".8rem" } }, icon(g.level === "error" ? "warning" : "info"), " ", g.text));
  return sec;
}
