/* DynamiteOrbit.ai — the FINISH of a wood part (JP, 12 décembre 2026 : « faire le décompte des matériaux dans l'outil et faire une analyse de
   prix » — step 1 : a finish the tool can count). spec.woodFinish = { kind, color, coats, faces } : kind among paint · stain · clear · oil (the
   trade's words in English, their French for the glossary), a colour by its NAME (« noir », « crème » — never a brand, never a reference of a
   maker), the number of coats, the faces finished (all · show · top). The area is READ on the part built (the kernel's surface area) for all its
   faces ; « show » and « top » are read on its envelope. Coverage per coat, waste and the containers sold are USAGE, said as such : the label of
   the can prevails. spec.finish (free text) stays read when there is no structured finish. Pure : no page, no import of a screen. */

const r2 = (x) => Math.round(x * 100) / 100;

/** The kinds of finish, as the trade says them (label) with their French (fr). coverage : m² per litre for ONE coat, usage (the can prevails) ;
    coats : the usual number ; containers : the sizes sold, mL (usage) ; primer : a coat of primer under it on bare wood (counted apart). */
export const WOOD_FINISHES = {
  paint: { label: "Paint (latex or acrylic)", fr: "Peinture", icon: "palette", color: "#2563eb", coverage: 9, coats: 2, containers: [236, 946, 3780], primer: { label: "Primer", fr: "Apprêt", coverage: 9, containers: [236, 946, 3780] },
    say: "Couvre le bois et son fil ; un apprêt d'abord sur le bois nu (compté à part)." },
  stain: { label: "Stain", fr: "Teinture", icon: "flow", color: "#9a3412", coverage: 10, coats: 1, containers: [236, 473, 946],
    say: "Colore le bois en laissant voir son fil ; elle ne le protège pas : un vernis par-dessus (une finition à part)." },
  clear: { label: "Clear coat (varnish, polyurethane)", fr: "Vernis (polyuréthane)", icon: "layers", color: "#0f766e", coverage: 11, coats: 3, containers: [236, 473, 946, 3780],
    say: "Un film transparent qui protège : égrener au papier fin entre deux couches." },
  oil: { label: "Oil finish (penetrating oil)", fr: "Huile", icon: "leaf", color: "#a16207", coverage: 12, coats: 2, containers: [236, 473, 946],
    say: "Pénètre le bois sans faire de film ; l'excédent s'essuie. Les chiffons imbibés d'huile siccative peuvent s'enflammer seuls : les étaler à plat pour sécher, ou les tremper dans l'eau (d'usage, l'étiquette fait foi)." },
};
export const FINISH_KINDS = Object.keys(WOOD_FINISHES);
/** The faces finished : all of them, the face seen and its edges, the top face only. */
export const FINISH_FACES = { all: { fr: "toutes les faces", en: "all faces" }, show: { fr: "la face vue et ses chants", en: "show face and edges" }, top: { fr: "la grande face seule", en: "top face only" } };
/** Waste of a brush or a roller (usage). */
export const FINISH_WASTE = 0.1;
export const FINISH_BASIS = "Rendement par couche, perte de 10 % et contenants vendus : d'usage, non lus ; l'étiquette du contenant fait foi. La surface « toutes les faces » est celle de la pièce construite ; « la face vue » et « la grande face » sont lues sur son enveloppe.";
/* a few colour names in English, for the drawings (the rest goes through the project's English : core/drawing_words.js) */
const COLOR_EN = { noir: "black", blanc: "white", "crème": "cream", creme: "cream", gris: "grey", "gris pâle": "light grey", "gris foncé": "dark grey", naturel: "natural", incolore: "clear",
  rouge: "red", bleu: "blue", vert: "green", jaune: "yellow", brun: "brown", "brun foncé": "dark brown", "bleu marine": "navy blue", beige: "beige", orange: "orange" };
export const colorEn = (c) => COLOR_EN[String(c || "").trim().toLowerCase()] || null;

