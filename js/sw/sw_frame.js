/* DynamiteOrbit.ai — Logiciel : THE FRAME OF THE ONBOARD COMPUTER (the Rover, v0.286.0 — the « Communiquer » block). What the onboard computer
   sends the interface board on its UART, every 50 ms : eight bytes, an EXAMPLE of a protocol chosen for the example, said as such —
     0       the heartbeat : a counter, one more at each frame (0 to 255, it wraps) ; a frame whose heartbeat did not move is no sign of life ;
     1, 2    the speed asked, mm/s (0 to 2000), low byte first ;
     3, 4    the steering asked, ‰ (−1000 to 1000, two's complement), low byte first ;
     5       the flags : bit 0, the emergency stop of the phone application ;
     6, 7    the CRC-16 of bytes 0 to 5 (the one of MODBUS RTU : sw/rs485_link.js crc16, the same C), low byte first.
   The hardware layer of the microcontroller assembles the bytes and counts the frames (hal_uart_frame) ; the block reads the last one. What the
   model does NOT do, said on the screens (FRAME_GAPS) : the timing of the bytes, a frame cut in two, the errors of the UART (framing, overrun,
   parity) — the HAL's job ; the bench gives whole frames. Pure. */

import { crc16 } from "./rs485_link.js";

/** The layout, as the screens and the C name it. */
export const FRAME = { bytes: 8, period: 50, crc: "CRC-16/MODBUS (polynôme 0xA001 réfléchi, départ 0xFFFF), octet faible d'abord", fields: ["battement de cœur", "consigne de vitesse (mm/s)", "consigne de braquage (‰)", "drapeaux (bit 0 : arrêt de l'application)", "CRC-16"] };
/** What the model of the frame does not do. */
export const FRAME_GAPS = [
  "La trame arrive entière : le temps entre les octets, une trame coupée en deux, les erreurs de l'UART (cadrage, débordement, parité) sont l'affaire de la couche matérielle (HAL), et ne sont pas simulés.",
  "Le protocole (huit octets, toutes les 50 ms, le CRC de MODBUS) est un EXEMPLE choisi pour le Rover : un produit qui en parle un autre garde le bloc et change la trame.",
];
/** The eight bytes of a frame. bad : the CRC is wrong on purpose (a fault the bench injects). */
export function encodeFrame({ seq = 0, speed = 0, steer = 0, stop = 0 } = {}, { bad = false } = {}) {
  const sp = Math.max(0, Math.min(65535, Math.round(speed))), st = Math.max(-32768, Math.min(32767, Math.round(steer))) & 0xffff;
  const body = [seq & 0xff, sp & 0xff, sp >>> 8, st & 0xff, st >>> 8, stop ? 1 : 0], c = crc16(body) ^ (bad ? 0x5a5a : 0);
  return [...body, c & 0xff, c >>> 8];
}
/** A frame read back : → { ok, seq, speed, steer, stop } — ok : its CRC is right. */
export function decodeFrame(f = []) {
  const b = (k) => (f[k] || 0) & 0xff, steer = b(3) | (b(4) << 8);
  return { ok: (crc16([0, 1, 2, 3, 4, 5].map(b)) & 0xffff) === (b(6) | (b(7) << 8)), seq: b(0), speed: b(1) | (b(2) << 8), steer: steer > 32767 ? steer - 65536 : steer, stop: b(5) & 1 };
}
const held = (pts, t, v0 = 0) => { let v = v0; for (const [at, x] of pts || []) { if (at <= t) v = x; else break; } return v; };
const within = (spans, t) => (spans || []).some(([a, b]) => t >= a && t < b);
/** What the UART has received at time `now` (ms) of a scenario : spec = { start, every (ms), speed: [[t, mm/s]], steer: [[t, ‰]], stop: [[t, 0/1]],
    silent: [[t0, t1]], bad: [[t0, t1]], freeze: [[t0, t1]] } → { rx : the count of frames received (16 bits), f : the last one } */
export function frameAt(spec, now) {
  const S = spec || {}, every = S.every || FRAME.period, start = S.start ?? 0; let rx = 0, seq = 0, f = [0, 0, 0, 0, 0, 0, 0, 0];
  for (let t = start; t <= now; t += every) { if (within(S.silent, t)) continue;
    if (!within(S.freeze, t)) seq = (seq + 1) & 0xff;
    f = encodeFrame({ seq, speed: held(S.speed, t), steer: held(S.steer, t), stop: held(S.stop, t) }, { bad: within(S.bad, t) }); rx = (rx + 1) & 0xffff; }
  return { rx, f };
}
