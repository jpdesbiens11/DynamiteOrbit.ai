/* DynamiteOrbit.ai — DfE (Design for Environment) : a simplified life cycle assessment of the product, greenhouse gases only (JP, 25 novembre
   2026, par menu : « ACV simplifiée complète ; l'outil remplit ce qu'il sait, puis l'IA par le paquet .zip global, une personne valide » ; JP,
   28 novembre : « l'analyse des GES générés par la création des matières premières, la transformation en produit fini incluant le caractère
   environnemental des procédés spéciaux, l'assemblage, la fin de vie, second use et recyclage… un tag eco, une poubelle, un biohazard »).
   The method (choices announced to JP, the menu having been closed by a message) : ISO 14040 / 14044 for the frame, ISO 14067 for the carbon
   footprint, the information modules of EN 15804+A2 for the stages — A1 raw material supply, A2 transport to the factory, A3 manufacturing
   (the parts, then the assembly of the module), C1–C4 end of life, D beyond the system boundary (second use and recycling, shown APART and
   never taken off the total) ; GWP100 of IPCC AR6 ; the functional unit : one product (a shelf, a table — a module when the product assembles
   its own cells : unitOf), read per kWh of rated capacity only when the product carries cells. The use phase is
   out of the scope, and said so. Every value comes from lca_data.js with its source (lca_refs.js) and how it was read ; a value the tool
   supposes (a quantity not in the design, a distance, an energy of assembly) is an EXAMPLE until a person confirms it.
   What the project keeps (project.lca, one study) : the settings, what a person or an AI changed on a line, the lines added, the findings and
   recommendations an AI brought back, who validated. The lines themselves are computed each time from the product — so a point of the
   history keeps the study of its moment. Pure : no page ; the masses come from the kernel, given by the screen (modules/dfe.js). */

import { partCounts, finder } from "./asm_levels.js";
import { productBoards } from "../pcba/board_role.js";
import { material as matOf } from "../cad/materials.js";
import { MAT, PROC, GRID, CELL, PCBA, EOL, MOVE, BUILD, HOOKS, matFactor } from "./lca_data.js";
import { woodLines, woodCredits } from "./lca_wood.js";

export const STAGES = [
  { id: "A1", code: "A1", label: "Raw material supply", fr: "Matières premières et composants achetés, du berceau à la porte du fournisseur", color: "#a16207" },
  { id: "A2", code: "A2", label: "Transport to manufacturer", fr: "Transport des matières et des composants jusqu'à l'usine d'assemblage", color: "#64748b" },
  { id: "A3p", code: "A3", label: "Manufacturing — parts", fr: "Transformation en pièces finies, procédés spéciaux compris", color: "#2563eb" },
  { id: "A3a", code: "A3", label: "Manufacturing — assembly", fr: "Assemblage du produit et son contrôle (pour une batterie, l'essai de fin de ligne)", color: "#7c3aed" },
  { id: "C", code: "C1–C4", label: "End of life", fr: "Fin de vie : collecte, démontage, recyclage et élimination", color: "#dc2626" },
  { id: "D", code: "D", label: "Benefits beyond the system boundary", fr: "Réemploi, seconde vie, récupération d'énergie et recyclage : charges évitées, montrées à part, jamais soustraites du total", color: "#16a34a" },
];
export const stageOf = (id) => STAGES.find((s) => s.id === id) || null;
/** The three tags JP asked for : what is good for the environment, what is harmful (waste, loss), what is plainly noxious or toxic. */
export const TAGS = {
  eco: { label: "eco", fr: "favorable à l'environnement", icon: "leaf", color: "#16a34a" },
  waste: { label: "waste", fr: "néfaste : déchet, perte ou matière non récupérée", icon: "trash", color: "#a16207" },
  toxic: { label: "toxic", fr: "nocif ou toxique (classé CLP / GHS)", icon: "biohazard", color: "#dc2626" },
};
/** The words of the trade, in English, with their French : [English, French, what it is] — for the glossary of the Help (core/terms.js). */
export const LCA_TERMS = [["Life cycle assessment (LCA)", "analyse du cycle de vie (ACV)", "ISO 14040 / 14044 : les impacts d'un produit, de l'extraction des matières à sa fin de vie"],
  ["Design for Environment (DfE)", "écoconception", "concevoir en tenant compte des impacts du produit sur son cycle de vie"], ["Carbon footprint of a product (CFP)", "empreinte carbone d'un produit", "ISO 14067 : les gaz à effet de serre seuls, en kg CO2e"],
  ["Global warming potential (GWP100)", "potentiel de réchauffement global à 100 ans", "ce qu'un kg de gaz réchauffe, comparé au CO2 ; valeurs de l'IPCC AR6"], ["Functional unit", "unité fonctionnelle", "ce à quoi tout se rapporte : un produit (une étagère, une table), un module pour une batterie"],
  ["Cradle-to-gate", "du berceau à la porte", "de l'extraction à la sortie de l'usine du fournisseur"], ["Cradle-to-grave", "du berceau à la tombe", "jusqu'à la fin de vie"], ["System boundary", "frontière du système", "ce que l'analyse compte, et ce qu'elle laisse dehors"],
  ["Information module (A1–A3, C1–C4, D)", "module d'information", "les étapes nommées par EN 15804+A2"], ["Emission factor", "facteur d'émission", "kg CO2e par kg, par kWh, par m² ou par t·km"],
  ["Hotspot", "point chaud", "une ligne qui pèse lourd dans le total : là où se gagne l'impact"], ["Key findings", "constats clés", "ce qu'on retient de l'interprétation (ISO 14044)"],
  ["Avoided burden (module D credit)", "charge évitée", "ce que le recyclage ou une seconde vie évite à un autre système ; déclaré à part"], ["Second life (second use)", "seconde vie", "un module de traction réutilisé, par exemple en stockage stationnaire"],
  ["State of health (SoH)", "état de santé", "la capacité restante d'une batterie, rapportée à sa capacité neuve"], ["Black mass", "masse noire", "la poudre de cathode et d'anode tirée des cells broyées"],
  ["Hydrometallurgical recycling", "recyclage hydrométallurgique", "les métaux dissous puis séparés : nickel, cobalt, lithium"], ["Pyrometallurgical recycling", "recyclage pyrométallurgique", "au four : nickel, cobalt et cuivre en alliage, lithium perdu en scorie"],
  ["Buy-to-fly ratio", "rapport achat / pièce finie", "la matière achetée divisée par la matière de la pièce : le reste devient copeaux"], ["Swarf (machining chips)", "copeaux d'usinage", "la matière enlevée à l'usinage"],
  ["Environmental product declaration (EPD)", "déclaration environnementale de produit", "les données vérifiées d'un fabricant, qui remplacent une valeur typique"], ["Battery passport", "passeport de batterie", "le registre numérique d'une batterie demandé par le règlement (UE) 2023/1542"],
  ["Grid carbon intensity (electricity mix)", "intensité carbone du réseau (mix électrique)", "kg CO2e par kWh d'électricité, selon le pays"], ["Wire bond", "wirebond (fil soudé)", "un fil fin soudé par ultrasons entre une cell et le busbar"],
  ["Glob-top encapsulant", "enrobage en goutte", "une goutte de résine qui protège un wirebond"], ["WEEE", "DEEE", "déchets d'équipements électriques et électroniques"]];
