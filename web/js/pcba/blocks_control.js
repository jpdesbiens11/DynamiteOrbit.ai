/* DynamiteOrbit.ai — PCBA: function blocks that compute, communicate, connect and signal. The microcontroller offers
   its pins as LAZY ports : a pin joins a net only when another block brings that net (CAN_TX, AIN0, I2C_SCL…), so an
   unused pin stays free instead of dangling on a net of its own. */

import { builder, P, eSeries, fr, ohm } from "./blocks_util.js";
import { railName, netClass } from "./netnames.js";
import { biasNetwork, RS485 } from "./rs485.js";

const pw = (v, i) => ({ class: "power", voltage: v, current: i }), GND = { class: "ground" };
const VDD = { 48: ["1", "24", "36", "48"], 32: ["1", "17"] };
/** Function of each pin a block may ask the microcontroller for : port name → [pin, net it joins, direction]. */
const MCU_PORTS = { SWDIO: ["SWDIO", "SWDIO", "bidir"], SWCLK: ["SWCLK", "SWCLK", "in"], CAN_TX: ["PA12", "CAN_TX", "out"], CAN_RX: ["PA11", "CAN_RX", "in"], I2C_SCL: ["PB6", "I2C_SCL", "out"], I2C_SDA: ["PB7", "I2C_SDA", "bidir"],
  UART_TX: ["PA9", "UART_TX", "out"], UART_RX: ["PA10", "UART_RX", "in"], RS485_DE: ["PB1", "RS485_DE", "out"], AIN0: ["PA0", "AIN0", "in"], AIN1: ["PA1", "AIN1", "in"], AIN2: ["PA2", "AIN2", "in"], AIN3: ["PA3", "AIN3", "in"],
  PWM_H: ["PA8", "PWM_H", "out"], PWM_L: ["PA7", "PWM_L", "out"], LED: ["PA15", "LED_STATUS", "out"], DOUT0: ["PB3", "DOUT0", "out"], DOUT1: ["PB4", "DOUT1", "out"], DOUT2: ["PB5", "DOUT2", "out"], IMU_INT: ["PB0", "IMU_INT", "in"],
  AIN4: ["PA4", "AIN4", "in"], AIN5: ["PA5", "AIN5", "in"], AIN6: ["PA6", "AIN6", "in"], SPI_CS: ["PB12", "SPI_CS", "out"], SPI_SCK: ["PB13", "SPI_SCK", "out"], SPI_MISO: ["PB14", "SPI_MISO", "in"], SPI_MOSI: ["PB15", "SPI_MOSI", "out"],
  AIN7: ["PA7", "AIN7", "in"], AIN8: ["PB0", "AIN8", "in"],      // PA7 and PB0 also carry PWM_L and IMU_INT : a board uses one function per pin
  UART2_TX: ["PB10", "UART2_TX", "out"], UART2_RX: ["PB11", "UART2_RX", "in"], PWM_A: ["PB8", "PWM_A", "out"], PWM_B: ["PB9", "PWM_B", "out"], DIN0: ["PC13", "DIN0", "in"], DIN1: ["PC14", "DIN1", "in"], DIN2: ["PC15", "DIN2", "in"], DOUT3: ["PB2", "DOUT3", "out"],
  /* more discrete pins for a central BMS (JP, 27 novembre 2026 : présence, acquittement, ventilateur, avertisseur, témoins jaune et rouge) — on PB10 to PB15,
     which the second UART and the SPI also carry : a board uses one function per pin */
  DIN3: ["PB12", "DIN3", "in", 1], DIN4: ["PB13", "DIN4", "in", 1], DOUT4: ["PB14", "DOUT4", "out", 1], DOUT5: ["PB15", "DOUT5", "out", 1], LED_WARN: ["PB10", "LED_WARN", "out", 1], LED_FAULT: ["PB11", "LED_FAULT", "out", 1] };      // 1 : a SPARE pin — it gives way to the SPI and the second UART (pcba/synth.js bindLazy)
const ONLY48 = /^(PB2|PB[89]|PB1[0-5]|PC1[3-5])$/;                 // pins the 32-lead package does not have

/* the STM32G0B1CBT6 (a PCBA review, 29 novembre 2026 : a part that can be ordered, with CAN FD — the generic 48-lead part has the pin-out of a
   microcontroller without it) : its own pins, read in its datasheet ; one supply pin and VBAT on VDD, VREF+ fed through a ferrite, no BOOT0
   resistor (PA14 is SWCLK and BOOT0 : the boot comes from the option bytes). The other ports are the same names : the board is drawn the same. */
