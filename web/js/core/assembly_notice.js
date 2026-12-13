/* DynamiteOrbit.ai — the ASSEMBLY INSTRUCTIONS of a product, one step per picture (JP, 9 décembre 2026 : « la notice de montage illustrée,
   une étape par image, comme celle d'un meuble en kit » ; step 6 of the wood, by menu : « Étape 6 : notice illustrée » ; no store or furniture
   brand). The usage it follows : the assembly instructions of a kit — what you need first (parts, hardware, tools), then one numbered step per
   picture, the new parts shown arriving, the rest already in place.
   Nothing is invented : the ORDER is the order the solver places the parts (the base, then each joint that holds to what is already placed,
   in the order of the joints of the assembly) ; a STEP gathers the joints that follow one another and do the same thing (the same kind of
   joint, the same part put on the same part) ; what a step says comes from its joints — the hardware of these joints only (hardware of
   core/assembly_logic.js), the holes of a wood screw from cad/wood.js (Wood Handbook chap. 8, read), glue where the joint is glued.
   What the tool does not know is said : the drying time of a glue, the tightening, what is not modelled as a joint. Pure. */

import { hardware } from "./assembly_logic.js";
import { screwHoles } from "../cad/wood.js";

/** What a joint asks the hand to do : the verb of its step, whether it is glued, the tools. */
export const NOTICE_JOINTS = {
  nail: { verb: "Clouer", tools: ["Marteau", "Chasse-clou (tête noyée)"] },
  wood_screw: { verb: "Visser", tools: ["Perceuse et forets (passage et avant-trou)", "Fraise à chanfreiner (tête fraisée)", "Tournevis"] },
  finger_joint: { verb: "Assembler à doigts", glued: true, tools: ["Colle à bois (PVA)", "Serre-joints ou ruban adhésif"] },
  dado: { verb: "Glisser dans la rainure", glued: true, tools: ["Colle à bois (PVA)", "Serre-joints"] },
  mortise_tenon: { verb: "Emmancher le tenon dans la mortaise", glued: true, tools: ["Mortaiseuse ou ciseau à bois (mortaise)", "Scie à tenon (joues et épaulements)", "Colle à bois (PVA)", "Serre-joints"] },
  dowel: { verb: "Assembler aux tourillons", glued: true, tools: ["Colle à bois (PVA)", "Maillet", "Serre-joints"] },
  planar: { verb: "Poser" },
};
const ALWAYS = ["Équerre (vérifier chaque angle)", "Chiffon humide (la colle qui déborde)"];
const ifaceOf = (built, part, id) => ((built[part] || {}).interfaces || []).find((i) => i.id === id) || null;
/** How many joints of each kind an assembly has (its live mates, read by their interface) : { mortise_tenon: 4, … } — for the shop time of the Coût. */
export function jointCounts(asm, built) {
  const partOf = Object.fromEntries((asm.instances || []).map((i) => [i.id, i.part])), out = {};
  for (const m of asm.mates || []) { if (m.off || !m.a) continue; const t = (ifaceOf(built, partOf[m.a.inst], m.a.iface) || {}).type; if (t) out[t] = (out[t] || 0) + 1; }
  return out;
}
const q = (s) => `« ${s} »`;

/** The assembly as the hand screws it : the screws put in place by « Poser les vis » (core/mech_place.js) are the hardware of their joint's step
    again — not parts that arrive on their own, nor floating ones — and counted once. */
export function unplaced(asm) {
  if (!(asm.instances || []).some((i) => i.fastener)) return asm;
  const gone = new Set(asm.instances.filter((i) => i.fastener).map((i) => i.id));
  return { ...asm, instances: asm.instances.filter((i) => !gone.has(i.id)), mates: (asm.mates || []).map((m) => { if (!m.placed) return m; const { placed, ...rest } = m; void placed; return rest; }),
    geomates: (asm.geomates || []).filter((g) => !gone.has(g.a.inst) && !gone.has(g.b.inst)) };
}
/** The fasteners put by a touch (core/fasten.js) : { part: qty } — they go in a last step of their own. */
const touchedOf = (asm) => { const c = new Map(); for (const i of asm.instances || []) if (i.fastener && i.fastener.touched) c.set(i.part, (c.get(i.part) || 0) + 1); return c; };
/** The order of placing : the base, then each joint whose one end is already placed, in the order of the joints. → { seq, base, floating } */
export function placingOrder(asm) {
  const insts = asm.instances || [], base = (insts.find((i) => i.fixed) || insts[0] || {}).id;
  const placed = new Set(base ? [base] : []), left = [...(asm.mates || [])], seq = [];
  for (;;) {
    const k = left.findIndex((m) => placed.has(m.a.inst) || placed.has(m.b.inst)); if (k < 0) break;
    const m = left.splice(k, 1)[0], fresh = !placed.has(m.a.inst) ? m.a.inst : !placed.has(m.b.inst) ? m.b.inst : null;
    if (fresh) placed.add(fresh);
    seq.push({ m, fresh, other: fresh ? (fresh === m.a.inst ? m.b.inst : m.a.inst) : null });
  }
  return { seq, base, floating: insts.filter((i) => !placed.has(i.id)).map((i) => i.id), loose: left.map((m) => m.id) };
}