/* one layer, tidied, or null */
const tidyLayer = (f) => { const K = f && WOOD_FINISHES[f.kind]; if (!K) return null;
  return { kind: f.kind, color: String(f.color || "").trim(), coats: Math.max(1, Math.min(6, Math.round(Number(f.coats) || K.coats))), faces: FINISH_FACES[f.faces] ? f.faces : "all" }; };
/** The layers of the finish of a part, first applied first : spec.woodFinish is one layer (an object, as before) or a list (a paint then a clear coat,
    a stain then a varnish). → [{ kind, color, coats, faces }] */
export const finishLayers = (spec) => { const f = spec && spec.woodFinish; return (Array.isArray(f) ? f : f ? [f] : []).map(tidyLayer).filter(Boolean); };
/** The structured finish of a part — its first layer —, tidied, or null : { kind, color, coats, faces }. */
export const woodFinishOf = (spec) => finishLayers(spec)[0] || null;
/** Write layers back : one layer stays an object (an old file reads the same), several a list, none deletes. */
export const finishValue = (layers) => (layers.length > 1 ? layers : layers.length ? layers[0] : null);
/** A new finish of a kind, with its usual coats. */
export const blankFinish = (kind = "paint") => ({ kind, color: kind === "clear" ? "incolore" : kind === "oil" ? "naturel" : "", coats: WOOD_FINISHES[kind].coats, faces: "all" });

/* one layer in words : French, or English for a drawing ; the primer under a paint laid first */
const layerFr = (f, i) => { const K = WOOD_FINISHES[f.kind]; return `${K.fr}${f.color ? ` ${f.color}` : ""}, ${f.coats} couche${f.coats > 1 ? "s" : ""}, ${FINISH_FACES[f.faces].fr}${K.primer && i === 0 ? ", sur un apprêt" : ""}`; };
/** The finish of a part in French words (the routing, the notice, the lists), every layer in order, or the free text spec.finish, or "". */
export function finishText(spec) {
  const L = finishLayers(spec);
  return L.length ? L.map(layerFr).join(" ; puis ") : (spec && spec.finish) || "";
}
/** The finish in English, for a drawing ; tr : the project's English for what the person typed (draw `say`). null when none. */
export function finishEn(spec, tr = (s) => s) {
  const L = finishLayers(spec);
  if (!L.length) return spec && spec.finish ? tr(spec.finish) : null;
  return L.map((f, i) => { const K = WOOD_FINISHES[f.kind], c = f.color ? colorEn(f.color) || tr(f.color) : null;
    return `${K.label.split(" (")[0].toLowerCase()}${c ? `, ${c}` : ""}, ${f.coats} coat${f.coats > 1 ? "s" : ""}, ${FINISH_FACES[f.faces].en}${K.primer && i === 0 ? ", over primer" : ""}`; }).join("; then ");
}
/** Is this finish done at home (not a subcontractor's surface treatment) ? */
export const finishAtHome = (spec) => !!woodFinishOf(spec);

/** The area finished of ONE part, m². dims : its envelope [x, y, z] mm ; area : the surface area of the part built, mm² (all faces). */
export function finishArea(spec, dims, area = null, layer = null) {
  const f = layer ? tidyLayer(layer) : woodFinishOf(spec); if (!f) return 0;
  const d = (dims || []).slice().sort((a, b) => a - b); if (d.length < 3 || d.some((v) => !(v > 0))) return area > 0 && f.faces === "all" ? r2(area / 1e6) : 0;
  const [t, w, L] = d, box = 2 * (L * w + L * t + w * t);
  const mm2 = f.faces === "top" ? L * w : f.faces === "show" ? L * w + 2 * (L + w) * t : area > 0 ? area : box;
  return Math.round((mm2 / 1e6) * 10000) / 10000;
}
/* the containers to buy for v litres : the smallest that holds it, else as many of the largest as it takes */
function containersFor(v, sizes) {
  const ml = v * 1000, one = sizes.find((s) => s >= ml - 1e-6);
  return one ? { n: 1, ml: one } : { n: Math.ceil(ml / sizes[sizes.length - 1]), ml: sizes[sizes.length - 1] };
}
const sayMl = (ml) => (ml >= 1000 ? `${String(r2(ml / 1000)).replace(".", ",")} L` : `${ml} mL`);