function g0b1(p) {
  const b = builder(), gnd = ["U.VSS", "CD1.2", "CB.2", "CA1.2", "CA2.2", "CR.2"];
  b.part("U", "U-MCU-G0B1-LQFP48", "STM32G0B1CBT6", "Calcule, mesure, commande et parle en CAN FD", { nc: ["PC6", "PC7", "PD0", "PD1", "PD2", "PD3", ...(p.xtal ? [] : ["OSC_IN", "OSC_OUT"])] });
  b.part("CD1", "C-0603", "100 nF", "Découplage de VDD (broche 6)", { near: "U", pin: "6" }).part("CB", "C-0805", "4,7 µF", "Réserve locale", { near: "U" }).part("FB", "FB-0603", "600 Ω à 100 MHz", "Isole la référence du convertisseur", { near: "U" });
  b.part("CA1", "C-0603", "1 µF", "Découplage de VREF+", { near: "U", pin: "5" }).part("CA2", "C-0603", "10 nF", "Découplage de VREF+", { near: "U", pin: "5" });
  b.part("RR", "R-0603", "10 kΩ", "Rappel de la remise à zéro", { near: "U" }).part("CR", "C-0603", "100 nF", "Filtre la remise à zéro", { near: "U" });
  b.net("VDD", ["U.VDD", "U.VBAT", "CD1.1", "CB.1", "FB.1", "RR.1"], pw(p.vdd, 0.05)).net("VREF", ["U.VREF", "FB.2", "CA1.1", "CA2.1"], pw(p.vdd, 0.002)).net("NRST", ["U.NRST", "RR.2", "CR.1"]);
  if (p.xtal) {
    const cx = eSeries(2 * ((+p.cl || 10) - 3) * 1e-12, "E24") * 1e12;
    b.part("Y", "Y-3225", `${fr(p.xtal)} MHz${+p.cl ? ` ${fr(+p.cl)} pF` : ""}`, "Base de temps (CAN FD : un quartz, pas l'oscillateur interne)", { near: "U" }).part("CX1", "C-0603", `${fr(cx)} pF`, "Charge du quartz", { near: "Y" }).part("CX2", "C-0603", `${fr(cx)} pF`, "Charge du quartz", { near: "Y" });
    b.calc("Condensateurs de charge du quartz", cx, "pF", `C = 2 × (CL − Cparasite) = 2 × (${fr(+p.cl || 10)} − 3) pF = ${fr(2 * ((+p.cl || 10) - 3))} pF → ${fr(cx)} pF.`);
    b.net("OSC_IN", ["U.OSC_IN", "Y.X1", "CX1.1"]).net("OSC_OUT", ["U.OSC_OUT", "Y.X2", "CX2.1"]); gnd.push("Y.GND", "CX1.2", "CX2.2");
  }
  b.net("GND", gnd, GND);
  b.port("VDD", "VDD", "power_in", railName(p.vdd)).port("GND", "GND", "gnd", "GND").port("NRST", "NRST", "bidir", "RESET_N");
  for (const [name, [pin, net, dir, spare]] of Object.entries(MCU_PORTS)) b.port(name, null, dir, net, { lazy: true, pin: `U.${pin}`, ...(spare ? { spare: true } : {}) });
  b.calc("Découplage", 1, "", "STM32G0B1 en LQFP48 : une seule broche VDD/VDDA (6) — 100 nF contre elle et 4,7 µF de réserve ; VREF+ (5) par une ferrite, 1 µF et 10 nF. Fiche DS13560 Rev 1 : la fiche fait foi.");
  b.calc("Remise à zéro", 1, "ms", "τ = R C = 10 kΩ × 100 nF = 1 ms ; NRST est PF2 sur ce boîtier.");
  b.note("Le démarrage se règle par les option bytes (nBOOT_SEL) : PA14 est aussi SWCLK, aucune résistance de BOOT0.").note("FDCAN1 sur PA11 / PA12, USART1 sur PA9 / PA10, I2C1 sur PB6 / PB7 : à confirmer dans la table des fonctions alternatives au moment du logiciel.");
  return b.out();
}
/* the TI MSPM0G3507 in its 48-lead LQFP (PT) — a CPU of the software library : its pins read in SLASEX6C
   (table 6-2) ; what each function of the board takes : CAN-FD on PA12 / PA13, UART0 on PA10 / PA11, I2C0 on PA0 / PA1 (open drain), the analog
   inputs on ADC0 (A0_0 to A0_3, A0_7), the discrete pins where nothing else is asked. Supply : 10 µF and 0,1 µF on VDD, 0,47 µF on VCORE, NRST pulled
   up by 47 kΩ with 10 nF (datasheet p. 76). PA18 starts the bootloader when high at reset : held low. */
const MSPM0_PORTS = { SWDIO: ["SWDIO", "SWDIO", "bidir"], SWCLK: ["SWCLK", "SWCLK", "in"], CAN_TX: ["PA12", "CAN_TX", "out"], CAN_RX: ["PA13", "CAN_RX", "in"], I2C_SCL: ["PA1", "I2C_SCL", "out"], I2C_SDA: ["PA0", "I2C_SDA", "bidir"],
  UART_TX: ["PA10", "UART_TX", "out"], UART_RX: ["PA11", "UART_RX", "in"], RS485_DE: ["PB2", "RS485_DE", "out"], AIN0: ["PA27", "AIN0", "in"], AIN1: ["PA26", "AIN1", "in"], AIN2: ["PA25", "AIN2", "in"], AIN3: ["PA24", "AIN3", "in"],
  AIN4: ["PA22", "AIN4", "in"], AIN5: ["PB24", "AIN5", "in"], AIN6: ["PB20", "AIN6", "in"], AIN7: ["PB17", "AIN7", "in"], AIN8: ["PB18", "AIN8", "in"], LED: ["PA7", "LED_STATUS", "out"], LED_WARN: ["PA8", "LED_WARN", "out"], LED_FAULT: ["PA9", "LED_FAULT", "out"],
  DOUT0: ["PB3", "DOUT0", "out"], DOUT1: ["PB19", "DOUT1", "out"], DOUT2: ["PA3", "DOUT2", "out"], DOUT3: ["PB15", "DOUT3", "out"], DOUT4: ["PB16", "DOUT4", "out"], DOUT5: ["PA4", "DOUT5", "out"],
  DIN0: ["PB6", "DIN0", "in"], DIN1: ["PB7", "DIN1", "in"], DIN2: ["PB8", "DIN2", "in"], DIN3: ["PB9", "DIN3", "in"], DIN4: ["PB14", "DIN4", "in"],
  /* the Rover interface board (v0.284.0) : the two channels of ONE advanced timer for a servo and an ESC at the same 50 Hz — TIMA1_C0 on PA15 (pin 30),
     TIMA1_C1 on PA16 (pin 31), both pin function 5 ; the interrupt of an IMU on PA17 (pin 32, « standard with wake »). SLASEX6C, table 6-2 p. 11 and
     § 8.29, table 8-16 p. 69–70 (TIMA1 : two CC channels), read 30 novembre 2026. DIN0 / DIN1 / DIN4 (PB6, PB7, PB14) are TIMG8_C0, TIMG8_C1 and
     TIMG8_IDX : the quadrature encoder interface of TIMG8 (the only timer with QEI, table 8-16) — a wheel encoder goes there */
  PWM_A: ["PA15", "PWM_A", "out"], PWM_B: ["PA16", "PWM_B", "out"], IMU_INT: ["PA17", "IMU_INT", "in"] };
