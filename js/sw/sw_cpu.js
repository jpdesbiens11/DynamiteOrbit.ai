/* DynamiteOrbit.ai — Logiciel : the CPU the software is written for, as a SHEET (demande de JP : « sachant… le CPU choisi » ; choix cliqué :
   un microcontrôleur de sécurité à double cœur d'abord). A sheet says what the design is checked against — how many analog channels, how many
   pins, the resolution of the converter — and what the skeleton of the hardware layer must say : what the CPU asks of its software.
   The first real sheet is a dual-core lockstep microcontroller of a large maker, cited in text as a reference of compatibility — no logo, no
   code of the maker. Every figure was READ in its public data sheet and says its page ; what the data sheet does NOT say is said too.
   The second real sheet (JP, 29 novembre 2026, par menu : « Changer le CPU du logiciel », « TI MSPM0G3507, LQFP48 ») is a small CPU a board may
   carry : 48 pins, a 2-wire SWD probe — one Cortex-M0+, no lockstep, and the sheet says so. A sheet says its package (`pins`) and its
   debug link (`debug`) : the guide compares them with the microcontroller and the programming connector of the board (sw/sw_blocks.js).
   The generic sheet is the one a project fills for its own CPU : its figures are examples.
   Pure : no page. */

/** What was read. */
export const CPU_SOURCES = [{ id: "spns190b", maker: "Texas Instruments", title: "TMS570LS1224 16- and 32-Bit RISC Flash Microcontroller — data sheet", doc: "SPNS190B, octobre 2012, révisée en février 2015", url: "https://www.ti.com/lit/ds/symlink/tms570ls1224.pdf",
  read: "Lue : 172 pages, téléchargée le 20 novembre 2026 ; chaque valeur reprise ici a été relue sur la page citée." },
  { id: "slasex6c", maker: "Texas Instruments", title: "MSPM0G350x Mixed-Signal Microcontrollers With CAN-FD Interface — data sheet", doc: "SLASEX6C, février 2023, révisée en octobre 2025", url: "https://www.ti.com/lit/ds/symlink/mspm0g3507.pdf",
    read: "Lue : 120 pages, téléchargée le 29 novembre 2026 ; chaque valeur reprise ici a été relue sur la page citée (le tableau 5-1 pour ce qui dépend du boîtier PT)." }];
