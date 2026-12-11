/* DynamiteOrbit.ai — Harnais : a wire harness, a part of its own (JP, 6 décembre 2026 : « des pièces à part entière comme mes employés font
   habituellement »). The usage it follows : the routing modules of the modelers (SolidWorks Routing / Electrical 3D, Creo Cabling) and the
   documents of the harness makers. Left, what is entered : the connectors at its ends (each attached to a housing of the assembly), the
   breakouts, the segments and the way they go (points, or the clips of the assembly), the wires from pin to pin. Centre, the harness in 3D
   or laid flat (its formboard). Right, what it is worth and what comes out : diameters and lengths, the guide, the wire list, the BOM, the
   formboard. The rules : core/harness.js ; attached to the assembly : core/harness_attach.js. Route : #/harness/<part>. */

import { el, clear, btn, field, toast, fmt, onOff, debounce } from "../core/dom.js";
import { registerModule, go, setStatus, setContext, setGuide } from "../core/app.js";
import { store } from "../core/store.js";
import { artefactPick } from "./artefact_pick.js";
import { partsGroups } from "../core/artefact_groups.js";
import { kernel } from "../cad/client.js";
import { createViewport, showBuilt } from "../core/viewport.js";
import { importPart } from "../core/importer.js";
import { asExample } from "../core/examples.js";
import { buildAssembly } from "../core/asm_scene.js";
import { openInstances, finder } from "../core/asm_levels.js";
import { blankHarness, exampleHarness, harnessPart, tidyHarness, harnessChecks, isHarness } from "../core/harness.js";
import { attachHarness, harnessInstance } from "../core/harness_attach.js";
import { AWGS, COLORS, COVERINGS, colorOf } from "../core/harness_data.js";
import { harnessRight, flatSheet } from "./harness_view.js";
import { exampleHarnessSet } from "../core/harness_example.js";
import { matingChecks } from "../core/harness_mating.js";
import { LIBRARY } from "../pcba/library.js";
import { plugEnd, plugOptions, stateChip, statesOf, accessOf } from "./harness_plug.js";

const fr = (x, d = 1) => fmt(x, d), CLIPS = new Set(["pclip", "tiemount"]);
const pt = (p) => (Array.isArray(p) ? p.map((v) => fr(v, 1)).join(" ; ") : "");
const readPt = (s) => { const v = String(s).split(/[;,\s]+/).filter(Boolean).map((x) => Number(x.replace(",", "."))); return v.length === 3 && v.every(Number.isFinite) ? v : null; };
const swatch = (code) => { const c = colorOf(code); return el("span", { class: "hr-swatch", "aria-hidden": "true", style: { background: c.main ? c.main.hex : "transparent", borderColor: c.stripe ? c.stripe.hex : "var(--line)" } }); };

/** Creates a harness part : blank or the example, put in the assembly when one is named. → its id */
export function newHarness(kind = "blank", asmId = null) {
  if (kind === "example") {      // the example, plugged in : a small board, two modules of the commerce, the housing on each header, the harness between them (core/harness_example.js)
    const base = { board: "EX-HRN-PCBA", asm: "EX-HRN-ASM", sensor: "EX-HRN-SNS", motor: "EX-HRN-MOT", h1: "EX-HRN-H1", h2: "EX-HRN-H2", h3: "EX-HRN-H3", harness: "EX-HRN-001" }, taken = (id) => store.part(id) || store.assembly(id) || store.board(id);
    let n = 1; while (Object.values(base).some((b) => taken(n > 1 ? `${b}-${n}` : b))) n++;
    const ids = Object.fromEntries(Object.entries(base).map(([k, b]) => [k, n > 1 ? `${b}-${n}` : b]));
    const X = exampleHarnessSet(ids);
    store.commit("Exemple : un harnais branché", (p) => { (p.boards = p.boards || []).push(X.board); p.parts.push(...X.parts); (p.assemblies = p.assemblies || []).push(X.assembly); }, { board: X.board.id });
    return X.harness;
  }
  const def = kind === "example" ? exampleHarness() : blankHarness(); if (asmId) def.asm = asmId;
  const spec = harnessPart(def, { id: store.nextPartId(), name: kind === "example" ? "Example harness" : "Harnais" }), r = importPart(kind === "example" ? asExample(spec, "harness") : spec, { replace: false });
  if (r.errors && r.errors.length) { toast(r.errors.join(" "), "error"); return null; }
  if (asmId && store.assembly(asmId)) store.updateAssembly(asmId, (a) => { let k = 1, iid; do { iid = `h${k++}`; } while (a.instances.some((i) => i.id === iid)); a.instances.push(harnessInstance(iid, r.id)); }, `${r.id} posé dans ${asmId}`);
  return r.id;
}

