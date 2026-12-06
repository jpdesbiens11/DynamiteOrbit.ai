/* DynamiteOrbit.ai — the housing at the end of a harness, made for one connector : of a board (its mechanical twin draws the header of its series,
   pcba/board_connectors.js) or of a purchased module that declares its connectors (`part.connectors` : a sensor on its board, an on-board
   computer, a speed controller, a servo). The usage it follows (JP, 6 décembre 2026 : « des connecteurs au bout des harnais de type mâle et le
   même connecteur femelle en 3D sur la carte ») : the wire-to-board connection — the header with male pins on the board, a housing with crimped
   female contacts on the harness — and the modelers (SolidWorks Electrical 3D, Creo Cabling) : the connector of the board and the connector of the
   cable are each a component, mated. So the housing is a PART OF ITS OWN in the assembly, a purchased part, that the end of the harness names
   (`ends[].inst`) : the assembly's bill of materials counts it, the STEP carries it, its « Raccordement » interface has the key of the header it
   is made for — and of no other — so it mates with it by itself, at its seat, with no volume in common (core/elec_mating.js, cad/connector_mating.js).
   Pure. */

import { CONNECTORS } from "../cad/elec_library.js";
import { SERIES } from "../cad/connector_series.js";
import { modelEnvelope, onBoard } from "../cad/connector_models.js";
import { matingOf } from "../cad/connector_mating.js";
import { FACES, faceKey, rotateFrame } from "../cad/vec.js";
import { boardConnectors, placedSolids, mateInterface } from "../pcba/board_connectors.js";
import { matingPart } from "./elec_mating.js";
import { solidFeature } from "./elec_parts.js";

const r4 = (x) => Math.round(x * 1e4) / 1e4 + 0;
/** The key of the « Raccordement » of a connector a module declares. */
export const moduleKey = (partId, ref) => `mod_${String(partId)}_${String(ref)}`.toLowerCase().replace(/[^a-z0-9_.-]+/g, "-");

/** The housing on the other side of a target { key, series, n, nets, label (« RVR-PCBA J5 »), board?, ref, part? }. o : { id }. → a part, or throws. */
export function housingFor(T, o = {}) {
  const c = CONNECTORS.find((x) => x.id === T.series), S = SERIES[T.series];
  if (!c || !S || !matingOf(S)) throw new Error(`${T.label} : la série « ${T.series || "?"} » n'a pas de boîtier d'en face dans la bibliothèque.`);
  const nets = Array.from({ length: T.n }, (_, k) => (T.nets || [])[k] || null), bodies = {};
  nets.forEach((net, k) => { bodies[`pole${k + 1}`] = { net: net || "NC", kind: "conductor", material: "CU-C110" }; });
  const header = { id: T.label, library: { poles: T.n }, bodies, interfaces: [{ id: "IF2", key: T.key }] }, m = matingPart(c, header, { id: o.id || "HSG-1" });
  for (const b of Object.values(m.bodies || {})) if (b.net === "NC") Object.assign(b, { net: null, kind: "floating", label: "contact libre" });
  return { ...m, name: `${c.maker} ${c.series} — ${m.name.split(" — ")[1]} — ${T.label}`, function: `Boîtier du harnais branché sur ${T.label} (${nets.map((x) => x || "—").join(" / ")}) : ${T.n} contact${T.n > 1 ? "s" : ""} à sertir`,
    library: { ...m.library, mates: T.key, for: T.label, ...(T.board ? { board: T.board } : {}), ...(T.part ? { module: T.part } : {}), jref: T.ref, contacts: T.n },
    notes: [...m.notes.slice(0, 2), `Les ${T.n} contacts à sertir (crimp contacts) de la série sont comptés dans la nomenclature du harnais qui y arrive ; leur référence et la section du fil sont sur la fiche de la série.`, "Les fils ne sont qu'amorcés (6 mm) : le harnais part de leur sortie (core/harness_attach.js)."] };
}
/** The housing for the connector `ref` of a board. → a part, or throws (no such connector, no series, a screw terminal). */
export function boardHousing(board, ref, lib = {}, o = {}) {
  const c = boardConnectors(board, lib).find((x) => x.ref === ref);
  if (!c) throw new Error(`${board.id} : aucun connecteur « ${ref} ».`);
  if (!c.series || !c.mating) throw new Error(`${board.id} ${ref} : ${c.why || c.problem || "aucune série"}`);
  return housingFor({ key: c.key, series: c.series, n: c.n, nets: c.nets, label: `${board.id} ${ref}`, board: board.id, ref }, o);
}

/* ---------- the connectors a purchased module declares ---------- */
/** The frame of a connector a module declares : `at` (the middle of the header's base on the face), `face` (where it mates toward), `rot` (a quarter
    turn about the face's normal). → { R, T } */
