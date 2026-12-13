/* DynamiteOrbit.ai — Assemblage : GEOMETRIC MATES by hand (JP, 5 décembre 2026 : « mating automatic by face, edge, point with part rotation
   possible »). The convention is the mate command of the mechanical modellers (SolidWorks « Mate » and its context toolbar, Inventor « Constrain »,
   Onshape « Mate ») and it is kept :
     - choose a face, an edge or a point of one part, then Ctrl + click one of another part (or the « Mate » button of the view : two plain clicks) ;
     - the mates that apply show in a bar under the view, the one DEDUCED from what is chosen first ; hovering one shows where it puts the part ;
       a click (or Enter for the first) makes it — ONE undoable step — and opens its card ; the first part chosen moves onto the second, unless it
       is fixed or held by a joint ;
     - its card : the kind, Aligned / Anti-aligned, the value of a Distance or an Angle, what it leaves free, On / Off, a copy born at Off, remove —
       the same on a right click, on its card and on its label in the view.
   The model is core/geo_mates.js (solved with the joints : core/assembly_logic.js) ; what a reference holds to, core/geo_ref.js. */

import { el, clear, btn, badge, icon, toast, onOff, unitInput, fmtLen } from "../core/dom.js";
import { store } from "../core/store.js";
import { popupMenu, edgeLine } from "../core/view_select.js";
import { lightFace } from "../core/view_marks.js";
import { solveLevels, nextJoint } from "../core/assembly_logic.js";
import { placementOf } from "../core/asm_form.js";
import { topOf } from "../core/asm_levels.js";
import { refOf, resolveRef, refWords } from "../core/geo_ref.js";
import { GEO_KINDS, ALIGN, kindsFor, hasAlign, hasValue, measureNow, worldPrim, copyGeoMate } from "../core/geo_mates.js";
import { MATE_COLORS } from "../core/asm_tree.js";
import { matPoint, v3 } from "../cad/vec.js";

const clone = (x) => JSON.parse(JSON.stringify(x)), STATE = { ok: ["sain", "ok"], check: ["à vérifier", "warn"], broken: ["rompu", "danger"] };
/** « 1 rotation et 2 translations » : what the mates leave a part. */
export function dofWords(d) {
  if (!d) return ""; if (!d.free) return "rien : elle est tenue tout entière";
  const w = (n, one, many) => (n ? `${n} ${n > 1 ? many : one}` : null);
  return [w(d.rot, "rotation", "rotations"), w(d.trans, "translation", "translations")].filter(Boolean).join(" et ");
}

/** o : { id (of the assembly), ctx() → buildAssembly's result, name(instance id) → text, selectMate(id | null), mate() → the mate chosen,
    inst() → the instance chosen, frames() → are all the labels asked } → { onSelect, arm, armed, pick, key, draw, section, menu, viewMenu, guide } */