/** What to buy to finish the parts. items : [{ spec, qty, dims, area }] (qty for the whole order) → { lines: [{ key, kind, label, color, area, litres,
    buy, container, what, parts }], notes } — one line per kind and colour (and one for the primer under the paints). */
export function finishNeeds(items) {
  const groups = new Map();
  for (const it of items || []) {
    finishLayers(it.spec).forEach((f, li) => {
    const a = finishArea(it.spec, it.dims, it.area, f) * (it.qty || 1), add = (k, coverage, coats, label, sizes, color) => {
      const g = groups.get(k) || { key: k, kind: k.split(":")[1], label, color, area: 0, coatArea: 0, need: 0, sizes, parts: [] };
      g.area += a; g.coatArea += a * coats; g.need += (a * coats) / coverage; if (!g.parts.includes(it.spec.id)) g.parts.push(it.spec.id); groups.set(k, g);
    };
    const K = WOOD_FINISHES[f.kind];
    add(`finish:${f.kind}:${f.color || "-"}`, K.coverage, f.coats, `${K.fr}${f.color ? ` ${f.color}` : ""}`, K.containers, f.color);
    if (K.primer && li === 0) add("finish:primer:-", K.primer.coverage, 1, K.primer.fr, K.primer.containers, "");      // a primer under a paint laid on the bare wood
    });
  }
  const lines = [...groups.values()].map((g) => {
    const litres = r2(g.need * (1 + FINISH_WASTE)), c = containersFor(litres, g.sizes);
    return { key: `${g.key}:${c.ml}`, kind: g.kind, label: g.label, color: g.color, area: r2(g.area), coatArea: r2(g.coatArea), litres, buy: c.n, container: c.ml,
      what: `${g.label} — ${String(r2(g.area)).replace(".", ",")} m², ${String(litres).replace(".", ",")} L avec la perte, contenant de ${sayMl(c.ml)} (d'usage)`, parts: g.parts };
  });
  return { lines, notes: lines.length ? [FINISH_BASIS, "Le papier abrasif, les pinceaux et les rouleaux ne sont pas comptés."] : [] };
}

/** What the guide says of a finish : a colour to enter for a paint or a stain ; a stain alone does not protect. → [{ level, text }] */
export function finishChecks(spec) {
  const L = finishLayers(spec), out = [];
  L.forEach((f, i) => { if ((f.kind === "paint" || f.kind === "stain") && !f.color) out.push({ level: "todo", text: `${WOOD_FINISHES[f.kind].fr} sans couleur : entrez son nom (« noir », « crème »), pas une marque.` });
    if (f.kind === "stain" && !L.slice(i + 1).some((x) => x.kind === "clear" || x.kind === "paint")) out.push({ level: "tip", text: "Une teinture colore sans protéger : ajoutez une couche de vernis par-dessus (« + Une couche par-dessus »)." }); });
  return out;
}

/** The words of the finish, for the glossary : [English, French, what it is]. */
export const FINISH_TERMS = [
  ...FINISH_KINDS.map((k) => [WOOD_FINISHES[k].label, WOOD_FINISHES[k].fr, WOOD_FINISHES[k].say]),
  ["Primer", "apprêt", "la première couche sous une peinture, qui bouche le bois et fait tenir la suivante"],
  ["Coverage (spreading rate)", "rendement", "la surface qu'un litre couvre en une couche ; l'étiquette du contenant le dit"],
  ["Sanding between coats", "égrenage", "un ponçage léger au papier fin entre deux couches de vernis"],
];
