/* DynamiteOrbit.ai — the housing on the other side, as a part (JP, 5 décembre 2026 : « les 3D des connecteurs détaillés… »). From the
   part of a board connector of the Library (core/elec_parts.js : connectorPart) comes the part that mates with it — the cable housing of a
   wire-to-board header, the socket strip of a pin strip — built from the same numbers (cad/connector_mating.js). Its « Raccordement »
   interface has the key of the header's : put in the same assembly, the two mate by themselves, the housing at its seat over the header.
   Its socket contacts are conductors of the header's nets, its wires a body of their own (insulated : they are only started). A
   purchased part, of the usual kind : the maker's housing, its crimp contact and its wire gauge are on its data sheet. Pure. */

import { seriesOf, DIMS_LEVELS } from "../cad/connector_series.js";
import { modelEnvelope } from "../cad/connector_models.js";
import { solidsBox } from "../cad/connector_solids.js";
import { matingOf, matingSolids, matingSeat, matingLevel, MATING_WORDS, G } from "../cad/connector_mating.js";
import { solidFeature } from "./elec_parts.js";

const fr = (x) => String(x).replace(".", ",");
/** The nets of a connector part, in the order of its poles : those of its pole bodies, or the one of its contacts. */
export function netsOf(spec) {
  const B = spec.bodies || {}, poles = Object.keys(B).filter((k) => /^pole\d+$/.test(k)).sort((a, b) => +a.slice(4) - +b.slice(4));
  return poles.length ? poles.map((k) => B[k].net) : B.contacts ? [B.contacts.net] : [];
}
/** Can this part receive a housing on the other side ? → the kind ("plug", "silo", "socket") or null. */
export function canMate(spec) { const S = spec && spec.library && !spec.step ? seriesOf(spec.library.ref) : null; return S && spec.interfaces && spec.interfaces.some((i) => i.id === "IF2") ? matingOf(S) : null; }

/** The housing on the other side of the connector part `header`. c : its family in the Library ; o : { id }. */
export function matingPart(c, header, o = {}) {
  const S = seriesOf(c.id), kind = matingOf(S); if (!kind) throw new Error(`${c.maker} ${c.series} : pas de boîtier d'en face dans la bibliothèque (seules les embases à picots et les barrettes en ont un).`);
  const poles = header.library.poles, nets = netsOf(header), E = modelEnvelope(S, poles), solids = matingSolids(S, poles), B = solidsBox(solids), raccord = header.interfaces.find((i) => i.id === "IF2");
  if (nets.length > 1) for (const s of solids) if (s.body === "contacts" && s.pole && s.pole <= nets.length) s.body = `pole${s.pole}`;
  const bodies = {};
  for (const s of solids) if (s.body && !bodies[s.body]) { const k = /^pole(\d+)$/.exec(s.body);
    bodies[s.body] = s.body === "wires" ? { material: "GENERIC-COMPONENT", kind: "insulator", label: "Fils (amorces)" } : { material: "CU-C110", net: k ? nets[+k[1] - 1] : nets[0], kind: "conductor", label: k ? nets[+k[1] - 1] : nets[0] }; }
  const W = MATING_WORDS[kind], seat = matingSeat(S);
  return { dw: "part/1", id: o.id || `${header.id}-F`, name: `${c.maker} ${c.series} — ${W.label.toLowerCase()}, ${poles} pôle${poles > 1 ? "s" : ""}`, function: `${W.say} : reçoit ${header.id} (${nets.join(" / ")})`,
    family: "connector", process: "purchased", material: "GENERIC-COMPONENT", elec: { kind: "insulator" }, look: { color: S.mateColor || S.color },
    library: { ref: c.id, maker: c.maker, series: c.series, kind: c.kind, poles, a: c.a, ...(c.v ? { v: c.v } : {}), seen: c.seen, shape: S.model, dims: S.dims, mating: kind, for: header.id },
    params: { L: { expr: String(B.L), unit: "mm", label: "Longueur (rangée des pôles)", group: "Enveloppe (boîtier d'en face)" }, W: { expr: String(B.W), unit: "mm", label: "Profondeur", group: "Enveloppe (boîtier d'en face)" }, H: { expr: String(B.H), unit: "mm", label: "Hauteur, fils compris", group: "Enveloppe (boîtier d'en face)" } },
    bodies, features: [...solids.map(solidFeature), { op: "interfaces" }],
    interfaces: [{ id: "IF1", type: "planar", name: `Raccordement ${nets.join(" / ")}`, key: raccord.key, partner: header.id, side: "B", face: "-Z", level: matingLevel(S, poles), at: [E.L / 2, E.W / 2], params: { w: E.L, h: E.W } }],
    notes: [`Boîtier d'en face de ${header.id} (${c.maker} ${c.series}) : ${W.say.toLowerCase()}. Mis en place, son fond est à ${fr(seat)} mm de la carte ; il se met de lui-même sur l'embase par l'interface « Raccordement », de même clé.`,
      `Reconstruit d'après les cotes de la série (${DIMS_LEVELS[S.dims].label}) : ses contacts autour des broches, ses verrous dans les fenêtres ou sous la rampe de l'embase, ${fr(G)} mm de jeu entre les deux boîtiers. La forme du boîtier, de son contact à sertir et de ses verrous est d'usage, dessinée en proportion : ce n'est pas le boîtier du fabricant. Sa référence, son contact et la section du fil sont sur sa fiche.`,
      "Les fils ne sont qu'amorcés (6 mm) : le faisceau se dessine à part."] };
}
