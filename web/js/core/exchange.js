/* DynamiteOrbit.ai — the EXCHANGE PACKAGE of a whole project, `dynamiteorbit/exchange@1` (JP, 5 décembre 2026 : « permettre l'exportation et
   l'importation de tous les artéfacts de conception à la source… La version export .json et import .json actuelle partout est tout de même
   limitative et je pense qu'on doit l'upscaler significativement »). One .zip (or one Drive folder), for an AI or an expert :
     manifest.json   — the project, the point it leaves from, one line per artefact : kind, id, uid, name, file, SHA-256 of its canonical content
                       (the BASE of the three-way reading), class, origin, lock, the fields kept from the project, what it depends on (ecoMap) ;
     <dossier>/<id>.<kind>.dwiz — one readable .dwiz per artefact of the design (core/exchange_kinds.js : sources and records) ;
     pieces/<id>.step — the geometry of a part imported in STEP, in a file of its own, cited by its SHA-256 ;
     README.md       — how to change, add and remove (a removal is a line of the manifest, never a missing file) ;
     consigne.md     — the request, the memory of the project (aiBlock), the rules of the trades the project uses (skills : MUST in the text, whole
                       skills in skills-metier/) ;
     EXCLUDED.md     — what is not there, and how the tool makes it again ;
     contexte/       — what depends on what, where the checks stand, the frame, the state (core/eco.js), the language of a part.
   It REPLACES the single projet.dwiz of the ecosystem package : the same .zip, every artefact in its own file. The history stays in the
   .project.dwiz. Pure : no page, no store ; the screen zips the files (modules/eco.js). The reading back is core/exchange_read.js. */

import { toDwiz } from "./dwiz.js";
import { sha256, canonical } from "./sha256.js";
import { EXCHANGE_KINDS, EXCHANGE_CLASSES, REGENERATED, artefactsOf, fieldsOf, withoutDerived, leftOut } from "./exchange_kinds.js";
import { ensureUids, artefactUid, uidFor, originOf, isLocked, isUid, originKind } from "./uid.js";
import { ecoMap, ecoImpact, ecoFiles, EDGE_KINDS } from "./eco.js";
import { aiBlock } from "./memory.js";
import { activeRules, skillSingle, agentName } from "./skills.js";
import { SKILLS } from "../skills/catalog.js";
import { branchNames, pointOf } from "./history.js";

