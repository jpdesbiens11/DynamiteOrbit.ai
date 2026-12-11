/* DynamiteOrbit.ai — Assemblage : « Fixation », a screw, a nail or a bolt put where the hand touches (JP, 10 décembre 2026 : « Can I add screws
   or bolt or nails onscreen easily right now or not? »). The usage it follows : the fastener placed on a hole of the mechanical modellers
   (Smart Fasteners and the Toolbox of SolidWorks, « Place from Content Center » of Inventor, a part inserted on a mate connector in Onshape) :
     - « Fixation » in the tools of the view opens a bar under the view : the fastener (its family, its size, its length) ;
     - hover a hole or a plane face : the fastener's axis shows where it goes and the bar says how it will be held ; a click — or a tap of the
       finger — puts it there, already mated : ONE undoable step ; the bar stays open to put the next one (as the Toolbox does) ;
     - Échap, or the cross of the bar, closes it.
   In the Bricoleur : the wood hardware and the fasteners of the Magasins ; in the Concepteur, the ISO screws too. The model is core/fasten.js. */

import { el, clear, icon, toast } from "../core/dom.js";
import { store } from "../core/store.js";
import { kernel } from "../cad/client.js";
import { MECH_FAMILIES, sizesOf, mechPart, mechId, designation } from "../cad/mech_parts.js";
import { aisleOf, AISLE_WORDS } from "../cad/mech_parts_store.js";
import { currentMode } from "../core/modes_ui.js";
import { fastenFamilies, fastenerRefs, fastenAt, applyFasten, holeNear, goesInto, sizesSorted, isBore, sameAxis, howFasten, boltReach } from "../core/fasten.js";
import { entitiesOf } from "../core/geo_ref.js";
import { placementOf } from "../core/asm_form.js";
import { nextJoint } from "../core/assembly_logic.js";
import { lightFace } from "../core/view_marks.js";
import { matPoint } from "../cad/vec.js";

/** The lengths a family sells in a size ([] : the size says it, a nail). */
export const lengthsFor = (fam, size) => { const L = MECH_FAMILIES[fam].lengths; return (typeof L === "function" ? L(size) : L) || []; };
const groupOf = (fam) => AISLE_WORDS[aisleOf(fam, MECH_FAMILIES[fam])] || "Visserie ISO";

