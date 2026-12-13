/* DynamiteOrbit.ai — DfE : « FAIRE OU ACHETER » (JP, 12 décembre 2026 : « Rempli la page DFE aussi pour savoir si c'est mieux acheter … ou faire à la
   main »). Beside the product made, one or more products BOUGHT that a person adds : a generic kind (a flat-pack piece of furniture in particleboard,
   or solid wood come from far away) — its masses by material (entered by the person, or of usage from the mass of the product made : said), its
   transport (sea and road, example distances), its packaging, its making at the factory ; or the published footprint of a precise product, one
   number with its source. The same factors, the same stages, the same biogenic carbon apart as the product made (core/lca_wood.js, lca_data.js) :
   the comparison is like for like, and what it does not cover is said (the use phase ; the lifetime, a ratio the person enters).
   No brand and no shop : a kind of product, « un meuble en kit du commerce ». Kept in the study (project.lca[0].buy) — the « lca » key of the
   exchange. Pure : no page. */

import { WOOD_LCA, WOOD_EOL, WOOD_ROUTES } from "./lca_wood.js";
import { MAT, EOL, MOVE, GRID } from "./lca_data.js";
import { lcaTotals, ensureStudy, studyOf, round } from "./lca.js";

/** The materials a bought product can be made of : the wood of core/lca_wood.js, a metal and a plastic of lca_data.js, the cardboard. */
export const BUY_MATERIALS = {
  PARTICLEBOARD: { fr: "Panneau de particules (plaqué mélaminé)", wood: true }, MDF: { fr: "MDF", wood: true }, "PLY-SOFTWOOD": { fr: "Contreplaqué", wood: true },
  softwood: { fr: "Bois massif de résineux", wood: true }, hardwood: { fr: "Bois massif de feuillu (bois franc)", wood: true },
  "STEEL-1018": { fr: "Acier (pattes, quincaillerie)" }, ABS: { fr: "Plastique (embouts, chevilles)" },
};
/** Cardboard of a packaging, kg CO2e per kg : no source read, an example. */
export const CARDBOARD = { v: 1.0, term: "Corrugated cardboard packaging", src: "dfe-example", how: "usual", why: "Carton ondulé : valeur d'exemple, aucune source lue." };
/** Cutting, edging, drilling and packing at the furniture factory, kWh per kg : an example, at the world grid. */
export const FACTORY = { kwh: 0.5, why: "Découpe, placage des chants, perçage et emballage à l'usine de meubles : énergie d'exemple (0,5 kWh par kg), au mix mondial." };
/** The kinds of product bought. share : the materials as shares of the mass of the product made (usage : said) ; sea, road : example distances, km. */
export const BUY_KINDS = {
  kit: { fr: "Meuble en kit du commerce (panneau de particules plaqué, pattes en acier)", mix: { PARTICLEBOARD: 0.88, "STEEL-1018": 0.1, ABS: 0.02 }, sea: 12000, road: 1000, pack: 0.12 },
  "kit-wood": { fr: "Meuble en kit du commerce (panneau de particules plaqué, pattes en bois)", mix: { PARTICLEBOARD: 0.8, softwood: 0.18, ABS: 0.02 }, sea: 12000, road: 1000, pack: 0.12 },
  imported: { fr: "Meuble en bois massif venu de loin", mix: { hardwood: 0.95, "STEEL-1018": 0.05 }, sea: 20000, road: 1000, pack: 0.08 },
  published: { fr: "Un produit précis : son empreinte publiée" },
};
const HARDWOOD_RHO = 700;      // kg/m³, a usual hardwood (the hardwood factor of lca_wood.js is per m³)
const factorOf = (k) => (k === "hardwood" ? { ...WOOD_LCA.hardwood, v: round(WOOD_LCA.hardwood.m3 / HARDWOOD_RHO, 4) } : WOOD_LCA[k] || MAT[k] || null);

/** A new bought product of a kind, its masses of usage from the mass of the product made (kg). → the entry kept in study.buy */
export function newBuy(kind, madeKg, n = 1) {
  const K = BUY_KINDS[kind] || BUY_KINDS.kit, id = `BUY-${n}`;
  if (kind === "published") return { id, kind, name: "Produit acheté — empreinte publiée", on: true, published: { kgco2e: 0, src: "", how: "typed", sure: false }, life: 1 };
  return { id, kind, name: K.fr, on: true, life: 1, materials: Object.entries(K.mix).map(([mat, s]) => ({ mat, kg: round(madeKg * s, 3), sure: false })), sea: K.sea, road: K.road, pack: round(madeKg * K.pack, 3), sure: false };
}
export function addBuy(project, kind, madeKg) { const s = ensureStudy(project); s.buy = s.buy || []; const n = Math.max(0, ...s.buy.map((b) => +String(b.id).replace(/\D/g, "") || 0)) + 1, b = newBuy(kind, madeKg, n); s.buy.push(b); return b; }
export function setBuy(project, id, patch) { const s = ensureStudy(project), b = (s.buy || []).find((x) => x.id === id); if (b) Object.assign(b, patch, { by: patch.by || "person" }); return b; }
export function dropBuy(project, id) { const s = ensureStudy(project); s.buy = (s.buy || []).filter((x) => x.id !== id); return s; }
export const buysOf = (project) => (studyOf(project).buy || []).filter(Boolean);

