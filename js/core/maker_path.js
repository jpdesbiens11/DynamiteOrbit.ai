/* DynamiteOrbit.ai — the path « Une pièce » of the Bricoleur, in four screens : Décrire, Proposer, Vérifier, Fabriquer (JP, 9 décembre 2026 ;
   CLAUDE.md, « Le virage vers le bricolage »). Nothing new in the engine : Décrire is « Nouvelle pièce » step by step (core/shop_steps.js) or the
   door « Avec l'IA » of the Shop ; Proposer is the part in the Part studio ; Vérifier says in clear whether it can be made (the DFx) and whether
   it holds (the Simulation) ; Fabriquer gives the files for the printer or the laser, the drawing, the steps — and the shop of fab when it plays.
   « ÇA TIENT ? » SAID IN CLEAR (`holdsPlain`) : the verdict, the margin and what is not checked, in the words of someone of 16, read on a
   structural result of the Simulation (its yield strength over its peak stress). The tool promises only what it checks : what is not checked
   is always said. Pure : no page. */

import { partIssues } from "./guide_checks.js";

/** The four steps, in the order one goes. mod : the screen (its address takes the id of the part). */
export const PATH_STEPS = [
  { key: "describe", n: 1, title: "Décrire", en: "Describe", icon: "intent", color: "#7c3aed", mod: "shop", says: "Ce que la pièce doit faire, ce qui la touche, avec quoi vous la faites." },
  { key: "propose", n: 2, title: "Proposer", en: "Propose", icon: "part", color: "#2563eb", mod: "parts", says: "La pièce, construite : ses cotes se changent avec les curseurs." },
  { key: "verify", n: 3, title: "Vérifier", en: "Check", icon: "physics", color: "#dc2626", mod: "check", says: "Se fabrique-t-elle ? Tient-elle ? Dit en clair." },
  { key: "make", n: 4, title: "Fabriquer", en: "Make", icon: "print3d", color: "#ea580c", mod: "make", says: "Le fichier pour l'imprimante ou la découpe laser, le plan, les étapes." },
];
/** The step a screen belongs to (null : out of the path). */
export function stepOfScreen(key, args = []) {
  if (key === "shop") return args[0] === "new" || args[0] === "ai" ? "describe" : null;
  return { parts: "propose", check: "verify", fea: "verify", make: "make", fab: "make" }[key] || null;
}
/** The safety factor a maker aims at when nothing else is said (the Simulation offers 1.25 to 4) : 2, a usual margin for a static load. */
export const MAKER_TARGET = 2;

/** The last structural simulation kept for a part (project.simulations, modules/fea.js keep), or null. */
export function lastHold(project, partId) {
  const L = ((project && project.simulations) || []).filter((s) => s.target === partId && (!s.kind || s.kind === "structure"));
  return L.length ? L[L.length - 1] : null;
}

/** Where each step stands for a part : { key, hash, done, why } — done only when the project shows it. */
export function pathState(project, partId) {
  const part = ((project && project.parts) || []).find((p) => p.id === partId) || null, enc = encodeURIComponent(partId || "");
  const errors = part ? partIssues(part).filter((g) => g.level === "error") : [];
  const hold = part ? lastHold(project, partId) : null;
  return PATH_STEPS.map((s) => {
    if (s.key === "describe") return { ...s, hash: "#/shop/new", done: !!part, why: part ? `« ${part.name || part.id} » existe.` : "Aucune pièce choisie." };
    if (!part) return { ...s, hash: null, done: false, why: "Décrivez d'abord la pièce." };
    if (s.key === "propose") return { ...s, hash: `#/parts/${enc}`, done: !errors.length && !!part.material && !!part.process, why: errors.length ? `${errors.length} chose(s) à corriger.` : !part.material || !part.process ? "Sa matière ou son procédé manque." : "Construite, sa matière et son procédé choisis." };
    if (s.key === "verify") return { ...s, hash: `#/check/${enc}`, done: !!hold && holdsPlain(hold).state === "holds", why: hold ? holdsPlain(hold).title : "Pas encore essayée sous l'effort." };
    return { ...s, hash: `#/make/${enc}`, done: false, why: "Les fichiers se font à la demande : l'outil ne sait pas si la pièce est faite." };
  });
}

const n1 = (v, d = 1) => String(Math.round(v * 10 ** d) / 10 ** d).replace(".", ",");
/** What is never checked by the Simulation of a maker's part, said every time. */
export const NOT_CHECKED = [
  "Ce qui tient la pièce — les vis, le mur, la colle — n'est pas vérifié : seulement la pièce elle-même.",
  "Une pièce imprimée en 3D est plus faible entre ses couches que dans la matière pleine que le calcul suppose : souvent de moitié, parfois plus. Couchez-la pour que l'effort suive les couches.",
  "Un effort répété des milliers de fois (la fatigue), un choc, la chaleur ou le soleil ne sont pas essayés.",
  "Le maillage est grossier : la pointe d'effort au fond d'un coin vif ou au bord d'un trou peut être plus haute que celle trouvée.",
  "Les valeurs de la matière sont typiques : celles de votre bobine ou de votre planche peuvent différer.",
];

