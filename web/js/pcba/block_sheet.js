/* DynamiteOrbit.ai — PCBA: the SHEET of each block template, written from its code — what a designer, an AI or another tool must know to use it :
   its parameters (label, unit, default, range, the values it offers), its ports (name, direction, the net it joins by default, a pool, a lazy pin
   of the microcontroller), the parts it lays. And the checks of what comes in (JP, 5 décembre 2026 — a real project wrote `VIN` / `VOUT` on
   `input_protection` and `SRC_A` / `SRC_B` where the template has others : orphan nets, ERC-04, and the import said nothing) :
     - a port a block does not have, named in `connect`, is an ERROR of the import, with the nearest name (« VIN → IN ? ») ;
     - a parameter the template does not know, or a value it does not hold (out of range, not among its options), is a WARNING that names the
       value asked and the value used — never a silent reinterpretation.
   Pure. */

import { BLOCKS, buildBlock, blockParams, blockSentence } from "./blocks.js";

/* names other tools and other habits give to a port : the alias first, then the edit distance */
const ALIASES = { VIN: ["IN", "VIN", "SRC_A"], VOUT: ["OUT"], VCC: ["VDD", "VIN", "VCOIL"], V_IN: ["IN"], V_OUT: ["OUT"], IN_A: ["SRC_A"], IN_B: ["SRC_B"], A: ["SRC_A"], B: ["SRC_B"], GROUND: ["GND"], VSS: ["GND"], "0V": ["GND"], TX: ["UART_TX", "TXD"], RX: ["UART_RX", "RXD"], SDA: ["I2C_SDA"], SCL: ["I2C_SCL"], CANH: ["CAN_H"], CANL: ["CAN_L"], CS: ["SPI_CS"], SCK: ["SPI_SCK"], MOSI: ["SPI_MOSI"], MISO: ["SPI_MISO"] };
function distance(a, b) {
  const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}
/** The nearest of `names` to `name` : an alias first, then the smallest edit distance (no more than half the name) ; null when nothing is near. */
export function nearest(name, names) {
  const up = String(name || "").toUpperCase(), list = [...names];
  for (const a of ALIASES[up] || []) if (list.includes(a)) return a;
  const contains = list.filter((n) => n.includes(up) || up.includes(n)); if (contains.length === 1) return contains[0];
  let best = null, bd = Infinity; for (const n of list) { const d = distance(up, n); if (d < bd) { bd = d; best = n; } }
  return best && bd <= Math.max(2, Math.ceil(up.length / 2)) ? best : null;
}

/** The sheet of a template : { id, name, category, function, desc, params: […], ports: […], parts: […] } — built with its defaults (or `given`). */
export function blockSheet(id, given = {}) {
  const t = BLOCKS[id]; if (!t) return null;
  const built = buildBlock(id, given);
  return { id, name: t.name, category: t.category, function: typeof t.function === "string" ? t.function : blockSentence(t, blockParams(t)), desc: t.desc || "",
    params: Object.entries(t.params || {}).map(([key, p]) => ({ key, label: p.label, unit: p.unit || "", default: p.default, min: p.min ?? null, max: p.max ?? null, options: p.options || null, labels: p.labels || null, text: !!p.text, ...(p.empty ? { empty: true } : {}) })),
    ports: Object.entries(built.ports).map(([name, p]) => ({ name, dir: p.dir, suggest: p.suggest, pool: !!p.pool, lazy: !!p.lazy, spare: !!p.spare, pin: p.lazy ? p.pin : null })),
    parts: built.parts.map((p) => ({ id: p.id, comp: p.comp, value: p.value || "", role: p.role || "" })) };
}
/** Every sheet, by category order. */
export const allSheets = () => Object.keys(BLOCKS).map((id) => blockSheet(id));
/** The ports a block can be connected by (built with its parameters : a port may depend on them). */
export const portNames = (template, params = {}) => { try { return Object.keys(buildBlock(template, params).ports); } catch (e) { return []; } };

