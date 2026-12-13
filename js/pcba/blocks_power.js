/* DynamiteOrbit.ai — PCBA: function blocks that bring power in, protect it, convert it and switch it. Each template
   sizes its own parts the way a designer does it by hand, and says so in `calc`. Typical values : the data sheet of
   the chosen references prevails. */

import { builder, P, eSeries, fr, ohm, farad, henry } from "./blocks_util.js";
import { railName } from "./netnames.js";

const up = (list, v) => list.find((x) => x >= v) || list[list.length - 1];
const pw = (v, i) => ({ class: Math.abs(v) >= 60 ? "hv" : "power", voltage: v, current: i });
const GND = { class: "ground" };

const conn_power = { id: "conn_power", name: "Bornier d'alimentation", category: "Raccorder", function: "Recevoir l'alimentation {v} V, {i} A", desc: "Bornier à vis au bord de la carte.",
  params: { v: P("Tension", "V", 24, 3, 100), i: P("Courant", "A", 5, 0.1, 16) },
  build(p) {
    const b = builder(), big = p.i > 8;
    b.part("J", big ? "J-TB-2-5.08" : "J-TB-2-3.5", `${fr(p.v)} V`, "Entrée d'alimentation", { edge: true });
    b.net("VIN", ["J.1"], pw(p.v, p.i)).net("GND", ["J.2"], { ...GND, current: p.i });
    b.port("VIN", "VIN", "power_out", `${railName(p.v)}_IN`).port("GND", "GND", "gnd", "GND");
    b.calc("Courant par contact", p.i, "A", `${fr(p.i)} A demandés pour ${big ? 16 : 8} A admissibles par contact (pas ${big ? "5,08" : "3,5"} mm).`);
    b.note("Bornier au bord de la carte, vis accessibles ; repérer + et − en sérigraphie.");
    return b.out();
  } };

const input_protection = { id: "input_protection", name: "Protection d'entrée", category: "Protéger", function: "Protéger l'entrée {v} V contre l'inversion, la surtension et le court-circuit", desc: "Fusible, MOSFET P contre l'inversion de polarité, diode TVS, réservoir.",
  params: { v: P("Tension", "V", 24, 5, 60), i: P("Courant", "A", 3, 0.1, 15), surge: P("Surtension longue à tenir (0 = aucune)", "V", 0, 0, 60), vmax: P("Tension que l'aval tient (0 = non dit)", "V", 0, 0, 100) },
  build(p) {
    /* surge : a long overvoltage the input must stand without clamping — on a 12 V vehicle network, the jump start at 24 V (ISO 16750-2, an
       industry usage : the standard is not read). The TVS stands off above it, the gate of the PMOS is clamped, the reservoir holds it (a PCBA
       review, 28 novembre 2026 : a 15 V TVS on the 12 V would clamp a jump start) */
    const b = builder(), fuse = up([0.5, 1, 1.5, 2, 3, 4, 5, 7, 10, 15, 20], 1.5 * p.i), small = p.i <= 2.5 && p.v <= 24, rds = small ? 0.06 : 0.04, vmax = Math.max(p.v, +p.surge || 0);
    /* vmax : what the parts downstream stand (a regulator of 60 V) — the TVS stands off just above the input (× 1,05) so that its clamping, about
       1,62 × its standoff for a usual 600 W SMB, stays under it (a PCBA review, 28 novembre 2026 : a 48 V TVS clamped near 77 V over a 60 V regulator) */
    const tvs = up([5, 12, 15, 18, 24, 28, 33, 36, 48, 58, 64, 70], Math.max((+p.vmax ? 1.05 : 1.15) * p.v, +p.surge || 0)), cv = up([16, 25, 35, 50, 63, 100], 1.5 * vmax), zener = vmax > 15;
    b.part("F", "F-1206", `${fr(fuse)} A rapide`, "Coupe en cas de court-circuit").part("Q", small ? "Q-PMOS-SOT23" : "Q-PMOS-DPAK", "", "Bloque si la polarité est inversée", { near: "F" });
    b.part("RG", "R-0603", "100 kΩ", "Tire la grille à la masse", { near: "Q" });
    if (zener) b.part("DZ", "D-ZEN-SOD123", "12 V", "Limite la tension grille-source", { near: "Q" });
    b.part("TVS", "D-TVS-SMB", `${fr(tvs)} V`, "Écrête les surtensions").part("CB", cv > 63 ? "CE-D10" : "CE-D8", `100 µF ${cv} V`, "Réservoir d'entrée").part("C", "C-1206", "1 µF 100 V", "Découplage haute fréquence", { near: "CB" });
    b.net("IN", ["F.1"], pw(p.v, p.i)).net("FUSED", ["F.2", "Q.D"], pw(p.v, p.i)).net("OUT", ["Q.S", "TVS.K", "CB.+", "C.1", ...(zener ? ["DZ.K"] : [])], pw(p.v, p.i));
    b.net("GATE", ["Q.G", "RG.1", ...(zener ? ["DZ.A"] : [])], { voltage: p.v }).net("GND", ["RG.2", "TVS.A", "CB.-", "C.2"], { ...GND, current: p.i });
    b.port("IN", "IN", "power_in", `${railName(p.v)}_IN`).port("OUT", "OUT", "power_out", railName(p.v)).port("GND", "GND", "gnd", "GND");
    b.calc("Calibre du fusible", fuse, "A", `1,5 × ${fr(p.i)} A = ${fr(1.5 * p.i)} A → calibre normalisé ${fr(fuse)} A.`);
    b.calc("Tension de veille de la TVS", tvs, "V", +p.surge ? `≥ la surtension longue à tenir, ${fr(+p.surge)} V (démarrage par batterie de secours d'un réseau 12 V : 24 V, ISO 16750-2 — usage de l'industrie, norme non lue), et ≥ 1,15 × ${fr(p.v)} V → ${fr(tvs)} V : elle ne conduit ni en service ni pendant cette surtension.` : `≥ 1,15 × ${fr(p.v)} V = ${fr(1.15 * p.v)} V → ${fr(tvs)} V : elle ne conduit pas en service.`);
    if (+p.vmax) b.calc("Écrêtage de la TVS", 1.62 * tvs, "V", `≈ 1,62 × ${fr(tvs)} V = ${fr(1.62 * tvs)} V au courant de crête (rapport typique d'une TVS 600 W, la fiche fait foi) ${1.62 * tvs <= +p.vmax ? "≤" : "> — TROP HAUT pour"} les ${fr(+p.vmax)} V que l'aval tient.`);
    if (zener) b.calc("Tension grille-source", vmax, "V", `Le MOSFET P voit jusqu'à ${fr(vmax)} V entre grille et source ; la Zener de 12 V la limite sous les ±20 V typiques d'un MOSFET (la fiche du composant monté fait foi).`);
    if (fuse > 5) b.calc("Boîtier du fusible", fuse, "A", `${fr(fuse)} A dépasse ce qu'un fusible 1206 tient (5 A) : prendre un boîtier plus grand ou un porte-fusible.`);
    b.calc("Pertes du MOSFET", p.i * p.i * rds, "W", `P = I² R = ${fr(p.i)}² × ${fr(rds)} Ω = ${fr(p.i * p.i * rds)} W.`);
    b.note("Fusible et TVS au plus près du connecteur d'entrée : la surtension ne doit pas traverser la carte.").note("Piste d'entrée dimensionnée pour le calibre du fusible, pas pour le courant nominal.");
    return b.out();
  } };

