/* DynamiteOrbit.ai — DESIGN FOR COST : what a wood product costs to make, and against buying one (JP, 12 décembre 2026 : « Tu peux faire le
   décompte des matériaux dans l'outil et faire une analyse de prix dans la page DFX ? » — step 4). The cost of the materials is READ from the
   shopping list (core/wood_lists.js) : each line, its quantity, its price — typed by the person, or an example with its source, its date and how it
   was read, marked « à confirmer » — and what has no price. The shop time is ESTIMATED from usage (said), valued only at the rate the person types.
   « Acheter plutôt » : the price of a product of the trade the person enters, with its source, and the difference. No store price, no store, no
   brand : what is typed is the person's. An AI answer never confirms a price (costApply). Pure. */

const r2 = (x) => Math.round(x * 100) / 100;
/** The groups of a cost, by nature : each its pictogram and its colour (the aisles of the shopping list). */
export const COST_GROUPS = [
  { key: "wood", label: "Bois", en: "Wood", icon: "saw", color: "#a16207", of: (l) => l.kind === "lumber" || l.kind === "sheet" || l.kind === "hardwood" },
  { key: "finish", label: "Finition", en: "Finish", icon: "palette", color: "#2563eb", of: (l) => l.kind === "finish" },
  { key: "hardware", label: "Quincaillerie", en: "Hardware", icon: "bolt", color: "#475569", of: (l) => l.kind === "hardware" },
];
/** Shop minutes of usage (not read) : for a person used to the tools ; yours prevail. */
export const SHOP_MINUTES = { setup: 30, piece: 6, laser: 2, edgeJoint: 15, fastener: 1, dowel: 2, mortiseTenon: 30, finishM2Coat: 12 };
export const COST_BASIS = "Le coût des matières vient de la liste d'achat : les quantités vendues (longueurs, feuilles, pieds-planche, contenants, paquets) au prix que vous tapez — un paquet entamé compte entier. Le temps d'atelier est estimé d'usage (préparer 30 min, 6 min par pièce sciée et poncée, 2 min au laser, 15 min par joint de panneau collé, 1 min par vis ou clou, 30 min par tenon et mortaise taillés à la main, 12 min par m² et par couche de finition), pour une personne qui a l'habitude : le vôtre fait foi. Le séchage n'est pas compté. Aucun prix de magasin : un prix est celui que vous tapez.";

/** The state of a price : typed (a person's), example (« à confirmer » : an AI or a page not confirmed), none. */
export function priceState(key, prices = {}, notes = {}) {
  const p = prices[key]; if (!(typeof p === "number" && p >= 0)) return "none";
  return notes[key] && notes[key].sure === false ? "example" : "typed";
}

/** The shop time of the order, minutes : by what the lists say. L : woodLists(...) → { minutes, perCopy, setup, rows: [[what, minutes]] } */
export function shopTime(L, M = SHOP_MINUTES) {
  const n = Math.max(1, L.cut.copies || 1), rows = [];
  const saw = L.cut.rows.filter((r) => !r.laser).reduce((m, r) => m + r.qty, 0), laser = L.cut.rows.filter((r) => r.laser).reduce((m, r) => m + r.qty, 0);
  const joints = L.cut.rows.reduce((m, r) => m + (r.hardwood ? r.hardwood.piece.edgeJoints * r.qty : 0), 0);
  const fasteners = (L.shop.hardware || []).filter((h) => h.kind === "screw" || h.kind === "nail").reduce((m, h) => m + h.qty, 0), dowels = (L.shop.hardware || []).filter((h) => h.kind === "dowel").reduce((m, h) => m + h.qty, 0);
  const coats = (L.shop.finish || []).reduce((m, f) => m + (f.coatArea || 0), 0);
  if (saw) rows.push([`${saw} pièce${saw > 1 ? "s" : ""} sciée${saw > 1 ? "s" : ""} et poncée${saw > 1 ? "s" : ""}`, saw * M.piece]);
  if (laser) rows.push([`${laser} pièce${laser > 1 ? "s" : ""} découpée${laser > 1 ? "s" : ""} au laser`, laser * M.laser]);
  if (joints) rows.push([`${joints} joint${joints > 1 ? "s" : ""} de panneau collé`, joints * M.edgeJoint]);
  if (fasteners) rows.push([`${fasteners} vis ou clous`, fasteners * M.fastener]);
  if (dowels) rows.push([`${dowels} tourillon${dowels > 1 ? "s" : ""}`, dowels * M.dowel]);
  const mt = ((L.joints || {}).mortise_tenon || 0) * n;
  if (mt) rows.push([`${mt} tenon${mt > 1 ? "s" : ""} et mortaise${mt > 1 ? "s" : ""} taillé${mt > 1 ? "s" : ""}`, mt * M.mortiseTenon]);
  if (coats) rows.push([`${String(r2(coats)).replace(".", ",")} m² × couches de finition`, coats * M.finishM2Coat]);
  const work = rows.reduce((m, [, v]) => m + v, 0), minutes = Math.round(M.setup + work);
  rows.unshift(["Préparer (une fois pour la commande)", M.setup]);
  return { minutes, perCopy: Math.round(M.setup / n + work / n), setup: M.setup, rows: rows.map(([w, v]) => [w, Math.round(v)]) };
}