/** « Ça tient ? » in clear, on a kept structural simulation (or { result: { sf, sigma, delta } } of a live one). target : the factor aimed at.
    → { state: "none" | "unknown" | "holds" | "tight" | "fails", title, lines: [sentence], notChecked: [sentence], factor } */
export function holdsPlain(sim, target = MAKER_TARGET) {
  const T = Number.isFinite(target) && target >= 1 ? target : MAKER_TARGET;
  if (!sim || !sim.result) return { state: "none", title: "Pas encore essayée", lines: ["La pièce n'a pas encore été essayée sous l'effort. « Essayer sous l'effort » ouvre la Simulation : dites où elle est tenue et où on appuie, puis lancez."], notChecked: NOT_CHECKED, factor: null };
  const r = sim.result, sf = typeof r.sf === "number" && Number.isFinite(r.sf) ? r.sf : null, lines = [];
  if (typeof r.delta === "number") lines.push(`Au pire endroit, elle bouge de ${n1(r.delta, 2)} mm sous cet effort.`);
  if (sim.verdict === "fail") lines.push("Attention : le calcul à la main ne donne pas la même chose que la simulation. Vérifiez où la pièce est tenue et où on appuie.");
  if (sf === null) return { state: "unknown", title: "On ne sait pas", lines: ["La matière choisie n'a pas de limite connue dans la bibliothèque : l'outil ne peut pas dire si elle tient. Choisissez une matière connue.", ...lines], notChecked: NOT_CHECKED, factor: null };
  const margin = `Elle supporterait environ ${n1(sf)} fois cet effort avant de se déformer pour de bon.`;
  if (sf >= T) return { state: "holds", title: "Ça tient", lines: [margin, `C'est au moins les ${n1(T)} fois visées : une marge honnête pour un effort qui ne bouge pas.`, ...lines], notChecked: NOT_CHECKED, factor: sf };
  if (sf >= 1) return { state: "tight", title: "Ça tient, mais juste", lines: [margin, `C'est moins que les ${n1(T)} fois visées : un effort un peu plus fort, une couche mal collée, et elle peut plier. Épaississez là où c'est rouge, ou arrondissez les coins.`, ...lines], notChecked: NOT_CHECKED, factor: sf };
  return { state: "fails", title: "Ça ne tient pas", lines: [`Sous cet effort, la pièce plie pour de bon ou casse : elle ne supporte que ${n1(sf, 2)} fois l'effort.`, "Épaississez là où c'est rouge, changez de matière, ou appuyez moins fort.", ...lines], notChecked: NOT_CHECKED, factor: sf };
}

/** « Se fabrique-t-elle ? » in clear, from the findings of the DFx (analysis/dfx_api.js runDfx). → { state: "ok" | "warn" | "error" | "none", title, lines } */
export function makesPlain(res) {
  if (!res || res.unavailable || !Array.isArray(res.findings)) return { state: "none", title: "Pas encore vérifiée", lines: ["Les règles de fabrication n'ont pas pu être lues pour cette pièce."] };
  const errors = res.findings.filter((f) => f.severity === "error"), warns = res.findings.filter((f) => f.severity === "warning");
  const say = (f) => `${f.title || f.id} : ${f.message}`;
  if (errors.length) return { state: "error", title: "Pas encore : à corriger", lines: [`${errors.length} règle(s) de fabrication ne sont pas tenues — la pièce ne se ferait pas comme dessinée.`, ...errors.slice(0, 4).map(say)] };
  if (warns.length) return { state: "warn", title: "Oui, avec des remarques", lines: [`Elle se fabrique ; ${warns.length} remarque(s) à regarder.`, ...warns.slice(0, 4).map(say)] };
  return { state: "ok", title: "Oui", lines: ["Les règles de fabrication de son procédé sont tenues."] };
}

/** The files a maker takes for a part, by how it is made : the artefact keys of core/artifacts.js, in the order that serves. */
export function makeFiles(part) {
  const p = (part && part.process) || "";
  if (["fdm", "sla", "mjf", "lpbf"].includes(p)) return ["stl", "pdf", "gamme"];      // printed : the STL first
  if (p === "laser_cut" || ["plate", "sheet"].includes(part && part.family)) return ["flat", "pdf", "dxf", "gamme"];      // cut flat : the outline first
  if (p === "woodworking") return ["pdf", "dxf", "gamme"];      // sawn and drilled : the drawing to the bench (its cut list : the wood workstream)
  return ["pdf", "stl", "dxf", "gamme"];
}
