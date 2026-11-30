/* DynamiteOrbit.ai — the Rover, VERSION 2 : its mechanics aligned on its interface board RVR-PCBA (v0.287.0 — JP, 30 novembre 2026, par
   menu : « Variante, rien de perdu » ; « Tout, en une version »). Nothing of the first version is lost : it stays, exactly as it was, under
   « Origine » — the variants of the platform (CLAUDE.md « On / Off et copies »), never a renamed copy. What v2 changes, and only that :
     the tray          « Plateau v2 — RVR-PCBA » : the six modules, the ultrasonic and time-of-flight sensors and the lid LED at Off ; the board
                       (its mechanical twin) on four standoffs ABOVE the Raspberry Pi — stacked, in the enclosure —, an infrared distance
                       sensor low under the front edge of the plate (its axis about 65 mm above the ground) ;
     the enclosure v2  160 × 100 × 50 mm : the e-stop moved forward (its body clear of the board), three cable glands instead of the open
                       notch (IPX4), two light pipes over the board's LEDs, a vent over its buzzer, an access to its SWD connector ;
     the plate v2      the enclosure's screws 17 mm and more from the chassis posts (the first version had them 2,2 mm apart), the seats of
                       the board, the Pi and the infrared sensor, the cable slot moved behind the enclosure ;
     the rolling chassis v2 : the front cross-member and the bumper raised (35 mm above the ground : a 3 cm step), a magnetic A/B/Z encoder
                       on the Hall boss, a multipole ring on the shaft collar, the shunt of the current on the floor.
   One click on a variant of the general assembly brings the whole version (core/variant_bring.js). Its HISTORY says it too : a point of the
   first version on MAIN, then the branch « Rover v2 — RVR-PCBA » — dated by hand and signed, as every point of a demonstration (CLAUDE.md
   « La démonstration a avancé »). Pure. */

import { bringAsmVariant } from "../core/variant_bring.js";
import { addPoint } from "../core/history.js";
import { startBranch } from "../core/history_branches.js";
import { release } from "../core/plm.js";
import { decide } from "../core/plm_review.js";

const box = (size, at, extra = {}) => ({ op: "box", size, at, ...extra });
const cyl = (d, h, at, axis = "Z", extra = {}) => ({ op: "cylinder", d, h, at, axis, ...extra });
const part = (id, name, fn, material, o = {}) => ({ dw: "part/1", id, name, function: fn, family: "purchased", process: "purchased", material, ...o });
const bolt = (id, name, key, partner, side, face, at, screw, pattern, o = {}) => ({ id, type: "bolt_pattern", name, key, partner, side, face, at, params: { screw, pattern }, ...o });
const planar = (id, name, key, partner, side, face, at, w, h, o = {}) => ({ id, type: "planar", name, key, partner, side, face, at, params: { w, h }, ...o });
const cut = (id, name, key, partner, face, at, params, o = {}) => ({ id, type: "cutout", name, key, partner, side: "A", face, at, params, opts: { depth: 4.5 }, ...o });
const ONE = { type: "single" }, PTS = { type: "points", pts: [[-46, -32], [46, -32], [-46, 32], [46, 32]] };      // the four holes of RVR-PCBA, around its centre
export const V2 = "Plateau v2 — RVR-PCBA", ROLL_V2 = "Châssis roulant v2", ROVER_V2 = "Rover v2 — RVR-PCBA", ORIGIN = "Origine";

