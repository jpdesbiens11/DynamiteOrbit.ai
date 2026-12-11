/* DynamiteOrbit.ai — PCBA: the catalogue of real parts behind the generic classes of the trade library (pcba/library_buy.js). Every line was READ
   on its public part page at JLCPCB (https://jlcpcb.com/partdetail/<LCSC>), table « Attributes », on 5 décembre 2026, by a reading agent :
   maker, maker part number, package, value, tolerance, ratings, and the shop's label « Basic » or « Extended ». The pages date none of their
   values ; prices and stock are not kept (they move). A line whose `comp` names a class of the trade library is matched to the parts of that
   class ; a line without one is kept for reference only. Seventeen numbers guessed from memory were something else on their page (another value, package or kind) : the page wins, and what had no class here was left out.
   Fields : lcsc, maker, mpn, kind, comp, pkg, value (SI : Ω, F, H, Hz, A), tol, V, P (W), I (A), dielectric, color, jlc, note. */

export const BUY_SOURCES = {
  jlc: { title: "Pages publiques des pièces JLCPCB", url: "https://jlcpcb.com/partdetail/C25804", read: "2026-12-05", how: "page lue par un agent de lecture (tableau « Attributes » de chaque page) ; la page ne date pas ses valeurs, et ne garde ni prix ni stock ici" },
};
const UR = "UNI-ROYAL (Uniroyal Elec)", SEM = "Samsung Electro-Mechanics";
const R = (lcsc, mpn, value, pkg = "0603", P = 0.1, V = 75, maker = UR) => ({ lcsc, maker, mpn, kind: "resistor", comp: `R-${pkg}`, pkg, value, tol: 0.01, P, V, jlc: "basic" });
const C = (lcsc, mpn, value, V, dielectric, pkg = "0603", tol = 0.1, maker = SEM) => ({ lcsc, maker, mpn, kind: "capacitor", comp: `C-${pkg}`, pkg, value, tol, V, dielectric, jlc: "basic" });

