/* DynamiteOrbit.ai — Assembly › « Chaînes cinématiques » (PF 12-07) : the output of each part that drives, followed to what it must drive
   (core/drive_chain.js, DFA-12) — its state in colour, what it reaches and at what ratio, what stops it ; what it drives, confirmed by a
   person (« Confirmer » : the interface of the part says `sure: true`) ; the gear and belt relations of the assembly, each with its ratio,
   On / Off, removed, added — one step each. Convention : the mechanical mates of the modellers (SolidWorks Gear mate, Inventor Motion
   constraints, Onshape Gear relation) : a relation relates the turns of two parts and places nothing. */

import { el, btn, onOff, icon } from "../core/dom.js";
import { store } from "../core/store.js";
import { driveChains, chainFindings, driveOutputs, RELATION_KINDS, ratioWords, dofOf } from "../core/drive_chain.js";
import { nextJoint } from "../core/assembly_logic.js";
import { MATE_COLORS } from "../core/asm_tree.js";

const STATE = { free: ["broken", "n'entraîne rien"], locked: ["broken", "bloquée"], short: ["broken", "ne mène pas au but"], check: ["check", "à vérifier"], todo: ["check", "but à entrer"], ok: ["ok", "atteint son but"] };
const LEVEL = { error: MATE_COLORS.broken, todo: MATE_COLORS.check, warn: MATE_COLORS.check, tip: "#6b7280" };

/** The section. o : { id (assembly), doc (the assembly as written), flat ({ asm (opened), sol }), nameOf(instance id), light([instance ids]) } */
export function driveSection(o) {
  const flat = o.flat && o.flat.asm, specOf = (pid) => store.part(pid) || null;
  const chains = flat ? driveChains(flat, specOf, { dof: dofOf(o.flat.sol && o.flat.sol.geo) }) : [], rel = (o.doc.relations || []);
  const sec = el("div", { class: "side-section", "data-drive-chains": "", "data-fold-note": "La sortie de chaque moteur suivie jusqu'à ce qu'elle entraîne ; les relations d'engrenage" },
    el("h3", null, `Chaînes cinématiques (${chains.length}${rel.length ? ` · ${rel.length} relation${rel.length > 1 ? "s" : ""}` : ""})`));
  if (!chains.length) sec.append(el("p", { class: "muted small" }, "Aucune pièce qui entraîne : un moteur, un servo déclare sa sortie par une interface « Drive coupling », côté A, dans sa fiche (onglet Interfaces)."));
  for (const c of chains) sec.append(chainCard(c, o));
  sec.append(relations(o, flat), el("p", { class: "muted small" }, "La chaîne passe par un accouplement d'entraînement, un ajustement qui tient le couple (serré, clavette, méplat, vis de pression), un motif de vis ou une relation d'engrenage avec son rapport ; un ajustement avec jeu tourne libre ; ce que l'outil ne sait pas suivre est « à vérifier ». Convention : Gear mate (SolidWorks), Motion constraints (Inventor), Gear relation (Onshape)."));
  return sec;
}

const partName = (pid) => { const p = store.part(pid); return p && p.name ? `${p.name} (${pid})` : pid; };

function chainCard(c, o) {
  const [tone, word] = STATE[c.state] || STATE.check, color = MATE_COLORS[tone];
  const head = el("button", { type: "button", style: { display: "flex", flexWrap: "wrap", gap: ".2rem .4rem", alignItems: "center", width: "100%", textAlign: "left", background: "none", border: 0, padding: 0, font: "inherit", cursor: "pointer" }, "data-tip": "Allumer ce que la sortie fait tourner",
    onClick: () => o.light([c.inst, ...c.reached.map((r) => r.inst)]) },
  el("span", { style: { width: ".7rem", height: ".7rem", borderRadius: "50%", background: color, flex: "none" } }), icon("assembly"), el("b", null, `${o.nameOf(c.inst)} · ${c.name}`), el("span", { class: "chip", style: { marginLeft: "auto", borderColor: color, whiteSpace: "nowrap", flex: "none" } }, word));
  const card = el("div", { class: "drive-chain", "data-chain": c.node, style: { borderLeft: `3px solid ${color}`, padding: ".3rem .5rem", margin: ".35rem 0" } }, head);
  for (const t of c.targets) {
    const row = el("div", { class: "small", style: { display: "flex", gap: ".4rem", alignItems: "center", flexWrap: "wrap" } },
      el("span", null, `Entraîne ${partName(t.part)}${t.iface ? ` (${t.iface})` : ""} — ${t.got} sur ${t.n}${t.got ? `, ${ratioWords(t.k)}` : ""}`),
      t.sure ? el("span", { class: "muted" }, "confirmé") : el("span", { style: { borderBottom: `1px dashed ${MATE_COLORS.check}` }, "data-tip": "Un exemple, lu de la fonction de la pièce : une personne le confirme" }, "à confirmer"),
      t.sure ? null : btn("Confirmer", () => confirm(c, t), { small: true, icon: "check", tip: `Confirmer que ${c.name} doit entraîner ${t.part} (écrit sur l'interface ${c.iface} de ${c.part})` }));
    card.append(row);
  }
  if (c.reached.length) card.append(el("p", { class: "small muted", style: { margin: ".2rem 0" } }, `Fait tourner : ${[...new Set(c.reached.map((r) => o.nameOf(r.inst)))].join(", ")}`));
  for (const f of chainFindings(c, o.nameOf, partName)) if (f.code !== "unsure") card.append(el("p", { class: "small", style: { margin: ".2rem 0", color: LEVEL[f.level] } }, f.text));
  return card;
}

