/* DynamiteOrbit.ai — the one drop-down list that chooses the artefact a screen shows, at the head of its left panel, right under its title and
   the line « où suis-je » with its « Tour » (demande de JP, 29 novembre 2026 : « on a présentement différentes interfaces selon le module et c'est
   mêlant pour un humain qui doit chercher et réapprendre où sont les items » ; puis « descendre le menu déroulant juste au-dessous du tour… plus
   similaire aux autres pages » — never in a head bar : a screen puts it right after the `.side-head` of its left panel, core/where_ui.js slots
   the line in between). The same as the part studio's (modules/part_list.js) : a button
   that says what is chosen, a list grouped by kind — a colour per group, a pictogram, a short title and its number —, a field that narrows
   it as one types ; ↑ ↓ Entrée Échap (core/pick_list.js). The groups come from core/artefact_groups.js. */

import { el } from "../core/dom.js";
import { pickList } from "../core/pick_list.js";
import { pickCount } from "../core/artefact_groups.js";

/** o : { kind (what is chosen, for the test and the styles : « assembly », « board », « drawing »…), label, value, groups, onPick(id),
    empty, count: [one, many, how] (the words under the list) } → a `.side-actions` block to put right after the head of the left panel. */
export function artefactPick(o) {
  const words = o.count ? pickCount(o.groups, ...o.count) : "";
  return el("div", { class: "side-actions", "data-artefact-pick": o.kind },
    pickList({ label: o.label, value: o.value, groups: o.groups, empty: o.empty, onPick: o.onPick }),
    words ? el("small", { class: "muted", style: { display: "block", marginTop: ".25rem" } }, words) : null);
}
