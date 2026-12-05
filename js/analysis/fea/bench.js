/* DynamiteOrbit.ai — the validation examples of the Simulation (demande de JP, 28 novembre 2026 : « add for each model type a simple FEA
   example that we can run on demand to validate the solver in Orbit and the boundary conditions behavior… and compare results with the
   same mesh size » on another platform). Each example is a small part and its load case, opened in the Simulation like any part : one
   sees its supports, its loads and its mesh, runs it, reads the gap to the expected value — and takes its deck to Ansys, CalculiX or
   Nastran (deck.js), mesh for mesh.
   An expected value is either PRINTED by a published worked example (OpenStax : the same sources as validation_fea.js, read on their
   page) or given by a CLOSED FORM of the textbooks — said as such, with what each formula leaves out. The values of matter are those of
   the example (`material`), not those of the library : a source that says Y = 2.0 × 10¹¹ Pa is replayed with it. Each example says which
   boundary conditions it exercises (`checks`). The part is a simplified model (`study.bench`) : it belongs to no assembly, the Shop files
   it with the simplified models. Pure : no page, no store. */

import { blankCase } from "./case_store.js";

const OX = (book, page, where) => ({ name: `OpenStax, ${book}`, where, url: `https://openstax.org/books/${page}`, read: "read", licence: "CC BY-NC-SA 4.0" });
export const BENCH_GROUPS = [
  { kind: "structure", label: "Structure", icon: "physics", color: "#2563eb", hint: "appuis, forces, pressions — déplacements et contraintes" },
  { kind: "thermal", label: "Thermique", icon: "thermal", color: "#f97316", hint: "températures imposées, sources, convection" },
  { kind: "thermo", label: "Thermo-mécanique", icon: "bolt", color: "#a855f7", hint: "dilatation libre ou empêchée" },
];
const slide = (face, axis) => ({ region: `face:${face}`, dofs: [0, 1, 2].map((d) => d === axis) });      // a face held along one axis only
const force = (face, F, dir) => ({ region: `face:${face}`, mode: "force", F, dir, p: 0.1 });
const STEEL = { name: "Acier (valeurs de l'exemple)", E: 210000, nu: 0.3, k: 50, rho: 7850, alpha: 12e-6, Re: 250 };

const A = Math.sqrt(30), CCX_JP = 0.5806495;
const CCX_FIN = 74.67267, CCX_TM = 0.04156960;      // what CalculiX 2.21 printed on the fin (T at its tip) and on the busbar (U max)
const CCX_FILM = "0,0002 % d'écart : Orbit pose la convection d'une face par quarts sur ses coins, CalculiX l'intègre sur la face (*FILM) — le long d'une ailette, la température varie d'un coin à l'autre";
/* the tip of the fin of a heat sink : T∞ + θb / [cosh mL + (h / m k) sinh mL] — h = 25 W/m²·K, P = 2 (w + t), A = w t, k = 209 W/m·K, L = 40 mm */
function finTip(Tb = 80, Ta = 25, hc = 25) { const P = 2 * (0.05 + 0.002), A = 0.05 * 0.002, m = Math.sqrt(hc * P / (209 * A)), hk = hc / (m * 209); return Ta + (Tb - Ta) / (Math.cosh(m * 0.04) + hk * Math.sinh(m * 0.04)); }
/* the values of a case the formula of an example can follow (JP, 30 novembre 2026, on the busbar heated less than the example : « je ne vois pas
   d'erreur ») — null when the case is not of that form */