const buck = { id: "buck", name: "Régulateur abaisseur", category: "Alimenter", function: "Abaisser {vin} V vers {vout} V, {iout} A", desc: "Convertisseur à découpage synchrone : inductance, condensateurs, pont de contre-réaction.",
  params: { vin: P("Tension d'entrée", "V", 24, 4.5, 60), vout: P("Tension de sortie", "V", 5, 0.8, 24), iout: P("Courant de sortie", "A", 1, 0.05, 5), ripple: P("Ondulation de courant", "%", 30, 10, 50),
    vref: P("Tension de référence du régulateur (0 = 0,8 V)", "V", 0, 0, 1.25), fsw: P("Fréquence de découpage (0 = 500 kHz)", "kHz", 0, 0, 3000), cin: P("Condensateur d'entrée (0 = 10 µF)", "µF", 0, 0, 47) },
  build(p) {
    /* vref, fsw : those of the regulator chosen (a PCBA review, 29 novembre 2026 : the LMR16006 has 0,765 V and 700 kHz — with 0,8 V assumed, 5 V came out
       4,77 V) ; cin : the input capacitor that exists at that voltage */
    const vr = +p.vref || 0.8, b = builder(), small = p.iout <= 1, f = +p.fsw ? +p.fsw * 1e3 : small ? 500e3 : 400e3, dI0 = p.ripple / 100 * p.iout, L0 = p.vout * (p.vin - p.vout) / (p.vin * f * dI0), L = eSeries(L0, "E6", "up");
    const dI = p.vout * (p.vin - p.vout) / (p.vin * f * L), ipk = p.iout + dI / 2, r2 = 10e3, r1 = eSeries(r2 * (p.vout / vr - 1), "E96"), vreal = vr * (1 + r1 / r2);
    const cv = (v) => up([10, 16, 25, 50, 100], 1.5 * v), iin = p.vout * p.iout / (0.9 * p.vin), loss = p.vout * p.iout * (1 / 0.9 - 1);
    b.part("U", small ? "U-BUCK-SOT23-6" : p.iout <= 3 ? "U-BUCK-SOIC8" : "U-BUCK-SOIC8-EP", "", "Découpe la tension d'entrée").part("L", ipk <= 1.6 ? "L-4040" : ipk <= 4 ? "L-6060" : "L-1040", henry(L), "Lisse le courant", { near: "U" });
    const vinPin = small ? "5" : "2";      // the input capacitors against the VIN pin (v0.286.0 : placed « near U » only, they could land 4,7 mm from it — PCBA-36)
    b.part("CIN", "C-1210", `${fr(+p.cin || 10)} µF ${cv(p.vin)} V`, "Fournit le courant pulsé d'entrée", { near: "U", pin: vinPin }).part("CHF", "C-1206", "100 nF 100 V", "Découplage haute fréquence de l'entrée", { near: "U", pin: vinPin });
    b.part("COUT1", "C-1206", `22 µF ${cv(p.vout)} V`, "Filtre la sortie", { near: "L" }).part("COUT2", "C-1206", `22 µF ${cv(p.vout)} V`, "Filtre la sortie", { near: "L" });
    b.part("CBST", "C-0603", "100 nF", "Alimente le transistor côté haut", { near: "U" }).part("RFB1", "R-0603", `${ohm(r1)} 1 %`, "Pont de contre-réaction, haut", { near: "U" }).part("RFB2", "R-0603", `${ohm(r2)} 1 %`, "Pont de contre-réaction, bas", { near: "U" });
    b.part("REN", "R-0603", "100 kΩ", "Valide le régulateur dès la mise sous tension", { near: "U" });
    b.net("VIN", ["U.VIN", "CIN.1", "CHF.1", "REN.1"], pw(p.vin, iin)).net("SW", ["U.SW", "L.1", "CBST.2"], pw(p.vin, p.iout)).net("BST", ["U.BST", "CBST.1"], { voltage: p.vin });
    b.net("VOUT", ["L.2", "COUT1.1", "COUT2.1", "RFB1.1"], pw(p.vout, p.iout)).net("FB", ["U.FB", "RFB1.2", "RFB2.1"]).net("EN", ["U.EN", "REN.2"], { voltage: p.vin });
    b.net("GND", ["U.GND", "CIN.2", "CHF.2", "COUT1.2", "COUT2.2", "RFB2.2"], { ...GND, current: p.iout });
    if (!small) {
      b.part("CSS", "C-0603", "10 nF", "Démarrage progressif", { near: "U" }).part("RC", "R-0603", "10 kΩ", "Compensation de la boucle", { near: "U" }).part("CC", "C-0603", "4,7 nF", "Compensation de la boucle", { near: "U" });
      b.net("SS", ["U.SS", "CSS.1"]).net("COMP", ["U.COMP", "RC.1"]).net("COMPRC", ["RC.2", "CC.1"]).net("GND", ["CSS.2", "CC.2"]);
    }
    b.port("VIN", "VIN", "power_in", railName(p.vin)).port("VOUT", "VOUT", "power_out", railName(p.vout)).port("GND", "GND", "gnd", "GND");
    b.calc("Rapport cyclique", p.vout / p.vin, "", `D = Vs / Ve = ${fr(p.vout)} / ${fr(p.vin)} = ${fr(p.vout / p.vin)}.`);
    b.calc("Inductance", L * 1e6, "µH", `L = Vs (Ve − Vs) / (Ve f ΔI) = ${fr(p.vout)} × ${fr(p.vin - p.vout)} / (${fr(p.vin)} × ${fr(f / 1e3)} kHz × ${fr(dI0)} A) = ${henry(L0)} → valeur normalisée ${henry(L)}.`);
    if (+p.vref || +p.fsw) b.note(`Référence ${fr(vr, 4)} V et ${fr(f / 1e3)} kHz : ceux du régulateur choisi, lus sur sa fiche — le pont et l'inductance en suivent.`);
    b.calc("Courant de crête dans l'inductance", ipk, "A", `Is + ΔI / 2 = ${fr(p.iout)} + ${fr(dI)} / 2 = ${fr(ipk)} A : le courant de saturation de l'inductance doit le dépasser de 20 %.`);
    b.calc("Tension de sortie réelle", vreal, "V", `Vs = ${fr(vr, 4)} V × (1 + R1 / R2) = ${fr(vr, 4)} × (1 + ${ohm(r1)} / ${ohm(r2)}) = ${fr(vreal, 4)} V.`);
    b.calc("Pertes estimées", loss, "W", `Rendement supposé de 90 % : ${fr(loss)} W à évacuer par le cuivre.`);
    b.note("Boucle d'entrée (CIN – U – masse) la plus courte possible : c'est elle qui rayonne.").note("Nœud de commutation SW petit et loin du pont de contre-réaction.").note("Plan de masse continu sous le régulateur ; la piste FB part de la sortie, après les condensateurs.");
    return b.out();
  } };

