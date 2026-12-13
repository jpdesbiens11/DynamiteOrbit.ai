/* DynamiteOrbit.ai — DfE : the round trip with an AI for the life cycle assessment (JP, 28 novembre 2026 : « un mode d'export des données requis pour
   envoyer vers l'IA le contenu du projet en détail (au pire un zip de tout), un prompt pour demander l'analyse du cycle de vie et sa mise à jour si
   tu partages une base existante, une fonction pour ramener un résultat de cette analyse et la remettre en mémoire pour voir ces résultats à
   l'écran »). The package : the brief (consigne_acv.md), the inventory as the tool computed it (JSON and CSV, every line with its key), the study
   the project keeps (the base to update), the references, the format of the answer — and the whole product, as the Écosystème packs it
   (produit/…). The answer : one JSON document « dynamiteorbit/lca@1 » ; it is READ, checked, previewed line by line, then applied in one undoable
   step and written in the journal of the answers of AI ; every value it brings stays « to confirm » until a person validates.
   The tool calls no AI. Pure : no page. */

import { STAGES, TAGS, ensureStudy, round, studyOf, unitOf } from "./lca.js";
import { refList } from "./lca_refs.js";
import { skillsBlock, skillFilesOf } from "./skills_prompt.js";
import { BUY_KINDS, BUY_MATERIALS } from "./lca_buy.js";