export function mountGeoMate(vp, o) {
  const v = vp.viewer, find = (x) => store.assembly(x), doc = () => store.assembly(o.id);
  let picks = [], armedOn = false, shown = null;
  const bar = el("div", { class: "geo-bar hidden", role: "toolbar", "aria-label": "Mate géométrique", "data-geo-bar": "" });
  vp.picked.parentElement.append(bar);
  /* ---------- what a pick is, and what the two picks can make ---------- */
  const unitOf = (leaf) => topOf(leaf);
  function endOf(x) {
    const c = o.ctx(), ob = x && v.objects.get(x.id); if (!c || !ob || !ob.def.data || !ob.def.data.inst) return { why: "Choisissez une face, une arête ou un point d'une pièce de l'assemblage." };
    const leaf = ob.def.data.inst, inst = c.asm.instances.find((i) => i.id === leaf), b = inst && c.built[inst.part]; if (!b) return { why: "Cette pièce n'est pas construite." };
    const r = refOf(x, b, x.id.slice(x.id.indexOf("/") + 1)); if (!r.ref) return { why: r.why };
    return { inst: leaf, unit: unitOf(leaf), part: inst.part, ref: r.ref, geo: r.ref.geo, prim: resolveRef(r.ref, b).prim };
  }
  /* can the unit move : not the ground, not held by a joint of interfaces (what geometric mates hold may take one more) */
  function canMove(unit) { const s = o.ctx().sol, by = s.placedBy[unit]; if (!by) return (s.floating || []).includes(unit); return !!(s.geo && s.geo.units[unit]); }
  function proposal() {
    if (picks.length !== 2) return null;
    const [p, q] = picks.map(endOf), bad = [p, q].find((e) => e.why); if (bad) return { why: bad.why };
    if (p.unit === q.unit) return { why: "Les deux éléments sont sur la même pièce : choisissez-en un sur une autre pièce." };
    const kinds = kindsFor(p.geo, q.geo); if (!kinds.length) return { why: "Ces deux éléments ne se matent pas." };
    const mover = canMove(p.unit) ? p : canMove(q.unit) ? q : null;
    if (!mover) return { why: "Les deux pièces sont déjà tenues (fixée, ou par un accouplement d'interfaces) : un mate de plus ne pourrait que les contredire. Libérez-en une, ou retirez son accouplement.", kinds: [] };
    return { a: mover, b: mover === p ? q : p, kinds };
  }
  /* the mate a kind makes, measured where the parts stand now : nothing jumps */
  function mateOf(P, kind) {
    const s = o.ctx().sol, wa = worldPrim(P.a.geo, P.a.prim, s.placements[P.a.inst]), wb = worldPrim(P.b.geo, P.b.prim, s.placements[P.b.inst]), now = measureNow(kind, P.a.geo, wa, P.b.geo, wb);
    return { id: `M${nextJoint(doc())}`, kind, a: { inst: P.a.inst, ref: P.a.ref }, b: { inst: P.b.inst, ref: P.b.ref }, ...(hasAlign(kind, P.a.geo, P.b.geo) ? { aligned: now.aligned } : {}),
      ...(hasValue(kind) ? { value: now.value } : {}), ...(now.other ? { other: true } : {}), ...(now.seat ? { seat: true } : {}) };
  }
  const trial = (m) => { const next = clone(doc()); next.geomates = [...(next.geomates || []), m]; return { next, s: solveLevels(next, o.ctx().built, find).sol }; };
  function show(sol) { for (const k of v.objects.keys()) { const M = sol.placements[k.slice(0, k.indexOf("/"))]; if (M) v.setMatrix(k, M); } v.dirty = true; }
  function preview(P, kind) { shown = kind; if (!kind) { show(o.ctx().sol); return; } const { s } = trial(mateOf(P, kind)), u = s.geo.units[P.a.unit]; show(s); const note = bar.querySelector(".geo-dof"); if (note && u) note.textContent = `Lui reste : ${dofWords(u.dof)}.`; }
  function make(P, kind) {
    const m = mateOf(P, kind), { s } = trial(m), at = s.placements[P.a.unit], row = s.geo.rows.find((r) => r.id === m.id), n = Number(m.id.slice(1));
    store.updateAssembly(o.id, (x) => { x.geomates = [...(x.geomates || []), m]; x.mseq = Math.max(x.mseq || 0, n); const i = x.instances.find((q) => q.id === P.a.unit); if (i && at) i.placement = placementOf(at); },
      `Mate ${m.id} : ${GEO_KINDS[kind].label} — ${refWords(m.a.ref)} (${o.name(P.a.inst)}) ↔ ${refWords(m.b.ref)} (${o.name(P.b.inst)})`);
    if (row && row.state !== "ok") toast(`${m.id} : ${row.notes[0] || "à vérifier"}`, row.state === "broken" ? "warn" : "info", 7000);
    picks = []; armedOn = false; vp.sel.clear(); o.selectMate(m.id);
  }
  /* ---------- the bar under the view ---------- */
  function drawBar() {
    clear(bar); const P = proposal(); bar.classList.toggle("hidden", !P && !armedOn);
    if (!P) { if (armedOn) bar.append(icon("mate"), el("span", null, picks.length ? "Mate : choisissez maintenant un élément d'une autre pièce." : "Mate : choisissez une face, une arête ou un point de la pièce qui bouge."), closeBtn()); return; }
    if (P.why) { bar.append(icon("warning"), el("span", { class: "geo-why" }, P.why), closeBtn()); return; }
    bar.append(icon("mate"), el("b", null, "Mate"), el("span", { class: "muted" }, ` ${o.name(P.a.inst)} → ${o.name(P.b.inst)} :`),
      ...P.kinds.map((k, i) => { const b = btn(GEO_KINDS[k].label, () => make(P, k), { small: true, primary: i === 0, tip: `${GEO_KINDS[k].tip}${i === 0 ? " Déduit de ce qui est choisi — Entrée." : ""} Survoler : voir où il la met.` }); b.dataset.geoKind = k;
        b.addEventListener("mouseenter", () => preview(P, k)); b.addEventListener("mouseleave", () => preview(P, null)); b.addEventListener("focus", () => preview(P, k)); b.addEventListener("blur", () => preview(P, null)); return b; }),
      el("span", { class: "geo-dof muted small" }, `${refWords(P.a.ref)} ↔ ${refWords(P.b.ref)}`), closeBtn());
  }
  const closeBtn = () => el("button", { class: "icon-btn", type: "button", "aria-label": "Fermer", "data-tip": "Ne pas mater (Échap)", onClick: () => { picks = []; armedOn = false; vp.sel.clear(); drawBar(); } }, icon("close"));
  function onSelect(items) { picks = items.slice(-2); if (shown) preview(proposal(), null); drawBar(); }
  /* the button of the view : two plain clicks, no Ctrl */
  function arm() { armedOn = !armedOn; if (armedOn) { vp.sel.clear(); picks = []; toast("Mate : cliquez une face, une arête ou un point de la pièce qui bouge, puis un de la pièce où elle va.", "info", 5000); } drawBar(); }
  function pick(hit, e) { if (!armedOn) return false; const x = vp.sel.at(hit); if (!x) return true; const keep = vp.sel.items().filter((y) => y.key !== x.key).slice(-1); vp.sel.set([...keep, x]); return true; }
  function key(e) { if (e.key !== "Enter") return false; const P = proposal(); if (!P || P.why) return false; e.preventDefault(); make(P, P.kinds[0]); return true; }

  /* ---------- the mates in the view : their labels, the one chosen lit ---------- */
  const rowOf = (mid) => (((o.ctx() || {}).sol || {}).geo || { rows: [] }).rows.find((r) => r.id === mid) || null;
  function endAt(e, c) { const i = c.asm.instances.find((q) => q.id === e.inst), b = i && c.built[i.part], r = b && resolveRef(e.ref, b), M = c.sol.placements[e.inst]; return r && r.prim && M ? { r, M, b, id: `${e.inst}/${r.body}` } : null; }
  const pointOf = (geo, prim, M) => matPoint(M, geo === "point" ? prim.p : prim.o);
  function draw() {
    v.clearOverlays("geomate"); v.clearOverlays("geolit"); const c = o.ctx(); if (!c) return;
    const sel = o.mate();
    for (const m of (doc().geomates || []).filter((x) => !x.off)) {
      const row = rowOf(m.id), state = row ? row.state : "ok", chosen = sel === m.id; if (!chosen && !o.frames() && state === "ok") continue;
      const e = endAt(m.b, c) || endAt(m.a, c); if (!e) continue;
      const lab = v.addLabel(pointOf(m.b.ref.geo, e.r.prim, e.M), `${m.id} ${GEO_KINDS[m.kind] ? GEO_KINDS[m.kind].label : m.kind}`, "geomate", `bc${chosen ? " sel" : ""}`, () => o.selectMate(chosen ? null : m.id));
      lab.style.borderColor = MATE_COLORS[state]; lab.style.setProperty("--bc", MATE_COLORS[state]); lab.dataset.geoMate = m.id; if (row && row.notes.length) lab.dataset.tip = row.notes[0];
      if (chosen) for (const end of [m.a, m.b]) light(end, c);
    }
    /* what the mates leave free to the part chosen : its slides (its turn has the orange ring of the handle) */
    const u = o.inst() && c.sol.geo && c.sol.geo.units[o.inst()];
    if (u && u.dof && u.dof.slides.length && !sel) { const box = c.bbox, L = Math.max(10, 0.12 * Math.hypot(box[3] - box[0], box[4] - box[1], box[5] - box[2])), at = u.dof.axis ? u.dof.axis.o : [u.T[12], u.T[13], u.T[14]];
      for (const d of u.dof.slides) v.addPath([v3.sub(at, v3.mul(d, L)), v3.add(at, v3.mul(d, L))], "#0d9488", "geomate", 0.9, true); }
  }
  function light(e, c) {
    const at = endAt(e, c); if (!at) return; const { r, M, id } = at;
    if (e.ref.kind === "face" && r.i >= 0) lightFace(v, id, r.i, { tag: "geolit", color: "#ff8a00", opacity: 0.55 });
    else if (e.ref.kind === "edge") { const ob = v.objects.get(id), pts = ob ? edgeLine(ob.def.mesh, r.i).map((p) => matPoint(M, p)) : []; if (pts.length > 1) v.addPath(pts, "#ff8a00", "geolit", 1.6); }
    else v.addMarker(pointOf(e.ref.geo, r.prim, M), "#ff8a00", "geolit", 1.4);
  }

  /* ---------- a mate changed : one undoable step each ---------- */
  const change = (mid, fn, text) => store.updateAssembly(o.id, (x) => { const m = (x.geomates || []).find((k) => k.id === mid); if (m) fn(m, x); }, `${mid} : ${text}`);
  function rekind(m, kind) {
    const c = o.ctx(), A = endAt(m.a, c), B = endAt(m.b, c); if (!A || !B) { toast("Une de ses deux faces est perdue : refaites ce mate.", "warn"); return; }
    const now = measureNow(kind, m.a.ref.geo, worldPrim(m.a.ref.geo, A.r.prim, A.M), m.b.ref.geo, worldPrim(m.b.ref.geo, B.r.prim, B.M));
    change(m.id, (q) => { q.kind = kind; for (const k of ["aligned", "value", "other", "seat"]) delete q[k]; if (hasAlign(kind, q.a.ref.geo, q.b.ref.geo)) q.aligned = now.aligned; if (hasValue(kind)) q.value = now.value; if (now.other) q.other = true; if (now.seat) q.seat = true; }, `${GEO_KINDS[kind].label}`);
  }
  const flip = (m) => change(m.id, (q) => { q.aligned = !q.aligned; }, q0(m) ? ALIGN.anti.label : ALIGN.aligned.label);
  const q0 = (m) => !!m.aligned;
  const copy = (m) => { const n = nextJoint(doc()); store.updateAssembly(o.id, (x) => { x.geomates = [...(x.geomates || []), copyGeoMate(m, `M${n}`)]; x.mseq = n; }, `${m.id} copié en M${n} (à Off)`); };
  const drop = (m) => { store.updateAssembly(o.id, (x) => { x.geomates = (x.geomates || []).filter((k) => k.id !== m.id); if (!x.geomates.length) delete x.geomates; }, `${m.id} supprimé`); if (o.mate() === m.id) o.selectMate(null); };
  const turn = (m, on) => change(m.id, (q) => { if (on) delete q.off; else q.off = true; }, on ? "à On" : "à Off");
  function menu(mid) {
    const m = (doc().geomates || []).find((k) => k.id === mid); if (!m) return [];
    const ga = m.a.ref.geo, gb = m.b.ref.geo;
    return [{ title: `${m.id} · ${(GEO_KINDS[m.kind] || {}).label || m.kind}` }, { label: m.off ? "Remettre à On" : "Mettre à Off (gardé, il ne compte pour rien)", icon: "power", run: () => turn(m, !!m.off) },
      ...(hasAlign(m.kind, ga, gb) ? [{ label: `Retourner : ${m.aligned ? ALIGN.anti.label : ALIGN.aligned.label}`, icon: "refresh", run: () => flip(m) }] : []), "—",
      ...kindsFor(ga, gb).filter((k) => k !== m.kind).map((k) => ({ label: `Changer en ${GEO_KINDS[k].label}`, icon: "mate", run: () => rekind(m, k) })), "—",
      { label: "Copier (la copie naît à Off)", icon: "copy", run: () => copy(m) }, { label: "Supprimer", icon: "trash", run: () => drop(m) }];
  }
  /* the view's right click : with two elements chosen, the mates they make */
  function viewMenu() { const P = proposal(); if (!P || P.why) return []; return [{ title: "Mate géométrique" }, ...P.kinds.map((k, i) => ({ label: `${GEO_KINDS[k].label}${i === 0 ? " (déduit)" : ""}`, keys: i === 0 ? "Entrée" : undefined, icon: "mate", run: () => make(P, k) }))]; }

  /* ---------- the list in the Mates tab ---------- */
  function section(body) {
    const list = doc().geomates || [], c = o.ctx();
    const head = el("h3", null, el("span", { class: "grow" }, `Mates géométriques (${list.filter((m) => !m.off).length}${list.some((m) => m.off) ? ` + ${list.filter((m) => m.off).length} à Off` : ""})`),
      btn("Mate", () => arm(), { small: true, icon: "mate", tip: "Mater par la géométrie : une face, une arête ou un point de chaque pièce. Ou choisissez-les dans la vue (Ctrl + clic pour le second) : la barre sous la vue propose les mates." }));
    const box = el("div", { class: "side-section", "data-geo-mates": "" }, head);
    if (!list.length) box.append(el("p", { class: "muted small" }, "Aucun. Choisissez une face, une arête ou un point d'une pièce, puis Ctrl + clic sur une autre pièce : Coincident, Concentric, Parallel, Perpendicular, Distance ou Angle, le genre déduit en premier."));
    for (const m of list) box.append(card(m, c));
    body.append(box);
  }
  function card(m, c) {
    const row = rowOf(m.id), state = m.off ? null : row ? row.state : "ok", chosen = o.mate() === m.id, ga = m.a.ref.geo, gb = m.b.ref.geo;
    const unit = c && Object.entries((c.sol.geo || { units: {} }).units).find(([, u]) => u.mates.includes(m.id)), dof = unit ? unit[1].dof : null;
    const kindSel = el("select", { "aria-label": `Genre du mate ${m.id}`, "data-geo-kind-select": m.id, onChange: (e) => rekind(m, e.target.value), onClick: (e) => e.stopPropagation() }, kindsFor(ga, gb).map((k) => el("option", { value: k, selected: k === m.kind }, GEO_KINDS[k].label)));
    const val = hasValue(m.kind) ? (m.kind === "distance" ? unitInput("Distance (mm)", { value: m.value, step: "0.5", min: 0, "data-geo-value": m.id }, (x) => { if (Number.isFinite(x) && x >= 0) change(m.id, (q) => { q.value = Math.round(x * 1e4) / 1e4; }, `distance ${fmtLen(x)}`); }, { event: "onChange" })
      : unitInput("Angle (°)", { value: m.value, step: "5", "data-geo-value": m.id }, (x) => { if (Number.isFinite(x)) change(m.id, (q) => { q.value = Math.round(x * 1e3) / 1e3; }, `angle ${x}°`); }, { event: "onChange", length: false })) : null;
    if (val) val.input.addEventListener("click", (e) => e.stopPropagation());
    return el("div", { class: "card" + (m.off ? " is-off" : ""), "data-geo-card": m.id, style: { marginBottom: ".5rem", padding: ".5rem .65rem", cursor: "pointer", ...(chosen ? { outline: "2px solid var(--acc)" } : {}) }, onClick: () => o.selectMate(chosen ? null : m.id),
      onContextmenu: (e) => { e.preventDefault(); popupMenu(e, menu(m.id)); } },
      el("div", { style: { display: "flex", gap: ".35rem", alignItems: "center", flexWrap: "wrap" } }, el("b", null, m.id), badge(GEO_KINDS[m.kind] ? GEO_KINDS[m.kind].label : m.kind, "info"), state ? badge(STATE[state][0], STATE[state][1]) : el("span", { class: "off-chip" }, "Off"), el("span", { class: "grow" }),
        onOff(!m.off, (on) => turn(m, on), m.id, m.off ? "À Off : gardé, il ne place rien — cliquer pour le remettre (On)" : "À On — cliquer pour le mettre de côté (Off) sans le perdre")),
      el("p", { style: { margin: ".25rem 0", fontSize: ".84rem" } }, `${o.name(m.a.inst)} — ${refWords(m.a.ref)} ↔ ${o.name(m.b.inst)} — ${refWords(m.b.ref)}`),
      ...((row && !m.off ? row.notes : []).map((t) => el("p", { class: state === "broken" ? "form-error" : "muted", style: { fontSize: ".8rem", margin: ".1rem 0" } }, t))),
      dof && !m.off ? el("p", { class: "muted", style: { fontSize: ".8rem", margin: ".1rem 0" } }, `Laisse à ${o.name(unit[0])} : ${dofWords(dof)}${dof.rot ? " — la poignée ronde orange la tourne" : ""}${dof.trans ? " — la poignée carrée la fait glisser" : ""}.`) : null,
      el("div", { class: "form-actions", style: { justifyContent: "flex-start", marginTop: ".2rem", alignItems: "center" } }, kindSel,
        hasAlign(m.kind, ga, gb) ? btn(m.aligned ? ALIGN.aligned.label : ALIGN.anti.label, (e) => { e.stopPropagation(); flip(m); }, { small: true, icon: "refresh", tip: `${m.aligned ? "Aligned : les deux normales ou les deux axes vont dans le même sens" : "Anti-aligned : ils se font face"} — cliquer pour retourner` }) : null,
        val ? el("label", { class: "field", style: { minWidth: "6rem", margin: 0 } }, el("span", { class: "field-label" }, val.label), val.input) : null,
        btn("", (e) => { e.stopPropagation(); copy(m); }, { small: true, icon: "copy", tip: "Copier ce mate : la copie naît à Off, pour comparer" }),
        btn("", (e) => { e.stopPropagation(); drop(m); }, { small: true, icon: "trash", danger: true, tip: "Supprimer ce mate (Ctrl + Z pour revenir)" })));
  }
  /* in the card of a part : the geometric mates that hold it, and what they leave it */
  function instNote(iid) {
    const c = o.ctx(), u = c && c.sol.geo && c.sol.geo.units[iid], mine = (doc().geomates || []).filter((m) => topOf(m.a.inst) === iid || topOf(m.b.inst) === iid); if (!mine.length) return null;
    return el("div", { class: "side-section", "data-geo-held": iid }, el("h3", null, `Mates géométriques (${mine.length})`),
      ...mine.map((m) => el("p", { style: { fontSize: ".84rem", margin: "0 0 .25rem", cursor: "pointer" }, onClick: () => o.selectMate(m.id) }, el("b", null, m.id), ` ${(GEO_KINDS[m.kind] || {}).label || m.kind}${m.off ? " (Off)" : ""} — ${refWords(m.a.ref)} ↔ ${refWords(m.b.ref)}`)),
      el("p", { class: "muted small" }, u ? `Ils lui laissent : ${dofWords(u.dof)}.${u.dof.rot ? " La poignée ronde orange la tourne." : ""}${u.dof.trans ? " La poignée carrée la fait glisser." : ""}` : "Elle est placée par autre chose (fixée, ou un accouplement d'interfaces) : ses mates géométriques sont vérifiés, pas résolus."));
  }
  /* the guide of the screen : a mate that does not hold, a face found only near where it was */
  function guide() {
    const rows = (((o.ctx() || {}).sol || {}).geo || { rows: [] }).rows;
    return rows.filter((r) => r.state !== "ok").map((r) => ({ level: r.state === "broken" ? "error" : "warn", text: `${o.id} — mate géométrique ${r.notes[0] || r.id}`, go: () => o.selectMate(r.id) }));
  }
  drawBar();
  return { onSelect, arm, armed: () => armedOn, pick, key, draw, section, menu, viewMenu, guide, instNote, dispose: () => bar.remove() };
}