const F = (what, value, page) => ({ what, value, page });
const TMS = (key, pack, mhz, gio, irq, pins, short) => ({ key, name: `TMS570LS1224 (${pack})`, short, tag: "TMS570LS1224 · lockstep · JTAG", pins, debug: "JTAG", maker: "Texas Instruments", family: "Hercules TMS570 — deux Arm Cortex-R4F en lockstep", source: "spns190b", lockstep: true, word: 32, clock: mhz, flash: 1280, ram: 192,
  adc: { bits: 12, channels: 24, modules: 2 }, gio, gioIrq: irq, can: 3, uart: 2, i2c: 1,
  /* what the device does on its own between power and the first instruction of the software — read in the data sheet */
  start: ["Donner les mêmes valeurs aux registres des DEUX cœurs avant toute autre chose : sinon le comparateur signale une fausse erreur (p. 56).", "Le chien de garde (p. 105) et la protection de la mémoire (p. 55) sont éteints à la mise sous tension : hal_init() allume ce que le projet décide d'employer."],      // what start-up asks, said on the screen
  boot: { page: "tableau 6-3, p. 52", unit: "cycles de l'oscillateur", total: 3497, phases: [["Démarrage de l'oscillateur et contrôle de sa validité", 1032], ["Lecture des réglages d'usine (eFuse autoload)", 1160], ["Mise en route de la pompe de la flash", 688], ["Mise en route de la mémoire flash", 617]] },
  facts: [F("Deux CPU en lockstep", "« Dual CPUs Running in Lockstep » ; les sorties des deux Cortex-R4F sont comparées par un module (CCM-R4)", "p. 1 et 55"), F("Fréquence maximale", `${mhz} MHz pour ce boîtier`, "tableau 3-1, p. 8"), F("Mémoire", "1 280 Ko de flash et 192 Ko de RAM, toutes deux avec ECC ; 64 Ko de flash pour une EEPROM émulée", "p. 1 et 8"),
    F("Convertisseur", "deux MibADC de 12 bits, 24 entrées en tout", "p. 3 et 8"), F("Broches logiques", `${gio} au plus, dont ${irq} capables d'interruption — des fonctions sont multiplexées : toutes ne sont pas libres à la fois`, "tableau 3-1 et sa note, p. 8"),
    F("Liaisons", "3 CAN (DCAN), 2 SCI (UART) dont un LIN, 3 MibSPI, 1 I2C", "p. 3 et 8"), F("Signalement d'erreur", "un module (ESM) qui tire une broche dédiée, nERROR ; l'écart entre les deux CPU y est le canal 2 du groupe 2", "p. 98 et 100"),
    F("Chien de garde", "fenêtré, numérique (DWWD), inactif à la mise sous tension", "p. 105"), F("Protection de la mémoire", "MPU de 12 régions, inactive à la mise sous tension", "p. 55"), F("Alimentations", "cœur 1,14 à 1,32 V ; entrées-sorties 3,0 à 3,6 V", "p. 1 et 8"), F("Température", "−40 à 125 °C (air ambiant)", "p. 8 et 42")],
  says: "La fiche technique le dit « for Safety-Critical Applications » et décrit son architecture de sécurité (lockstep, autotests, ECC). Elle ne cite AUCUNE norme : ni ISO 26262, ni IEC 61508, ni niveau ASIL ou SIL — ces mots n'y sont pas. Ce qu'un tel niveau demande se lit dans d'autres documents du fabricant, non lus ici.",
  notes: ["Two CPUs run the same code in lockstep : their outputs are compared by a module of the device (CCM-R4) ; a mismatch is signalled on the nERROR pin through the error signalling module (ESM). Nothing to write in the application for the compare itself.",
    "At start-up the software must initialize the registers of BOTH CPUs to the same values before anything else, or the compare module raises a false error (data sheet SPNS190B, p. 56).", "The windowed watchdog (DWWD), the memory protection unit (12 regions) and the ECC of the RAM are off at reset : hal_init() turns on what the project decides to use.",
    "The converter is 12 bits, two modules, 24 inputs in all : hal_adc_read() maps a channel of the design to an input of MibADC1 or MibADC2.", "The registers are those of the library of the maker : none of its code is copied here."] });
