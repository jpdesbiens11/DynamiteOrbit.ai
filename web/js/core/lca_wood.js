/* DynamiteOrbit.ai — DfE : the WOOD in the life cycle assessment (JP, 12 décembre 2026 : « Rempli la page DFE aussi pour savoir si c'est mieux acheter
   … ou faire à la main » — a piece of furniture in solid wood). Each factor is read in a public industry-average EPD or study (lca_refs.js : the
   table and the page), per m³ in the document, made per kg by the tool with the mass the document prints (said on the line).
   The BIOGENIC carbon is shown APART (EN 15804+A2 separates GWP-fossil, GWP-biogenic and GWP-luluc) : a line carries `bio` (kg CO2e of
   GWP-biogenic : negative for the carbon the wood took from the air, positive when the end of life gives it back) and never puts it in `kg`.
   EN 16485 (the rules of EN 15804 for wood) has not been read, and that is said. The use phase is outside the scope.
   Pure : data, and the lines of a wood part. */

import { finishLayers, finishArea, WOOD_FINISHES, FINISH_WASTE } from "../cad/wood_finish.js";

/** Per kg of product, kg CO2e. A1–A3 of the EPD (raw material, transport to the mill, sawing, drying, planing or pressing). bio : the CO2 the
    product stores, kg CO2 per kg (50 % carbon of the oven-dry mass, × 44/12 — as the EPDs print it). */
const SOLID_BIO = Math.round((0.5 / 1.12) * (44 / 12) * 1000) / 1000;      // a part at 12 % moisture : its oven-dry mass is m / 1.12
const HARDWOOD_M3 = Math.round((139 + 0.273 * 29.8 + 11 / 0.437) * 10) / 10;      // sawmill CO2 fossil + CH4 (GWP100 AR6, fossil 29.8) + harvest / log yield
export const WOOD_LCA = {
  softwood: { v: Math.round((63.12 / 460) * 1e4) / 1e4, bio: SOLID_BIO, term: "Softwood lumber, kiln-dried, planed (North American average)", src: "awc-lumber", how: "read", eol: "solid",
    why: "Bois de résineux séché et raboté, moyenne nord-américaine : 63,12 kg CO2e par m³ (A1–A3 : récolte, transport des billes, sciage, séchage au séchoir, rabotage), pour 460 kg — par kg, un calcul de l'outil. Le séchage est surtout chauffé aux résidus de bois (biogénique)." },
  hardwood: { m3: HARDWOOD_M3, bio: SOLID_BIO, term: "Hardwood lumber, kiln-dried, planed (US Northeast)", src: "bergman-2008", how: "read", eol: "solid",
    why: `Bois franc séché et raboté (nord-est des États-Unis) : 139 kg de CO2 fossile et 0,273 kg de CH4 par m³ (inventaire de la scierie et de ses intrants, « allocated total »), plus la récolte des billes, 11 kg CO2e par m³ de bois rond (Zhao et al. 2024) ramené au rendement de 43,7 % : ${HARDWOOD_M3} kg CO2e par m³ en tout, une somme de l'outil — rapportée au kg par la masse volumique de l'essence. Aucune EPD de bois franc nord-américain n'a pu être lue ; une EPD sectorielle australienne, lue, donne 610 kg CO2e fossile par m³ de bois franc raboté séché (784 kg/m³), sur un réseau électrique au charbon (1 004 g CO2e/kWh) — l'écart dit la part de l'électricité de la scierie et du séchoir.`, also: ["zhao-2024", "fwpa-hardwood"] },
  "PLY-SOFTWOOD": { v: Math.round((219.32 / 484) * 1e4) / 1e4, bio: Math.round((862.9 / 484) * 1000) / 1000, term: "Softwood plywood (North American average)", src: "awc-plywood", how: "read", eol: "panel",
    why: "Contreplaqué de résineux, moyenne nord-américaine : 219,32 kg CO2e par m³ (A1–A3), pour 484 kg ; il stocke 862,90 kg de CO2 par m³ — par kg, un calcul de l'outil. Colle phénol-formol." },
  "PLY-BIRCH": { v: Math.round((219.32 / 484) * 1e4) / 1e4, bio: Math.round((862.9 / 484) * 1000) / 1000, term: "Hardwood plywood (softwood plywood value)", src: "awc-plywood", how: "read", sure: false, eol: "panel",
    why: "Faute d'une EPD de contreplaqué de bouleau lue : la valeur du contreplaqué de résineux nord-américain (219,32 kg CO2e par m³, 484 kg). À remplacer par celle du fournisseur — un contreplaqué importé de loin porte en plus son transport." },
  MDF: { v: Math.round((469.36 / 727.1) * 1e4) / 1e4, bio: Math.round((1199.69 / 727.1) * 1000) / 1000, term: "MDF (North American average)", src: "cpa-mdf", how: "read", eol: "mdf",
    why: "MDF, moyenne nord-américaine : 469,36 kg CO2e fossile par m³ (A1–A3), pour 727,10 kg anhydres ; 1 199,69 kg de CO2 biogénique stocké — par kg, un calcul de l'outil. Résine surtout urée-formol (UF) ; son classement CLP n'a pas été relu ici : aucun tag toxic." },
  PARTICLEBOARD: { v: Math.round((315.81 / 663.29) * 1e4) / 1e4, bio: Math.round((1122.9 / 663.29) * 1000) / 1000, term: "Particleboard (North American average)", src: "cpa-particleboard", how: "read", eol: "pb",
    why: "Panneau de particules, moyenne nord-américaine : 315,81 kg CO2e fossile par m³ (A1–A3), pour 663,29 kg anhydres dont 39,72 kg de résine urée-formol ; 1 122,90 kg de CO2 biogénique stocké — par kg, un calcul de l'outil." },
};
/** The glue of a wood joint (dispersion adhesive), kg CO2e per kg. */
export const GLUE = { v: 1.36, term: "Dispersion adhesive (PVAc-type wood glue)", src: "feica-dispersion", how: "read", sure: false, why: "Le seul facteur lu d'une colle en dispersion : 1,36 kg CO2e fossile par kg (A1–A3), une EPD modèle d'adhésifs en dispersion pour le sol, calculée au pire cas. Aucune EPD de colle vinylique à bois n'a été lue." };

