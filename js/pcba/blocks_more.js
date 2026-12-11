/* DynamiteOrbit.ai — PCBA: four generic blocks asked for by the programme of 5 décembre 2026 — a USB-C Power Delivery sink, a step-down
   regulator whose setpoint the microcontroller sets, a small colour display on SPI, a rotary encoder with its push button. Each sizes its
   parts the way a designer does it by hand and says so in `calc` ; typical values : the data sheet of the chosen references prevails. Each
   comes with its lab tests (pcba/lab_bench.js). */

import { builder, P, eSeries, fr, ohm } from "./blocks_util.js";
import { railName } from "./netnames.js";

const pw = (v, i) => ({ class: Math.abs(v) >= 60 ? "hv" : "power", voltage: v, current: i }), GND = { class: "ground" };
const up = (list, v) => list.find((x) => x >= v) || list[list.length - 1];

/* a USB-C sink that asks the charger for a voltage over Power Delivery : the controller presents its Rd on CC, negotiates the voltage its CFG
   resistor chooses, and pulls its PG low once that voltage is there — which closes a P-channel switch towards the board. Until then the
   board sees nothing : a charger without PD, or one that cannot give the voltage, leaves it unpowered. */
const usb_pd_sink = { id: "usb_pd_sink", name: "Puits USB-C Power Delivery", category: "Alimenter", function: "Demander {v} V à un chargeur USB-C (Power Delivery), {i} A",
  desc: "Embase USB-C, contrôleur de puits PD (CC), interrupteur P de sortie, mesure de la tension obtenue.",
  params: { v: P("Tension demandée", "V", 12, 5, 20, { options: [5, 9, 12, 15, 20] }), i: P("Courant", "A", 2, 0.5, 3), vdd: P("Pleine échelle de la mesure (tension du convertisseur)", "V", 3.3, 1.8, 5) },
  build(p) {
    const b = builder(), big = p.i > 2, cv = up([10, 16, 25, 50], 1.5 * p.v), rt = 100e3, rb = eSeries((rt * 0.9 * p.vdd) / Math.max(0.1, 1.1 * p.v - 0.9 * p.vdd), "E96", "down"), vs = (p.v * rb) / (rt + rb), rg1 = 100e3, rg2 = 47e3, vgs = (p.v * rg1) / (rg1 + rg2);
    b.part("J", "J-USB-C", "", "Embase USB-C : le câble du chargeur", { edge: true }).part("U", "U-PDSINK-SOT23-6", `${fr(p.v)} V`, "Présente le puits sur CC, négocie la tension, signale qu'elle est là", { near: "J" });
    b.part("RCFG", "R-0603", `choix ${fr(p.v)} V (fiche)`, "Choisit la tension demandée (valeur selon la fiche du contrôleur)", { near: "U" }).part("CIN", "C-0805", `1 µF ${cv} V`, "Découplage du contrôleur", { near: "U" });
    b.part("Q", big ? "Q-PMOS-DPAK" : "Q-PMOS-SOT23", "", "Relie la carte au câble une fois la tension obtenue", { near: "J" }).part("RG1", "R-0603", ohm(rg1), "Tient l'interrupteur ouvert", { near: "Q" }).part("RG2", "R-0603", ohm(rg2), "Ferme l'interrupteur quand PG tombe", { near: "Q" });
    b.part("DZ", "D-ZEN-SOD123", "12 V", "Protège la grille de l'interrupteur", { near: "Q" }).part("COUT", "C-1210", `10 µF ${cv} V`, "Réserve de sortie", { near: "Q" });
    b.part("RT", "R-0603", `${ohm(rt)} 1 %`, "Mesure de la tension obtenue, haut").part("RB", "R-0603", `${ohm(rb)} 1 %`, "Mesure de la tension obtenue, bas", { near: "RT" }).part("CS", "C-0603", "100 nF", "Filtre la mesure", { near: "RB" });
    b.net("VBUS", ["J.VBUS", "U.VBUS", "CIN.1", "Q.S", "RG1.1", "DZ.K"], pw(p.v, p.i)).net("CC1", ["J.CC1", "U.CC1"]).net("CC2", ["J.CC2", "U.CC2"]).net("CFG", ["U.CFG", "RCFG.1"]);
    b.net("PG", ["U.PG", "RG2.1"]).net("GATE", ["Q.G", "RG1.2", "RG2.2", "DZ.A"]).net("VOUT", ["Q.D", "COUT.1", "RT.1"], pw(p.v, p.i)).net("SENSE", ["RT.2", "RB.1", "CS.1"]);
    b.net("GND", ["J.GND", "J.SHELL", "U.GND", "CIN.2", "COUT.2", "RCFG.2", "RB.2", "CS.2"], { ...GND, current: p.i });
    b.port("VOUT", "VOUT", "power_out", railName(p.v)).port("GND", "GND", "gnd", "GND").port("SENSE", "SENSE", "out", "AIN", { pool: true });
    b.calc("Grille de l'interrupteur", vgs, "V", `PG bas : Vgs = V × RG1 / (RG1 + RG2) = ${fr(p.v)} × ${ohm(rg1)} / ${ohm(rg1 + rg2)} = ${fr(vgs)} V (sous les 20 V de la grille ; la Zener de 12 V l'écrête au-delà).`);
    b.calc("Mesure de la tension obtenue", vs, "V", `Vmes = V × RB / (RT + RB) = ${fr(p.v)} × ${ohm(rb)} / (${ohm(rt)} + ${ohm(rb)}) = ${fr(vs)} V : 10 % de marge sous la pleine échelle à 110 % de la tension demandée.`);
    b.note("Le contrôleur présente ses propres résistances Rd sur CC1 et CC2 : n'en ajoutez pas.").note("Pistes VBUS et VOUT larges, du connecteur à l'interrupteur, sans détour.").note("Un chargeur sans Power Delivery donne 5 V : la carte reste éteinte si elle en demande plus — c'est voulu, et l'essai le montre.").note("3 A au plus : c'est ce que tout câble USB-C porte ; au-delà, il faut un câble à puce (e-marker) et une embase prévus pour 5 A.");
    return b.out();
  } };