const live1 = (list) => { const l = (list || []).filter((x) => x && !x.off); return l.length === 1 ? l[0] : null; };
const tipForce = (c) => { const l = live1(c.loads); return l && l.region === "face:+X" && l.mode === "force" && l.dir === "-Z" ? l.F : null; };
const finCase = (c) => { const t = live1(c.fixedT); return t && t.region === "face:-X" && c.conv && c.conv.on && c.conv.h > 0 ? { Tb: t.T, Ta: c.conv.Tamb, hc: c.conv.h } : null; };
const heatUp = (c) => (c.thermo && c.thermo.uniform ? Math.abs(c.thermo.T - c.thermo.Tref) : null);
const nz = (v, f) => (v === null || v === undefined ? null : f(v));
const AL6061 = { name: "Aluminium 6061-T6 (bibliothèque)", E: 69000, nu: 0.33, k: 167, rho: 2700, alpha: 23.6e-6, Re: 276 }, BEAM = [{ op: "box", id: "beam", name: "Poutre", size: [1000, 100, 100] }];      // A : the OpenStax rod, 0,30 cm² of section, as a square of 5,477 mm ; CCX_JP : what CalculiX 2.21 printed on JP's beam
export const BENCHES = [
  { id: "S-TENSION", ccx: { label: "Déplacement max", unit: "mm", value: 1.795938, read: (r) => r.maxU && r.maxU.value }, kind: "structure", short: "TENSION", title: "Traction — tige d'acier de 2 m qui porte 550 kg", icon: "ruler",
    checks: "Trois appuis de glissement (chaque face −X, −Y, −Z tenue dans son seul axe : la section reste libre de se contracter), une force répartie sur une face ; contrainte et allongement uniformes.",
    source: OX("University Physics, Volume 1", "university-physics-volume-1/pages/12-3-stress-strain-and-elastic-modulus", "§ 12.3, Example 12.8"),
    given: "Tige d'acier de 2,0 m, section 0,30 cm² (ici un carré de 5,477 mm), 550 kg × 9,8 m/s² = 5 390 N, Y = 2,0 × 10¹¹ Pa ; ν n'est pas donné (0,3, sans effet sur ces deux valeurs).",
    material: { ...STEEL, name: "Acier, Y = 200 GPa (la source)", E: 200000 },
    features: [{ op: "box", id: "rod", name: "Tige", size: [2000, A, A] }],
    case: { kind: "structure", h: A, fixed: [slide("-X", 0), slide("-Y", 1), slide("-Z", 2)], loads: [force("+X", 5390, "+X")] },
    expect: [{ key: "sigma", label: "Contrainte de traction", unit: "MPa", value: 180, printed: "1.8 × 10⁸ Pa", tol: 0.03, read: (r) => r.maxVm && r.maxVm.value },
      { key: "dL", label: "Allongement", unit: "mm", value: 1.8, printed: "1.8 mm", tol: 0.03, read: (r) => r.maxU && r.maxU.value },
      { key: "R", label: "Réaction d'appui selon X", unit: "N", value: -5390, closed: "−F (équilibre)", tol: 0.001, read: (r) => r.reaction && r.reaction[0] }] },
  /* the example of the screen in structure (BENCH_SHOWN) — the beam JP knows the answer of (28 novembre 2026 : « pour la poutre encastrée, fait alu 6061-T6,
     100 mm x 100 mm x 1000 mm avec 1000 N en bout, je sais le résultat attendu (0.58 mm en bout de déflection) ») */
  { id: "S-CANTILEVER", ccx: { label: "Déplacement max", unit: "mm", value: CCX_JP, read: (r) => r.maxU && r.maxU.value }, kind: "structure", short: "CANTILEVER", title: "Flexion — poutre console en aluminium, 1000 N en bout", icon: "physics",
    checks: "Un encastrement (face −X), une force en bout (face +X, vers −Z) ; flexion avec dix cubes dans l'épaisseur. Toute plateforme la refait : de la structure seule, sans symétrie.",
    formula: { name: "Poutre d'Euler-Bernoulli, flèche en bout δ = F L³ / (3 E I) ; avec le cisaillement (Timoshenko), + F L / (κ G A), κ = 5/6", where: "Roark's Formulas for Stress and Strain, table 8.1, cas 1a (formule fermée de manuel) ; 0,58 mm, la valeur attendue de JP", leaves: "Euler-Bernoulli ignore le cisaillement : un modèle 3D le contient, et donne un peu plus (0,584 mm avec lui) ; ni l'encastrement réel, ni l'effet de Poisson à l'encastrement." },
    given: "Poutre de 1000 × 100 × 100 mm (L × b × h) en aluminium 6061-T6, E = 69 GPa, ν = 0,33 (valeurs typiques de la bibliothèque) ; 1000 N vers −Z en bout ; I = b h³ / 12 = 8,333 × 10⁶ mm⁴ ; F L³ / 3 E I = 0,5797 mm.",
    lib: "AL6061-T6", material: AL6061, features: BEAM,
    case: { kind: "structure", h: 10, fixed: ["face:-X"], loads: [force("+X", 1000, "-Z")] },
    expect: [{ key: "tip", label: "Flèche en bout", unit: "mm", value: 0.58, printed: "0,58 mm (JP ; F L³ / 3 E I = 0,5797 mm)", tol: 0.02, note: "un modèle 3D compte aussi le cisaillement, que la formule laisse : avec lui, 0,5843 mm", read: (r) => r.maxU && r.maxU.value,
        follows: ["loads"], forCase: (c) => nz(tipForce(c), (F) => F * 1000 ** 3 / (3 * 69000 * 100 ** 4 / 12)), closed: "F L³ / 3 E I" },
      { key: "R", label: "Réaction d'appui selon Z", unit: "N", value: 1000, closed: "F (équilibre)", tol: 0.001, read: (r) => r.reaction && r.reaction[2], follows: ["loads"], forCase: tipForce }] },
  { id: "S-CANTILEVER-STEEL", ccx: { label: "Déplacement max", unit: "mm", value: 0.7579858, read: (r) => r.maxU && r.maxU.value }, kind: "structure", short: "CANTILEVER-STEEL", title: "Flexion — petite poutre console d'acier chargée en bout", icon: "physics",
    checks: "Un encastrement (face −X), une force en bout (face +X, vers −Z) ; flexion avec quatre cubes dans l'épaisseur. Refaite avec un seul cube, elle reste juste grâce aux modes incompatibles — un élément à intégration complète, lui, se raidit (shear locking).",
    formula: { name: "Poutre d'Euler-Bernoulli, flèche en bout δ = F L³ / (3 E I), plus le cisaillement F L / (κ G A), κ = 5/6", where: "Roark's Formulas for Stress and Strain, table 8.1, cas 1a (formule fermée de manuel)", leaves: "Ni l'encastrement réel (la section y reste plane), ni l'effet de Poisson à l'encastrement : un modèle 3D est un peu plus souple, de l'ordre du pour cent." },
    given: "Poutre de 200 × 20 × 10 mm (L × b × h) en acier, E = 210 GPa, ν = 0,3, 100 N vers −Z en bout ; I = b h³ / 12 = 1 666,7 mm⁴.",
    material: STEEL,
    features: [{ op: "box", id: "beam", name: "Poutre", size: [200, 20, 10] }],
    case: { kind: "structure", h: 2.5, fixed: ["face:-X"], loads: [force("+X", 100, "-Z")] },
    expect: [{ key: "tip", label: "Flèche en bout", unit: "mm", value: 100 * 200 ** 3 / (3 * 210000 * (20 * 1000 / 12)) + 100 * 200 / ((5 / 6) * (210000 / 2.6) * 200), closed: "F L³ / 3 E I + F L / κ G A", tol: 0.04, read: (r) => r.maxU && r.maxU.value },
      { key: "R", label: "Réaction d'appui selon Z", unit: "N", value: 100, closed: "F (équilibre)", tol: 0.001, read: (r) => r.reaction && r.reaction[2] }] },
  { id: "S-PLATE-QUARTER", ccx: { label: "Déplacement max", unit: "mm", value: 0.08255026, read: (r) => r.maxU && r.maxU.value }, kind: "structure", short: "PLATE-Q", title: "Plaque carrée encastrée sous pression — un quart, par deux symétries", icon: "section",
    checks: "Deux plans de symétrie à la fois (X et Y au milieu : le quart du produit, S1 et S2 parmi les appuis), quatre chants encastrés dont deux sont portés par leurs jumeaux, une pression sur la face du dessus.",
    formula: { name: "Plaque mince encastrée sous pression uniforme, flèche au centre w = 0,00126 q a⁴ / D, D = E t³ / 12 (1 − ν²)", where: "Timoshenko et Woinowsky-Krieger, Theory of Plates and Shells, table 35 (coefficient pour b / a = 1) — cité de mémoire, à relire", leaves: "La plaque mince (Kirchhoff) ignore le cisaillement dans l'épaisseur : à a / t = 50, un modèle 3D est un peu plus souple." },
    given: "Plaque d'acier de 100 × 100 × 2 mm, E = 210 GPa, ν = 0,3, 0,1 MPa sur la face du dessus, les quatre chants encastrés ; deux cubes dans l'épaisseur, le quart résolu (5 000 cubes au lieu de 20 000).",
    material: STEEL,
    features: [{ op: "box", id: "plate", name: "Plaque", size: [100, 100, 2] }],
    case: { kind: "structure", h: 1, fixed: ["face:-X", "face:+X", "face:-Y", "face:+Y"], loads: [{ region: "face:+Z", mode: "pressure", F: 100, dir: "-Z", p: 0.1 }], cuts: [{ axis: 0, at: 50, keep: 1, bc: "sym" }, { axis: 1, at: 50, keep: 1, bc: "sym" }] },
    expect: [{ key: "w", label: "Flèche au centre", unit: "mm", value: 0.00126 * 0.1 * 100 ** 4 / (210000 * 8 / (12 * (1 - 0.09))), closed: "0,00126 q a⁴ / D", tol: 0.1, read: (r) => r.maxU && r.maxU.value },
      { key: "R", label: "Réaction selon Z, sur le quart", unit: "N", value: 0.1 * 100 * 100 / 4, closed: "q a² / 4 (équilibre du quart)", tol: 0.002, read: (r) => r.reaction && r.reaction[2] }] },
  /* the example of the screen in heat : a fin of a heat sink (JP, 29 novembre 2026 : « des exemples FEA simples de thermique aussi et stress
     thermique… des cas simples de l'industrie plus parlants… je ne t'ai pas demandé de rester sur la poutre ») */
  { id: "T-HEATSINK", ccx: { label: "Température en bout", unit: "°C", value: CCX_FIN, tol: 3e-5, note: CCX_FILM, read: (r) => r.minT && r.minT.value }, kind: "thermal", short: "HEATSINK-FIN", title: "Thermique — ailette d'un dissipateur en aluminium, base à 80 °C, air forcé", icon: "thermal",
    checks: "Une température imposée (la base de l'ailette, face −X), une convection sur toutes les autres faces, bout compris ; deux cubes dans l'épaisseur. Toute plateforme thermique la refait : une température sur une face, un coefficient d'échange sur les autres.",
    formula: { name: "Ailette droite à section constante, bout convectif : θ(L) / θb = 1 / [cosh mL + (h / m k) sinh mL], m = √(h P / k A), θ = T − T∞", where: "Incropera, Fundamentals of Heat and Mass Transfer, § 3.6 (ailette de section uniforme, table 3.4, cas A — formule fermée de manuel, citée de mémoire)", leaves: "L'ailette est à une dimension : le nombre de Biot h (t / 2) / k vaut 0,0001, l'épaisseur est isotherme. Le coefficient h est supposé uniforme sur toute l'ailette ; un vrai flux d'air le fait varier." },
    given: "Une ailette plate d'un dissipateur extrudé : 40 mm de haut (L), 50 mm de long dans le flux d'air, 2 mm d'épaisseur, en aluminium 6063-T5 (k = 209 W/m·K, valeur typique de la bibliothèque). Sa base, sur le module de puissance, à 80 °C ; air forcé à 25 °C, h = 25 W/m²·K sur toutes ses autres faces. m = 11,15 /m, mL = 0,446 : le bout est à 74,72 °C ; l'ailette évacue 5,5 W, efficacité 94 %.",
    lib: "AL6063-T5", material: { name: "Aluminium 6063-T5 (bibliothèque)", E: 69000, nu: 0.33, k: 209, rho: 2700, alpha: 23.4e-6, Re: 145 },
    features: [{ op: "box", id: "fin", name: "Ailette", size: [40, 50, 2] }],
    case: { kind: "thermal", h: 1, power: [], fixedT: [{ region: "face:-X", T: 80 }], conv: { on: true, h: 25, Tamb: 25 } },
    expect: [{ key: "Ttip", label: "Température en bout d'ailette", unit: "°C", value: finTip(), closed: "T∞ + θb / [cosh mL + (h / m k) sinh mL]", tol: 0.005, read: (r) => r.minT && r.minT.value,
        follows: ["fixedT", "conv"], forCase: (c) => nz(finCase(c), (f) => finTip(f.Tb, f.Ta, f.hc)) },
      { key: "Tbase", label: "Température de la base (imposée)", unit: "°C", value: 80, closed: "la condition imposée", tol: 0.0001, read: (r) => r.maxT && r.maxT.value, follows: ["fixedT", "conv"], forCase: (c) => nz(finCase(c), (f) => f.Tb) }] },
  { id: "T-CONDUCTION", ccx: { label: "Température max", unit: "°C", value: 71.37248, read: (r) => r.maxT && r.maxT.value }, kind: "thermal", short: "CONDUCTION", title: "Conduction — barreau chauffé en bout, l'autre bout à 20 °C", icon: "thermal",
    checks: "Une température imposée (face −X), une source de chaleur (face +X), aucune convection : toute la chaleur traverse le barreau.",
    formula: { name: "Loi de Fourier en une dimension, T(+X) = T(−X) + P L / (k A)", where: "Incropera, Fundamentals of Heat and Mass Transfer, chap. 3 (paroi plane, formule fermée)", leaves: "Rien dans ce cas : la conduction y est exactement à une dimension." },
    given: "Barreau de 100 × 10 × 10 mm, k = 200 W/m·K, 10 W sur la face +X, 20 °C sur la face −X : R = L / k A = 50 K/W.",
    material: { name: "Matière de l'exemple, k = 200 W/m·K", E: 70000, nu: 0.33, k: 200, rho: 2700, alpha: 23e-6, Re: null },
    features: [{ op: "box", id: "bar", name: "Barreau", size: [100, 10, 10] }],
    case: { kind: "thermal", h: 2, power: [{ region: "face:+X", P: 10 }], fixedT: [{ region: "face:-X", T: 20 }], conv: { on: false, h: 10, Tamb: 25 } },
    expect: [{ key: "Tmax", label: "Température du bout chauffé", unit: "°C", value: 70, closed: "20 + P L / k A", tol: 0.03, note: "la puissance est partagée à parts égales entre les nœuds de la face : ses coins, qui portent moins de matière, chauffent un peu plus que la moyenne — environ 2 % ici", read: (r) => r.maxT && r.maxT.value },
      { key: "out", label: "Chaleur qui sort", unit: "W", value: 10, closed: "P (bilan)", tol: 0.001, read: (r) => r.balance && r.balance.out }] },
  { id: "T-CONVECTION", ccx: { label: "Température max", unit: "°C", value: 96.47689, read: (r) => r.maxT && r.maxT.value }, kind: "thermal", short: "CONVECTION", title: "Convection — bloc chauffé, refroidi par l'air sur toutes ses faces", icon: "flow",
    checks: "Une source de chaleur (face −Z), une convection sur toutes les faces exposées, aucune température imposée : la convection seule fixe le niveau.",
    formula: { name: "Bilan de Newton, T = T∞ + P / (h A) ; nombre de Biot ≪ 1, le bloc est presque isotherme", where: "Incropera, Fundamentals of Heat and Mass Transfer, chap. 1 et 5 (loi de refroidissement de Newton, capacité globale)", leaves: "Le petit écart de température dans le bloc (Biot ≈ 0,0002)." },
    given: "Bloc de 50 × 50 × 10 mm, k = 200 W/m·K, 5 W sur la face −Z, h = 10 W/m²·K et T∞ = 25 °C sur ses 7 000 mm² de faces.",
    material: { name: "Matière de l'exemple, k = 200 W/m·K", E: 70000, nu: 0.33, k: 200, rho: 2700, alpha: 23e-6, Re: null },
    features: [{ op: "box", id: "block", name: "Bloc", size: [50, 50, 10] }],
    case: { kind: "thermal", h: 2.5, power: [{ region: "face:-Z", P: 5 }], fixedT: [], conv: { on: true, h: 10, Tamb: 25 } },
    expect: [{ key: "Tmax", label: "Température du bloc", unit: "°C", value: 25 + 5 / (10 * 7000e-6), closed: "T∞ + P / h A", tol: 0.01, read: (r) => r.maxT && r.maxT.value },
      { key: "out", label: "Chaleur évacuée par l'air", unit: "W", value: 5, closed: "P (bilan)", tol: 0.001, read: (r) => r.balance && r.balance.out }] },
  /* the example of the screen in thermal stress : a copper busbar held between two terminals (JP, même message) */
  { id: "TM-BUSBAR", ccx: { label: "Déplacement max", unit: "mm", value: CCX_TM, read: (r) => r.maxU && r.maxU.value }, kind: "thermo", short: "BUSBAR", title: "Thermo-mécanique — busbar en cuivre bridé entre deux bornes, chauffé de 60 K", icon: "bolt",
    checks: "Les deux bouts tenus dans l'axe X par les bornes (appuis de glissement : la section reste libre de s'élargir), une face −Y et une face −Z tenues chacune dans leur axe ; une température uniforme et une température de montage. Toute plateforme thermo-mécanique la refait : des appuis « roller / slider » et une charge thermique.",
    formula: { name: "Contrainte thermique d'une barre bridée, σ = −E α ΔT (compression) ; l'effort sur chaque borne F = σ A ; la section s'élargit librement de (1 + ν) α ΔT", where: "OpenStax, University Physics, Volume 2, § 1.3 (contrainte thermique, F / A = Y α ΔT — la page lue de l'exemple des dalles) ; l'élargissement par la loi de Hooke en trois dimensions", leaves: "Des bornes parfaitement rigides : une vraie borne cède un peu, et l'effort baisse d'autant. Rien d'autre : la contrainte est uniforme et la solution exacte est dans l'espace de l'élément." },
    given: "Un busbar de 200 × 30 × 5 mm en cuivre C110 (E = 117 GPa, ν = 0,34, α = 17 µm/m·K, valeurs typiques de la bibliothèque), serré à 25 °C entre deux bornes qui ne bougent pas, à 85 °C en service. σ = 117 000 × 17 × 10⁻⁶ × 60 = 119,3 MPa en compression — sous la limite typique de 250 MPa du demi-dur ; mais chaque borne reçoit σ A = 119,3 × 150 = 17,9 kN, de quoi arracher la borne d'une cellule ou d'un module : d'où les tresses, les lyres et les busbars souples.",
    lib: "CU-C110", material: { name: "Cuivre C110 (bibliothèque)", E: 117000, nu: 0.34, k: 388, rho: 8890, alpha: 17e-6, Re: 250 },
    features: [{ op: "box", id: "bar", name: "Busbar", size: [200, 30, 5] }],
    case: { kind: "thermo", h: 2.5, fixed: [slide("-X", 0), slide("+X", 0), slide("-Y", 1), slide("-Z", 2)], thermo: { uniform: true, T: 85, Tref: 25 } },
    expect: [{ key: "sigma", label: "Contrainte de compression (Von Mises)", unit: "MPa", value: 117000 * 17e-6 * 60, closed: "E α ΔT", tol: 0.005, read: (r) => r.maxVm && r.maxVm.value, follows: ["thermo"], forCase: (c) => nz(heatUp(c), (d) => 117000 * 17e-6 * d) },
      { key: "F", label: "Effort sur chaque borne (selon X)", unit: "N", value: 117000 * 17e-6 * 60 * 150, closed: "E α ΔT A", tol: 0.005, read: (r) => r.reactions && r.reactions[0] && Math.abs(r.reactions[0][0]), follows: ["thermo"], forCase: (c) => nz(heatUp(c), (d) => 117000 * 17e-6 * d * 150) },
      { key: "u", label: "Déplacement max (coin libre, en Y et Z)", unit: "mm", value: 1.34 * 17e-6 * 60 * Math.hypot(30, 5), closed: "(1 + ν) α ΔT √(b² + t²)", tol: 0.005, read: (r) => r.maxU && r.maxU.value, follows: ["thermo"], forCase: (c) => nz(heatUp(c), (d) => 1.34 * 17e-6 * d * Math.hypot(30, 5)) }] },
  { id: "TM-BLOCKED", ccx: { label: "Déplacement max", unit: "mm", value: 0.1344069, read: (r) => r.maxU && r.maxU.value }, kind: "thermo", short: "BLOCKED", title: "Dilatation empêchée — dalles de béton posées sans jeu, de 5 °C à 38 °C", icon: "bolt",
    checks: "Les deux bouts tenus dans l'axe (glissement), deux faces tenues chacune dans leur axe : la dilatation est empêchée selon X seulement ; température uniforme et température de montage.",
    source: OX("University Physics, Volume 2", "university-physics-volume-2/pages/1-3-thermal-expansion", "§ 1.3, Example 1.4"),
    given: "Dalles qui ne peuvent pas se dilater, posées à 5 °C, à 38 °C en été ; Y = 20 × 10⁹ N/m², α = 12 × 10⁻⁶ /°C. Ici un bloc de 1 000 × 200 × 200 mm ; la contrainte ne dépend pas des dimensions (ν n'est pas donné : 0,2).",
    material: { name: "Béton, Y = 20 GPa, α = 12 µm/m·K (la source)", E: 20000, nu: 0.2, k: 1, rho: 2400, alpha: 12e-6, Re: null },
    features: [{ op: "box", id: "slab", name: "Dalle", size: [1000, 200, 200] }],
    case: { kind: "thermo", h: 50, fixed: [slide("-X", 0), slide("+X", 0), slide("-Y", 1), slide("-Z", 2)], thermo: { uniform: true, T: 38, Tref: 5 } },
    expect: [{ key: "sigma", label: "Contrainte de compression", unit: "MPa", value: 7.9, printed: "7.9 × 10⁶ N/m²", tol: 0.02, read: (r) => r.maxVm && r.maxVm.value }] },
  { id: "TM-FREE", ccx: { label: "Déplacement max", unit: "mm", value: 0.2680445, read: (r) => r.maxU && r.maxU.value }, kind: "thermo", short: "FREE", title: "Dilatation libre — bloc chauffé de 100 K, tenu sans être bridé", icon: "thermal",
    checks: "Un appui isostatique : trois faces (−X, −Y, −Z) tenues chacune dans leur seul axe — le bloc ne peut ni glisser ni tourner, et rien ne l'empêche de se dilater ; aucune contrainte ne doit naître.",
    formula: { name: "Dilatation libre, δ = α ΔT L dans chaque direction, σ = 0", where: "Loi de dilatation linéaire (formule fermée de manuel)", leaves: "Rien : la solution exacte est dans l'espace de l'élément." },
    given: "Bloc de 100 × 50 × 20 mm, α = 23,6 µm/m·K, monté à 20 °C, porté à 120 °C ; le coin opposé aux trois faces tenues s'écarte de (0,236 ; 0,118 ; 0,047) mm.",
    material: { name: "Aluminium (valeurs de l'exemple)", E: 69000, nu: 0.33, k: 167, rho: 2700, alpha: 23.6e-6, Re: 276 },
    features: [{ op: "box", id: "block", name: "Bloc", size: [100, 50, 20] }],
    case: { kind: "thermo", h: 5, fixed: [slide("-X", 0), slide("-Y", 1), slide("-Z", 2)], thermo: { uniform: true, T: 120, Tref: 20 } },
    expect: [{ key: "u", label: "Déplacement du coin opposé", unit: "mm", value: 23.6e-6 * 100 * Math.hypot(100, 50, 20), closed: "α ΔT √(Lx² + Ly² + Lz²)", tol: 0.005, read: (r) => r.maxU && r.maxU.value },
      { key: "sigma", label: "Contrainte (aucune)", unit: "MPa", value: 0, closed: "0", abs: 0.05, read: (r) => r.maxVm && r.maxVm.value }] },
];
/** How the examples were replayed in another code : CalculiX 2.21 (C3D8I in structure, C3D8 in heat), the deck of this platform, the same
    mesh — run during the development (tools/fea_ccx_check.mjs) ; `ccx.value` is what CalculiX printed, to 7 significant digits. */