/* ---------- the new parts ---------- */
const POSTS = part("RVR-1230-26", "Entretoises de la carte RVR-PCBA (4 × M3 × 26 mm)", "Portent la carte d'interface au-dessus du Raspberry Pi, dans le boîtier.", "BRASS-360", { elec: { kind: "conductor", net: "GND" }, look: { color: "#c9a94f" },
  interfaces: [bolt("IF1", "Pieds des entretoises", "rover_pcba_posts", "Plaque porte-modules", "A", "-Z", [0, 0], "M3", PTS, { level: 0, opts: { thread: "tapped", depth: 6 } }),
    bolt("IF2", "Têtes des entretoises", "pcb_rvr-pcba", "Carte d'interface du Rover", "B", "+Z", [0, 0], "M3", PTS, { level: 26, opts: { thread: "tapped", depth: 6 } })],
  features: [...PTS.pts.map(([x, y], k) => cyl(6, 26, [x, y, 0], "Z", { id: `e${k + 1}`, name: "Entretoise" })), { op: "interfaces" }],
  notes: ["Entretoises femelle-femelle M3 en laiton, du commerce : quatre par robot, une référence de quantité 4.", "26 mm : la carte passe 3,4 mm au-dessus des prises USB du Raspberry Pi."] });
const IR = part("RVR-3110-01", "Capteur de distance infrarouge 10 à 80 cm, sortie analogique", "Mesure la distance de l'obstacle devant, à environ 65 mm du sol : il voit un obstacle de 10 cm. Lu par la carte RVR-PCBA (J7, AIN2).", "GENERIC-COMPONENT", { elec: { kind: "insulator" }, look: { color: "#2a2d33" },
  bodies: { equerre: { material: "STEEL-1018", kind: "conductor", label: "Équerre" }, optique: { material: "PC", kind: "insulator", label: "Optiques", color: "#111316" } },
  interfaces: [bolt("IF1", "Dessus de l'équerre", "rover_ir", "Plaque porte-modules", "A", "+Z", [-5, 0], "M3", ONE, { level: 0, body: "equerre", opts: { head: "none", depth: 1.5 } })],
  features: [box([10, 20, 1.5], [-9, -10, -1.5], { id: "pied", name: "Pied", body: "equerre" }), box([1.5, 20, 22], [0, -10, -22], { id: "montant", name: "Montant", body: "equerre" }),
    box([13.5, 29.5, 13], [1.5, -14.75, -20], { id: "corps", name: "Corps" }), box([1, 8, 6], [15, -11, -17], { id: "emetteur", name: "Émetteur", body: "optique" }), box([1, 8, 6], [15, 3, -17], { id: "recepteur", name: "Récepteur", body: "optique" }), { op: "interfaces" }],
  notes: ["Un capteur infrarouge à triangulation de cette classe (10 à 80 cm, sortie analogique) : enveloppe indicative, la fiche du modèle choisi fait foi.", "Bas sous le bord avant de la plaque : son axe passe au-dessus du pare-chocs relevé."] });
const ENC = part("RVR-3145-01", "Codeur magnétique incrémental A/B/Z sur support", "Lit l'anneau multipôle du collier de l'arbre : deux voies en quadrature et un index — la vitesse et le sens des roues. Lu par la carte RVR-PCBA (J6, ENC_RAW_A/B/Z).", "ABS", { elec: { kind: "insulator" }, look: { color: "#e8554b" },
  bodies: { capteur: { material: "FR4", kind: "insulator", label: "Carte du codeur", color: "#2f7d4f" } },
  interfaces: [bolt("IF1", "Pied du support", "rover_hall", "Châssis", "A", "-Z", [0, 0], "M3", ONE, { level: 0, opts: { head: "none", depth: 3 } })],
  stock: { form: "print" },
  features: [box([14, 10, 3], [-7, -5, 0], { id: "pied", name: "Pied" }), box([14, 3, 18], [-7, -8, 0], { id: "montant", name: "Montant" }), box([14, 12.5, 3], [-7, -17.5, 15], { id: "bras", name: "Bras" }),
    box([12, 10, 1.6], [-6, -17, 13.4], { id: "capteur", name: "Carte du codeur", body: "capteur" }), { op: "interfaces" }],
  notes: ["Le support est celui du capteur à effet Hall de l'Origine ; la carte du codeur, un module du commerce : enveloppe indicative."] });