/* a step-down regulator whose output the microcontroller sets : a filtered PWM injects a current into the feedback node (the classic way : the
   regulator keeps FB at its reference, the injected current moves the output) ; a shunt and a current-sense amplifier give the output current
   to an analog input — the firmware limits it by lowering the setpoint, the regulator keeps its own cycle-by-cycle limit */
const buck_adj = { id: "buck_adj", name: "Abaisseur à consigne réglable", category: "Alimenter", function: "Abaisser {vin} V vers {vmin} à {vmax} V, consigne du microcontrôleur, {iout} A",
  desc: "Régulateur à découpage dont la sortie suit une PWM filtrée du microcontrôleur ; mesure du courant de sortie pour la limite.",
  params: { vin: P("Tension d'entrée", "V", 24, 4.5, 60), vmin: P("Tension la plus basse (PWM à 100 %)", "V", 3, 0.9, 24), vmax: P("Tension la plus haute (PWM à 0 %)", "V", 12, 1.2, 30), iout: P("Courant de sortie", "A", 1, 0.1, 3),
    imax: P("Courant à pleine échelle de la mesure", "A", 2, 0.1, 5), vdd: P("Tension de la PWM et du convertisseur", "V", 3.3, 1.8, 5) },
  build(p) {
    const b = builder(), vr = 0.8, vmax = Math.max(p.vmax, p.vmin + 0.5), small = p.iout <= 1, f = small ? 500e3 : 400e3, L = eSeries((vmax * (p.vin - vmax)) / (p.vin * f * 0.3 * p.iout), "E6", "up"), ipk = p.iout + (vmax * (p.vin - vmax)) / (2 * p.vin * f * L);
    /* the setpoint reaches FB through RF then RINJ : both count in the path of its current (CF only filters) */
    const rt = 100e3, tot = (p.vdd * rt) / (vmax - p.vmin), rf = tot >= 20e3 ? 10e3 : eSeries(tot / 4, "E6", "down"), cf = eSeries(1e-3 / rf, "E6", "up"), rinj = eSeries(tot - rf, "E96"), ri = rinj + rf, v0 = vmax - (vr * rt) / ri, rb = eSeries((vr * rt) / Math.max(0.05, v0 - vr), "E96");
    const hi = vr * (1 + rt / rb) + (vr * rt) / ri, lo = vr * (1 + rt / rb) - ((p.vdd - vr) * rt) / ri, gain = 50, rs = eSeries((0.9 * p.vdd) / (gain * p.imax), "E24", "down");
    const cv = (v) => up([10, 16, 25, 50, 100], 1.5 * v);
    b.part("U", small ? "U-BUCK-SOT23-6" : "U-BUCK-SOIC8", "", "Découpe la tension d'entrée").part("L", ipk <= 1.6 ? "L-4040" : "L-6060", `${fr(L * 1e6)} µH`, "Lisse le courant", { near: "U" });
    b.part("CIN", "C-1210", `10 µF ${cv(p.vin)} V`, "Fournit le courant pulsé d'entrée", { near: "U", pin: small ? "5" : "2" }).part("COUT1", "C-1206", `22 µF ${cv(vmax)} V`, "Filtre la sortie", { near: "L" }).part("COUT2", "C-1206", `22 µF ${cv(vmax)} V`, "Filtre la sortie", { near: "L" });
    b.part("CBST", "C-0603", "100 nF", "Alimente le transistor côté haut", { near: "U" }).part("REN", "R-0603", "100 kΩ", "Valide le régulateur", { near: "U" });
    /* RINJ before the divider : the injected current and the divider meet at FB */
    b.part("RINJ", "R-0603", `${ohm(rinj)} 1 %`, "Injecte la consigne dans la contre-réaction", { near: "U" }).part("RFB1", "R-0603", `${ohm(rt)} 1 %`, "Pont de contre-réaction, haut", { near: "U" }).part("RFB2", "R-0603", `${ohm(rb)} 1 %`, "Pont de contre-réaction, bas", { near: "U" });
    b.part("RF", "R-0603", ohm(rf), "Filtre la PWM de consigne", { near: "RINJ" }).part("CF", "C-0603", cf >= 1e-6 ? `${fr(cf * 1e6)} µF` : `${fr(cf * 1e9)} nF`, "Filtre la PWM de consigne", { near: "RF" });
    b.part("RS", "R-SHUNT-2512", `${ohm(rs)} 1 %`, "Convertit le courant de sortie en tension", { near: "L" }).part("UA", "U-CSA-SOT23-5", `gain ${gain}`, "Amplifie la tension du shunt", { near: "RS" }).part("CA", "C-0603", "100 nF", "Découplage", { near: "UA" });
    b.part("RO", "R-0603", "100 Ω", "Filtre la mesure", { near: "UA" }).part("CO", "C-0603", "10 nF", "Filtre la mesure", { near: "RO" });
    b.net("VIN", ["U.VIN", "CIN.1", "REN.1"], pw(p.vin, (vmax * p.iout) / (0.9 * p.vin))).net("SW", ["U.SW", "L.1", "CBST.2"], pw(p.vin, p.iout)).net("BST", ["U.BST", "CBST.1"], { voltage: p.vin }).net("EN", ["U.EN", "REN.2"], { voltage: p.vin });
    b.net("VL", ["L.2", "COUT1.1", "RS.1", "UA.IN+"], pw(vmax, p.iout)).net("VOUT", ["RS.2", "UA.IN-", "COUT2.1", "RFB1.1"], pw(vmax, p.iout)).net("FB", ["U.FB", "RFB1.2", "RFB2.1", "RINJ.2"]);
    b.net("DAC", ["RF.1"]).net("VSET", ["RF.2", "CF.1", "RINJ.1"]).net("VDD", ["UA.VS", "CA.1"], pw(p.vdd, 0.005)).net("AMP", ["UA.OUT", "RO.1"]).net("ISENSE", ["RO.2", "CO.1"]);
    b.net("GND", ["U.GND", "CIN.2", "COUT1.2", "COUT2.2", "RFB2.2", "CF.2", "CA.2", "CO.2", "UA.GND"], { ...GND, current: p.iout });
    if (!small) b.part("CSS", "C-0603", "10 nF", "Démarrage progressif", { near: "U" }).part("RC", "R-0603", "10 kΩ", "Compensation de la boucle", { near: "U" }).part("CC", "C-0603", "4,7 nF", "Compensation de la boucle", { near: "U" })
      .net("SS", ["U.SS", "CSS.1"]).net("COMP", ["U.COMP", "RC.1"]).net("COMPRC", ["RC.2", "CC.1"]).net("GND", ["CSS.2", "CC.2"]);
    b.port("VIN", "VIN", "power_in", railName(p.vin)).port("VOUT", "VOUT", "power_out", `${railName(vmax)}_ADJ`).port("GND", "GND", "gnd", "GND").port("VDD", "VDD", "power_in", railName(p.vdd));
    b.port("DAC", "DAC", "in", "PWM_VSET").port("ISENSE", "ISENSE", "out", "AIN", { pool: true });
    b.calc("Référence du régulateur", vr, "V", "La broche FB est tenue à 0,8 V (régulateur générique de la bibliothèque : la fiche de la référence choisie fait foi).");
    b.calc("Inductance", L * 1e6, "µH", `L = Vmax (Ve − Vmax) / (Ve f ΔI), ΔI = 30 % de ${fr(p.iout)} A, f = ${fr(f / 1e3)} kHz → ${fr(L * 1e6)} µH (courant de crête ${fr(ipk)} A).`);
    b.calc("Résistance d'injection", rinj / 1e3, "kΩ", `RF + RINJ = Vpwm × R1 / (Vmax − Vmin) = ${fr(p.vdd)} × ${ohm(rt)} / ${fr(vmax - p.vmin)} V = ${ohm(tot)} ; RF = ${ohm(rf)} (filtre, avec CF : coupure à ${fr(1 / (2 * Math.PI * rf * cf))} Hz) → RINJ = ${ohm(rinj)}.`);
    b.calc("Pont de contre-réaction, bas", rb / 1e3, "kΩ", `R2 = Vréf × R1 / (V0 − Vréf), V0 = Vmax − Vréf × R1 / (RF + RINJ) = ${fr(v0)} V → ${ohm(rb)}.`);
    b.calc("Tension sans consigne", v0, "V", `Broche en haute impédance (au démarrage) : aucun courant injecté, Vs = Vréf (1 + R1/R2) = ${fr(v0)} V.`);
    b.calc("Plage obtenue", hi, "V", `Vs = Vréf (1 + R1/R2) + (Vréf − Vconsigne) R1 / (RF + RINJ) : de ${fr(lo)} V (consigne ${fr(p.vdd)} V) à ${fr(hi)} V (consigne 0 V).`);
    b.calc("Résistance de mesure", rs * 1000, "mΩ", `R = 0,9 × Vdd / (gain × Imax) = 0,9 × ${fr(p.vdd)} / (${gain} × ${fr(p.imax)}) → ${ohm(rs)}.`);
    b.calc("Pleine échelle", gain * rs * p.imax, "V", `Vs = gain × R × Imax = ${gain} × ${ohm(rs)} × ${fr(p.imax)} A = ${fr(gain * rs * p.imax)} V.`);
    b.note("Une PWM d'au moins 20 kHz : le filtre RF – CF (coupure vers 160 Hz) en laisse une ondulation de quelques dizaines de millivolts à la sortie.").note("La limite de courant est celle du logiciel : il lit ISENSE et baisse la consigne ; le régulateur garde sa propre limite, cycle par cycle.").note(`Au démarrage, tant que la broche n'est pas une sortie, la consigne flotte : la sortie se pose à ${fr(v0)} V. Si la charge ne le supporte pas, ne la reliez qu'une fois la consigne écrite.`);
    return b.out();
  } };

