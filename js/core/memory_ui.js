/* DynamiteOrbit.ai — the memory from every screen (JP, 29 novembre 2026, par menu : « La mémoire de l'écran », « À chaque reprise ») :
   - the button « Mémoire » of the top bar opens, in the right margin of the studio (where the palette of appearance settles : modules/part_look.js),
     the memory of what the screen shows — a part, an assembly, a board, the software ; on a screen of the whole project, the card of the mini-scrum —
     an entry is added there already linked, « Tout voir » leads to Produit › Mémoire filtered on it. It follows the screens while it is open.
   - the window « Reprendre » : when a project with a memory opens after a pause of more than two hours, its mini-scrum card, what came in since the
     last opening, and « Continuer » towards the next action. The last opening is kept by THIS browser (dw.memory.seen.<project>), nothing else.
     A browser driven by a program (navigator.webdriver : the screenshots of the film and the tour) does not get it, unless dw.memory.reprise = force.
   Installed once by core/app.js. */

import { el, btn, icon, toast, modal, copyText } from "./dom.js";
import { store } from "./store.js";
import { addressOf, aiTargetOf } from "./stairs.js";
import { MEM_KINDS, memoryOf, memoryKeysOf, entriesFor, addEntry, scrumOf, aiBlock, isOpen, SHOW_MAX } from "./memory.js";
import { entryRow, cardImg, kindBadge, linkHash } from "./memory_bits.js";
import { currentMode } from "./modes_ui.js";

const PAUSE = 2 * 3600 * 1000, QUICK = ["next", "question", "decided", "rejected", "parked", "waiting"];
const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* a private window */ } };
const seenKey = (p) => `dw.memory.seen.${p && p.id}`;
let button = null, count = null, pop = null, keep = null;

/** What the screen shows, for the memory : the keys of its links and its name in words. */
function target() {
  const p = store.project, { key, args } = addressOf(location.hash), t = p ? aiTargetOf(key, args, p) : null;
  return { keys: memoryKeysOf(t), label: t ? t.label : "", screen: key };
}
function refreshCount() {
  if (!count) return; const p = store.project, t = target(), n = p && t.keys.length ? entriesFor(memoryOf(p), t.keys).filter(isOpen).length : 0;
  count.textContent = n ? String(n) : ""; count.hidden = !n;
  if (button) button.dataset.tip = n ? `Mémoire — ${n} entrée${n > 1 ? "s" : ""} sur ${t.label}` : "Mémoire du projet : décidé, écarté, mis de côté, la file de travail, les questions — et le mini-scrum";
}
/** The button of the top bar. */
export function memoryButton() {
  count = el("b", { class: "memory-n", hidden: true, "aria-live": "polite" });
  button = el("button", { class: "btn btn-small memory-btn", type: "button", id: "memory-btn", "aria-haspopup": "dialog", "data-tip": "Mémoire", onClick: () => (pop ? closePeek() : openPeek()) }, icon("notebook"), el("span", null, "Mémoire"), count);
  setTimeout(refreshCount, 0); return button;
}

const margin = () => { const m = document.querySelector(".studio > .side.right"); return m && m.offsetWidth > 120 && getComputedStyle(m).visibility !== "hidden" ? m : null; };
function closePeek() { if (keep) keep.disconnect(); keep = null; if (pop) pop.remove(); pop = null; if (button) button.setAttribute("aria-expanded", "false"); }
function dock() {
  if (!pop) return; const host = margin();
  if (keep) keep.disconnect(); keep = null;
  pop.classList.toggle("docked", !!host);
  if (host) { if (pop.parentNode !== host) host.prepend(pop); keep = new MutationObserver(() => { if (pop && !pop.isConnected) host.prepend(pop); }); keep.observe(host, { childList: true }); }
  else if (pop.parentNode !== document.body) document.body.append(pop);
}
/** The margin of the memory : what is written on what the screen shows. */
export function openPeek() {
  const p = store.project; if (!p) { toast("Ouvrez un projet : sa mémoire s'affiche ici.", "info"); return; }
  if (!pop) { pop = el("div", { class: "memory-pop", role: "dialog", "aria-label": "Mémoire", "data-memory-peek": "" }); document.addEventListener("keydown", (e) => { if (e.key === "Escape" && pop) closePeek(); }); }
  drawPeek(); dock(); if (button) button.setAttribute("aria-expanded", "true");
}
function drawPeek() {
  const p = store.project; if (!pop || !p) return;
  const t = target(), list = memoryOf(p), mine = t.keys.length ? entriesFor(list, t.keys) : [], draft = { kind: pop.dataset.kind || "next" };
  const add = () => { const v = title.value.trim(); if (!v) { title.focus(); return; } let made = null; store.commit(`Mémoire : ${MEM_KINDS[draft.kind].label.toLowerCase()} — ${v}`, (x) => { made = addEntry(x, { kind: draft.kind, title: v, links: t.keys.slice(0, 1), by: (x.team && x.team.owner) || "" }); }); toast(`${made.id} écrite, rattachée à ${t.label}.`, "success"); };
  const title = el("input", { type: "text", maxlength: "160", placeholder: t.keys.length ? "Une décision, une question, une prochaine action sur ce qu'on voit" : "Une entrée pour tout le projet", "data-memory-peek-title": "", onKeydown: (e) => { if (e.key === "Enter") { e.preventDefault(); add(); } } });
  const kinds = el("div", { class: "mem-kinds mini", role: "radiogroup", "aria-label": "Genre" }, QUICK.map((k) => el("button", { type: "button", role: "radio", "aria-checked": draft.kind === k ? "true" : "false", class: `mem-kind${draft.kind === k ? " on" : ""}`, style: { "--g": MEM_KINDS[k].color }, "data-tip": MEM_KINDS[k].label,
    onClick: () => { pop.dataset.kind = k; drawPeek(); } }, kindBadge(k))));
  const all = `#/memory${t.keys[0] ? `/artefact/${encodeURIComponent(t.keys[0])}` : ""}`, go = (e) => { location.hash = `#/memory/${e.id}`; };
  pop.replaceChildren(
    el("div", { class: "memory-pop-head" }, icon("notebook"), el("b", { class: "grow" }, t.keys.length ? `Mémoire de ${t.label}` : "Mémoire du projet"), el("button", { type: "button", class: "btn btn-small", "aria-label": "Fermer", onClick: closePeek }, icon("close"))),
    t.keys.length ? el("div", { class: "mem-list" }, mine.length ? [...mine.filter(isOpen), ...mine.filter((e) => !isOpen(e))].slice(0, SHOW_MAX).map((e) => entryRow(e, p, { onPick: go, compact: !isOpen(e) })) : el("p", { class: "muted small" }, "Rien d'écrit sur cet artéfact pour l'instant."))
      : el("div", null, cardImg(scrumOf(p)), el("div", { class: "mem-list" }, list.filter((e) => e.kind === "next" && isOpen(e)).slice(0, 3).map((e) => entryRow(e, p, { onPick: go, compact: true })))),
    el("div", { class: "memory-pop-add" }, kinds, title, btn(t.keys.length ? "Ajouter ici" : "Ajouter", add, { small: true, primary: true, icon: "plus" })),
    el("div", { class: "form-actions" }, resumeButton({ small: true, before: closePeek }),
      el("a", { class: "btn btn-small memory-pop-all", href: all, onClick: () => setTimeout(closePeek, 0) }, "Tout voir dans Produit › Mémoire ›")));
}

