/* DynamiteOrbit.ai — the memory that writes itself (JP, 30 novembre 2026 : « est-ce que la mémoire d'un projet va s'écrire automatiquement au
   fil des modifications ? » ; par menu : « Écrire seul »). What changed is the Historique ; the memory keeps what was DECIDED. At the moments where
   the tool sees a decision taken — an AI answer applied or undone, a branch merged into MAIN, abandoned or taken back, a revision frozen, released
   or refused, a proposal of Orbit on a requirement applied or set aside — Orbit writes the entry itself, signed « Orbit », in the very step that
   takes the decision : Ctrl + Z takes both back. It writes what the tool knows of the why (what came, what went, who decided, the reason typed) ;
   a person adds the rest on the entry. An entry that a later event contradicts is closed, never deleted : the AI answer undone, the branch taken
   back. A project switches it off : project.memoryAuto === false (Produit › Mémoire). Pure. */

import { addEntry, closeEntry, memoryOf, isOpen } from "./memory.js";
import { lessonHint } from "./lessons.js";

export const AUTO_BY = "Orbit";
/** The moments where Orbit writes : the kind of the entry and the words of « how ». A new moment has its line here, its call, and its test. */
export const AUTO_EVENTS = {
  ai: { kind: "decided", label: "réponse d'IA appliquée" },
  "ai-undo": { kind: "rejected", label: "réponse d'IA défaite" },
  merge: { kind: "decided", label: "fusion dans MAIN" },
  drop: { kind: "rejected", label: "branche abandonnée" },
  resume: { kind: null, label: "branche reprise" },
  freeze: { kind: "decided", label: "révision gelée" },
  review: { kind: "decided", label: "revue de conception" },
  align: { kind: "decided", label: "exigence alignée" },
  "align-drop": { kind: "rejected", label: "proposition d'Orbit écartée" },
  "icd-freeze": { kind: "decided", label: "ICD gelée" },
  "program-freeze": { kind: "decided", label: "cadre de programme gelé" },
  kicad: { kind: "decided", label: "retour de KiCad repris" },
  capitalize: { kind: "decided", label: "lot capitalisé" },
};
export const autoOn = (p) => !!p && p.memoryAuto !== false;
/** Orbit's entries : signed by it. */
export const byOrbit = (e) => !!e && e.by === AUTO_BY;

