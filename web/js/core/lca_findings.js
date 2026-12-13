/* DynamiteOrbit.ai — DfE : what the life cycle assessment says, in a few sentences — the KEY FINDINGS and the HOTSPOTS (the trade's word, in the
   interpretation phase of ISO 14044, for the few lines that weigh most), the ALTERNATIVES computed on the same product (available now, or in
   2 to 3 years), the RECOMMENDATIONS drawn from them, and what the guide says. Everything here is read from the inventory of core/lca.js and
   recomputed — no number is typed. What an AI brought back (study.findings, study.recommendations) is shown beside, marked as such.
   Pure : no page. */

import { lcaInventory, lcaTotals, studyOf, round, TAGS, unitOf, capFirst } from "./lca.js";
import { RECYCLED } from "./lca_data.js";
import { buyGuide } from "./lca_buy.js";

const fr = (v, d = 2) => round(v, d).toLocaleString("fr-CA"), kg = (v) => `${round(v, Math.abs(v) < 10 ? 2 : 1).toLocaleString("fr-CA")} kg CO2e`, pct = (v) => `${Math.round(v * 100)} %`;
/** The alternatives : each changes ONE thing, on the same product. horizon : "now" (on the market today) or "2-3y" (announced, coming in 2 to 3 years). */
export const ALTERNATIVES = [
  { id: "encap-epoxy", title: "Encapsulant epoxy au lieu du silicone", horizon: "now", when: (s, inv) => inv.pack && s.bonds && s.encapsulant === "silicone", alt: () => ({ settings: { encapsulant: "epoxy" } }), says: "La comparaison : plus robuste aux chocs, mais un sensitizer qui bloque le démontage, la réparation et le second use." },
  { id: "encap-silicone", title: "Encapsulant silicone au lieu de l'epoxy ou du polyurethane", horizon: "now", when: (s, inv) => inv.pack && s.bonds && (s.encapsulant === "epoxy" || s.encapsulant === "pu"), alt: () => ({ settings: { encapsulant: "silicone" } }), says: "Se retire au démontage : la réparation, le second use et le recyclage restent possibles." },
  { id: "cells-low-carbon", title: "Cells faites sur un réseau bas carbone", horizon: "2-3y", when: (s, inv) => inv.kwh > 0 && s.cellsGrid !== "ca", alt: () => ({ settings: { cellsGrid: "ca" } }), says: "Le premier levier : choisir un fabricant de cells qui publie son empreinte et produit sur un réseau bas carbone." },
  { id: "al-recycled", title: "Aluminium recyclé (lingot secondaire) pour les pièces usinées", horizon: "now", when: (s, inv) => inv.lines.some((l) => /^A1:mat:/.test(l.key) && /^AL/.test(l.mat || "")), alt: (inv) => ({ factors: factorsFor(inv, /^AL/, RECYCLED.al.v) }), says: "Même alliage, matière recyclée : le fournisseur la certifie (teneur recyclée)." },
  { id: "cu-recycled", title: "Cuivre à forte teneur recyclée pour les busbars", horizon: "now", when: (s, inv) => inv.lines.some((l) => /^A1:mat:/.test(l.key) && /^CU/.test(l.mat || "")), alt: (inv) => ({ factors: factorsFor(inv, /^CU/, RECYCLED.cu.v) }), says: "Le cuivre ETP se refait à partir de chutes propres ; la conductivité reste celle du C110. Le facteur du cuivre recyclé est une valeur d'exemple : aucune source lue ne le donne.", example: true },
  { id: "near-net", title: "Pièces usinées depuis un brut proche de la forme (extrusion, fonderie)", horizon: "2-3y", when: (s, inv) => inv.lines.some((l) => /^A3p:chips:/.test(l.key)), alt: () => ({ nearNet: 1.25 }), says: "Le brut ne dépasse plus la pièce que de 25 % : moins de matière produite pour finir en copeaux." },
  { id: "assembly-world", title: "Assemblage hors Québec (mix électrique mondial)", horizon: "now", when: (s) => s.buildGrid === "qc", alt: () => ({ settings: { buildGrid: "world" } }), says: "Ce que vaut l'électricité du Québec : la même chose, assemblée au mix mondial." },
  { id: "eol-pyro", title: "Recyclage des cells par pyrométallurgie", horizon: "now", when: (s, inv) => inv.kwh > 0 && s.eol === "hydro", alt: () => ({ settings: { eol: "pyro" } }), says: "La filière la plus répandue hier : plus d'énergie, le lithium et l'aluminium perdus dans la scorie." },
  { id: "no-second-life", title: "Sans second use : recyclage direct", horizon: "now", when: (s, inv) => inv.kwh > 0 && s.secondLife, alt: () => ({ settings: { secondLife: false } }), says: "Ce que la seconde vie ajoute en D, si elle n'a pas lieu." },
  { id: "wood-reuse", title: "Un meuble qui se démonte et se réemploie au lieu d'être jeté", horizon: "now", when: (s, inv) => inv.lines.some((l) => /^C:wood-/.test(l.key)) && s.woodEol !== "reuse", alt: () => ({ settings: { woodEol: "reuse" } }), says: "Vissé plutôt que collé, il se revend, se donne ou se refait : le carbone reste stocké et le module D compte le bois neuf évité." },
];
function factorsFor(inv, re, v) { const out = {}; for (const l of inv.lines) if (/^A1:mat:/.test(l.key) && re.test(l.mat || "")) out[`mat:${l.mat}`] = v; return out; }