const ldo = { id: "ldo", name: "Régulateur linéaire", category: "Alimenter", function: "Réguler {vin} V vers {vout} V, {iout} A, sans bruit de découpage", desc: "Régulateur à faible chute et ses deux condensateurs.",
  params: { vin: P("Tension d'entrée", "V", 5, 1.8, 15), vout: P("Tension de sortie", "V", 3.3, 0.8, 12), iout: P("Courant de sortie", "A", 0.2, 0.01, 1),
    en: P("Mise en marche par le microcontrôleur (rail commuté)", "", 0, 0, 1, { options: [0, 1], labels: ["non", "oui"] }) },
  build(p) {
    const b = builder(), loss = (p.vin - p.vout) * p.iout, small = p.iout <= 0.3 && p.vin <= 6 && loss * 200 <= 60, theta = small ? 200 : 60, rise = loss * theta;      // the small package only while it stays cool
    /* en : a switched rail (a PCBA review, 29 novembre 2026 : a board that lives on its cell block must not draw on it all the time) — the enable
       pin goes to a logic output of the microcontroller, a pull-down keeps the rail off while it starts */
    const en = small && +p.en === 1;
    b.part("U", small ? "U-LDO-SOT23-5" : "U-LDO-SOT223", `${fr(p.vout)} V`, "Régule la tension", small ? { nc: ["NC"] } : {});
    b.part("CIN", "C-0603", "1 µF 16 V", "Stabilise l'entrée", { near: "U" }).part("COUT", "C-0805", small ? "2,2 µF 16 V" : "10 µF 16 V", "Stabilise la sortie", { near: "U" });
    if (en) b.part("REN", "R-0603", "100 kΩ", "Tient le rail coupé tant que le microcontrôleur démarre", { near: "U" });
    b.net("VIN", ["U.VIN", "CIN.1", ...(small && !en ? ["U.EN"] : [])], pw(p.vin, p.iout)).net("VOUT", ["U.VOUT", "COUT.1"], pw(p.vout, p.iout)).net("GND", ["U.GND", "CIN.2", "COUT.2", ...(en ? ["REN.2"] : [])], GND);
    if (en) b.net("EN", ["U.EN", "REN.1"]).port("EN", "EN", "in", "DOUT", { pool: true });
    b.port("VIN", "VIN", "power_in", railName(p.vin)).port("VOUT", "VOUT", "power_out", railName(p.vout)).port("GND", "GND", "gnd", "GND");
    if (en) b.calc("Rail coupé", 1, "µA", "Régulateur arrêté par sa broche EN : son courant de repos tombe sous 1 µA typique (la fiche du composant monté fait foi) ; tout ce qu'il nourrit est coupé.");
    b.calc("Puissance dissipée", loss, "W", `P = (Ve − Vs) × Is = (${fr(p.vin)} − ${fr(p.vout)}) × ${fr(p.iout)} = ${fr(loss)} W.`);
    b.calc("Échauffement de la jonction", rise, "K", `ΔT = P × Rth = ${fr(loss)} W × ${theta} K/W = ${fr(rise)} K${rise > 60 ? " : trop chaud — baissez la tension d'entrée ou prenez un régulateur à découpage." : "."}`);
    b.note("Condensateur de sortie contre la broche de sortie : la stabilité en dépend.");
    return b.out();
  } };