export const BENCH_CCX = { code: "CalculiX 2.21", when: "2026-11-28", how: "le fichier .inp de « Code pour un autre logiciel », lancé par ccx (Ubuntu, paquet calculix-ccx) ; même maillage, nœud pour nœud", tool: "tools/fea_ccx_check.mjs" };
export const benchById = (id) => BENCHES.find((b) => b.id === id) || null;
/** The examples the Simulation offers, one per physics (JP, 28 novembre 2026 : « mettre 1 seul exemple, qu'on loade avec ses conditions FEA, sa
    géométrie 3D et son mesh, faire rouler dans Orbit, puis prendre le code pour une autre plateforme » ; 29 novembre : « des exemples FEA simples
    de thermique aussi et stress thermique… des cas simples de l'industrie plus parlants… c'est un cas simple pour le stress seulement ») : the
    cantilever (structure — Onshape and SolidWorks redo it), the fin of a heat sink (heat), the copper busbar held between two terminals
    (thermal stress) ; no symmetry, so that every platform can redo them. The others stay here : the tests and tools/fea_ccx_check.mjs replay them. */
export const BENCH_SHOWN = { structure: "S-CANTILEVER", thermal: "T-HEATSINK", thermo: "TM-BUSBAR" };
export const BENCH_MAIN = BENCH_SHOWN.structure;
/** The id of the part of an example. */
export const benchPartId = (b) => `MS-BENCH-${b.short}`;
/** The example a part is, or null. */
export const benchOf = (part) => (part && part.study && part.study.bench ? benchById(part.study.bench) : null);
/** The material the Simulation takes for a simplified model that brings its own values (an example), or null : the library's. */
export function studyMaterial(part) {
  const m = part && part.study && part.study.material; if (!m || !(m.E > 0)) return null;
  return { id: "study", name: m.name || "Matière de l'exemple", E: m.E, nu: m.nu, k: m.k, rho: m.rho, Re: m.Re || null, alpha: m.alpha || 0, known: true, own: true };
}

