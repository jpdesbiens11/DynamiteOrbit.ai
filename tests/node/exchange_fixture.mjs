/* The Rover as the home page loads it — with its requirements (web/examples/exemple_exigences_rover.csv) and one memory entry — for the essays of
   the exchange package (exchange.test.mjs, exchange_read.test.mjs). */
import { readFileSync } from "node:fs";
import { readAgile, makeReqs } from "../../web/js/core/reqs.js";
import { DEMO_ROVER } from "../../web/js/demo/demo_rover.js";

export function rover() {
  const p = JSON.parse(JSON.stringify(DEMO_ROVER)), r = readAgile(readFileSync(new URL("../../web/examples/exemple_exigences_rover.csv", import.meta.url), "utf8"));
  p.reqs = makeReqs(r.list, "exemple_exigences_rover.csv", "2026-11-30T12:00:00.000Z");
  p.memory = [{ id: "M-001", kind: "rejected", title: "Châssis en tôle d'acier", why: "trop lourd pour le moteur", at: "2026-12-01", by: "JP" }];
  return p;
}