const cut = (s, n) => { const t = String(s || "").replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t; };
const pl = (n, one, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;
const LINKED = { part: "part", assembly: "assembly", board: "board" };      // the kinds of the AI journal an entry can link to
const ids = (l) => l.map((x) => x.id).slice(0, 8).join(", ") + (l.length > 8 ? "…" : "");
const touches = (j) => [...(j.created || []), ...(j.modified || []), ...(j.removed || [])].some((x) => x.kind !== "memory");
const how = (type, tag = "") => `Orbit, tout seul · ${AUTO_EVENTS[type].label}${tag ? ` ${tag}` : ""}`;

/** The entry an event makes, or null (nothing to keep). ev : { type, … } — see AUTO_EVENTS. */
export function entryOf(ev) {
  const E = AUTO_EVENTS[ev && ev.type]; if (!E || !E.kind) return null;
  if ((ev.type === "ai" || ev.type === "ai-undo") && ev.journal && !touches(ev.journal)) return null;      // an answer that only wrote the memory : its entries are already there (and undone, they go)
  if (ev.type === "ai") {
    const j = ev.journal || {}, made = j.created || [], changed = j.modified || [], gone = j.removed || [];
    const real = [...made, ...changed, ...gone].filter((x) => x.kind !== "memory");
    const parts = [made.length ? `${pl(made.length, "créé")} : ${ids(made)}` : "", changed.filter((x) => x.kind !== "memory").length ? `${pl(changed.filter((x) => x.kind !== "memory").length, "modifié")} : ${ids(changed.filter((x) => x.kind !== "memory"))}` : "", gone.length ? `${pl(gone.length, "retiré")} : ${ids(gone)}` : ""].filter(Boolean);
    return { kind: E.kind, title: `Réponse d'IA appliquée — ${cut(ev.ask, 110) || "sans demande écrite"}`, how: how("ai", j.id || ""),
      why: `${parts.join(" ; ")}.${ev.ask ? ` Demande : « ${cut(ev.ask, 300)} ».` : ""} Le journal des réponses d'IA la garde : « Revenir à avant » la défait.`,
      links: [...new Set(real.filter((x) => LINKED[x.kind]).map((x) => `${LINKED[x.kind]}:${x.id}`))].slice(0, 12) };
  }
  if (ev.type === "ai-undo") {
    const o = ev.out || {};
    return { kind: E.kind, title: `Réponse d'IA défaite — ${cut(ev.ask, 110) || "sans demande écrite"}`, how: how("ai-undo", ev.id || ""),
      why: `« Revenir à avant » : ${[o.removed && o.removed.length ? `${pl(o.removed.length, "retiré")} (${o.removed.slice(0, 8).join(", ")})` : "", o.restored && o.restored.length ? `${pl(o.restored.length, "remis")} comme avant` : "", o.kept && o.kept.length ? `${pl(o.kept.length, "gardé")} (${o.kept.map((k) => `${k.id} : ${k.why}`).slice(0, 4).join(" ; ")})` : ""].filter(Boolean).join(", ") || "le produit revient à avant la réponse"}. Ne pas la redemander telle quelle sans dire ce qui a changé.` };
  }
  if (ev.type === "merge") {
    const n = (k) => (ev[k] || []).length;
    return { kind: E.kind, title: `Branche « ${cut(ev.name, 80)} » fusionnée dans MAIN${ev.upTo ? ` jusqu'à ${ev.upTo}` : ""}`, how: how("merge"), branch: ev.name,
      why: [`${pl(n("take"), "changement vient", "changements viennent")} de la branche`, n("lost") ? `${n("lost")} remplace${n("lost") > 1 ? "nt" : ""} la version de MAIN (${ids(ev.lost)})` : "", n("offs") ? `${pl(n("offs"), "pièce revient", "pièces reviennent")} à Off dans MAIN` : ""].filter(Boolean).join(" ; ") + `.${ev.by ? ` Fusionnée par ${ev.by}.` : ""}`,
      ...(ev.tip ? { links: [`point:${ev.tip}`] } : {}) };
  }
  if (ev.type === "drop") return { kind: E.kind, title: `Branche « ${cut(ev.name, 80)} » abandonnée`, how: how("drop"), branch: ev.name, ...(ev.tip ? { links: [`point:${ev.tip}`] } : {}),
    why: `Abandonnée dans l'Historique : ses points restent, « Reprendre » la rouvre. Ne pas reproposer ce qu'elle essayait sans dire ce qui a changé.` };
  if (ev.type === "freeze") return { kind: E.kind, title: `${ev.pn} rév. ${ev.rev} gelée${ev.name ? ` — ${cut(ev.name, 60)}` : ""}`, how: how("freeze"), links: ev.key ? [ev.key] : [],
    why: `Gelée${ev.author ? ` par ${ev.author}` : ""} : son contenu ne change plus ; sa revue de conception, par quelqu'un d'autre, la libère ou la refuse.` };
  if (ev.type === "review") {
    const ok = ev.decision === "released", open = (ev.open || []).map((s) => String(s).trim()).filter(Boolean);
    return { kind: E.kind, title: `${ev.pn} rév. ${ev.rev} ${ok ? "libérée" : "refusée"}`, how: how("review"), links: ev.key ? [ev.key] : [],
      why: `Revue de conception${ev.by ? ` : décision de ${ev.by}` : ""}.${ev.why ? ` ${cut(ev.why, 600)}` : ""}${open.length ? ` Points ouverts : ${open.slice(0, 6).join(" ; ")}.` : ""}` };
  }
  if (ev.type === "align") return { kind: E.kind, title: `${ev.key} alignée — ${cut(ev.title, 90)}`, how: how("align"), links: [`req:${ev.key}`],
    why: `${cut(ev.why, 600)}${ev.from ? ` Avant : « ${cut(ev.from, 300)} ».` : ""}${ev.to ? ` Après : « ${cut(ev.to, 300)} ».` : ""}` };
  if (ev.type === "icd-freeze") return { kind: E.kind, title: `ICD rév. ${ev.rev} gelée${ev.oem ? ` avec ${cut(ev.oem, 60)}` : ""}`, how: how("icd-freeze"), links: ["icd"],
    why: `Gelée${ev.by ? ` par ${ev.by}` : ""} : ${pl(ev.rows || 0, "ligne")} de l'interface avec l'OEM ne changent plus ; le prochain changement ouvre la révision suivante.${ev.note ? ` ${cut(ev.note, 300)}` : ""}` };
  if (ev.type === "program-freeze") return { kind: E.kind, title: `Cadre de programme rév. ${ev.rev} gelé`, how: how("program-freeze"), links: ["program"],
    why: `Gelé${ev.by ? ` par ${ev.by}` : ""} : ${pl(ev.rows || 0, "ligne")} — coût cible, volumes, procédés, normes, délai, budgets — ne changent plus ; le prochain changement ouvre la révision suivante.${ev.note ? ` ${cut(ev.note, 300)}` : ""}` };
  if (ev.type === "kicad") return { kind: E.kind, title: `Retour de KiCad repris : ${cut(ev.board, 40)}`, how: how("kicad", ev.file || ""), links: ev.board ? [`board:${ev.board}`] : [],
    why: `${cut(ev.note, 1400)} Ce qui vient de KiCad est verrouillé : Placer, Router et la régénération des blocs n'y touchent plus ; Ctrl + Z défait le retour.` };
  if (ev.type === "capitalize") { const n = ev.confirmed || [], w = ev.proposed || [];
    return { kind: E.kind, title: `${ev.lot} capitalisé — ${pl(n.length, "leçon rangée", "leçons rangées")}`, how: how("capitalize"), ...(ev.branch ? { branch: ev.branch } : {}),
      why: `L'intégration du lot ${ev.lot}${ev.by ? `, cochée par ${ev.by}` : ""} : ${n.length ? `${n.join(", ")} confirmée${n.length > 1 ? "s" : ""} et rangée${n.length > 1 ? "s" : ""}` : "aucune leçon confirmée"}${w.length ? ` ; ${w.length} encore proposée${w.length > 1 ? "s" : ""} (${w.join(", ")})` : ""}. Ce que le lot a appris part dans l'expérience de l'équipe ; le reste reste au projet.` }; }
  if (ev.type === "align-drop") return { kind: E.kind, title: `Proposition d'Orbit écartée sur ${ev.key} — ${cut(ev.title, 80)}`, how: how("align-drop"), links: [`req:${ev.key}`],
    why: `L'exigence du client reste telle quelle.${ev.why ? ` Ce qu'Orbit proposait : ${cut(ev.why, 400)}` : ""}` };
  return null;
}

/** Write what an event means in the memory — to be called INSIDE the step that takes the decision. Closes the entry it contradicts (an AI answer
    undone, a branch taken back). o : { now } → the entry written, or null. */
export function autoNote(project, ev, o = {}) {
  if (!autoOn(project) || !ev) return null;
  const now = o.now || new Date().toISOString(), list = memoryOf(project);
  if (ev.type === "ai-undo" && ev.id) for (const e of list.filter((x) => byOrbit(x) && isOpen(x) && x.kind === "decided" && String(x.how || "").endsWith(` ${ev.id}`))) closeEntry(project, e.id, "revisited", { now, by: AUTO_BY, note: "réponse défaite par « Revenir à avant »" });
  if (ev.type === "resume") {
    for (const e of list.filter((x) => byOrbit(x) && isOpen(x) && x.kind === "rejected" && x.branch === ev.name && String(x.how || "").includes(AUTO_EVENTS.drop.label))) closeEntry(project, e.id, "revisited", { now, by: AUTO_BY, note: "branche reprise dans l'Historique" });
    return null;
  }
  const e = entryOf(ev); if (!e) return null;
  const lesson = lessonHint(e, project, ev.type === "ai-undo" ? "ai-undo" : "cite");      // a lesson proposed : a person files and confirms it (core/lessons.js)
  return addEntry(project, { ...e, by: AUTO_BY, ...(lesson ? { lesson } : {}) }, { now });
}
