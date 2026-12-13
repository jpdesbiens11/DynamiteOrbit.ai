/* DynamiteOrbit.ai — ONE reading of what an AI gives back, for every door (JP, 6 décembre 2026, sur la fenêtre « Confier la carte RVR-PCBA
   à l'IA » : « l'interface "IA" est encore en retour d'importation texte collé… on demande en retour un ".zip" complet et pas seulement du
   texte ? » ; par menu : « Fichier et .zip partout, maintenant »). The usage followed : the file input and the drop zone of the web (a file
   chosen or dropped, several at once, a .zip opened in place), as the door « Avec l'IA » of the Shop already read them.
   What comes back may be :
     - a pasted text (kept : some assistants give nothing else) ;
     - a .dwiz or a .json file — one artefact, or several in one object ;
     - a .zip of several artefacts (one .dwiz each, its notes beside) ;
     - a whole exchange package (`dynamiteorbit/exchange@1`), known by its manifest : it goes to the three-way reading (core/exchange_read.js),
       never read as a mere answer.
   Every door reads it here : the common loop of each studio (modules/ai_loop.js), the door of the Shop (modules/shop_ai.js), « Rapporter un
   paquet » (modules/eco_import.js), and the screens with a round trip of their own (modules/answer_drop.js puts the file in their field).
   And what an answer may not do, said once : a locked element (a person's or a tool's work) is kept as it was, the conflict said ; what the
   answer brings carries `origin: "ia"` ; the records of the project, its history and its journal are never rewritten by an answer.
   Pure : no page, no store (the unzipping uses the browser's DecompressionStream, as Node has it). */

import { unzip } from "./unzip.js";
import { EXCHANGE_FORMAT, MANIFEST } from "./exchange.js";
import { readAnswer } from "./ai_door.js";
export { KEPT_KEYS, guardAnswer, stampIa } from "./ai_guard.js";

export { ANSWER_ACCEPT, answerAsFile } from "./ai_return.js";
import { ANSWER_ACCEPT } from "./ai_return.js";
const dec = new TextDecoder("utf-8");
const TEXT = /\.(dwiz|json|txt|md)$/i, STEP = /\.(step|stp)$/i;
/** A note an assistant writes beside its files : read by the person, not by the tool. */
const NOTE = /(^|\/)(readme|lisez-?moi|consigne|excluded|notes?|changes?|changements?)\.(md|txt)$/i;
const isZip = (b) => b && b.length > 3 && b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04;

/** The files a person brings, read. list : [File | { name, bytes } | { name, text }] — a .zip is opened in place (its text files kept, its STEP
    kept for an exchange package), a folder keeps its paths. → Promise<{ texts: [{ name, text }], skipped: [{ name, why }] }> ; a file refused says why. */
export async function answerFiles(list, o = {}) {
  const texts = [], skipped = [];
  for (const f of list || []) {
    const name = (f && (f.webkitRelativePath || f.name)) || "fichier";
    try {
      if (f && typeof f.text === "string") { texts.push({ name, text: f.text }); continue; }
      const given = f && (f.bytes instanceof Uint8Array || f.bytes instanceof ArrayBuffer) ? f.bytes : null;      // a File of a recent browser has a bytes() METHOD : only data counts
      const bytes = given ? new Uint8Array(given) : new Uint8Array(await f.arrayBuffer());
      if (/\.zip$/i.test(name) || isZip(bytes)) {
        const z = await unzip(bytes, { maxFiles: o.maxFiles || 4000, maxBytes: o.maxBytes || 64 * 1024 * 1024 });
        for (const x of z.files) { if (/(^|\/)(__MACOSX|\.)/.test(x.name) || x.name.endsWith("/")) continue; if (TEXT.test(x.name) || STEP.test(x.name)) texts.push({ name: x.name, text: dec.decode(x.bytes) }); else skipped.push({ name: x.name, why: "ni .dwiz, ni .json, ni texte : laissé de côté" }); }
        skipped.push(...z.skipped);
      } else if (TEXT.test(name) || STEP.test(name)) texts.push({ name, text: dec.decode(bytes) });
      else skipped.push({ name, why: "ce n'est ni un .dwiz, ni un .json, ni un .zip : une réponse d'IA ne vient pas sous cette forme" });
    } catch (e) { skipped.push({ name, why: e.message }); }
  }
  return { texts, skipped };
}