const half_bridge = { id: "half_bridge", name: "Demi-pont de puissance", category: "Commander", function: "Commuter la phase {phase} : {vbus} V, {i} A", desc: "Pilote de grille à amorçage, deux MOSFET N, découplage du bus.",
  params: { vbus: P("Tension du bus", "V", 48, 12, 80), i: P("Courant de phase", "A", 20, 1, 60), vdrv: P("Tension de commande", "V", 12, 10, 15), phase: P("Nom de la phase", "", "U", null, null, { text: true }) },
  build(p) {
    const b = builder(), big = p.i > 25, rds = big ? 0.008 : 0.025, loss = p.i * p.i * rds / 2, bus = pw(p.vbus, p.i);
    b.part("U", "U-GATE-HB-SOIC8", "", "Pilote les deux grilles").part("QH", big ? "Q-NMOS-D2PAK" : "Q-NMOS-DPAK", "", "Interrupteur côté haut").part("QL", big ? "Q-NMOS-D2PAK" : "Q-NMOS-DPAK", "", "Interrupteur côté bas", { near: "QH" });
    b.part("RGH", "R-0805", "10 Ω", "Résistance de grille, haut", { near: "QH" }).part("RGL", "R-0805", "10 Ω", "Résistance de grille, bas", { near: "QL" });
    b.part("RPH", "R-0603", "10 kΩ", "Maintient le MOSFET bloqué au repos", { near: "QH" }).part("RPL", "R-0603", "10 kΩ", "Maintient le MOSFET bloqué au repos", { near: "QL" });
    b.part("DBST", "D-SIG-SOD123", "100 V rapide", "Recharge le condensateur d'amorçage", { near: "U" }).part("CBST", "C-0805", "1 µF 25 V", "Alimentation flottante du côté haut", { near: "U" }).part("CVCC", "C-0805", "1 µF 25 V", "Découplage du pilote", { near: "U" });
    b.part("CDC", "CE-D10", "100 µF 100 V", "Réservoir du bus", { near: "QH" }).part("CHF", "C-1210", "1 µF 100 V", "Boucle de commutation", { near: "QH" });
    b.net("VBUS", ["QH.D", "CDC.+", "CHF.1"], bus).net("PHASE", ["QH.S", "QL.D", "U.VS", "CBST.2", "RPH.2"], bus).net("GND", ["QL.S", "U.COM", "CDC.-", "CHF.2", "CVCC.2", "RPL.2"], { ...GND, current: p.i });
    b.net("VDRV", ["U.VCC", "CVCC.1", "DBST.A"], pw(p.vdrv, 0.1)).net("BST", ["U.VB", "DBST.K", "CBST.1"], { voltage: p.vbus + p.vdrv });
    b.net("GH", ["U.HO", "RGH.1"], { voltage: p.vbus + p.vdrv }).net("GHQ", ["RGH.2", "QH.G", "RPH.1"], { voltage: p.vbus + p.vdrv }).net("GL", ["U.LO", "RGL.1"]).net("GLQ", ["RGL.2", "QL.G", "RPL.1"]);
    b.net("HIN", ["U.HIN"]).net("LIN", ["U.LIN"]);
    b.port("VBUS", "VBUS", "power_in", railName(p.vbus)).port("VDRV", "VDRV", "power_in", railName(p.vdrv)).port("GND", "GND", "gnd", "GND");
    b.port("HIN", "HIN", "in", "PWM_H").port("LIN", "LIN", "in", "PWM_L").port("OUT", "PHASE", "power_out", `PHASE_${String(p.phase || "U").toUpperCase()}`);
    b.calc("Pertes par conduction, par MOSFET", loss, "W", `P = I² Rds / 2 = ${fr(p.i)}² × ${fr(rds * 1000)} mΩ / 2 = ${fr(loss)} W (rapport cyclique 50 %) : prévoir le cuivre ou le dissipateur.`);
    b.calc("Condensateur d'amorçage", 1, "µF", "C ≥ 10 × Qg / ΔV : 1 µF couvre une charge de grille de 100 nC avec 1 V de chute.");
    b.note("Boucle de commutation (CHF – QH – QL – masse) la plus courte possible, du même côté de la carte.").note("Retour du pilote (COM) pris sur la source du MOSFET bas, pas sur le plan de masse éloigné.").note("Pistes de grille courtes et larges ; nœud PHASE en cuivre large, loin des mesures.");
    return b.out();
  } };