/* a small colour display on SPI : the usual module of 1,8 to 2,4 inches, on a 1 × 8 header in the pin order of the common modules (GND, VCC, SCL,
   SDA, RES, DC, CS, BLK — to check on the module bought) ; series resistors on the clock and the data, the backlight from a PWM */
const display_spi = { id: "display_spi", name: "Petit écran couleur SPI", category: "Signaler", function: "Afficher sur un petit écran couleur SPI",
  desc: "Barrette du module d'écran, résistances série sur l'horloge et les données, rétroéclairage par PWM, découplage.",
  params: { vdd: P("Alimentation du module", "V", 3.3, 2.8, 5), rs: P("Résistances série SCK / MOSI", "Ω", 33, 0, 100) },
  build(p) {
    const b = builder();
    b.part("J", "J-HDR-1x08", "module d'écran", "Le module d'écran : GND, VCC, SCL, SDA, RES, DC, CS, BLK", { edge: true }).part("C1", "C-0805", "10 µF", "Réserve du module", { near: "J" }).part("C2", "C-0603", "100 nF", "Découplage du module", { near: "J" });
    b.part("RSCK", "R-0603", ohm(p.rs || 0.1), "Adoucit les fronts de l'horloge", { near: "J" }).part("RSDA", "R-0603", ohm(p.rs || 0.1), "Adoucit les fronts des données", { near: "J" }).part("RBL", "R-0603", "100 Ω", "Limite le courant de la commande du rétroéclairage", { near: "J" });
    b.net("VCC", ["J.2", "C1.1", "C2.1"], pw(p.vdd, 0.08)).net("GND", ["J.1", "C1.2", "C2.2"], GND).net("SCK_M", ["J.3", "RSCK.2"]).net("SCK", ["RSCK.1"]).net("MOSI_M", ["J.4", "RSDA.2"]).net("MOSI", ["RSDA.1"]);
    b.net("RST", ["J.5"]).net("DC", ["J.6"]).net("CS", ["J.7"]).net("BLK", ["J.8", "RBL.2"]).net("BL", ["RBL.1"]);
    b.port("VCC", "VCC", "power_in", railName(p.vdd)).port("GND", "GND", "gnd", "GND").port("SCK", "SCK", "in", "SPI_SCK").port("MOSI", "MOSI", "in", "SPI_MOSI");
    b.port("CS", "CS", "in", "LCD_CS").port("DC", "DC", "in", "LCD_DC").port("RST", "RST", "in", "LCD_RST").port("BL", "BL", "in", "PWM_BL");
    const tr = 2.2 * (25 + (p.rs || 0)) * 15e-12 * 1e9;
    b.calc("Temps de montée au module", tr, "ns", `τ ≈ (25 Ω de la broche + ${ohm(p.rs || 0.1)}) × 15 pF (entrée du module et piste ; valeurs typiques) : 10 % – 90 % ≈ 2,2 τ = ${fr(tr)} ns — loin des 25 ns d'une demi-période à 20 MHz.`);
    b.note("Brochage d'usage des petits modules : il change d'un fabricant à l'autre — à vérifier sur le module acheté.").note("La plupart des modules ont leur propre transistor de rétroéclairage : BLK haut l'allume, une PWM en règle la luminosité.").note("SCK et MOSI courts, côte à côte, sur le plan de masse.");
    return b.out();
  } };

