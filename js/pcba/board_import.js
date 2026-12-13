/* DynamiteOrbit.ai — PCBA: « Importer une carte » — the files of a board made elsewhere, recognised and read into a board of the platform.
   JP, 5 décembre 2026 : « PCBA, ajouter à la plateforme import Gerber, ODB++, projet Altium ou KiCad ». The platform does not replace those
   tools : it takes a board back from them — and what it does not read is said, never guessed.

   One entry : importFiles([{ name, bytes | text }]) → { kind, board, notes: { unread, approx }, stats, files } ; a format the platform does
   not read is refused with its reason (IMPORT_FORMATS.not, notReadBoard). Each reader writes the neutral board of ecad.js. Pure but for the
   inflation of a .zip (core/unzip.js : DecompressionStream, in the browser and in Node). */

import { readKicadPcb, readKicadPro } from "./kicad_pcb.js";
import { readKicadSch, mergeSchematic } from "./kicad_sch.js";
import { boardFromEcad, SOURCES } from "./ecad.js";
import { libraryOf, putFootprint } from "./project_library.js";
import { unzip } from "../core/unzip.js";
import { expandArchive, isCompress, unlzw } from "../core/untar.js";
import { readOdb } from "./odb_read.js";
import { readFabSet, fabKind } from "./gerber_import.js";
import { readIpc2581 } from "./ipc2581_read.js";
import { readKicadBase } from "./kicad_merge.js";

/** What is read, and what is not — with why and what to export instead. */
export const IMPORT_FORMATS = {
  read: [
    { kind: "kicad", what: "Projet KiCad", ext: ["kicad_pcb", "kicad_sch", "kicad_pro"], says: "le .kicad_pcb (contour, empreintes, pastilles, nets, pistes, vias, zones, couches) ; avec lui, les .kicad_sch (valeurs, champs MPN / LCSC, noms des broches) et le .kicad_pro (classes de nets) — ou tout le dossier du projet en .zip ; et le retour d'un projet exporté par « KiCad » (en tête d'une carte), lu en trois voies : vos retouches reprises et verrouillées, ce qu'Orbit a changé depuis gardé" },
    { kind: "gerber", what: "Gerber X2 + perçage + IPC-D-356", ext: ["gbr", "gtl", "gbl", "drl", "xln", "ipc", "csv"], says: "un dossier de fabrication (les fichiers, ou leur .zip) : contour, cuivre, trous ; les nets par l'attribut .N ou la netlist IPC-D-356, sinon par la connexité du cuivre ; les composants par les attributs X2 / X3, l'IPC-D-356 ou le fichier de placement, avec la nomenclature" },
    { kind: "odb", what: "ODB++", ext: ["tgz", "tar", "zip"], says: "le modèle ODB++ en .tgz, .tar ou .zip (KiCad 9, Altium, Allegro, Xpedition l'exportent) : profil, couches, composants et leurs toeprints, nets (eda/data), pistes, vias, zones, perçages ; les fichiers compressés « .Z » compris" },
    { kind: "ipc2581", what: "IPC-2581 (Altium, Allegro, KiCad…)", ext: ["xml", "cvg"], says: "le fichier XML des révisions B et C (dans Altium : File » Fabrication Outputs » IPC-2581 Files) : profil et découpes, couches et empilage, composants (leur boîtier, leur hauteur, leur face), nets, pastilles, pistes, vias, zones, perçages, la nomenclature et les numéros de fabricant (AVL)" },
  ],
  not: [
    { what: "Altium Designer (.PcbDoc, .SchDoc)", ext: ["pcbdoc", "schdoc", "pcblib", "schlib"], why: "le format binaire d'Altium n'est pas publié : dans Altium, exportez la carte en IPC-2581 (File » Fabrication Outputs » IPC-2581 Files) ou en ODB++ (File » Fabrication Outputs » ODB++ Files) — les deux se lisent ici ; la lecture directe du .PcbDoc n'est pas faite" },
    { what: "Eagle, Fusion Electronics (.brd, .sch)", ext: ["brd"], why: "ouvrez la carte dans KiCad (Fichier » Importer » Projet non-KiCad) et enregistrez-la : le .kicad_pcb se lit ici" },
    { what: "Projet KiCad 4 ou plus ancien (.kicad_pcb sans « footprint », .pro)", ext: ["pro"], why: "ouvrez-le dans KiCad 8 ou 9 et enregistrez-le : le fichier passe au format d'aujourd'hui" },
  ],
};
const extOf = (name) => String(name || "").toLowerCase().split(".").pop();
/** The documents an Altium project names (.PrjPcb : an INI text, « [DocumentN] DocumentPath=… », read from usage — no published grammar). */
export const prjPcbDocs = (text) => [...String(text).matchAll(/^\s*DocumentPath\s*=\s*(.+?)\s*$/gim)].map((m) => m[1].split(/[\\/]/).pop());
/** Why a file is not read, from its name — or null. */
export const notReadBoard = (name) => IMPORT_FORMATS.not.find((f) => f.ext.includes(extOf(name))) || null;
const dec = new TextDecoder("utf-8");
const textOf = (f) => (typeof f.text === "string" ? f.text : dec.decode(f.bytes));