const RING = part("RVR-3146-01", "Anneau magnétique multipôle", "Tourne avec l'arbre de transmission ; ses pôles font les impulsions du codeur.", "STEEL-1018", { elec: { kind: "conductor" }, look: { color: "#8a8f96" },
  interfaces: [planar("IF1", "Face collée", "rover_magnet", "Châssis", "A", "-Z", [0, 0], 6, 6, { level: 0 })],
  features: [cyl(6, 3, [0, 0, 0], "Z", { id: "anneau", name: "Anneau" }), { op: "interfaces" }], notes: ["Ferrite liée dans la réalité ; acier pris ici pour la masse. Collé sur le méplat du collier, à la place de l'aimant de l'Origine."] });
const SHUNT = part("RVR-5095-01", "Shunt de mesure du courant 2,2 mΩ", "Mesure le courant de la batterie dans le fil négatif : ses deux fils Kelvin vont à la carte RVR-PCBA (J5, SHUNT_P / SHUNT_N).", "CU-C110", { elec: { kind: "conductor" }, look: { color: "#b87333" },      // at the battery's negative, 0 V : nothing to keep apart from it at 7,4 V in the rolling chassis — no net, no isolation pair
  interfaces: [planar("IF1", "Dessous du shunt", "rover_shunt", "Châssis", "A", "-Z", [0, 0], 20, 6, { level: 0 })],
  features: [box([20, 6, 1.5], [-10, -3, 0], { id: "barre", name: "Barre" }), box([4, 6, 3], [-10, -3, 1.5], { id: "cosse1", name: "Cosse" }), box([4, 6, 3], [6, -3, 1.5], { id: "cosse2", name: "Cosse" }), { op: "interfaces" }],
  notes: ["Valeur et puissance à choisir avec le courant de l'ESC (la carte est dimensionnée pour 25 A) ; collé sur le plancher, dans le faisceau de la batterie."] });
const GLAND = part("RVR-2212-01", "Presse-étoupe M12 IP68 (câble de 3 à 6,5 mm)", "Fait sortir un faisceau du boîtier sans laisser entrer l'eau.", "PA66-GF30", { elec: { kind: "insulator" }, look: { color: "#2b2b2e" },
  interfaces: [{ id: "IF1", type: "cutout", name: "Appui de l'écrou", key: "rover_gland", partner: "Boîtier électronique", side: "B", face: "-Z", at: [0, 0], level: 0, params: { shape: "round", d: 12.5 } }],
  features: [cyl(11.8, 8, [0, 0, -8], "Z", { id: "filet", name: "Filetage" }), cyl(15, 8, [0, 0, 0], "Z", { id: "chapeau", name: "Chapeau" }), { op: "interfaces" }], notes: ["Trois par robot : deux à l'arrière (batterie, shunt, ESC, servo, relais), un à l'avant (codeur, capteur, pare-chocs)."] });
const PIPE = part("RVR-2213-01", "Guide de lumière Ø3", "Amène la lumière d'une DEL de la carte jusqu'au couvercle.", "PC", { elec: { kind: "insulator" }, look: { color: "#d8f3ff", opacity: 0.6 },
  interfaces: [{ id: "IF1", type: "cutout", name: "Appui de la collerette", key: "rover_pipe", partner: "Boîtier électronique", side: "B", face: "-Z", at: [0, 0], level: 0, params: { shape: "round", d: 3.2 } }],
  features: [cyl(2.9, 21, [0, 0, -21], "Z", { id: "tige", name: "Tige" }), cyl(5, 1, [0, 0, 0], "Z", { id: "collerette", name: "Collerette" }), { op: "interfaces" }], notes: ["Deux par robot : au-dessus de la DEL verte (prêt) et de la DEL rouge (défaut) de la carte."] });
