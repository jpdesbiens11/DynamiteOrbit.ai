// One drop-down list to choose the artefact a screen shows (demande de JP, 29 novembre 2026 : « un menu déroulant clair similaire à
// celui des Pièces… on a présentement différentes interfaces selon le module et c'est mêlant »). core/artefact_groups.js, modules/artefact_pick.js.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { asmGroups, boardGroups, partsGroups, partAsmGroups, pickCount } from "../../web/js/core/artefact_groups.js";
import { NODE_KINDS } from "../../web/js/core/eco.js";

const asms = [{ id: "TOP", name: "Produit", instances: [{ id: "i1", asm: "SUB" }, { id: "i2", part: "P1" }] }, { id: "SUB", name: "Bloc", instances: [{ id: "i1", part: "P1" }] }];
const parts = [{ id: "P1", name: "Plaque", process: "machining", material: "AL6061" }, { id: "P2", name: "Coque", process: "injection", material: "PC" }];

test("assemblies : those at the head first, then the sub-assemblies — the colour and the pictogram of their kind in the map of the product", () => {
  const g = asmGroups(asms);
  assert.deepEqual(g.map((x) => x.label), ["Assemblages", "Sous-assemblages"]);
  assert.deepEqual(g.map((x) => x.items.map((i) => i.id)), [["TOP"], ["SUB"]]);
  assert.ok(g.every((x) => x.color === NODE_KINDS.assembly.color && x.items.every((i) => i.icon === NODE_KINDS.assembly.icon)));
  assert.equal(g[0].items[0].sub, "TOP · 2 éléments");
  assert.deepEqual(asmGroups([]), [], "no assembly, no group");
});

test("boards : the product's, then the test benches' ; parts keep the groups of the part studio", () => {
  const g = boardGroups([{ id: "B1", name: "Main" }, { id: "B2", role: "bench", name: "Banc" }]);
  assert.deepEqual(g.map((x) => x.items.map((i) => i.id)), [["B1"], ["B2"]]);
  assert.equal(g[0].color, NODE_KINDS.board.color); assert.ok(g[0].items.every((i) => i.icon === NODE_KINDS.board.icon));
  assert.deepEqual(partsGroups(parts).flatMap((x) => x.items.map((i) => i.id)).sort(), ["P1", "P2"]);
  const mixed = partAsmGroups(parts, asms).flatMap((x) => x.items.map((i) => i.id));
  assert.deepEqual(mixed.filter((i) => i.startsWith("part:")).sort(), ["part:P1", "part:P2"]); assert.deepEqual(mixed.slice(-2), ["asm:TOP", "asm:SUB"], "parts first, then assemblies, each id with its kind");
  assert.equal(pickCount(asmGroups(asms), "assemblage", "assemblages", "de tête puis sous-assemblages"), "2 assemblages, de tête puis sous-assemblages — tapez pour chercher.");
  assert.equal(pickCount(asmGroups([asms[1]]), "assemblage", "assemblages"), "", "one alone : nothing to say");
});

/* Every screen whose address names an artefact of the project chooses it with the same list. A new screen goes in one list or the other. */
const SRC = new URL("../../web/js/modules/", import.meta.url), files = readdirSync(SRC).filter((f) => f.endsWith(".js"));
const read = (f) => readFileSync(new URL(f, SRC), "utf8");
const PICKS = {      // key → the file that draws its list
  parts: "part_studio.js", pcb: "part_studio.js", extrusion: "part_studio.js", assembly: "assembly.js", drawings: "drawings.js", fab: "fab.js",
  fea: "fea.js", physics: "physics.js", check: "maker_screens.js", make: "maker_screens.js", buy: "wood_buy.js", cost: "cost.js", render: "render.js", labels: "labels.js", flex: "flex.js", busbar: "busbar.js", harness: "harness.js",
  creepage: "creepage.js", pcba: "pcba.js", elab: "elab.js", bench: "elab_table.js", eco: "eco.js", skills: "skills.js",
};
const NONE = {      // key → why it has nothing to choose
  home: "les projets, pas un artéfact du projet", icd: "l'ICD du projet : un seul document, ses lignes au centre", program: "le cadre de programme du projet : un seul document, ses lignes au centre", sources: "la bibliothèque de sources du projet : ses lignes au centre", lots: "le tableau des lots du projet : ses cartes au centre", start: "un parcours", help: "l'aide", account: "le compte", onshape: "la connexion", media: "une base de l'outil, pas du projet",
  library: "la bibliothèque de l'outil", process: "les procédés de l'outil", shop: "l'Atelier : toutes les pièces par nature, ses propres niveaux et chevrons",
  interfaces: "l'entrevue d'une pièce, ouverte depuis la pièce", history: "l'arbre des points : c'est le travail, pas un sélecteur",
  plm: "le tableau des révisions de tout le projet", review: "le tableau de tout le projet", report: "tout le projet", dfx: "tout le projet", dfe: "tout le produit",
  mvp: "les itérations du projet", team: "les membres", mreq: "la table des exigences", ereq: "la table des exigences", lreq: "la table des exigences",
  swreq: "un seul logiciel par projet", swio: "un seul logiciel par projet", swmis: "les missions : une liste ordonnée et éditée", swfind: "un seul logiciel par projet",
  swtest: "un seul logiciel par projet", swref: "les sources", backup: "la sauvegarde de tout le projet", memory: "la mémoire de tout le projet ; le bouton « Mémoire » la filtre sur l'artéfact de chaque écran", experience: "les leçons de tout le projet, groupées par domaine",
  hilrig: "le rig est généré de la Table du labo : toutes ses cartes ensemble",
};
const SW_V = "les étapes du V du logiciel : un seul logiciel par projet (software[0])";