/** The files as they come (a .zip opened), each { name, text | bytes }. */
export async function expand(files) {
  const out = [];
  for (const f of files) {
    const name = String(f.name).toLowerCase();
    if (name.endsWith(".zip")) { const z = await unzip(f.bytes instanceof Uint8Array ? f.bytes : new Uint8Array(f.bytes), { maxFiles: 4000, maxBytes: 64 * 1024 * 1024 }); for (const g of z.files) out.push({ name: g.name, bytes: g.bytes }); }
    else if (/\.(tgz|tar\.gz|tar)$/.test(name)) { const z = await expandArchive(f.bytes instanceof Uint8Array ? f.bytes : new Uint8Array(f.bytes)); for (const g of z.files) out.push({ name: g.name, bytes: g.bytes }); }
    else out.push(f);
  }
  /* a file of an ODB++ model may be kept compressed (« features.Z ») : decoded, it takes its name without .Z */
  return out.map((f) => (/\.Z$/.test(f.name) && f.bytes && isCompress(f.bytes) ? { name: f.name.slice(0, -2), bytes: unlzw(f.bytes) } : f));
}
/** Which tool a set of files comes from. → "kicad" | "odb" | "ipc2581" | "gerber" | null */
export function detect(files) {
  const ex = new Set(files.map((f) => extOf(f.name)));
  if (ex.has("kicad_pcb")) return "kicad";
  if (files.some((f) => /(^|\/)matrix\/matrix$/i.test(f.name))) return "odb";
  if (files.some((f) => /^(xml|cvg)$/.test(extOf(f.name)) && /<(\w+:)?IPC-2581[\s>]/.test(textOf(f).slice(0, 4096)))) return "ipc2581";
  if (files.some((f) => { const k = fabKind({ name: f.name, text: textOf(f) }); return k && k.kind === "gerber"; })) return "gerber";
  return null;
}
const baseName = (name) => String(name).split(/[\\/]/).pop().replace(/\.[^.]+$/, "");

/** Read a set of files into a board document. o : { id, name, date } → { kind, board, notes, stats, used: [names read], left: [{ name, why }],
    base (KiCad : the base of a round trip, when the folder brings it back — pcba/kicad_merge.js) } */