function mspm0(p) {
  /* aref : an external reference on VREF+ (PA23, pin 43) for both ADCs, VREF- (PA21, pin 39) to ground — SLASEX6C table 6-2 and § 7 (ADC : VR+
     from the external reference pin, 1,4 V to VDD) ; asked by a board that reads a voltage to a few millivolts (a cell block board, 29 novembre 2026) */
  const aref = +p.aref > 0, b = builder(), gnd = ["U.VSS", "CD1.2", "CB.2", "CC.2", "CR.2", "RBSL.2", ...(aref ? ["U.PA21", "CVR.2"] : [])];
  /* rxpin : UART0_RX on PA11 (pin 19) or PA31 (pin 5) — both are UART0_RX in SLASEX6C, table 6-2 ; the board takes the one its routing
     reaches ; the other one is left free */
  const rx = String(p.rxpin || "").toUpperCase() === "PA31" ? "PA31" : "PA11";
  b.part("U", "U-MCU-MSPM0-LQFP48", "MSPM0G3507SPTR", "Calcule, mesure, commande et communique", { nc: ["PA2", "PA14", ...(aref ? [] : ["PA21", "PA23"]), "PA28", rx === "PA31" ? "PA11" : "PA31", ...(p.xtal ? [] : ["OSC_IN", "OSC_OUT"])] });
  if (aref) { b.part("CVR", "C-0603", "1 µF", "Découplage de VREF+ (broche 43), contre la broche", { near: "U", pin: "43" }); b.net("AREF", ["U.PA23", "CVR.1"], pw(+p.aref, 0.002)).port("AREF", "AREF", "power_in", `${railName(+p.aref)}_REF`);
    b.calc("Référence du convertisseur", +p.aref, "V", `VREF+ externe de ${fr(+p.aref)} V sur la broche 43, VREF- à la masse : elle doit rester entre 1,4 V et VDD (${fr(p.vdd)} V) — SLASEX6C, caractéristiques de l'ADC ; 1 µF contre la broche, comme la mesure de la fiche.`); }
  b.part("CD1", "C-0603", "100 nF", "Découplage de VDD (broche 6)", { near: "U", pin: "6" }).part("CB", "C-0805", "10 µF", "Réserve de VDD (fiche : 10 µF et 0,1 µF)", { near: "U" }).part("CC", "C-0603", "470 nF", "VCORE (broche 48) : 0,47 µF, la fiche", { near: "U", pin: "48" });
  b.part("RR", "R-0603", "47 kΩ", "NRST tirée à VDD (fiche : 47 kΩ)", { near: "U" }).part("CR", "C-0603", "10 nF", "Filtre de NRST (fiche : 10 nF)", { near: "U" }).part("RBSL", "R-0603", "10 kΩ", "PA18 tenue basse : le chargeur (BSL) ne démarre pas tout seul", { near: "U" });
  b.net("VDD", ["U.VDD", "CD1.1", "CB.1", "RR.1"], pw(p.vdd, 0.05)).net("VCORE", ["U.VCORE", "CC.1"]).net("NRST", ["U.NRST", "RR.2", "CR.1"]).net("BSL", ["U.PA18", "RBSL.1"]);
  if (p.xtal) {
    const cx = eSeries(2 * ((+p.cl || 10) - 3) * 1e-12, "E24") * 1e12;
    b.part("Y", "Y-3225", `${fr(p.xtal)} MHz${+p.cl ? ` ${fr(+p.cl)} pF` : ""}`, "Base de temps (CAN-FD : un quartz, HFXT)", { near: "U" }).part("CX1", "C-0603", `${fr(cx)} pF`, "Charge du quartz", { near: "Y" }).part("CX2", "C-0603", `${fr(cx)} pF`, "Charge du quartz", { near: "Y" });
    b.net("OSC_IN", ["U.OSC_IN", "Y.X1", "CX1.1"]).net("OSC_OUT", ["U.OSC_OUT", "Y.X2", "CX2.1"]); gnd.push("Y.GND", "CX1.2", "CX2.2");
    b.calc("Condensateurs de charge du quartz", cx, "pF", `C = 2 × (CL − Cparasite) = 2 × (${fr(+p.cl || 10)} − 3) pF → ${fr(cx)} pF.`);
  }
  b.net("GND", gnd, GND);
  b.port("VDD", "VDD", "power_in", railName(p.vdd)).port("GND", "GND", "gnd", "GND").port("NRST", "NRST", "bidir", "RESET_N");
  for (const [name, [pin, net, dir]] of Object.entries(MSPM0_PORTS)) b.port(name, null, dir, net, { lazy: true, pin: `U.${name === "UART_RX" ? rx : pin}` });
  b.calc("Découplage", 1, "", "MSPM0G3507 en LQFP48 : VDD (6) avec 10 µF et 0,1 µF, VCORE (48) avec 0,47 µF ; NRST par 47 kΩ et 10 nF. Fiche SLASEX6C, p. 76 : la fiche fait foi.");
  b.note("SWD : SWDIO broche 34 (PA19), SWCLK broche 35 (PA20) ; NRST broche 4.").note("PA0 et PA1 sont à drain ouvert (I2C0) : les rappels sont sur le bus.").note("Les fonctions des broches viennent du tableau 6-2 : le logiciel les règle par le SDK du fabricant.");
  return b.out();
}
const mcu = { id: "mcu", name: "Microcontrôleur", category: "Calculer", function: "Calculer et piloter : microcontrôleur 32 bits, {pins} broches", desc: "Cœur, découplage par broche d'alimentation, quartz, remise à zéro, mode de démarrage.",
  params: { pins: P("Boîtier", "broches", 48, 32, 48, { options: [32, 48] }), xtal: P("Quartz (0 = aucun)", "MHz", 8, 0, 25), vdd: P("Alimentation", "V", 3.3, 1.8, 3.6),
    vdda: P("VDDA par une référence de tension externe", "", 0, 0, 1, { options: [0, 1], labels: ["non", "oui"] }),
    part: P("Référence (vide = générique ; « mspm0g3507 » : TI MSPM0G3507SPTR ; « g0b1 » : STM32G0B1CBT6 ; une autre : écrite sur le générique)", "", "", null, null, { text: true, known: ["", "mspm0g3507", "g0b1"] }), cl: P("Capacité de charge du quartz (0 = 10 pF)", "pF", 0, 0, 30),
    aref: P("Référence externe sur VREF+ (MSPM0, 0 = aucune)", "V", 0, 0, 3.6), rxpin: P("MSPM0 : broche de UART0_RX (PA11 ou PA31)", "", "PA11", null, null, { text: true }) },
  build(p) {
    if (String(p.part || "").toLowerCase() === "g0b1") return g0b1(p);
    if (String(p.part || "").toLowerCase() === "mspm0g3507") return mspm0(p);
    /* vdda : the analog supply — the full scale of the converter — taken from a precision reference instead of the digital rail (a PCBA review,
       29 novembre 2026 : a cell block voltage read to a few millivolts) ; the ferrite still filters it */
    const ref = +p.vdda === 1;
    const b = builder(), n = +p.pins === 32 ? 32 : 48, vdd = VDD[n], gnd = ["U.VSS", ...(n === 48 ? ["U.VSSA"] : []), "CB.2", "CA1.2", "CA2.2", "CR.2", "RB.2"];
    b.part("U", `U-MCU-LQFP${n}`, "", "Calcule, mesure et commande", p.xtal ? {} : { nc: ["OSC_IN", "OSC_OUT"] });
    vdd.forEach((pin, i) => { b.part(`CD${i + 1}`, "C-0603", "100 nF", `Découplage de la broche ${pin}`, { near: "U", pin }); gnd.push(`CD${i + 1}.2`); });
    b.part("CB", "C-0805", "4,7 µF", "Réserve locale", { near: "U" }).part("FB", "FB-0603", "600 Ω à 100 MHz", "Isole l'alimentation analogique", { near: "U" });
    const vdda = n === 48 ? "9" : "5";
    b.part("CA1", "C-0603", "1 µF", "Découplage analogique", { near: "U", pin: vdda }).part("CA2", "C-0603", "10 nF", "Découplage analogique", { near: "U", pin: vdda });
    b.part("RR", "R-0603", "10 kΩ", "Rappel de la remise à zéro", { near: "U" }).part("CR", "C-0603", "100 nF", "Filtre la remise à zéro", { near: "U" }).part("RB", "R-0603", "10 kΩ", "Démarrage sur la mémoire programme", { near: "U" });
    b.net("VDD", ["U.VDD", ...vdd.map((_, i) => `CD${i + 1}.1`), "CB.1", ...(ref ? [] : ["FB.1"]), "RR.1"], pw(p.vdd, 0.15)).net("VDDA", ["U.VDDA", "FB.2", "CA1.1", "CA2.1"], pw(p.vdd, 0.02));
    if (ref) b.net("AREF", ["FB.1"], pw(p.vdd, 0.003)).port("AREF", "AREF", "power_in", `${railName(p.vdd)}_REF`);
    b.net("NRST", ["U.NRST", "RR.2", "CR.1"]).net("BOOT0", ["U.BOOT0", "RB.1"]);
    if (p.xtal) {
      b.part("Y", "Y-3225", `${fr(p.xtal)} MHz`, "Base de temps", { near: "U" }).part("CX1", "C-0603", "15 pF", "Charge du quartz", { near: "Y" }).part("CX2", "C-0603", "15 pF", "Charge du quartz", { near: "Y" });
      b.net("OSC_IN", ["U.OSC_IN", "Y.X1", "CX1.1"]).net("OSC_OUT", ["U.OSC_OUT", "Y.X2", "CX2.1"]); gnd.push("Y.GND", "CX1.2", "CX2.2");
      b.calc("Condensateurs de charge du quartz", 15, "pF", "C = 2 × (CL − Cparasite) = 2 × (10 − 3) pF = 14 pF → 15 pF.");
    }
    b.net("GND", gnd, GND);
    b.port("VDD", "VDD", "power_in", railName(p.vdd)).port("GND", "GND", "gnd", "GND").port("NRST", "NRST", "bidir", "RESET_N");
    for (const [name, [pin, net, dir, spare]] of Object.entries(MCU_PORTS)) if (n === 48 || !ONLY48.test(pin)) b.port(name, null, dir, net, { lazy: true, pin: `U.${pin}`, ...(spare ? { spare: true } : {}) });
    b.calc("Découplage", vdd.length, "", `Un condensateur de 100 nF par broche d'alimentation (${vdd.length}) et 4,7 µF de réserve.`);
    if (ref) b.calc("Pleine échelle du convertisseur", p.vdd, "V", `VDDA = la référence externe, ${fr(p.vdd)} V : la pleine échelle du convertisseur a sa précision. VDDA et VDD restent à moins de 300 mV l'un de l'autre, à la mise sous tension comme en service (règle de la famille courante — la fiche du microcontrôleur monté fait foi).`);
    b.calc("Remise à zéro", 1, "ms", "τ = R C = 10 kΩ × 100 nF = 1 ms : filtre les parasites sans retarder le démarrage.");
    b.note("Chaque condensateur de 100 nF contre sa broche d'alimentation, retour direct au plan de masse.").note("Quartz et ses condensateurs contre les broches d'oscillateur ; aucun signal dessous.").note("Connecteur de programmation accessible carte montée.");
    return b.out();
  } };