const load_switch = { id: "load_switch", name: "Commande de charge côté bas", category: "Commander", function: "Commander la charge {name} : {v} V, {i} A", desc: "MOSFET N, résistance de grille, rappel et diode de roue libre.",
  params: { v: P("Tension de la charge", "V", 24, 3, 60), i: P("Courant de la charge", "A", 1, 0.05, 15), name: P("Nom de la charge", "", "CHARGE", null, null, { text: true }),
    clamp: P("Écrêtage de la bobine (0 = roue libre seule)", "V", 0, 0, 36), rpd: P("Rappel de grille à la masse", "kΩ", 100, 4.7, 100) },
  build(p) {
    /* clamp : a TVS in series with the freewheeling diode — the coil discharges against V + Vclamp instead of a diode drop : the contactor opens
       several times faster (a PCBA review, 28 novembre 2026 : « roue libre Schottky seule »). The MOSFET then sees V + Vclamp : the DPAK of 60 V.
       rpd : a stronger pull-down when the pin of the microcontroller is pulled UP during reset (PB4 is NJTRST on the usual 32-bit parts) */
    const b = builder(), clamp = +p.clamp || 0, small = p.v <= 20 && p.i <= 3 && !clamp, rds = small ? 0.03 : 0.025, name = String(p.name || "CHARGE").toUpperCase().replace(/[^A-Z0-9]+/g, "_"), rpd = +p.rpd || 100;
    b.part("Q", small ? "Q-NMOS-SOT23-P" : "Q-NMOS-DPAK", "", "Ferme le circuit de la charge").part("RG", "R-0603", "100 Ω", "Limite le courant de grille", { near: "Q" }).part("RPD", "R-0603", `${fr(rpd)} kΩ`, "Charge coupée tant que le microcontrôleur démarre", { near: "Q" });
    b.part("D", "D-SCH-SMA", "60 V 2 A", "Roue libre d'une charge inductive", { near: "Q" });
    if (clamp) { b.part("DZ", "D-TVS-SMB", `${fr(clamp)} V`, "Écrête la bobine : relâche rapide du contactor", { near: "D" }); b.net("CLAMP", ["D.K", "DZ.K"], pw(p.v + clamp, p.i)).net("VLOAD", ["DZ.A"], pw(p.v, p.i)); }
    else b.net("VLOAD", ["D.K"], pw(p.v, p.i));
    b.net("OUT", ["Q.D", "D.A"], pw(p.v + clamp, p.i)).net("GATE", ["RG.2", "Q.G", "RPD.1"]).net("IN", ["RG.1"]).net("GND", ["Q.S", "RPD.2"], { ...GND, current: p.i });
    b.port("VLOAD", "VLOAD", "power_in", railName(p.v)).port("OUT", "OUT", "out", `${name}_OUT`).port("IN", "IN", "in", "DOUT", { pool: true }).port("GND", "GND", "gnd", "GND");
    b.calc("Pertes du MOSFET", p.i * p.i * rds, "W", `P = I² Rds = ${fr(p.i)}² × ${fr(rds * 1000)} mΩ = ${fr(p.i * p.i * rds)} W.`);
    if (clamp) b.calc("Tension du drain à la coupure", p.v + clamp + 0.5, "V", `V + Vclamp + Vf = ${fr(p.v)} + ${fr(clamp)} + 0,5 = ${fr(p.v + clamp + 0.5)} V, sous les 60 V du MOSFET ; la bobine se vide sous ${fr(clamp + 0.5)} V au lieu de 0,5 V : le courant tombe à peu près ${fr((clamp + 0.5) / 0.5, 2)} fois plus vite (ordre de grandeur, la fiche du contactor fait foi).`);
    if (rpd < 100) b.calc("Grille au démarrage", 3.3 * rpd / (rpd + 40), "V", `Si la broche du microcontrôleur tire vers le haut pendant le reset (≈ 40 kΩ typiques) : 3,3 V × ${fr(rpd)} / (${fr(rpd)} + 40) = ${fr(3.3 * rpd / (rpd + 40))} V, sous le seuil du MOSFET — la charge ne bouge pas.`);
    b.note("Diode de roue libre au plus près du connecteur de la charge.");
    return b.out();
  } };

/* Passive balancing of one cell block (choix de JP, 21 novembre 2026 : « équilibrage passif », on the board of each cell block) : on
   command of the central BMS, a MOSFET puts two resistors across the cells ; a block a little more charged than the others gives its
   extra charge away as heat. Sized from the current asked at the full voltage : R = V / I, P = V² / R, shared by two resistors. The
   voltage of the block is measured with the balancing off : its current flows in the same leads. */