function render(main, args) {
  const all = store.parts.filter((p) => isHarness(p.harness)), id = args[0] && store.part(args[0]) && isHarness(store.part(args[0]).harness) ? args[0] : (all[0] && all[0].id) || null;
  const left = el("aside", { class: "side" }), right = el("aside", { class: "side right" }), view = el("div", { class: "hr-view" }), center = el("div", { class: "hr-center" }), root = el("div", { class: "studio" }, left, center, right);
  center.append(view);
  root.style.setProperty("--left-w", "380px"); root.style.setProperty("--right-w", "360px"); main.append(root);
  const open = (kind) => { const nid = newHarness(kind, kind === "example" ? null : (store.assemblies[0] || {}).id || null); if (nid) go(`#/harness/${encodeURIComponent(nid)}`); };
  if (!id) {
    root.classList.add("no-right"); right.remove(); left.append(el("div", { class: "side-head" }, el("h2", null, "Harnais")));
    center.append(el("div", { class: "page" }, el("div", { class: "empty" }, el("h2", null, "Un harnais de fils, une pièce à part entière"), el("p", null, "Ses bouts dans les boîtiers des connecteurs, son chemin par les clips et les colliers de l'assemblage, ses fils de broche à broche ; il sort en plan à plat, liste des fils et nomenclature."),
      el("div", { class: "form-actions", style: { justifyContent: "center" } }, btn("Nouveau harnais", () => open("blank"), { primary: true, icon: "plus" }), btn("Exemple : un harnais", () => open("example"), { icon: "cloud", tip: "Un harnais fictif : trois connecteurs, un embranchement, cinq fils — à retirer quand le vrai arrive" })))));
    return null;
  }
  const st = { token: 0, built: null, tab: "3d", access: [] }, def = () => tidyHarness(store.part(id).harness);
  /* every change writes the definition ; the part follows it in the same step (core/harness.js syncHarnesses, a hook of the store) */
  const later = debounce(() => follow(false), 900);      // through a clip, a line needs the assembly : read again once the typing stops
  const change = (label, fn) => { store.updatePart(id, (x) => { const d = tidyHarness(x.harness); fn(d); x.harness = d; }, `Harnais ${id} : ${label}`); if (def().asm) later(); };
  const slow = debounce((label, fn) => change(label, fn), 400);
  const vp = createViewport(view, { name: () => id, explode: false, select: false });
  const info = el("span", { class: "chip" }, "—"), verdict = el("span", { class: "chip" }, ""), sheet = el("div", { class: "hr-sheet", hidden: true });
  vp.setStatus(info, verdict);
  const tabs = el("div", { class: "seg hr-tabs", role: "tablist" }, [["3d", "3D"], ["flat", "Plan à plat"]].map(([k, l]) => el("button", { type: "button", role: "tab", class: st.tab === k ? "on" : "", "aria-selected": String(st.tab === k), "data-hr-tab": k, onClick: () => { st.tab = k; show(); } }, l)));
  center.prepend(tabs); center.append(sheet);
  function show() { for (const b of tabs.children) { const on = b.dataset.hrTab === st.tab; b.classList.toggle("on", on); b.setAttribute("aria-selected", String(on)); } sheet.hidden = st.tab !== "flat"; view.hidden = st.tab === "flat"; if (st.tab === "3d") vp.viewer.invalidate && vp.viewer.invalidate(); if (st.tab === "flat") { clear(sheet); sheet.append(flatSheet(store.part(id), store.project)); } }
  async function build(first) {
    const token = ++st.token, spec = store.part(id);
    try {
      const built = await kernel.build(spec); if (token !== st.token) return;
      st.built = built; setContext({ spec, built }); vp.viewer.clear(); showBuilt(vp.viewer, built, { prefix: "hr" }); if (first) vp.viewer.view("iso");
      const d = def(), n = d.wires.filter((w) => !w.off).length; info.textContent = `${n} fil${n > 1 ? "s" : ""} · ${d.segments.length} segment${d.segments.length > 1 ? "s" : ""}`;
      const G = [...harnessChecks(d, store.project, { attached: !!d.asm }), ...matingChecks(d, store.project, LIBRARY, { access: st.access })], bad = G.filter((g) => g.level === "error").length, errs = built.log.filter((l) => l.level === "error");
      verdict.textContent = errs.length ? "ne se construit pas" : bad ? `${bad} à corriger` : "dans les règles"; verdict.className = `chip ${errs.length || bad ? "bad" : "done"}`; verdict.dataset.tip = errs.map((e) => e.msg).join(" · ") || "";
      setGuide(G); setStatus(`${id} construit`, "done"); show();
    } catch (e) { if (token === st.token) { info.textContent = e.message; info.className = "chip bad"; } }
  }
  /* attached : the assembly built, its housings and clips read, the route written again — one undoable step when something moved */
  async function follow(say = true) {
    const d = def(), a = d.asm && store.assembly(d.asm); if (!a) { if (say) toast("Ce harnais n'est routé dans aucun assemblage : choisissez-le en tête du volet.", "info", 4500); return; }
    try {
      const ctx = await buildAssembly(a), r = attachHarness(d, { instances: ctx.asm.instances, placements: ctx.sol.placements, built: ctx.built, specOf: (pid) => store.part(pid) });
      st.access = accessOf(r.def, ctx);      // the room to unplug each housing (HRN-15), read on the assembly just built
      if (r.lost.length) toast(r.lost.join(" · "), "warn", 7000);
      if (r.moved.length) { store.updatePart(id, (x) => { x.harness = r.def; }, `Harnais ${id} : suit ses attaches (${r.moved.join(", ")})`); toast(`Le harnais suit ${r.moved.join(", ")}.`, "success", 4000); } else if (say) toast("Rien n'a bougé : le harnais est déjà sur ses connecteurs et ses clips.", "info", 3500);
    } catch (e) { toast(`Assemblage : ${e.message}`, "error"); }
  }
  function renderLeft() {
    clear(left); const d = def(), asm = d.asm && store.assembly(d.asm), inst = asm ? openInstances(asm, finder(store.project)) : [], partOf = (i) => store.part(i.part) || {};
    const states = statesOf(d), plugs = plugOptions(store.project);
    const housings = inst.filter((i) => { const p = partOf(i); return p.family === "connector" || (p.library && p.library.mating); }), clips = inst.filter((i) => CLIPS.has((partOf(i).library || {}).mech));
    left.append(el("div", { class: "side-head" }, el("h2", null, "Harnais"), btn("", () => open("blank"), { small: true, icon: "plus", tip: "Nouveau harnais" })),
      artefactPick({ kind: "part", label: "Harnais affiché", value: id, groups: partsGroups(all), onPick: (pid) => go(`#/harness/${encodeURIComponent(pid)}`), count: ["harnais", "harnais", "par procédé"] }));
    const scroll = el("div", { class: "side-scroll" }); left.append(scroll);
    const sel = (label, value, opts, set, tip) => field(label, el("select", { "aria-label": label, "data-tip": tip || null, onChange: (e) => set(e.target.value) }, opts.map(([k, l]) => el("option", { value: k, selected: String(k) === String(value ?? "") }, l))));
    const txt = (label, value, set, o = {}) => el("input", { type: "text", value: value ?? "", "aria-label": label, placeholder: o.ph || "", style: o.w ? { width: o.w } : null, onChange: (e) => set(e.target.value) });
    /* the assembly it is routed in */
    scroll.append(el("div", { class: "side-section", "data-fold-note": asm ? asm.id : "aucun" }, el("h3", null, "Routé dans"),
      sel("Assemblage", d.asm || "", [["", "Aucun : les points sont tapés"], ...store.assemblies.map((a) => [a.id, `${a.id} — ${a.name || ""}`])], (v) => change("assemblage", (x) => { if (v) x.asm = v; else delete x.asm; }), "Le repère où s'écrit le chemin du harnais ; il y est posé à l'origine, sans accouplement"),
      asm ? el("div", { class: "form-actions" }, btn("Suivre l'assemblage", () => follow(true), { small: true, icon: "refresh", primary: true, tip: "Relit les boîtiers et les clips de l'assemblage : chaque bout et chaque point de passage attaché les suit" }),
        !asm.instances.some((i) => i.part === id) ? btn("Poser dans l'assemblage", () => store.updateAssembly(asm.id, (a) => { let k = 1, iid; do { iid = `h${k++}`; } while (a.instances.some((i) => i.id === iid)); a.instances.push(harnessInstance(iid, id)); }, `${id} posé dans ${asm.id}`), { small: true, icon: "assembly" }) : null) : null,
      el("div", { class: "form-row" }, field("Réserve à chaque bout (mm)", el("input", { type: "number", value: d.service, min: 0, step: 5, onChange: (e) => change("réserve", (x) => { x.service = Number(e.target.value) || 0; }) }), "Service loop, d'usage : 30 mm"),
        field("Remplissage du toron", el("input", { type: "number", value: d.fill, min: 0.3, max: 0.9, step: 0.05, onChange: (e) => change("remplissage", (x) => { x.fill = Number(e.target.value) || 0.75; }) }), "0,75 d'usage ; 0,907 au plus (géométrie)"))));
    /* the connectors */
    scroll.append(el("div", { class: "side-section", "data-fold-note": String(d.ends.length) }, el("h3", null, el("span", { class: "grow" }, `Connecteurs (${d.ends.length})`), btn("", () => change("connecteur ajouté", (x) => { const k = x.ends.length + 1; x.ends.push({ id: `P${k}`, label: `J${k}`, poles: 2, at: [0, 0, 0], dir: [0, 0, 1] }); }), { small: true, icon: "plus", tip: "Un connecteur de plus" })),
      d.ends.map((e, i) => el("div", { class: "hr-row", "data-hr-end": e.id }, el("div", { class: "hr-line" }, onOff(!e.off, (on) => change(`${e.id} ${on ? "On" : "Off"}`, (x) => { x.ends[i].off = !on; }), e.id), el("b", null, e.id), stateChip(states.get(e.id) || { state: "none" }),
        txt(`Repère de ${e.id}`, e.label, (v) => change(`${e.id} : repère`, (x) => { x.ends[i].label = v; }), { w: "7rem" }), el("input", { type: "number", min: 1, max: 99, value: e.poles, "aria-label": `Pôles de ${e.id}`, style: { width: "4rem" }, onChange: (ev) => change(`${e.id} : pôles`, (x) => { x.ends[i].poles = Math.max(1, +ev.target.value || 1); }) }), el("small", { class: "muted" }, "pôles")),
        asm ? sel("Boîtier de l'assemblage", e.inst || "", [["", "Aucun : point tapé"], ...housings.map((h) => [h.id, `${h.id} — ${partOf(h).name || h.part}`])], (v) => change(`${e.id} : boîtier`, (x) => { if (v) { x.ends[i].inst = v; x.ends[i].part = (inst.find((h) => h.id === v) || {}).part; } else delete x.ends[i].inst; }), "Le bout du harnais part de la sortie des fils de ce boîtier, et la suit") : null,
        !e.inst ? field("Point (x ; y ; z) et sortie", txt(`Point de ${e.id}`, `${pt(e.at)} | ${pt(e.dir)}`, (v) => { const [a, b] = v.split("|"), p = readPt(a), q = readPt(b || ""); if (p) slow(`${e.id} : point`, (x) => { x.ends[i].at = p; if (q) x.ends[i].dir = q; }); })) : el("small", { class: "muted" }, `En ${pt(e.at)} mm, sortie vers ${pt(e.dir)}`),
        el("div", { class: "form-row tight" }, field("Carte", el("select", { "aria-label": `Carte de ${e.id}`, onChange: (ev) => change(`${e.id} : carte`, (x) => { if (ev.target.value) x.ends[i].board = ev.target.value; else delete x.ends[i].board; }) }, el("option", { value: "" }, "—"), (store.project.boards || []).map((b) => el("option", { value: b.id, selected: b.id === e.board }, b.name || b.id)))),
          field("Réf. sur la carte", txt(`Référence de ${e.id}`, e.ref, (v) => change(`${e.id} : référence`, (x) => { x.ends[i].ref = v.trim() || undefined; }), { ph: "J1" }))),
        plugs.length ? el("select", { "aria-label": `Poser le boîtier d'en face de ${e.id}`, "data-hr-plug": e.id, "data-tip": "Le boîtier de la série du connecteur choisi (contacts femelles à sertir), posé dans l'assemblage et accouplé sur lui ; le bout le nomme", onChange: (ev) => { if (ev.target.value) { const pid = plugEnd(id, e.id, ev.target.value); if (pid) { toast(`${pid} posé et branché.`, "success", 3500); follow(false); } } } },
          el("option", { value: "" }, "Poser le boîtier d'en face…"), plugs.map(([k, l]) => el("option", { value: k }, l))) : null,
        btn("", () => change(`${e.id} retiré`, (x) => { x.ends.splice(i, 1); }), { small: true, icon: "trash", danger: true, tip: `Retirer ${e.id}` })))));
    /* the breakouts and the segments */
    const pts = [...d.ends.map((e) => [e.id, `${e.id} ${e.label || ""}`]), ...d.nodes.map((n) => [n.id, `${n.id} ${n.label || "embranchement"}`])];
    scroll.append(el("div", { class: "side-section", "data-fold-note": String(d.segments.length) }, el("h3", null, el("span", { class: "grow" }, `Segments (${d.segments.length})`),
      btn("", () => change("embranchement ajouté", (x) => { const k = x.nodes.length + 1; x.nodes.push({ id: `N${k}`, label: `BO${k}`, at: [0, 0, 0] }); }), { small: true, icon: "branch", tip: "Un embranchement de plus (breakout)" }),
      btn("", () => change("segment ajouté", (x) => { const k = x.segments.length + 1, a = (x.ends[0] || {}).id || "", b = (x.ends[1] || {}).id || ""; x.segments.push({ id: `S${k}`, from: a, to: b, via: [] }); }), { small: true, icon: "plus", tip: "Un segment de plus" })),
      d.nodes.map((n, i) => el("div", { class: "hr-line", "data-hr-node": n.id }, el("b", null, n.id), txt(`Repère de ${n.id}`, n.label, (v) => change(`${n.id} : repère`, (x) => { x.nodes[i].label = v; }), { w: "5rem" }),
        txt(`Point de ${n.id}`, pt(n.at), (v) => { const p = readPt(v); if (p) slow(`${n.id} : point`, (x) => { x.nodes[i].at = p; }); }), btn("", () => change(`${n.id} retiré`, (x) => { x.nodes.splice(i, 1); }), { small: true, icon: "trash", danger: true, tip: `Retirer ${n.id}` }))),
      d.segments.map((s, i) => el("div", { class: "hr-row", "data-hr-seg": s.id }, el("div", { class: "hr-line" }, onOff(!s.off, (on) => change(`${s.id} ${on ? "On" : "Off"}`, (x) => { x.segments[i].off = !on; }), s.id), el("b", null, s.id),
          el("select", { "aria-label": `${s.id} part de`, onChange: (e) => change(`${s.id} : départ`, (x) => { x.segments[i].from = e.target.value; }) }, pts.map(([k, l]) => el("option", { value: k, selected: k === s.from }, l))), "→",
          el("select", { "aria-label": `${s.id} va à`, onChange: (e) => change(`${s.id} : arrivée`, (x) => { x.segments[i].to = e.target.value; }) }, pts.map(([k, l]) => el("option", { value: k, selected: k === s.to }, l)))),
        el("div", { class: "hr-via" }, s.via.map((v, j) => el("span", { class: "chip" }, Array.isArray(v) ? pt(v) : `clip ${v.inst}`, el("button", { type: "button", class: "icon-btn", "aria-label": `Retirer ce point de ${s.id}`, onClick: () => change(`${s.id} : point retiré`, (x) => { x.segments[i].via.splice(j, 1); }) }, "×"))),
          txt(`Point de passage de ${s.id}`, "", (v) => { const p = readPt(v); if (p) change(`${s.id} : point de passage`, (x) => { x.segments[i].via.push(p); }); else if (v) toast("Un point : x ; y ; z en mm.", "info"); }, { ph: "+ x ; y ; z", w: "8rem" }),
          clips.length ? el("select", { "aria-label": `Clip pour ${s.id}`, onChange: (e) => { if (e.target.value) change(`${s.id} : par ${e.target.value}`, (x) => { x.segments[i].via.push({ inst: e.target.value }); }); } }, el("option", { value: "" }, "+ par un clip"), clips.map((c) => el("option", { value: c.id }, `${c.id} — ${partOf(c).name}`))) : null),
        btn("", () => change(`${s.id} retiré`, (x) => { x.segments.splice(i, 1); }), { small: true, icon: "trash", danger: true, tip: `Retirer ${s.id}` }))),
      el("p", { class: "muted", style: { fontSize: ".76rem" } }, clips.length ? "Un point de passage tapé reste où il est ; un clip de l'assemblage emmène le toron avec lui." : "Posez des colliers en P ou des embases (Bibliothèque › Mécanique du commerce › Attaches de harnais) dans l'assemblage : le toron passe par eux.")));
    /* the wires */
    const pins = d.ends.flatMap((e) => Array.from({ length: e.poles }, (_, k) => [`${e.id}.${k + 1}`, `${e.label || e.id} · ${k + 1}`]));
    scroll.append(el("div", { class: "side-section", "data-fold-note": String(d.wires.length) }, el("h3", null, el("span", { class: "grow" }, `Fils (${d.wires.length})`), btn("", () => change("fil ajouté", (x) => { const k = x.wires.length + 1; x.wires.push({ id: `W${k}`, from: pins[0] ? pins[0][0] : "P1.1", to: (pins[1] || pins[0] || ["P2.1"])[0], awg: 22, color: "WH" }); }), { small: true, icon: "plus", tip: "Un fil de plus" })),
      d.wires.map((w, i) => el("div", { class: "hr-line hr-wire", "data-hr-wire": w.id }, onOff(!w.off, (on) => change(`${w.id} ${on ? "On" : "Off"}`, (x) => { x.wires[i].off = !on; }), w.id), swatch(w.color), el("b", null, w.id),
        el("select", { "aria-label": `${w.id} de`, onChange: (e) => change(`${w.id} : de`, (x) => { x.wires[i].from = e.target.value; }) }, pins.map(([k, l]) => el("option", { value: k, selected: k === w.from }, l))), "→",
        el("select", { "aria-label": `${w.id} à`, onChange: (e) => change(`${w.id} : à`, (x) => { x.wires[i].to = e.target.value; }) }, pins.map(([k, l]) => el("option", { value: k, selected: k === w.to }, l))),
        el("select", { "aria-label": `Section de ${w.id}`, onChange: (e) => change(`${w.id} : section`, (x) => { x.wires[i].awg = +e.target.value; }) }, AWGS.map((a) => el("option", { value: a, selected: a === w.awg }, `AWG ${a}`))),
        txt(`Couleur de ${w.id}`, w.color, (v) => change(`${w.id} : couleur`, (x) => { x.wires[i].color = v.toUpperCase(); }), { w: "4.2rem", ph: Object.keys(COLORS).slice(0, 3).join(" ") }),
        txt(`Net de ${w.id}`, w.net, (v) => change(`${w.id} : net`, (x) => { x.wires[i].net = v.trim() || undefined; }), { w: "5.5rem", ph: "net" }),
        el("input", { type: "number", min: 0, step: 0.1, value: w.amps ?? "", placeholder: "A", "aria-label": `Courant de ${w.id} (A)`, style: { width: "4rem" }, onChange: (e) => change(`${w.id} : courant`, (x) => { const a = Number(e.target.value); if (a > 0) x.wires[i].amps = a; else delete x.wires[i].amps; }) }),
        btn("", () => change(`${w.id} retiré`, (x) => { x.wires.splice(i, 1); }), { small: true, icon: "trash", danger: true, tip: `Retirer ${w.id}` }))),
      el("p", { class: "muted", style: { fontSize: ".76rem" } }, `Couleurs IEC 60757 : ${Object.entries(COLORS).map(([k, c]) => `${k} ${c.fr.toLowerCase()}`).join(", ")} ; « WH/RD » : blanc rayé de rouge.`)));
    /* the coverings */
    scroll.append(el("div", { class: "side-section", "data-fold-note": String(d.coverings.length) }, el("h3", null, el("span", { class: "grow" }, `Gaines (${d.coverings.length})`), btn("", () => change("gaine ajoutée", (x) => { x.coverings.push({ id: `C${x.coverings.length + 1}`, kind: "sleeve", segs: x.segments[0] ? [x.segments[0].id] : [] }); }), { small: true, icon: "plus", tip: "Une gaine sur des segments" })),
      d.coverings.map((c, i) => el("div", { class: "hr-line", "data-hr-cover": c.id }, onOff(!c.off, (on) => change(`${c.id} ${on ? "On" : "Off"}`, (x) => { x.coverings[i].off = !on; }), c.id), el("b", null, c.id),
        el("select", { "aria-label": `Genre de ${c.id}`, onChange: (e) => change(`${c.id} : genre`, (x) => { x.coverings[i].kind = e.target.value; }) }, Object.entries(COVERINGS).map(([k, v]) => el("option", { value: k, selected: k === c.kind, title: v.text }, `${v.label} (${v.fr.toLowerCase()})`))),
        txt(`Segments de ${c.id}`, c.segs.join(", "), (v) => change(`${c.id} : segments`, (x) => { x.coverings[i].segs = v.split(/[,\s]+/).filter(Boolean); }), { w: "6rem", ph: "S1, S2" }),
        btn("", () => change(`${c.id} retirée`, (x) => { x.coverings.splice(i, 1); }), { small: true, icon: "trash", danger: true, tip: `Retirer ${c.id}` })))));
  }
  const renderRight = () => { clear(right); right.append(...harnessRight(id, { follow: () => follow(true), access: st.access })); };
  const off = store.on("change", () => { const p = store.part(id); if (!p || !isHarness(p.harness)) { go("#/harness"); return; } renderLeft(); renderRight(); build(); });
  renderLeft(); renderRight(); build(true);
  if (def().asm) follow(false);
  return () => { off(); st.token++; };
}

registerModule({ key: "harness", label: "Harnais", icon: "link", tip: "Harnais de fils : ses connecteurs, son chemin par les clips de l'assemblage, ses fils de broche à broche — plan à plat, liste des fils, nomenclature", render });