export const LCA_FORMAT = "dynamiteorbit/lca@1";
const HOWS = ["read", "page", "excerpt", "typed", "usual", "own", "unread"];
const csvCell = (v) => { const s = String(v ?? ""); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const lineOut = (l) => ({ key: l.key, stage: l.stage, item: l.item, term: l.term || "", qty: round(l.qty, 6), unit: l.unit, factor: round(l.factor, 6), factorUnit: l.fu, kgco2e: round(l.kg, 4), ...(Number.isFinite(l.bio) ? { gwpBiogenic: round(l.bio, 4) } : {}), source: l.src || "", how: l.how || "", sure: l.sure !== false, tags: l.tags || [], why: l.why || "" });

/** The brief given to the assistant. ctx : { inv, tot, update (a study already exists with values from a person or an AI), skills (loaded : core/skills_prompt.js
    promptSkillIds("dfe")), skillDir (their folder in the package ; none : the text alone) } → markdown */
export function lcaPrompt(project, ctx) {
  const { inv, tot } = ctx, s = studyOf(project), U = inv.unit || unitOf(inv, s.settings), update = ctx.update ?? (Object.keys(s.lines).length > 0 || s.extra.length > 0 || !!s.ai);
  return [`# Consigne — analyse du cycle de vie (GES) de « ${(project && project.name) || "projet"} »`, "",
    update ? "**Mise à jour** : le projet a déjà une analyse (`acv_en_cours.json`). Garde ce qui est juste, corrige ce qui ne l'est pas, dis pourquoi, ligne par ligne." : "**Première analyse** : l'outil a rempli ce qu'il sait (`inventaire_acv.json`) ; à toi de l'éprouver et de la compléter.", "",
    "## Méthode — à tenir", "",
    "- Cadre : ISO 14040 / ISO 14044 ; empreinte carbone : ISO 14067 ; étapes : modules d'information de EN 15804+A2 — A1 matières premières, A2 transport vers l'usine, A3 fabrication (pièces, puis assemblage), C1–C4 fin de vie, D au-delà des frontières du système (réemploi, seconde vie, recyclage) déclaré à part, jamais soustrait du total.",
    `- Indicateur : GWP100, IPCC AR6 (kg CO2e) ; le carbone biogénique du bois (champ « gwpBiogenic ») est déclaré à part, jamais soustrait. Unité fonctionnelle : ${U.one}${U.kwh ? " ; aussi par kWh de capacité nominale" : ""}. Phase d'utilisation exclue.`,
    `- Périmètre : l'assemblage ${inv.scope.asm ? `${inv.scope.asm.id} « ${inv.scope.asm.name || ""} »` : "(aucun)"} ; ${round(inv.kg, 2)} kg comptés${U.kwh ? `, ${round(inv.kwh, 3)} kWh` : ""}. Total de l'outil : ${round(tot.total, 1)} kg CO2e (A1–C4), D = ${round(tot.credits, 1)} kg CO2e.`,
    U.kwh ? `- Réglages : électricité des cells « ${s.settings.cellsGrid} », des pièces « ${s.settings.partsGrid} », de l'assemblage « ${s.settings.buildGrid} » ;${U.battery ? ` encapsulant des wirebonds « ${s.settings.encapsulant} » (hypothèse : pas encore dans le design) ;` : ""} recyclage des cells « ${s.settings.eol} » ; second use ${s.settings.secondLife ? `${Math.round(s.settings.slShare * 100)} % des batteries` : "non"}.` : `- Réglages : électricité des procédés des pièces « ${s.settings.partsGrid} », de l'assemblage « ${s.settings.buildGrid} ». Pas de batterie.`, "",
    "## Ce que je te demande", "",
    "1. Lis `inventaire_acv.json` : chaque ligne a une clé (`key`), une quantité, un facteur et sa source. Vérifie chaque facteur contre une source PUBLIQUE et nomme-la (titre, éditeur, année, URL). Dis honnêtement comment tu l'as lue : `read` (le document lui-même), `page` (la page de présentation), `excerpt` (un résumé), `usual` (valeur d'usage), `unread`. N'invente aucun nombre ni aucune page.",
    `2. Les procédés spéciaux : dis leur caractère environnemental (énergie, chutes, émissions, substances) — ${U.battery ? "injection, extrusion, usinage, soudage laser, wire bonding, encapsulation, finitions (zingage, ENIG), reflow" : "ceux des pièces du produit (sciage, perçage, découpe laser, injection, usinage, finitions…)"}.`,
    "3. Ajoute ce qui manque (emballage, pâte thermique, visserie, colle si tu en vois une) avec une clé nouvelle `new:<nom>`, son étape et sa source.",
    `4. Tague chaque ligne : ${Object.entries(TAGS).map(([k, t]) => `\`${k}\` — ${t.fr}`).join(" ; ")}. Un poste toxique dit son classement CLP / GHS (phrases H) et sa source.`,
    "5. Écris les key findings (les hotspots d'abord) et les recommandations, chacune avec son horizon : `now` (disponible maintenant) ou `2-3y` (dans 2 à 3 ans), et le gain estimé en kg CO2e par unité fonctionnelle.",
    `6. « Faire ou acheter » (\`buy\`) : si c'est utile, propose ce qu'on achèterait à la place — un genre de produit (${Object.keys(BUY_KINDS).join(", ")}), jamais une marque ni un magasin —, ses masses par matière (${Object.keys(BUY_MATERIALS).join(", ")}), ses distances (mer, route, km), son emballage (kg) ; ou l'empreinte publiée d'un produit précis avec sa source. Tout ce que tu rends reste à confirmer par une personne.`,
    "7. Ne change pas le design : tu ne rends ni pièce ni assemblage, seulement l'analyse.", "",
    "## Ce que tu rends", "",
    `Un seul document JSON, au format \`${LCA_FORMAT}\` (voir \`format_reponse.json\`), dans un bloc de code. Pour une ligne existante, garde sa \`key\` et ne donne que ce qui change. La personne voit un aperçu ligne par ligne avant d'appliquer ; chaque valeur que tu rends reste « à confirmer » jusqu'à ce qu'une personne la valide.`, "",
    ...((ctx.skills || []).length ? [skillsBlock(ctx.skills, project, { head: "## Les règles du métier (skills)", files: ctx.skillDir })] : [])].join("\n");
}
/** An example of the answer, which the brief points to. */
export const ANSWER_EXAMPLE = { format: LCA_FORMAT, method: "ISO 14067, EN 15804+A2 modules, GWP100 IPCC AR6", summary: "Une phrase : ce que l'analyse dit.",
  lines: [{ key: "A1:mat:EXAMPLE-PART", factor: 4.1, source: "Titre de la source, éditeur, année", url: "https://…", how: "read", tags: ["eco"], note: "Pourquoi ce facteur." },
    { key: "new:packaging", stage: "A2", item: "Emballage carton du produit", qty: 0.4, unit: "kg", factor: 1.1, factorUnit: "kg CO2e/kg", source: "…", how: "excerpt", tags: ["waste"], note: "…" }],
  findings: [{ title: "Hotspot : …", text: "…", tags: ["toxic"], kgco2e: 0 }],
  recommendations: [{ title: "…", text: "…", horizon: "now", saving_kgco2e: 0 }],
  references: [{ id: "ref-1", title: "…", publisher: "…", year: 2024, url: "https://…", how: "read" }],
  buy: [{ id: "BUY-1", kind: "kit", name: "Meuble en kit du commerce", materials: [{ mat: "PARTICLEBOARD", kg: 12 }, { mat: "STEEL-1018", kg: 1.2 }], sea: 12000, road: 1000, pack: 1.5, life: 1, note: "D'où viennent ces masses." }] };