export function moduleFrame(cn) {
  const S = SERIES[cn.series], E = modelEnvelope(S, cn.poles), F = FACES[faceKey(cn.face || "+Z")], fr = rotateFrame({ o: [0, 0, 0], u: F.u, v: F.v, n: F.n }, Math.round((cn.rot || 0) / 90) * 90);
  const R = [0, 1, 2].map((i) => [fr.u[i], fr.v[i], fr.n[i]].map((x) => Math.round(x))), at = cn.at || [0, 0, 0], c = [E.L / 2, E.W / 2, 0];
  return { R, T: [0, 1, 2].map((i) => r4(at[i] - (R[i][0] * c[0] + R[i][1] * c[1] + R[i][2] * c[2]))) };
}
/** What a module's connector declaration may say wrong. → [text] */
export function moduleConnectorProblems(part) {
  const out = [];
  for (const cn of (part && part.connectors) || []) { const S = SERIES[cn.series];
    if (!S) out.push(`${cn.ref || "?"} : série « ${cn.series || "?"} » inconnue de la bibliothèque.`);
    else if (!onBoard(S) || !matingOf(S)) out.push(`${cn.ref} : la série « ${cn.series} » n'a pas de boîtier d'en face — seules les embases à picots et les barrettes en ont un.`);
    if (!(cn.poles >= 1)) out.push(`${cn.ref || "?"} : son nombre de pôles.`); }
  return out;
}
/** The targets of the connectors a module declares, for housingFor. */
export const moduleTargets = (part) => ((part && part.connectors) || []).filter((cn) => SERIES[cn.series] && matingOf(SERIES[cn.series])).map((cn) => ({ key: moduleKey(part.id, cn.ref), series: cn.series, n: cn.poles, nets: cn.nets || [], label: `${part.id} ${cn.ref}`, part: part.id, ref: cn.ref }));
/** In the step that changes a module (or a project that holds one), its declared connectors follow : the header of each drawn on its face
    (unless the module is a STEP or says `draw: false`), its « Raccordement » interface written again. What the module owns is kept. Mutates. */
export function syncModuleConnectors(project) {
  for (const p of (project && project.parts) || []) {
    if (!Array.isArray(p.connectors) || p.family === "pcb") continue;
    const feats = [], ifs = [], bodies = {};
    for (const cn of p.connectors) { const S = SERIES[cn.series]; if (!S || !onBoard(S) || !(cn.poles >= 1)) continue;
      const F = moduleFrame(cn), body = `cn:${cn.ref}`;
      if (!p.step && cn.draw !== false) for (const s of placedSolids(S, cn.poles, F)) { const k = s.pole || 0, net = k && cn.nets && cn.nets[k - 1], b = s.body ? `${body}~${net || "pins"}` : body;
        feats.push({ ...solidFeature({ ...s, body: b }), id: `cn.${cn.ref}.${s.id}` });
        if (!bodies[b]) bodies[b] = s.body ? { material: "CU-C110", net: net || null, kind: net ? "conductor" : "floating", color: "#c8a165", label: `${cn.ref} · ${net || "broches"}` } : { material: "GENERIC-COMPONENT", kind: "insulator", color: S.color, label: `${cn.ref} · ${cn.series}` }; }
      ifs.push(mateInterface(S, cn.poles, F, { id: `CN_${cn.ref}`, name: `Raccordement ${cn.ref}`, key: moduleKey(p.id, cn.ref), partner: `Boîtier de câble de ${cn.ref}` })); }
    const features = [...(p.features || []).filter((f) => !String(f.id || "").startsWith("cn.")), ...feats], interfaces = [...(p.interfaces || []).filter((i) => !i.connector), ...ifs];
    const keep = Object.fromEntries(Object.entries(p.bodies || {}).filter(([k]) => !k.startsWith("cn:"))), all = { ...keep, ...bodies };
    if (JSON.stringify(features) !== JSON.stringify(p.features || [])) p.features = features;
    if (JSON.stringify(interfaces) !== JSON.stringify(p.interfaces || [])) p.interfaces = interfaces;
    if (JSON.stringify(all) !== JSON.stringify(p.bodies || {})) p.bodies = all;
  }
}
/** Every connector of the project a housing can be made for : the series connectors of the product boards, the declared connectors of the modules.
    → [{ key, series, n, nets, label, board?, part?, ref, mating }] */
export function matingTargets(project, lib = {}) {
  const out = [];
  for (const b of (project && project.boards) || []) for (const c of boardConnectors(b, lib)) if (c.series && c.mating) out.push({ key: c.key, series: c.series, n: c.n, nets: c.nets, label: `${b.id} ${c.ref}`, board: b.id, ref: c.ref, mating: c.mating });
  for (const p of (project && project.parts) || []) for (const t of moduleTargets(p)) out.push({ ...t, mating: matingOf(SERIES[t.series]) });
  return out;
}
