/* DynamiteOrbit.ai — the memory of a project : what was done, decided, set aside for good (rejected), put aside for later (parked), the work
   queue and the open questions — what an intern would remember of a design project over the weeks (JP, 29 novembre 2026 : « un log de
   mémoire extensif qui permet à Claude de relire ce qui a été fait, décidé, écarté, mis de côté temporairement dans une file de travail…
   comme un stagiaire se rappellerait du projet au fil du temps… un petit résumé exécutif comme un mini scrum en début de session » ; par menu :
   « Dans le .dwiz », « À chaque reprise », « Par genre », « La mémoire de l'écran »). Then : « assure-toi du format visuel du sommaire
   mini-scrum… tableau, diagramme et/ou label visuelles » and « comment le user peut jeter un œil à ce qu'il y a dans la mémoire et que ce soit
   facile à naviguer même si c'est seulement dans le .wiz ».
   project.memory = [entry] — kept in the .dwiz right after the description, OUT of the restore points (core/history.js SKIP : going back to a
   point undoes no decision), merged by id when a teammate's file is read (mergeMemory), carried to every AI (aiBlock). « Fait » is not an
   entry : it is the point of the Historique, shown beside. What it follows : the work lists of GTD (David Allen : Next, Waiting, Someday) and
   the decision log of an engineering project (a decision says its options and why) ; the mini-scrum is the « où on en est » of a daily stand-up.
   An entry : { id "M-024", kind, title, why?, at, by, how? ("menu" | "message"), branch?, point?, links? ["part:ID", "assembly:ID", "board:ID",
   "sw", "req:KEY", "point:P13"], options? [text], chosen? (1-based), order? (next), on? (whom one waits for), due?, reopen? (parked : when to
   reopen), gauge? { have, need, unit, haveText, needText }, closed? { at, by, how, note }, edited?, was? (its id in the file it came from) }.
   Pure : no page, no store. */

import { sourcesBlock } from "./project_sources.js";
import { tidyLesson } from "./lesson_bits.js";

/** The kinds of entry, in the order the screen groups them. gtd : the word of the method ; close : what closing one means. */
export const MEM_KINDS = {
  next: { label: "À faire", group: "File de travail · Next", gtd: "Next", icon: "play", color: "#ea580c", close: "Fait", closeHow: "done" },
  waiting: { label: "En attente", group: "En attente · Waiting", gtd: "Waiting", icon: "hourglass", color: "#0891b2", close: "Reçu", closeHow: "received" },
  question: { label: "Question ouverte", group: "Questions ouvertes", icon: "help", color: "#ca8a04", close: "Répondue", closeHow: "answered" },
  decided: { label: "Décidé", group: "Décidé", icon: "flag", color: "#2563eb", close: "Remettre en question", closeHow: "revisited" },
  rejected: { label: "Écarté", group: "Écarté · ne pas reproposer", icon: "ban", color: "#dc2626", close: "Remettre en question", closeHow: "revisited" },
  parked: { label: "Mis de côté", group: "Mis de côté · Someday", gtd: "Someday", icon: "shelf", color: "#7c3aed", close: "Rouvrir", closeHow: "reopened" },
  session: { label: "Séance", group: "Séances", icon: "chat", color: "#0f766e" },
};
export const KIND_ORDER = Object.keys(MEM_KINDS);
/** « Fait » : the points of the Historique, shown with the memory but never an entry of it. */
export const DONE = { label: "Fait", group: "Fait · les points de l'Historique", icon: "check", color: "#16a34a" };
/** The words of the ways an entry closes. */
export const CLOSE_WORDS = { done: "fait", received: "reçu", answered: "répondue", revisited: "remise en question", reopened: "rouverte", dropped: "abandonnée" };
/** The words of the trade for the memory, for the glossary of the Help (core/terms.js) : [English, French, what it is]. */
export const MEM_TERMS = [
  ["Next action", "prochaine action", "GTD : la prochaine chose concrète à faire ; la file de travail de la Mémoire"],
  ["Waiting for", "en attente de", "GTD : ce qu'une autre personne doit rendre, avec qui et pour quand"],
  ["Someday / Maybe", "mis de côté", "GTD : gardé pour plus tard, avec la condition pour le rouvrir"],
  ["Decision log", "journal des décisions", "chaque décision avec les options vues et pourquoi : l'entrée « Décidé » de la Mémoire"],
  ["Stand-up (mini-scrum)", "point quotidien (mini-scrum)", "où on en est, ce qui suit, ce qui bloque : la carte « Reprendre » d'un projet"],
];
/** The kinds of link an entry carries, with their word. */
export const LINK_KINDS = { part: "Pièce", assembly: "Assemblage", board: "Carte", sw: "Logiciel", req: "Exigence", point: "Point" };