/** The files of the package. o : { inv, tot, alts, findings, recos, skills (loaded), product: [{ name, text }] (the files of the Écosystème) } → [{ name, text }] */
export function lcaFiles(project, o) {
  const lines = o.inv.lines.map(lineOut), refs = refList(o.inv.lines.map((l) => l.src));
  const files = [{ name: "consigne_acv.md", text: lcaPrompt(project, { ...o, skillDir: (o.skills || []).length ? "skills-metier/" : undefined }) },
    { name: "inventaire_acv.json", text: JSON.stringify({ format: "dynamiteorbit/lca-inventory@1", project: (project && project.name) || "", scope: o.inv.scope.asm ? o.inv.scope.asm.id : "", unit: o.inv.unit ? o.inv.unit.one : "", kwh: round(o.inv.kwh, 4), massKg: round(o.inv.kg, 4), totals: { byStage: Object.fromEntries(Object.entries(o.tot.byStage).map(([k, v]) => [k, round(v, 3)])), total: round(o.tot.total, 3), credits: round(o.tot.credits, 3), perKwh: round(o.tot.perKwh, 3) }, stages: STAGES.map((x) => ({ id: x.id, code: x.code, label: x.label, fr: x.fr })), lines, notes: o.inv.notes, missing: o.inv.missing }, null, 1) },
    { name: "inventaire_acv.csv", text: [["key", "stage", "item", "qty", "unit", "factor", "factor unit", "kg CO2e", "source", "how", "to confirm", "tags"].join(";"), ...lines.map((l) => [l.key, l.stage, l.item, l.qty, l.unit, l.factor, l.factorUnit, l.kgco2e, l.source, l.how, l.sure ? "" : "oui", l.tags.join(" ")].map(csvCell).join(";"))].join("\n") },
    { name: "acv_en_cours.json", text: JSON.stringify({ study: (project && project.lca && project.lca[0]) || null, findings: o.findings || [], recommendations: o.recos || [], alternatives: (o.alts || []).map((a) => ({ id: a.id, title: a.title, horizon: a.horizon, total: round(a.total, 2), delta: round(a.delta, 2) })) }, null, 1) },
    { name: "references.md", text: ["# Références utilisées par l'outil", "", ...refs.map((r) => `- [${r.n}] ${r.title} — ${r.publisher || ""}${r.year ? `, ${r.year}` : ""}${r.url ? ` — ${r.url}` : ""} (lecture : ${r.how})`), ""].join("\n") },
    { name: "format_reponse.json", text: JSON.stringify(ANSWER_EXAMPLE, null, 1) }];
  files.push(...skillFilesOf(o.skills, project, "skills-metier/"));
  for (const f of o.product || []) files.push({ name: `produit/${f.name}`, text: f.text });
  return files;
}

