/* DynamiteOrbit.ai — the SURROGATE of a part in the Simulation (demande de JP, 28 novembre 2026 : « save the part inside the FEA module as
   a surrogate with modified parameter and be able to apply thoses modified parameter to the initial source when stabilized (new version of
   part with tracability) » ; choix par menu : « une variante de la pièce »).
   A surrogate is a copy of a part that lives in the Simulation : the Orbit script (script.js) changed one of its parameters or its matter,
   and the part itself must not move while one tries. One per part (SG-<id>), renewed each time a script changes it. It is a simplified
   model (`study.surrogate`) : it enters no assembly, the Shop files it with the simplified models, nothing is made of it.
   Once its values are stable, « Appliquer à la pièce source » brings its PARAMETERS back to the part as a NEW VARIANT (core/variants.js :
   the part as it was stays under « Origine » the first time, the variant becomes the one in use), with its trace — where the values come
   from, which case, which result — on the part (`feaTrace`) and in its notes ; the screen poses a restore point. The matter is not a value
   of a variant : a matter changed in the surrogate is said, not carried. Pure : no page, no store. */

import { ownParams } from "./script.js";
import { variantOf, applyVariant, newVariant, followVariant, ORIGIN } from "../../core/variants.js";

export const SG = "SG-";
export const surrogateId = (id) => `${SG}${id}`;
/** The surrogate a part is, or null : { of, since, script }. */
export const surrogateOf = (part) => (part && part.study && part.study.surrogate) || null;
const clone = (x) => JSON.parse(JSON.stringify(x));
const short = (v) => String(Math.round(Number(v) * 1000) / 1000).replace(".", ",");

/**
 * The surrogate of a part, made or renewed from a script.
 * @param source the part (as the project holds it) ; o { params: { name: value } (changed), material (null, { id } or values), script (its text), when, case }
 * @returns { id, part, case } as putStudy (analysis/physics/to_fea.js) puts them in a project
 */
export function makeSurrogate(source, o = {}) {
  const id = surrogateId(source.id), base = clone(source);
  for (const k of ["variants", "variantOn", "revision", "feaTrace", "look"]) delete base[k];
  const moved = applyVariant(base, { off: variantOf(base).off, params: o.params || {} });
  const own = o.material && o.material.E !== undefined ? { name: "Matière du script (valeurs propres)", ...o.material } : null;
  const part = { ...base, ...moved, id, name: `Surrogate — ${source.name || source.id}`, ...(o.material && o.material.id ? { material: o.material.id } : {}),
    function: `Surrogate de ${source.id} dans la Simulation : une copie dont le script a changé ${[...Object.keys(o.params || {}).map((k) => `${k} = ${short(o.params[k])}`), ...(o.material ? ["la matière"] : [])].join(", ") || "rien"}. Ce n'est pas une pièce du produit ; ses paramètres reviennent à ${source.id} en variante.`,
    study: { surrogate: { of: source.id, since: o.when || new Date().toISOString(), script: o.script || "" }, ...(own ? { material: own } : {}) },
    notes: [`Surrogate de ${source.id}, fait par le script Orbit de la Simulation : il n'entre dans aucun assemblage.`] };
  return { id, part, case: { id, name: "Surrogate", ...clone(o.case || {}) } };
}

/** What a surrogate changes from its source, now : [{ name, label, from, to }] for the parameters, and its matter. */
export function surrogateDiff(project, sid) {
  const sg = (project.parts || []).find((p) => p.id === sid), s = surrogateOf(sg); if (!s) return null;
  const src = (project.parts || []).find((p) => p.id === s.of); if (!src) return { source: null, params: [], material: null };
  const from = Object.fromEntries(ownParams(src)), to = Object.fromEntries(ownParams(sg));
  const params = Object.keys(to).filter((k) => k in from && Number(to[k].value) !== Number(from[k].value)).map((k) => ({ name: k, label: from[k].label || k, from: Number(from[k].value), to: Number(to[k].value) }));
  const material = sg.study.material ? { from: src.material, to: "valeurs propres du script", own: true } : sg.material !== src.material ? { from: src.material, to: sg.material, own: false } : null;
  return { source: src, params, material };
}
/** The name proposed for the variant : « FEA · L 240 · 2026-11-28 ». */
export const variantName = (diff, when = new Date()) => `FEA · ${diff.params.map((p) => `${p.name} ${short(p.to)}`).join(" · ").slice(0, 60)} · ${new Date(when).toISOString().slice(0, 10)}`;

/**
 * Brings the parameters of a surrogate back to its source, as a new variant (inside ONE step of the store). The project given is changed.
 * @param o { name (of the variant), when, caseName, result ({ kind, maxU, maxVm, maxT } — figures of the last run, or null), by }
 * @returns { ok: true, source, variant, params } or { ok: false, why }
 */
export function applySurrogate(project, sid, o = {}) {
  const diff = surrogateDiff(project, sid); if (!diff) return { ok: false, why: "Ce n'est pas un surrogate." };
  if (!diff.source) return { ok: false, why: "Sa pièce source n'est plus dans le projet." };
  if (!diff.params.length) return { ok: false, why: diff.material ? "Seule la matière a changé : la matière n'est pas une valeur d'une variante — changez-la dans la pièce, si c'est voulu." : "Aucun paramètre ne diffère de la pièce source." };
  const name = String(o.name || "").replace(/\s+/g, " ").trim(); if (!name || name === ORIGIN) return { ok: false, why: "Donnez un nom à la variante." };
  if (((diff.source.variants) || []).some((v) => v.name === name)) return { ok: false, why: `La pièce a déjà une variante « ${name} ».` };
  const src = diff.source, when = o.when || new Date().toISOString();
  Object.assign(src, newVariant(src, name));                                           // the part as it is, kept (« Origine » the first time) ; the new one in use
  Object.assign(src, applyVariant(src, { off: variantOf(src).off, params: Object.fromEntries(diff.params.map((p) => [p.name, p.to])) }));
  followVariant(src);                                                                   // the variant in use takes the new values
  const r = o.result, figures = r ? (r.kind === "thermal" ? `T max ${short(r.maxT)} °C` : `déplacement max ${short(r.maxU)} mm, von Mises max ${short(r.maxVm)} MPa`) : "aucun calcul gardé";
  const trace = { when, variant: name, surrogate: sid, case: o.caseName || null, params: Object.fromEntries(diff.params.map((p) => [p.name, [p.from, p.to]])), ...(diff.material ? { material: "non reportée (pas une valeur d'une variante)" } : {}), result: r || null, ...(o.by ? { by: o.by } : {}) };
  src.feaTrace = [...(src.feaTrace || []), trace];
  src.notes = [...(src.notes || []), `Variante « ${name} » (${when.slice(0, 10)}) : ${diff.params.map((p) => `${p.name} ${short(p.from)} → ${short(p.to)}`).join(", ")}, venus du surrogate ${sid} de la Simulation${o.caseName ? `, cas « ${o.caseName} »` : ""} — ${figures}.`];
  return { ok: true, source: src.id, variant: name, params: diff.params, material: diff.material };
}