const can = { id: "can", name: "Interface CAN", category: "Communiquer", function: "Communiquer sur le bus CAN", desc: "Émetteur-récepteur, terminaison scindée, protection des lignes.",
  params: { term: P("Terminaison 120 Ω", "", 1, 0, 2, { options: [1, 0, 2], labels: ["oui", "non", "en option, non montée"] }), choke: P("Inductance de mode commun", "", 0, 0, 1, { options: [0, 1], labels: ["non", "oui"] }), vio: P("Tension logique", "V", 3.3, 1.8, 5) },
  build(p) {
    const b = builder(), t = +p.term >= 1, dnp = +p.term === 2 ? { dnp: true } : {}, c = +p.choke === 1, bus = { voltage: 24 };      // 2 : the footprints are there, the parts are not fitted — the module at an end of the bus fits them
    b.part("U", "U-CAN-SOIC8", "", "Traduit les niveaux logiques en niveaux du bus").part("CV", "C-0603", "100 nF", "Découplage 5 V", { near: "U" }).part("CIO", "C-0603", "100 nF", "Découplage logique", { near: "U" });
    b.part("D", "D-TVS-CAN-SOT23", "24 V", "Protège les deux lignes");
    b.net("VCC", ["U.VCC", "CV.1"], pw(5, 0.08)).net("VIO", ["U.VIO", "CIO.1"], pw(p.vio, 0.01)).net("GND", ["U.GND", "U.STB", "CV.2", "CIO.2", "D.GND"], GND).net("TXD", ["U.TXD"]).net("RXD", ["U.RXD"]);
    if (c) { b.part("LC", "L-CMC-4532", "51 µH", "Filtre le mode commun", { near: "U" }); b.net("CANH_IC", ["U.CANH", "LC.1"], bus).net("CANL_IC", ["U.CANL", "LC.2"], bus).net("CANH", ["LC.4", "D.IO1"], bus).net("CANL", ["LC.3", "D.IO2"], bus); }
    else b.net("CANH", ["U.CANH", "D.IO1"], bus).net("CANL", ["U.CANL", "D.IO2"], bus);
    if (t) {
      b.part("RT1", "R-1206", "60,4 Ω 1 %", "Demi-terminaison", dnp).part("RT2", "R-1206", "60,4 Ω 1 %", "Demi-terminaison", { near: "RT1", ...dnp }).part("CT", "C-0603", "4,7 nF", "Point milieu de la terminaison", { near: "RT1", ...dnp });
      b.net("CANH", ["RT1.1"]).net("CANL", ["RT2.1"]).net("TERM", ["RT1.2", "RT2.2", "CT.1"]).net("GND", ["CT.2"]);
      b.calc("Terminaison", 120.8, "Ω", `2 × 60,4 Ω = 120,8 Ω entre les lignes ; le point milieu à la masse par 4,7 nF filtre le mode commun au-delà de 1 / (2π × 30 Ω × 4,7 nF) ≈ 1,1 MHz.${dnp.dnp ? " En option, non montée (DNP) : un bus CAN n'a que deux terminaisons, aux deux bouts ; plusieurs modules sur le même bus — on ne la monte que sur celui du bout." : ""}`);
    }
    b.port("VCC", "VCC", "power_in", "+5V").port("VIO", "VIO", "power_in", railName(p.vio)).port("GND", "GND", "gnd", "GND");
    b.port("TXD", "TXD", "in", "CAN_TX").port("RXD", "RXD", "out", "CAN_RX").port("CANH", "CANH", "bidir", "CAN_H").port("CANL", "CANL", "bidir", "CAN_L");
    b.note("CAN_H et CAN_L routées ensemble, même longueur, jusqu'au connecteur.").note("Protection des lignes contre le connecteur, avant l'émetteur-récepteur.");
    return b.out();
  } };