/** Read an answer : the JSON alone, or a text with a code block. → { ok, answer, problems: [text] } */
export function readLcaAnswer(text) {
  const t = String(text || "").trim(), m = t.match(/```(?:json)?\s*([\s\S]*?)```/), raw = m ? m[1] : t.slice(Math.max(0, t.indexOf("{")), t.lastIndexOf("}") + 1), problems = [];
  let doc = null; try { doc = JSON.parse(raw); } catch (e) { return { ok: false, answer: null, problems: [`Ce n'est pas un JSON lisible : ${e.message}`] }; }
  if (!doc || typeof doc !== "object") return { ok: false, answer: null, problems: ["Aucun document."] };
  if (doc.format !== LCA_FORMAT) problems.push(`Format attendu « ${LCA_FORMAT} », reçu « ${doc.format || "aucun"} » : lu quand même.`);
  const num = (v) => (v === undefined || v === null || v === "" ? undefined : Number.isFinite(+v) ? +v : NaN), tags = (v) => (Array.isArray(v) ? v.filter((x) => x in TAGS) : undefined), stages = new Set(STAGES.map((x) => x.id));
  const lines = [];
  for (const [i, l] of (Array.isArray(doc.lines) ? doc.lines : []).entries()) {
    if (!l || !l.key) { problems.push(`Ligne ${i + 1} sans clé : écartée.`); continue; }
    const x = { key: String(l.key).slice(0, 120), qty: num(l.qty), factor: num(l.factor), stage: l.stage, item: l.item ? String(l.item).slice(0, 200) : undefined, unit: l.unit, fu: l.factorUnit || l.fu, src: [l.source, l.url].filter(Boolean).join(" — ").slice(0, 300) || undefined, how: HOWS.includes(l.how) ? l.how : l.how ? "excerpt" : undefined, tags: tags(l.tags), note: l.note ? String(l.note).slice(0, 600) : undefined };
    if (Number.isNaN(x.qty) || Number.isNaN(x.factor)) { problems.push(`${x.key} : une quantité ou un facteur n'est pas un nombre — écartée.`); continue; }
    if (x.stage && !stages.has(x.stage)) { problems.push(`${x.key} : étape « ${x.stage} » inconnue (${[...stages].join(", ")}) — prise en A1.`); x.stage = "A1"; }
    lines.push(x);
  }
  const list = (v, f) => (Array.isArray(v) ? v.filter((x) => x && x.title).map(f) : []);
  const buy = (Array.isArray(doc.buy) ? doc.buy : []).filter((b) => b && (BUY_KINDS[b.kind] || b.published)).map((b, i) => ({ id: String(b.id || `BUY-IA-${i + 1}`).slice(0, 30), kind: BUY_KINDS[b.kind] ? b.kind : "published", name: String(b.name || BUY_KINDS[b.kind]?.fr || "Produit acheté").slice(0, 120),
    materials: (Array.isArray(b.materials) ? b.materials : []).filter((m) => m && BUY_MATERIALS[m.mat] && Number.isFinite(+m.kg) && +m.kg >= 0).map((m) => ({ mat: m.mat, kg: +m.kg, sure: false })),
    sea: Number.isFinite(+b.sea) ? +b.sea : 0, road: Number.isFinite(+b.road) ? +b.road : 0, pack: Number.isFinite(+b.pack) ? +b.pack : 0, life: Number.isFinite(+b.life) && +b.life > 0 ? +b.life : 1, note: String(b.note || "").slice(0, 600),
    ...(b.published ? { published: { kgco2e: +b.published.kgco2e || 0, src: String(b.published.source || b.published.src || "").slice(0, 300), how: HOWS.includes(b.published.how) ? b.published.how : "excerpt", sure: false } } : {}) }));
  if ((Array.isArray(doc.buy) ? doc.buy.length : 0) > buy.length) problems.push(`${doc.buy.length - buy.length} produit(s) acheté(s) illisible(s) — écarté(s).`);
  const answer = { buy, method: String(doc.method || "").slice(0, 300), summary: String(doc.summary || "").slice(0, 1200), lines,
    findings: list(doc.findings, (f) => ({ title: String(f.title).slice(0, 200), text: String(f.text || "").slice(0, 1200), tags: tags(f.tags) || [], kg: num(f.kgco2e) || 0 })),
    recommendations: list(doc.recommendations, (r) => ({ title: String(r.title).slice(0, 200), text: String(r.text || "").slice(0, 1200), horizon: r.horizon === "2-3y" ? "2-3y" : "now", kg: num(r.saving_kgco2e) || 0 })),
    references: list(doc.references, (r) => ({ id: String(r.id || r.title).slice(0, 60), title: String(r.title).slice(0, 300), publisher: String(r.publisher || "").slice(0, 200), year: r.year || "", url: String(r.url || "").slice(0, 400), how: HOWS.includes(r.how) ? r.how : "excerpt" })) };
  return { ok: true, answer, problems };
}