/** An example made into a part and its load case, as putStudy (analysis/physics/to_fea.js) puts them in a project. → { id, part, case } */
export function benchPart(id) {
  const b = benchById(id); if (!b) return null;
  const pid = benchPartId(b), steel = b.material.E > 100000,      /* the grade of the library the part names (its list, its lines) : the example's own, or steel / aluminium by E — the copper busbar was shown « Steel 1018 » (29 novembre 2026) */
    notes = ["Exemple de validation du solveur : il n'entre dans aucun assemblage. Ses valeurs de matière sont celles de l'exemple, pas celles de la bibliothèque."];
  const part = { dw: "part/1", id: pid, name: `Exemple de validation — ${b.title}`, family: "prismatic", process: "cnc_milling", material: b.lib || (steel ? "STEEL-1018" : "AL6061-T6"),
    function: `Exemple de validation de la Simulation : ${b.checks} Ce n'est pas une pièce du produit.`, study: { bench: b.id, material: { ...b.material } }, params: {}, interfaces: [], features: JSON.parse(JSON.stringify(b.features)), notes };
  const c = { ...blankCase(), ...JSON.parse(JSON.stringify(b.case)), cells: blankCase().cells };
  return { id: pid, part, case: { id: pid, name: "Exemple", ...c } };
}

