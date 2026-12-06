/* DynamiteOrbit.ai — the memory with an AI, from the button « IA » of Produit › Mémoire (and app.aiLoop for the key « memory:… ») : what the AI
   receives (core/memory_ai.js memoryPrompt) — copied, the person carries it to the assistant of their choice, the tool calls no AI — and what it
   brings back, pasted or dropped : read, previewed entry by entry (new, changed, renumbered, left out and why), applied in ONE undoable step
   written in the journal of the AI answers (core/ai_door.js), so that « Revenir à avant » undoes it even after other changes. */

import { el, btn, field, toast, modal, copyText } from "../core/dom.js";
import { store } from "../core/store.js";
import { memoryPrompt, readMemoryAnswer, answerPlan } from "../core/memory_ai.js";
import { memoryOf } from "../core/memory.js";
import { snapshotLists, journalChange } from "../core/ai_door.js";
import { entryRow } from "../core/memory_bits.js";
import { fileIntoField } from "./answer_drop.js";      // the answer as a file too : .dwiz, .json, .zip, dropped or chosen

/** The window of the round trip. */
export function openMemoryAi() {
  const p = store.project; if (!p) { toast("Ouvrez un projet d'abord.", "warn"); return; }
  const ask = el("input", { type: "text", placeholder: "Ce que l'IA doit faire avec la mémoire (vide : relire et proposer ce qui manque)", "data-memory-ai-ask": "" });
  const answer = el("textarea", { rows: "7", placeholder: "Collez ici la réponse de l'IA : ses lignes « entry » (.dwiz), ou une liste JSON d'entrées. Un fichier .dwiz ou .json se dépose aussi ici.", "data-memory-ai-answer": "",
    onDragover: (e) => e.preventDefault(), onDrop: async (e) => { e.preventDefault(); const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) { answer.value = await f.text(); read(); } } });
  const preview = el("div", { class: "mem-ai-preview", "data-memory-ai-preview": "" });
  let plan = null;
  function read() {
    const got = readMemoryAnswer(answer.value); plan = null;
    if (got.error) { preview.replaceChildren(el("p", { class: "guide-line error" }, got.error)); return; }
    plan = answerPlan(store.project, got.entries, { by: "IA" });
    const find = (id) => plan.list.find((e) => e.id === id), n = plan.added.length + plan.changed.length;
    preview.replaceChildren(
      el("p", { class: "small" }, el("b", null, n ? `${plan.added.length} entrée${plan.added.length > 1 ? "s" : ""} nouvelle${plan.added.length > 1 ? "s" : ""}, ${plan.changed.length} modifiée${plan.changed.length > 1 ? "s" : ""}` : "Rien de nouveau dans cette réponse."),
        plan.renamed.length ? ` — ${plan.renamed.map(([a, b]) => `${a} devient ${b} (numéro déjà pris ici)`).join(", ")}` : ""),
      ...plan.added.map((id) => entryRow(find(id), store.project, { compact: false })), ...plan.changed.map((id) => entryRow(find(id), store.project)),
      ...plan.left.map((x) => el("p", { class: "guide-line warn small" }, `Écartée — « ${x.title} » : ${x.why}`)));
  }
  function apply() {
    if (!plan || !(plan.added.length + plan.changed.length)) { toast("Lisez d'abord une réponse qui apporte quelque chose.", "warn"); return; }
    const list = plan.list, words = ask.value.trim() || "Mémoire relue par l'IA";
    store.commit(`Mémoire : réponse d'IA — ${plan.added.length + plan.changed.length} entrée(s)`, (x) => { const before = snapshotLists(x); x.memory = list; journalChange(before, x, { ask: words }); });
    m.close(); toast("La réponse est dans la mémoire, au journal des réponses d'IA : « Revenir à avant » la défait.", "success", 6000);
  }
  const m = modal("La mémoire avec une IA", [
    el("p", { class: "small" }, `La mémoire du projet (${memoryOf(p).length} entrée${memoryOf(p).length > 1 ? "s" : ""}), ce qui a été écarté et les questions ouvertes partent avec la consigne. L'outil n'appelle aucune IA : copiez, collez dans l'assistant de votre choix, rapportez la réponse.`),
    field("La demande", ask),
    el("div", { class: "form-actions" }, btn("Copier pour l'IA", async () => { const ok = await copyText(memoryPrompt(store.project, ask.value.trim())); toast(ok ? "Copié : collez-le dans l'assistant de votre choix." : "La copie n'a pas pu se faire.", ok ? "success" : "error"); }, { primary: true, icon: "copy" })),
    field("La réponse", answer), fileIntoField(answer), el("div", { class: "form-actions" }, btn("Lire la réponse", read, { icon: "search" })), preview,
    el("div", { class: "form-actions" }, btn("Annuler", () => m.close()), btn("Ajouter à la mémoire", apply, { primary: true, icon: "check" })),
  ], { wide: true });
}
