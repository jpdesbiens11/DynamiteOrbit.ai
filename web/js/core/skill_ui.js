/* DynamiteOrbit.ai — « Skill », drawn (JP, 1er décembre 2026 : « un bouton "Skill" pour chaque module… voir et lire les règles que l'IA doit suivre
   pour bâtir les artéfacts »). One button, at the same place on every studio : the head of the left panel, after « IA » and « Partager »
   (installed once, like them : core/stairs_ui.js, core/share_ui.js) ; on a page without panels, the head of the page. It opens the skill of the screen on the Skills screen (#/skills/<id>/<from>) —
   the rules of the trade the AI follows here, each with why and its sources, and the house rules of the project ; a screen that follows two
   skills (the PCBA : the circuit and the layout) opens a small menu. A screen declares nothing : its line is in skills/catalog.js (`screens`). */

import { el, icon } from "./dom.js";
import { skillsFor, groupOf, skillMeta, processSkillsOf, ARTEFACT_SCREENS } from "../skills/catalog.js";
import { store } from "./store.js";
import { addressOf } from "./stairs.js";

const enc = encodeURIComponent;
/** Where the button of a screen leads : the skill of the process of the artefact it shows (a part : its process ; a board : the PCB and its
    assembly), then the topics of the screen. hash : the address of the screen ; project : the open project. → [{ id, fr, title, icon, color, hash }] */
export function skillLinks(hash, project) {
  const { key, args } = addressOf(hash), from = String(hash || "").replace(/^#\/?/, ""), kind = ARTEFACT_SCREENS[key];
  const proc = kind && args[0] ? processSkillsOf(kind, args[0], project).map(skillMeta) : [], topics = skillsFor(key);
  const list = kind === "board" ? [...topics, ...proc] : [...proc, ...topics];
  return list.filter((s, i) => s && list.findIndex((x) => x && x.id === s.id) === i).map((s) => ({ id: s.id, fr: s.fr, title: s.title, icon: s.icon, color: groupOf(s.id).color, hash: `#/skills/${enc(s.id)}/${enc(from)}` }));
}

function openMenu(anchor, links) {
  document.querySelectorAll(".skill-menu").forEach((m) => m.remove());
  const m = el("div", { class: "menu skill-menu", role: "menu", "aria-label": "Les skills de cet écran" });
  const close = () => { m.remove(); document.removeEventListener("pointerdown", away, true); document.removeEventListener("keydown", esc, true); };
  const away = (e) => { if (!m.contains(e.target) && !anchor.contains(e.target)) close(); };
  const esc = (e) => { if (e.key === "Escape") { e.stopPropagation(); close(); anchor.focus(); } };
  m.append(el("div", { class: "menu-title" }, "Skills — les règles que l'IA suit ici"),
    ...links.map((l) => el("a", { class: "menu-item share-item", role: "menuitem", href: l.hash, style: { "--g": l.color }, onClick: close }, icon(l.icon), el("span", { class: "grow" }, el("b", null, l.fr), el("small", null, l.title)))),
    el("a", { class: "menu-item share-item", role: "menuitem", href: "#/skills", onClick: close }, icon("library"), el("span", { class: "grow" }, el("b", null, "Tous les skills"), el("small", null, "Un par métier : lire, bonifier, exporter, importer"))));
  const r = anchor.getBoundingClientRect(); Object.assign(m.style, { position: "fixed", left: `${Math.round(r.left)}px`, top: `${Math.round(r.bottom + 4)}px` });
  document.body.append(m); document.addEventListener("pointerdown", away, true); document.addEventListener("keydown", esc, true);
  const first = m.querySelector("a"); if (first) first.focus();
}

/** The button, placed and kept at the head of the left panel of every studio that follows a skill, after « Partager » (or « IA »). */
export function installSkill() {
  let queued = false;
  const place = () => {
    queued = false; const main = document.getElementById("main"); if (!main) return;
    /* the head of the left panel ; on a page without panels, the head of the page (the Shop, DFx, Review) or of the software path (Interfaces, Missions) */
    const side = [...main.querySelectorAll(".side-head")].find((h) => !h.closest(".side.right, .split.right")) || main.querySelector(".page-head") || main.querySelector(".swl-head") || null, links = side ? skillLinks(location.hash, store.project) : [], sig = links.map((l) => l.hash).join(" ");
    for (const old of main.querySelectorAll(".head-skill")) if (old.parentElement !== side || old.dataset.sig !== sig) old.remove();
    if (!side || !links.length || side.querySelector(":scope > .head-skill")) return;
    const names = links.map((l) => `« ${l.fr} »`).join(" et "), tip = `Skill — les règles du métier que l'IA suit sur cet écran (${names}) : les lire, avec leurs sources ; les bonifier de votre expertise ; les exporter vers votre agent, les réimporter`;
    const b = el(links.length > 1 ? "button" : "a", { class: "btn btn-small head-skill", "data-sig": sig, "data-skill": links[0].id, "aria-label": tip, "data-tip": tip, ...(links.length > 1 ? { type: "button", "aria-haspopup": "menu", onClick: (e) => { e.stopPropagation(); openMenu(b, links); } } : { href: links[0].hash }) },
      icon("library"), el("span", null, "Skill"), links.length > 1 ? el("b", { class: "skill-n" }, String(links.length)) : null);
    const after = side.querySelector(":scope > .head-share") || side.querySelector(":scope > .head-ai") || side.querySelector(":scope > .stair-btn:not(.down)") || side.querySelector(":scope > h2");
    if (after) after.after(b); else side.append(b);
  };
  const later = () => { if (!queued) { queued = true; requestAnimationFrame(place); } };
  new MutationObserver(later).observe(document.body, { childList: true, subtree: true });
  window.addEventListener("hashchange", later); later();
}
