/* DynamiteOrbit.ai — a skill on paper, for its review (JP, 4 décembre 2026 : « les règles en français avec tous les termes techniques et les
   termes "skill" en anglais pour faciliter la revue… la traduction automatique, les termes ne disent rien »). The document model of
   core/docx.js and core/pdfdoc.js — Word to annotate, PDF to read — and the same in Markdown : each section a table, each rule in French
   with its why, and beside it the English the AI and the agents receive, so that a reviewer checks the translation as well as the rule ; the
   house rules of the project, the review checklist, the deliverables, what is not verified, the sources and how each was read.
   The screen adds the identity of the project (docMeta). Pure. */

import { skillView, LEVELS, howOf, agentName } from "./skills.js";

const lv = (r) => (LEVELS[r.level] || LEVELS.should).label;
/** The document model. shown : the skill as read (localize of core/skills.js, or the English one) ; project ; o : { date, author } */
export function skillReviewDoc(shown, project, o = {}) {
  const v = skillView(shown, project), c = v.counts, fr = shown.lang === "fr", blocks = [{ type: "toc" }, { type: "pagebreak" }];
  let n = 0; const sec = (t) => blocks.push({ type: "h1", text: `${++n}. ${t}` });
  sec("Objet");
  blocks.push({ type: "p", text: `Le skill « ${shown.fr} » (${shown.title}) : les règles du métier qu'une IA suit pour concevoir ce genre d'artéfact dans DynamiteOrbit.ai, et qu'un expert relit. ${c.on} règles suivies — ${c.must} MUST, ${c.should} SHOULD, ${c.tip} TIP —, dont ${c.house} règle${c.house > 1 ? "s" : ""} maison et ${c.checked} tenue${c.checked > 1 ? "s" : ""} par une vérification de l'outil ; ${c.off} à Off.` },
    { type: "p", text: `Quand l'IA s'en sert : ${shown.when || "—"}` },
    { type: "p", style: "muted", text: fr ? "Pour la revue : chaque règle est en français, les termes techniques en anglais comme le métier les dit ; à côté, l'original anglais — c'est lui que l'IA et votre agent reçoivent (export SKILL.md). Une règle maison est écrite telle que l'équipe l'a écrite." : "Each rule as the AI and the agents receive it (SKILL.md)." });
  for (const s of v.sections) {
    if (!s.rules.length) continue;
    sec(s.title);
    blocks.push({ type: "table", head: fr ? ["Règle", "En français — et pourquoi", "Original anglais"] : ["Rule", "Text — and why", "Sources"], widths: fr ? [13, 47, 40] : [13, 62, 25],
      rows: s.rules.map((r) => [`${r.id} · ${lv(r)}${r.origin === "house" ? " · maison" : ""}${r.on ? "" : " · Off"}${r.check ? ` · ${fr ? "vérifiée" : "tool check"} ${r.check}` : ""}`,
        `${r.text}${r.why ? (fr ? ` Pourquoi : ${r.why}` : ` Why: ${r.why}`) : ""}`, fr ? (r.en ? `${r.en.text}${r.en.why ? ` Why: ${r.en.why}` : ""}` : r.origin === "house" ? "(règle maison)" : "—") : (r.src || []).join(", ")]) });
  }
  sec("La revue d'un expert"); blocks.push({ type: "list", items: shown.review || [] });
  sec("Les livrables"); blocks.push({ type: "list", items: shown.deliverables || [] });
  sec("Ce qui n'est pas vérifié"); blocks.push({ type: "list", items: (shown.gaps || []).length ? shown.gaps : ["(rien de dit)"] });
  sec("Les sources");
  blocks.push({ type: "p", style: "muted", text: "Comment chacune a été lue : « lu » — le document lui-même ; « page lue » — la page de présentation d'une norme payante ; « extrait » — par une page secondaire ; « non lu » — citée par sa désignation ; « usage » — pratique courante." },
    { type: "table", head: ["Source", "Titre", "Lecture"], widths: [20, 60, 20], rows: (shown.sources || []).map((x) => [x.id, `${x.title}${x.by && x.by !== "—" ? ` — ${x.by}` : ""}${x.date ? `, ${x.date}` : ""}${x.url ? ` · ${x.url}` : ""}`, howOf(x.how).label]) });
  return { title: `Skill — ${shown.fr}`, subtitle: shown.title, subject: `Revue du skill ${agentName(shown)}`, kind: "Revue d'un skill", author: o.author || "", date: o.date || new Date(0),
    reference: `${agentName(shown)}-REV`, revision: "A", header: `Skill ${agentName(shown)} — revue`, footer: "DynamiteOrbit.ai", blocks };
}
/** The same in Markdown — to read anywhere, or to attach to a conversation. → text */
export function skillReviewMd(shown, project) {
  const v = skillView(shown, project), fr = shown.lang === "fr", out = [`# Skill « ${shown.fr} » — ${shown.title}`, "", `> ${fr ? "Pour la revue : les règles en français, les termes techniques en anglais ; sous chaque règle, l'original anglais que l'IA et votre agent reçoivent." : "The rules as the AI and the agents receive them."}`, "", `Quand l'IA s'en sert : ${shown.when || "—"}`, ""];
  for (const s of v.sections) { if (!s.rules.length) continue; out.push(`## ${s.title}`, "");
    for (const r of s.rules) { out.push(`- **${r.id}** [${lv(r)}${r.origin === "house" ? ", maison" : ""}${r.on ? "" : ", Off"}] ${r.text}${r.why ? ` — *Pourquoi :* ${r.why}` : ""}${r.check ? ` · vérifiée par l'outil : ${r.check}` : ""}`); if (fr && r.en) out.push(`  > EN : ${r.en.text}`); }
    out.push(""); }
  out.push("## La revue d'un expert", "", ...(shown.review || []).map((x) => `- [ ] ${x}`), "", "## Les livrables", "", ...(shown.deliverables || []).map((x) => `- ${x}`), "", "## Ce qui n'est pas vérifié", "", ...(shown.gaps || []).map((x) => `- ${x}`), "",
    "## Les sources", "", ...(shown.sources || []).map((x) => `- **${x.id}** — ${x.title}${x.by && x.by !== "—" ? `, ${x.by}` : ""}. *${howOf(x.how).label}*${x.url ? ` <${x.url}>` : ""}`), "");
  return out.join("\n");
}