/** The alternatives that apply to this product, each computed. → [{ id, title, horizon, says, total, delta, share, credits, dCredits }] — sorted by what they save */
export function lcaAlternatives(project, o = {}) {
  const study = o.study || studyOf(project), base = o.inv || lcaInventory(project, { ...o, study }), bt = lcaTotals(base), s = study.settings, out = [];
  for (const A of ALTERNATIVES) { if (!A.when(s, base)) continue;
    const inv = lcaInventory(project, { ...o, study, alt: A.alt(base) }), t = lcaTotals(inv);
    out.push({ id: A.id, title: A.title, horizon: A.horizon, says: A.says, total: t.total, delta: t.total - bt.total, share: bt.total > 0 ? (t.total - bt.total) / bt.total : 0, credits: t.credits, dCredits: t.credits - bt.credits }); }
  return out.sort((a, b) => a.delta - b.delta);
}

/** The key findings — what one remembers of the analysis. → [{ id, title, text, tags, kg, light }] */
export function lcaFindings(project, inv, tot = lcaTotals(inv), alts = []) {
  const F = [], top = tot.hotspots, sum = (re) => inv.lines.filter((l) => l.stage !== "D" && re.test(l.key)).reduce((s, l) => s + l.kg, 0);
  if (!inv.lines.length) return F;
  const U = inv.unit || unitOf(inv);
  F.push({ id: "total", title: `${kg(tot.total)} pour ${U.one}`, text: `Du berceau à la fin de vie (A1 à C4), hors phase d'utilisation : ${tot.perKwh ? `${kg(tot.perKwh)} par kWh de capacité (${fr(inv.kwh, 3)} kWh), ` : ""}${tot.perKg ? `${kg(tot.perKg)} par kg de ${U.noun} (${fr(inv.kg)} kg)` : ""}. Le module D (${kg(tot.credits)}) est montré à part.`, tags: [], kg: tot.total });
  const red = top.filter((l) => l.light === "red");
  if (top[0]) F.push({ id: "hotspot", title: `Hotspot : ${top[0].item.split(" — ")[0]} — ${pct(top[0].share)} du total`, text: `${red.length > 1 ? `${red.length} hotspots dépassent 20 % : ${red.map((l) => `${l.item.split(" — ")[0]} (${pct(l.share)})`).join(", ")}. ` : ""}Les trois premières lignes font ${pct(top.slice(0, 3).reduce((s, l) => s + l.share, 0))} du total : c'est là que se gagne l'impact.`, tags: top[0].tags || [], kg: top[0].kg, light: top[0].light });
  const cells = sum(/^A1:cell:/); if (cells > 0) { const a = alts.find((x) => x.id === "cells-low-carbon"); F.push({ id: "cells", title: `Les cells : ${pct(cells / tot.total)} de l'empreinte`, text: `Leur fabrication (cathode riche en nickel, électricité de l'usine) domine. ${a ? `Sur un réseau bas carbone, l'empreinte passe de ${kg(tot.total)} à ${kg(a.total)} (${pct(-a.share)} de moins).` : ""} Le design n'y peut rien seul : c'est un choix d'achat — exiger du fabricant sa déclaration d'empreinte carbone.`, tags: ["toxic"], kg: cells }); }
  const cuLines = inv.lines.filter((l) => /^A1:mat:/.test(l.key) && /^CU/.test(l.mat || "")), cu = cuLines.reduce((s, l) => s + l.kg, 0);
  if (cu > 0) { const a = alts.find((x) => x.id === "cu-recycled"); F.push({ id: "copper", title: `Le cuivre des busbars : ${pct(cu / tot.total)}`, text: `${fr(cuLines.reduce((s, l) => s + l.qty, 0))} kg de cuivre, dimensionné pour le courant. ${a ? `Avec du cuivre recyclé : ${kg(-a.delta)} de moins.` : ""} En fin de vie, il se recycle sans perte de qualité.`, tags: ["eco"], kg: cu }); }
  const chips = inv.lines.filter((l) => /^A3p:chips:/.test(l.key)); if (chips.length) { const k = chips.reduce((s, l) => s + l.qty, 0), a = alts.find((x) => x.id === "near-net"); const al = inv.lines.filter((l) => /^A1:mat:/.test(l.key) && /^AL/.test(l.mat || "") && inv.lines.some((c) => c.key === `A3p:chips:${l.ref}`)).reduce((s, l) => s + l.kg, 0), ra = alts.find((x) => x.id === "al-recycled");
    F.push({ id: "chips", title: `${al > 0 ? `L'aluminium usiné dans la masse : ${pct(al / tot.total)} — ` : ""}${fr(k)} kg de copeaux`, text: `Les pièces usinées partent d'un brut bien plus gros qu'elles (buy-to-fly) ; sans brut déclaré, l'outil prend la boîte englobante de la pièce — un exemple, à remplacer par la gamme. ${a ? `Un brut proche de la forme économiserait ${kg(-a.delta)} ; ` : ""}${ra ? `de l'aluminium recyclé, ${kg(-ra.delta)}.` : ""} Les copeaux se recyclent, mais la matière a été produite pour rien.`, tags: ["waste"], kg: chips.reduce((s, l) => s + l.kg, 0) }); }
  const tox = inv.lines.filter((l) => (l.tags || []).includes("toxic") && l.stage !== "D"); if (tox.length) F.push({ id: "toxic", title: `${tox.length} poste${tox.length > 1 ? "s" : ""} nocif${tox.length > 1 ? "s" : ""} ou toxique${tox.length > 1 ? "s" : ""}`, text: tox.map((l) => l.item.split(" — ")[0]).filter((v, i, a) => a.indexOf(v) === i).join(" · ") + ". Chacun dit pourquoi dans l'inventaire (classement CLP / GHS).", tags: ["toxic"], kg: tox.reduce((s, l) => s + l.kg, 0) });
  const enc = alts.find((x) => x.id === "encap-epoxy" || x.id === "encap-silicone"); if (enc) F.push({ id: "encapsulant", title: enc.id === "encap-epoxy" ? "Silicone contre epoxy : l'écart est dans la fin de vie, pas dans le CO2e" : "L'encapsulant choisi gêne la fin de vie", text: `En CO2e, l'écart est de ${kg(enc.delta)} sur le module — négligeable. Ce qui compte : un epoxy durci ne se retire pas (réparation, second use et recyclage des cells plus difficiles) et l'epoxy non durci est un sensitizer ; un silicone se décolle.`, tags: enc.id === "encap-epoxy" ? ["eco"] : ["toxic", "waste"], kg: Math.abs(enc.delta) });
  const qc = alts.find((x) => x.id === "assembly-world"); if (qc) F.push({ id: "quebec", title: "L'assemblage au Québec", text: `L'hydroélectricité rend l'assemblage presque neutre : au mix mondial, il coûterait ${kg(qc.delta)} de plus ${U.per}.`, tags: ["eco"], kg: qc.delta });
  if (tot.bio && tot.bio.any) { const wood = inv.lines.filter((l) => /^A1:mat:/.test(l.key) && Number.isFinite(l.bio)).reduce((x, l) => x + l.kg, 0);
    F.push({ id: "wood", title: `Le bois stocke ${kg(tot.bio.stored).replace(" CO2e", " CO2")}`, text: `Il les a pris à l'air en poussant ; c'est déclaré à part (GWP-biogenic, net ${kg(tot.bio.total)} sur le cycle), jamais soustrait du total. Sa fabrication fossile — récolte, sciage, séchage, pressage — fait ${kg(wood)}, ${pct(wood / tot.total)} du total. Ce qui compte ensuite : le garder en service longtemps, puis le réemployer plutôt que l'enfouir.`, tags: ["eco"], kg: wood }); }
  F.push({ id: "disassembly", title: `${capFirst(U.one)} qui se démonte`, text: `Sans colle structurelle — des liaisons pressées, vissées ou emboîtées —, ${U.one} s'ouvre pour réparer, pour un ${U.battery ? "second use" : "réemploi"} ou pour trier les matières — c'est ce qui rend le module D atteignable.`, tags: ["eco"], kg: 0 });
  if (tot.credits < 0) F.push({ id: "credits", title: `Module D : ${kg(tot.credits)} évités`, text: `${inv.kwh > 0 ? "Le second use et le recyclage évitent" : "Le réemploi, la chaleur récupérée et le recyclage évitent"} ces émissions à un autre système. Selon EN 15804, ils sont déclarés à part et ne se soustraient pas du total.`, tags: ["eco"], kg: tot.credits });
  return F;
}
/** The recommendations, from what saves the most : [{ id, title, text, horizon, kg }] */
export function lcaRecommendations(inv, alts = []) {
  const U = inv.unit || unitOf(inv), R = alts.filter((a) => a.delta < -0.005 && !/^(assembly-world|no-second-life|eol-pyro|encap-epoxy)$/.test(a.id)).map((a) => ({ id: a.id, title: a.title, text: `${a.says} Gain : ${kg(-a.delta)} ${U.per} (${pct(-a.share)}).`, horizon: a.horizon, kg: -a.delta }));
  if (inv.lines.some((l) => /^A3p:zinc:/.test(l.key))) R.push({ id: "trivalent", title: "Zingage de l'acier : passivation trivalente (Cr III) spécifiée sur le dessin", text: "Une passivation au chrome hexavalent (Cr VI) est cancérogène et restreinte (RoHS, REACH annexe XVII) : l'écrire « trivalent » sur le dessin ferme la question.", horizon: "now", kg: 0 });
  if (inv.lines.some((l) => /^A3p:enig:/.test(l.key))) R.push({ id: "enig", title: "Finition des cartes : évaluer OSP ou immersion tin au lieu de l'ENIG", text: "L'ENIG dépose du nickel (sels classés) et de l'or ; une finition OSP ou immersion tin convient à un assemblage SMT sans wire bonding sur carte.", horizon: "now", kg: 0 });
  if (inv.lines.some((l) => /^A1:cell:/.test(l.key))) R.push({ id: "cell-epd", title: "Demander au fabricant de cells sa déclaration d'empreinte carbone", text: "C'est la donnée qui pèse le plus et la moins sûre ici : une valeur du fabricant (EPD, Battery Passport) remplace la valeur de la littérature.", horizon: "now", kg: 0 });
  if (inv.kwh > 0) R.push({ id: "regulation", title: inv.kwh <= 2 ? "Règlement européen des batteries : l'empreinte reste volontaire" : "Règlement européen des batteries : déclarer l'empreinte", text: inv.kwh <= 2 ? `Une batterie de plus de 5 kg qui n'est ni de VÉ, ni LMT (traction d'un véhicule à roues), ni SLI est industrielle (art. 3) ; l'article 7 ne vise que les industrielles de plus de 2 kWh : à ${round(inv.kwh, 2).toLocaleString("fr-CA")} kWh, cette batterie n'y est pas tenue — à confirmer par un juriste. Ce bilan reste la base d'une déclaration volontaire.` : "Au-dessus de 2 kWh, une batterie industrielle déclare son empreinte par kWh livré sur sa vie (art. 7, annexe II) : ajouter le nombre de cycles à ce bilan.", horizon: inv.kwh <= 2 ? "now" : "2-3y", kg: 0 });
  return R;
}
/** What the guide says on the DfE screen. → [{ level, text }] */
export function lcaGuide(project, inv, study = studyOf(project)) {
  const out = [];
  if (!inv.scope.asm) out.push({ level: "todo", text: "Aucun assemblage : l'analyse compte chaque pièce une fois. Montez le produit dans un assemblage." });
  if (inv.missing.length) out.push({ level: "todo", text: `Masse inconnue pour ${inv.missing.length} pièce${inv.missing.length > 1 ? "s" : ""} (${inv.missing.slice(0, 4).join(", ")}${inv.missing.length > 4 ? "…" : ""}) : elles ne sont pas comptées.` });
  const ex = inv.lines.filter((l) => l.sure === false); if (ex.length) out.push({ level: "warn", text: `${ex.length} valeur${ex.length > 1 ? "s" : ""} d'exemple à confirmer (en pointillé) : distances, énergies d'assemblage${inv.pack ? ", wirebonds et encapsulant supposés" : ""}, facteurs proposés.` });
  const ai = inv.lines.filter((l) => l.changed === "ai" && l.sure === false); if (ai.length) out.push({ level: "warn", text: `${ai.length} ligne${ai.length > 1 ? "s" : ""} changée${ai.length > 1 ? "s" : ""} par une IA, pas encore validée${ai.length > 1 ? "s" : ""} par une personne.` });
  if (!study.validated) out.push({ level: "tip", text: "Une personne valide l'analyse : son nom et la date vont sur le rapport." });
  for (const n of inv.notes) out.push({ level: "tip", text: n });
  out.push(...buyGuide(project));
  return out;
}
export { TAGS };
