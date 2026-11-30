/* DynamiteOrbit.ai — a requirement of a small VEHICLE read by the machine (the Rover, v0.285.0). The reader of core/req_oracle.js reads what a
   module of battery cells records ; this one reads what a vehicle on the bench records (sw/sw_vehicle.js, ten lines a second) — its speed, the
   distance of the obstacle ahead, the voltage of a cell of its battery, the contact of its front, the traction, the link with its onboard
   computer, its emergency stops, ready or not, how long it has rolled. Which reader a requirement goes through is the KIND of the plant on the
   bench of the project's software (`benchKind`) : a battery project is read exactly as before.
   The usual phrasings of a requirement of such a robot, in French :
     « 1,0 m/s au plus à plus de 1,2 m, 0,3 m/s au plus sous 1,2 m »     a bound on the speed in each zone of distance ;
     « s'arrêter avant de toucher un obstacle »                          a bound : the front never touches (strict : not one line) ;
     « s'arrêter en 0,5 s au plus si la liaison … est perdue »           a reaction : the link silent ⇒ the vehicle stopped ;
     « un emergency stop … doit couper la traction »                     a reaction : an emergency stop pressed ⇒ the traction cut ;
     « sous 3,4 V par élément, le robot … s'arrête »                     a reaction : a cell under the voltage ⇒ the vehicle stopped ;
     « prêt à rouler 60 s au plus après la power-on »                    a reaction : powered ⇒ ready ;
     « une autonomie d'au moins 30 minutes de roulage »                  an envelope : what the missions must reach.
   A delay the statement does not give is read in the acceptance criteria (« ≤ 0,2 s », « en moins de 3 s ») ; a stop without any is given
   STOP_WITHIN by the tool — a proposal, as every reading, until a person confirms it. What the reader cannot read is said, never guessed. Pure. */

import { isNeed } from "./reqs.js";

const num = (s) => Number(String(s).replace(",", "."));
const toMs = (v, u) => (/^min/i.test(u) ? num(v) * 60000 : /^s$/i.test(u) ? num(v) * 1000 : num(v));
/** The time the tool gives a vehicle to stop when the requirement says none : a proposal, to confirm. */
export const STOP_WITHIN = 2000;

/** What a vehicle on the bench records, in the units of physics. of(x) : the value on a line of the record (sw/sw_vehicle.js vehRecord). */
export const VEHICLE_SIGNALS = {
  speed: { label: "Vehicle speed", fr: "vitesse du véhicule", short: "V", unit: "m/s", panel: "s", of: (x) => x.v / 1000 },
  dist: { label: "Obstacle distance", fr: "distance de l'obstacle devant", short: "distance", unit: "m", panel: "d", of: (x) => x.dist / 1000 },
  vcell: { label: "Battery voltage per cell", fr: "tension de la batterie par élément", short: "V élément", unit: "V", panel: "b", of: (x) => x.cell / 1000 },
  contact: { label: "Front contact with the obstacle", fr: "contact de l'avant avec l'obstacle", short: "contact", unit: "", of: (x) => x.contact || 0 },
  stopped: { label: "Vehicle stopped", fr: "véhicule à l'arrêt (moins de 2 cm/s)", short: "arrêté", unit: "", of: (x) => (x.v < 20 ? 1 : 0) },
  traction: { label: "Traction", fr: "traction (l'ESC alimenté pousse le moteur)", short: "traction", unit: "", of: (x) => x.traction || 0 },
  link: { label: "Link with the onboard computer", fr: "liaison avec l'ordinateur de bord", short: "liaison", unit: "", yes: "liaison présente", no: "liaison perdue", of: (x) => x.link || 0 },
  estop: { label: "Emergency stop pressed", fr: "arrêt d'urgence enfoncé (robot ou application)", short: "arrêt d'urgence", unit: "", yes: "arrêt d'urgence enfoncé", no: "arrêt d'urgence relâché", of: (x) => x.estop || 0 },
  ready: { label: "Ready to drive", fr: "prêt à rouler, dit par le logiciel", short: "prêt", unit: "", of: (x) => x.ready || 0 },
  powered: { label: "Powered", fr: "sous tension", short: "sous tension", unit: "", yes: "mise sous tension", no: "hors tension", of: (x) => x.powered ?? 1 },
  driven: { label: "Driving time", fr: "temps de roulage depuis la mise sous tension", short: "roulage", unit: "min", panel: "r", of: (x) => (x.drv || 0) / 60000 },
};