/** A light by share of the total : red is a hotspot. */
export const lightOf = (share) => (share >= 0.2 ? "red" : share >= 0.05 ? "orange" : "green");
export const LIGHTS = { red: { fr: "hotspot (≥ 20 % du total)", color: "#dc2626" }, orange: { fr: "notable (5 à 20 %)", color: "#d97706" }, green: { fr: "mineur (< 5 %)", color: "#16a34a" } };

/** The settings of a study, and what they mean. Every one is a choice of the project, kept in project.lca. */
export const DEFAULTS = { unit: "", scope: "", cellsGrid: "asia", partsGrid: "world", buildGrid: "qc", encapsulant: "silicone", bonds: true, eol: "hydro", secondLife: true, slShare: 0.5, slSoh: 0.8, transport: true, woodEol: "mix" };
export const CHOICES = {
  cellsGrid: { label: "Cells — electricity mix of the maker", fr: "Électricité de l'usine des cells", options: ["asia", "world", "ca"] },
  partsGrid: { label: "Parts — electricity mix of the processes", fr: "Électricité des procédés des pièces", options: ["world", "asia", "qc"] },
  buildGrid: { label: "Assembly — electricity mix", fr: "Électricité de l'assemblage", options: ["qc", "world", "asia"] },
  encapsulant: { label: "Wire bond encapsulant", fr: "Encapsulant des wirebonds", options: ["silicone", "epoxy", "pu", "none"] },
  eol: { label: "Recycling route of the cells", fr: "Filière de recyclage des cells", options: ["hydro", "pyro"] },
  woodEol: { label: "End of life of the wood", fr: "Fin de vie du bois", options: ["mix", "landfill", "burn", "reuse"] },
};

/** The functional unit (JP, 12 décembre 2026 : la DFE d'un meuble en bois — « un module » ne lui va pas) : what everything is reported to. A product
    that assembles its own cells is « un module » ; anything else « un produit », or the words a person typed (settings.unit : « une étagère »).
    The reading per kWh is only for a product that carries cells (kwh). → { one (« une étagère »), noun (« étagère »), per (« par étagère »), kwh, battery } */