export const BUY_PARTS = [
  R("C25804", "0603WAF1002T5E", 10e3), R("C21190", "0603WAF1001T5E", 1e3), R("C22775", "0603WAF1000T5E", 100), R("C23162", "0603WAF4701T5E", 4.7e3),
  R("C23186", "0603WAF5101T5E", 5.1e3), R("C4190", "0603WAF2201T5E", 2.2e3), R("C25744", "0402WGF1002TCE", 10e3, "0402", 0.0625, 50),
  R("C25803", "0603WAF1003T5E", 100e3), R("C23228", "0603WAF6800T5E", 680), R("C25819", "0603WAF4702T5E", 47e3), R("C22859", "0603WAF100JT5E", 10), R("C22936", "0603WAF100KT5E", 1),
  R("C25792", "0402WGF4702TCE", 47e3, "0402", 0.0625, 50), R("C17414", "0805W8F1002T5E", 10e3, "0805", 0.125, 150), { ...R("C114562", "RC0805FR-07200KL", 200e3, "0805", 0.125, 150, "YAGEO"), jlc: "extended" },
  C("C14663", "CC0603KRX7R9BB104", 100e-9, 50, "X7R", "0603", 0.1, "YAGEO"),
  C("C57112", "0603B103K500NT", 10e-9, 50, "X7R", "0603", 0.1, "FH (Guangdong Fenghua Advanced Tech)"), C("C1588", "CL10B102KB8NNNC", 1e-9, 50, "X7R"), C("C21117", "CL10B333KB8NNNC", 33e-9, 50, "X7R"),
  C("C1623", "CL10B474KA8NNNC", 470e-9, 25, "X7R"), C("C1644", "CL10C150JB8NNNC", 15e-12, 50, "C0G", "0603", 0.05), { ...C("C1617", "0603B391K500NT", 390e-12, 50, "X7R", "0603", 0.1, "FH (Guangdong Fenghua Advanced Tech)"), jlc: "extended" },
  C("C1779", "CL21A475KAQNNNE", 4.7e-6, 25, "X5R", "0805"), { ...C("C17024", "CL21A106KPFNNNE", 10e-6, 10, "X5R", "0805"), jlc: "extended" }, C("C13585", "CL31A106KBHNNNE", 10e-6, 50, "X5R", "1206"),
  { lcsc: "C1002", maker: "Sunlord", mpn: "GZ1608D601TF", kind: "inductor", comp: "FB-0603", pkg: "0603", I: 0.2, jlc: "basic", note: "Perle de ferrite 600 Ω à 100 MHz, 200 mA, 450 mΩ — sous le 1 A de la classe « Perle de ferrite 0603 » : non appariée d'office" },
  { lcsc: "C72038", maker: "Everlight Elec", mpn: "19-213/Y2C-CQ2R2L/3T(CY)", kind: "led", comp: "LED-0603", pkg: "0603", color: "yellow", I: 0.02, jlc: "extended", note: "Jaune 591 nm, Vf 1,7 à 2,3 V à 20 mA" }, C("C1525", "CL05B104KO5NNNC", 100e-9, 16, "X7R", "0402"),
  C("C15849", "CL10A105KB8NNNC", 1e-6, 50, "X5R"), C("C19702", "CL10A106KP8NNNC", 10e-6, 10, "X5R"), C("C15850", "CL21A106KAYNNNE", 10e-6, 25, "X5R", "0805"),
  C("C1653", "CL10C220JB8NNNC", 22e-12, 50, "C0G", "0603", 0.05), C("C1634", "CL10C100JB8NNNC", 10e-12, 50, "C0G", "0603", 0.05),
  { lcsc: "C1015", maker: "Sunlord", mpn: "GZ2012D101TF", kind: "inductor", comp: "FB-0805", pkg: "0805", I: 0.8, jlc: "basic", note: "Perle de ferrite 100 Ω à 100 MHz, 800 mA, 150 mΩ en continu" },
  { lcsc: "C2286", maker: "Hubei KENTO Elec", mpn: "KT-0603R", kind: "led", comp: "LED-0603", pkg: "0603", color: "red", I: 0.02, jlc: "basic", note: "Rouge, 615 à 630 nm, Vf 1,8 à 2,4 V à 20 mA" },
  { lcsc: "C72041", maker: "Everlight Elec", mpn: "19-217/BHC-ZL1M2RY/3T", kind: "led", comp: "LED-0603", pkg: "0603", color: "blue", jlc: "extended", note: "Bleu 465 à 475 nm (468 nm), Vf 2,8 V à 5 mA (courant d'essai de la page, lue le 6 décembre 2026 ; la page ne donne pas le courant admissible : la fiche Everlight fait foi) — une DEL InGaN : la résistance du témoin se calcule avec Vf 3 V" },
  { lcsc: "C72043", maker: "Everlight Elec", mpn: "19-217/GHC-YR1S2/3T", kind: "led", comp: "LED-0603", pkg: "0603", color: "green", I: 0.02, jlc: "extended", note: "Vert émeraude 520 à 535 nm, Vf 3,3 V à 20 mA : une DEL InGaN — sous 3,3 V elle ne s'allume pas ; la résistance du témoin se calcule avec Vf 3 V (paramètre « vf » du bloc)" },
  { lcsc: "C81598", maker: "ST (Semtech)", mpn: "1N4148W", kind: "diode", comp: null, pkg: "SOD-123", V: 75, I: 0.15, jlc: "basic", note: "Diode de commutation 75 V, 150 mA, trr 4 ns — sous la classe « 100 V » de la diode de signal SOD-123 : non appariée d'office" },
  { lcsc: "C8678", maker: "MDD (Microdiode Semiconductor)", mpn: "SS34", kind: "diode", comp: "D-SCH-SMA-40", pkg: "SMA", V: 40, I: 3, jlc: "basic", note: "Schottky 40 V, 3 A, Vf 550 mV à 3 A" },
  { lcsc: "C20917", maker: "Alpha & Omega Semicon", mpn: "AO3400A", kind: "mosfet", comp: "Q-NMOS-SOT23-P", pkg: "SOT-23", V: 30, I: 5.7, jlc: "basic", note: "MOSFET N 30 V, 5,7 A, 48 mΩ à 2,5 V, Vgs(th) 1,45 V" },
  { lcsc: "C2589", maker: "Infineon Technologies", mpn: "IRLML2502TRPBF", kind: "mosfet", comp: null, pkg: "SOT-23", V: 20, I: 4.2, jlc: "extended", note: "MOSFET N 20 V, 4,2 A, 45 mΩ à 4,5 V — sous la classe 30 V : non apparié d'office" },
  { lcsc: "C78395", maker: "Brightking", mpn: "P6SMB6.8CA/TR13", kind: "diode", comp: null, pkg: "SMB", P: 600, vrwm: 5.8, jlc: "basic", note: "TVS BIDIRECTIONNELLE 600 W, veille 5,8 V, écrêtage 10,5 V — la classe « TVS SMB » de la bibliothèque est unidirectionnelle : non appariée d'office" },
  { lcsc: "C70069", maker: "TECHFUSE", mpn: "nSMD025-24V", kind: "fuse", comp: "F-PTC-1206", pkg: "1206", value: 0.25, V: 24, jlc: "extended", note: "Fusible réarmable : maintien 250 mA, déclenchement 500 mA, 24 V, 80 ms" },
  { lcsc: "C9002", maker: "YXC Crystal Oscillators", mpn: "X322512MSB4SI", kind: "crystal", comp: "Y-3225", pkg: "XTAL-3225", value: 12e6, cl: 20, jlc: "basic", note: "12 MHz, CL 20 pF, ±10 ppm, ESR 80 Ω — les condensateurs de charge se calculent pour 20 pF" },
  { lcsc: "C13738", maker: "YXC Crystal Oscillators", mpn: "X322516MLB4SI", kind: "crystal", comp: "Y-3225", pkg: "XTAL-3225", value: 16e6, cl: 9, jlc: "basic", note: "16 MHz, CL 9 pF, ±10 ppm, ESR 50 Ω" },
  { lcsc: "C1046", maker: "Sunlord", mpn: "SDFL2012S100KTF", kind: "inductor", comp: null, pkg: "0805", value: 10e-6, I: 0.015, jlc: "basic", note: "Inductance multicouche de signal 10 µH, 15 mA : pas une inductance de puissance" },
];