/* ---------- is the case still the example's ? (JP's capture of 29 novembre 2026 : the beam of 1000 mm under the case of the steel beam of
   before, 100 N and a mesh of 14,29 mm — a case kept from an earlier version, or brought back with an older state of the product) ---------- */
const live = (list) => (list || []).filter((x) => x && !x.off);
const pickKeys = (x, keys) => (typeof x === "string" ? x : Object.fromEntries(keys.filter((k) => x[k] !== undefined).map((k) => [k, x[k]])));
const sameList = (a, b, keys) => JSON.stringify(live(a).map((x) => pickKeys(x, keys))) === JSON.stringify(live(b).map((x) => pickKeys(x, keys)));
const fr = (v) => String(Math.round(v * 1000) / 1000).replace(".", ",");
const one = (list) => { const l = live(list); return l.length === 1 ? l[0] : null; };
const KIND_FR = { structure: "structure", thermal: "thermique", thermo: "thermo-mécanique" };
/** What differs between the example and what the screen holds — the part and its case. → [{ level: "case" | "mesh", key, text }] : « case »,
    the result is no longer the example's (its expected value does not hold) ; « mesh », only the size of the cubes changed (the expected value
    holds, CalculiX's is that of the example's mesh). part : the part in the project ; st : the case on the screen. Pure. */
