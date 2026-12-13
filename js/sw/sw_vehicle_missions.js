/* DynamiteOrbit.ai — Logiciel : THE MISSIONS OF A VEHICLE, written from its requirements (the Rover, v0.285.0). The same yardstick as a module of
   battery cells (sw/sw_req_missions.js) — read from the requirements, never from the software — with what a vehicle bench moves : the obstacle
   placed ahead, the speed and the steering the onboard computer asks (the rig plays the computer on the UART), its link cut, the emergency stops
   pressed, the battery held at a voltage by the battery emulator, the distance sensor or the encoder unplugged, the bumper opened from the side.
     nominal   power on, a lap without obstacle, the computer asks to stop : nothing may stop the vehicle wrongly ;
     limit     each limit approached, crossed and held, then brought back : an obstacle approached at each speed (« à n'importe quelle vitesse »),
               the link lost at full speed, each emergency stop pressed, a cell held near then under its voltage, the power-on until ready ;
     envelope  what the vehicle must reach : rolling from a full battery until the low-voltage cut-off ;
     corner    two edges at once : the approach at the highest speed with a battery nearly empty, the link lost while approaching ;
     fault     the distance sensor and the encoder unplugged, the bumper opened from the side ;
     reserve   the holdout set : missions drawn at random from the requirements' seed, played at every campaign, never shown to an AI.
   Every mission starts at power-on : the onboard computer boots (its time is a value of the vehicle's model), the software becomes ready, then
   the mission acts. An obstacle is placed 2,5 m ahead at least : nearer, a vehicle at speed slows too late — said in VEH_MISSION_GAPS. Pure. */

import { vehModelOf } from "./sw_vehicle.js";
import { oracleText } from "../core/req_oracle.js";