/** The button « Reprendre » (JP, 30 novembre 2026, par menu : « Ajouter Reprendre ») : the window of the mini-scrum when one wants it, not only
    after a pause of two hours. o : { small, before } — before() runs first (the margin closes). */
export function resumeButton(o = {}) {
  const b = btn("Reprendre", () => { if (o.before) o.before(); if (!reprise({ force: true })) toast("La mémoire du projet est vide : écrivez une entrée, ou lisez-la d'un coéquipier (Historique › Depuis Drive…).", "warn", 6000); },
    { small: o.small, icon: "play", tip: "La fenêtre du mini-scrum, comme à l'ouverture du projet après une pause : la carte, ce qui est arrivé depuis, la prochaine action" });
  b.setAttribute("data-memory-resume", ""); return b;
}

/** The window « Reprendre » : the card of the mini-scrum, when the project opens after a pause. o.force : show it now (the button « Reprendre »). */
export function reprise(o = {}) {
  const p = store.project; if (!p || !memoryOf(p).length) return false;
  const last = "last" in o ? o.last : get(seenKey(p)), now = new Date();      // o.last : read when the project opened, before anything wrote over it
  if (!o.force && last && now - Date.parse(last) < PAUSE) { put(seenKey(p), now.toISOString()); return false; }
  const S = scrumOf(p, { now: now.toISOString(), seen: last || "" }), next = S.next[0], hash = next ? (next.links || []).map((l) => linkHash(p, l)).find(Boolean) : null;
  put(seenKey(p), now.toISOString());
  const m = modal(`Reprendre « ${S.name} »`, [
    el("div", { "data-memory-reprise": "" }, cardImg(S)),
    el("p", { class: "muted small" }, last ? `Dernière ouverture dans ce navigateur : ${new Date(last).toLocaleString("fr-CA", { dateStyle: "medium", timeStyle: "short" })}.` : "Première ouverture de ce projet dans ce navigateur."),
    el("div", { class: "form-actions" },
      btn("Copier pour l'IA", async () => { const ok = await copyText(aiBlock(p)); toast(ok ? "Le mini-scrum et la mémoire sont copiés : collez-les au début d'une conversation." : "La copie n'a pas pu se faire.", ok ? "success" : "error"); }, { icon: "copy" }),
      btn("Ouvrir la Mémoire", () => { m.close(); location.hash = "#/memory"; }, { icon: "notebook" }),
      btn(next ? `Continuer : ${next.title.length > 46 ? `${next.title.slice(0, 45)}…` : next.title}` : "Continuer", () => { m.close(); if (hash) location.hash = hash; }, { primary: true, icon: "play" })),
  ], { wide: true });
  return true;
}
/** Installs the button's count, the margin that follows the screens, and the window « Reprendre ». */
export function installMemory() {
  let touched = 0;
  const seen = () => { const p = store.project; if (p && memoryOf(p).length && Date.now() - touched > 60000) { touched = Date.now(); put(seenKey(p), new Date().toISOString()); } };
  store.on("change", () => { refreshCount(); if (pop) drawPeek(); seen(); });
  store.on("project", (p) => { closePeek(); refreshCount(); if (!p) return;
    const last = get(seenKey(p)), auto = !(typeof navigator !== "undefined" && navigator.webdriver) || get("dw.memory.reprise") === "force";
    touched = Date.now();      // the opening itself is not a sign of work : « Reprendre » reads the date before it
    if (auto) setTimeout(() => { if (store.project === p && currentMode() !== "maker") reprise({ last }); }, 700); });      // « Reprendre » : the Concepteur only (JP, 10 décembre 2026 : « mettre la mémoire dans l'écran du concepteur seulement »)
  window.addEventListener("hashchange", () => { refreshCount(); if (pop) setTimeout(() => { drawPeek(); dock(); }, 80); });      // after the screen is drawn : the margin is the new one
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") { touched = 0; seen(); } });
}
