/* DynamiteOrbit.ai — the commercial mechanical parts, to choose (JP, 5 décembre 2026 : « improve commercial part libraries mec… »). Grouped by
   nature, a colour and a pictogram each (the visual rule of the platform) ; each family says its standard and how its dimensions were checked ;
   the size and the length chosen in two menus, the silhouette drawn from the same numbers that build it ; « Ajouter » makes it a purchased part
   of the project, and puts it in the assembly when asked. In the Library (#/library) and in « Ajouter » of the Assembly. Model : cad/mech_parts.js. */

import { el, btn, badge, field, toast, modal, icon, svg } from "../core/dom.js";
import { store } from "../core/store.js";
import { importPart } from "../core/importer.js";
import { MECH_FAMILIES, MECH_GROUPS, MECH_DIMS, sizesOf, mechPart, mechFeatures, mechId, designation } from "../cad/mech_parts.js";
import { STORE_AISLES } from "../cad/mech_parts_store.js";
import { currentMode } from "../core/modes_ui.js";
import { makerHardware } from "../core/modes.js";
import { MAKER_SEEDS } from "../demo/demo_maker.js";

const fr = (x) => String(x).replace(".", ",");
/** The side view of a part, from the features that build it : what is revolved drawn both sides of its axis, a prism or a cylinder as its rectangle, a cut in the colour of the page. */
export function silhouette(fam, size, length, w = 120, h = 120) {
  let feats; try { feats = mechFeatures(fam, size, length).features; } catch (e) { return el("span", { class: "muted small" }, "—"); }
  const shapes = [], box = [Infinity, Infinity, -Infinity, -Infinity], grow = (x, z) => { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], z); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], z); };
  for (const f of feats) {
    const cut = f.mode === "cut";
    if (f.op === "revolve" && f.profile.poly) for (const s of [1, -1]) { const pts = f.profile.poly.map(([r, z]) => [s * r, z]); pts.forEach(([x, z]) => grow(x, z)); shapes.push({ pts, cut }); }
    else if (f.op === "revolve" && f.profile.circle) { const [r, z, d] = f.profile.circle; for (const s of [1, -1]) { const c = [s * r, z]; grow(c[0] - d / 2, z - d / 2); grow(c[0] + d / 2, z + d / 2); shapes.push({ circle: [c[0], z, d / 2], cut }); } }
    else if (f.op === "extrude" && f.plane === "YZ") { const c = ((f.profile.outer || f.profile).circle) || [0, 0, 0], x0 = f.at, x1 = f.at + f.length, z0 = c[1] - c[2] / 2, z1 = c[1] + c[2] / 2; if (!cut) { grow(x0, z0); grow(x1, z1); } shapes.push({ pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], cut }); }      // a loop along X (P-clip)
    else if (f.op === "extrude" && f.plane === "XY" && (f.profile.rect || (f.profile.outer && f.profile.outer.rect))) { const [x0, , w] = f.profile.rect || f.profile.outer.rect, z0 = f.at, z1 = f.at + f.length; grow(x0, z0); grow(x0 + w, z1); shapes.push({ pts: [[x0, z0], [x0 + w, z0], [x0 + w, z1], [x0, z1]], cut: f.mode === "cut" }); }      // a panel (the pegboard) : its edge
    else if (f.op === "extrude" && f.plane === "XY" && f.profile.outer && f.profile.outer.poly) { const xs = f.profile.outer.poly.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = f.at, z1 = f.at + f.length; grow(x0, z0); grow(x1, z1); shapes.push({ pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], cut: false }); }      // a ring seen from its edge (the carabiner)
    else if (f.op === "extrude" && f.plane === "XZ" && f.profile.outer && f.profile.outer.circle) { const [x, z, d] = f.profile.outer.circle; grow(x - d / 2, z - d / 2); grow(x + d / 2, z + d / 2); shapes.push({ circle: [x, z, d / 2], cut: false });      // a ring in the plane of the view (the eye of a screw eye)
      for (const h of f.profile.holes || []) if (h.circle) shapes.push({ circle: [h.circle[0], h.circle[1], h.circle[2] / 2], cut: true }); }
    else if (f.op === "extrude" && f.profile.poly) { const xs = f.profile.poly.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = f.at, z1 = f.at + f.length; grow(x0, z0); grow(x1, z1); shapes.push({ pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], cut }); }
    else if (f.op === "cylinder" && f.axis === "Y") { const [x, , z] = f.at; if (!cut) { grow(x - f.d / 2, z - f.d / 2); grow(x + f.d / 2, z + f.d / 2); } shapes.push({ circle: [x, z, f.d / 2], cut }); }
    else if (f.op === "cylinder") { const r = f.d / 2, [cx0, , cz0] = f.at, along = f.axis === "X", x0 = along ? cx0 : cx0 - r, x1 = along ? cx0 + f.h : cx0 + r, z0 = along ? cz0 - r : cz0, z1 = along ? cz0 + r : cz0 + f.h;
      if (!cut) { grow(x0, z0); grow(x1, z1); } shapes.push({ pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], cut }); }
    else if (f.op === "box") { const [x0, , z0] = f.at || [0, 0, 0], x1 = x0 + f.size[0], z1 = z0 + f.size[2]; if (!cut) { grow(x0, z0); grow(x1, z1); } shapes.push({ pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], cut }); }
  }
  const span = Math.max(box[2] - box[0], box[3] - box[1]) * 1.1 || 1, cx = (box[0] + box[2]) / 2, cz = (box[1] + box[3]) / 2, k = Math.min(w, h) / span, X = (x) => w / 2 + (x - cx) * k, Z = (z) => h / 2 - (z - cz) * k;
  return svg("svg", { viewBox: `0 0 ${w} ${h}`, width: w, height: h, class: "mech-sil", role: "img", "aria-label": `Vue de côté : ${designation(fam, size, length)}` },
    ...shapes.map((s) => (s.circle ? svg("circle", { cx: X(s.circle[0]), cy: Z(s.circle[1]), r: s.circle[2] * k, fill: s.cut ? "var(--bg)" : "var(--mech, #8d949a)", stroke: "var(--ink, #333)", "stroke-width": 0.8 })
      : svg("polygon", { points: s.pts.map(([x, z]) => `${X(x).toFixed(1)},${Z(z).toFixed(1)}`).join(" "), fill: s.cut ? "var(--bg)" : "var(--mech, #8d949a)", stroke: "var(--ink, #333)", "stroke-width": 0.8 }))),
    svg("line", { x1: X(0), y1: 4, x2: X(0), y2: h - 4, stroke: "#e5484d", "stroke-dasharray": "6 3 1 3", "stroke-width": 0.7 }));
}
/** The choices a family gives : its sizes, and the lengths of a size (the inner diameters of an O-ring). */
const extentOf = (F, size) => (F.lengths ? F.lengths(size) : F.ids ? F.ids(size) : []);
/** Opens the form of a family. o : { asm (an assembly to put it in), done(id) } */
export function addMech(fam, o = {}) {
  const F = MECH_FAMILIES[fam], sizes = sizesOf(fam), st = { size: sizes.includes("M3") ? "M3" : sizes[Math.min(2, sizes.length - 1)], length: null, toAsm: !!o.asm };
  const pick = () => { const L = extentOf(F, st.size); if (L.length && !L.includes(st.length)) st.length = L[Math.min(2, L.length - 1)]; if (!L.length) st.length = null; };
  pick();
  const view = el("div", { class: "mech-view" }), info = el("p", { class: "muted small" }), lenSel = el("select", { "aria-label": F.shape === "oring" ? "Diamètre intérieur" : "Longueur", onChange: (e) => { st.length = Number(e.target.value); draw(); } });
  const sizeSel = el("select", { "aria-label": "Taille", onChange: (e) => { st.size = e.target.value; pick(); draw(); } }, sizes.map((s) => el("option", { value: s, selected: s === st.size }, s.replace(/^(\d+(?:\.\d+)?)in$/, "$1 po").replace(/^(\d+(?:\.\d+)?)mm$/, "$1 mm"))));
  function draw() {
    const L = extentOf(F, st.size); lenSel.replaceChildren(...L.map((l) => el("option", { value: l, selected: l === st.length }, fr(l)))); { const box = lenSel.closest(".field, label"); if (box) box.style.display = L.length ? "" : "none"; }
    view.replaceChildren(silhouette(fam, st.size, st.length, 160, 140));
    info.textContent = `${designation(fam, st.size, st.length)} — numéro ${mechId(fam, st.size, st.length)}${store.part(mechId(fam, st.size, st.length)) ? " (déjà dans le projet : la même pièce est reprise)" : ""}.`;
  }
  const asmBox = o.asm ? el("label", { class: "check" }, el("input", { type: "checkbox", checked: st.toAsm, onChange: (e) => { st.toAsm = e.target.checked; } }), `La poser dans ${o.asm} — elle arrive à côté, à mater par sa géométrie (bouton « Mate »)`) : null;
  const m = modal(`${F.label} — ${F.fr}`, [el("div", { class: "mech-form" }, view, el("div", null,
      el("p", null, F.std ? `${F.std}. ` : "Sans norme de cotes. ", el("span", { "data-tip": MECH_DIMS[F.dims].hint }, badge(MECH_DIMS[F.dims].label, MECH_DIMS[F.dims].tone))), el("p", { class: "muted small" }, F.basis),
      el("div", { class: "form-row" }, field("Taille", sizeSel), field(F.shape === "oring" ? "Diamètre intérieur (mm)" : "Longueur (mm)", lenSel)), info, asmBox)),
    el("div", { class: "form-actions" }, btn("Annuler", () => m.close()), btn("Ajouter au projet", () => { const id = create(fam, st, o); if (id) { m.close(); if (o.done) o.done(id); } }, { primary: true, icon: "plus" }))], { wide: true });
  draw();
}
/* the part in the project (the same part number is taken again), and an instance in the assembly when asked */
function create(fam, st, o) {
  const pid = mechId(fam, st.size, st.length);
  if (!store.part(pid)) { const r = importPart(mechPart({ family: fam, size: st.size, length: st.length, id: pid }), { replace: false }); if (r.errors && r.errors.length) { toast(r.errors.join(" "), "error", 7000); return null; } }
  if (st.toAsm && o.asm) store.updateAssembly(o.asm, (x) => { let k = 1, iid; do { iid = `c${k++}`; } while (x.instances.some((i) => i.id === iid)); x.instances.push({ id: iid, part: pid, placement: { t: [0, 0, 0], r: [0, 0, 0] } }); }, `${pid} posée dans ${o.asm}`);
  toast(`${designation(fam, st.size, st.length)} : pièce du commerce ${pid}${st.toAsm && o.asm ? `, posée dans ${o.asm}` : ""}.`, "success", 5000);
  return pid;
}
/** The families the mode shows : every one in the Concepteur (null) ; the Quincaillerie in the Bricoleur (core/modes.js makerHardware). */
export const makerOnly = () => (currentMode() === "maker" ? makerHardware(MECH_FAMILIES, MAKER_SEEDS, STORE_AISLES.flatMap((a) => a.also || [])) : null);
/** The families, by group : one card each — its silhouette, its name in the trade and in French, its standard, how its dimensions were checked.
    o : { asm, done, only } — only : a Set of family keys (the Quincaillerie of the Bricoleur, core/modes.js makerHardware) ; a group left empty is not shown. */