/* the delay of a reaction : the statement first (« en 0,5 s au plus »), then the acceptance criteria (« ≤ 0,2 s », « en moins de 3 s ») */
function withinOf(t, ac) {
  let m = t.match(/en\s+(\d+(?:[,.]\d+)?)\s*(ms|s)\s+au plus/i) || ac.match(/(?:≤|<=|en moins de)\s*(\d+(?:[,.]\d+)?)\s*(ms|s)\b/i); if (m) return toMs(m[1], m[2]);
  m = ac.match(/entre\s+\d+(?:[,.]\d+)?\s+et\s+(\d+(?:[,.]\d+)?)\s*(ms|s)\b/i); if (m) return toMs(m[1], m[2]);
  return null;
}
/** What the tool reads in a requirement of a vehicle. → { list: [oracle], why } — why : « need », « offbench », « tbd », « unread ». */
export function proposeVehicleOracles(r) {
  if (!r || isNeed(r)) return { list: [], why: "need" };
  if (!/T/.test(r.verification_method || "")) return { list: [], why: "offbench" };
  const t = r.statement || "", ac = r.acceptance_criteria || "", list = [], stop = /s'arrêt|arrêter|arrêt complet/i.test(t);
  /* the speed in each zone of distance */
  for (const m of t.matchAll(/(\d+(?:[,.]\d+)?)\s*m\/s\s+au plus\s+(à plus de|au-delà de|sous|à moins de)\s+(\d+(?:[,.]\d+)?)\s*m\b/gi))
    list.push({ kind: "bound", signal: "speed", max: num(m[1]), if: [{ signal: "dist", op: /plus de|au-delà/i.test(m[2]) ? ">" : "<", value: num(m[3]) }] });
  if (!list.length) { const m = t.match(/vitesse[^.]*?(?:ne doit pas dépasser|au plus)\s+(\d+(?:[,.]\d+)?)\s*m\/s/i); if (m) list.push({ kind: "bound", signal: "speed", max: num(m[1]) }); }
  /* never touching what is ahead */
  if (/obstacle/i.test(t) && /avant de (?:le )?toucher|sans (?:le )?toucher|ne (?:doit )?jamais toucher/i.test(t)) list.push({ kind: "bound", signal: "contact", max: 0, strict: true });
  /* the link lost */
  if (stop && /liaison[^.]*perdue|perte de (?:la )?liaison/i.test(t)) list.push({ kind: "reaction", if: [{ signal: "link", op: "<", value: 0.5 }], hold: 0, then: { signal: "stopped", is: 1 }, within: withinOf(t, ac) ?? STOP_WITHIN });
  /* an emergency stop */
  if (/emergency stop|arrêt d'urgence/i.test(t) && /traction/i.test(t)) list.push({ kind: "reaction", if: [{ signal: "estop", op: ">", value: 0.5 }], hold: 0, then: { signal: "traction", is: 0 }, within: withinOf(t, ac) });
  /* a cell of the battery under a voltage */
  const vc = t.match(/sous\s+(\d+(?:[,.]\d+)?)\s*V\s+par\s+(?:élément|cellule|cell)\b/i);
  if (vc && stop) { const w = withinOf(t, ac); list.push({ kind: "reaction", if: [{ signal: "vcell", op: "<", value: num(vc[1]) }], hold: 0, then: { signal: "stopped", is: 1 }, within: w ?? STOP_WITHIN, ...(w === null ? { proposed: "within" } : {}) }); }
  /* ready after power-on */
  const rd = t.match(/prêt[^.]*?(\d+(?:[,.]\d+)?)\s*(s|min)\s+au plus\s+après\s+(?:la\s+|le\s+)?(?:power-on|mise sous tension|démarrage)/i);
  if (rd) list.push({ kind: "reaction", if: [{ signal: "powered", op: ">", value: 0.5 }], hold: 0, then: { signal: "ready", is: 1 }, within: toMs(rd[1], rd[2]) });
  /* the autonomy : what the missions must reach */
  const au = t.match(/autonomie[^.]*?au moins\s+(\d+(?:[,.]\d+)?)\s*min/i); if (au) list.push({ kind: "envelope", signal: "driven", max: num(au[1]) });
  return { list, why: list.length ? "" : /\bTB[DC]\b/.test(t) ? "tbd" : "unread" };
}
/** The record of a vehicle as values of the signals : ten lines a second. */
export function vehicleSeries(rec) {
  const S = (rec || []).map((x) => { const s = { t: x.t, service: x.powered ?? 1 }; for (const [k, V] of Object.entries(VEHICLE_SIGNALS)) s[k] = V.of(x); return s; });
  S.kind = "vehicle"; S.res = S.length > 1 ? S[1].t - S[0].t : 100; return S;
}
/** What the software must do, in words. */
export const sayVehicleThen = (t) => (t.signal === "stopped" ? (t.is ? "véhicule arrêté" : "véhicule en marche") : t.signal === "traction" ? (t.is ? "traction en marche" : "traction coupée") : t.signal === "ready" ? (t.is ? "prêt à rouler" : "pas prêt") : null);