/** The instructions of an assembly. asm : the assembly as built (buildAssembly's ctx.asm) ; built : its parts built ;
    o.nameOf(partId) → its name. → { base, need: { parts, hardware, tools }, steps, notes, floating } */
export function noticeOf(asm0, built, o = {}) {
  const asm = unplaced(asm0), nameOf = o.nameOf || ((id) => id), comes = o.comesOf || (() => []), insts = asm.instances || [], partOf = Object.fromEntries(insts.map((i) => [i.id, i.part]));
  const { seq, base, floating, loose } = placingOrder(asm);
  const typeOf = (m) => (ifaceOf(built, partOf[m.a.inst], m.a.iface) || {}).type || "?";
  const groups = [];
  for (const s of seq) {
    const key = `${typeOf(s.m)}|${s.fresh ? `${partOf[s.fresh]}>${partOf[s.other]}` : "-"}`, last = groups[groups.length - 1];
    if (last && last.key === key) last.items.push(s); else groups.push({ key, type: typeOf(s.m), items: [s] });
  }
  const shown = base ? [base] : [], tools = new Set();
  const steps = groups.map((G, n) => {
    const J = NOTICE_JOINTS[G.type] || { verb: "Assembler" }, mates = G.items.map((x) => x.m), fresh = G.items.map((x) => x.fresh).filter(Boolean);
    (J.tools || []).forEach((t) => tools.add(t));
    shown.push(...fresh);
    const hw = hardware({ ...asm, mates }, built), first = G.items[0];
    /* side A of a joint : the part the screw goes through ; side B : the part that holds its point */
    const sides = (m) => { const I = ifaceOf(built, partOf[m.a.inst], m.a.iface) || {}; return I.side === "B" ? { A: m.b, B: m.a } : { A: m.a, B: m.b }; };
    let title;
    if (fresh.length) title = `${J.verb} ${fresh.length > 1 ? `${fresh.length} × ` : ""}${q(nameOf(partOf[fresh[0]]))} ${G.type === "wood_screw" || G.type === "nail" || G.type === "planar" ? "sur" : "avec"} ${q(nameOf(partOf[first.other]))}`;
    else { const { A, B } = sides(first.m); title = `${J.verb} ${q(nameOf(partOf[A.inst]))} ${G.type === "wood_screw" ? "dans" : "avec"} ${q(nameOf(partOf[B.inst]))}${mates.length > 1 ? ` (${mates.length} fois)` : ""}`; }
    const how = [];
    if (G.type === "wood_screw") {
      const seen = new Set();
      for (const m of mates) {
        const { A, B } = sides(m), IA = ifaceOf(built, partOf[A.inst], A.iface) || {}, IB = ifaceOf(built, partOf[B.inst], B.iface) || {}, d = (IA.params || {}).d || (IB.params || {}).d, kind = (IB.opts || {}).kind || "softwood";
        const k = `${partOf[A.inst]}|${partOf[B.inst]}|${d}|${kind}`; if (!d || seen.has(k)) continue; seen.add(k);
        const h = screwHoles(d, kind);
        how.push(`Percer dans ${q(nameOf(partOf[A.inst]))} le passage Ø ${String(h.clearance).replace(".", ",")} mm et sa fraisure ; dans ${q(nameOf(partOf[B.inst]))}, l'avant-trou Ø ${String(h.pilot).replace(".", ",")} mm, profond d'au moins ${h.penetration} mm (Wood Handbook, chap. 8).`);
      }
      how.push("Visser sans forcer : la tête affleure, elle ne s'enfonce pas.");
    } else if (G.type === "nail") how.push("Clouer d'équerre à travers la première pièce dans la seconde ; dans un bois dur ou près d'un bout, percer d'abord un avant-trou d'environ 3/4 du diamètre du clou pour ne pas fendre (d'usage).");
    else if (J.glued) how.push("Colle à bois sur les faces qui se touchent ; serrer, essuyer ce qui déborde. Le temps de séchage est celui que dit la colle.");
    else if (G.type === "planar") how.push("Poser à sa place, face contre face : l'assemblage ne met ici ni vis ni colle.");
    for (const h of hw) how.push(`${String(h.qty).replace(".", ",")}${h.unit ? ` ${h.unit}` : " ×"} ${h.name}`);
    for (const id of fresh) for (const c of comes(partOf[id])) how.push(`${c.qty} × ${c.name} pour poser ${q(nameOf(partOf[id]))} (d'usage, vendues à part)`);      // the screws a purchased part asks (core/wood_lists.js comesOf)
    return { n: n + 1, type: G.type, arrive: fresh.length > 0, title, how, hardware: hw, mates: mates.map((m) => m.id), fresh: fresh.length ? fresh : [...new Set(mates.flatMap((m) => [m.a.inst, m.b.inst]))], shown: [...shown] };
  });
  const counts = new Map(); for (const i of insts) counts.set(i.part, (counts.get(i.part) || 0) + 1);
  const notes = [
    "L'ordre est celui où l'outil pose les pièces : la pièce de base, puis chaque assemblage qui tient à ce qui est déjà posé, dans l'ordre des accouplements de l'assemblage. Un autre ordre peut être plus commode à la main.",
    "Une étape regroupe les assemblages qui se suivent et font la même chose. La quincaillerie d'une étape est celle de ses assemblages, comptée par l'outil.",
    "L'outil ne dit pas le temps de séchage d'une colle, le couple de serrage, ni ce qui n'est pas un assemblage du modèle.",
  ];
  const touched = touchedOf(asm0);
  if (touched.size) { const rows = [...touched].map(([id, qty]) => ({ id, name: nameOf(id), qty, kind: "screw" }));
    steps.push({ n: steps.length + 1, type: "fastener", arrive: true, title: "Poser les fixations", how: ["Percer d'abord là où la pièce n'a pas de trou (l'outil ne le perce pas).", ...rows.map((h) => `${h.qty} × ${h.name}`), ...rows.flatMap((h) => comes(h.id).map((c) => `${c.qty * h.qty} × ${c.name} pour poser ${q(h.name)} (d'usage, vendues à part)`))], hardware: rows, mates: [], fresh: [], shown: [...(steps.length ? steps[steps.length - 1].shown : base ? [base] : [])] }); }
  const fin = [...counts.keys()].map((id) => ({ id, text: o.finishOf ? o.finishOf(id) : "" })).filter((x) => x.text);      // the finish of each part (cad/wood_finish.js) : a last step « Finir »
  if (fin.length) { steps.push({ n: steps.length + 1, type: "finish", arrive: false, title: "Finir", how: ["Poncer au papier fin, dépoussiérer. Souvent plus commode pièce par pièce, avant le montage : les vis et la colle tiennent mieux sur le bois nu (d'usage).",
    ...fin.map((x) => `${q(nameOf(x.id))} : ${x.text}.`), "Le séchage entre deux couches est celui que dit le contenant."], hardware: [], mates: [], fresh: insts.filter((i) => fin.some((x) => x.id === i.part)).map((i) => i.id), shown: [...(steps.length ? steps[steps.length - 1].shown : base ? [base] : [])] });
    ["Pinceau ou rouleau", "Papier abrasif fin"].forEach((t) => tools.add(t)); }
  if (floating.length) notes.push(`Pas dans la notice, faute d'un assemblage qui la tienne : ${floating.join(", ")}.`);
  if (loose.length) notes.push(`Accouplements entre pièces qui ne tiennent pas à la base : ${loose.join(", ")}.`);
  return { base, need: { parts: [...counts].map(([id, qty]) => ({ id, name: nameOf(id), qty })), hardware: [...hardware(asm, built), ...[...touched].map(([id, qty]) => ({ id, name: nameOf(id), qty, kind: "screw" })), ...[...counts, ...touched].flatMap(([id, n]) => comes(id).map((c) => ({ id: c.id, name: c.name, qty: c.qty * n, kind: "screw" })))], tools: [...tools, ...ALWAYS] }, steps, notes, floating };
}