export const EXCHANGE_FORMAT = "dynamiteorbit/exchange@1";
export const MANIFEST = "manifest.json";
const isMap = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const clone = (x) => JSON.parse(JSON.stringify(x));
const safe = (s) => String(s).replace(/[\\/:*?"<>|\s]+/g, "_").replace(/^\.+/, "_").slice(0, 80) || "sans-nom";

/* ---------- the canonical content of an artefact : what the three ways compare ---------- */
/** What is not the design inside an artefact : a stable identifier (a UUID), who made it (an origin of core/uid.js), its lock, its ids in other
    tools (`ext`). A mission's
    « origin » (limit, nominal…) is a field of the design and stays. */
function bare(v) {
  if (Array.isArray(v)) return v.map(bare);
  if (!isMap(v)) return v;
  const out = {};
  for (const [k, x] of Object.entries(v)) { if ((k === "uid" && isUid(x)) || (k === "origin" && originKind(x)) || k === "locked" || (k === "ext" && isMap(x))) continue; out[k] = bare(x); }      // ext : the ids of an element in the tools it came from (ext.kicad, ext.odb…), kept, never a change of design
  return out;
}
/** The value an artefact file holds, back from its document : the « dw » line taken off, a wrapped value taken out. → value */
export function valueOfDoc(kind, doc) {
  const K = EXCHANGE_KINDS[kind] || EXCHANGE_KINDS.other;
  if (!isMap(doc)) return doc;
  if (K.own) return { ...doc };
  if (K.wrap || "value" in doc && Object.keys(doc).every((k) => ["dw", "id", "value"].includes(k))) { const w = K.wrap || "value"; return w in doc ? doc[w] : null; }
  const { dw, ...rest } = doc; return rest;
}
/** The SHA-256 of what an artefact IS — its value without the « dw » line, without what the project keeps whatever comes back (keep), without
    uid, origin and lock : two files that say the same design have the same fingerprint. */
export function contentHash(kind, value) {
  let v = isMap(value) ? { ...value } : value;
  if (isMap(v)) { delete v.dw; for (const f of fieldsOf(kind).keep) delete v[f]; if (kind === "part" && isMap(v.step)) v.step = { file: v.step.file || "", sha256: v.step.sha256 || (v.step.text ? sha256(v.step.text) : "") }; }
  return sha256(canonical(bare(v)));
}

/* ---------- one artefact, as a file ---------- */
/** The document a file holds for an artefact, and the files beside it (a STEP). a : a line of artefactsOf. → { path, doc, extra: [{ path, text, sha256, bytes }] } */
export function artefactFile(a, taken = new Set()) {
  const K = EXCHANGE_KINDS[a.kind], extra = [];
  let value = withoutDerived(a.kind, clone(a.value));
  let base = `${K.dir ? `${K.dir}/` : ""}${safe(K.file(a))}`, path = `${base}.dwiz`, n = 2;
  while (taken.has(path.toLowerCase())) path = `${base}-${n++}.dwiz`;
  taken.add(path.toLowerCase());
  if (a.kind === "part" && isMap(value.step) && typeof value.step.text === "string") {
    const text = value.step.text, step = path.replace(/\.part(-\d+)?\.dwiz$/, "$1.step").replace(/\.dwiz$/, ".step");
    extra.push({ path: step, text, sha256: sha256(text), bytes: new TextEncoder().encode(text).length });
    value.step = { file: value.step.file || "", path: step, sha256: sha256(text), bytes: extra[0].bytes };
  }
  let doc;
  if (K.own) doc = { ...value, dw: String(value.dw || "").startsWith(K.own.split("/")[0]) ? value.dw : K.own };
  else if (K.wrap || !isMap(value) || "dw" in value) doc = { dw: K.dw, id: a.id, [K.wrap || "value"]: value };
  else doc = { dw: K.dw, ...value };
  return { path, doc, extra };
}

/* ---------- the skills the project's trades follow ---------- */
const GROUP_OF = { mech: "mech", elec: "elec", sw: "soft" };
/** The skills of the disciplines the project allocates (its requirements : M · E · L ; else what it holds), with « requirements » and « co-design »
    always, and « dfe-lca » when it has a life-cycle study. → [skill id] */
export function exchangeSkillIds(project) {
  const p = project || {}, alloc = Object.values((p.reqs && p.reqs.alloc) || {});
  const on = alloc.length ? { mech: alloc.some((a) => a && a.mech), elec: alloc.some((a) => a && a.elec), sw: alloc.some((a) => a && a.sw) }
    : { mech: !!((p.parts || []).length || (p.assemblies || []).length), elec: !!(p.boards || []).length, sw: !!(p.software || []).length };
  const ids = SKILLS.filter((s) => Object.entries(GROUP_OF).some(([d, g]) => on[d] && s.group === g)).map((s) => s.id);
  if ((p.lca || []).length) ids.push("dfe-lca");
  return [...new Set([...ids, "requirements", "co-design"])];
}
/** The MUST rules of a skill, the house rules first : what the instruction carries in its text. */
function mustLines(skill, project) {
  const rows = activeRules(skill, project).filter((r) => r.level === "must");
  return [`### ${skill.fr || skill.title} — \`${agentName(skill)}\` (${rows.length} MUST)`, "", ...rows.map((r) => `- ${r.id}${r.origin === "house" ? " (maison)" : ""} ${r.text}`), ""];
}

/* ---------- the package ---------- */
/** The manifest and the files of the package. o : { ask, keep, done, questions, screen, target ({ key, label }), skills (loaded skill objects),
    rulebook, language, version, when (ISO), by } → { manifest, files: [{ name, text }] } — `name` is the path in the package */
export function exchangeFiles(project, o = {}) {
  const p = clone(project || {}); ensureUids(p);      // the files carry the uids : a rename after the export keeps the link (the screen writes them in the project first)
  const when = o.when || new Date().toISOString(), map = ecoMap(p), A = artefactsOf(p), taken = new Set([MANIFEST, "readme.md", "consigne.md", "excluded.md"]), files = [], lines = [];
  for (const a of A) {
    const f = artefactFile(a, taken), K = EXCHANGE_KINDS[a.kind], text = toDwiz(f.doc), fields = fieldsOf(a.kind);
    files.push({ name: f.path, text });
    for (const x of f.extra) files.push({ name: x.path, text: x.text });
    const uid = K.list ? artefactUid(a.kind, a.value) : uidFor(a.key), origin = isMap(a.value) ? originOf(a.value) : null;
    const depends = map.edges.filter((e) => e.from === a.key).map((e) => (e.to.startsWith("analysis:") ? "physics" : e.to)).filter((k, i, l) => l.indexOf(k) === i);
    lines.push({ key: a.key, kind: a.kind, id: a.id, uid, name: String(a.name || "").slice(0, 120), file: f.path, sha256: contentHash(a.kind, f.doc.dw && K.own ? f.doc : valueOfDoc(a.kind, f.doc)),
      class: a.cls, ...(origin ? { origin } : {}), ...(isMap(a.value) && isLocked(a.value) ? { locked: true } : {}), ...(fields.keep.length ? { keep: fields.keep } : {}),
      ...(depends.length ? { depends } : {}), ...(f.extra.length ? { attached: f.extra.map((x) => ({ path: x.path, sha256: x.sha256, bytes: x.bytes })) } : {}) });
  }
  const h = p.history || null, head = h && pointOf(h, h.head), names = head ? branchNames(h) : null;
  const out = leftOut(project);
  const manifest = { format: EXCHANGE_FORMAT, made: { by: "DynamiteOrbit.ai", version: o.version || "", at: when, ...(o.by ? { for: o.by } : {}) },
    project: { id: p.id || "", name: p.name || "" }, base: head ? { point: head.id, label: head.label, branch: names.get(head.id) || "MAIN", at: head.at } : null,
    returned_by: "", artefacts: lines, removed: [],
    left_out: out.map((x) => ({ key: x.key, class: x.cls, what: x.fr, how: x.how })), regenerated: REGENERATED.map((r) => ({ what: r.what, how: r.how })) };
  /* the context of the ecosystem (core/eco.js), in its folder : its projet.dwiz and its instruction are replaced by the files above */
  const eco = ecoFiles(project, { ...o, skills: [] }).filter((f) => !["consigne.md", "projet.dwiz"].includes(f.name)).map((f) => ({ name: `contexte/${f.name}`, text: f.text }));
  const skills = (o.skills || []).map((k) => ({ name: `skills-metier/skill-${k.id}.md`, text: skillSingle(k, p) }));
  const body = [...files, ...eco, ...skills];
  const bytes = body.reduce((s, f) => s + new TextEncoder().encode(f.text).length, 0);
  manifest.size = { files: body.length + 4, bytes };
  const head4 = [{ name: MANIFEST, text: JSON.stringify(manifest, null, 1) }, { name: "README.md", text: readme(p, manifest) }, { name: "consigne.md", text: instruction(p, manifest, map, o) }, { name: "EXCLUDED.md", text: excluded(manifest) }];
  return { manifest, files: [...head4, ...body] };
}

const kb = (n) => (n < 1024 ? `${n} o` : n < 1048576 ? `${Math.round(n / 1024)} ko` : `${(n / 1048576).toFixed(1).replace(".", ",")} Mo`);
const countBy = (lines) => Object.entries(lines.reduce((m, l) => ((m[l.kind] = (m[l.kind] || 0) + 1), m), {})).map(([k, n]) => `${n} ${EXCHANGE_KINDS[k].fr.toLowerCase()}`).join(", ");
function readme(p, M) {
  const src = M.artefacts.filter((l) => l.class === "source"), rec = M.artefacts.filter((l) => l.class === "record");
  return [`# Paquet d'échange — ${p.name || p.id}`, "", `Format \`${EXCHANGE_FORMAT}\` · ${M.size.files} fichiers · ${kb(M.size.bytes)} · fait le ${M.made.at.slice(0, 16).replace("T", " ")} par DynamiteOrbit.ai ${M.made.version}`,
    M.base ? `Point de départ : ${M.base.point} « ${M.base.label} » (branche ${M.base.branch}).` : "Le projet n'avait encore aucun point de restauration.", "",
    "## Ce qu'il contient", "", `- **${src.length} artéfacts sources** : ${countBy(src)}. Un fichier \`.dwiz\` lisible par artéfact, rangé par dossier ; c'est la conception elle-même.`,
    `- **${rec.length} artéfacts en lecture seule** (dossier \`lecture-seule/\`) : ${countBy(rec) || "aucun"}. Ce qu'une personne a décidé, mesuré ou gelé — lis-les, ne les modifie pas : le réimport les ignore et le dit.`,
    "- `manifest.json` : une ligne par artéfact (genre, id, uid, fichier, SHA-256 de son contenu). C'est la **base** du réimport en trois voies.", "- `consigne.md` : la demande, la mémoire du projet, les règles du métier. `EXCLUDED.md` : ce qui n'est pas là, et pourquoi.",
    "- `contexte/` : ce qui dépend de quoi, l'état des vérifications, le cadre, le langage d'une pièce. `skills-metier/` : les règles du métier, entières.", "",
    "## Changer, ajouter, retirer", "",
    "1. **Changer** : modifie le fichier `.dwiz` de l'artéfact, en place. Garde son `id` et son `uid` (et ceux de ses éléments : opérations, interfaces, instances, accouplements, composants, nets, pistes, vias, objets du logiciel, exigences) — c'est par eux que le réimport retrouve chaque chose, même renommée.",
    "2. **Ajouter** : un nouveau fichier dans le bon dossier, une ligne `dwiz <genre>/1 <id> \"<nom>\"` en tête, un `id` nouveau, sans `uid` (le réimport en donne un).",
    "3. **Retirer** : ne supprime pas le fichier ; mets `\"remove\": true` (et `\"why\"`) sur la ligne de l'artéfact dans `manifest.json`. Un fichier manquant n'est jamais lu comme un retrait.",
    "4. Écris qui a fait les changements dans `returned_by` du manifeste : `ia`, `humain`, ou `externe:<outil>` (`externe:KiCad`, `externe:Onshape`…). Ce qui est fait par une personne ou dans un autre outil arrive verrouillé : une régénération de l'outil ne le déplacera pas.",
    "5. Ne touche pas aux champs gardés par le projet (`keep` du manifeste : le carnet du Labo d'une carte, les relevés du HIL rig, la validation d'une étude DFE) : le réimport garde ceux du projet.",
    "6. Une pièce importée en STEP garde sa géométrie dans son fichier `.step`, cité par son SHA-256 : ne le modifie pas, la forme d'un fichier importé ne se change jamais dans l'outil.", "",
    "## Le retour", "", "Rapporte le paquet entier (le .zip, le dossier, ou seulement les fichiers changés avec le `manifest.json`) dans DynamiteOrbit.ai, Produit ▸ Écosystème, « Rapporter un paquet ». L'outil compare chaque artéfact trois fois — la base du manifeste, ta version, celle du projet aujourd'hui —, montre ce qui change, ce qui est en conflit (changé des deux côtés) et ce que cela dérange, puis applique en une seule étape annulable.", ""].join("\n");
}
function instruction(p, M, map, o) {
  const t = o.target || { key: "project", label: "tout le projet" }, impact = t.key === "project" ? [] : ecoImpact(map, t.key), say = (s, alt) => String(s || "").trim() || alt, mem = aiBlock(p);
  return [`# Consigne — paquet d'échange de « ${p.name || p.id} »`, "", "Tu reçois TOUT le produit à la source : chaque pièce, assemblage, carte, logiciel, exigence, cas de charge, l'ICD, la mémoire et les règles du projet, chacun dans son fichier `.dwiz`. Ce qui se régénère (maillages, STEP construits, Gerber, PDF, résultats) n'y est pas : `EXCLUDED.md` dit comment l'outil le refait.", "",
    "## La demande", "", `- Écran d'où elle vient : ${o.screen || "—"}`, `- Artéfact visé : ${t.label} (${t.key})`, `- Ce que je veux : ${say(o.ask, "(à préciser — pose-moi la question)")}`, `- Ce qui ne doit pas bouger : ${say(o.keep, "(rien de dit — demande-le)")}`, `- Comment je saurai que c'est réussi : ${say(o.done, "(rien de dit — propose un critère)")}`, "",
    ...(impact.length ? ["## Ce que l'artéfact visé dérange s'il change", "", ...impact.map((x) => `- ${x.key} (${EDGE_KINDS[x.via] ? EDGE_KINDS[x.via].fr : x.via}${x.depth > 1 ? `, à ${x.depth} pas` : ""})`), ""] : []),
    ...(mem ? ["## La mémoire du projet", "", mem, ""] : []),
    "## Comment travailler", "",
    "1. Lis `README.md` : comment changer, ajouter et retirer un artéfact dans ce paquet. Garde les `id` et les `uid`.",
    "2. Lis `contexte/cadre.md` (les règles que l'outil vérifie, et celles du projet) et `contexte/dependances.md` (avant de changer un artéfact, regarde ce qui en dépend).",
    "3. Lis `contexte/verifications.md` et `contexte/etat.md` : ce qui est à corriger, revu, gelé. Ce qui est dans `lecture-seule/` ne change pas.",
    o.questions !== false ? "4. Pose-moi tes questions d'abord, une à la fois, avant de changer quoi que ce soit." : "4. Si une information manque, dis-le plutôt que de l'inventer ; une valeur que tu proposes est un exemple à confirmer, écrite dans les notes de l'artéfact.",
    "5. Change les fichiers en place ; ne renvoie que ce que tu as changé (avec `manifest.json`), ou tout le paquet. Écris `returned_by` dans le manifeste.",
    "6. Termine par « Ce que cela dérange » : les artéfacts qui dépendent de ce que tu as changé, et ce qu'il faut y revoir (interfaces, accouplements, DFx, cas à relancer, dessins).", "",
    "## Les règles du métier", "", `Les skills des disciplines du projet sont entiers dans \`skills-metier/\`. Leurs règles MUST, ci-dessous, se tiennent — ou tu dis pourquoi elles ne peuvent pas l'être, jamais en silence ; les règles maison l'emportent. Cite l'id d'une règle quand un choix en découle.`, "",
    ...(o.skills || []).flatMap((k) => mustLines(k, p)),
    "## Comment le paquet revient", "", "La personne rapporte le paquet dans DynamiteOrbit.ai (Produit ▸ Écosystème ▸ « Rapporter un paquet ») : l'outil compare chaque artéfact à la base du manifeste et à la version du projet aujourd'hui, montre ce qui change et ce qui est en conflit, applique en une étape annulable et pose un point de restauration.", ""].join("\n");
}
function excluded(M) {
  return ["# Ce qui n'est pas dans ce paquet", "", "L'outil le refait à partir des sources du paquet, ou il reste dans le projet. Rien de cela ne se modifie ici.", "",
    "## Ce que l'outil refait", "", ...M.regenerated.map((r) => `- **${r.what}** — ${r.how}`), "", "## Laissé dans le projet", "",
    ...(M.left_out.length ? M.left_out.map((x) => `- \`${x.key}\` — ${x.what} (${EXCHANGE_CLASSES[x.class].fr.toLowerCase()}) : ${x.how}`) : ["- (rien)"]), ""].join("\n");
}
/** The package in one line, for the screen : « 58 fichiers · 214 ko · 41 sources, 5 en lecture seule ». */
export function exchangeWords(manifest) {
  const M = manifest, src = M.artefacts.filter((l) => l.class === "source").length, rec = M.artefacts.length - src;
  return `${M.size.files} fichiers · ${kb(M.size.bytes)} · ${src} source${src > 1 ? "s" : ""}${rec ? `, ${rec} en lecture seule` : ""} · ${M.left_out.length} laissé${M.left_out.length > 1 ? "s" : ""} dehors`;
}