/** The sheets. adc.channels and gio are what a design is checked against. */
export const CPUS = {
  generic: { key: "generic", name: "CPU générique (fiche à remplir)", short: "Générique", tag: "fiche à remplir", pins: null, debug: null, maker: "", family: "", source: "", lockstep: false, word: 32, clock: null, flash: null, ram: null, adc: { bits: 12, channels: 16, modules: 1 }, gio: 32, gioIrq: 0, can: 1, uart: 2, i2c: 1, boot: null, start: [], facts: [],
    says: "Une fiche d'exemple : 12 bits, 16 voies, 32 broches. Ses valeurs ne sont celles d'aucun composant — à remplacer par celles de la fiche technique du CPU du projet.", notes: ["A generic sheet : replace its figures by those of the data sheet of the CPU of the project."] },
  tms570ls1224_pge: TMS("tms570ls1224_pge", "LQFP 144 broches, PGE", 160, 64, 10, 144, "LQFP 144 broches"),
  tms570ls1224_zwt: TMS("tms570ls1224_zwt", "BGA 337 billes, ZWT", 180, 101, 16, 337, "BGA 337 billes"),
  /* a single Cortex-M0+ in a 48-lead LQFP (JP, 29 novembre 2026) : every figure read in SLASEX6C, page given */
  mspm0g3507_pt: { key: "mspm0g3507_pt", name: "MSPM0G3507 (LQFP 48 broches, PT)", short: "MSPM0G3507", tag: "LQFP48 · SWD · CAN-FD", pins: 48, debug: "SWD", maker: "Texas Instruments",
    family: "MSPM0G350x — un Arm Cortex-M0+, CAN-FD", source: "slasex6c", lockstep: false, word: 32, clock: 80, flash: 128, ram: 32, adc: { bits: 12, channels: 16, modules: 2 }, gio: 44, gioIrq: null, can: 1, uart: 4, i2c: 2,
    start: ["La broche NRST doit être tirée à VDD, sinon le CPU reste en RESET et ne démarre pas ; la fiche conseille 47 kΩ et 10 nF, ce qui laisse la broche à une sonde (p. 76).", "Le CPU a deux chiens de garde fenêtrés (WWDT) et une protection de la mémoire (MPU, 8 régions) : hal_init() allume ce que le projet décide d'employer (p. 1, 52 et 68)."],
    boot: { page: "Startup Timing, p. 32", unit: "µs", total: 260, phases: [["De VDD au-dessus du seuil VBOR0− à la première instruction du programme (fast boot ; 308 µs sans)", 260]] },
    facts: [F("Cœur", "« Arm 32-bit Cortex-M0+ CPU with memory protection unit, frequency up to 80MHz »", "p. 1"), F("Un seul cœur", "un Cortex-M0+, sans second cœur en lockstep : aucun circuit ne refait le calcul pour le comparer", "p. 1 et 52"),
      F("Mémoire", "128 Ko de flash avec ECC, 32 Ko de SRAM avec parité matérielle", "p. 1 ; tableau 5-1, p. 6"), F("Boîtier PT", "LQFP 48 broches, pas de 0,5 mm, 9 × 9 mm ; 44 GPIO", "tableau 5-1, p. 6"),
      F("Convertisseur", "deux ADC de 12 bits à 4 Msps, 16 voies externes en boîtier PT", "p. 1 ; tableau 5-1, p. 6"), F("Liaisons", "4 UART, 2 I2C, 2 SPI, 1 CAN (« CAN 2.0 A or B and CAN-FD »)", "p. 1 ; tableau 5-1, p. 6"),
      F("Debug", "SWD à deux fils : SWDIO broche 34 (PA19), SWCLK broche 35 (PA20) ; NRST broche 4", "§ 8.32, p. 74 ; figure 6-3, p. 8"), F("Chargeur intégré (BSL)", "programme la flash par UART ou I2C, protégé par un mot de passe de 256 bits, désactivable ; un CPU vierge démarre dedans", "§ 8.33, p. 74"),
      F("Chien de garde", "deux chiens de garde fenêtrés (WWDT)", "p. 1 ; § 8.27, p. 68"), F("Protection de la mémoire", "MPU de 8 régions", "p. 52"), F("Alimentation", "1,62 à 3,6 V, une seule tension (VDD) ; 0,47 µF sur VCORE, 10 µF et 0,1 µF sur VDD", "p. 1 et 76"),
      F("Température", "−40 à 125 °C", "p. 1 ; tableau 5-1, p. 6"), F("Démarrage à froid", "260 µs en fast boot, 308 µs sans, jusqu'à la première instruction", "p. 32")],
    says: "La fiche technique ne cite aucune norme de sécurité : ni ISO 26262, ni IEC 61508, ni ASIL, ni SIL — ces mots n'y sont pas. Elle renvoie à une bibliothèque de diagnostics « to assist customers to meet their functional safety requirements » (p. 78), non lue ici. Un seul cœur : la surveillance que faisait le lockstep du TMS570 revient au chien de garde, aux contrôles du logiciel et à l'architecture du système.",
    notes: ["One Arm Cortex-M0+ core : no lockstep. A fault of the core is not caught by a second core ; the windowed watchdogs (WWDT) and the checks of the software are what remain (data sheet SLASEX6C, p. 1 and 52).",
      "The NRST pin must be pulled up to VDD for the device to leave RESET (data sheet, p. 76). The debug probe uses SWD : SWDIO pin 34, SWCLK pin 35 in the PT package (figure 6-3, p. 8).",
      "The converter is 12 bits, two modules, 16 external inputs in the PT package : hal_adc_read() maps a channel of the design to an input of ADC0 or ADC1.", "The registers are those of the library of the maker (MSPM0 SDK) : none of its code is copied here."] },
};
/** The sheet of a design : the one it names, the generic one otherwise. */
export const cpuOf = (d) => CPUS[d && d.cpu] || CPUS.generic;
/** The sheets, the real ones first. */
export const cpuList = () => [CPUS.tms570ls1224_pge, CPUS.tms570ls1224_zwt, CPUS.mspm0g3507_pt, CPUS.generic];