/** The cost of a product. L : woodLists(...) ; c : project.woodBuy ({ prices, notes, rate, buy: { price, source, at, how, sure } }) →
    { groups: [{ ...G, lines, total }], materials: { total, perCopy, missing, examples }, time, labour, buy, copies, notes } */
export function costOf(L, c = {}) {
  const prices = c.prices || {}, notes = c.notes || {}, n = Math.max(1, L.cut.copies || 1);
  const lines = L.shop.lines.map((l) => { const st = priceState(l.key, prices, notes), p = st === "none" ? null : prices[l.key];
    return { key: l.key, what: l.what, qty: l.qty, unit: l.unit || "", price: p, cost: p === null ? null : r2(p * l.qty), state: st, note: notes[l.key] || null, kind: l.kind }; });
  const groups = COST_GROUPS.map((G) => { const ls = lines.filter((l) => G.of(l)); return { key: G.key, label: G.label, en: G.en, icon: G.icon, color: G.color, lines: ls, total: r2(ls.reduce((m, l) => m + (l.cost || 0), 0)) }; }).filter((g) => g.lines.length);
  const total = r2(lines.reduce((m, l) => m + (l.cost || 0), 0)), missing = lines.filter((l) => l.state === "none"), examples = lines.filter((l) => l.state === "example");
  const time = shopTime(L), rate = typeof c.rate === "number" && c.rate >= 0 ? c.rate : null;
  const labour = rate === null ? null : { rate, total: r2((time.minutes / 60) * rate), perCopy: r2((time.perCopy / 60) * rate) };
  const perCopy = r2(total / n), make = r2(perCopy + (labour ? labour.perCopy : 0));
  const B = c.buy && typeof c.buy.price === "number" && c.buy.price >= 0 ? c.buy : null;
  const buy = B ? { ...B, make, diff: r2(make - B.price), cheaper: make < B.price ? "make" : make > B.price ? "buy" : "same", partial: missing.length > 0 || !labour } : null;
  return { groups, lines, materials: { total, perCopy, missing, examples }, time, labour, buy, copies: n, notes: [COST_BASIS] };
}

/** The lines « faire ou acheter » of the DFE (project.lca[0].buy : BUY-n), read, never written — what « Acheter plutôt » can be tied to. */
export const lcaBuys = (project) => ((((project && project.lca) || [])[0] || {}).buy || []).filter((b) => b && b.id);
/** The line of the DFE a cost is tied to (woodBuy.buy.lca), or null when it names none or one that is gone. */
export const lcaBuyOf = (project, id) => (id ? lcaBuys(project).find((b) => b.id === id) || null : null);
/** What the guide says of a cost. → [{ level, text }] */
export function costChecks(C) {
  const out = [];
  if (C.materials.missing.length) out.push({ level: "todo", text: `${C.materials.missing.length} ligne${C.materials.missing.length > 1 ? "s" : ""} de la liste d'achat sans prix : le total n'en tient pas compte. Correctif : tapez leur prix.` });
  if (C.materials.examples.length) out.push({ level: "check", text: `${C.materials.examples.length} prix à confirmer (un exemple, avec sa source) : confirmez-le ou tapez le vôtre.` });
  if (!C.labour) out.push({ level: "tip", text: "Le temps d'atelier n'est pas valorisé : tapez un taux horaire si vous voulez le compter (le vôtre, ou zéro)." });
  if (!C.buy) out.push({ level: "tip", text: "« Acheter plutôt » : entrez le prix d'un produit semblable du commerce, avec sa source, pour comparer." });
  else if (C.buy.sure === false) out.push({ level: "check", text: "Le prix du produit du commerce est un exemple : confirmez-le." });
  return out;
}