/** The end of life of the wood, per kg : fossil (kg CO2e, C2 transport + C4), bio (the share of the stored CO2 given back), credit (module D, kg CO2e
    avoided). Read in the CPA EPDs (scenarios of 100 % landfill, 100 % incineration with energy recovery, 100 % reuse) ; the solid wood takes the
    landfill release of the AWC lumber EPD and, for the rest, the particleboard rows (said). */
const PB = (x) => Math.round((x / 663.29) * 1e4) / 1e4, MD = (x) => Math.round((x / 727.1) * 1e4) / 1e4;
export const WOOD_EOL = {
  pb: { landfill: { fossil: PB(3.4 + 6.5), bio: 330.41 / 1122.9 }, burn: { fossil: PB(8.01 + 43.45), bio: 1, credit: PB(969.85) }, reuse: { fossil: PB(11.61), bio: 1, credit: "a13" }, src: "cpa-particleboard" },
  mdf: { landfill: { fossil: MD(8.55 + 6.94), bio: 353.01 / 1199.69 }, burn: { fossil: MD(8.55 + 46.43), bio: 1, credit: MD(1078.65) }, reuse: { fossil: MD(8.55), bio: 1, credit: "a13" }, src: "cpa-mdf" },
  solid: { landfill: { fossil: PB(3.4 + 6.5), bio: (40.58 + 94.75) / 843.66, methane: true }, burn: { fossil: PB(8.01 + 43.45), bio: 1, credit: PB(969.85), near: true }, reuse: { fossil: PB(11.61), bio: 1, credit: "a13" }, src: "awc-lumber" },
};
WOOD_EOL.panel = WOOD_EOL.pb;
/** The end of life a study chooses for its wood. mix : 82 % landfill, 18 % incineration with energy recovery — the average North American treatment
    the CPA EPDs print (Table 9). */
export const WOOD_ROUTES = { mix: { landfill: 0.82, burn: 0.18 }, landfill: { landfill: 1 }, burn: { burn: 1 }, reuse: { reuse: 1 } };
export const WOOD_ROUTE_WORDS = { mix: "82 % enfoui, 18 % brûlé avec récupération d'énergie (moyenne nord-américaine)", landfill: "Enfoui", burn: "Brûlé avec récupération d'énergie", reuse: "Réemployé" };

/** The factor of a wood material : by its id (a panel), else by its kind (softwood, hardwood) ; a hardwood is per m³, made per kg by its density. */
export function woodFactor(id, mat) {
  const f = WOOD_LCA[id] || (mat && mat.wood && mat.wood.kind === "softwood" ? WOOD_LCA.softwood : mat && mat.wood && mat.wood.kind === "panel" ? { ...WOOD_LCA["PLY-BIRCH"] } : WOOD_LCA.hardwood);
  if (f.m3) { const rho = (mat && mat.rho ? mat.rho : 0.6) * 1000; return { ...f, v: Math.round((f.m3 / rho) * 1e4) / 1e4, why: `${f.why} ${f.m3} / ${Math.round(rho)} kg/m³ = ${Math.round((f.m3 / rho) * 1e3) / 1e3} kg CO2e par kg.` }; }
  return f;
}
/** The finishes of a wood part (cad/wood_finish.js spec.woodFinish : paint · stain · clear · oil), kg CO2e per kg of product as sold, and its density
    (kg/L) to turn the litres into kg. No industry-average EPD of a coating has been read (only single-product EPDs of makers exist, seen in search
    results and not opened) : every value here is an EXAMPLE, said so, to be replaced by the EPD of the can bought. No CLP classification read :
    no toxic tag. The film follows the wood at its end of life, not counted apart. */