/* RS-485, the whole link on the board : the transceiver, the pull that keeps its driver off at reset, the series resistors and the
   suppressor at the connector, the termination, the bias that holds an idle bus, the terminal block. Values : pcba/rs485.js, each
   with the page it was read on ; the bias is sized for the supply of the block, less 5 %. */
const yes = (def) => ({ options: def ? [1, 0] : [0, 1], labels: def ? ["oui", "non"] : ["non", "oui"] });
const rs485 = { id: "rs485", name: "Interface RS-485", category: "Communiquer", function: "Communiquer en RS-485 demi-duplex", desc: "Émetteur-récepteur, terminaison, polarisation du bus au repos, protection des lignes, bornier du bus.",
  params: { term: P("Terminaison de ligne", "", 1, 0, 1, yes(1)), bias: P("Polarisation du bus au repos (failsafe)", "", 0, 0, 1, yes(0)), prot: P("Protection des lignes", "", 1, 0, 1, yes(1)), conn: P("Bornier du bus sur la carte", "", 1, 0, 1, yes(1)), nodes: P("Nœuds sur le bus", "", 8, 2, 256), iso: P("Côté bus isolé (alimenté par le faisceau)", "", 0, 0, 1, yes(0)), vdd: P("Alimentation", "V", 3.3, 3, 5) },
  build(p) {
    const b = builder(), term = +p.term === 1, bias = +p.bias === 1, prot = +p.prot !== 0, conn = +p.conn !== 0, bus = { voltage: 12 }, LA = prot ? "BUS_A" : "A", LB = prot ? "BUS_B" : "B", nodes = Math.max(2, +p.nodes || 8);
    b.part("U", "U-RS485-SOIC8", "", "Traduit l'UART en paire différentielle").part("C", "C-0603", "100 nF", "Découplage", { near: "U" }).part("RDE", "R-0603", "10 kΩ", "Tient l'émetteur coupé tant que le microcontrôleur n'a pas démarré", { near: "U" });
    b.net("VCC", ["U.VCC", "C.1"], pw(p.vdd, 0.06)).net("GND", ["U.GND", "C.2", "RDE.2"], GND).net("DI", ["U.DI"]).net("RO", ["U.RO"]).net("DE", ["U.DE", "U.RE_N", "RDE.1"]).net("A", ["U.A"], bus).net("B", ["U.B"], bus);
    if (prot) { b.part("RSA", "R-1206", "10 Ω", "Limite le courant d'une surtension sur A (résistance tenant l'impulsion)", { near: "U" }).part("RSB", "R-1206", "10 Ω", "Limite le courant d'une surtension sur B (résistance tenant l'impulsion)", { near: "RSA" }).part("D", "D-TVS-485-SOT23", "12 V", "Écrête les deux lignes, au plus près du bornier");
      b.net("A", ["RSA.1"]).net("B", ["RSB.1"]).net(LA, ["RSA.2", "D.IO1"], bus).net(LB, ["RSB.2", "D.IO2"], bus).net("GND", ["D.GND"]); }
    const N = bias ? biasNetwork({ vs: 0.95 * p.vdd, loads: nodes / 8 }) : null;
    if (term) { b.part("RT", "R-1206", N ? `${fr(N.rt2Std)} Ω 1 %` : "120 Ω 1 %", "Terminaison de ligne", { near: prot ? "D" : "U" }); b.net(LA, ["RT.1"]).net(LB, ["RT.2"]); }
    if (N) { b.part("RBU", "R-0603", `${fr(N.rbStd)} Ω 1 %`, "Polarisation : tire A vers l'alimentation", { near: prot ? "D" : "U" }).part("RBD", "R-0603", `${fr(N.rbStd)} Ω 1 %`, "Polarisation : tire B vers la masse", { near: "RBU" });
      b.net("VCC", ["RBU.1"]).net(LA, ["RBU.2"]).net(LB, ["RBD.1"]).net("GND", ["RBD.2"]);
      b.calc("Résistances de polarisation", N.rbStd, "Ω", `RB = (VS / VAB + 1) / (1 / 375 Ω + 4 / 120 Ω) = ${fr(N.rb, 4)} Ω pour tenir 0,25 V avec ${fr(0.95 * p.vdd)} V (l'alimentation moins 5 %)${N.rbStd > N.rb ? ` — relevée à ${fr(N.rbStd)} Ω : en dessous, la polarisation ne laisserait pas au bus les ${fr(nodes / 8)} charges unitaires de ses ${nodes} nœuds` : `, valeur normalisée juste en dessous : ${fr(N.rbStd)} Ω`}. Formule : Renesas AN1986, éq. 6 ; TI SLYT324, éq. 6.`);
      b.calc("Tension du bus au repos", +N.idle.toFixed(3), "V", `A − B quand personne n'émet, à ${fr(0.95 * p.vdd)} V : ${N.short ? "SOUS les 0,25 V visés — un récepteur à seuil décalé (failsafe intégré) reste nécessaire, ou une polarisation alimentée en 5 V" : "au-dessus du seuil de 0,2 V du récepteur, avec une marge de bruit"}.`);
      b.calc("Charges unitaires laissées au bus", +N.left.toFixed(1), "", `12 kΩ × (1 / 375 Ω − 1 / RB) : ce qui reste des ${RS485.unitLoads} charges unitaires une fois la polarisation posée — ${nodes} nœuds comptés à 1/8 de charge chacun en prennent ${fr(nodes / 8)} (à vérifier sur la fiche du composant monté).`);
      if (term) b.calc("Terminaison de ce bout", N.rt2Std, "Ω", `RT ∥ 2 × RB = 120 Ω donne ${fr(N.rt2, 4)} Ω, valeur normalisée ${fr(N.rt2Std)} Ω : la polarisation compte dans l'impédance vue par le câble.`); }
    if (conn) { b.part("J", "J-TB-3-5.08", "", "Bornier du bus : 1 = A (D1), 2 = B (D0), 3 = commun", { edge: true }); b.net(LA, ["J.1"]).net(LB, ["J.2"]).net("GND", ["J.3"]); }
    const iso = +p.iso === 1, I = (s) => (iso ? `ISO_${s}` : s);      // isolated : the transceiver lives on the bus side, behind an isolator, powered by the harness
    b.port("VCC", "VCC", "power_in", iso ? `${railName(p.vdd)}_ISO` : railName(p.vdd)).port("GND", "GND", "gnd", iso ? "GND_ISO" : "GND").port("DI", "DI", "in", I("UART_TX")).port("RO", "RO", "out", I("UART_RX")).port("DE", "DE", "in", I("RS485_DE")).port("A", LA, "bidir", "RS485_A").port("B", LB, "bidir", "RS485_B");
    if (iso) b.note("Côté bus isolé : l'émetteur-récepteur, sa protection et son bornier sont sur la masse du bus (GND_ISO), alimentés par le faisceau ; la barrière est celle de l'isolateur qui le relie au microcontrôleur.");
    b.note("A et B routées ensemble, côte à côte et de même longueur, sur la couche du dessus, au-dessus d'un plan de masse continu — sans via si possible.").note("Écrêteur et résistances série au plus près du bornier ; l'émetteur-récepteur près du bornier lui aussi : la dérivation (stub) reste courte.")
      .note("Terminaison seulement aux deux bouts du câble ; polarisation à UN seul endroit du bus — d'habitude chez le maître.").note("Noms : la broche A du circuit monte quand DI est à 1 ; c'est la ligne D1 de MODBUS (« B » dans la norme), et la broche B est D0. Vérifier sur la fiche du composant monté avant de croiser deux fils.");
    return b.out();
  } };