export function benchDrift(b, part, st) {
  const out = [], add = (level, key, text) => out.push({ level, key, text }), c = b.case;
  if (part && JSON.stringify((part.features || []).map(({ off, ...f }) => f)) !== JSON.stringify(b.features)) add("case", "shape", "la géométrie de la pièce n'est plus celle de l'exemple");
  const m = part && part.study && part.study.material; if (!m || ["E", "nu", "k", "alpha"].some((k) => m[k] !== b.material[k])) add("case", "matter", "la matière n'est plus celle de l'exemple");
  if (!st) return out;
  if (st.kind !== c.kind) { add("case", "kind", `physique ${KIND_FR[st.kind] || st.kind} au lieu de ${KIND_FR[c.kind]}`); return out; }
  if (!sameList(st.fixed, c.fixed, ["region", "dofs"])) add("case", "fixed", "les appuis ont changé");
  if (c.kind !== "thermal" && !sameList(st.loads, c.loads, ["region", "mode", "F", "dir"])) { const a = one(st.loads), x = one(c.loads); add("case", "loads", a && x && a.region === x.region && a.dir === x.dir && a.mode === x.mode ? `effort de ${fr(a.F)} N au lieu de ${fr(x.F)} N` : "les efforts ont changé"); }
  if (c.kind === "thermal") {
    if (!sameList(st.power, c.power, ["region", "P"])) add("case", "power", "les sources de chaleur ont changé");
    if (!sameList(st.fixedT, c.fixedT, ["region", "T"])) { const a = one(st.fixedT), x = one(c.fixedT); add("case", "fixedT", a && x && a.region === x.region ? `température imposée de ${fr(a.T)} °C au lieu de ${fr(x.T)} °C` : "les températures imposées ont changé"); }
    const v = st.conv || {}, w = c.conv; if (!!v.on !== !!w.on || (w.on && (v.h !== w.h || v.Tamb !== w.Tamb))) add("case", "conv", w.on ? `convection ${v.on ? `h = ${fr(v.h)} W/m²·K, T∞ = ${fr(v.Tamb)} °C` : "à Off"} au lieu de h = ${fr(w.h)} W/m²·K, T∞ = ${fr(w.Tamb)} °C` : "une convection a été ajoutée");
  }
  if (c.kind === "thermo") { const v = st.thermo || {}, w = c.thermo; if (v.uniform !== w.uniform || v.T !== w.T || v.Tref !== w.Tref) add("case", "thermo", v.uniform ? `pièce à ${fr(v.T)} °C montée à ${fr(v.Tref)} °C au lieu de ${fr(w.T)} °C montée à ${fr(w.Tref)} °C` : "la charge thermique n'est plus uniforme"); }
  if (live(st.cuts).length !== live(c.cuts).length || !sameList(st.cuts, c.cuts, ["axis", "at", "keep", "bc"])) add("case", "cuts", "des plans de coupe ou de symétrie ont changé");
  if (live(st.zones).length) add("case", "zones", "une zone de raffinement est à On : le maillage n'est plus uniforme");
  if (Number(st.h) !== c.h) add("mesh", "h", `maillage ${Number(st.h) > 0 ? `de h = ${fr(st.h)} mm` : "automatique"} au lieu de h = ${fr(c.h)} mm — la valeur de CalculiX est celle de h = ${fr(c.h)} mm`);
  return out;
}