/** What is wrong with the parameters asked of a template : [{ level: "warn", param, asked, used, text }] — unknown, out of range, not offered. */
export function paramProblems(template, given = {}) {
  const t = BLOCKS[template]; if (!t) return [];
  const out = [], P = t.params || {}, say = (param, asked, used, text) => out.push({ level: "warn", param, asked, used, text });
  for (const [k, v] of Object.entries(given || {})) {
    if (v === undefined || v === null) continue;
    const d = P[k];
    if (v === "") { if (d && !d.empty && d.default !== "" && d.default !== undefined) say(k, v, d.default, `${k} est vide : le gabarit retient sa valeur d'office, ${d.default}${d.unit ? ` ${d.unit}` : ""}${d.text ? " — donnez la valeur voulue" : ""}`); continue; }      // a parameter not held is said, never the default in silence (an `empty` one holds "" : « none »)
    if (!d && (k === "part" || k === "footprint")) continue;      // universal : the MPN and the land pattern of the block's first part (pcba/synth.js)
    if (d && d.text && d.known && !d.known.includes(String(v).toLowerCase())) { say(k, v, v, `${k}=${v} : le gabarit ne connaît pas cette référence — il pose son composant générique et y écrit la référence ; ses broches sont celles du générique, pas celles de ${v} (créez son composant dans la Bibliothèque pour les siennes)`); continue; }
    if (!d) { say(k, v, null, `paramètre « ${k} » inconnu du gabarit ${template}, laissé de côté (connus : ${Object.keys(P).join(", ") || "aucun"})`); continue; }
    if (d.text) continue;
    const x = +v;
    if (!Number.isFinite(x)) { say(k, v, d.default, `${k}=${v} n'est pas un nombre : ${d.default} retenu (défaut)`); continue; }
    if (d.min !== null && d.min !== undefined && x < d.min) say(k, v, d.min, `${k}=${v} sous le minimum du gabarit : ${d.min} retenu`);
    else if (d.max !== null && d.max !== undefined && x > d.max) say(k, v, d.max, `${k}=${v} au-dessus de ce que le gabarit tient (${d.max}${d.unit ? ` ${d.unit}` : ""}) : ${d.max} retenu`);
    else if (Array.isArray(d.options) && !d.options.map(Number).includes(x)) say(k, v, x, `${k}=${v} n'est pas une valeur offerte (${d.options.join(", ")}) : le gabarit la lit comme ${x}, à vérifier`);
  }
  return out;
}
/** What is wrong with the blocks of a board document as it comes in : an unknown template, a port named in `connect` that the block does not
    have (an error, with the nearest name), a parameter not held (a warning). → [{ level: "error" | "warn", block, text }] */
export function blockProblems(board) {
  const out = [];
  for (const b of (board && board.blocks) || []) {
    if (!BLOCKS[b.template]) { out.push({ level: "error", block: b.id, text: `${b.id} : gabarit « ${b.template} » inconnu${(board.blockTemplates || {})[b.template] ? " — il est dans la carte mais ne s'est pas lu (Bibliothèque › Blocs)" : ""}.` }); continue; }
    const names = portNames(b.template, b.params);
    for (const k of Object.keys(b.connect || {})) if (!names.includes(k)) { const n = nearest(k, names); out.push({ level: "error", block: b.id, port: k, nearest: n, text: `${b.id} (${b.template}) : port « ${k} » inconnu${n ? ` — « ${n} » ?` : ""} (ports : ${names.join(", ")}).` }); }
    for (const p of paramProblems(b.template, b.asked || {})) out.push({ level: "warn", block: b.id, text: `${b.id} (${b.template}) : ${p.text}.` });
  }
  return out;
}
/** The sheets in a few lines for an AI : « input_protection — ports IN (power_in → +24V_IN), OUT (power_out → +24V), GND ; params v=24 V [5–60], … ». */
export function sheetsForAi(sheets = allSheets()) {
  return sheets.map((s) => `${s.id} — ports ${s.ports.filter((p) => !p.lazy).map((p) => `${p.name} (${p.dir} → ${p.suggest}${p.pool ? ", série" : ""})`).join(", ") || "aucun"}${s.ports.some((p) => p.lazy) ? ` ; broches offertes : ${s.ports.filter((p) => p.lazy).map((p) => p.name).join(", ")}` : ""} ; params ${s.params.map((p) => `${p.key}=${p.default}${p.unit ? ` ${p.unit}` : ""}${p.options ? ` {${p.options.join("|")}}` : p.min !== null && p.max !== null && !p.text ? ` [${p.min}–${p.max}]` : ""}`).join(", ") || "aucun"}`).join("\n");
}