const balance = { id: "balance", name: "Équilibrage passif", category: "Commander", function: "Équilibrer le cell block : {i} mA à {v} V", desc: "MOSFET N côté bas, deux résistances de purge, résistance de grille et rappel qui tient la purge coupée au démarrage.",
  params: { v: P("Tension pleine du cell block", "V", 4.2, 2.5, 5), i: P("Courant d'équilibrage", "mA", 100, 10, 300) },
  build(p) {
    const b = builder(), i = p.i / 1000, r1 = eSeries(2 * p.v / i, "E24", "up"), req = r1 / 2, iReal = p.v / req, pw1 = (p.v * p.v / req) / 2, big = pw1 > 0.25 * 0.5, pkg = big ? "R-2512" : "R-1206";
    b.part("Q", "Q-NMOS-SOT23-P", "", "Ferme la purge sur ordre du BMS central").part("RB1", pkg, `${ohm(r1)} 1 %`, "Purge du cell block", { near: "Q" }).part("RB2", pkg, `${ohm(r1)} 1 %`, "Purge du cell block", { near: "RB1" });
    b.part("RG", "R-0603", "100 Ω", "Limite le courant de grille", { near: "Q" }).part("RPD", "R-0603", "100 kΩ", "Purge coupée tant que le microcontrôleur démarre", { near: "Q" });
    b.net("VCELL", ["RB1.1", "RB2.1"], pw(p.v, iReal)).net("BLEED", ["RB1.2", "RB2.2", "Q.D"], pw(p.v, iReal)).net("GATE", ["RG.2", "Q.G", "RPD.1"]).net("IN", ["RG.1"]).net("GND", ["Q.S", "RPD.2"], { ...GND, current: iReal });
    b.port("VCELL", "VCELL", "power_in", railName(p.v)).port("IN", "IN", "in", "DOUT", { pool: true }).port("GND", "GND", "gnd", "GND");      // a logic output of the microcontroller
    b.calc("Résistances de purge", r1, "Ω", `Deux en parallèle : R = 2 × V / I = 2 × ${fr(p.v)} V / ${fr(p.i)} mA = ${ohm(2 * p.v / i)}, valeur normalisée au-dessus : ${ohm(r1)} chacune, ${ohm(req)} ensemble.`);
    b.calc("Courant de purge à pleine tension", +(iReal * 1000).toFixed(1), "mA", `I = V / R = ${fr(p.v)} V / ${ohm(req)} = ${fr(iReal * 1000)} mA.`);
    b.calc("Puissance dans chaque résistance", +pw1.toFixed(3), "W", `P = V² / R / 2 = ${fr(p.v)}² / ${ohm(req)} / 2 = ${fr(pw1, 3)} W : boîtier ${big ? "2512" : "1206"}, à moins de la moitié de sa puissance nominale (valeur typique : la fiche du composant monté fait foi).`);
    b.note("Les résistances de purge chauffent : loin des CTN et du microcontrôleur, au-dessus d'une large surface de cuivre.").note("Mesurer la tension du cell block purge coupée : son courant passe dans les mêmes fils.");
    return b.out();
  } };

/* a coin cell on the board itself (point 4 of the roadmap : « une pile, deux boutons, une DEL rouge et une DEL jaune ») : no supply from outside.
   Its internal resistance is a TYPICAL value of a new coin cell, not read on a datasheet — said in the calculation and in its test. */
const battery = { id: "battery", name: "Pile", category: "Alimenter", function: "Alimenter la carte par une pile bouton {v} V", desc: "Support de pile bouton CR2032 : la carte n'a besoin d'aucune alimentation extérieure.",
  params: { v: P("Tension nominale", "V", 3, 3, 3), i: P("Courant demandé au plus", "mA", 4, 0.1, 20) },
  build(p) {
    const b = builder(), i = p.i / 1000, drop = i * 10;
    b.part("BT", "BAT-CR2032", "CR2032", "Pile bouton 3 V");
    b.net("VBAT", ["BT.+"], pw(p.v, i)).net("GND", ["BT.-"], { class: "ground" });
    b.port("VBAT", "VBAT", "power_out", railName(p.v)).port("GND", "GND", "gnd", "GND");
    b.calc("Chute dans la pile", drop, "V", `ΔU = I × r = ${String(p.i).replace(".", ",")} mA × 10 Ω = ${String(+(drop * 1000).toFixed(1)).replace(".", ",")} mV — 10 Ω : résistance interne typique d'une pile bouton neuve, une valeur d'usage, pas lue sur une fiche ; elle monte quand la pile s'use ou a froid.`);
    b.note("Une pile bouton supporte mal un courant continu de plusieurs milliampères : la carte ne doit consommer que pendant un appui. La fiche du fabricant de la pile fait foi.");
    b.note("Le support est détrompé : la pile ne s'y met que dans un sens — le + vers le haut.");
    return b.out();
  } };
/* The first source present of two (choix de JP, 25 novembre 2026 : « le premier présent » — e.g. a battery module or a 12 V supply) :
   two Schottky diodes join the two supplies on one rail — whichever is higher feeds the board, the other is blocked. The drop of a diode
   is lost ; an ideal-diode controller would lose less, and the block says so. */
const power_or = { id: "power_or", name: "Première source présente", category: "Alimenter", function: "Prendre la plus haute de {va} V et {vb} V", desc: "Deux diodes Schottky en OU sur un même rail, un réservoir.",
  params: { va: P("Tension de la source A", "V", 34, 5, 60), vb: P("Tension de la source B", "V", 12, 5, 60), i: P("Courant", "A", 0.5, 0.05, 2) },
  build(p) {
    const b = builder();
    b.part("DA", "D-SCH-SMA", "60 V 2 A", "Laisse passer la source A, bloque le retour vers elle").part("DB", "D-SCH-SMA", "60 V 2 A", "Laisse passer la source B, bloque le retour vers elle", { near: "DA" });
    b.part("C", "C-1206", "1 µF 100 V", "Réservoir du rail commun", { near: "DA" });
    b.net("SRC_A", ["DA.A"], pw(p.va, p.i)).net("SRC_B", ["DB.A"], pw(p.vb, p.i)).net("OUT", ["DA.K", "DB.K", "C.1"], pw(Math.max(p.va, p.vb), p.i)).net("GND", ["C.2"], GND);
    b.port("SRC_A", "SRC_A", "power_in", railName(p.va)).port("SRC_B", "SRC_B", "power_in", railName(p.vb)).port("OUT", "OUT", "power_out", "VSYS").port("GND", "GND", "gnd", "GND");
    b.calc("Chute d'une diode", 0.45, "V", `Une Schottky de 2 A perd environ 0,45 V à ${fr(p.i)} A (valeur typique) : le rail commun vaut la plus haute des deux sources, moins cette chute.`);
    b.calc("Pertes d'une diode", 0.45 * p.i, "W", `P = 0,45 V × ${fr(p.i)} A = ${fr(0.45 * p.i)} W.`);
    b.note("Un contrôleur de diode idéale (MOSFET piloté) perdrait dix fois moins : à préférer quand le courant monte.").note("Le rail commun n'alimente que la logique : les charges du 12 V (bobines) restent sur le 12 V.");
    return b.out();
  } };