export function unitOf(inv, settings = {}) {
  const typed = String((settings && settings.unit) || "").trim().replace(/\s+/g, " ").slice(0, 60), base = inv && inv.pack ? "module" : "produit";
  const noun = typed ? typed.replace(/^(?:une|un|les|le|la)\s+|^l['’]/i, "") || typed : base;
  return { one: typed || `un ${base}`, noun, per: `par ${noun}`, kwh: !!(inv && inv.kwh > 0), battery: !!(inv && inv.pack), typed: !!typed };
}
export const capFirst = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);

/* ---------- the study the project keeps ---------- */
/** The study of the project, read with its defaults. → { id, settings, lines (changes by key), extra, findings, recommendations, references, validated, ai } */
export function studyOf(project) {
  const s = (project && Array.isArray(project.lca) && project.lca[0]) || {};
  return { id: s.id || "LCA-1", name: s.name || "Analyse du cycle de vie", settings: { ...DEFAULTS, ...(s.settings || {}) }, lines: s.lines || {}, extra: s.extra || [], findings: s.findings || [], recommendations: s.recommendations || [], references: s.references || [], validated: s.validated || null, ai: s.ai || null, buy: s.buy || [] };
}
/** The study, made in the project if it is not there — to be called inside one step of the store. */
export function ensureStudy(project) {
  if (!Array.isArray(project.lca)) project.lca = [];
  if (!project.lca[0]) project.lca.push({ id: "LCA-1", name: "Analyse du cycle de vie", settings: {}, lines: {}, extra: [] });
  const s = project.lca[0]; s.settings = s.settings || {}; s.lines = s.lines || {}; s.extra = s.extra || []; return s;
}
export function setSetting(project, key, value) { const s = ensureStudy(project); if (!(key in DEFAULTS)) return null; s.settings[key] = value; return s; }
/** What a person changes on a line : its quantity, its factor, its source, a note — or « confirmed » (the example becomes a value). */
export function setLine(project, key, patch) { const s = ensureStudy(project), was = s.lines[key] || {}; s.lines[key] = { ...was, ...patch, by: patch.by || "person" }; return s.lines[key]; }
export function dropLine(project, key) { const s = ensureStudy(project); delete s.lines[key]; return s; }
/** A person validates : the lines given (all when none) lose their « to confirm » ; their name and the day go on the study. */
export function validate(project, by, keys = null, when = new Date().toISOString()) {
  const s = ensureStudy(project);
  for (const [k, v] of Object.entries(s.lines)) if (!keys || keys.includes(k)) s.lines[k] = { ...v, sure: true };
  for (const x of s.extra) if (!keys || keys.includes(x.key)) x.sure = true;
  for (const b of s.buy || []) if (!keys || keys.includes(b.id)) { for (const m of b.materials || []) m.sure = true; if (b.published) b.published.sure = true; if (b.by === "ai") b.by = "person"; }
  s.validated = { by: String(by || "").trim(), when, keys: keys ? keys.length : "all" };
  return s;
}

/* ---------- the scope : what the analysis counts ---------- */
/** The assembly analysed : the one the study names, else the one named like the project, else the top assembly that holds the most parts. */
export function scopeOf(project, settings = DEFAULTS) {
  const asms = (project && project.assemblies) || [], find = finder(project), inner = new Set(asms.flatMap((a) => (a.instances || []).map((i) => i.asm).filter(Boolean)));
  const named = asms.find((a) => a.id === settings.scope) || asms.find((a) => (a.name || "").trim() && a.name === (project && project.name)) || null;
  const tops = asms.filter((a) => !inner.has(a.id)), size = (a) => [...partCounts(a, find).values()].reduce((s, n) => s + n, 0);
  const asm = named || [...tops].sort((a, b) => size(b) - size(a))[0] || asms[0] || null;
  return { asm, counts: asm ? partCounts(asm, find) : new Map((project && project.parts || []).map((p) => [p.id, 1])), tops };
}
const kindOf = (p) => (p.family === "cell" || p.material === "LI-ION-CELL" ? "cell" : p.family === "pcb" || p.process === "pcb" ? "pcb" : p.process === "purchased" && /electrical|connector/.test(p.family || "") ? "component" : "part");
const kwhOf = (p) => { const L = p.library || {}, ah = Array.isArray(L.capacity) ? L.capacity[L.capacity.length - 1] : L.capacity, v = L.vNom; return ah > 0 && v > 0 ? (ah * v) / 1000 : 0; };

/* ---------- the inventory ---------- */
/** The lines of the life cycle, computed from the product. o : { masses: { partId: { g, raw (g of stock, a machined part) } }, study (studyOf) , alt (what an
    alternative changes : { settings, factors: { id: value } }) }. A line : { key, stage, ref, item, term, qty, unit, factor, fu, kg, src, how, sure, tags, why }.
    → { lines, scope, kwh, kg (mass of the module), notes, missing (parts without a mass) } */
export function lcaInventory(project, o = {}) {
  const study = o.study || studyOf(project), alt = o.alt || {}, set = { ...study.settings, ...(alt.settings || {}) }, F = (id, v) => (alt.factors && alt.factors[id] !== undefined ? alt.factors[id] : v);
  const sc = scopeOf(project, set), parts = new Map(((project && project.parts) || []).map((p) => [p.id, p])), masses = o.masses || {}, lines = [], notes = [], missing = [];
  const grid = (g) => F(`grid:${g}`, (GRID[g] || GRID.world).v);
  const push = (l) => { const kg = l.qty * l.factor * (l.sign || 1); lines.push({ sure: true, tags: [], ...l, kg }); };
  let kwh = 0, massKg = 0, recovered = [];
  const boards = productBoards(project), twinOf = new Map(boards.map((b) => [b.part, b])), unmounted = boards.filter((b) => !sc.counts.has(b.part));
  for (const [id, n] of sc.counts) {
    const p = parts.get(id); if (!p || !n) continue;
    const k = kindOf(p), m = masses[id] || {}, gEach = m.g || (p.library && Array.isArray(p.library.mass) ? p.library.mass[0] : 0);
    if (k === "component" && p.material === "FR4" && unmounted.length) { notes.push(`${id} est un volume réservé : la carte ${unmounted.map((b) => b.id).join(", ")} le remplace dans l'analyse.`); continue; }
    if (!gEach) { missing.push(id); continue; }
    const kgAll = (gEach * n) / 1000, raw0 = m.raw && m.raw > gEach ? (m.raw * n) / 1000 : 0, rawAll = alt.nearNet && raw0 ? Math.min(raw0, kgAll * alt.nearNet) : raw0; massKg += kgAll;
    const name = `${id}${p.name ? ` — ${p.name}` : ""}${n > 1 ? ` (× ${n})` : ""}`;
    if (k === "cell") {
      const e = kwhOf(p) * n; kwh += e; const C = CELL[set.cellsGrid] || CELL.asia;
      push({ key: `A1:cell:${id}`, stage: "A1", ref: id, item: `Cells — ${name}`, term: "Li-ion cell, cradle-to-gate", qty: e, unit: "kWh", factor: F(`cell:${set.cellsGrid}`, C.v), fu: "kg CO2e/kWh", src: C.src, how: C.how, tags: ["toxic"], why: `${HOOKS.cell.why} ${C.note || ""}`.trim() });
      if (set.transport) push({ key: `A2:cell:${id}`, stage: "A2", ref: id, item: `Transport des cells — ${MOVE.sea.fr}`, term: "Sea freight", qty: (kgAll / 1000) * MOVE.sea.km, unit: "t·km", factor: F("move:sea", MOVE.sea.v), fu: "kg CO2e/t·km", src: MOVE.sea.src, how: MOVE.sea.how, sure: false, why: `Distance d'exemple (${MOVE.sea.km} km, Asie → Québec) : à entrer d'après le fournisseur.` });
      eolCells(push, id, name, kgAll, e, set, F); recovered.push({ id, kind: "cell", kg: kgAll, kwh: e });
      continue;
    }
    if (k === "pcb") {
      const b = twinOf.get(id); pcbaLines(push, id, name, b, p, n, kgAll, set, F, grid); recovered.push({ id, kind: "pcba", kg: kgAll }); continue;
    }
    const wm = matOf(p.material);
    if (k === "part" && wm && wm.cls === "wood") { woodLines({ push, F, grid, set, recovered, m, n }, p, wm, name, kgAll); continue; }
    partLines(push, p, name, k, kgAll, rawAll, set, F, grid, recovered, alt.nearNet && raw0 ? "near" : m.rawFrom);
  }
  for (const b of unmounted) { const tw = parts.get(b.part), g = (masses[b.part] || {}).g; if (!tw || !g) { if (tw) missing.push(b.part); continue; } massKg += g / 1000; notes.push(`La carte ${b.id} n'est pas montée dans ${sc.asm ? sc.asm.id : "l'assemblage"} : elle est comptée une fois.`); pcbaLines(push, b.part, `${b.part} — ${b.name || b.id} (hors assemblage)`, b, tw, 1, g / 1000, set, F, grid); recovered.push({ id: b.part, kind: "pcba", kg: g / 1000 }); }
  /* a battery PACK worth its words (v0.287.0 — the audit of the Rover : wirebonds and « module » on a robot) : cells the product assembles
     itself ; a finished battery pack bought as one part (`library.pack`, a robot's LiPo) is a part — no wirebonds, no end-of-line cycle,
     the product's own words. Cells are bought in both cases : what they are bought AS says it. */
  const pack = [...sc.counts].some(([id]) => { const q = parts.get(id); return q && kindOf(q) === "cell" && !(q.library && q.library.pack); });
  if (set.bonds && pack) bondLines(push, sc.counts, parts, set, F, grid);
  /* the module put together : its energy at the assembly, its end-of-line test */
  const woody = !pack && !kwh && lines.some((l) => /^C:wood-/.test(l.key)), B = pack ? BUILD.energy : woody ? BUILD.wood : BUILD.product, G = GRID[set.buildGrid] || GRID.world;
  push({ key: "A3a:build", stage: "A3a", ref: sc.asm ? sc.asm.id : "", item: `${pack ? "Assemblage du module" : "Assemblage du produit"} — ${B.fr} (valeur d'exemple)`, term: pack ? "Module assembly" : "Product assembly", qty: F("build:kwh", B.kwh), unit: "kWh", factor: grid(set.buildGrid), fu: "kg CO2e/kWh", src: G.src, how: G.how, sure: false, tags: set.buildGrid === "qc" ? ["eco"] : [], why: `${B.why} Mix : ${G.fr}.` });
  if (kwh && pack) push({ key: "A3a:eol-test", stage: "A3a", ref: sc.asm ? sc.asm.id : "", item: "Essai de fin de ligne — un cycle de charge et de décharge", term: "End-of-line test", qty: kwh * BUILD.test.loss, unit: "kWh", factor: grid(set.buildGrid), fu: "kg CO2e/kWh", src: (GRID[set.buildGrid] || GRID.world).src, how: (GRID[set.buildGrid] || GRID.world).how, sure: false, why: BUILD.test.why });
  /* beyond the boundary : what the second use and the recycling avoid (module D) */
  creditLines(push, recovered, kwh, set, F);
  /* what the project or an AI changed, and what it added */
  for (const l of lines) { const c = study.lines[l.key]; if (!c) continue; Object.assign(l, pickLine(c)); l.changed = c.by || "person"; l.kg = l.qty * l.factor * (l.sign || 1); }
  for (const x of study.extra) if (x && x.on !== false && Number.isFinite(+x.qty) && Number.isFinite(+x.factor)) push({ ...pickLine(x), key: x.key, stage: STAGES.some((s) => s.id === x.stage) ? x.stage : "A1", item: x.item || x.key, unit: x.unit || "kg", fu: x.fu || "kg CO2e/kg", qty: +x.qty, factor: +x.factor, sign: x.stage === "D" ? -1 : 1, added: x.by || "person", sure: !!x.sure });
  const inv = { lines, scope: sc, kwh, kg: massKg, notes, missing, pack }; inv.unit = unitOf(inv, set);
  return inv;
}
const RAW_FROM = { stock: "Matière première de la gamme", bbox: "Brut estimé par la boîte englobante de la pièce (aucun brut déclaré : un exemple)", near: "Brut proche de la forme (alternative)" };
const MACHINED = new Set(["cnc_milling", "cnc_turning"]);
/** What the kernel gives, made into the mass of a part and of its stock. A machined part with no stock declared starts from its bounding box — a choice
    of the tool, said on the line. → { g, raw, rawFrom } */
export function massOfBuilt(spec, built) {
  if (!built || !(built.mass > 0)) return null;
  const st = built.facts && built.facts.stock, m = matOf(spec.material), rho = m ? m.rho : 0, b = built.bbox || [];
  /* the surface and the envelope, for a finish (v0.386.0 : the paint of a wood part, cad/wood_finish.js finishArea) */
  const area = (built.bodies || []).reduce((s, x) => s + (x.area || 0), 0) || null, dims = b.length === 6 ? [b[3] - b[0], b[4] - b[1], b[5] - b[2]].map(Math.abs) : null, more = { ...(area ? { area } : {}), ...(dims ? { dims } : {}) };
  if (st && st.rawVolume && rho) return { g: built.mass, raw: (st.rawVolume * rho) / 1000, rawFrom: "stock", ...more };
  if (MACHINED.has(spec.process) && rho && b.length === 6) { const v = Math.abs((b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2])); if (v > 0) return { g: built.mass, raw: Math.max(built.mass, (v * rho) / 1000), rawFrom: "bbox", ...more }; }
  return { g: built.mass, ...more };
}
const pickLine = (c) => Object.fromEntries(Object.entries(c).filter(([k]) => ["qty", "factor", "src", "how", "sure", "tags", "why", "item", "term", "note"].includes(k) && c[k] !== undefined));