/* ---------- the round trip with an AI (core/ai_more.js, « cost:all ») : prices with their source ; an answer never confirms one ---------- */
const clean = (s, n = 200) => String(s ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
/** The document an AI receives : the lines read without building (the hardware of the joints is not in it, and it says so), the prices and their notes. */
export function costAiDoc(project, lines = []) {
  const W = project.woodBuy || {}, notes = W.notes || {};
  return { dw: "cost/1", id: "cost", copies: W.copies || 1, rate: W.rate ?? null, buy: W.buy || null,
    lines: lines.map((l) => ({ key: l.key, what: l.what, qty: l.qty, unit: l.unit || "", price: (W.prices || {})[l.key] ?? null, ...(l.need ? { need: l.need, needUnit: l.needUnit, per: ((W.formats || {})[l.key] || {}).per ?? null } : {}),
      ...(notes[l.key] ? { source: notes[l.key].source, at: notes[l.key].at, how: notes[l.key].how } : {}) })) };
}
export function costCheck(project, d) {
  const out = [], block = (text) => out.push({ severity: "block", text }), warn = (text) => out.push({ severity: "warn", text });
  if (!d || d.dw !== "cost/1") block("Ce n'est pas un document « cost/1 ».");
  for (const l of (d && d.lines) || []) { if (!l || !l.key) block("Une ligne sans « key »."); else if (l.price !== null && l.price !== undefined && !(typeof l.price === "number" && l.price >= 0)) block(`${l.key} : un prix est un nombre positif.`);
    else if (typeof l.price === "number" && !clean(l.source)) warn(`${l.key} : un prix sans source — il sera gardé « à confirmer », sans source.`); }
  if (d && d.rate !== undefined && d.rate !== ((project.woodBuy || {}).rate ?? null)) warn("Le taux horaire est le choix de la personne : la réponse ne le change pas.");
  if (d && d.buy && !(typeof d.buy.price === "number" && d.buy.price >= 0)) block("« buy.price » est un nombre positif.");
  return out;
}
/** Write an answer : every price it gives becomes an example « à confirmer » with its source ; a price a person typed and the answer leaves equal stays hers. */
export function costApply(project, d) {
  const W = { copies: 1, prices: {}, ...(project.woodBuy || {}) }, prices = { ...(W.prices || {}) }, notes = { ...(W.notes || {}) };
  for (const l of d.lines || []) {
    if (!l || !l.key || !(typeof l.price === "number" && l.price >= 0)) continue;
    if (prices[l.key] === l.price && !(notes[l.key] && notes[l.key].sure === false)) continue;      // the same as the person's : hers
    if (l.per > 0) W.formats = { ...(W.formats || {}), [l.key]: { per: Math.round(l.per) } };      // the format the price was read for
    prices[l.key] = r2(l.price); notes[l.key] = { source: clean(l.source), at: clean(l.at, 40), how: clean(l.how, 80) || "proposé par une IA", sure: false };
  }
  W.prices = prices; W.notes = notes;
  if (d.buy && typeof d.buy.price === "number" && d.buy.price >= 0) { const lca = typeof d.buy.lca === "string" ? clean(d.buy.lca, 30) : (W.buy || {}).lca;      // the line of the DFE it is tied to, kept as it is
    W.buy = { price: r2(d.buy.price), source: clean(d.buy.source), at: clean(d.buy.at, 40), how: clean(d.buy.how, 80) || "proposé par une IA", sure: false, ...(lca ? { lca } : {}) }; }
  project.woodBuy = W; return W;
}
export const COST_HELP = [
  "« lines » : chaque ligne de la liste d'achat (sa « key », ce qu'elle est, sa quantité ; « need » et « needUnit » : ce qu'il faut, en pièces ou en mL). Donne « price » (le prix d'une unité vendue, dans la monnaie de la personne) et, pour une ligne qui a « need », « per » : le paquet (pièces) ou le contenant (mL) que ce prix achète, « source » (la page où tu l'as lu), « at » (la date) et « how » (comment : lu sur la page, estimé…).",
  "Un prix que tu donnes est un exemple : il est gardé « à confirmer » jusqu'à ce que la personne le confirme. Ne nomme aucun magasin dans le texte si la personne ne l'a pas fait.",
  "« buy » : le prix d'un produit semblable du commerce (price, source, at, how) — un exemple aussi ; « lca » : l'id de la ligne « faire ou acheter » de la DFE qu'il chiffre (BUY-1…), gardé tel quel. Le taux horaire (« rate ») est le choix de la personne : ne le change pas.",
];