/* a rotary encoder with its push button, on the front panel : a 5-way connector (A, common, B, button, its return), pull-ups and RC filters
   that clean the contacts before the microcontroller — for an encoder soldered on the board, footprint= its land pattern */
const encoder = { id: "encoder", name: "Codeur rotatif à bouton", category: "Commander", function: "Lire un bouton rotatif : deux voies en quadrature et l'appui",
  desc: "Connecteur du codeur de façade, rappels au +, filtres RC anti-rebond sur A, B et le bouton.",
  params: { vdd: P("Tension des entrées", "V", 3.3, 1.8, 5), r: P("Rappel et filtre", "kΩ", 10, 1, 100), c: P("Condensateur du filtre", "nF", 10, 1, 100) },
  build(p) {
    const b = builder(), r = p.r * 1e3, c = p.c * 1e-9, tau = r * c;
    b.part("J", "J-WTB-5", "codeur de façade", "Le codeur : A, commun, B, bouton, retour du bouton", { edge: true }).part("C", "C-0603", "100 nF", "Découplage", { near: "J" });
    for (const k of ["A", "B", "S"]) b.part(`RU${k}`, "R-0603", ohm(r), `Rappel au + de la voie ${k === "S" ? "bouton" : k}`, { near: "J" }).part(`RF${k}`, "R-0603", ohm(r), `Filtre de la voie ${k === "S" ? "bouton" : k}`, { near: `RU${k}` }).part(`CF${k}`, "C-0603", `${fr(p.c)} nF`, `Filtre de la voie ${k === "S" ? "bouton" : k}`, { near: `RF${k}` });
    b.net("VDD", ["RUA.1", "RUB.1", "RUS.1", "C.1"], pw(p.vdd, 0.002)).net("GND", ["J.2", "J.5", "CFA.2", "CFB.2", "CFS.2", "C.2"], GND);
    b.net("RAW_A", ["J.1", "RUA.2", "RFA.1"]).net("A", ["RFA.2", "CFA.1"]).net("RAW_B", ["J.3", "RUB.2", "RFB.1"]).net("B", ["RFB.2", "CFB.1"]).net("RAW_SW", ["J.4", "RUS.2", "RFS.1"]).net("SW", ["RFS.2", "CFS.1"]);
    b.port("VDD", "VDD", "power_in", railName(p.vdd)).port("GND", "GND", "gnd", "GND").port("A", "A", "out", "DIN", { pool: true }).port("B", "B", "out", "DIN", { pool: true }).port("SW", "SW", "out", "DIN", { pool: true });
    b.calc("Constante de temps du filtre", tau * 1e3, "ms", `Front descendant (contact fermé) : τ = Rf × C = ${ohm(r)} × ${fr(p.c)} nF = ${fr(tau * 1e3)} ms ; montant : (Ru + Rf) × C = ${fr(2 * tau * 1e3)} ms.`);
    b.calc("Vitesse la plus haute", 1 / (20 * tau), "Hz", `Un front par cran : les crans restent lisibles jusqu'à environ 1 / (20 τ) = ${fr(1 / (20 * tau))} crans par seconde — une main en fait rarement plus de 100.`);
    b.note("A et B sur deux broches d'une minuterie à interface de codeur quand le microcontrôleur en a une : le comptage se fait sans le logiciel.").note("Pour un codeur soudé sur la carte : footprint= son empreinte, importée ou dessinée d'après sa fiche.");
    return b.out();
  } };

export const MORE_BLOCKS = [usb_pd_sink, buck_adj, display_spi, encoder];