export const FINISH_LCA = {
  paint: { v: 2.5, rho: 1.3, term: "Waterborne paint (latex, acrylic)", why: "Peinture à l'eau : valeur d'exemple (aucune EPD moyenne lue ; des EPD de produits, non ouvertes, donnent 2 à 3 kg CO2e par kg) ; 1,3 kg par litre, d'usage." },
  primer: { v: 2.0, rho: 1.4, term: "Primer (waterborne)", why: "Apprêt à l'eau : valeur d'exemple, aucune source lue ; 1,4 kg par litre, d'usage." },
  stain: { v: 2.5, rho: 1.0, term: "Wood stain", why: "Teinture : valeur d'exemple, aucune source lue ; 1,0 kg par litre, d'usage." },
  clear: { v: 3.0, rho: 1.03, term: "Clear coat (polyurethane varnish)", why: "Vernis polyuréthane : valeur d'exemple, aucune source lue ; 1,03 kg par litre, d'usage." },
  oil: { v: 1.5, rho: 0.93, term: "Drying oil (linseed, tung)", why: "Huile siccative (lin, tung) : valeur d'exemple, aucune analyse du cycle de vie de l'huile n'a été lue ; 0,93 kg par litre, d'usage." },
};
/** Woodworking at home or in a small shop : saw, drill, router. No source read : an example. */
export const WOODWORK = { kwh: 0.1, scrap: 0.15, src: "dfe-example", how: "usual", why: "Scie, perceuse, défonceuse : énergie d'exemple (0,1 kWh par kg transformé) et 15 % de chute d'exemple — la liste de débit dit la vraie chute." };
/** The wood carried from the mill to where it is bought : by truck, an example distance. */
export const WOOD_MOVE = { km: 800, v: 0.1, src: "dfe-example", how: "usual", fr: "camion, de la scierie au magasin" };