const LIMITS = { title: 160, why: 2000, note: 600, option: 200 };
const clean = (s, n) => String(s === undefined || s === null ? "" : s).replace(/\s+/g, " ").trim().slice(0, n);
const clone = (x) => JSON.parse(JSON.stringify(x));
const isOpen = (e) => !!e && !e.closed;
export { isOpen };
const day = (iso) => String(iso || "").slice(0, 10);
const pl = (n, one, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;
const countLine = (c) => `${c.next} à faire · ${c.waiting} en attente · ${pl(c.question, "question")} · ${pl(c.decided, "décidé")} · ${pl(c.rejected, "écarté")} · ${c.parked} de côté`;
const fold = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** The memory of a project (never null). */
export const memoryOf = (project) => (project && Array.isArray(project.memory) ? project.memory : []);
/** The number of an id, 0 when it is not one of ours. */
const numOf = (id) => { const m = /^M-(\d+)$/.exec(String(id || "")); return m ? Number(m[1]) : 0; };
/** The next free id : « M-001 », « M-002 »… */
export function nextId(list) { const n = (list || []).reduce((m, e) => Math.max(m, numOf(e && e.id)), 0) + 1; return `M-${String(n).padStart(3, "0")}`; }

/** Canonical order : by kind, open before closed, the queue by its order, then the newest first. A sorted copy. */
export function sortMemory(list) {
  const rank = (e) => { const i = KIND_ORDER.indexOf(e.kind); return i < 0 ? KIND_ORDER.length : i; };
  return [...(list || [])].sort((a, b) => rank(a) - rank(b) || (a.closed ? 1 : 0) - (b.closed ? 1 : 0)
    || (a.kind === "next" && b.kind === "next" ? (a.order || 999) - (b.order || 999) : 0)
    || String(b.at || "").localeCompare(String(a.at || "")) || numOf(a.id) - numOf(b.id));
}

/** What is wrong with an entry, in words (an entry from an AI or a file is read, not believed). → [text] */
export function entryProblems(e) {
  const out = [];
  if (!e || typeof e !== "object") return ["une entrée doit être un objet"];
  if (!MEM_KINDS[e.kind]) out.push(`genre inconnu « ${e.kind} » (${KIND_ORDER.join(", ")})`);
  if (!clean(e.title, LIMITS.title)) out.push("il manque le titre");
  if (e.links !== undefined && (!Array.isArray(e.links) || e.links.some((l) => !LINK_KINDS[String(l).split(":")[0]]))) out.push("un lien doit être part:ID, assembly:ID, board:ID, sw, req:CLÉ ou point:P1");
  if (e.options !== undefined && !Array.isArray(e.options)) out.push("options : une liste de textes");
  if (e.gauge !== undefined && !(e.gauge && Number.isFinite(e.gauge.have) && Number.isFinite(e.gauge.need) && e.gauge.need !== 0)) out.push("gauge : { have, need } en nombres");
  return out;
}
/** An entry as kept : cleaned, cut to length, empty fields left out. */
export function tidyEntry(e) {
  const t = clean(e.title, 400), x = { id: e.id, kind: e.kind, title: t.length > LIMITS.title ? `${t.slice(0, LIMITS.title - 1).trimEnd()}…` : t };      // a title cut says so      // the order of the keys is the order the .dwiz writes them : a file read back is the same object
  for (const k of ["at", "by", "how", "branch", "point"]) if (clean(e[k], 200)) x[k] = clean(e[k], 200);
  if (e.kind === "next" && Number.isFinite(e.order)) x.order = e.order;
  for (const k of ["on", "due", "reopen", "edited", "was"]) if (clean(e[k], 200)) x[k] = clean(e[k], 200);
  if (Array.isArray(e.links) && e.links.length) x.links = [...new Set(e.links.map((l) => clean(l, 120)).filter(Boolean))];
  if (Array.isArray(e.options) && e.options.length) x.options = e.options.map((o) => clean(o, LIMITS.option)).filter(Boolean);
  if (x.options && Number.isInteger(e.chosen) && e.chosen >= 1 && e.chosen <= x.options.length) x.chosen = e.chosen;
  if (e.gauge && Number.isFinite(e.gauge.have) && Number.isFinite(e.gauge.need)) x.gauge = { have: e.gauge.have, need: e.gauge.need, ...(e.gauge.unit ? { unit: clean(e.gauge.unit, 12) } : {}), ...(e.gauge.haveText ? { haveText: clean(e.gauge.haveText, 80) } : {}), ...(e.gauge.needText ? { needText: clean(e.gauge.needText, 80) } : {}) };
  if (e.closed && typeof e.closed === "object") x.closed = { at: clean(e.closed.at, 40), ...(e.closed.by ? { by: clean(e.closed.by, 80) } : {}), how: CLOSE_WORDS[e.closed.how] ? e.closed.how : "done", ...(e.closed.note ? { note: clean(e.closed.note, LIMITS.note) } : {}) };
  if (String(e.why || "").trim()) x.why = String(e.why).trim().slice(0, LIMITS.why);
  const L = tidyLesson(e.lesson); if (L) x.lesson = L;      // a lesson : worth more than this project (core/lessons.js)
  return x;
}
/** Add an entry — to be called inside one step of the store. e : the entry without its id ; o.now. → the entry kept */
export function addEntry(project, e, o = {}) {
  const list = memoryOf(project), now = o.now || new Date().toISOString();
  const x = tidyEntry({ ...e, id: nextId(list), at: e.at || now });
  if (x.kind === "next" && !Number.isFinite(x.order)) x.order = list.filter((y) => y.kind === "next" && isOpen(y)).reduce((m, y) => Math.max(m, y.order || 0), 0) + 1;
  project.memory = sortMemory([...list, x]);
  return x;
}
/** Change an entry (title, why, links…) ; its id, its kind of origin and its date stay. → the entry, or null */
export function editEntry(project, id, patch, o = {}) {
  const list = memoryOf(project), i = list.findIndex((e) => e.id === id); if (i < 0) return null;
  const x = tidyEntry({ ...list[i], ...patch, id, at: list[i].at, edited: o.now || new Date().toISOString() });
  const next = [...list]; next[i] = x; project.memory = sortMemory(next);
  return x;
}
/** Close an entry : a next action done, a question answered, a decision put back in question. Nothing is deleted. → the entry, or null */
export function closeEntry(project, id, how, o = {}) {
  const e = memoryOf(project).find((x) => x.id === id); if (!e) return null;
  const now = o.now || new Date().toISOString();
  return editEntry(project, id, { closed: { at: now, how: how || (MEM_KINDS[e.kind] || {}).closeHow || "done", ...(o.by ? { by: o.by } : {}), ...(o.note ? { note: o.note } : {}) } }, { now });
}
/** Open a closed entry again. */
export function reopenEntry(project, id, o = {}) {
  const list = memoryOf(project), i = list.findIndex((e) => e.id === id); if (i < 0) return null;
  const { closed, ...rest } = list[i]; void closed;
  const x = { ...rest, edited: o.now || new Date().toISOString() };
  project.memory = sortMemory(list.map((e, j) => (j === i ? x : e)));
  return x;
}
/** Move a next action up (-1) or down (+1) in the queue. → true when it moved */
export function moveNext(project, id, delta) {
  const q = sortMemory(memoryOf(project)).filter((e) => e.kind === "next" && isOpen(e)), i = q.findIndex((e) => e.id === id), j = i + delta;
  if (i < 0 || j < 0 || j >= q.length) return false;
  [q[i], q[j]] = [q[j], q[i]]; const order = new Map(q.map((e, k) => [e.id, k + 1]));
  project.memory = sortMemory(memoryOf(project).map((e) => (order.has(e.id) ? { ...e, order: order.get(e.id) } : e)));
  return true;
}

/** When an entry last changed after it was written — an edit, a closure —, "" when never : the date it was written is not a change (a replay
    of the same iteration dates it otherwise, tools/memory.mjs readEntries). */
export const touched = (e) => [e && e.edited, e && e.closed && e.closed.at].filter(Boolean).map(String).sort().pop() || "";
/** The same entry, as another file has it : the same id with the same date and author — or, whatever its date, the same id, kind and title
    (the same iteration replayed on another file : the 🔀 MIX replays what a 📐 DSG session played, v0.346.0). */
export const sameEntry = (a, b) => !!a && !!b && a.id === b.id && ((a.at === b.at && a.by === b.by) || (a.kind === b.kind && a.title === b.title));
/** Merge the memory of another file (a teammate, an iteration of Claude) into ours. The same entry (sameEntry), or the same one under another
    id (same date, author, kind and title), keeps its latest change (`touched` : an edit, a closure) — ours keeps its id, date and author ; a
    new one comes in ; one whose id is taken here by another entry comes in under the next free id (`was` keeps the old). An entry changed in
    their file (edited, closed) whose id is another entry here changes nothing here : it comes in under the next id, and `unmatched` says it.
    → { list, added: [id], changed: [id], renamed: [[theirs, ours]], unmatched: [{ id, as, title, here }] } */
export function mergeMemory(mine, theirs) {
  const out = (mine || []).map(clone), added = [], changed = [], renamed = [], unmatched = [];
  for (const t0 of theirs || []) {
    if (entryProblems(t0).length) continue;
    const t = tidyEntry(t0), i = out.findIndex((e) => e.id === t.id);
    const j = i >= 0 && sameEntry(out[i], t) ? i : out.findIndex((e) => e.at === t.at && e.by === t.by && e.kind === t.kind && e.title === t.title);      // already here, maybe under another id
    if (j >= 0) {
      const e = out[j];
      if (touched(t) > touched(e)) { out[j] = tidyEntry({ ...t, id: e.id, at: e.at, by: e.by, was: e.was }); changed.push(e.id); }
      continue;
    }
    if (i >= 0) {
      const id = nextId(out); renamed.push([t.id, id]); out.push({ ...t, id, was: t.was || t.id }); added.push(id);
      if (touched(t)) unmatched.push({ id: t.id, as: id, title: t.title, here: out[i].title });      // it meant to close or change an entry : not this one
    } else { out.push(t); added.push(t.id); }
  }
  return { list: sortMemory(out), added, changed, renamed, unmatched };
}

/* ---------- reading the memory ---------- */
/** The history of the project, for the tree of the card : the points, their branch and « vous êtes ici ». */
function treeOf(project) {
  const h = (project && project.history) || {}, pts = [...(h.points || [])].sort((a, b) => (a.n || 0) - (b.n || 0));
  const lanes = []; for (const p of pts) if (!lanes.includes(p.branch || "MAIN")) lanes.push(p.branch || "MAIN");
  if (lanes.includes("MAIN")) { lanes.splice(lanes.indexOf("MAIN"), 1); lanes.unshift("MAIN"); }
  const dropped = new Set(Object.keys(h.dropped || {}).filter((k) => h.dropped[k]));
  return { head: h.head || null, lanes, points: pts.map((p) => ({ id: p.id, n: p.n, parent: p.parent || null, branch: p.branch || "MAIN", at: p.at, label: p.label || "", kind: p.kind })), dropped };
}
/** The mini-scrum : where the project stands, in a few figures and lines — the card (core/memory_card.js), the text (scrumText) and the AI block
    read this. o : { now, seen (when this person last opened the project) }. */
export function scrumOf(project, o = {}) {
  const all = sortMemory(memoryOf(project)), open = all.filter(isOpen), tree = treeOf(project), seen = o.seen || "";
  const of = (k) => open.filter((e) => e.kind === k), newest = (l) => [...l].sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")));
  const here = tree.points.find((p) => p.id === tree.head) || tree.points[tree.points.length - 1] || null;
  const rejectedBranches = new Set(of("rejected").filter((e) => e.branch && !(e.links || []).some((l) => !l.startsWith("point:"))).map((e) => e.branch));
  return {
    name: (project && project.name) || "Projet sans nom", at: o.now || new Date().toISOString(),
    here: here ? { id: here.id, label: here.label, branch: here.branch } : null, tree: { ...tree, rejected: rejectedBranches },
    fresh: seen ? all.filter((e) => String(e.edited || e.at || "") > seen) : [],
    counts: Object.fromEntries(KIND_ORDER.map((k) => [k, k === "decided" || k === "session" ? all.filter((e) => e.kind === k && !e.closed).length : of(k).length])),
    next: of("next").slice(0, 3), waiting: [...of("waiting")].sort((a, b) => String(a.due || "9").localeCompare(String(b.due || "9"))),
    decided: newest(all.filter((e) => e.kind === "decided" && !e.closed)).slice(0, 3), questions: newest(of("question")).slice(0, 3),
    rejected: newest(of("rejected")).slice(0, 6), parked: newest(of("parked")), session: newest(all.filter((e) => e.kind === "session"))[0] || null,
  };
}
/** The same, as plain lines (the terminal of Claude, the AI block, the comment of the .dwiz). */
export function scrumText(S) {
  const t = (l, n = 3) => l.slice(0, n).map((e) => e.title).join(" · ") || "—", c = S.counts;
  return [
    `${S.name} · mini-scrum · ${day(S.at)}`,
    S.fresh.length ? `Nouveau      ${S.fresh.length} entrée${S.fresh.length > 1 ? "s" : ""} depuis la dernière ouverture : ${t(S.fresh)}` : null,
    `Où on en est ${S.here ? `${S.here.id} · ${S.here.branch} — ${S.here.label}` : "aucun point posé"}`,
    `Compte       ${countLine(c)}`,
    `Prochaine    ${S.next.length ? S.next.map((e, i) => `${i + 1}. ${e.title}`).join("  ") : "—"}`,
    S.waiting.length ? `En attente   ${S.waiting.map((e) => `${e.title}${e.on ? ` (${e.on}${e.due ? `, ${day(e.due)}` : ""})` : ""}`).join(" · ")}` : null,
    `Décidé       ${t(S.decided)}`,
    `Questions    ${t(S.questions)}`,
    `Écarté       ${t(S.rejected, 6)}`,
    S.session ? `Séance       ${day(S.session.at)} — ${S.session.title}` : null,
  ].filter(Boolean);
}
/** The two lines of comment the .dwiz writes above the memory : the counts, and where one stands. → [text] */
export function memoryNote(project) {
  if (!memoryOf(project).length) return [];
  const S = scrumOf(project, { now: "" });
  return [countLine(S.counts),
    `Mini-scrum : ${S.here ? `ici ${S.here.id} (${S.here.branch})` : "aucun point"} · prochaine : ${S.next[0] ? S.next[0].title : "—"}${S.waiting[0] ? ` · en attente : ${S.waiting[0].title}` : ""}`];
}

/** The keys of memory links of what a screen shows (core/stairs.js aiTargetOf) : a sheet, a load case, an isolation lead to their artefact. → [key] */
export function memoryKeysOf(target) {
  const k = String((target && target.key) || ""), [kind, a, b] = k.split(":");
  if (kind === "part" || kind === "assembly" || kind === "board") return [k];
  if (kind === "drawing" || kind === "iso") return [`${a}:${b}`];
  if (kind === "case") return [`part:${a}`, `assembly:${a}`];
  if (kind === "sw") return ["sw"];
  return [];
}
/** The entries of an artefact (keys of memoryKeysOf) or of a point. */
export const entriesFor = (list, keys) => (list || []).filter((e) => (e.links || []).some((l) => keys.includes(l)) || (e.point && keys.includes(`point:${e.point}`)));
/** Search : every word must be found in the id, the title, the why, the links, the branch, the point or the kind. Accents do not count. */
/** JP, 30 novembre 2026 : « si c'est taggé par date, je pourrai faire le suivi de ce qui s'est passé. Ne jamais montrer plus que 25 entrées et donner
    l'option de tout voir l'historique au besoin. » */
export const SHOW_MAX = 25;
/** What a screen shows of a list : its SHOW_MAX most recent entries (by their date), in the order of the list — or all of them when asked.
    → { shown, total, hidden } */
export function recentFirst(list, all = false, max = SHOW_MAX) {
  const L = [...(list || [])]; if (all || L.length <= max) return { shown: L, total: L.length, hidden: 0 };
  const keep = new Set(L.slice().sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")) || String(b.id).localeCompare(String(a.id))).slice(0, max).map((e) => e.id));
  return { shown: L.filter((e) => keep.has(e.id)), total: L.length, hidden: L.length - max };
}
export function searchMemory(list, q) {
  const words = fold(q).split(/\s+/).filter(Boolean); if (!words.length) return [...(list || [])];
  return (list || []).filter((e) => { const hay = fold([e.id, e.title, e.why, (e.links || []).join(" "), e.branch, e.point, (MEM_KINDS[e.kind] || {}).label, e.by, e.on, (e.options || []).join(" ")].join(" ")); return words.every((w) => hay.includes(w)); });
}
/** A link, in words. */
export function linkLabel(project, link) {
  const [kind, ...rest] = String(link || "").split(":"), id = rest.join(":"), p = project || {};
  const find = (l) => (l || []).find((x) => x.id === id);
  if (kind === "part") { const x = find(p.parts); return x ? `${x.id} · ${x.name || ""}`.trim() : id; }
  if (kind === "assembly") { const x = find(p.assemblies); return x ? `${x.id} · ${x.name || ""}`.trim() : id; }
  if (kind === "board") { const x = find(p.boards); return x ? `${x.id} · ${x.name || ""}`.trim() : id; }
  if (kind === "sw") return "Logiciel du projet";
  if (kind === "req") return id;
  if (kind === "point") { const x = ((p.history || {}).points || []).find((q) => q.id === id); return x ? `${id} · ${x.label || ""}` : id; }
  return link;
}

/** The memory day by day : the points posed and the entries written, by kind. → { days: ["2026-11-22", …], rows: [{ kind, counts: [n per day] }] } */
export function byDay(project, list = memoryOf(project)) {
  const pts = ((project && project.history) || {}).points || [], days = [...new Set([...pts.map((p) => day(p.at)), ...list.map((e) => day(e.at))].filter(Boolean))].sort();
  const count = (items) => days.map((d) => items.filter((x) => day(x.at) === d).length);
  return { days, rows: [{ kind: "done", counts: count(pts) }, ...KIND_ORDER.map((k) => ({ kind: k, counts: count(list.filter((e) => e.kind === k)) }))].filter((r) => r.counts.some(Boolean)) };
}
/** The memory along the structure of the product : the assemblies with their parts and sub-assemblies, the boards, the software, the
    requirements, and the project itself for what is linked to nothing. Only the nodes that hold entries, and their parents. → [node] ;
    node : { key, label, kind, entries, total, children } */
export function byArtefact(project, list = memoryOf(project)) {
  const p = project || {}, asms = p.assemblies || [], used = new Set(), node = (key, label, kind, children = []) => {
    const entries = list.filter((e) => (e.links || []).includes(key)), kids = children.filter(Boolean);
    const total = entries.length + kids.reduce((n, c) => n + c.total, 0); return total ? { key, label, kind, entries, total, children: kids } : null;
  };
  const asmNode = (a, trail) => { if (!a || trail.includes(a.id)) return null; used.add(`assembly:${a.id}`);
    const kids = []; for (const i of a.instances || []) { if (i.asm) kids.push(asmNode(asms.find((x) => x.id === i.asm), [...trail, a.id])); else if (i.part && !kids.some((k) => k && k.key === `part:${i.part}`)) { used.add(`part:${i.part}`); const q = (p.parts || []).find((x) => x.id === i.part); kids.push(node(`part:${i.part}`, q ? `${q.id} · ${q.name || ""}` : i.part, "part")); } }
    return node(`assembly:${a.id}`, `${a.id} · ${a.name || ""}`, "assembly", kids.filter((k, j, all) => k && all.findIndex((y) => y && y.key === k.key) === j)); };
  const subs = new Set(asms.flatMap((a) => (a.instances || []).map((i) => i.asm).filter(Boolean)));
  const out = [...asms.filter((a) => !subs.has(a.id)).map((a) => asmNode(a, [])), ...asms.filter((a) => !used.has(`assembly:${a.id}`)).map((a) => asmNode(a, []))];
  out.push(...(p.parts || []).filter((q) => !used.has(`part:${q.id}`)).map((q) => node(`part:${q.id}`, `${q.id} · ${q.name || ""}`, "part")));
  out.push(...(p.boards || []).map((b) => node(`board:${b.id}`, `${b.id} · ${b.name || ""}`, "board")), node("sw", "Logiciel du projet", "sw"));
  const reqs = [...new Set(list.flatMap((e) => (e.links || []).filter((l) => l.startsWith("req:"))))].sort();
  if (reqs.length) out.push({ key: "reqs", label: "Exigences", kind: "req", entries: [], total: list.filter((e) => (e.links || []).some((l) => l.startsWith("req:"))).length, children: reqs.map((r) => node(r, r.slice(4), "req")).filter(Boolean) });
  const loose = list.filter((e) => !(e.links || []).some((l) => !l.startsWith("point:")));
  if (loose.length) out.push({ key: "project", label: `${p.name || "Le projet"} — sans artéfact`, kind: "project", entries: loose, total: loose.length, children: [] });
  return out.filter(Boolean);
}
/** The memory by branch of the Historique, MAIN first, then the branches in the order they were opened ; « Sans branche » last. → [{ branch, entries }] */
export function byBranch(project, list = memoryOf(project)) {
  const lanes = treeOf(project).lanes, named = [...new Set(list.map((e) => e.branch).filter(Boolean))], order = [...lanes, ...named.filter((b) => !lanes.includes(b))];
  const out = order.map((b) => ({ branch: b, entries: list.filter((e) => e.branch === b) })).filter((g) => g.entries.length);
  const none = list.filter((e) => !e.branch); if (none.length) out.push({ branch: "", entries: none });
  return out;
}

/** What the memory asks of the person : the guide of the Mémoire screen. → [{ level, text, id }] */
export function memoryGuide(project, o = {}) {
  const list = memoryOf(project), today = day(o.now || new Date().toISOString()), out = [];
  if (!list.length) return [{ level: "tip", text: "La mémoire est vide : écrivez la prochaine action, ou la dernière décision et pourquoi." }];
  for (const e of list.filter(isOpen)) {
    if (e.kind === "waiting" && !e.on) out.push({ level: "todo", id: e.id, text: `${e.id} : en attente de qui ? Dites-le, avec une date si vous l'avez.` });
    if (e.kind === "waiting" && e.due && day(e.due) < today) out.push({ level: "warn", id: e.id, text: `${e.id} : l'attente du ${day(e.due)} est dépassée — relancer, ou fermer « Reçu ».` });
    if (e.kind === "question" && !(e.links || []).length && !e.branch) out.push({ level: "warn", id: e.id, text: `${e.id} : une question se rattache à une exigence, un artéfact ou une branche.` });
    if ((e.kind === "decided" || e.kind === "rejected") && !e.why) out.push({ level: "tip", id: e.id, text: `${e.id} : ${e.kind === "decided" ? "une décision" : "une idée écartée"} dit pourquoi, pour qu'on ne la refasse pas.` });
    if (e.kind === "parked" && !e.reopen) out.push({ level: "tip", id: e.id, text: `${e.id} : quand la rouvrir ? Une condition (une date, un événement) la fera revenir.` });
  }
  if (!list.some((e) => e.kind === "next" && isOpen(e))) out.push({ level: "tip", text: "Aucune prochaine action : le mini-scrum ne dira pas par où reprendre." });
  return out;
}

/** What every AI reads before it proposes anything (the prompts of the AI doors) : where one stands, what is decided, what was rejected —
    never to be proposed again — and the open questions. → text, empty without memory */
export function aiBlock(project) {
  const src = sourcesBlock(project), mem = memoryBlock(project);      // what the project has read rides with its memory : every AI request carries both (core/project_sources.js)
  return [mem, src].filter(Boolean).join("\n\n");
}
function memoryBlock(project) {
  const list = memoryOf(project); if (!list.length) return "";
  const open = list.filter(isOpen), line = (e) => `- ${e.id} ${e.title}${e.why ? ` — ${e.why.replace(/\s+/g, " ").slice(0, 240)}` : ""}${e.branch ? ` [${e.branch}]` : ""}`;
  const part = (title, l) => (l.length ? [title, ...l.map(line)] : []);
  return ["MÉMOIRE DU PROJET — à lire avant de proposer (elle voyage dans le .dwiz, section « memory »)", ...scrumText(scrumOf(project, { now: "" })).slice(1), "",
    ...part("Écarté — NE PAS reproposer, sauf si la personne le demande :", open.filter((e) => e.kind === "rejected")),
    ...part("Décidé — à respecter :", list.filter((e) => e.kind === "decided" && !e.closed).slice(0, 15)),
    ...part("Questions ouvertes — y répondre si la demande les touche :", open.filter((e) => e.kind === "question")),
    "Ce que vous décidez, écartez ou laissez ouvert peut revenir en entrées « memory » (format dans la consigne) : la personne les relit avant qu'elles entrent."].join("\n");
}
/** The memory as a Markdown file (the backup, the Drive, any reader) : the mini-scrum, then the entries by kind. o.foot : the brand note. */
export function memoryMd(project, o = {}) {
  const list = sortMemory(memoryOf(project)), S = scrumOf(project, { now: o.now }), L = [`# Mémoire du projet — ${S.name}`, "", "```", ...scrumText(S), "```", ""];
  for (const k of KIND_ORDER) {
    const items = list.filter((e) => e.kind === k); if (!items.length) continue;
    L.push(`## ${MEM_KINDS[k].label}${MEM_KINDS[k].gtd ? ` (${MEM_KINDS[k].gtd})` : ""}`, "");
    for (const e of items) {
      L.push(`- **${e.id}** ${e.closed ? `~~${e.title}~~ (${CLOSE_WORDS[e.closed.how] || "fermée"} le ${day(e.closed.at)})` : e.title} — ${day(e.at)}${e.by ? `, ${e.by}${e.how === "menu" ? " par menu" : ""}` : ""}${e.branch ? ` · ${e.branch}` : ""}${e.point ? ` · ${e.point}` : ""}`);
      if (e.why) L.push(`  - Pourquoi : ${e.why}`);
      if (e.options) L.push(`  - Options vues : ${e.options.map((x, i) => (i + 1 === e.chosen ? `**${x}** (retenue)` : x)).join(" ; ")}`);
      if (e.on || e.due) L.push(`  - En attente de : ${e.on || "?"}${e.due ? `, ${day(e.due)}` : ""}`);
      if (e.reopen) L.push(`  - À rouvrir : ${e.reopen}`);
      if (e.gauge) L.push(`  - ${e.gauge.have} ${e.gauge.unit || ""} contre ${e.gauge.need} ${e.gauge.unit || ""} demandés`);
      if ((e.links || []).length) L.push(`  - Liens : ${e.links.map((l) => linkLabel(project, l)).join(" ; ")}`);
    }
    L.push("");
  }
  if (o.foot) L.push("---", "", o.foot, "");
  return L.join("\n");
}
/** The format an AI writes entries in, for the prompts. */
export const MEMORY_FORMAT = `Entrées de mémoire, au format .dwiz : une ligne « entry » par entrée (la section « Mémoire du projet » du fichier) ; une ligne en retrait continue celle du dessus.
entry M-001 decided title="…" at=2026-11-29 by=Claude branch="…" links=["part:ID", "req:CLÉ"] options=["A", "B"] chosen=1 why="…"
entry M-002 next title="…" order=1
entry M-003 question title="…" links=["req:CLÉ"]
entry M-004 rejected title="…" why="…"
entry M-005 parked title="…" reopen="quand …"
entry M-006 waiting title="…" on="qui" due=2026-12-01
Une entrée qui vaut au-delà du projet porte une leçon : lesson={ "to": "check" | "skill" | "library" | "project", "domain": "<id du skill>", "context": "…", "happened": "…", "now": "ce qu'on fait maintenant" } — écrite sans aucune donnée du projet quand elle va ailleurs ; elle arrive « proposée » : une personne la range et la confirme.
Genres : ${KIND_ORDER.join(", ")}. Gardez les numéros des entrées existantes ; une entrée nouvelle prend le numéro suivant.`;