export async function importFiles(files, o = {}) {
  const all = await expand(files), left = [];
  for (const f of all) { const no = notReadBoard(f.name); if (no) left.push({ name: f.name, why: no.why }); }
  const kind = detect(all);
  const prj = all.find((f) => extOf(f.name) === "prjpcb");
  if (prj) { const docs = prjPcbDocs(textOf(prj)); left.push({ name: prj.name, why: `projet Altium — ${docs.length ? `ses documents : ${docs.join(", ")}` : "aucun document nommé"} ; le projet seul ne porte pas la carte${kind ? ", elle vient de l'export déposé avec lui" : ""}` }); }
  if (!kind) {
    if (prj) throw new Error(`Projet Altium « ${baseName(prj.name)} » (${prjPcbDocs(textOf(prj)).join(", ") || "aucun document nommé"}) : ses fichiers sont au format binaire d'Altium, non publié. Dans Altium, exportez la carte en IPC-2581 (File » Fabrication Outputs » IPC-2581 Files) ou en ODB++, puis déposez ce fichier ici.`);
    if (left.length) throw new Error(`${left[0].name} : ${left[0].why}.`);
    if (all.some((f) => extOf(f.name) === "kicad_sch")) throw new Error("Un schéma KiCad seul ne porte pas de carte : ajoutez le .kicad_pcb du projet (ou tout le dossier en .zip).");
    throw new Error("Aucun fichier de carte reconnu. Déposez un projet KiCad (.kicad_pcb, ou le dossier du projet en .zip), un modèle ODB++ (.tgz, .zip), un fichier IPC-2581 (.xml) ou un dossier de fabrication Gerber (les fichiers ou leur .zip).");
  }
  const used = [];
  if (kind === "kicad") {
    const pcbs = all.filter((f) => extOf(f.name) === "kicad_pcb");
    if (pcbs.length > 1) left.push(...pcbs.slice(1).map((f) => ({ name: f.name, why: "une seule carte par import : la première est lue" })));
    const pcb = pcbs[0], E = readKicadPcb(textOf(pcb), pcb.name); used.push(pcb.name);
    const pro = all.find((f) => extOf(f.name) === "kicad_pro");
    if (pro) { try { readKicadPro(textOf(pro), E); used.push(pro.name); } catch (e) { left.push({ name: pro.name, why: e.message }); } }
    const schs = [];
    for (const f of all.filter((g) => extOf(g.name) === "kicad_sch")) { try { schs.push(readKicadSch(textOf(f), f.name)); used.push(f.name); } catch (e) { left.push({ name: f.name, why: e.message }); } }
    if (schs.length) mergeSchematic(E, schs); else E.notes.approx.push("Aucun schéma (.kicad_sch) : les broches sont nommées comme le .kicad_pcb les nomme (pinfunction), sinon par leur numéro.");
    const name = o.name || baseName(pcb.name), out = boardFromEcad(E, { id: o.id || name.toUpperCase().replace(/[^A-Z0-9_-]/g, "-").slice(0, 24), name, date: o.date });
    /* the base of a round trip, written with the KiCad project by the platform (pcba/kicad_write.js) : the return is read three ways */
    let base = null; const bf = all.find((f) => /\.orbit\.json$/i.test(f.name));
    if (bf) { try { base = readKicadBase(textOf(bf)); used.push(bf.name); } catch (e) { left.push({ name: bf.name, why: e.message }); } }
    for (const f of all) if (!used.includes(f.name) && !left.some((l) => l.name === f.name) && /\.(kicad_|net$|dru$)/i.test(f.name)) left.push({ name: f.name, why: /\.kicad_dru$/i.test(f.name) ? "règles personnalisées de KiCad : non lues (les classes de nets du .kicad_pro le sont)" : "fichier du projet KiCad non lu (le .kicad_pcb fait foi)" });
    return { kind, ...out, used, left, base };
  }
  if (kind === "odb") {
    const E = readOdb(all.map((f) => ({ name: f.name, text: textOf(f) })), { file: files.map((f) => f.name).join(", ") }), name = o.name || (E.file.split(/[\\/,]/)[0].replace(/\.(tgz|tar\.gz|tar|zip)$/i, "") || "odb");
    const out = boardFromEcad(E, { id: o.id || name.toUpperCase().replace(/[^A-Z0-9_-]/g, "-").slice(0, 24), name, date: o.date });
    return { kind, ...out, used: files.map((f) => f.name), left };
  }
  if (kind === "ipc2581") {
    const xs = all.filter((f) => /^(xml|cvg)$/.test(extOf(f.name)) && /<(\w+:)?IPC-2581[\s>]/.test(textOf(f).slice(0, 4096)));
    if (xs.length > 1) left.push(...xs.slice(1).map((f) => ({ name: f.name, why: "une seule carte par import : le premier fichier IPC-2581 est lu" })));
    const f = xs[0], E = readIpc2581(textOf(f), { file: f.name }), name = o.name || baseName(f.name);
    const out = boardFromEcad(E, { id: o.id || name.toUpperCase().replace(/[^A-Z0-9_-]/g, "-").slice(0, 24), name, date: o.date });
    return { kind, ...out, used: [f.name], left };
  }
  if (kind === "gerber") {
    const E = readFabSet(all.filter((f) => !notReadBoard(f.name)).map((f) => ({ name: f.name, text: textOf(f) })), { file: files.map((f) => f.name).join(", ") });
    const first = (all.find((f) => /\.(gtl|gbr|gbl)$/i.test(f.name)) || all[0]).name, name = o.name || baseName(first).replace(/[-_.](F_Cu|B_Cu|top|copper.*)$/i, "").replace(/-rev[A-Z0-9]*$/i, "") || "gerber";
    const out = boardFromEcad(E, { id: o.id || name.toUpperCase().replace(/[^A-Z0-9_-]/g, "-").slice(0, 24), name, date: o.date });
    return { kind, ...out, used: all.map((f) => f.name), left };
  }
  throw new Error("Format non pris en charge.");
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** The board read, added to a project (inside one step of the store) : the board, and each land pattern it brings into the LIBRARY OF THE
    PROJECT (pcba/project_library.js) — the ones turned off a quarter (`src.angle`) stay with the board, a name the project already has keeps
    the project's entry (the board keeps its own copy), a land pattern the library refuses is said. Mutates. o : { id, date }
    → { id, added: [names], kept: [{ name, same }], refused: [{ name, why }] } */
export function importIntoProject(project, board, o = {}) {
  const b = JSON.parse(JSON.stringify(board)); if (o.id) b.id = o.id;
  project.boards = project.boards || []; project.boards.push(b);
  const imp = b.imported || {}, how = imp.from === "kicad" ? "kicad" : `import:${SOURCES[imp.from] || imp.from || "fichier"}`, at = (o.date || new Date()).toISOString(), added = [], kept = [], refused = [];
  for (const def of Object.values(b.library || {})) {
    if (!def.src || def.src.angle || added.includes(def.package) || kept.some((k) => k.name === def.package)) continue;
    const name = def.package, fp = { name, mount: def.pads.some((p) => p.drill > 0) ? "tht" : "smd", desc: `Empreinte de ${SOURCES[imp.from] || imp.from}${def.src.footprint ? ` (${def.src.footprint})` : ""}.`, pads: def.pads, body: def.body, courtyard: def.courtyard, ...(def.zGuess ? { zGuess: true } : {}) };
    const have = libraryOf(project).footprints[name];
    if (have) { kept.push({ name, same: same(have.pads, def.pads) }); continue; }
    try { putFootprint(project, fp, { how, file: imp.file || "", at, note: `Importée avec la carte ${b.id}${def.zGuess ? " ; hauteur du corps : un exemple, à confirmer" : ""}` }); added.push(name); }
    catch (e) { refused.push({ name, why: e.message }); }
  }
  return { id: b.id, added, kept, refused };
}