/** The lines of a wood part. ctx : { push, F, grid, set, recovered } (core/lca.js) ; kgAll : the mass of the parts, n included. */
export function woodLines(ctx, p, mat, name, kgAll) {
  const { push, F, grid, set, recovered } = ctx, id = p.id, f = woodFactor(p.material, mat), input = kgAll * (1 + WOODWORK.scrap), b = f.bio || SOLID_BIO;
  const label = (mat && (mat.fr || mat.name)) || p.material;
  push({ key: `A1:mat:${id}`, stage: "A1", ref: id, mat: p.material, item: `${label} — ${name}`, term: f.term, qty: input, unit: "kg", factor: F(`mat:${p.material}`, f.v), fu: "kg CO2e/kg", src: f.src, how: f.how, sure: f.sure !== false, tags: ["eco"], also: [...[].concat(f.also || []), "en-16485"],
    bio: -kgAll * b, why: `Pièce + ${Math.round(WOODWORK.scrap * 100)} % de chute (exemple). ${f.why} Carbone biogénique stocké dans la pièce : ${Math.round(kgAll * b * 100) / 100} kg CO2 (GWP-biogenic, montré à part, jamais soustrait du total).` });
  finishLines(ctx, p, name);
  if (set.transport) push({ key: `A2:wood:${id}`, stage: "A2", ref: id, item: `Transport du bois — ${WOOD_MOVE.fr} — ${name}`, term: "Road freight", qty: (input / 1000) * WOOD_MOVE.km, unit: "t·km", factor: F("move:truck", WOOD_MOVE.v), fu: "kg CO2e/t·km", src: WOOD_MOVE.src, how: WOOD_MOVE.how, sure: false, why: `Distance d'exemple (${WOOD_MOVE.km} km) : la scierie et le magasin la disent.` });
  push({ key: `A3p:proc:${id}`, stage: "A3p", ref: id, item: `Woodworking (saw, drill, router) — ${name}`, term: "Woodworking (saw, drill, router)", qty: input * WOODWORK.kwh, unit: "kWh", factor: grid(set.partsGrid), fu: "kg CO2e/kWh", src: WOODWORK.src, how: WOODWORK.how, sure: false, tags: [], why: WOODWORK.why });
  const E = WOOD_EOL[f.eol] || WOOD_EOL.solid, route = WOOD_ROUTES[set.woodEol] || WOOD_ROUTES.mix;
  for (const [r, share] of Object.entries(route)) {
    const e = E[r], kg = kgAll * share, words = { landfill: "Enfouissement", burn: "Incinération avec récupération d'énergie", reuse: "Réemploi" }[r];
    push({ key: `C:wood-${r}:${id}`, stage: "C", ref: id, item: `${words}${share < 1 ? ` (${Math.round(share * 100)} %)` : ""} — ${name}`, term: { landfill: "Landfill", burn: "Incineration with energy recovery", reuse: "Reuse" }[r], qty: kg, unit: "kg", factor: e.fossil, fu: "kg CO2e/kg", src: E.src, how: "read", sure: f.eol !== "solid",
      tags: r === "reuse" ? ["eco"] : r === "landfill" ? ["waste"] : [], bio: kg * b * e.bio,
      why: `${r === "landfill" ? `Une part du carbone reste stockée dans le sol : ${Math.round(e.bio * 100)} % du CO2 stocké revient à l'air${e.methane ? " (méthane et CO2 du gaz d'enfouissement, EPD du bois de résineux)" : ""}.` : r === "burn" ? "Le carbone stocké revient à l'air (biogénique) ; la chaleur récupérée évite un combustible fossile (module D)." : "La pièce resservira : le carbone reste stocké chez l'usager suivant, déclaré comme sorti du système ; le module D compte le bois neuf évité."} Transport et traitement par kg d'après les scénarios de l'EPD${e.near ? " du panneau de particules, faute de mieux pour du bois massif" : ""}.` });
    if (e.credit) recovered.push({ id, kind: "wood", route: r, kg, credit: e.credit === "a13" ? f.v : e.credit, src: E.src, near: !!e.near });
  }
}
/** The module D of the wood : what the heat recovered and the reuse avoid. */
export function woodCredits(push, recovered, F) {
  for (const r of ["burn", "reuse"]) { const xs = recovered.filter((x) => x.kind === "wood" && x.route === r); if (!xs.length) continue;
    const kg = xs.reduce((s, x) => s + x.kg, 0), avoided = xs.reduce((s, x) => s + x.kg * x.credit, 0);
    push({ key: `D:wood-${r}`, stage: "D", ref: "", item: r === "burn" ? "Chaleur récupérée du bois brûlé" : "Bois neuf évité par le réemploi", term: r === "burn" ? "Energy recovery credit" : "Reuse credit", qty: kg, unit: "kg", factor: F(`credit:wood-${r}`, kg ? avoided / kg : 0), fu: "kg CO2e/kg évité", src: xs[0].src, how: "read", sure: !xs.some((x) => x.near), sign: -1, tags: ["eco"],
      why: r === "burn" ? "Le module D de l'EPD (combustible fossile évité par la chaleur récupérée), par kg. Déclaré à part, jamais soustrait du total." : "Le module D de l'EPD pour un réemploi à 100 % : la fabrication (A1–A3) d'un bois neuf évitée, par kg. Déclaré à part." });
  }
}
/** The finish of a wood part : its area (read on the part built, or on its envelope), the coats, the coverage and the waste of cad/wood_finish.js — the
    litres, made kg by the density, × the factor. A paint carries its primer. ctx.m : { area (mm², one part), dims } ; ctx.n : how many. */
export function finishLines(ctx, p, name) {
  finishLayers(p).forEach((f, li) => {      // every layer of the finish (v0.392.0 : a paint then a clear coat, a stain then a varnish)
  const { push, F } = ctx, m = ctx.m || {}, n = ctx.n || 1, K = WOOD_FINISHES[f.kind], a = finishArea(p, m.dims, m.area, f) * n; if (!(a > 0)) return;
  const one = (key, k, coats, coverage, label) => { const L = (a * coats / coverage) * (1 + FINISH_WASTE), X = FINISH_LCA[k];
    push({ key: `A1:finish-${k}:${p.id}${li ? `:${li + 1}` : ""}`, stage: "A1", ref: p.id, item: `${label} — ${name}`, term: X.term, qty: L * X.rho, unit: "kg", factor: F(`fin:${k}`, X.v), fu: "kg CO2e/kg", src: "dfe-example", how: "usual", sure: false, tags: [],
      why: `${Math.round(a * 1000) / 1000} m² × ${coats} couche${coats > 1 ? "s" : ""} ÷ ${coverage} m²/L + ${Math.round(FINISH_WASTE * 100)} % de perte = ${Math.round(L * 1000) / 1000} L (rendement et perte d'usage, cad/wood_finish.js). ${X.why}` }); };
  one("finish", f.kind, f.coats, K.coverage, `${K.fr}${f.color ? ` ${f.color}` : ""}`);
  if (K.primer && li === 0) one("primer", "primer", 1, K.primer.coverage, K.primer.fr);
  });
}
