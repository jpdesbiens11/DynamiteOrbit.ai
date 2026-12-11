/* DynamiteOrbit.ai — the rules of a skill, in the centre of the Skills screen (modules/skills.js) : one card per rule, grouped by section, each
   with what makes it readable at a glance — its level (MUST · SHOULD · TIP : a colour and a pictogram), its origin (industry, or the house :
   violet), the check of the tool that holds it, its sources and how each was read, and why. An industry rule is put On / Off or BONIFIED (a
   house copy that replaces it) ; a house rule is rewritten in place, copied (born Off) or removed. Each change is one undoable step ; the
   rules themselves live in core/skills.js. */

import { el, icon, btn, onOff, clear } from "../core/dom.js";
import { LEVELS, LEVEL_KEYS, HOUSE_COLOR, howOf, sourceOf } from "../core/skills.js";

const HOW_TONE = { read: "ok", tested: "ok", page: "info", excerpt: "warn", typed: "warn", usual: "neutral", own: "neutral", unread: "neutral", none: "neutral" };
/** A small chip : a pictogram and a word, in a colour. */
export const chip = (ico, text, color, tip, attrs = {}) => el("span", { class: "skill-chip", style: color ? { "--c": color } : null, "data-tip": tip || null, ...attrs }, ico ? icon(ico) : null, el("span", null, text));
/** The chip of a level. */
export const levelChip = (lv) => { const L = LEVELS[lv] || LEVELS.should; return chip(L.icon, L.label, L.color, `${L.label} — ${L.tip}`, { "data-level": lv }); };
/** The chip of how a source was read. */
export const howChip = (how) => { const h = howOf(how); return el("span", { class: `badge badge-${HOW_TONE[h.key] || "neutral"} skill-how`, "data-tip": h.text }, h.label); };

/** The editor of a rule : text, why, level, section. o : { title, rule, sections: [{ id, title }], onSave({ text, why, level, section }), onCancel } */
export function ruleEditor(o) {
  const r = o.rule || {}, text = el("textarea", { rows: "3", maxlength: "400", "data-skill-text": "", placeholder: "La règle, à l'impératif, une idée, des nombres avec leurs unités — en anglais, comme le métier l'écrit" }, r.text || "");
  const why = el("textarea", { rows: "2", maxlength: "300", "data-skill-why": "", placeholder: "Why — la panne, le coût ou le commentaire de revue qu'elle évite" }, r.why || "");
  const level = el("select", { "data-skill-level": "" }, LEVEL_KEYS.map((k) => el("option", { value: k, selected: (r.level || "should") === k }, `${LEVELS[k].label} — ${LEVELS[k].fr}`)));
  const section = el("select", { "data-skill-section": "" }, [{ id: "house", title: "House rules" }, ...o.sections].map((s) => el("option", { value: s.id, selected: (r.section || "house") === s.id }, s.title)));
  const save = () => { if (!text.value.trim()) { text.focus(); return; } o.onSave({ text: text.value, why: why.value, level: level.value, section: section.value }); };
  const box = el("div", { class: "skill-editor", "data-skill-editor": "" },
    el("div", { class: "skill-editor-head" }, icon("edit"), el("b", null, o.title || "Règle maison"), o.note ? el("small", { class: "muted" }, o.note) : null),
    el("label", { class: "field" }, el("span", { class: "field-label" }, "Rule"), text),
    el("label", { class: "field" }, el("span", { class: "field-label" }, "Why"), why),
    el("div", { class: "skill-editor-row" }, el("label", { class: "field" }, el("span", { class: "field-label" }, "Niveau"), level), el("label", { class: "field" }, el("span", { class: "field-label" }, "Section"), section)),
    el("div", { class: "form-actions" }, btn("Annuler", () => o.onCancel()), btn(o.saveLabel || "Garder la règle", save, { primary: true, icon: "check" })));
  box.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); o.onCancel(); } if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) save(); });
  setTimeout(() => text.focus(), 0);
  return box;
}