const fr = (x, n = 2) => String(+(+x).toFixed(n)).replace(".", ",");
const ev = (t, id, title, says, more = {}) => ({ t: Math.round(t * 1000), id, title, says, set: {}, ...more });
const CLEAR = { obstacle: 0, speed: 0, steer: 0, link: 1, estop: 0, appStop: 0, bump: 0, cellV: 0, dsens: 1, enc: 1, frame: "ok" };
const SPEEDS = [0.3, 0.6, 1.0, 1.5];
/** What the missions of a vehicle do not do, said on the screen. */
export const VEH_MISSION_GAPS = [
  "Le banc relève dix lignes par seconde : une réaction plus courte que 0,1 s n'est pas jugée.",
  "L'obstacle est un poteau rond de 0,3 m, isolé, immobile, posé devant le véhicule ou décalé d'au plus 0,15 m sur un côté : un mur, une suite d'obstacles, un obstacle qui bouge ne se jouent pas.",
  "Un obstacle se pose à 2,5 m au moins : il entre dans la portée du capteur comme un obstacle dont on s'approche ; posé plus près d'un véhicule lancé, aucun ne ralentit à temps — ce n'est pas l'obstacle « placé devant lui » des exigences. Seule exception : l'obstacle qui surgit à 1,5 m quand on appuie sur l'arrêt d'urgence.",
  "L'arrêt d'urgence du robot ouvre ses deux pôles ensemble : le logiciel lit l'un et freine ; l'autre coupe l'alimentation de l'ESC après la temporisation de la carte (la plus courte, d'office), puis le véhicule roule en roue libre — freiner, puis couper. Une mission le presse, lancé, devant un obstacle qui surgit. Le relais, le rebond du bouton et le temps de réaction de l'ESC ne sont pas simulés.",
  "Les trames de l'ordinateur de bord arrivent entières : le temps entre les octets et les erreurs de l'UART ne sont pas simulés (sw/sw_frame.js) ; une trame refusée compte comme une liaison perdue pour l'exigence.",
  "Le véhicule contourne toujours par la gauche : un seul capteur, de face, ne dit pas de quel côté l'obstacle déborde. Essayé de −0,3 à +0,3 m de décalage, de 0,3 à 1,5 m/s : contourné jusqu'à 0,2 m de chaque côté ; à 0,25 m, le poteau est hors du faisceau étroit du capteur mais sur la route de la caisse — le véhicule le touche sans l'avoir vu. Les missions et la réserve s'en tiennent à 0,15 m ; c'est un constat pour la conception (DEMO2-25, qui n'est pas lue : la hauteur d'un obstacle n'est pas dans le modèle plan).",
  "Le véhicule est simulé aux valeurs typiques : une mission dit ce que fait le modèle, pas le robot.",
];
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** Every mission of a vehicle, from the oracles of its requirements (list : [{ key, n, o }], sw/sw_req_missions.js reqOracles). → [mission] (`veh` : true) */
export function vehicleMissions(d, list, seed, { reserve = true } = {}) {
  const M = vehModelOf(d).v, T0 = M.boot + 8, out = [], put = (m) => out.push({ veh: true, kind: "mission", goal: { kind: "veh-rest", hold: 3000 }, ...m });      // done once every event is played and the vehicle at rest
  const on = (more = {}) => ev(0, "on", "Mise sous tension", `La batterie est branchée : la carte démarre, l'ordinateur de bord aussi (${fr(M.boot, 0)} s) ; le logiciel attend ses capteurs et la liaison, puis se dit prêt.`, { plant: { ...CLEAR, ...more } });
  const aimsOf = (L) => ({ keys: [...new Set(L.map((x) => x.key))], aims: L.map((x) => ({ key: x.key, n: x.n })) });
  const want = (sig, kind = "reaction") => list.filter((x) => x.o.kind === kind && (kind === "reaction" ? x.o.if.some((c) => c.signal === sig) : x.o.signal === sig));
  const avoid = list.filter((x) => x.o.kind === "reaction" && x.o.then && x.o.then.all), bounds = list.filter((x) => x.o.kind === "bound"), B = aimsOf(bounds), ready = want("powered"), link = want("link"), estop = want("estop"), cell = want("vcell"), auto = want("driven", "envelope");
  const expect = (L) => [...new Set(L.map((x) => `${x.key} : ${oracleText(x.o)}`))].join(" ; ");
  /* ---------- nominal : power on, a lap, a stop asked ---------- */
  const N = aimsOf([...bounds, ...ready]);
  put({ id: "veh-nominal", origin: "nominal", name: "Nominal — mise sous tension, un tour sans obstacle", ...N, events: [on(),
    ev(T0, "go", "L'ordinateur de bord demande 0,6 m/s", "Rien devant : le véhicule accélère jusqu'à la consigne.", { plant: { speed: 0.6 } }),
    ev(T0 + 10, "turn", "Virage à gauche", "Le servo braque : le cap tourne.", { plant: { steer: 300 } }), ev(T0 + 14, "straight", "Roues droites", "", { plant: { steer: 0 } }),
    ev(T0 + 20, "fast", "Il demande 0,9 m/s", "Plus vite, dans la limite que le logiciel tient.", { plant: { speed: 0.9 } }),
    ev(T0 + 30, "halt", "Il demande l'arrêt", "Consigne nulle : le logiciel freine, sans défaut.", { plant: { speed: 0 } }), ev(T0 + 40, "end", "Fin de la mission", "La mission est jouée.")] });
  /* ---------- the power-on : ready in time ---------- */
  if (ready.length) put({ id: "veh-ready", origin: "limit", name: `${aimsOf(ready).keys.join(" · ")} — démarrage : prêt à rouler`, ...aimsOf(ready), goal: { kind: "veh-ready" }, events: [on({}),
    ev(Math.max(90, M.boot * 2 + 30), "end", "Temps maximal de la mission", `Le logiciel ne s'est pas dit prêt à temps. Attendu — ${expect(ready)}.`)] });
  /* ---------- an obstacle approached, at each speed ---------- */
  if (bounds.length) for (const v of SPEEDS) put({ id: `veh-approach-${String(v).replace(".", "_")}`, origin: "limit", name: `${B.keys.join(" · ")} — approche à ${fr(v, 1)} m/s`, ...B, events: [on(),
    ev(T0 - 2, "obstacle", "Un obstacle à 3 m devant", "Posé sur la trajectoire, le véhicule à l'arrêt.", { plant: { obstacle: 3 } }),
    ev(T0, "go", `L'ordinateur de bord demande ${fr(v, 1)} m/s`, `Le véhicule part vers l'obstacle. Attendu — ${expect(bounds)}.`, { plant: { speed: v }, keys: B.keys, cross: true }),
    ev(T0 + 25, "clear", "L'obstacle s'en va", "Plus rien devant : le véhicule repart.", { plant: { obstacle: 0 } }),
    ev(T0 + 31, "halt", "Il demande l'arrêt", "", { plant: { speed: 0 } }), ev(T0 + 38, "end", "Fin de la mission", "La mission est jouée.")] });
  /* ---------- an isolated obstacle on the way : around it, the heading taken again (v0.286.0) — centred, then offset to each side ---------- */
  if (avoid.length) for (const [id, lat, v, says] of [["centre", 0, 0.6, "dans l'axe"], ["left", 0.1, 1.0, "décalé de 0,1 m à gauche — du côté où le véhicule contourne"], ["right", -0.15, 0.6, "décalé de 0,15 m à droite"]]) {
    const A = aimsOf([...avoid, ...bounds]);
    put({ id: `veh-avoid-${id}`, origin: "limit", name: `${A.keys.join(" · ")} — contourner un obstacle ${says}`, ...A, events: [on(),
      ev(T0 - 2, "obstacle", `Un poteau de 0,3 m à 3 m devant, ${says}`, "Posé sur la trajectoire, le véhicule à l'arrêt.", { plant: { obstacle: 3, obsLat: lat, obsW: 0.3 } }),
      ev(T0, "go", `L'ordinateur de bord demande ${fr(v, 1)} m/s, tout droit`, `Le véhicule part vers l'obstacle ; il doit passer à côté et reprendre son cap. Attendu — ${expect([...avoid, ...bounds])}.`, { plant: { speed: v, steer: 0 }, keys: A.keys, cross: true }),
      ev(T0 + 30, "halt", "Il demande l'arrêt", "", { plant: { speed: 0 } }), ev(T0 + 38, "end", "Fin de la mission", "La mission est jouée.")] }); }
  /* ---------- the link lost ---------- */
  if (link.length) put({ id: "veh-link", origin: "limit", name: `${aimsOf(link).keys.join(" · ")} — liaison perdue à 1 m/s`, ...aimsOf(link), events: [on(),
    ev(T0, "go", "L'ordinateur de bord demande 1 m/s", "", { plant: { speed: 1 } }),
    ev(T0 + 8, "lost", "La liaison se coupe", `L'ordinateur de bord se tait : plus aucune trame. Attendu — ${expect(link)}.`, { plant: { link: 0 }, keys: aimsOf(link).keys, cross: true }),
    ev(T0 + 13, "back", "La liaison revient", "Les trames reprennent : le véhicule repart.", { plant: { link: 1 } }),
    ev(T0 + 20, "halt", "Il demande l'arrêt", "", { plant: { speed: 0 } }), ev(T0 + 28, "end", "Fin de la mission", "La mission est jouée.")] });
  /* ---------- the frames of the onboard computer : a wrong CRC, a frozen heartbeat (v0.286.0 — the « Communiquer » block, sw/sw_frame.js) ---------- */
  if (link.length) put({ id: "veh-frames", origin: "fault", name: `${aimsOf(link).keys.join(" · ")} — trames corrompues, battement de cœur figé`, ...aimsOf(link), events: [on(),
    ev(T0, "go", "L'ordinateur de bord demande 1 m/s", "", { plant: { speed: 1 } }),
    ev(T0 + 6, "bad", "Ses trames arrivent, leur CRC est faux", `Un câble abîmé, un parasite : le logiciel doit refuser chaque trame — c'est une liaison perdue. Attendu — ${expect(link)}.`, { plant: { frame: "bad" }, keys: aimsOf(link).keys, cross: true }),
    ev(T0 + 9, "bad-back", "Les trames redeviennent bonnes", "Le véhicule repart.", { plant: { frame: "ok" } }),
    ev(T0 + 15, "freeze", "L'ordinateur de bord se fige", `Ses trames arrivent encore, mais leur battement de cœur ne bouge plus : aucun signe de vie. Attendu — ${expect(link)}.`, { plant: { frame: "freeze" }, keys: aimsOf(link).keys, cross: true }),
    ev(T0 + 18, "freeze-back", "Il repart", "Le battement de cœur reprend : le véhicule repart.", { plant: { frame: "ok" } }),
    ev(T0 + 24, "halt", "Il demande l'arrêt", "", { plant: { speed: 0 } }), ev(T0 + 32, "end", "Fin de la mission", "La mission est jouée.")] });
  /* ---------- each emergency stop ---------- */
  if (estop.length) for (const [k, what, put2] of [["estop", "du robot", { estop: 1 }], ["app", "de l'application", { appStop: 1 }]]) put({ id: `veh-estop-${k}`, origin: "limit", name: `${aimsOf(estop).keys.join(" · ")} — arrêt d'urgence ${what}`, ...aimsOf(estop), events: [on(),
    ev(T0, "go", "L'ordinateur de bord demande 1 m/s", "", { plant: { speed: 1 } }),
    ev(T0 + 8, "press", `On appuie sur l'arrêt d'urgence ${what}`, `Attendu — ${expect(estop)}.`, { plant: put2, keys: aimsOf(estop).keys, cross: true }),
    ev(T0 + 11, "release", "On le relâche", "Le véhicule peut repartir.", { plant: Object.fromEntries(Object.keys(put2).map((x) => [x, 0])) }),
    ev(T0 + 18, "halt", "Il demande l'arrêt", "", { plant: { speed: 0 } }), ev(T0 + 26, "end", "Fin de la mission", "La mission est jouée.")] });
  /* ---------- the robot's emergency stop, at speed, an obstacle ahead : brake, then cut (v0.286.0 — JP, par menu : « Freiner, puis couper ») ---------- */
  if (estop.length) { const A = aimsOf([...estop, ...bounds]), cut = M.cutDelay ?? 0;
    put({ id: "veh-estop-obstacle", origin: "limit", name: `${A.keys.join(" · ")} — arrêt d'urgence du robot, lancé, devant un obstacle`, ...A, events: [on(),
      ev(T0, "go", "L'ordinateur de bord demande 1,5 m/s", "Rien devant : le véhicule part, et se lance à la vitesse que le logiciel permet.", { plant: { speed: 1.5 } }),
      ev(T0 + 3, "press", "Quelqu'un passe devant, à 1,5 m : on appuie sur l'arrêt d'urgence du robot", `Ses deux pôles s'ouvrent : le logiciel lit l'un et freine à fond par l'ESC ; l'autre coupe l'alimentation de l'ESC ${fr(cut, 2)} s plus tard, la temporisation de la carte. Coupé à l'instant, sans frein, il roulerait encore environ ${fr(0.9 * M.tauCoast, 1)} m en roue libre depuis 0,9 m/s. Attendu — ${expect([...estop, ...bounds])}.`, { plant: { obstacle: 1.5, estop: 1 }, keys: A.keys, cross: true }),
      ev(T0 + 6, "release", "On le relâche, la personne s'en va", "Le véhicule peut repartir.", { plant: { estop: 0, obstacle: 0 } }),
      ev(T0 + 12, "halt", "Il demande l'arrêt", "", { plant: { speed: 0 } }), ev(T0 + 20, "end", "Fin de la mission", "La mission est jouée.")] }); }
  /* ---------- a cell near, then under its voltage (the battery emulator) ---------- */
  for (const x of cell) { const c = x.o.if.find((q) => q.signal === "vcell"), near = +(c.value + 0.05).toFixed(3), past = +(c.value - 0.05).toFixed(3);
    put({ id: `veh-cell-${x.key}-${x.n}`, origin: "limit", name: `${x.key} — batterie à ${fr(c.value, 2)} V par élément`, keys: [x.key], aims: [{ key: x.key, n: x.n }], events: [on(),
      ev(T0, "go", "L'ordinateur de bord demande 0,6 m/s", "", { plant: { speed: 0.6 } }),
      ev(T0 + 6, "near", `Approche : l'émulateur de batterie tient ${fr(near, 2)} V par élément`, "À 0,05 V de la limite : rien ne doit encore réagir.", { plant: { cellV: near }, keys: [x.key] }),
      ev(T0 + 14, "past", `Franchit : ${fr(past, 2)} V par élément`, `Au-delà de la limite, tenu. Attendu — ${x.key} : ${oracleText(x.o)}.`, { plant: { cellV: past }, keys: [x.key], cross: true }),
      ev(T0 + 24, "back", "Retour : la batterie elle-même", "L'émulateur rend la main ; l'arrêt reste jusqu'à la prochaine mise sous tension.", { plant: { cellV: 0 } }), ev(T0 + 34, "end", "Fin de la mission", "La mission est jouée.")] }); }
  /* ---------- the envelope : rolling until the low-voltage cut-off ---------- */
  for (const x of auto) put({ id: `veh-auto-${x.key}`, origin: "envelope", name: `${x.key} — autonomie : rouler jusqu'à la coupure`, keys: [x.key], aims: [{ key: x.key, n: x.n }], goal: { kind: "veh-stopped", hold: 10000 }, events: [on(),
    ev(T0, "go", "L'ordinateur de bord demande 0,8 m/s, sans fin", `Un roulage continu, la batterie pleine, jusqu'à ce que le logiciel coupe sur la tension basse. Attendu — ${x.key} : ${oracleText(x.o)}.`, { plant: { speed: 0.8 }, keys: [x.key], cross: true }),
    ev(T0 + Math.max(90, 3 * x.o.max) * 60, "end", "Temps maximal de la mission", "Le véhicule roule encore : la mission s'arrête à son temps maximal.")] });
  /* ---------- corner cases ---------- */
  if (bounds.length && cell.length) { const c = cell[0].o.if.find((q) => q.signal === "vcell"), low = +(c.value + 0.05).toFixed(3), A = aimsOf([...bounds, cell[0]]);
    put({ id: "veh-corner-cell", origin: "corner", name: `Corner case — approche à 1,5 m/s, batterie à ${fr(low, 2)} V par élément`, ...A, events: [on({ cellV: low }),
      ev(T0 - 2, "obstacle", "Un obstacle à 3 m devant", "", { plant: { obstacle: 3 } }),
      ev(T0, "go", "L'ordinateur de bord demande 1,5 m/s", "La batterie presque vide : le moteur est plus faible, la tension au bord de la coupure. Les deux bords à la fois.", { plant: { speed: 1.5 }, keys: A.keys, cross: true }),
      ev(T0 + 25, "clear", "L'obstacle s'en va", "", { plant: { obstacle: 0 } }), ev(T0 + 31, "halt", "Il demande l'arrêt", "", { plant: { speed: 0 } }), ev(T0 + 38, "end", "Fin de la mission", "La mission est jouée.")] }); }
  if (bounds.length && link.length) { const A = aimsOf([...bounds, ...link]);
    put({ id: "veh-corner-link", origin: "corner", name: "Corner case — liaison perdue en approche", ...A, events: [on(),
      ev(T0 - 2, "obstacle", "Un obstacle à 3 m devant", "", { plant: { obstacle: 3 } }), ev(T0, "go", "L'ordinateur de bord demande 1 m/s", "", { plant: { speed: 1 } }),
      ev(T0 + 2, "lost", "La liaison se coupe, l'obstacle approche", "Les deux à la fois : le véhicule doit s'arrêter, et ne pas toucher.", { plant: { link: 0 }, keys: A.keys, cross: true }),
      ev(T0 + 6, "back", "La liaison revient", "", { plant: { link: 1 } }), ev(T0 + 25, "clear", "L'obstacle s'en va", "", { plant: { obstacle: 0 } }),
      ev(T0 + 31, "halt", "Il demande l'arrêt", "", { plant: { speed: 0 } }), ev(T0 + 38, "end", "Fin de la mission", "La mission est jouée.")] }); }
  /* ---------- faults the bench inserts ---------- */
  put({ id: "veh-faults", origin: "fault", keys: [], name: "Pannes injectées — capteur de distance, pare-chocs, codeur", events: [on(),
    ev(T0, "go", "L'ordinateur de bord demande 0,6 m/s", "", { plant: { speed: 0.6 } }),
    ev(T0 + 6, "dsens", "Le fil du capteur de distance se coupe", "L'entrée tombe à 0 V : le logiciel doit le lire comme un capteur absent, et arrêter.", { plant: { dsens: 0 }, cross: true }),
    ev(T0 + 10, "dsens-back", "Le capteur est rebranché", "", { plant: { dsens: 1 } }),
    ev(T0 + 16, "bump", "Un choc de côté ouvre le pare-chocs", "Ce que le capteur de face ne voit pas : le logiciel arrête tant qu'il est ouvert.", { plant: { bump: 1 }, cross: true }),
    ev(T0 + 18, "bump-back", "Le pare-chocs se referme", "", { plant: { bump: 0 } }),
    ev(T0 + 24, "enc", "Le codeur se débranche", "La roue tourne, le compteur ne bouge plus : la traction tire sans que rien ne tourne — le logiciel doit couper, et le retenir.", { plant: { enc: 0 }, cross: true }),
    ev(T0 + 30, "enc-back", "Le codeur est rebranché", "Le défaut reste retenu jusqu'à la prochaine mise sous tension.", { plant: { enc: 1 } }), ev(T0 + 40, "end", "Fin de la mission", "Les pannes sont jouées.")] });
  /* ---------- the holdout set ---------- */
  if (reserve) for (let m = 0; m < 4; m++) { const r = rng((seed + m * 7919) >>> 0), E = [on({ soc: Math.round(40 + r() * 55) })];
    for (let k = 0; k < 8; k++) { const t = T0 + k * 15, o0 = r() < 0.5 ? +(2.5 + r() * 1.5).toFixed(2) : 0, v = +(r() * 1.5).toFixed(2), cut = r() < 0.1, st = r() < 0.08, app = !st && r() < 0.08, bump = r() < 0.05, steer = Math.round((r() - 0.5) * 1000), obs = o0;      // brake, then cut (v0.286.0) : the robot's emergency stop may be pressed with an obstacle ahead
      const fx = r(), frame = fx < 0.05 ? "bad" : fx < 0.09 ? "freeze" : "ok", lat = obs ? +((r() - 0.5) * 0.3).toFixed(2) : 0;      // the frames : a wrong CRC, a frozen heartbeat ; an obstacle offset to a side (v0.286.0)
      const said = [`consigne ${fr(v, 2)} m/s`, obs ? `obstacle à ${fr(obs, 2)} m${lat ? `, décalé de ${fr(Math.abs(lat), 2)} m à ${lat > 0 ? "gauche" : "droite"}` : ""}` : "rien devant", cut ? "liaison coupée" : null, frame === "bad" ? "trames corrompues" : frame === "freeze" ? "battement de cœur figé" : null, st ? "arrêt d'urgence" : null, app ? "arrêt de l'application" : null, bump ? "choc de côté" : null].filter(Boolean).join(", ");
      E.push(ev(t, `s${k}`, `Segment ${k + 1} : ${said}`, "Tiré au hasard dans l'enveloppe des exigences et autour.", { plant: { speed: v, obstacle: obs, obsLat: lat, link: cut ? 0 : 1, frame, estop: st ? 1 : 0, appStop: app ? 1 : 0, bump: bump ? 1 : 0, steer } })); }
    E.push(ev(T0 + 120, "rest", "Au repos", "L'ordinateur de bord demande l'arrêt.", { plant: { ...CLEAR } }), ev(T0 + 130, "end", "Fin de la mission", "La mission est jouée."));
    out.push({ veh: true, id: `reserve-${m + 1}`, origin: "reserve", kind: "mission", goal: { kind: "veh-rest", hold: 3000 }, keys: [], name: `Réserve ${m + 1}`, events: E }); }
  return out;
}
/** The nominal rule of a vehicle (a rule of the campaign, not a requirement) : once ready, the software never stops it in a nominal mission. → pass | fail */
export function vehNominalVerdict(rec) { let on = false; for (const x of rec || []) { if (x.ready) on = true; if (on && x.stop) return "fail"; } return on ? "pass" : "fail"; }
export const VEH_NOMINAL_RULE = { key: "NOMINAL", text: "Missions nominales : une fois prêt, aucun arrêt de sécurité", statement: "Règle de la campagne (pas une exigence de la liste) : dans une mission nominale, une fois prêt, le logiciel n'arrête jamais le véhicule par un défaut, une zone d'arrêt ou une perte de liaison." };
