/* DynamiteOrbit.ai — PCBA: the pins of the microcontroller, for EVERY class of signal (JP, 5 décembre 2026 — on a real project, the UART, the
   I²C and the LED had their pins, the CAN, the relay commands and the GPIO had none). The template of the microcontroller offers fixed pins for
   the usual functions (pcba/blocks_control.js : CAN_TX, AIN0…, lazy ports) ; what goes beyond — a ninth analog input, a sixth discrete output,
   a second CAN, a net named RELAY_1 or GPIO3 — is ALLOCATED here, to a free pin able to carry it :
     - a digital signal (DOUT, DIN, GPIO, LED, …_EN, …_INT, …_CMD, RELAY…) : any free port pin (PA0, PB7…) ;
     - a peripheral (AIN, PWM, CAN, UART, I2C, SPI) : a pin of its capability table — the generic part's is the usual one of its family
       (STM32F103-like pin-out, written from memory, `CAPS_SURE = false`) ; the MSPM0G3507 and the STM32G0B1 only have the pins their sheet
       was read for (the template's table) : beyond it, the signal is said to have no pin, never given one by guess.
   An allocation is kept on the board (board.pinmap : net → pin), so that a block built again finds the same pin. Pure. */

const GENERIC = {
  adc: ["PA0", "PA1", "PA2", "PA3", "PA4", "PA5", "PA6", "PA7", "PB0", "PB1"],
  pwm: ["PA8", "PA9", "PA10", "PA11", "PA0", "PA1", "PA2", "PA3", "PA6", "PA7", "PB0", "PB1", "PB6", "PB7", "PB8", "PB9"],
  can: [{ TX: "PA12", RX: "PA11" }, { TX: "PB9", RX: "PB8" }],
  uart: [{ TX: "PA9", RX: "PA10" }, { TX: "PA2", RX: "PA3" }, { TX: "PB10", RX: "PB11" }],
  i2c: [{ SCL: "PB6", SDA: "PB7" }, { SCL: "PB10", SDA: "PB11" }],
  spi: [{ SCK: "PA5", MISO: "PA6", MOSI: "PA7", CS: "PA4" }, { SCK: "PB13", MISO: "PB14", MOSI: "PB15", CS: "PB12" }],
};
/** The capability tables : by component of the library. Only the generic parts carry peripheral tables of usage ; a read part keeps its template's pins. */
export const CAPS = { "U-MCU-LQFP48": GENERIC, "U-MCU-LQFP32": GENERIC };
export const CAPS_SURE = false;      // the generic tables are the usual pin-out of the family, written from memory : the data sheet of the part mounted prevails
import { BLOCKS, buildBlock } from "./blocks.js";

const PORT = /^P[A-H]\d+$/;
const SPECIAL = new Set(["PA13", "PA14", "PA19", "PA20", "SWDIO", "SWCLK"]);      // debug pins : never given to a signal

/** The class of a net, by its name : { cls: "adc" | "pwm" | "can" | "uart" | "i2c" | "spi" | "gpio", inst, role } ; null when it is not a signal of a microcontroller. */
export function signalClass(name) {
  const n = String(name || "").toUpperCase();
  if (/^B\d+_/.test(n)) return null;                                           // a net inside a block
  if (/^[+-]\d/.test(n)) return null;                                          // a supply rail (« +24V_EN » is a switched rail, not a pin)
  let m;
  if ((m = /^AIN(\d+)$/.exec(n)) || /^ADC/.test(n)) return { cls: "adc" };
  if (/^PWM/.test(n)) return { cls: "pwm" };
  if ((m = /^(CAN\d*)_(TX|RX)$/.exec(n))) return { cls: "can", inst: m[1], role: m[2] };
  if ((m = /^(UART\d*|USART\d*)_(TX|RX)$/.exec(n))) return { cls: "uart", inst: m[1], role: m[2] };
  if ((m = /^(I2C\d*)_(SCL|SDA)$/.exec(n))) return { cls: "i2c", inst: m[1], role: m[2] };
  if ((m = /^(SPI\d*)_(SCK|MISO|MOSI|CS)$/.exec(n))) return { cls: "spi", inst: m[1], role: m[2] };
  if (/^(DOUT|DIN|GPIO|LED|RELAY|BTN|BUTTON|KEY|IRQ|ALERT|FAULT)/.test(n) || /_(EN|INT|CMD|IRQ|DRDY|RST|CS|SEL|DE|RE|DC)$/.test(n)) return { cls: "gpio" };
  return null;
}
/** The nets that wait for the microcontroller : each net bound to a port of a block whose default net is a signal of a microcontroller (relay IN →
    DOUT, can TXD → CAN_TX, an analog output → AIN…), whatever name the designer gave it (RELAY_1). Its class comes from that default. → [{ net, cls }] */