function partLines(push, p, name, k, kgAll, rawAll, set, F, grid, recovered, rawFrom) {
  const id = p.id, mat = matOf(p.material), mf = matFactor(p.material, mat), proc = PROC[p.process] || PROC.purchased, scrap = proc.scrap || 0;
  const input = rawAll || kgAll * (1 + scrap), tagsA1 = [...(mf.tags || [])];
  if (k === "component") {      // a bought electromechanical part : its own factor covers its materials ; its end of life is the WEEE stream
    push({ key: `A1:comp:${id}`, stage: "A1", ref: id, item: `Composant électromécanique — ${name}`, term: "Electromechanical component", qty: kgAll, unit: "kg", factor: F("comp:em", HOOKS.component.v), fu: "kg CO2e/kg", src: HOOKS.component.src, how: HOOKS.component.how, sure: false, why: HOOKS.component.why });
    const w = EOL.weee; push({ key: `C:comp:${id}`, stage: "C", ref: id, item: `${w.fr} — ${name}`, term: w.term, qty: kgAll, unit: "kg", factor: w.v, fu: "kg CO2e/kg", src: w.src, how: w.how, sure: false, tags: w.tags, why: w.why }); return;
  }
  push({ key: `A1:mat:${id}`, stage: "A1", ref: id, mat: p.material, item: `${mat ? mat.name : p.material} — ${name}`, term: mf.term || (mat ? mat.name : p.material), qty: input, unit: "kg", factor: F(`mat:${p.material}`, mf.v), fu: "kg CO2e/kg", src: mf.src, how: mf.how, sure: mf.sure !== false, tags: tagsA1,
    why: `${rawAll ? `${RAW_FROM[rawFrom] || RAW_FROM.stock} : ${round(rawAll, 3)} kg pour ${round(kgAll, 3)} kg de pièce (buy-to-fly ${round(rawAll / kgAll, 1)}). ` : scrap ? `Pièce + ${Math.round(scrap * 100)} % de chute (${proc.fr}). ` : ""}${mf.why || ""}`.trim() });
  const energy = proc.kwh ? (proc.per === "removed" ? Math.max(0, input - kgAll) : input) * proc.kwh : 0;
  /* a bought part is made at its supplier : that energy is part of its supply (A1), never the product's own manufacturing (A3) — and its words
     follow its material (v0.287.0 — the audit of the Rover : stamping and laser welding on ABS wheels) ; the key stays, an edit kept on it too */
  const bought = proc === PROC.purchased, cls = mat && mat.cls, made = !bought ? proc.label : cls === "metal" ? "Forming at the supplier (cutting, bending, welding)" : cls === "plastic" || cls === "elastomer" ? "Moulding at the supplier" : "Manufacturing at the supplier";
  if (energy) push({ key: `A3p:proc:${id}`, stage: bought ? "A1" : "A3p", ref: id, item: `${made} — ${name}`, term: made, qty: energy, unit: "kWh", factor: grid(set.partsGrid), fu: "kg CO2e/kWh", src: proc.src, how: proc.how, sure: proc.sure !== false, tags: [...(proc.tags || [])], why: `${proc.why || ""} ${round(proc.kwh, 2)} kWh/kg ${proc.per === "removed" ? "de matière enlevée" : "transformé"} ; mix : ${(GRID[set.partsGrid] || GRID.world).fr}.`.trim() });
  if (rawAll > kgAll) push({ key: `A3p:chips:${id}`, stage: "A3p", ref: id, item: `Copeaux d'usinage — ${name}`, term: "Machining chips (swarf)", qty: rawAll - kgAll, unit: "kg", factor: 0, fu: "kg CO2e/kg", src: "dfe-own", how: "own", tags: mf.recycle ? ["eco", "waste"] : ["waste"], why: `${round(rawAll - kgAll, 3)} kg enlevés : la matière est produite pour être jetée en copeaux. ${mf.recycle ? "Les copeaux d'un métal se recyclent (crédit en D)." : ""}`.trim() });
  for (const h of HOOKS.finishes) if (h.test(p, mat)) push({ key: `A3p:${h.id}:${id}`, stage: "A3p", ref: id, item: `${h.label} — ${name}`, term: h.label, qty: kgAll, unit: "kg", factor: F(`fin:${h.id}`, h.v), fu: "kg CO2e/kg", src: h.src, how: h.how, sure: false, tags: h.tags, why: h.why });
  const e = EOL.materials[mf.eol] || EOL.materials.mixed;
  push({ key: `C:mat:${id}`, stage: "C", ref: id, item: `${e.fr} — ${name}`, term: e.term, qty: kgAll, unit: "kg", factor: e.carbon ? round(e.carbon * 44 / 12 * (mf.fossil ?? 1), 3) : e.v, fu: "kg CO2e/kg", src: e.src, how: e.how, sure: e.sure !== false, tags: e.tags, why: e.carbon ? `${e.why} Carbone fossile : ${Math.round(e.carbon * 100)} % de la masse${mf.fossil !== undefined && mf.fossil !== 1 ? ` × ${mf.fossil} (charge minérale)` : ""} → × 44/12 en CO2.` : e.why });
  if (mf.recycle) recovered.push({ id, kind: "mat", material: p.material, kg: kgAll + (rawAll > kgAll ? rawAll - kgAll : 0), mf });
}
function pcbaLines(push, id, name, b, part, n, kgAll, set, F, grid) {
  const size = (b && b.board && b.board.size) || (part.pcb && part.pcb.size) || [0, 0], layers = (b && b.board && b.board.layers) || 2, area = (size[0] * size[1] / 1e6) * n;
  const L = layers >= 6 ? 6 : layers >= 4 ? 4 : 2, comps = (b && (b.parts || []).length) || ((part.pcb && part.pcb.components) || []).length, finish = b && b.board && b.board.finish;
  push({ key: `A1:pcba:${id}`, stage: "A1", ref: id, item: `Carte peuplée ${layers} couches${comps ? `, ${comps} composants` : ""} — ${name}`, term: "Populated PCB (PCBA)", qty: kgAll, unit: "kg", factor: F(`pcba:${L}`, PCBA.board[L]), fu: "kg CO2e/kg", src: PCBA.src, how: PCBA.how, tags: ["toxic", "waste"], why: `${Math.round(area * 1e4 * 10) / 10} cm² de carte, ${round(kgAll * 1000, 1)} g. ${PCBA.why}` });
  if (/ENIG/i.test(finish || "")) push({ key: `A3p:enig:${id}`, stage: "A3p", ref: id, item: `Finition ENIG — ${name}`, term: "ENIG (electroless nickel immersion gold)", qty: area, unit: "m²", factor: 0, fu: "kg CO2e/m² (compris dans la carte)", src: PCBA.enig.src, how: PCBA.enig.how, tags: ["toxic"], why: PCBA.enig.why });
  push({ key: `A3p:smt:${id}`, stage: "A3p", ref: id, item: `Assemblage SMT, refusion sans plomb — ${name}`, term: "SMT assembly (SAC reflow)", qty: area, unit: "m²", factor: 0, fu: "kg CO2e/m² (compris dans la carte)", src: PCBA.smt.src, how: PCBA.smt.how, tags: ["eco"], why: PCBA.smt.why });
  const e = EOL.weee; push({ key: `C:pcba:${id}`, stage: "C", ref: id, item: `${e.fr} — ${name}`, term: e.term, qty: kgAll, unit: "kg", factor: e.v, fu: "kg CO2e/kg", src: e.src, how: e.how, sure: e.sure !== false, tags: e.tags, why: e.why });
}
function eolCells(push, id, name, kgAll, kwh, set, F) {
  const r = EOL.cells[set.eol] || EOL.cells.hydro;
  push({ key: `C:cell:${id}`, stage: "C", ref: id, item: `${r.fr} — ${name}`, term: r.term, qty: kgAll, unit: "kg", factor: F(`eol:${set.eol}`, r.v), fu: "kg CO2e/kg", src: r.src, how: r.how, sure: r.sure !== false, tags: r.tags, why: r.why });
}
function bondLines(push, counts, parts, set, F, grid) {
  const cells = [...counts].filter(([id]) => { const p = parts.get(id); return p && kindOf(p) === "cell"; }).reduce((s, [, n]) => s + n, 0); if (!cells) return;
  const W = HOOKS.bonds, wire = cells * W.perCell * W.gEach / 1000;
  push({ key: "A1:bonds", stage: "A1", ref: "", item: `Wirebonds aluminium — ${cells * W.perCell} fils (hypothèse, pas encore dans le design)`, term: "Aluminium wire bonds", qty: wire, unit: "kg", factor: F("mat:AL-WIRE", MAT["AL6061-T6"].v), fu: "kg CO2e/kg", src: MAT["AL6061-T6"].src, how: MAT["AL6061-T6"].how, sure: false, tags: [], why: W.why });
  push({ key: "A3p:bonding", stage: "A3p", ref: "", item: "Wire bonding ultrasonique", term: "Ultrasonic wire bonding", qty: cells * W.perCell * W.kwhEach, unit: "kWh", factor: grid(set.buildGrid), fu: "kg CO2e/kWh", src: W.src, how: W.how, sure: false, tags: ["eco"], why: W.bondWhy });
  const E = HOOKS.encapsulants[set.encapsulant]; if (!E) return;
  const kg = cells * W.perCell * E.gEach / 1000;
  push({ key: "A1:encapsulant", stage: "A1", ref: "", item: `Encapsulant ${E.label} des wirebonds (hypothèse)`, term: E.label, qty: kg, unit: "kg", factor: F(`mat:${E.mat}`, MAT[E.mat].v), fu: "kg CO2e/kg", src: MAT[E.mat].src, how: MAT[E.mat].how, sure: false, tags: E.tags, why: E.why });
  push({ key: "A3p:cure", stage: "A3p", ref: "", item: `Dépose et cuisson de l'encapsulant ${E.label}`, term: E.cure, qty: kg * E.kwhKg, unit: "kWh", factor: grid(set.buildGrid), fu: "kg CO2e/kWh", src: E.src, how: E.how, sure: false, tags: [], why: E.cureWhy });
  const e = EOL.materials[E.eol]; push({ key: "C:encapsulant", stage: "C", ref: "", item: `${e.fr} — encapsulant ${E.label}`, term: e.term, qty: kg, unit: "kg", factor: e.carbon ? round(e.carbon * 44 / 12, 3) : e.v, fu: "kg CO2e/kg", src: e.src, how: e.how, sure: false, tags: e.tags, why: e.why });
}
function creditLines(push, recovered, kwh, set, F) {
  woodCredits(push, recovered, F);
  const bySet = new Map();
  for (const r of recovered.filter((x) => x.kind === "mat")) { const k = r.mf.recycle; bySet.set(k, (bySet.get(k) || 0) + r.kg); }
  for (const [k, kg] of bySet) { const c = EOL.credits[k]; if (c) push({ key: `D:${k}`, stage: "D", ref: "", item: `Recyclage — ${c.fr}`, term: c.term, qty: kg * c.rate, unit: "kg", factor: F(`credit:${k}`, c.v), fu: "kg CO2e/kg évité", src: c.src, how: c.how, sure: c.sure !== false, sign: -1, tags: ["eco"], why: `${Math.round(c.rate * 100)} % récupéré. ${c.why}` }); }
  const cellKg = recovered.filter((x) => x.kind === "cell").reduce((s, x) => s + x.kg, 0), sl = set.secondLife ? Math.max(0, Math.min(1, +set.slShare || 0)) : 0;
  if (cellKg && kwh) { const c = EOL.credits.cells; push({ key: "D:cells", stage: "D", ref: "", item: `Recyclage des cells — ${c.fr}`, term: c.term, qty: kwh, unit: "kWh", factor: F(`credit:cells:${set.eol}`, c.by[set.eol] || c.by.hydro), fu: "kg CO2e/kWh évité", src: c.src, how: c.how, sure: c.sure !== false, sign: -1, tags: ["eco"], why: c.why }); }
  if (kwh && sl) { const S = EOL.secondLife; push({ key: "D:second-life", stage: "D", ref: "", item: `Second use — stockage stationnaire (${Math.round(sl * 100)} % des modules, ${Math.round((+set.slSoh || 0.8) * 100)} % de SoH)`, term: "Second life (stationary storage)", qty: kwh * sl * (+set.slSoh || 0.8), unit: "kWh", factor: F("credit:second-life", S.v), fu: "kg CO2e/kWh évité", src: S.src, how: S.how, sure: false, sign: -1, tags: ["eco"], why: S.why }); }
  const pcba = recovered.filter((x) => x.kind === "pcba").reduce((s, x) => s + x.kg, 0); if (pcba) { const c = EOL.credits.pcba; push({ key: "D:pcba", stage: "D", ref: "", item: `Recyclage des cartes — ${c.fr}`, term: c.term, qty: pcba, unit: "kg", factor: F("credit:pcba", c.v), fu: "kg CO2e/kg évité", src: c.src, how: c.how, sure: false, sign: -1, tags: ["eco"], why: c.why }); }
}
export const round = (v, d = 2) => (Number.isFinite(v) ? Math.round(v * 10 ** d) / 10 ** d : v);