/** The lines of a bought product, by stage, with the same factors as the product made. settings : the study's (its woodEol). → { lines, kg } */
export function buyLines(b, settings = {}) {
  const lines = [], push = (l) => lines.push({ sure: false, tags: [], ...l, kg: l.qty * l.factor * (l.sign || 1) }), route = WOOD_ROUTES[settings.woodEol] || WOOD_ROUTES.mix;
  if (b.kind === "published") {
    const P = b.published || {}; push({ key: `${b.id}:published`, stage: "A1", item: `Empreinte publiée — ${b.name}`, term: "Published product carbon footprint", qty: 1, unit: "produit", factor: +P.kgco2e || 0, fu: "kg CO2e/produit", src: P.src || "", how: P.how || "typed", sure: !!P.sure, why: "Une valeur entrée par la personne, avec sa source : elle couvre les étapes que sa source dit, à vérifier." });
    return { lines, kg: 0 };
  }
  let kg = 0, credit = 0, creditKg = 0;
  for (const m of b.materials || []) {
    const f = factorOf(m.mat), q = +m.kg || 0, M = BUY_MATERIALS[m.mat] || { fr: m.mat }; if (!f || !(q > 0)) continue; kg += q;
    push({ key: `${b.id}:A1:${m.mat}`, stage: "A1", item: `${M.fr} — ${b.name}`, term: f.term, qty: q, unit: "kg", factor: f.v, fu: "kg CO2e/kg", src: f.src, how: f.how, sure: !!m.sure && f.sure !== false, tags: M.wood ? ["eco"] : [], ...(M.wood ? { bio: -q * (f.bio || 1.637) } : {}), why: `${m.sure ? "Masse entrée par la personne." : "Masse d'usage, tirée de la masse du produit fait : à entrer."} ${f.why || ""}`.trim() });
    if (M.wood) { const E = WOOD_EOL[f.eol] || WOOD_EOL.solid;
      for (const [r, s] of Object.entries(route)) { const e = E[r]; push({ key: `${b.id}:C:${m.mat}:${r}`, stage: "C", item: `${{ landfill: "Enfouissement", burn: "Incinération", reuse: "Réemploi" }[r]} — ${M.fr}`, term: r, qty: q * s, unit: "kg", factor: e.fossil, fu: "kg CO2e/kg", src: E.src, how: "read", bio: q * s * (f.bio || 1.637) * e.bio, why: "Le même scénario que le produit fait." });
        if (e.credit) { credit += q * s * (e.credit === "a13" ? f.v : e.credit); creditKg += q * s; } } }
    else { const metal = /STEEL/.test(m.mat), e = metal ? EOL.materials.metal : EOL.materials[MAT[m.mat] && MAT[m.mat].eol] || EOL.materials.mixed;
      push({ key: `${b.id}:C:${m.mat}`, stage: "C", item: `${e.fr} — ${M.fr}`, term: e.term, qty: q, unit: "kg", factor: e.carbon ? round(e.carbon * 44 / 12, 3) : e.v, fu: "kg CO2e/kg", src: e.src, how: e.how, why: e.why });
      if (metal) push({ key: `${b.id}:D:steel`, stage: "D", item: "Recyclage de l'acier", term: EOL.credits.steel.term, qty: q, unit: "kg", factor: EOL.credits.steel.v, fu: "kg CO2e/kg évité", src: EOL.credits.steel.src, how: EOL.credits.steel.how, sign: -1, tags: ["eco"], why: EOL.credits.steel.why }); }
  }
  if (credit) push({ key: `${b.id}:D:wood`, stage: "D", item: "Bois : chaleur récupérée, bois neuf évité", term: "Module D (wood)", qty: creditKg, unit: "kg", factor: credit / creditKg, fu: "kg CO2e/kg évité", src: "cpa-particleboard", how: "read", sign: -1, tags: ["eco"], why: "Le module D des EPD, selon le même scénario que le produit fait." });
  push({ key: `${b.id}:A3`, stage: "A3p", item: `Fabrication à l'usine de meubles — ${b.name}`, term: "Furniture factory (cutting, edging, drilling, packing)", qty: kg * FACTORY.kwh, unit: "kWh", factor: GRID.world.v, fu: "kg CO2e/kWh", src: GRID.world.src, how: GRID.world.how, why: FACTORY.why });
  if (+b.pack > 0) push({ key: `${b.id}:A1:pack`, stage: "A1", item: `Emballage carton — ${b.name}`, term: CARDBOARD.term, qty: +b.pack, unit: "kg", factor: CARDBOARD.v, fu: "kg CO2e/kg", src: CARDBOARD.src, how: CARDBOARD.how, tags: ["waste"], why: CARDBOARD.why });
  const t = (kg + (+b.pack || 0)) / 1000;
  if (+b.sea > 0) push({ key: `${b.id}:A2:sea`, stage: "A2", item: `Transport par mer (${b.sea} km)`, term: "Sea freight", qty: t * b.sea, unit: "t·km", factor: MOVE.sea.v, fu: "kg CO2e/t·km", src: MOVE.sea.src, how: MOVE.sea.how, why: "Distance et facteur d'exemple : la provenance du meuble les dit." });
  if (+b.road > 0) push({ key: `${b.id}:A2:road`, stage: "A2", item: `Transport par route (${b.road} km)`, term: "Road freight", qty: t * b.road, unit: "t·km", factor: MOVE.truck.v, fu: "kg CO2e/t·km", src: MOVE.truck.src, how: MOVE.truck.how, why: "Distance et facteur d'exemple." });
  return { lines, kg };
}

