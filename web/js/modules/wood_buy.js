/* DynamiteOrbit.ai — « Liste d'achat » (#/buy/<part:ID | asm:ID>) : the cut list and the shopping list of a wood product (core/wood_lists.js) —
   each piece to cut, then what to buy in lengths and sheets sold, the offcut said and each sheet drawn, the hardware of the joints and of the
   Quincaillerie in packs, how many copies, a price typed by the person (never a store price) ; CSV, Word and PDF (core/wood_lists_doc.js).
   A studio as every screen : the product chosen at the head of the left panel ; the centre to read ; the right panel for what comes next. */

import { el, icon, btn, toast, download, svg, table, confirmBox } from "../core/dom.js";
import { registerModule, go, setGuide, docMeta } from "../core/app.js";
import { store } from "../core/store.js";
import { kernel } from "../cad/client.js";
import { material } from "../cad/materials.js";
import { buildAssembly } from "../core/asm_scene.js";
import { partCounts } from "../core/asm_levels.js";
import { artefactPick } from "./artefact_pick.js";
import { partAsmGroups } from "../core/artefact_groups.js";
import { woodLists, isWood } from "../core/wood_lists.js";
import { HW_USAGE, QUARTERS, hwOf } from "../core/wood_hardwood.js";
import { cutCsv, shopCsv, woodListsDoc, aisleSay } from "../core/wood_lists_doc.js";
import { docx } from "../core/docx.js";
import { dropExampleKey, exampleName } from "../core/examples.js";
import { pdfDoc } from "../core/pdfdoc.js";
import { noticeSection } from "./assembly_notice_ui.js";
import { formatInput, putFormat } from "./wood_build.js";

/* the pictogram of an aisle : the wood of the store, the wood hardware, the hardware store, the online order (cad/mech_parts_store.js) */
const AISLE_ICON = { lumber: "saw", wood: "bolt", shop: "store", online: "parcel", finish: "palette" };
const enc = encodeURIComponent, fr = (x) => String(x).replace(".", ",");
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const woodParts = () => store.parts.filter((p) => isWood(p, material));
const find = (id) => (store.project.assemblies || []).find((a) => a.id === id);
const woodAsms = () => (store.project.assemblies || []).filter((a) => [...partCounts(a, find).keys()].some((id) => { const p = store.part(id); return p && isWood(p, material); }));
/** The settings the person typed : copies and prices (project.woodBuy, travels with the product). */
const settings = () => store.project.woodBuy || { copies: 1, prices: {} };

/* what the address names : « asm:ID » or « part:ID » ; else the first assembly that holds wood, else the first wood part */
function target(args) {
  const a = String(args[0] || ""), [kind, id] = a.includes(":") ? [a.slice(0, a.indexOf(":")), a.slice(a.indexOf(":") + 1)] : ["", a];
  if (kind === "asm" && find(id)) return { kind, id }; if (kind === "part" && store.part(id)) return { kind, id };
  const A = woodAsms()[0]; if (A) return { kind: "asm", id: A.id }; const P = woodParts()[0]; return P ? { kind: "part", id: P.id } : null;
}

/* a sheet drawn : the panel and its pieces, to scale */
function sheetPicture(s) {
  const k = 150 / s.size.L, W = s.size.W * k, H = 150;
  return svg("svg", { viewBox: `-2 -2 ${H + 4} ${W + 4}`, width: H + 4, height: W + 4, class: "wb-sheet", role: "img", "aria-label": `${s.size.fr}, ${s.parts.length} pièce(s)` },
    svg("rect", { x: 0, y: 0, width: H, height: W, fill: "#f3e6c8", stroke: "#8a6d3b", "stroke-width": 1 }),
    ...s.parts.map((p) => svg("rect", { x: p.y * k, y: p.x * k, width: p.a * k, height: p.b * k, fill: "#d9b77e", stroke: "#5c4320", "stroke-width": 0.6 })),
    ...s.parts.map((p) => svg("text", { x: (p.y + p.a / 2) * k, y: (p.x + p.b / 2) * k + 2, "font-size": 5, "text-anchor": "middle", fill: "#3b2a12" }, p.id)));
}