/** What an answer would do, line by line, against the inventory as it stands. → { rows: [{ key, action ("modify" | "add" | "unknown" | "same"), item, before, after }], counts, findings, recommendations } */
export function lcaPlan(inv, answer) {
  const byKey = new Map(inv.lines.map((l) => [l.key, l])), rows = [];
  for (const x of answer.lines) {
    const l = byKey.get(x.key);
    if (l) { const after = { qty: x.qty ?? l.qty, factor: x.factor ?? l.factor }; after.kg = after.qty * after.factor * (l.stage === "D" ? -1 : 1);
      const same = Math.abs(after.qty - l.qty) < 1e-9 && Math.abs(after.factor - l.factor) < 1e-9 && !x.tags && !x.src; rows.push({ key: x.key, action: same ? "same" : "modify", item: l.item, before: { qty: l.qty, factor: l.factor, kg: l.kg, src: l.src }, after: { ...after, src: x.src, how: x.how, tags: x.tags, note: x.note } }); }
    else if (/^new:/.test(x.key) && x.qty !== undefined && x.factor !== undefined) rows.push({ key: x.key, action: "add", item: x.item || x.key, before: null, after: { qty: x.qty, factor: x.factor, kg: x.qty * x.factor * (x.stage === "D" ? -1 : 1), stage: x.stage || "A1", src: x.src, how: x.how, tags: x.tags, note: x.note } });
    else rows.push({ key: x.key, action: "unknown", item: x.item || x.key, before: null, after: null });
  }
  const counts = { modify: 0, add: 0, unknown: 0, same: 0 }; for (const r of rows) counts[r.action]++;
  return { rows, counts, buy: (answer.buy || []).length, findings: answer.findings.length, recommendations: answer.recommendations.length, delta: rows.reduce((s, r) => s + (r.action === "modify" ? r.after.kg - r.before.kg : r.action === "add" ? r.after.kg : 0), 0) };
}
/** Apply an answer — INSIDE one step of the store. keep(key) : false for a row the person turned Off in the preview. → the study */
export function applyLcaAnswer(project, answer, plan, keep = () => true, when = new Date().toISOString()) {
  const s = ensureStudy(project), byKey = new Map(answer.lines.map((x) => [x.key, x]));
  for (const r of plan.rows) {
    if (!keep(r.key) || (r.action !== "modify" && r.action !== "add")) continue;
    const x = byKey.get(r.key), base = Object.fromEntries(Object.entries({ src: x.src, how: x.how, tags: x.tags, why: x.note }).filter(([, v]) => v !== undefined));
    if (r.action === "modify") s.lines[r.key] = { ...(s.lines[r.key] || {}), ...base, ...(x.qty !== undefined ? { qty: x.qty } : {}), ...(x.factor !== undefined ? { factor: x.factor } : {}), by: "ai", sure: false };
    else { s.extra = s.extra.filter((e) => e.key !== r.key); s.extra.push({ key: r.key, stage: x.stage || "A1", item: x.item || r.key, qty: x.qty, unit: x.unit || "kg", factor: x.factor, fu: x.fu || "kg CO2e/kg", ...base, by: "ai", sure: false, on: true }); }
  }
  if ((answer.buy || []).length && keep("buy")) { s.buy = s.buy || []; for (const b of answer.buy) { s.buy = s.buy.filter((x) => x.id !== b.id); s.buy.push({ ...b, on: true, by: "ai", sure: false }); } }
  s.findings = answer.findings.map((f) => ({ ...f, by: "ai" })); s.recommendations = answer.recommendations.map((r) => ({ ...r, by: "ai" }));
  const refs = new Map((s.references || []).map((r) => [r.id, r])); for (const r of answer.references) refs.set(r.id, r); s.references = [...refs.values()];
  s.ai = { when, method: answer.method, summary: answer.summary, lines: plan.rows.filter((r) => keep(r.key) && (r.action === "modify" || r.action === "add")).length };
  s.validated = null;      // what came back is to be validated again, by a person
  return s;
}