/* A tap on a busbar, protected for the current the module can give (a PCBA review, 28 novembre 2026 : « prises sur le module non fusibles pour le
   courant disponible ») : the module behind a busbar gives hundreds of amperes into a short — more than a small fuse can break. A SERIES resistor
   bounds the prospective current to V / R, under the breaking capacity of the fuse ; a sense tap (µA) takes a resistor only, which opens like a
   fuse on a fault. The breaking capacity is a typical value of a 1206 fuse at 63 V DC : the datasheet of the fuse chosen has the last word. */
const tap_fuse = { id: "tap_fuse", name: "Prise protégée sur une barre", category: "Protéger", function: "Protéger la prise {name} sur la barre : {v} V, {i} A", desc: "Résistance série qui borne le courant de défaut, et fusible qui le coupe ; une prise de mesure prend la résistance seule.",
  params: { v: P("Tension de la barre", "V", 34, 3, 60), i: P("Courant de la prise", "A", 0.5, 0.0001, 3), name: P("Nom de la prise", "", "TAP", null, null, { text: true }), ibreak: P("Pouvoir de coupure du fusible", "A", 50, 10, 1000) },
  build(p) {
    const b = builder(), name = String(p.name || "TAP").toUpperCase().replace(/[^A-Z0-9_+]+/g, "_"), sense = p.i < 0.01;
    if (sense) {
      const r = 10e3, ifault = p.v / r;
      b.part("R", "R-1206", "10 kΩ 1 %", "Prise de mesure : borne le courant d'un défaut, s'ouvre comme un fusible");
      b.net("IN", ["R.1"], { voltage: p.v }).net("OUT", ["R.2"], { voltage: p.v });
      b.calc("Courant de défaut", ifault * 1000, "mA", `I = V / R = ${fr(p.v)} V / 10 kΩ = ${fr(ifault * 1000)} mA : un court-circuit sur la carte ne tire presque rien du module.`);
    } else {
      const fuse = up([0.5, 0.75, 1, 1.5, 2, 3, 4, 5], 2 * p.i), r = eSeries(p.v / (0.5 * p.ibreak), "E24", "up"), ifault = p.v / r, drop = p.i * r, loss = p.i * p.i * r;
      b.part("F", "F-1206", `${fr(fuse)} A rapide 63 V`, "Coupe un défaut de la carte").part("RS", "R-2512", `${ohm(r)} 1 %`, "Borne le courant de défaut sous le pouvoir de coupure du fusible", { near: "F" });
      b.net("IN", ["RS.1"], pw(p.v, p.i)).net("MID", ["RS.2", "F.1"], pw(p.v, p.i)).net("OUT", ["F.2"], pw(p.v, p.i));
      b.calc("Résistance série", r, "Ω", `R ≥ V / (Ic / 2) = ${fr(p.v)} V / (${fr(p.ibreak)} A / 2) = ${ohm(p.v / (0.5 * p.ibreak))} → ${ohm(r)} : le courant de défaut reste à la moitié du pouvoir de coupure du fusible.`);
      b.calc("Courant de défaut", ifault, "A", `I = V / R = ${fr(p.v)} / ${ohm(r)} = ${fr(ifault)} A, au lieu des centaines d'ampères du module ; le fusible de ${fr(fuse)} A s'ouvre.`);
      b.calc("Chute en service", drop, "V", `ΔU = I × R = ${fr(p.i)} A × ${ohm(r)} = ${fr(drop)} V ; ${fr(loss)} W dans la résistance (boîtier 2512 : 1 W).`);
      b.note("La prise sur la barre (cosse, languette) reste la partie non protégée : la plus courte possible, isolée, avec un fusible-lien si le câble est long.");
    }
    b.port("IN", "IN", "power_in", `${name}_TAP`).port("OUT", "OUT", "power_out", name);
    b.note("Résistance et fusible au plus près du connecteur de la prise : le cuivre en amont n'a que la barre derrière lui.");
    return b.out();
  } };

/* The squib of a pyrofuse, fired on purpose and on purpose only (a PCBA review, 28 novembre 2026 : « un seul MOSFET low-side, pas d'armement ») :
   a high-side switch ARMED by one pin and a low-side switch FIRED by another — one pin alone fires nothing ; a series resistor sets the firing
   current ; a diagnostic current far below the no-fire current reads the squib (open, intact, shorted). Values : a typical squib of about 2 Ω,
   1,2 A for 2 ms to fire, under 0,2 A never fires — the datasheet of the pyrofuse chosen has the last word. */