/** What a run of the example gives against what is expected : [{ key, label, unit, expected, obtained, gap, ok, printed, closed, tol, abs,
    comparable, adjusted }]. result : the result of the worker (maxU, maxVm, reaction ; maxT, balance). c, drift : the case on the screen and
    what differs from the example (benchDrift) — when the case changed only where the formula of an expectation can follow (`follows`), the
    expected value is that formula with the values of the case (`adjusted`) ; otherwise the row is not comparable. */
export function benchRows(b, result, c = null, drift = null) {
  const changed = (drift || []).filter((d) => d.level === "case").map((d) => d.key);
  return (b ? b.expect : []).map((x) => {
    const follow = changed.length && x.forCase && changed.every((k) => (x.follows || []).includes(k)) ? x.forCase(c || {}) : null, adjusted = Number.isFinite(follow), comparable = !changed.length || adjusted, want = adjusted ? follow : x.value;
    const got = result ? x.read(result) : null, has = Number.isFinite(got) && comparable, gap = has && want !== 0 ? (got - want) / Math.abs(want) : null;
    const ok = has && (x.abs !== undefined ? Math.abs(got - want) <= x.abs : Math.abs(gap) <= x.tol);
    return { key: x.key, label: x.label, unit: x.unit, expected: want, obtained: Number.isFinite(got) ? got : null, gap, ok, printed: adjusted ? null : x.printed || null, closed: x.closed || null, tol: x.tol ?? null, abs: x.abs ?? null, note: adjusted ? null : x.note || null, comparable, adjusted };
  });
}
/** The word of an example : « publié » (a printed worked example) or « formule » (a closed form). */
export const benchBasis = (b) => (b.source ? "Exemple publié" : "Formule fermée");