/* ---------- the totals, the hotspots ---------- */
/** → { byStage: { A1: kg, … }, total (A1 to C4, kg CO2e), credits (D, a negative number), perKwh, perKg, hotspots: [line + { share, light }], tags: { eco, waste, toxic }, unsure } */
export function lcaTotals(inv) {
  const byStage = Object.fromEntries(STAGES.map((s) => [s.id, 0]));
  for (const l of inv.lines) byStage[l.stage] = (byStage[l.stage] || 0) + l.kg;
  const total = STAGES.filter((s) => s.id !== "D").reduce((s, x) => s + byStage[x.id], 0), credits = byStage.D;
  const hotspots = inv.lines.filter((l) => l.stage !== "D" && l.kg > 0).map((l) => ({ ...l, share: total > 0 ? l.kg / total : 0 })).map((l) => ({ ...l, light: lightOf(l.share) })).sort((a, b) => b.kg - a.kg);
  const tags = { eco: 0, waste: 0, toxic: 0 }; for (const l of inv.lines) for (const t of l.tags || []) if (t in tags) tags[t]++;
  /* GWP-biogenic, APART (EN 15804+A2) : the carbon the wood took from the air (A1, negative) and what the end of life gives back (C) — never in the total */
  const bioBy = Object.fromEntries(STAGES.map((s) => [s.id, 0])); for (const l of inv.lines) if (Number.isFinite(l.bio)) bioBy[l.stage] = (bioBy[l.stage] || 0) + l.bio;
  const bio = { byStage: bioBy, total: STAGES.filter((s) => s.id !== "D").reduce((s, x) => s + bioBy[x.id], 0), stored: -Math.min(0, bioBy.A1), any: inv.lines.some((l) => Number.isFinite(l.bio) && l.bio !== 0) };
  return { bio, byStage, total, credits, net: total + credits, perKwh: inv.kwh > 0 ? total / inv.kwh : null, perKg: inv.kg > 0 ? total / inv.kg : null, hotspots, tags, unsure: inv.lines.filter((l) => l.sure === false).length };
}
/** The rows of the synthesis table : one per stage, with its share, its main contributors, its tags and its sources. → [{ stage, kg, share, perKwh, top: [line], tags, srcs }] */
export function lcaSynthesis(inv, tot = lcaTotals(inv)) {
  return STAGES.map((s) => { const ls = inv.lines.filter((l) => l.stage === s.id).sort((a, b) => Math.abs(b.kg) - Math.abs(a.kg)), tags = [...new Set(ls.flatMap((l) => l.tags || []))];
    return { stage: s, kg: tot.byStage[s.id], share: s.id === "D" || tot.total <= 0 ? null : tot.byStage[s.id] / tot.total, perKwh: inv.kwh > 0 ? tot.byStage[s.id] / inv.kwh : null, top: ls.slice(0, 3), tags, srcs: [...new Set(ls.map((l) => l.src).filter(Boolean))], n: ls.length }; });
}