export function mcuNets(board) {
  const out = new Map();
  for (const b of board.blocks || []) {
    if (b.template === "mcu" || !BLOCKS[b.template]) continue;
    let built; try { built = buildBlock(b.template, b.params); } catch (e) { continue; }
    for (const [name, p] of Object.entries(built.ports)) {
      if (p.lazy || !["in", "out", "bidir"].includes(p.dir)) continue;
      const c = signalClass(p.suggest); if (!c) continue;
      const netName = (b.connect || {})[name]; if (!netName || netName === "NC") continue;
      const net = (board.nets || []).find((n) => n.name === netName);
      if (net && !out.has(net.name)) out.set(net.name, { net, cls: { ...c, ...(signalClass(net.name) && signalClass(net.name).cls === c.cls ? signalClass(net.name) : {}) } });
    }
  }
  return [...out.values()].sort((a, b) => a.net.name.localeCompare(b.net.name, "en", { numeric: true }));
}
/* a plain GPIO : port A, then B, then the others — PC13 to PC15 last (on the usual family they sit in the backup domain, weak drivers) */
const gpioOrder = (a, b) => { const k = (x) => (/^PC1[3-5]$/.test(x) ? 900 : 0) + (x.charCodeAt(1) - 65) * 100 + +x.slice(2); return k(a) - k(b); };
/* how much a pin is worth keeping free : 0 no function of the template wants it, 1 a discrete one (DOUT, DIN, LED), 2 an analog input or a timer,
   3 a link (CAN, UART, I2C, SPI) — a plain GPIO takes the cheapest free pin, so that a function the template knows finds its own pin later */
const RANK = { gpio: 1, adc: 2, pwm: 2, can: 3, uart: 3, i2c: 3, spi: 3 };
function pinRanks(board, U) {
  const out = new Map(), blk = (board.blocks || []).find((b) => b.id === U.block); if (!blk) return out;
  let built; try { built = buildBlock(blk.template, blk.params); } catch (e) { return out; }
  for (const p of Object.values(built.ports)) { if (!p.lazy) continue; const pin = String(p.pin).split(".")[1], c = signalClass(p.suggest), r = c ? RANK[c.cls] || 1 : 1; out.set(pin, Math.max(out.get(pin) || 0, r)); }
  return out;
}
/** A pin given before (board.pinmap) that a function of the template now asks for (a net of that name exists) is taken back : the template wins,
    the signal is given another pin by assignPins. Mutates ; called before the template's pins are bound (pcba/synth.js bindLazy). */
export function yieldPins(board, lazyPorts) {
  const map = board.pinmap || {}, held = new Map(Object.entries(map).map(([net, pin]) => [pin, net]));
  for (const p of lazyPorts) {
    const net = held.get(p.full); if (!net || net === p.suggest || !(board.nets || []).some((n) => n.name === p.suggest && n.pins.some((q) => q !== p.full))) continue;
    const n = (board.nets || []).find((x) => x.name === net); if (n) n.pins = n.pins.filter((q) => q !== p.full);
    delete map[net]; held.delete(p.full);
  }
}
const mcusOf = (board) => (board.parts || []).filter((p) => (board.blocks || []).some((b) => b.id === p.block && b.template === "mcu") && p.local === "U");
const pinsOf = (board, lib, part) => { const def = lib[part.comp] || (board.library || {})[part.comp]; return def ? (def.pins || []).map((x) => x.name) : []; };

/** Allocates a pin to every net of a microcontroller signal that has none, and keeps it (board.pinmap). Mutates. lib : the library the board sees.
    → { added: [{ net, pin }], missing: [{ net, cls, why }] } */
