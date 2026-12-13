/* DynamiteOrbit.ai — the answer of an AI brought back as a FILE, on every AI window (JP, 6 décembre 2026 : « Fichier et .zip partout,
   maintenant »). The usage followed : the file input and the drop zone of the web — a button « Importer un fichier », a field and a window one
   can drop a file on, a frame that lights while a file is held over it, several files at once, a .zip opened in place. The reading itself is
   core/ai_answer.js : one for every door. A whole exchange package (its manifest says `dynamiteorbit/exchange@1`) goes to « Rapporter un
   paquet » and its three-way reading, never read as a mere answer.
     answerPicker(o)    : the button and the drop, for a door that reads the files itself (the common loop, the door of the Shop) ;
     fileIntoField(ta)  : for a window with a round trip of its own — the file's text is put in its field, which reads it as if pasted. */

import { el, btn, toast } from "../core/dom.js";
import { ANSWER_ACCEPT, answerFiles, routeAnswer } from "../core/ai_answer.js";

/** An exchange package dropped on an AI window : the three-way reading opens on it (modules/eco_import.js). */
export async function openExchange(texts) {
  const { importDialog } = await import("./eco_import.js");
  toast("C'est un paquet d'échange complet (manifest.json) : il se lit en trois voies, artéfact par artéfact.", "info", 6000);
  importDialog({ texts });
}

/** A frame that takes dropped files : it lights while a file is held over it. zones : elements ; take(FileList). */
export function dropOn(zones, take) {
  for (const z of [].concat(zones).filter(Boolean)) {
    let depth = 0;
    z.addEventListener("dragenter", (e) => { if (!(e.dataTransfer && [...e.dataTransfer.types].includes("Files"))) return; e.preventDefault(); depth++; z.classList.add("answer-over"); });
    z.addEventListener("dragover", (e) => { if (e.dataTransfer && [...e.dataTransfer.types].includes("Files")) e.preventDefault(); });
    z.addEventListener("dragleave", () => { depth = Math.max(0, depth - 1); if (!depth) z.classList.remove("answer-over"); });
    z.addEventListener("drop", (e) => { if (!(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length)) return; e.preventDefault(); e.stopPropagation(); depth = 0; z.classList.remove("answer-over"); take(e.dataTransfer.files); });
  }
}

/** The button « Importer un fichier » and the drop on `zones`. o : { zones, onFiles({ texts, skipped, names }), label } → the button row (its `take(FileList)` for another drop zone). */
export function answerPicker(o = {}) {
  const take = async (list) => { if (!list || !list.length) return; const names = [...list].map((f) => f.name); const r = await answerFiles([...list]); o.onFiles({ ...r, names }); };
  const input = el("input", { type: "file", multiple: true, accept: ANSWER_ACCEPT, hidden: true, "data-answer-input": "", onChange: (e) => { take(e.target.files); e.target.value = ""; } });
  dropOn(o.zones || [], take);
  return Object.assign(el("div", { class: "answer-pick", "data-answer-pick": "" }, input,
    btn(o.label || "Importer un fichier (.dwiz, .zip)", () => input.click(), { icon: "upload", small: true, tip: "La réponse de l'IA en fichier : un .dwiz, un .json, un .zip de plusieurs artéfacts — ou déposez-la sur la fenêtre. Un paquet d'échange complet se lit en trois voies." }),
    el("small", { class: "muted" }, " ou déposez-la sur la fenêtre · le texte collé reste accepté")), { take });      // take : what a drop elsewhere calls
}

/** For a window that reads its own field : the file's text goes in the field (an `input` event follows : the window reads it as if pasted).
    o : { zones (the field by default), target (a key : what one document is for), label } → the button row, to put under the field. */
export function fileIntoField(field, o = {}) {
  return answerPicker({ zones: o.zones || [field], label: o.label, onFiles: ({ texts, skipped }) => {
    const r = routeAnswer(texts, o.target || "other", skipped);
    if (r.way === "exchange") { openExchange(r.texts); return; }
    if (r.way === "none") { toast(`Rien à lire : ${[...(r.errors || []).map((e) => `${e.from} — ${e.message}`), ...r.skipped.map((s) => `${s.name} — ${s.why}`)].join(" ; ") || "fichier vide"}`, "error", 8000); return; }
    const text = r.way === "one" ? r.text : texts.filter((t) => (r.docs || []).some((d) => d.from === t.name)).map((t) => t.text)[0] || texts[0].text;
    field.value = text; field.dispatchEvent(new Event("input", { bubbles: true })); field.dispatchEvent(new Event("change", { bubbles: true }));
    const left = r.skipped.length + (r.way === "many" ? Math.max(0, (r.docs || []).length - 1) : 0);
    toast(left ? `Fichier lu. ${left} autre${left > 1 ? "s" : ""} laissé${left > 1 ? "s" : ""} de côté : ${r.skipped.map((s) => `${s.name} (${s.why})`).join(", ") || "plusieurs artéfacts — la porte « Avec l'IA » de l'Atelier les lit ensemble"}.` : "Fichier lu : l'aperçu est dessous.", left ? "info" : "success", left ? 8000 : 3000);
  } });
}