test("every screen that shows an artefact of the project chooses it with the one drop-down list", () => {
  const keys = new Set();
  for (const f of files) for (const m of read(f).matchAll(/registerModule\(\{\s*key:\s*"([a-z]+)"/g)) keys.add(m[1]);
  assert.ok(keys.size > 30, `${keys.size} screens read`);
  for (const k of keys) assert.ok(PICKS[k] || NONE[k] !== undefined, `#/${k} : a new screen — say how it chooses its artefact (PICKS) or why it has nothing to choose (NONE)`);
  for (const [k, f] of Object.entries(PICKS)) assert.match(read(f), /artefactPick\(|pickList\(|partPicker\(|subjectPicker\(/, `#/${k} (${f}) chooses with the drop-down list`);
  assert.match(read("sw.js"), /software \|\| \[\]\)\[0\]/, SW_V);
});

test("the old ways are gone : no <select> and no bare list of links to choose the artefact shown", () => {
  assert.doesNotMatch(read("drawings.js"), /"aria-label": "Dessin affiché", onChange/);
  assert.doesNotMatch(read("pcba.js"), /el\("select", \{ "aria-label": "Carte"/);
  assert.doesNotMatch(read("fea.js"), /field\("Ce que l'on simule", sel\(/);
  assert.doesNotMatch(read("physics.js"), /"aria-label": "Pièce du projet", onChange/);
  assert.doesNotMatch(read("elab_table.js"), /el\("option", \{ value: "" \}, "Choisir…"\)/);
  for (const f of ["assembly.js", "render.js", "labels.js", "flex.js", "busbar.js", "elab.js"]) {
    const s = read(f); assert.match(s, /artefactPick\(/, `${f} : the list at the head`); assert.match(s, /"Tou(s|tes) les (assemblages|circuits|busbars|cartes)"/, `${f} : the whole list stays below, under a title that folds`);
  }
  assert.match(read("creepage.js"), /"data-artefact-pick": "iso" \}, subjectPicker\(/, "Isolation : the menu under the head, not in the middle of the panel");
});

/* JP, 29 novembre 2026, on a capture of the PCBA : « On peut descendre le menu déroulant juste au-dessous du tour svp… ça sera plus similaire aux autres
   pages… même chose pour tous les pages qui doivent appeler des pièces ou sous-assemblage ou compo ». The list is put right after the head of the left
   panel ; core/where_ui.js slots the line « où suis-je » and its « Tour » in between. */
test("the list sits right under the line « où suis-je » and its « Tour » — never in a head bar, never down in the panel", () => {
  assert.doesNotMatch(read("artefact_pick.js"), /o\.inline/, "no head-bar form of the list any more");
  for (const f of files) assert.doesNotMatch(read(f), /artefactPick\(\{\s*inline/, `${f} : no menu in a head bar`);
  assert.match(readFileSync(new URL("../../web/js/core/where_ui.js", import.meta.url), "utf8"), /side\.after\(el\("div", \{ class: "where-line"/, "the line « où suis-je » goes right after the head");
  const pcba = read("pcba.js"), bar = pcba.slice(pcba.indexOf('class: "pcba-title"'), pcba.indexOf("head.append(flowDiagram"));
  assert.ok(bar.length > 50); assert.doesNotMatch(bar, /artefactPick\(|pickList\(/, "PCBA : the head bar no longer holds the menu");
  assert.match(pcba, /const lh = left\.querySelector\("\.side-head"\); if \(lh\) lh\.after\(pick\)/, "PCBA : the menu right after the head of the left panel, at every step and in every classic view");
  const phys = read("physics.js");
  assert.match(phys, /left\.querySelector\("\.side-head"\)\.after\(pick\)/, "Physique : the part of the calculation under « Tour »");
  assert.doesNotMatch(phys, /el\("h3", null, "Pièce du projet \(facultatif\)"\)/, "Physique : no longer down in the panel");
  const eco = read("eco.js");
  assert.match(eco, /el\("div", \{ class: "side-head" \}, el\("h2", null, "Écosystème"\)\),\s*el\("div", \{ class: "side-actions", "data-artefact-pick": "eco" \},\s*pickList\(/, "Écosystème : what is handed over, right after the head, before the package");
  assert.doesNotMatch(eco, /el\("h3", null, "Ce que l'on confie"\)/, "Écosystème : no longer down in the panel");
  assert.match(read("flex.js"), /left\.append\(head\(\), picker\(\)\)/); assert.match(read("flex_tree.js"), /left\.append\(ctx\.head\(\), ctx\.picker\(\)\)/, "a branched circuit has the menu too");
  for (const f of ["assembly.js", "drawings.js", "labels.js"]) assert.match(read(f), /left\.append\(artefactPick\(/, `${f} : appended right after the head`);
  assert.match(read("elab.js"), /querySelector\("\.side-head"\)\.after\(artefactPick\(/, "Labo : right after the head");
});