export function mechSection(o = {}) {
  if (o.store) return storeSection(o);
  const keep = (k) => !o.only || o.only.has(k);
  return el("section", { class: "card", "data-mech-library": "", "data-only": o.only ? "maker" : null }, el("h2", null, o.only ? "Quincaillerie du bois " : "Mécanique du commerce ", el("small", { class: "muted" }, o.only ? "clous, vis à bois, inserts, pentures, équerres, taquets, tourillons — puis ce que les exemples demandent" : "vis, écrous, rondelles, inserts, entretoises, goupilles, roulements, joints, circlips, passages, pieds, quincaillerie du bois")),
    el("p", { class: "muted small" }, "Faites par la plateforme d'après les cotes de leur norme : chaque famille dit lesquelles ont été comparées à une page publique (« cotes lues ») et lesquelles restent à vérifier. Le filet n'est pas dessiné. Une vis d'un joint de motif de vis se pose aussi d'un clic, depuis la fiche du joint dans l'Assemblage."),
    ...MECH_GROUPS.map((g) => { const fams = Object.entries(MECH_FAMILIES).filter(([k, F]) => F.group === g.id && keep(k)); return fams.length ? el("section", { class: "lib-group", style: `--dom:${g.color}`, "data-mech-group": g.id },
      el("header", { class: "lib-group-head" }, icon(g.icon), el("b", null, g.label), el("small", null, g.fr), el("span", { class: "lib-count" }, String(fams.length))),
      el("div", { class: "lib-cards" }, fams.map(([k, F]) => { const s = sizesOf(k), size = s.includes("M3") ? "M3" : s[Math.min(2, s.length - 1)], L = extentOf(F, size);
        return el("article", { class: "lib-card", "data-mech": k }, el("div", { class: "lib-shot" }, silhouette(k, size, L[Math.min(2, L.length - 1)], 96, 80)), el("div", { class: "lib-name" }, el("b", null, F.label), el("small", null, F.std || "sans norme")),
          el("p", { class: "lib-use" }, F.fr), el("div", { class: "lib-foot" }, el("span", { "data-tip": MECH_DIMS[F.dims].hint }, badge(MECH_DIMS[F.dims].label, MECH_DIMS[F.dims].tone)), btn("Ajouter", () => addMech(k, o), { small: true, icon: "plus", primary: true }))); }))) : null; }));
}