function render(main, args) {
  const left = el("aside", { class: "side" }), center = el("div", { class: "page wb-page" }), right = el("aside", { class: "side right" });
  main.append(el("div", { class: "studio wb-studio", "data-wood-buy": "" }, left, center, right));
  left.append(el("div", { class: "side-head" }, el("h2", null, "Liste d'achat")));
  const T = target(args), parts = woodParts(), asms = woodAsms();
  if (parts.length) left.append(artefactPick({ kind: "part", label: "Produit", value: T && `${T.kind}:${T.id}`, groups: partAsmGroups(parts, asms), onPick: (id) => go(`#/buy/${enc(id)}`), count: ["produit", "produits", "pièces de bois et assemblages"] }));
  if (!T) { center.append(el("div", { class: "empty" }, el("h2", null, "Aucune pièce de bois"), el("p", null, "Une pièce en bois massif, en contreplaqué ou en MDF entre dans la liste d'achat."), el("a", { class: "btn btn-primary", href: "#/shop/n/wood" }, "Le bois à l'Atelier"))); return; }
  const S = settings();
  const copies = el("input", { type: "number", min: 1, step: 1, value: S.copies || 1, "data-wood-copies": "", "aria-label": "Exemplaires",
    onChange: (e) => { const n = Math.max(1, Math.round(Number(e.target.value) || 1)); store.commit(`Liste d'achat : ${n} exemplaire(s)`, (p) => { p.woodBuy = { ...(p.woodBuy || { prices: {} }), copies: n }; }); go(location.hash); } });
  left.append(el("div", { class: "side-scroll" },
    el("div", { class: "side-section", "data-fold-note": "combien" }, el("h3", null, "Exemplaires"), el("label", { class: "field" }, el("span", { class: "field-label" }, "Combien en faites-vous ?"), copies),
      el("p", { class: "muted small" }, "Tout se multiplie : les pièces, les longueurs, les feuilles, la quincaillerie.")),
    el("div", { class: "side-section", "data-fold-note": "d'où viennent les nombres" }, el("h3", null, "Ce que la liste lit"),
      el("p", { class: "small" }, "La taille de chaque pièce (son brut, sinon la pièce construite), son fil, son bois ; la quincaillerie des assemblages du bois et les pièces de la Quincaillerie et des Magasins, rangées par rayon ; le bois vendu de la Bibliothèque (un 2 × 4 fait 38 × 89 mm)."),
      el("p", { class: "muted small" }, "Aucun magasin, aucun prix de magasin : un prix est celui que vous tapez."))));
  center.append(el("h1", null, T.kind === "asm" ? (find(T.id).name || T.id) : (store.part(T.id).name || T.id)), el("p", { class: "muted", "data-wb-state": "" }, "Les pièces se construisent pour lire leur taille…"));
  right.append(el("div", { class: "side-head" }, el("h2", null, "Ensuite")), el("div", { class: "side-scroll" },
    el("p", { class: "small" }, "Le bois vendu, la quincaillerie et leurs cotes :"), el("a", { class: "btn", href: "#/library" }, icon("saw"), "Quincaillerie"),
    el("p", { class: "small", style: { marginTop: ".8rem" } }, "Les fichiers pour couper ou imprimer une pièce :"), T.kind === "part" ? el("a", { class: "btn", href: `#/make/${enc(T.id)}` }, icon("print3d"), "Fabriquer") : el("a", { class: "btn", href: `#/assembly/${enc(T.id)}` }, icon("assembly"), "Ouvrir l'assemblage")));
  const ex = T.kind === "asm" ? find(T.id).example : store.part(T.id).example;
  if (ex) right.querySelector(".side-scroll").append(el("div", { class: "side-section", "data-fold-note": "un exemple" }, el("h3", null, "Exemple"),
    el("p", { class: "small" }, `C'est ${exampleName(ex)}, un exemple fictif. Quand votre vrai projet arrive :`),
    btn("Retirer l'exemple", async () => { if (!(await confirmBox("Retirer l'exemple", `Retirer ${exampleName(ex)} du projet, avec ce qui en dépend ? Une étape, annulable (Ctrl + Z).`, "Retirer"))) return;
      let went = []; store.commit(`Exemple retiré : ${exampleName(ex)}`, (p) => { went = dropExampleKey(p, ex); }); toast(`Retiré : ${went.join(", ")}.`, "success"); go("#/home"); }, { icon: "trash", small: true })));
  let alive = true;
  (async () => {
    let parts2, hw = [], bboxes = {}, areas = {}, ctx = null;
    const areaOf = (b) => (b.bodies || []).reduce((m, x) => m + (x.area || 0), 0) || null;      // the surface area the kernel read (all faces), for a finish
    try {
      if (T.kind === "asm") { ctx = await buildAssembly(find(T.id)); hw = ctx.hardware || []; for (const [id, b] of Object.entries(ctx.built || {})) { bboxes[id] = b.bbox; areas[id] = areaOf(b); }
        parts2 = [...partCounts(find(T.id), find)].map(([id, qty]) => ({ spec: store.part(id), qty })).filter((x) => x.spec); }
      else { const spec = store.part(T.id), b = await kernel.build(spec); bboxes[spec.id] = b.bbox; areas[spec.id] = areaOf(b); parts2 = [{ spec, qty: Math.max(1, Math.round((spec.intent || {}).quantity || 1)) }]; }      // a part alone : as many as it is made (its quantity)
    } catch (e) { if (e && e.cancelled) return; if (alive) center.querySelector("[data-wb-state]").textContent = `La construction a échoué : ${e.message || e}. La liste lit les bruts seulement.`; parts2 = parts2 || (T.kind === "part" ? [{ spec: store.part(T.id), qty: 1 }] : []); }
    if (!alive) return;
    const L = woodLists({ parts: parts2, hw, bboxes, areas, materialOf: material, copies: S.copies || 1, prices: S.prices || {}, formats: S.formats || {}, hardwood: hwOf(S) }), name = T.id;
    center.querySelector("[data-wb-state]").textContent = `${L.cut.rows.length} pièce(s) de bois${L.cut.copies > 1 ? `, ${L.cut.copies} exemplaires` : ""}.`;
    setGuide([...L.cut.skipped.map((s) => ({ level: "todo", text: `${s.id} — ${s.why}.`, hash: `#/parts/${enc(s.id)}` })), ...L.cut.rows.filter((r) => r.grain === "à dire").map((r) => ({ level: "warn", text: `${r.id} — le fil n'est pas dit : la longueur est prise sur la plus grande cote.`, hash: `#/parts/${enc(r.id)}` }))]);
    center.append(el("div", { class: "form-actions", style: { justifyContent: "flex-start" } },
      btn("Liste de débit (CSV)", () => download(`${name}_liste_de_debit.csv`, cutCsv(L.cut), "text/csv"), { small: true, icon: "download", tip: "La liste de débit en CSV, pour un tableur" }),
      btn("Liste d'achat (CSV)", () => download(`${name}_liste_achat.csv`, shopCsv(L.shop), "text/csv"), { small: true, icon: "download", tip: "La liste d'achat en CSV, pour un tableur" }),
      btn("Word", () => { try { download(`${name}_liste_achat.docx`, docx({ ...woodListsDoc(L, { date: new Date(), reference: name }), ...docMeta() }), DOCX); } catch (e) { toast(`Word : ${e.message}`, "error"); } }, { small: true, icon: "download", tip: "Les deux listes en Word (.docx), au gabarit des documents" }),
      btn("PDF", () => { try { download(`${name}_liste_achat.pdf`, pdfDoc({ ...woodListsDoc(L, { date: new Date(), reference: name }), ...docMeta() }), "application/pdf"); } catch (e) { toast(`PDF : ${e.message}`, "error"); } }, { small: true, icon: "pdf", tip: "Les deux listes en PDF, à imprimer pour le magasin" })));
    center.append(el("h2", null, "Liste de débit"), el("div", { "data-cut-list": "" }, table(["Pièce", "Qté", "Ép. × larg. × long. (mm)", "Fil", "Dans"],
      L.cut.rows.map((r) => [`${r.id} — ${r.name}`, String(r.qty), `${fr(r.t)} × ${fr(r.w)} × ${fr(r.L)}`, r.grain, r.stock]))));
    if (L.cut.rows.some((r) => r.hardwood)) center.append(el("div", { class: "form-row tight", "data-hw-width": "" }, el("label", { class: "field" }, el("span", { class: "field-label" }, "Largeur des planches de bois franc que vous trouvez (mm, nette)"),
      el("input", { type: "number", min: 40, max: 400, step: 5, style: { maxWidth: "10rem" }, value: S.hwWidth || HW_USAGE.width, "aria-label": "Largeur des planches de bois franc", onChange: (e) => { const v = Math.max(40, Math.min(400, Math.round(Number(e.target.value) || HW_USAGE.width))); store.commit(`Liste d'achat : planches de bois franc de ${v} mm`, (p) => { p.woodBuy = { ...(p.woodBuy || { copies: 1, prices: {} }), hwWidth: v }; }); go(location.hash); } })),
      el("label", { class: "field" }, el("span", { class: "field-label" }, "Le quart le plus épais que vous trouvez"), el("select", { "data-hw-thick": "", "aria-label": "Le quart le plus épais que vous trouvez", onChange: (e) => { const v = e.target.value; store.commit(`Liste d'achat : bois franc jusqu'au ${v}`, (p) => { p.woodBuy = { ...(p.woodBuy || { copies: 1, prices: {} }), hwThick: v }; }); go(location.hash); } },
        QUARTERS.filter((q) => q.s2s >= 21).map((q) => el("option", { value: q.q, selected: q.q === (S.hwThick || HW_USAGE.thickest) }, `${q.q} (raboté ${q.s2s} mm)`)))),
      el("p", { class: "muted small" }, "Le bois franc se vend en largeurs variables : une pièce plus large devient un panneau collé de lames de cette largeur au plus ; plus épaisse que le quart le plus épais, elle se colle en épaisseurs. D'usage ; le bois que vous trouvez fait foi.")));      // core/wood_hardwood.js
    const priceOf = (key) => el("input", { type: "number", min: 0, step: "any", value: (S.prices || {})[key] ?? "", placeholder: /^hardwood:/.test(key) ? "prix / pmp" : "prix", class: "wb-price", "aria-label": `Prix unitaire : ${key}`,
      onChange: (e) => { const v = e.target.value === "" ? null : Number(e.target.value); store.commit("Liste d'achat : un prix tapé", (p) => { const w = p.woodBuy || { copies: 1, prices: {} }, pr = { ...(w.prices || {}) }; if (v === null || !(v >= 0)) delete pr[key]; else pr[key] = v; p.woodBuy = { ...w, prices: pr }; }); go(location.hash); } });
    center.append(el("h2", null, "Liste d'achat"), el("table", { class: "data", "data-shop-list": "" }, el("thead", null, el("tr", null, ...["Rayon", "Article", "Qté", "Chute", "Prix unitaire", "Coût"].map((h) => el("th", null, h)))),
      el("tbody", null, L.shop.lines.map((l) => el("tr", { "data-shop-line": l.key, "data-aisle": l.kind === "hardware" ? l.aisle : l.kind === "finish" ? "finish" : "lumber" }, el("td", { class: "small" }, icon(AISLE_ICON[l.kind === "hardware" ? l.aisle : l.kind === "finish" ? "finish" : "lumber"] || "bolt"), " ", aisleSay(l)), el("td", null, l.what), el("td", null, `${fr(l.qty)}${l.unit ? ` ${l.unit}` : ""}`),
        el("td", null, l.offcut ? l.offcut.map((o) => (l.kind === "sheet" ? `${o} %` : `${fr(o)} mm`)).join(" · ") : "—"), el("td", null, priceOf(l.key), formatInput(l, S, (per) => { store.commit("Liste d'achat : le format acheté", (p) => { const w = { copies: 1, prices: {}, ...(p.woodBuy || {}) }; putFormat(w, l.key, per); p.woodBuy = w; }); go(location.hash); })), el("td", null, l.cost !== undefined ? l.cost.toFixed(2).replace(".", ",") : "—"))))),
      el("p", null, el("b", null, `Total des prix tapés : ${L.shop.total.toFixed(2).replace(".", ",")}`), L.shop.missing.length ? ` — ${L.shop.missing.length} ligne(s) sans prix.` : ""));
    const sheets = L.shop.sheets.flatMap((P) => P.sheets.map((s, i) => ({ s, P, i })));
    if (sheets.length) center.append(el("h2", null, "Les feuilles, en plan"), el("div", { class: "wb-sheets" }, sheets.map(({ s, P, i }) => el("figure", null, sheetPicture(s), el("figcaption", { class: "small muted" }, `${P.key.replace(":", " · ")} mm — feuille ${i + 1}, ${s.size.fr.toLowerCase()}, chute ${s.offcut} %`)))));
    const warn = [...L.shop.odd.map((r) => `${r.id} : ${r.stock}`), ...L.shop.lumber.flatMap((P) => P.tooLong.map((p) => `${p.id} : plus long que le bois vendu`)), ...L.shop.sheets.flatMap((P) => P.tooBig.map((p) => `${p.id} : plus grand qu'une feuille`)), ...L.cut.skipped.map((s) => `${s.id} : ${s.why}`)];
    if (warn.length) center.append(el("section", { class: "mk-unchecked" }, el("h3", null, icon("warning"), "À regarder"), el("ul", null, warn.map((w) => el("li", null, w)))));
    center.append(el("h3", null, "Comment la liste est faite"), el("ul", { class: "small" }, L.shop.notes.map((n) => el("li", null, n))));
    if (ctx && ctx.asm && ctx.asm.instances.length > 1) { try { center.append(noticeSection(ctx, find(T.id), (id) => (store.part(id) || {}).name || id)); } catch (e) { center.append(el("p", { class: "small" }, `Notice de montage : ${e.message}`)); } }      // the assembly instructions (core/assembly_notice.js)
  })();
  return () => { alive = false; };
}

registerModule({ key: "buy", label: "Liste d'achat", icon: "saw", hidden: true, tip: "La liste de débit et la liste d'achat d'un projet en bois : les longueurs et les feuilles vendues, la chute, la quincaillerie en paquets, vos prix", render });