/** What the output drives, confirmed by a person : the interface of the part keeps it (one step). */
function confirm(c, t) {
  store.updatePart(c.part, (p) => { const it = (p.interfaces || []).find((x, k) => (x.id || `IF${k + 1}`) === c.iface), d = it && (it.drives || []).find((x) => x.part === t.part && (x.iface || null) === t.iface); if (d) d.sure = true; },
    `${c.part} ${c.iface} : « entraîne ${t.part} » confirmé`);
}

function relations(o, flat) {
  const box = el("div", { class: "drive-relations", style: { marginTop: ".5rem" } }, el("h4", { style: { margin: ".3rem 0" } }, "Relations d'engrenage et de courroie"));
  const write = (fn, label) => store.updateAssembly(o.id, fn, label), find = (x, rid) => (x.relations || []).find((r) => r.id === rid);
  for (const r of o.doc.relations || []) {
    const K = RELATION_KINDS[r.kind] || RELATION_KINDS.gear, ratio = el("input", { type: "number", step: "any", min: "0", value: r.ratio ?? "", style: { width: "4.5rem" }, "aria-label": `Rapport de ${r.id}`, "data-tip": `Tours de ${r.a.inst} pour un tour de ${r.b.inst}` });
    ratio.addEventListener("change", () => { const v = Number(ratio.value); write((x) => { const m = find(x, r.id); if (!m) return; if (v > 0) m.ratio = v; else delete m.ratio; }, `${r.id} : rapport ${v > 0 ? `${v} : 1` : "à entrer"}`); });
    box.append(el("div", { class: "small", "data-relation": r.id, style: { display: "flex", gap: ".35rem", alignItems: "center", flexWrap: "wrap", opacity: r.off ? 0.55 : 1 } },
      el("b", null, r.id), el("span", { "data-tip": K.note }, K.label), el("span", null, `${o.nameOf(r.a.inst)}${r.a.iface ? ` · ${r.a.iface}` : ""} → ${o.nameOf(r.b.inst)}`), ratio, el("span", { class: "muted" }, ": 1"),
      onOff(!r.off, (on) => write((x) => { const m = find(x, r.id); if (m) { if (on) delete m.off; else m.off = true; } }, `${r.id} : ${on ? "On" : "Off"}`), r.id),
      el("button", { class: "icon-btn", type: "button", "data-tip": `Retirer ${r.id}`, "aria-label": `Retirer ${r.id}`, onClick: () => write((x) => { x.relations = (x.relations || []).filter((m) => m.id !== r.id); if (!x.relations.length) delete x.relations; }, `${r.id} : relation retirée`) }, icon("trash"))));
  }
  if (!flat) return box;
  const outs = driveOutputs(flat, (pid) => store.part(pid) || null), inst = flat.instances || [];
  const kind = el("select", { "aria-label": "Genre de relation" }, Object.entries(RELATION_KINDS).map(([k, K]) => el("option", { value: k }, K.label)));
  const from = el("select", { "aria-label": "Ce qui entraîne" }, [...outs.map((x) => el("option", { value: x.node }, `${o.nameOf(x.inst)} · ${x.name}`)), ...inst.map((i) => el("option", { value: i.id }, o.nameOf(i.id)))]);
  const to = el("select", { "aria-label": "Ce qui est entraîné" }, inst.map((i) => el("option", { value: i.id }, o.nameOf(i.id))));
  const ratio = el("input", { type: "number", step: "any", min: "0", placeholder: "rapport", style: { width: "5rem" }, "aria-label": "Rapport : tours de ce qui entraîne pour un tour de ce qui est entraîné" });
  const add = () => {
    const [ai, aif] = from.value.split("#"), n = nextJoint(o.doc), K = RELATION_KINDS[kind.value], v = Number(ratio.value);
    if (!ai || !to.value || ai === to.value) return;
    write((x) => { x.relations = [...(x.relations || []), { id: `M${n}`, kind: kind.value, a: { inst: ai, ...(aif ? { iface: aif } : {}) }, b: { inst: to.value }, ...(v > 0 ? { ratio: v } : {}) }]; x.mseq = Math.max(x.mseq || 0, n); }, `M${n} : ${K.label}`);
  };
  const row = (label, input) => el("label", { class: "small", style: { display: "grid", gap: ".15rem", marginTop: ".25rem" } }, el("span", { class: "muted" }, label), input);
  box.append(el("div", { class: "add-relation", style: { marginTop: ".4rem" } }, el("b", { class: "small" }, "Ajouter une relation"),
    row("Genre", kind), row("Ce qui entraîne (a)", from), row("Ce qui est entraîné (b)", to), row("Rapport : tours de a pour un tour de b", ratio),
    el("div", { style: { marginTop: ".3rem" } }, btn("Ajouter", add, { small: true, icon: "plus", tip: "Une relation d'engrenage ou de courroie entre ce qui entraîne et ce qui est entraîné, avec son rapport (tours de l'un pour un tour de l'autre) : elle ne place rien" }))));
  return box;
}