/** The manifest of an exchange package among the files, or null. */
export function exchangeOf(texts) {
  for (const t of (texts || []).filter((x) => x && (x.name === MANIFEST || String(x.name).endsWith(`/${MANIFEST}`)))) {
    try { const m = JSON.parse(t.text); if (m && m.format === EXCHANGE_FORMAT) return m; } catch { /* not this one */ }
  }
  return null;
}

/** The kind of artefact a key of the loop names : part · assembly · board · project · other (a sheet, a load case, the ICD… : one document). */
export const targetKind = (key) => { const m = /^(part|assembly|board):/.exec(String(key || "")); return m ? m[1] : key === "project" ? "project" : "other"; };

/** What an answer is, whatever it came as. texts : from answerFiles, or [{ name, text }] of a pasted text ; target : the key of the loop's artefact
    (none : the door of the Shop). → { way, … } :
      exchange — a whole package : { texts, manifest } (to the three-way reading) ;
      one      — one document for the artefact of the screen : { text, from } (the loop's own reading, its check, its list of changes) ;
      many     — several artefacts, or another one than the screen's : { docs, errors } (the plan : created, changed, where each one goes) ;
      none     — nothing to read : { errors } ;
    and always `skipped` : what was left aside, and why. The same answer gives the same way pasted, in a .dwiz, or in a .zip. */
export function routeAnswer(texts, target = null, skippedIn = []) {
  const skipped = [...skippedIn], T = (texts || []).filter((t) => t && String(t.text || "").trim());
  const manifest = exchangeOf(T); if (manifest) return { way: "exchange", texts: T, manifest, skipped };
  const steps = T.filter((t) => STEP.test(t.name)); for (const s of steps) skipped.push({ name: s.name, why: "un STEP s'importe par l'Assemblage (« STEP »), pas dans une réponse" });
  let docsT = T.filter((t) => !STEP.test(t.name) && !NOTE.test(t.name));
  const notes = T.filter((t) => NOTE.test(t.name));
  if (!docsT.length) docsT = notes; else for (const n of notes) skipped.push({ name: n.name, why: "note de l'assistant : à lire par vous, l'outil ne l'applique pas" });
  if (!docsT.length) return { way: "none", errors: [{ from: "réponse", message: "rien à lire : ni texte, ni .dwiz, ni .json" }], skipped };
  const kind = target ? targetKind(target) : null, r = readAnswer(docsT);
  if (docsT.length === 1 && kind) {
    const one = { way: "one", text: docsT[0].text, from: docsT[0].name, skipped };
    if (kind === "project" || kind === "other") return one;                                  // the whole project, a sheet, a case… : read by the loop itself
    if (!r.docs.length) return one;                                                          // not a part, an assembly, a board nor a sheet : the loop says what it is
    if (r.docs.length === 1 && r.docs[0].kind === kind) return one;
  }
  if (!r.docs.length && docsT.length === 1 && !kind) return { way: "none", errors: r.errors, skipped };
  if (!r.docs.length && (kind === "other" || kind === "project") && docsT.length > 1) {        // a .zip of documents of the screen's own kind (a sheet, a case…) : the first is read, the others said
    const own = [...docsT].sort((a, b) => Number(/\.(dwiz|json)$/i.test(b.name)) - Number(/\.(dwiz|json)$/i.test(a.name)));
    return { way: "one", text: own[0].text, from: own[0].name, skipped: [...skipped, ...own.slice(1).map((t) => ({ name: t.name, why: "un seul document se lit pour cet artéfact : le premier est lu" }))] };
  }
  return r.docs.length ? { way: "many", docs: r.docs, errors: r.errors, skipped } : { way: "none", errors: r.errors, skipped };
}

