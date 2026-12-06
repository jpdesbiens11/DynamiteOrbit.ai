---
name: orbit-wire-harness
description: Wire harness: routing, wires, formboard, harness BOM. When the AI designs, routes, changes or reviews a wire harness between connectors, sensors and boards: its ends and pins, its wires (gauge, colour, net), its route through clips and ties, its bend radius, its formboard, wire list and bill of materials. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# Wire harness: routing, wires, formboard, harness BOM

> DynamiteOrbit.ai skill `wire-harness` — 21 rules applied (12 MUST, 9 SHOULD, 0 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

When the AI designs, routes, changes or reviews a wire harness between connectors, sensors and boards: its ends and pins, its wires (gauge, colour, net), its route through clips and ties, its bend radius, its formboard, wire list and bill of materials.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### Ends, pins and wires

- **WH-01** [MUST] Name every wire end as a contact of a connector of the harness (end.pin), within the number of ways of its housing. — Why: A wire that names no contact is crimped nowhere; the wire list and the formboard cannot show it. · Sources: practice · Tool check: HRN-01
- **WH-02** [MUST] Crimp one wire per contact; join wires by a splice drawn as such, never two wires in one crimp barrel. — Why: Two wires in one crimp barrel make a non-conforming crimp and a hidden fault. · Sources: practice, ipc-whma-a-620 · Tool check: HRN-02
- **WH-03** [MUST] Give each wire the net of the board pin it lands on, read from the nets of the board; a crossed wire is a design error. — Why: A crossed wire puts a voltage where the board does not expect it. · Sources: practice · Tool check: HRN-03
- **WH-04** [MUST] Give every wire a path through the segments of the harness, and every segment at least one wire. — Why: A wire without a path has no length; an empty segment is a bundle of nothing. · Sources: practice · Tool check: HRN-07
- **WH-05** [SHOULD] Give every wire a colour, IEC 60757 two-letter codes, a stripe after the slash; keep one colour per function across the product. — Why: Colours let the harness maker and the technician tell wires apart. · Sources: practice · Tool check: HRN-08
- **WH-06** [MUST] Size each wire for its current: at most the ampacity of its gauge (60 °C column, single wire in free air), and look again above 80 % since a bundle runs hotter. — Why: An undersized wire heats; in a bundle it heats more. · Sources: awg-wiki · Tool check: HRN-06
- **WH-07** [SHOULD] Plug the spare ways of a sealed housing. — Why: An empty way of a sealed housing lets water in. · Sources: practice · Tool check: HRN-09

### Route and support

- **WH-08** [MUST] Bend the completed harness at no less than 3 × its outside diameter (6 × with coaxial cable or AWG 8 and larger, 10 × with polyimide insulated wires); prefer 10 ×. — Why: A tighter bend crushes the insulation and fatigues the conductors. · Sources: nasa-8739-4 (Table 7-1) · Tool check: HRN-04
- **WH-09** [MUST] Support the harness on the structure (connector, clip, fixed tie) at least every 150 mm, and close to each connector. — Why: A free bundle vibrates, chafes and pulls on its contacts. · Sources: practice, nasa-8739-4 (7.2.29) · Tool check: HRN-05
- **WH-10** [SHOULD] Space the ties along the bundle by its diameter: 19.1 mm up to 6.4 mm, 38.1 mm at 12.7 mm, 50.8 mm at 25.4 mm, 76.2 mm above; one tie on each side of a breakout. — Why: Ties too far apart let the wires spread and snag. · Sources: nasa-8739-4 (Table 9-1; 9.6.2)
- **WH-11** [MUST] Leave each connector straight and stress relieved before the first bend. — Why: A bend right at the housing pulls the contacts out of their cavities. · Sources: nasa-8739-4 (7.2.20; 7.2.28) · Not checked by the tool: The tool draws a straight lead of 2 × the bundle diameter at each end, but does not check a backshell or a strain relief: a person checks it on the assembly.
- **WH-12** [MUST] Route the harness clear of every part, sharp edge and moving part; protect it where it passes an edge. — Why: A harness that crosses a part cannot be fitted; on an edge it chafes through. · Sources: nasa-8739-4, practice (7.2.30; 7.2.31) · Tool check: HRN-11
- **WH-13** [SHOULD] Attach each end to its housing in the assembly so the route follows the connector when it moves. — Why: An end typed by hand drifts from the connector it should leave. · Sources: practice · Tool check: HRN-10
- **WH-17** [MUST] Give each end the housing of the series of the header it plugs into, with the same number of ways; on a screw terminal, crimp a ferrule on each wire. — Why: A housing of another series or another way count does not plug in, or plugs in offset. · Sources: practice · Tool check: HRN-12
- **WH-18** [MUST] Make the housing plug in one way only, its way 1 on way 1 of the header; check the keying and the pin 1 of any housing the tool did not make. — Why: A housing turned over crosses every wire at once. · Sources: practice · Tool check: HRN-13
- **WH-19** [SHOULD] Give every board connector meant for a harness an end, and every end a connector that exists and takes a harness. — Why: A forgotten connector is an unplugged function; an end without a connector hangs. · Sources: practice · Tool check: HRN-14
- **WH-20** [SHOULD] Leave room to unplug each housing: free along its axis over its stroke and a little more, room around it for two fingers. — Why: A connector that cannot be gripped is pulled out by its wires. · Sources: practice · Tool check: HRN-15
- **WH-21** [SHOULD] Mate the housing of each end on its connector in the assembly, so that its envelope and the true exit of its wires are seen. — Why: A housing set beside its connector shows neither the room it takes nor where the wires really leave. · Sources: practice · Tool check: HRN-16
- **WH-14** [SHOULD] Keep splices out of bends and at least two harness diameters from a breakout, staggered. — Why: A splice in a bend breaks; splices side by side swell the bundle. · Sources: nasa-8739-4 (7.2.35; 7.2.36; 7.2.37)

### Formboard, wire list, BOM

- **WH-15** [MUST] Issue the formboard with the branch lengths between ends and breakouts, the face of each connector with its ways numbered, the wire list and the harness BOM, from the same definition. — Why: The harness maker builds on the formboard: a length or a pin that differs between documents is a wrong harness. · Sources: practice · Not checked by the tool: The tool writes the three documents from the same definition; that the sheet is complete is a review item, not a computed check.
- **WH-16** [SHOULD] Add a service loop at each end (about 30 mm) to the cut length of each wire. — Why: Without slack, a contact cannot be re-crimped and the connector is pulled when unplugged. · Sources: practice

## Lessons learned

What earlier projects learned in this trade (DynamiteOrbit.ai › Produit › Expérience : the base memory of the platform, the team's, this project's — confirmed by a person ; written in French, as the memory). Take them as house rules ; when one does not apply here, say why.

- **XP-001** (base) Vérifier le jour avant de figer les hauteurs : un toron de diamètre D demande un rayon R ≥ 3 D, et un demi-tour demande 2 R de jour. — *Une carte vissée sous un couvercle, ses composants vers le bas, au-dessus d'un module relié par un harnais.* Source : NASA-STD-8739.4A, tableau 7-1 (rayon de courbure minimal 3 × le diamètre d'un harnais AWG 10 et plus fins), lu — core/harness_data.js ; le constat sur l'exemple fictif. (read)
- **XP-002** (base) Prévoir 2 R de chemin droit à la sortie d'un presse-étoupe avant le premier obstacle, et faire passer les torons hors de l'ombre des modules. — *Un toron qui sort d'un presse-étoupe vers des modules posés près de la paroi.* Source : Usage du câblage (sortie dans l'axe, sans contrainte sur le presse-étoupe) ; le constat sur l'exemple fictif. (usual)
- **XP-106** (base, already checked by the tool since v0.338.0) Un harnais se lit à travers les niveaux de son assemblage : un boîtier accouplé dans un sous-assemblage est branché. — *Un harnais dont un bout arrive sur une carte rangée dans un sous-assemblage.* Source : Constat sur l'exemple fictif de la plateforme. (own)
- **XP-107** (base, already checked by the tool since v0.339.0) Un bout sur bornier à vis prend un embout de câblage isolé par fil (sa section, sa longueur dénudée), ni boîtier ni contact. — *Un bout de harnais posé sur un bornier à vis.* Source : Constat sur l'exemple fictif de la plateforme. (own)

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