const squib = { id: "squib", name: "Commande d'amorce (squib driver)", category: "Commander", function: "Amorcer le pyrofusible {name} : armé, puis tiré", desc: "Interrupteur côté haut armé, interrupteur côté bas tiré, résistance qui fixe le courant, diagnostic de continuité.",
  params: { v: P("Tension d'amorçage", "V", 12, 9, 16), vmin: P("Tension la plus basse", "V", 9, 6, 16), r: P("Résistance de l'amorce", "Ω", 2, 1, 5), ifire: P("Courant d'amorçage (all-fire)", "A", 1.2, 0.5, 3), name: P("Nom", "", "PYRO", null, null, { text: true }), vdd: P("Niveau logique", "V", 3.3, 1.8, 5) },
  build(p) {
    const b = builder(), name = String(p.name || "PYRO").toUpperCase().replace(/[^A-Z0-9]+/g, "_"), rl = eSeries(Math.max(0.5, p.vmin / (1.4 * p.ifire) - p.r), "E24", "down"), imin = p.vmin / (rl + p.r), imax = (p.v * 16 / 12) / (rl + p.r);
    const idiag = (p.vdd - 0.6) / (10e3 + 10e3);
    b.part("QH", "Q-PMOS-SOT23", "", "Interrupteur côté haut : ARMÉ").part("RGH", "R-0603", "10 kΩ", "Tient l'interrupteur haut ouvert", { near: "QH" }).part("RGK", "R-0603", "10 kΩ", "Grille de l'interrupteur haut : VGS = −V / 2, sous les ±12 V d'un petit MOSFET P", { near: "QH" });
    b.part("QA", "Q-NMOS-SOT23", "", "Décale la commande d'armement", { near: "QH" }).part("RGA", "R-0603", "100 Ω", "Grille", { near: "QA" }).part("RPA", "R-0603", "10 kΩ", "Désarmé tant que le microcontrôleur démarre", { near: "QA" });
    b.part("RL", "R-2512", `${ohm(rl)} 1 %`, "Fixe le courant d'amorçage", { near: "QH" }).part("QL", "Q-NMOS-SOT23-P", "", "Interrupteur côté bas : TIRÉ").part("RGL", "R-0603", "100 Ω", "Grille", { near: "QL" }).part("RPL", "R-0603", "10 kΩ", "Ne tire pas tant que le microcontrôleur démarre", { near: "QL" });
    b.part("DB", "D-SIG-SOD123", "", "Courant de diagnostic, sans retour vers la logique").part("RB", "R-0603", "10 kΩ", "Courant de diagnostic", { near: "DB" }).part("RD", "R-0603", "10 kΩ", "Retour du diagnostic", { near: "QL" });
    b.part("RM", "R-0603", "47 kΩ", "Lecture du diagnostic", { near: "DB" }).part("DZ", "D-ZEN-SOD123", `${fr(p.vdd)} V`, "Protège l'entrée analogique pendant le tir", { near: "RM" }).part("CM", "C-0603", "100 nF", "Filtre la lecture", { near: "RM" });
    b.net("VSQ", ["QH.S", "RGH.1"], pw(p.v, imax)).net("GH", ["QH.G", "RGH.2", "RGK.1"], { voltage: p.v }).net("GA", ["RGK.2", "QA.D"], { voltage: p.v }).net("ARM", ["RGA.1"]).net("GQA", ["RGA.2", "QA.G", "RPA.1"]);
    b.net("HS", ["QH.D", "RL.1"], pw(p.v, imax)).net("SQP", ["RL.2", "DB.K", "RM.1"], pw(p.v, imax)).net("SQN", ["QL.D", "RD.1"], pw(p.v, imax)).net("FIRE", ["RGL.1"]).net("GQL", ["RGL.2", "QL.G", "RPL.1"]);
    b.net("VDD", ["RB.1"], pw(p.vdd, idiag)).net("DIA", ["RB.2", "DB.A"]).net("DIAG", ["RM.2", "DZ.K", "CM.1"]).net("GND", ["QA.S", "RPA.2", "QL.S", "RPL.2", "RD.2", "DZ.A", "CM.2"], { ...GND, current: imax });
    b.port("VSQ", "VSQ", "power_in", railName(p.v)).port("VDD", "VDD", "power_in", railName(p.vdd)).port("GND", "GND", "gnd", "GND");
    b.port("ARM", "ARM", "in", "DOUT", { pool: true }).port("FIRE", "FIRE", "in", "DOUT", { pool: true }).port("DIAG", "DIAG", "out", "AIN", { pool: true });
    b.port("SQP", "SQP", "out", `${name}_P`).port("SQN", "SQN", "out", `${name}_N`);
    b.calc("Résistance de tir", rl, "Ω", `À la tension la plus basse, ${fr(p.vmin)} V, il faut 1,4 × ${fr(p.ifire)} A : R ≤ ${fr(p.vmin)} / ${fr(1.4 * p.ifire)} − ${fr(p.r)} Ω = ${fr(p.vmin / (1.4 * p.ifire) - p.r)} Ω → ${ohm(rl)}.`);
    b.calc("Courant de tir", imin, "A", `De ${fr(imin)} A à ${fr(p.vmin)} V à ${fr(imax)} A à 16 V : au-dessus du courant d'amorçage de ${fr(p.ifire)} A, sous les 3 A de l'interrupteur haut.`);
    b.calc("Courant de diagnostic", idiag * 1000, "mA", `≈ (${fr(p.vdd)} − 0,6) V / (10 + 10) kΩ = ${fr(idiag * 1000, 2)} mA, mille fois sous le courant de non-amorçage : la continuité se lit sans risque. Amorce intacte : environ la moitié de ${fr(p.vdd)} V ; ouverte : ${fr(p.vdd)} V ; en court-circuit : 0 V.`);
    b.note("Une broche seule ne tire rien : ARM ferme le côté haut, FIRE le côté bas ; le logiciel ne pose FIRE qu'après avoir vu ARM et le diagnostic.").note("Les deux fils de l'amorce côte à côte jusqu'au connecteur, loin des autres sorties ; une masse entre eux et la sortie voisine.");
    return b.out();
  } };

export const POWER_BLOCKS = [conn_power, input_protection, buck, ldo, half_bridge, load_switch, balance, battery, power_or, tap_fuse, squib];
export { farad };
