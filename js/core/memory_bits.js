/* DynamiteOrbit.ai — the pieces the screens of the memory share (Produit › Mémoire, the margin opened by the « Mémoire » button of the top bar,
   the window « Reprendre ») : the pictogram of a kind in its colour, a line of an entry, its links as chips that lead to what they name, the card
   of the mini-scrum as an image. One look for one kind of entry, everywhere (the rule « Visuel, symbole, couleur »). */

import { el, icon } from "./dom.js";
import { MEM_KINDS, DONE, CLOSE_WORDS, linkLabel, LINK_KINDS } from "./memory.js";
import { scrumSvg, shortDay } from "./memory_card.js";
import { partHash, asmHash } from "./shop_levels.js";

const enc = encodeURIComponent;
/** The pictogram of a kind, in a round badge of its colour. */
export function kindBadge(kind, small = true) {
  const K = MEM_KINDS[kind] || (kind === "done" ? DONE : null) || { icon: "info", color: "#64748b", label: kind };
  return el("span", { class: `mem-badge${small ? " sm" : ""}`, style: { "--g": K.color }, "data-mem-kind": kind, "aria-hidden": "true" }, icon(K.icon));
}
/** The address a link leads to. → a hash, or null */
export function linkHash(project, link) {
  const [kind, ...rest] = String(link || "").split(":"), id = rest.join(":"), p = project || {};
  if (kind === "part") { const x = (p.parts || []).find((q) => q.id === id); return x ? partHash(x) : null; }
  if (kind === "assembly") { const x = (p.assemblies || []).find((q) => q.id === id); return x ? asmHash(x) : null; }
  if (kind === "board") return `#/pcba/${enc(id)}`;
  if (kind === "sw") return "#/lreq";
  if (kind === "req") return "#/mreq";
  if (kind === "point") return `#/history/${enc(id)}`;
  return null;
}
/** The links of an entry, as chips that go where they name. o.remove(link) : a × on each chip. */
export function linkChips(e, project, o = {}) {
  const links = [...(e.links || []), ...(e.point && !(e.links || []).includes(`point:${e.point}`) ? [`point:${e.point}`] : [])];
  if (!links.length && !e.branch) return null;
  return el("span", { class: "mem-links" }, e.branch ? el("a", { class: "mem-chip br", href: "#/history", "data-tip": "La branche de l'Historique" }, icon("branch"), e.branch) : null,
    links.map((l) => { const h = linkHash(project, l), kind = l.split(":")[0];
      return el("span", { class: `mem-chip ${kind}` }, h ? el("a", { href: h, "data-tip": `${LINK_KINDS[kind] || ""} — ouvrir` }, linkLabel(project, l)) : el("span", null, linkLabel(project, l)),
        o.remove ? el("button", { type: "button", class: "mem-chip-x", "aria-label": `Retirer le lien ${l}`, onClick: (ev) => { ev.stopPropagation(); o.remove(l); } }, "×") : null); }));
}
/** One line of an entry : its pictogram, its title, who and when, its links. o : { onPick(e), selected, compact } */
export function entryRow(e, project, o = {}) {
  const K = MEM_KINDS[e.kind] || {}, meta = [shortDay(e.at), e.by ? `${e.by}${e.how === "menu" ? " · menu" : ""}` : null, e.on ? `attend : ${e.on}${e.due ? ` · ${shortDay(e.due)}` : ""}` : null, e.reopen ? `rouvrir : ${e.reopen}` : null].filter(Boolean).join(" · ");
  return el(o.onPick ? "button" : "div", { class: `mem-item${o.selected ? " on" : ""}${e.closed ? " closed" : ""}${e.kind === "rejected" ? " struck" : ""}`, type: o.onPick ? "button" : null, style: { "--g": K.color }, "data-memory-id": e.id,
    onClick: o.onPick ? () => o.onPick(e) : null },
    e.kind === "next" && !e.closed && e.order ? el("span", { class: "mem-ord" }, String(e.order)) : kindBadge(e.kind),
    el("span", { class: "mem-item-body" },
      el("span", { class: "mem-item-title" }, el("b", { class: "mem-id" }, e.id), " ", e.title, e.closed ? el("em", { class: "mem-closed" }, ` — ${CLOSE_WORDS[e.closed.how] || "fermée"}`) : null),
      o.compact ? null : el("small", { class: "muted" }, meta), o.compact ? null : linkChips(e, project),
      e.gauge ? gauge(e.gauge) : null));
}
/** A question with numbers : what one has against what is asked. */
export function gauge(g) {
  const r = Math.max(0, Math.min(1.15, g.have / g.need)), full = 100 / 1.15;
  return el("span", { class: `mem-gauge${r >= 1 ? " ok" : ""}`, role: "img", "aria-label": `${g.have} ${g.unit || ""} sur ${g.need} ${g.unit || ""} demandés` },
    el("span", { class: "mem-gauge-bar" }, el("i", { style: { width: `${full * r}%` } }), el("s", { style: { left: `${full}%` } })),
    el("small", { class: "mem-gauge-l" }, el("span", null, `${g.haveText ? `${g.haveText} : ` : ""}${g.have} ${g.unit || ""}`), el("span", null, `${g.needText ? `${g.needText} : ` : "demandé : "}${g.need} ${g.unit || ""}`)));
}
/** The card of the mini-scrum as an image (the same drawing as the file and the conversation : core/memory_card.js). */
export function cardImg(S, o = {}) {
  return el("figure", { class: "mem-card", "data-memory-card": "" }, el("img", { src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(scrumSvg(S))}`, alt: o.alt || `Mini-scrum de « ${S.name} » : où on en est, ce qui attend, les prochaines actions, les décisions, les questions, ce qui a été écarté` }));
}