/** The Magasins of the Bricoleur (JP, 10 décembre 2026 ; cad/mech_parts_store.js) : two aisles named by the kind of trade — never a store —,
    each with its colour and pictogram, the families of its group and those it shows too (`also`). No link, no price : the designation is the
    words to look for. o : { asm, done } */
function storeSection(o) {
  return el("section", { class: "card", "data-mech-library": "", "data-stores": "" }, el("h2", null, "Magasins ", el("small", { class: "muted" }, "atelier, garage, loisirs et maison — ce qu'on achète en quincaillerie ou en ligne pour monter un projet chez soi")),
    el("p", { class: "muted small" }, "Faits par la plateforme d'après des cotes d'usage, dites telles : aucune marque, aucun magasin, aucun lien, aucun prix. La désignation de la pièce donne les mots à chercher ; un prix est celui que vous tapez dans la liste d'achat, qui range chaque article par rayon. Rien ici ne se branche sur le 120 V, ne transmet un mouvement ni ne porte une personne."),
    ...STORE_AISLES.map((g) => { const fams = Object.entries(MECH_FAMILIES).filter(([k, F]) => F.group === g.id || (g.also || []).includes(k));
      return el("section", { class: "lib-group", style: `--dom:${g.color}`, "data-mech-group": g.id, "data-aisle": g.id },
        el("header", { class: "lib-group-head" }, icon(g.icon), el("b", null, g.fr), el("small", null, g.label), el("span", { class: "lib-count" }, String(fams.length))),
        el("p", { class: "muted small" }, g.say),
        el("div", { class: "lib-cards" }, fams.map(([k, F]) => card(k, F, o)))); }));
}
/* the card of a family : its silhouette, its name in French then in the trade, how its dimensions were checked, « Ajouter » */
function card(k, F, o) {
  const s = sizesOf(k), size = s.includes("M3") ? "M3" : s[Math.min(2, s.length - 1)], L = extentOf(F, size);
  return el("article", { class: "lib-card", "data-mech": k }, el("div", { class: "lib-shot" }, silhouette(k, size, L[Math.min(2, L.length - 1)], 96, 80)), el("div", { class: "lib-name" }, el("b", null, F.fr), el("small", null, F.label)),
    el("p", { class: "lib-use" }, F.std ? F.std : "sans norme"), el("div", { class: "lib-foot" }, el("span", { "data-tip": MECH_DIMS[F.dims].hint }, badge(MECH_DIMS[F.dims].label, MECH_DIMS[F.dims].tone)), btn("Ajouter", () => addMech(k, o), { small: true, icon: "plus", primary: true })));
}