const PLUG = part("RVR-2214-01", "Bouchon d'accès au connecteur SWD", "Ferme l'ouverture qui donne accès au connecteur de programmation de la carte.", "SILICONE", { elec: { kind: "insulator" }, look: { color: "#30343a" },
  interfaces: [{ id: "IF1", type: "cutout", name: "Appui du bouchon", key: "rover_swd", partner: "Boîtier électronique", side: "B", face: "-Z", at: [0, 0], level: 0, params: { shape: "rect", w: 16, h: 10 } }],
  features: [box([15.6, 9.6, 4], [-7.8, -4.8, -4], { id: "corps", name: "Corps" }), box([20, 14, 1], [-10, -7, 0], { id: "levre", name: "Lèvre" }), { op: "interfaces" }], notes: ["On le retire pour brancher la sonde de programmation sur J12, sans ouvrir le boîtier."] });
export const ROVER_V2_PARTS = [POSTS, IR, ENC, RING, SHUNT, GLAND, PIPE, PLUG];

/* ---------- what a part of the first version gains in v2 : features and interfaces, at Off in its « Origine » ---------- */
const add = (s, { params, features = [], interfaces = [], originOff = [], v2Off = [], originIfOff = [], v2IfOff = [] }) => {
  const at = s.features.findIndex((f) => f.op === "interfaces"); s.features.splice(at < 0 ? s.features.length : at, 0, ...features); s.interfaces.push(...interfaces);
  const val = (k) => (s.params[k] && typeof s.params[k] === "object" ? s.params[k].value : s.params[k]), origin = Object.fromEntries(Object.keys(s.params || {}).map((k) => [k, val(k)]));
  s.variants = [{ name: ORIGIN, off: [...originOff], params: origin, ...(originIfOff.length ? { ifOff: originIfOff } : {}) }, { name: "v2 — RVR-PCBA", off: [...v2Off], params: { ...origin, ...params }, ...(v2IfOff.length ? { ifOff: v2IfOff } : {}) }];
  for (const [k, v] of Object.entries(params)) s.params[k] = { ...s.params[k], value: v };      // the part is IN v2 now ; « Origine » brings it back as it was
  for (const f of s.features) if (v2Off.includes(f.id)) f.suppressed = true;
  for (const i of s.interfaces) if (v2IfOff.includes(i.id)) i.suppressed = true;
  s.variantOn = "v2 — RVR-PCBA";
};
const vent = [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]].map(([dx, dy], k) => cyl(2, 5, [77.25 + dx, 57.75 + dy, "H-4.5"], "Z", { id: `event${k + 1}`, name: "Évent du buzzer", mode: "cut" }));
export function roverV2(project) {
  const P = (id) => project.parts.find((p) => p.id === id);
  /* the enclosure v2 : the board inside starts at (10, 14) from its rear right corner — its LEDs D4 (51,25 ; 28), D5 (56,25 ; 28), its buzzer BZ1 (67,25 ; 43,75), its SWD J12 (77,25 ; 27) */
  add(P("RVR-2210-01"), { params: { L: 160, W: 100, H: 50, ESX: 136 }, features: vent, originOff: vent.map((f) => f.id), v2Off: ["encoche"], interfaces: [
    cut("IF5", "Presse-étoupe arrière, côté droit", "rover_gland", "Presse-étoupe", "-X", [34, 14], { shape: "round", d: 12.5 }), cut("IF6", "Presse-étoupe arrière, côté gauche", "rover_gland", "Presse-étoupe", "-X", [66, 14], { shape: "round", d: 12.5 }),
    cut("IF7", "Presse-étoupe avant", "rover_gland", "Presse-étoupe", "+X", [70, 14], { shape: "round", d: 12.5 }),
    cut("IF8", "Guide de lumière — DEL verte (prêt)", "rover_pipe", "Guide de lumière", "+Z", [61.25, 42], { shape: "round", d: 3.2 }), cut("IF9", "Guide de lumière — DEL rouge (défaut)", "rover_pipe", "Guide de lumière", "+Z", [66.25, 42], { shape: "round", d: 3.2 }),
    cut("IF10", "Accès au connecteur SWD", "rover_swd", "Bouchon d'accès SWD", "+Z", [87.25, 41], { shape: "rect", w: 16, h: 10 })],
    originIfOff: ["IF5", "IF6", "IF7", "IF8", "IF9", "IF10"], v2IfOff: ["IF4"] });
  add(P("RVR-2211-01"), { params: { L: 160, W: 100 } });
  /* the plate v2 : the enclosure 23 mm further forward, the board, the Pi and the infrared sensor seated, the slot behind the enclosure */
  add(P("RVR-2200-04"), { params: { E2X: 104, E2W: 144, E2H: 84 }, features: [{ op: "pocket", id: "passe_cables_v2", name: "Passage des câbles, derrière le boîtier", face: "+Z", slot: [12, 40, 12, 80, 8], depth: "through" }],
    originOff: ["passe_cables_v2"], v2Off: ["passe_cables"], interfaces: [
      bolt("IF14", "Emplacement — entretoises de RVR-PCBA", "rover_pcba_posts", "Entretoises de la carte", "B", "+Z", [84, 60], "M3", PTS, { opts: { thread: "clearance" } }),
      bolt("IF15", "Emplacement — Raspberry Pi 4, sous la carte", "rover_pi", "Raspberry Pi 4 modèle B 2 Go", "B", "+Z", [76, 60], "M2.5", { type: "rect", nx: 2, ny: 2, dx: 58, dy: 49 }, { opts: { thread: "clearance" } }),
      bolt("IF16", "Capteur infrarouge, sous le bord avant", "rover_ir", "Capteur de distance infrarouge", "B", "-Z", [195, 60], "M3", ONE, { opts: { thread: "clearance" } })],
    originIfOff: ["IF14", "IF15", "IF16"], v2IfOff: ["IF3", "IF4", "IF5", "IF6", "IF7", "IF8", "IF9", "IF10", "IF11", "IF12", "IF13"] });
  /* the rolling chassis v2 : the cross-member and the bumper raised for a 3 cm step, the shunt's seat */
  add(P("RVR-1010-01"), { params: { TZ: 10, BPZ: 20 }, interfaces: [planar("IF15", "Appui du shunt", "rover_shunt", "Shunt", "B", "+Z", [96, 88], 20, 6, { level: 3 })], originIfOff: ["IF15"] });
  project.parts.push(...ROVER_V2_PARTS);
  /* the assemblies : the new instances, at Off in « Origine » ; the old ones at Off in v2 */
  const A = (id) => project.assemblies.find((a) => a.id === id), mate = (asm, a, ai, b, bi) => asm.mates.push({ id: `M${asm.mates.length + 1}`, a: { inst: a, iface: ai }, b: { inst: b, iface: bi }, linked: true, by: "key" });
  const tray = A("RVR-ELEC-ASM"), roll = A("RVR-ROLL-ASM"), top = A("RVR-ASM"), boardPart = project.boards[0].part;
  const T_NEW = [["entretoises", POSTS.id, "IF1", "plaque", "IF14"], ["carte", boardPart, "IF1", "entretoises", "IF2"], ["pi_v2", "RVR-5050-01", "IF1", "plaque", "IF15"], ["ir", IR.id, "IF1", "plaque", "IF16"],
    ["pe_arriere_d", GLAND.id, "IF1", "boitier", "IF5"], ["pe_arriere_g", GLAND.id, "IF1", "boitier", "IF6"], ["pe_avant", GLAND.id, "IF1", "boitier", "IF7"],
    ["guide_vert", PIPE.id, "IF1", "boitier", "IF8"], ["guide_rouge", PIPE.id, "IF1", "boitier", "IF9"], ["bouchon_swd", PLUG.id, "IF1", "boitier", "IF10"]];
  const T_OLD = ["pi", "pwm", "imu", "diviseurs", "convertisseur", "moniteur", "coupure", "us_centre", "us_gauche", "us_droite", "tof", "del"];
  const R_NEW = [["codeur", ENC.id, "IF1", "chassis", "IF11"], ["anneau", RING.id, "IF1", "chassis", "IF12"], ["shunt", SHUNT.id, "IF1", "chassis", "IF15"]], R_OLD = ["support_hall", "aimant"];
  for (const [asm, list, old, name, parts] of [[tray, T_NEW, T_OLD, V2, { "RVR-2200-04": "v2 — RVR-PCBA", "RVR-2210-01": "v2 — RVR-PCBA", "RVR-2211-01": "v2 — RVR-PCBA" }], [roll, R_NEW, R_OLD, ROLL_V2, { "RVR-1010-01": "v2 — RVR-PCBA" }]]) {
    for (const [id, pid, mine, to, theirs] of list) { asm.instances.push({ id, part: pid }); mate(asm, id, mine, to, theirs); asm.plan.order.push(id); }
    for (const i of asm.instances) if (old.includes(i.id)) i.off = true;
    const originParts = Object.fromEntries(Object.keys(parts).map((k) => [k, ORIGIN]));
    asm.variants = [{ name: ORIGIN, off: list.map(([id]) => id), parts: originParts }, { name, off: [...old], parts }]; asm.variantOn = name;
  }
  top.variants = [{ name: ORIGIN, off: [], asms: { "RVR-ELEC-ASM": ORIGIN, "RVR-ROLL-ASM": ORIGIN } }, { name: ROVER_V2, off: [], asms: { "RVR-ELEC-ASM": V2, "RVR-ROLL-ASM": ROLL_V2 } }]; top.variantOn = ROVER_V2;
  return project;
}