const conn_swd = { id: "conn_swd", name: "Connecteur de programmation", category: "Tester", function: "Programmer et déboguer le microcontrôleur", desc: "Connecteur 2 × 5 au pas de 1,27 mm : référence de tension, SWDIO, SWCLK, remise à zéro.",
  params: { vdd: P("Tension de référence", "V", 3.3, 1.8, 5), smd: P("Embase CMS (montée avec les autres composants)", "", 0, 0, 1, yes(0)) },
  build(p) {
    const b = builder();      // smd : the surface-mount header (J-SWD-2x05-SMD), fitted by the assembler with the rest ; the through-hole one stays the default
    b.part("J", +p.smd === 1 ? "J-SWD-2x05-SMD" : "J-SWD-2x05", "", "Liaison avec la sonde de programmation", { nc: ["6", "7", "8"] });
    b.net("VREF", ["J.1"], pw(p.vdd, 0.01)).net("SWDIO", ["J.2"]).net("SWCLK", ["J.4"]).net("NRST", ["J.10"]).net("GND", ["J.3", "J.5", "J.9"], GND);
    b.port("VREF", "VREF", "power_in", railName(p.vdd)).port("SWDIO", "SWDIO", "bidir", "SWDIO").port("SWCLK", "SWCLK", "out", "SWCLK").port("NRST", "NRST", "bidir", "RESET_N").port("GND", "GND", "gnd", "GND");
    b.note("Connecteur accessible carte montée dans son boîtier ; broche 1 repérée en sérigraphie.");
    return b.out();
  } };