export function assignPins(board, lib = {}) {
  const added = [], missing = [], mcus = mcusOf(board);
  if (!mcus.length) return { added, missing };
  const map = board.pinmap = board.pinmap || {};
  /* a pin given before whose net lost everything else goes away with its entry */
  for (const [net, pin] of Object.entries(map)) { const n = (board.nets || []).find((x) => x.name === net); if (!n || !n.pins.some((q) => q !== pin)) { if (n) n.pins = n.pins.filter((q) => q !== pin); delete map[net]; } }
  board.nets = (board.nets || []).filter((n) => n.pins.length);
  const U = mcus[0], ref = U.ref, all = pinsOf(board, lib, U), busy = new Set((board.nets || []).flatMap((n) => n.pins).filter((q) => q.startsWith(`${ref}.`)).map((q) => q.slice(ref.length + 1)));
  for (const k of U.nc || []) busy.add(k);
  const free = (pin) => all.includes(pin) && !busy.has(pin) && !SPECIAL.has(pin), caps = CAPS[U.comp] || null, inst = new Map(), rank = pinRanks(board, U);
  const take = (n, pin) => { n.pins.push(`${ref}.${pin}`); busy.add(pin); map[n.name] = `${ref}.${pin}`; added.push({ net: n.name, pin: `${ref}.${pin}` }); };
  const wanted = mcuNets(board).filter((w) => !w.net.pins.some((q) => q.startsWith(`${ref}.`)));
  for (const { net: n, cls: c } of wanted) {
    const kept = map[n.name] && map[n.name].slice(ref.length + 1);
    if (kept && free(kept)) { take(n, kept); continue; }
    if (c.cls === "gpio") { const pin = all.filter((x) => PORT.test(x)).sort((a, b) => (rank.get(a) || 0) - (rank.get(b) || 0) || gpioOrder(a, b)).find(free); if (pin) take(n, pin); else missing.push({ net: n.name, cls: c.cls, why: "plus aucune broche libre" }); continue; }
    if (!caps || !caps[c.cls]) { missing.push({ net: n.name, cls: c.cls, why: `aucune table de broches lue pour ${c.cls.toUpperCase()} au-delà de celles du gabarit sur ${U.comp}` }); continue; }
    if (c.cls === "adc" || c.cls === "pwm") { const pin = caps[c.cls].find(free); if (pin) take(n, pin); else missing.push({ net: n.name, cls: c.cls, why: `toutes les broches ${c.cls === "adc" ? "analogiques" : "de minuterie"} sont prises` }); continue; }
    /* a peripheral : one instance per name (CAN2, UART3…), the first whose pins are all free */
    const key = `${c.cls}:${c.inst}`;
    if (!inst.has(key)) { const used = new Set([...inst.values()]); const i = caps[c.cls].findIndex((x, k) => !used.has(k) && Object.values(x).every(free)); inst.set(key, i); }
    const i = inst.get(key), pin = i >= 0 ? caps[c.cls][i][c.role] : null;
    if (pin && free(pin)) take(n, pin); else missing.push({ net: n.name, cls: c.cls, why: `aucune instance ${c.cls.toUpperCase()} dont toutes les broches sont libres` });
  }
  return { added, missing };
}
/** The pins of the microcontroller, as a table : what each signal of the board takes, and how — fixed by its template, allocated, or none. */
export function pinReport(board, lib = {}) {
  const U = mcusOf(board)[0]; if (!U) return { mcu: null, rows: [], missing: [] };
  const ref = U.ref, map = board.pinmap || {}, rows = [];
  for (const n of board.nets || []) for (const q of n.pins) if (q.startsWith(`${ref}.`)) { const pin = q.slice(ref.length + 1), c = signalClass(n.name); if (!PORT.test(pin)) continue; rows.push({ net: n.name, pin, cls: c ? c.cls : "—", how: map[n.name] === q ? "allocated" : "template" }); }
  const missing = mcuNets(board).filter((w) => !w.net.pins.some((q) => q.startsWith(`${ref}.`))).map((w) => ({ net: w.net.name, cls: w.cls.cls }));
  return { mcu: { ref, comp: U.comp, caps: !!CAPS[U.comp], sure: !CAPS[U.comp] || CAPS_SURE }, rows: rows.sort((a, b) => a.pin.localeCompare(b.pin, "en", { numeric: true })), missing };
}