/** The history of the demonstration : the first version on MAIN, then v2 on its branch ; the project ends in v2. → the project */
/* the first version of the plate (rev. A) and of the enclosure (rev. B), frozen by the team and released by someone else (core/plm.js,
   core/plm_review.js) — roles, not names ; what the audit found goes to the open points, which come back at the next review */
export const ROVER_AUTHOR = "Équipe du Rover (exemple)", ROVER_APPROVER = "Responsable du cours (exemple)";
const FROZEN = [["RVR-2200-04", "2026-11-23T14:00:00.000Z", ["Les vis du boîtier tombent à 2,2 mm des colonnettes : à écarter (plaque v2).", "La fente des câbles se fait au laser, dans le contour."]],
  ["RVR-2210-01", "2026-11-23T14:05:00.000Z", ["RVR-PCBA n'y entre pas à côté du Raspberry Pi : les empiler (boîtier v2).", "Une seule sortie de câbles, sans presse-étoupe : IPX4 non tenu."]]];
function freezeFirst(project) {
  for (const [id, at, open] of FROZEN) { const r = release(project, `part:${id}`, { date: new Date(at), by: ROVER_AUTHOR });
    decide(project, r.release.id, { by: ROVER_APPROVER, decision: "released", why: "Première version du Rover : elle se monte, se construit et roule ; ce qui reste est dit dans les points ouverts.", open, ticks: { need: true, drawing: true, make: true }, date: new Date(Date.parse(at) + 40 * 60000) }); }
}

export function roverHistory(project) {
  bringAsmVariant(project, "RVR-ASM", ORIGIN);
  freezeFirst(project);
  addPoint(project, { kind: "manual", label: "Rover — première version : le Raspberry Pi et six modules", note: "Le Rover tel que la visite de DynamiteAgile le décrit : six modules sur la plaque et dessous, trois capteurs à ultrasons, un capteur à temps de vol, un capteur à effet Hall.", when: "2026-11-23T15:00:00.000Z", by: "DynamiteOrbit.ai" });
  bringAsmVariant(project, "RVR-ASM", ROVER_V2);
  const p = startBranch(project, "Rover v2 — RVR-PCBA", { when: "2026-11-30T18:00:00.000Z", by: "DynamiteOrbit.ai" });
  if (p) p.note = "La mécanique alignée sur la carte RVR-PCBA (JP, 30 novembre 2026, par menu : « Variante, rien de perdu ») : la carte au-dessus du Raspberry Pi dans le boîtier v2, trois presse-étoupe, deux guides de lumière, le capteur infrarouge bas, le codeur A/B/Z, le pare-chocs relevé pour une marche de 3 cm. La première version reste, sous « Origine ».";
  return project;
}