/** The card of a rule. o : { skill, row, editing (the id of the rule being edited, or « bonify:<id> »), sections, act(kind, row, patch), pickSource(id) } */
export function ruleCard(o) {
  const r = o.row, L = LEVELS[r.level] || LEVELS.should, house = r.origin === "house", srcs = (r.src || []).map((id) => sourceOf(o.skill, id)).filter(Boolean);
  if (o.editing === r.id && house) return ruleEditor({ title: `Modifier ${r.id}`, rule: r, sections: o.sections, onSave: (p) => o.act("save", r, p), onCancel: () => o.act("cancel", r) });
  const card = el("article", { class: `skill-rule${r.on ? "" : " off"}${house ? " house" : ""}`, style: { "--lv": L.color }, "data-rule": r.id, "data-origin": r.origin },
    el("div", { class: "skill-rule-top" },
      onOff(r.on, (on) => o.act("onoff", r, { on }), r.id, r.on ? `${r.id} part avec l'IA (On) — cliquer pour la mettre de côté dans ce projet (Off)` : `${r.id} est de côté (Off) : l'IA ne la suit pas dans ce projet — cliquer pour la remettre`),
      el("code", { class: "skill-id" }, r.id), levelChip(r.level),
      house ? chip("user", r.replaces ? `Maison · bonifie ${r.replaces}` : "Maison", HOUSE_COLOR, `Règle de l'équipe${r.by ? `, par ${r.by}` : ""}${r.when ? `, le ${r.when}` : ""} : elle l'emporte sur les règles de l'industrie`) : null,
      r.check ? chip("check", `Vérifiée · ${r.check}`, "#17694a", `L'outil tient cette règle par sa vérification ${r.check} : un écart sort au guide et à la revue`) : null,
      !r.check && r.nocheck ? chip("eye-off", "Non vérifiée par l'outil", "#55667c", `Pourquoi : ${r.nocheck}`) : null,
      r.replacedBy ? chip("edit", `Remplacée par ${r.replacedBy}`, HOUSE_COLOR, "Une règle maison la bonifie : c'est elle que l'IA suit") : null,
      el("span", { class: "grow" }),
      house ? [btn("", () => o.act("edit", r), { small: true, icon: "edit", tip: "Modifier cette règle maison" }), btn("", () => o.act("copy", r), { small: true, icon: "copy", tip: "Copier — la copie naît à Off, pour comparer deux tournures" }), btn("", () => o.act("remove", r), { small: true, icon: "trash", tip: r.replaces ? `Retirer — ${r.replaces} revient On` : "Retirer cette règle maison" })]
        : btn("Bonifier", () => o.act("bonify", r), { small: true, icon: "edit", tip: "Écrire votre version de cette règle : une règle maison qui la remplace ; celle de l'industrie reste, à Off, et le dit" })),
    el("p", { class: "skill-text", "data-tip": r.en ? `Original (ce que l'IA reçoit) — ${r.en.text}` : null, "data-en": r.en ? "" : null }, r.text),
    r.why ? el("p", { class: "skill-why", "data-tip": r.en && r.en.why ? `Why — ${r.en.why}` : null }, el("b", null, r.en ? "Pourquoi " : "Why "), r.why) : null,
    r.ai ? el("p", { class: "skill-ai" }, icon("sparkle"), el("span", null, r.ai)) : null,
    srcs.length || r.at ? el("div", { class: "skill-srcs" }, srcs.map((s, i) => el("button", { type: "button", class: "skill-src", "data-src": s.id, "data-tip": `${s.title}${s.by && s.by !== "—" ? ` — ${s.by}` : ""} · ${howOf(s.how).label}`, onClick: () => o.pickSource(s.id) }, icon("library"), el("span", null, s.id), howChip(s.how))), r.at ? el("small", { class: "muted" }, r.at) : null) : null);
  if (o.editing === `bonify:${r.id}`) return el("div", { class: "skill-bonify" }, card, ruleEditor({ title: `Bonifier ${r.id}`, note: "Votre version la remplace ; celle de l'industrie reste, à Off.", rule: { ...r, section: r.section }, sections: o.sections, saveLabel: "Bonifier", onSave: (p) => o.act("bonified", r, p), onCancel: () => o.act("cancel", r) }));
  return card;
}

/** The centre : the head of the skill, then its sections. o : { skill, view, filter, editing, adding, act, pickSource } */
export function drawRules(host, o) {
  clear(host);
  const s = o.skill, v = o.view, c = v.counts, f = o.filter, sections = (s.sections || []).map((x) => ({ id: x.id, title: x.title }));
  const q = String(f.q || "").toLowerCase().trim(), keep = (r) => f.levels.has(r.level) && (f.origin === "all" || (f.origin === "house" ? r.origin === "house" : f.origin === "industry" ? r.origin === "industry" : !r.on))
    && (!q || `${r.id} ${r.text} ${r.why || ""} ${(r.src || []).join(" ")}`.toLowerCase().includes(q));
  host.append(el("header", { class: "skill-head", style: { "--c": o.color } },
    el("span", { class: "skill-badge" }, icon(s.icon)),
    el("div", { class: "grow" }, el("h1", null, s.fr), el("p", { class: "skill-en" }, s.title), el("p", { class: "muted small" }, s.when || "")),
    el("div", { class: "skill-counts" }, el("span", { "data-count": "on" }, el("b", null, String(c.on)), " règles suivies"), levelChip("must"), el("b", null, String(c.must)), levelChip("should"), el("b", null, String(c.should)), levelChip("tip"), el("b", null, String(c.tip)),
      chip("user", `${c.house} maison`, HOUSE_COLOR), chip("check", `${c.checked} vérifiées par l'outil`, "#17694a"), c.off ? chip("eye-off", `${c.off} à Off`, "#55667c") : null)));
  if (o.adding) host.append(ruleEditor({ title: "Nouvelle règle maison", note: "Ce que l'expérience de l'équipe a appris : l'IA la suit en premier.", rule: { section: o.adding === true ? "house" : o.adding, level: "should" }, sections, saveLabel: "Ajouter", onSave: (p) => o.act("add", null, p), onCancel: () => o.act("cancel", null) }));
  let shown = 0;
  for (const sec of v.sections) {
    const rows = sec.rules.filter(keep); if (!rows.length) continue; shown += rows.length;
    host.append(el("section", { class: `skill-sec${sec.house ? " house" : ""}`, "data-section": sec.id },
      el("h2", null, icon(sec.house ? "user" : s.icon), el("span", { class: "grow" }, sec.title), el("small", { class: "muted" }, `${rows.length}${rows.length !== sec.rules.length ? ` sur ${sec.rules.length}` : ""}`),
        btn("", () => o.act("add-in", null, { section: sec.id }), { small: true, icon: "plus", tip: `Ajouter une règle maison dans « ${sec.title} »` })),
      ...rows.map((row) => ruleCard({ skill: s, row, editing: o.editing, sections, act: o.act, pickSource: o.pickSource }))));
  }
  if (!shown) host.append(el("p", { class: "muted skill-none" }, "Aucune règle ne passe le filtre."));
}