const HDR = [2, 3, 4, 5, 6, 8];
function connector(id, name, fn, desc, def, comp, more = null) {
  return { id, name, category: "Raccorder", function: fn, desc, params: { signals: P("Signaux, dans l'ordre des broches", "", def, null, null, { text: true }), ...(more || {}) },
    build(p) {
      const b = builder(), sig = String(p.signals || "").split(",").map((s) => s.trim().toUpperCase()), part = comp(sig.length, p), count = part.count, nc = [];
      if (part.note) b.note(part.note);
      b.part("J", part.id, "", "Liaison vers l'extérieur de la carte", { edge: true });
      for (let i = 1; i <= count; i++) {
        const s = sig[i - 1];
        if (!s || s === "NC") { nc.push(String(i)); continue; }
        b.net(`P${i}`, [`J.${i}`], { class: netClass(s), voltage: /^\+(\d+)V/.test(s) ? +/^\+(\d+)V/.exec(s)[1] : 0 }).port(`P${i}`, `P${i}`, "bidir", s);
      }
      const out = b.out(); out.parts[0].nc = nc;
      out.notes.push("Connecteur au bord de la carte, sens d'enfichage dégagé ; broche 1 repérée en sérigraphie.");
      return out;
    } };
}
/* conn_io (JP, 5 décembre 2026 : « 8 signaux donnent une barrette 1 × 8 au lieu d'un 2 × 4 ») : layout « 2x4 » (or « 1x8 »), pitch and mount are the
   designer's ; the header is the trade one when it exists (1 row, 2,54 mm, through-hole), else made from its generated land pattern (pcba/footprint_gen.js) */