/** The document (Word and PDF : core/docx.js, core/pdfdoc.js). pics : { cover, steps: [jpeg data URL per step] } ; size : [w, h] of the pictures. */
export function noticeDoc(N, pics = {}, o = {}) {
  const fig = (jpeg, caption) => (jpeg ? [{ type: "figure", jpeg, size: o.size || [4, 3], width: 140, caption }] : []);
  const blocks = [
    ...fig(pics.cover, "Le produit monté"),
    { type: "h2", text: "Ce qu'il vous faut" },
    { type: "table", head: ["Pièce", "Qté"], widths: [80, 20], rows: N.need.parts.map((p) => [`${p.id} — ${p.name}`, String(p.qty)]) },
    ...(N.need.hardware.length ? [{ type: "table", head: ["Quincaillerie", "Qté"], widths: [80, 20], rows: N.need.hardware.map((h) => [h.name, `${String(h.qty).replace(".", ",")}${h.unit ? ` ${h.unit}` : ""}`]) }] : []),
    { type: "p", text: "Outils :" }, { type: "list", items: N.need.tools },
    ...N.steps.flatMap((s, k) => [{ type: "pagebreak" }, { type: "h2", text: `Étape ${s.n} — ${s.title}` }, ...fig((pics.steps || [])[k], `Étape ${s.n} : les pièces nouvelles en couleur`), { type: "list", items: s.how }]),
    { type: "pagebreak" }, { type: "h2", text: "Comment la notice est faite" }, { type: "list", items: N.notes },
  ];
  return { title: o.title || "Notice de montage", subtitle: "Assembly instructions", subject: "Montage, une étape par image", kind: "Notice de montage", date: o.date || new Date(0), reference: o.reference || "", blocks };
}
