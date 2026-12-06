/* DynamiteOrbit.ai — PCBA : what a board still asks for, said to the guide of the top bar. Two lists, both pure.
   boardGuide(board) — what the board itself shows, cheap enough to run for every board of a project at every redraw : functions without a
   solution, drafts of an AI to read, an outline without size, parts to place, a high-voltage net without its voltage.
   boardChecksGuide(board, r) — what the checks found, read from results the screen has already computed : electrical rules, zones,
   placement, links to route, design rules.
   Four levels, as everywhere : error (à corriger), todo (à entrer), warn (à vérifier), tip (conseil). Every entry says the step of the flow
   — or the classic view — where it is settled (`step`), so that a click on its line goes there. */

import { draftsOf } from "../core/ai_draft.js";
import { blockProblems } from "./block_sheet.js";
import { pinReport } from "./mcu_pins.js";
import { boardConnectors } from "./board_connectors.js";
import { LIBRARY } from "./library.js";

const many = (n, one, more) => `${n} ${n > 1 ? more : one}`, some = (list, n = 3) => `${list.slice(0, n).join(", ")}${list.length > n ? "…" : ""}`;

/** What the board itself shows. → [{ level, text, step, field }] */
export function boardGuide(board) {
  const out = [], b = board || {}, id = b.id || "Carte", say = (level, text, step, field = null) => out.push({ level, text: `${id} — ${text}`, step, field });
  const fs = b.functions || [], blocks = b.blocks || [], parts = b.parts || [], nets = b.nets || [], bare = b.board || {};
  const imp = b.imported || null;
  if (!fs.length && !blocks.length && !imp) { say("todo", "décrivez ce que la carte doit faire : ajoutez une première fonction, ou choisissez un bloc de circuit.", "fonctions", "functions"); return out; }
  /* a board read from another tool (pcba/ecad.js) : what was approached and what was not read are to check ; the heights of its bodies are examples */
  if (imp) {
    const ap = (imp.approx || []).length, un = (imp.unread || []).length;
    if (ap || un) say("warn", `carte lue de ${imp.tool} (${imp.file}, ${imp.on}) : ${many(ap, "point approché", "points approchés")}, ${many(un, "élément non lu", "éléments non lus")} — à comparer à la carte d'origine (Nomenclature, Carte et couches).`, "layout", "imported");
    const guessed = Object.values(b.library || {}).filter((c) => c.zGuess).length;
    if (guessed) say("todo", `${many(guessed, "empreinte importée a", "empreintes importées ont")} une hauteur d'exemple (le fichier n'en donne pas) : entrez la hauteur des corps avant l'assemblage et l'isolation.`, "bom", "height");
    if ((b.pours || []).length) say("warn", `${many(b.pours.length, "zone de cuivre importée n'est ni dessinée ni vérifiée", "zones de cuivre importées ne sont ni dessinées ni vérifiées")} : les pastilles que seule une zone relie restent « à router ».`, "layout", "pours");
    if (!fs.length && !blocks.length) say("tip", "carte importée : ses fonctions ne sont pas dans le fichier — décrivez-les pour que la revue et le labo sachent ce qu'elle doit faire.", "fonctions", "functions");
    if (!fs.length && !blocks.length) return out;
  }
  const orphan = fs.filter((f) => !f.block && f.kind !== "contrainte" && !fs.some((c) => c.parent === f.id));
  if (orphan.length) say("todo", `${many(orphan.length, "fonction sans solution", "fonctions sans solution")} (${some(orphan.map((f) => f.id))}) : donnez-${orphan.length > 1 ? "leur" : "lui"} un bloc de circuit.`, "fonctions", "functions");
  const drafts = draftsOf(b), cited = drafts.filter((d) => d.norms.length).length;
  if (drafts.length) say("warn", `${many(drafts.length, "élément proposé par une IA attend", "éléments proposés par une IA attendent")} votre lecture : confirmez-${drafts.length > 1 ? "les" : "le"}${cited ? `, avec l'édition et la clause des normes citées (${cited})` : ""} — la revue ne passe pas avant.`, "fonctions", "drafts");
  const size = bare.size || [];
  if (!(size[0] > 0 && size[1] > 0)) say("error", "donnez la largeur et la hauteur de la carte nue.", "implantation", "size");
  else if (blocks.length && !(bare.holes || []).length) say("tip", "aucun trou de fixation : la carte ne se fixe à rien — ajoutez-en, ou liez-la à sa pièce mécanique.", "implantation", "holes");
  const unplaced = parts.filter((p) => !p.at);
  if (unplaced.length) say("todo", `${many(unplaced.length, "composant à placer", "composants à placer")} (${some(unplaced.map((p) => p.ref))}) : bouton « Placer » du layout.`, "layout", "place");
  const blind = nets.filter((n) => n.class === "hv" && !(n.voltage > 0));
  if (blind.length) say("warn", `${many(blind.length, "net haute tension sans tension", "nets haute tension sans tension")} (${some(blind.map((n) => n.name))}) : son isolement ne peut pas être dimensionné.`, "classes", "voltage");
  const noRef = parts.filter((p) => !p.mpn && !p.dnp);
  if (parts.length && !unplaced.length && noRef.length) say("tip", `${many(noRef.length, "composant sans référence de fabricant", "composants sans référence de fabricant")} : à choisir avant de commander (Nomenclature).`, "bom", "mpn");
  /* a port a block does not have (an error of the import), a parameter not held as asked (pcba/block_sheet.js) : said, never silent */
  for (const x of blockProblems(b)) say(x.level === "error" ? "error" : "warn", x.text, "architecture", "blocks");
  const pr = pinReport(b); if (pr.missing.length) say("error", `${many(pr.missing.length, "signal sans broche du microcontrôleur", "signaux sans broche du microcontrôleur")} (${some(pr.missing.map((m) => `${m.net} ${m.cls.toUpperCase()}`))}) : le bloc du microcontrôleur dit pourquoi.`, "architecture", "pins");
  return out;
}

/** What the checks found. r : { erc, drc, zones : [text], placement : [{ message }], flow } — what the screen computed for its panels.
    → [{ level, text, step, field }] */
export function boardChecksGuide(board, r = {}) {
  const out = [], id = (board && board.id) || "Carte", say = (level, text, step, field = null) => out.push({ level, text: `${id} — ${text}`, step, field });
  const first = (list, sev) => { const f = (list || []).find((x) => x.severity === sev); return f ? `${f.rule} ${f.title}` : ""; }, done = (key) => !!(r.flow && (r.flow.steps.find((s) => s.key === key) || {}).state === "done");
  const erc = r.erc || { summary: { error: 0, warn: 0 }, findings: [] }, drc = r.drc || null, parts = (board && board.parts) || [];
  if (erc.summary.error) say("error", `${many(erc.summary.error, "erreur", "erreurs")} du contrôle électrique : ${first(erc.findings, "error")}${erc.summary.error > 1 ? "…" : ""}`, "architecture", "erc");
  if (erc.summary.warn) say("warn", `${many(erc.summary.warn, "avertissement", "avertissements")} du contrôle électrique : ${first(erc.findings, "warn")}${erc.summary.warn > 1 ? "…" : ""}`, "architecture", "erc");
  const zones = r.zones || [];
  if (zones.length && !done("implantation")) say("error", `${many(zones.length, "point à régler", "points à régler")} à l'implantation : ${zones[0]}`, "implantation", "zones");
  const placed = (r.placement || []).filter((p) => !/n'est pas encore placé/.test(p.message || ""));      // a part not placed yet is said once, by the board itself
  if (placed.length) say("error", `${many(placed.length, "défaut de placement", "défauts de placement")} : ${placed[0].message}`, "layout", "placement");
  const unplaced = parts.some((p) => !p.at), open = drc && drc.stats ? drc.stats.open : 0;
  if (parts.length && !unplaced && open > 0) say("todo", `${many(open, "liaison à router", "liaisons à router")} : bouton « Router », ou tracez-${open > 1 ? "les" : "la"} à la main.`, "layout", "route");
  if (drc && done("layout")) {      // before the layout is complete, the design rules speak of what is not drawn yet
    if (drc.summary.error) say("error", `${many(drc.summary.error, "erreur", "erreurs")} de règles de conception : ${first(drc.findings, "error")}${drc.summary.error > 1 ? "…" : ""}`, "verifs", "drc");
    if (drc.summary.warn) say("warn", `${many(drc.summary.warn, "avertissement", "avertissements")} des vérifications à examiner : ${first(drc.findings, "warn")}${drc.summary.warn > 1 ? "…" : ""}`, "verifs", "drc");
  }
  if (done("fabrication")) say("tip", "dossier de fabrication prêt : faites-le relire par l'atelier avant la première commande.", "fabrication", "fab");
  /* a connector the twin cannot draw by its series stays a box (pcba/board_connectors.js, v0.335.0) : said, to check */
  const plain = (() => { try { return boardConnectors(board, LIBRARY).filter((c) => !c.series && (c.end === "none" || c.problem)); } catch (e) { return []; } })();
  if (plain.length) say("warn", `${plain.map((c) => c.ref).join(", ")} : aucune série de la bibliothèque — ${plain.length > 1 ? "dessinés" : "dessiné"} en boîte sur le jumeau, sans boîtier d'en face (${plain[0].problem || plain[0].why}).`, "layout", "connectors");
  return out;
}