const conn_io = connector("conn_io", "Connecteur d'entrées-sorties", "Raccorder la carte : {signals}", "Barrette, une broche par signal : une ou deux rangées, au pas et en pose choisis.", "CAN_H,CAN_L,+24V_IN,GND",
  (n, p) => {
    const m = /^([12])\s*[x×]\s*(\d+)$/i.exec(String(p.layout || "").trim()), pitch = +p.pitch || 2.54, smd = String(p.mount || "").toLowerCase() === "smd";
    if (!m && pitch === 2.54 && !smd) { const k = HDR.find((x) => x >= n) || 8; return { id: `J-HDR-1x${String(k).padStart(2, "0")}`, count: k }; }
    const rows = m ? +m[1] : 1, cols = m ? +m[2] : n, count = rows * cols, pt = pitch.toFixed(2), name = `HDR-${rows}x${String(cols).padStart(2, "0")}-P${pt}${rows === 2 && smd ? `-R${(2 * pitch).toFixed(2)}` : ""}-${smd ? "SMD" : "THT"}`;
    return { id: `J-${name}`, count, note: count < n ? `${n} signaux pour ${count} broches (${rows} × ${cols}) : les derniers ne sont pas raccordés — agrandissez la barrette.` : `Barrette ${rows} × ${cols}, pas de ${String(pitch).replace(".", ",")} mm, ${smd ? "CMS" : "traversante"} : empreinte générée (${name}).` };
  }, { layout: P("Rangées × broches (vide = une rangée, la plus courte qui suffit)", "", "", null, null, { text: true }), pitch: P("Pas", "mm", 2.54, 1.27, 2.54, { options: [2.54, 2.0, 1.27] }), mount: P("Pose (tht ou smd)", "", "tht", null, null, { text: true }) });
const conn_board = connector("conn_board", "Liaison carte à carte", "Relier la carte voisine : {signals}", "Connecteur 2 × 10 au pas de 2,54 mm.", "+12V,+12V,GND,GND,PWM_H,PWM_L,AIN0,AIN1", () => ({ id: "J-HDR-2x10", count: 20 }));

const led = { id: "led", name: "Témoin lumineux", category: "Signaler", function: "Signaler l'état par une DEL {color}", desc: "DEL et sa résistance.",
  params: { v: P("Tension de commande", "V", 3.3, 1.8, 48), i: P("Courant", "mA", 2, 0.5, 20), color: P("Couleur", "", "verte", null, null, { text: true }), vf: P("Tension directe de la DEL (0 = selon la couleur, 2 V ou 3 V)", "V", 0, 0, 4) },
  build(p) {
    /* vf : the forward voltage of the LED that is bought, written in its value (a PCBA review, 28 novembre 2026 : 680 Ω for the three colours assumes
       Vf ≈ 1,9 V ; a true green, InGaN, ≈ 3 V, would light under 0,5 mA from 3,3 V) */
    const b = builder(), vf = +p.vf || (/bleu|blanc/.test(String(p.color)) ? 3 : 2), r = eSeries(Math.max(10, (p.v - vf) / (p.i / 1000)), "E24"), i = (p.v - vf) / r;
    b.part("D", "LED-0603", +p.vf ? `${p.color || "verte"}, Vf ${fr(vf)} V` : String(p.color || "verte"), "Témoin").part("R", "R-0603", ohm(r), "Fixe le courant", { near: "D" });
    b.net("IN", ["R.1"], { voltage: p.v }).net("A", ["R.2", "D.A"]).net("GND", ["D.K"], GND);
    b.port("IN", "IN", "in", "LED_STATUS").port("GND", "GND", "gnd", "GND");
    b.calc("Résistance de la DEL", r, "Ω", `R = (V − Vf) / I = (${fr(p.v)} − ${fr(vf)}) / ${fr(p.i)} mA = ${ohm((p.v - vf) / (p.i / 1000))} → ${ohm(r)} : ${fr(i * 1000)} mA, ${fr(i * i * r * 1000)} mW.${+p.vf ? ` Vf = ${fr(vf)} V : celle de la DEL à acheter, écrite dans sa valeur ; une DEL d'une autre technologie (un vert InGaN, vers 3 V) demande une autre résistance.` : ""}`);
    return b.out();
  } };

const testNets = (p) => String(p.nets ?? "").split(",").map((s) => s.trim().toUpperCase()).filter(Boolean);
const test = { id: "test", name: "Points de test et mires", category: "Tester",
  function: (p) => (testNets(p).length ? "Rendre la carte testable et plaçable en machine" : Math.round(p.fiducials) ? "Poser les mires optiques de la machine de placement (aucun point de test)" : "Aucun point de test ni mire"),
  desc: "Un point de test par net à sonder, et les mires optiques de la machine de placement. Nets vides : les mires seules.",
  params: { nets: P("Nets à sonder (vide : aucun point de test)", "", "+5V,+3V3,GND", null, null, { text: true, empty: true }), fiducials: P("Mires", "", 3, 0, 4) },
  build(p) {
    const b = builder(), nets = testNets(p);
    nets.forEach((n, i) => { b.part(`TP${i + 1}`, "TP-1.0", n, `Accès de mesure à ${n}`); b.net(`T${i + 1}`, [`TP${i + 1}.TP`], { class: netClass(n) }).port(`T${i + 1}`, `T${i + 1}`, "bidir", n); });
    for (let i = 1; i <= Math.round(p.fiducials); i++) b.part(`FID${i}`, "FID-1.0", "", "Repère optique de placement", { corner: i });
    b.calc("Mires", Math.round(p.fiducials), "", "Trois mires non alignées par face à composants montés en surface : la machine corrige position, rotation et échelle.");
    b.note("Mires aux coins, à 3 mm au moins des bords, sans cuivre ni sérigraphie dans un rayon de 1 mm.");
    if (nets.length) b.note("Points de test sur une seule face, espacés de 2,54 mm si un lit à pointes est envisagé.");
    else b.note("Aucun net à sonder : ce bloc ne pose que des mires (une autre face, par exemple) ; les points de test sont dans un autre bloc.");
    return b.out();
  } };

export const CONTROL_BLOCKS = [conn_io, conn_board, conn_swd, mcu, can, rs485, led, test];