/** o : { id (of the assembly), ctx() → buildAssembly's result } → { button, armed, pick(hit), hover(hit), key(e), dispose } */
export function mountFasten(vp, o) {
  const v = vp.viewer, bar = el("div", { class: "geo-bar fasten-bar hidden", role: "toolbar", "aria-label": "Poser une fixation", "data-fasten-bar": "" });
  vp.picked.parentElement.append(bar);
  bar.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); arm(false); } });
  const fams = () => fastenFamilies(currentMode() === "maker");
  const st = { on: false, fam: null, size: null, length: null, spec: null, F: null, plan: null, token: 0 };
  async function choose(fam, size, length) {
    const sizes = sizesSorted(sizesOf(fam)); st.fam = fam; st.size = sizes.includes(size) ? size : sizes[Math.min(2, sizes.length - 1)];
    const Ls = lengthsFor(fam, st.size); st.length = Ls.length ? (Ls.includes(Number(length)) ? Number(length) : Ls[Math.floor(Ls.length / 2)]) : undefined;
    st.spec = store.part(mechId(fam, st.size, st.length)) || mechPart({ family: fam, size: st.size, length: st.length }); st.F = null; draw();
    const t = ++st.token; try { const b = await kernel.build(st.spec); if (t === st.token) { st.F = fastenerRefs(b, howFasten(fam)); st.h = b.bbox ? b.bbox[5] - b.bbox[2] : 0; draw(); } } catch (e) { if (t === st.token) { st.F = { why: `${st.spec.id} ne se construit pas : ${e.message}` }; draw(); } }
  }
  const select = (label, opts, value, on, data) => el("select", { "aria-label": label, [data]: "", onChange: (e) => on(e.target.value) }, opts);
  function draw() {
    clear(bar); bar.classList.toggle("hidden", !st.on); if (!st.on) return;
    const groups = new Map(); for (const f of fams()) { const g = groupOf(f); groups.set(g, [...(groups.get(g) || []), f]); }
    const famSel = select("Fixation", [...groups].map(([g, fs]) => el("optgroup", { label: g }, fs.map((f) => el("option", { value: f, selected: f === st.fam }, MECH_FAMILIES[f].fr)))), st.fam, (f) => choose(f), "data-fasten-family");
    const sizeSel = select("Taille", sizesSorted(sizesOf(st.fam)).map((s) => el("option", { value: s, selected: s === st.size }, s)), st.size, (s) => choose(st.fam, s, st.length), "data-fasten-size");
    const Ls = lengthsFor(st.fam, st.size), lenSel = Ls.length ? select("Longueur (mm)", Ls.map((l) => el("option", { value: String(l), selected: l === st.length }, `${String(l).replace(".", ",")} mm`)), st.length, (l) => choose(st.fam, st.size, l), "data-fasten-length") : null;
    const say = !st.F ? "Construction de la fixation…" : st.F.why ? st.F.why : st.plan ? (st.plan.why || `${st.plan.held}.${st.plan.fit ? ` Attention : ${st.plan.fit}.` : ""} Clic : la poser.`) : "Touchez un trou ou une face plane d'une pièce : la fixation s'y pose, déjà matée. Échap pour finir.";
    bar.append(...[icon("bolt"), el("b", null, "Fixation"), famSel, sizeSel, lenSel].filter(Boolean), el("span", { class: "geo-dof muted small", "data-fasten-say": "" }, `${designation(st.fam, st.size, st.length)} — ${say}`),
      el("button", { class: "icon-btn", type: "button", "aria-label": "Fermer", "data-tip": "Ne plus poser de fixation (Échap)", onClick: () => arm(false) }, icon("close")));
  }
  function arm(on = !st.on) { st.on = on; st.plan = null; v.clearOverlays("fasten"); if (on && !st.fam) { choose(fams()[0]); return; } draw(); }
  /* what the hand is over : the part, the entity of the part, the plan */
  function planAt(hit) {
    const c = o.ctx(); if (!c || !hit || !st.F || st.F.why) return null;
    const ob = v.objects.get(hit.id), leaf = ob && ob.def.data && ob.def.data.inst, eye = v.dir.toArray(), at = hit.point;
    /* a hole near the pointer first, the nearest to the eye : a small hole is caught without aiming at its wall */
    const list = listOf(c);
    const h = holeNear(list, st.F, at, eye, 12 * v.span / Math.max(1, v.h));
    if (h) { const body = h.ent.body; return reach(c, { ...h.plan, leaf: h.inst, id: `${h.inst}/${body}`, faceId: h.ent.i }); }
    const inst = leaf && c.asm.instances.find((i) => i.id === leaf); if (!inst || inst.fastener) return null;
    const b = c.built[inst.part], body = hit.id.slice(hit.id.indexOf("/") + 1), ent = b && entitiesOf(b).find((e) => e.kind === "face" && e.body === body && e.i === hit.faceId);
    if (!ent) return { why: "Cette surface n'est ni un trou ni une face plane." };
    return reach(c, { ...fastenAt({ built: b, ent, M: c.sol.placements[leaf], eye, at }, st.F), leaf, id: hit.id, faceId: hit.faceId });
  }
  /* a nut or a washer : only on the axis of a bolt already put, and only if the bolt reaches through it (core/fasten.js boltReach) */
  function reach(c, p) {
    if (!p || p.why || !isBore(st.fam)) return p;
    const bolts = c.asm.instances.filter((i) => i.fastener && !i.fastener.bore && !i.fastener.mount && c.sol.placements[i.id] && c.built[i.part]), on = new Set(sameAxis(bolts.map((i) => ({ inst: i.id, M: c.sol.placements[i.id] })), p.M));
    const r = boltReach(bolts.filter((i) => on.has(i.id)).map((i) => ({ M: c.sol.placements[i.id], bbox: c.built[i.part].bbox })), p.M, st.h || 0);
    return r.ok ? p : { why: r.why };
  }
  const listOf = (c) => c.asm.instances.filter((i) => (!i.fastener || i.fastener.bore || i.fastener.mount) && !i.hidden && c.built[i.part] && c.sol.placements[i.id]).map((i) => ({ inst: i.id, built: c.built[i.part], M: c.sol.placements[i.id] }));
  function hover(hit) {
    if (!st.on) return; const p = planAt(hit); v.clearOverlays("fasten"); st.plan = p;
    if (p && !p.why) { lightFace(v, p.id, p.faceId, { tag: "fasten", color: "#16a34a", opacity: 0.5 }); const L = st.length || (MECH_FAMILIES[st.fam].sizes[st.size].L) || 20;
      v.addPath([matPoint(p.M, [0, 0, 0.3 * L]), matPoint(p.M, [0, 0, -L])], "#16a34a", "fasten", 1.6, true); v.addMarker(matPoint(p.M, [0, 0, 0]), "#16a34a", "fasten", 1.2); }
    v.dirty = true; draw();
  }
  function pick(hit) {
    if (!st.on) return false; const p = planAt(hit);
    if (!p) { toast(st.F && !st.F.why ? "Touchez une pièce de l'assemblage : un trou ou une face plane." : "La fixation se construit encore.", "info", 4000); return true; }
    if (p.why) { toast(p.why, "warn", 7000); return true; }
    const spec = st.spec, words = designation(st.fam, st.size, st.length), Lf = st.length || MECH_FAMILIES[st.fam].sizes[st.size].L || 0, c = o.ctx(), into = [...goesInto(listOf(c), p.leaf, p.M, Lf), ...sameAxis(c.asm.instances.filter((i) => i.fastener && i.id !== p.leaf && c.sol.placements[i.id]).map((i) => ({ inst: i.id, M: c.sol.placements[i.id] })), p.M)]; let r = null;
    store.commit(`${words} posée ${p.on === "hole" ? "dans un trou" : "sur une face"} de ${p.leaf}`, (proj) => { r = applyFasten(proj, o.id, spec, p.leaf, p, placementOf, nextJoint, into); }, { assembly: o.id });
    toast(`${words} (${r.id}) : ${p.held}.${p.fit ? ` Attention : ${p.fit}.` : ""} Ctrl + Z pour revenir.`, p.on === "hole" && !p.fit ? "success" : "info", 8000);
    st.plan = null; v.clearOverlays("fasten"); draw(); return true;
  }
  function key(e) { if (st.on && e.key === "Escape") { arm(false); return true; } return false; }
  return { arm, armed: () => st.on, pick, hover, key, dispose: () => bar.remove() };
}