/** The comparison : the product made first, then each bought product On. life : how many of it the made one outlasts is the person's ratio (« le meuble
    fait dure n fois celui-ci ») — the footprint per service of the made one. → { rows: [{ id, name, made, total, byStage, credits, bio, perService, unsure, life }], best, covers, notCovered } */
export function makeOrBuy(project, inv, tot = lcaTotals(inv)) {
  const study = studyOf(project), s = study.settings, rows = [{ id: "made", name: "Fait soi-même", made: true, total: tot.total, byStage: tot.byStage, credits: tot.credits, bio: tot.bio ? tot.bio.total : 0, perService: tot.total, unsure: tot.unsure, life: 1, kg: inv.kg }];
  /* the price of « Acheter plutôt » (core/dfc.js, project.woodBuy.buy) when the Cost screen ties it to this line (woodBuy.buy.lca) — read, never written */
  const tie = (project && project.woodBuy && project.woodBuy.buy) || null, priceOf = (id) => (tie && tie.lca === id && typeof tie.price === "number" ? { price: tie.price, source: tie.source || "", sure: tie.sure !== false } : null);
  for (const b of buysOf(project)) { if (b.on === false) continue;
    const L = buyLines(b, s), t = lcaTotals({ lines: L.lines, kwh: 0, kg: L.kg }), life = Math.max(0.01, +b.life || 1);
    rows.push({ id: b.id, name: b.name, kind: b.kind, made: false, total: t.total, byStage: t.byStage, credits: t.credits, bio: t.bio.total, perService: t.total * life, unsure: t.unsure, life, kg: L.kg, lines: L.lines, price: priceOf(b.id) }); }
  const best = rows.length > 1 ? [...rows].sort((a, b) => a.perService - b.perService)[0] : null;
  return { rows, best, notCovered: ["La phase d'utilisation (nettoyage, entretien) : hors du cadre.", "La durée de vie : un rapport que la personne entre (« le meuble fait dure n fois celui-ci ») ; d'office 1, à confirmer.", "Le déplacement de la personne au magasin et la livraison chez elle, des deux côtés.", "Les masses d'usage d'un produit acheté : tirées de la masse du produit fait, à entrer d'après la fiche du produit."] };
}
/** What the guide says of the comparison. → [{ level, text }] */
export function buyGuide(project) {
  const bs = buysOf(project), out = [];
  if (!bs.length) out.push({ level: "tip", text: "« Faire ou acheter » : ajoutez un meuble acheté (en kit, ou en bois massif venu de loin) pour le comparer au vôtre." });
  for (const b of bs) { if (b.on === false) continue;
    if (b.kind === "published" && !(+(b.published || {}).kgco2e > 0 && (b.published || {}).src)) out.push({ level: "todo", text: `${b.id} : entrez l'empreinte publiée et sa source.` });
    else if (b.kind !== "published" && (b.materials || []).some((m) => !m.sure)) out.push({ level: "warn", text: `${b.id} : des masses d'usage à entrer d'après la fiche du produit (en pointillé).` });
    if (b.by === "ai") out.push({ level: "warn", text: `${b.id} : apporté par une IA, à confirmer par une personne.` }); }
  return out;
}
