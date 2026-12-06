---
name: orbit-pcba-assembly
description: PCBA assembly: SMT, THT, inspection, coating. When the AI prepares a board for assembly: sides and part spacing, through-hole parts, fiducials, land patterns, pad copper balance, panelization and break lines, polarity marks, BOM and placement file, and the assembler's order and preview. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# PCBA assembly: SMT, THT, inspection, coating

> DynamiteOrbit.ai skill `pcba-assembly` — 23 rules applied (10 MUST, 13 SHOULD, 0 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

When the AI prepares a board for assembly: sides and part spacing, through-hole parts, fiducials, land patterns, pad copper balance, panelization and break lines, polarity marks, BOM and placement file, and the assembler's order and preview.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### Placement for assembly

- **PCA-01** [SHOULD] Orient polarized parts of one type in one direction (two at most) and ICs with pin 1 in the same corner. — Why: Mixed orientations cause placement and inspection errors. · Sources: practice, jlc-pcba-faq2 · Tool check: PCBA-34
- **PCA-02** [SHOULD] Put all SMT parts on one side when possible; JLCPCB Economic PCBA places one side only. — Why: A second SMT side doubles setup, stencil and fixture cost. · Sources: jlc-pcba-cap, jlc-pcba-price · Tool check: PCBA-31
- **PCA-03** [SHOULD] Use as few through-hole parts as possible, all on the same side; they are wave or hand soldered at extra cost. — Why: Each THT side adds a process step and manual joints. · Sources: jlc-pcba-cap, jlc-pcba-price · Tool check: PCBA-32
- **PCA-04** [MUST] Respect assembler part-to-part spacing, e.g. JLCPCB 0402–0402 0.15 mm, 0603–0603 0.18 mm, chip–SOIC 0.4 mm, chip–QFP 0.5 mm, chip–QFN/BGA 1.0 mm, BGA–BGA 2.0 mm; courtyards never overlap. — Why: Bridging, nozzle collisions and blocked AOI. · Sources: jlc-smd-spacing, ipc-7351 · Tool check: PCBA-20
- **PCA-05** [SHOULD] Leave rework access: ≥2 mm free around QFN/BGA for hot-air and nozzles, and no tall part shading a fine-pitch part from inspection. — Why: Parts that cannot be reworked turn a single defect into a scrapped board. · Sources: jlc-smd-spacing, practice
- **PCA-06** [SHOULD] Put tall, heavy and THT parts on top; bottom SMT parts only small, light ones that survive a second reflow, with height checked against the enclosure. — Why: Heavy bottom parts fall off in reflow; tall parts clash with the case. · Sources: practice
- **PCA-07** [SHOULD] Keep MLCCs and other brittle parts away from break lines and orient them with their long axis parallel to the line. — Why: Depanel bending cracks MLCCs, which then fail short later. · Sources: practice

### Fiducials, land patterns and panels

- **PCA-08** [MUST] Place three global fiducials per SMT side: 1 mm copper dot, 2 mm mask opening, ≥3.35 mm from the edge, asymmetric so the board cannot load rotated. — Why: No vision reference; Standard PCBA requires fiducials. · Sources: jlc-rails-fid, jlc-pcba-cap, practice · Tool check: PCBA-33
- **PCA-09** [SHOULD] Add two local fiducials at diagonal corners of each ≤0.5 mm pitch QFP/QFN or BGA. — Why: Global fiducials alone may not place fine pitch accurately. · Sources: practice, ipc-2221b
- **PCA-10** [SHOULD] Panelize boards under 70 × 70 mm or for volume: 5 mm rails on two sides carrying fiducials and 2 mm tooling holes. — Why: Small boards cannot run on the line; no clamp area. · Sources: jlc-process-edge, jlc-rails-fid, jlc-pcba-cap
- **PCA-11** [MUST] Use V-score only for straight lines across the whole panel (panel ≥70 × 70 mm, parallel lines ≥2 mm apart, not on 0.4 mm); otherwise mouse bites with copper ≥0.2 mm away. — Why: Panel refused, or copper torn at the break. · Sources: jlc-panel, jlc-pcb-cap · Not checked by the tool: The tool draws no panel; the panel is the fab's or a person's.
- **PCA-12** [MUST] Give both pads of a 2-terminal chip the same copper load: same trace width or reliefs to planes, no one pad on a plane and the other on a thin trace. — Why: Uneven heating lifts one end: tombstones on 0402 and smaller. · Sources: suntron-tomb · Not checked by the tool: The copper balance of the two pads of a chip is not computed by the tool.
- **PCA-13** [SHOULD] Prefer 0402 passives and 0603+ for power or HV; use 0201 only when density forces it (JLCPCB Economic minimum 0402). — Why: 0201 raises defect rate and excludes the economic service. · Sources: jlc-pcba-cap, practice
- **PCA-14** [MUST] Use IPC-7351 land patterns (nominal density) checked against the actual MPN package drawing, never a look-alike footprint. — Why: Wrong land pattern gives opens, bridges or tombstones. · Sources: ipc-7351, suntron-tomb · Not checked by the tool: Generated footprints are nominal (pcba/footprint_gen.js); the check against the MPN's package drawing is a person's.
- **PCA-15** [SHOULD] Draw footprints with 0° matching the part's orientation in its tape (pin 1 per EIA-481 / IPC-7351 zero orientation). — Why: Rotation errors in the CPL and parts placed backwards. · Sources: jlc-pcba-faq2, ipc-7351
- **PCA-16** [MUST] Mark pin 1 and polarity outside the part body so they stay visible after placement: cathode band or triangle, '+' on polarized capacitors, pin-1 dot on ICs. — Why: JLCPCB checks polarity from silkscreen, and silkscreen wins over the CPL. · Sources: jlc-pcba-faq2 · Not checked by the tool: Polarity marks outside the body are not judged on the silkscreen by the DRC.

### BOM, placement file and the assembler

- **PCA-17** [MUST] BOM: refdes, qty, value, package, manufacturer, MPN, assembler part number (e.g. LCSC Cxxxx), DNP flagged; parts not confirmed are not assembled. — Why: Wrong or missing parts, or substitutions nobody approved. · Sources: jlc-pcba-faq2, practice · Not checked by the tool: The order refuses a line without MPN or LCSC (orderReady) — a gate of the order, not a DRC rule id.
- **PCA-18** [MUST] CPL: Designator, Mid X, Mid Y, Layer (Top/Bottom), Rotation; mm, positive rotation counter-clockwise, origin consistent with the Gerbers. — Why: Parts placed at the wrong place or angle. · Sources: jlc-cpl, practice · Not checked by the tool: The tool writes the CPL itself (jlcPackage); its rotation offsets are checked in the assembler's preview (PCA-22).
- **PCA-19** [SHOULD] Provide an assembly drawing (top and bottom) with refdes, polarity, DNP parts, special processes and the assembly class. — Why: Operator cannot resolve polarity or DNP questions. · Sources: practice, ipc-pcba-guidance
- **PCA-20** [MUST] Choose Economic or Standard PCBA from the capabilities: Economic = one side, ≥0402, 0.8–1.6 mm, no V-cut; Standard = both sides, 01005, rails and fiducials required. — Why: Order rejected or repriced after upload. · Sources: jlc-pcba-cap · Not checked by the tool: The service tier is chosen by a person from the board and the assembler's capabilities.
- **PCA-21** [SHOULD] Keep BOM lines few: reuse values and prefer JLCPCB basic parts; each extended part adds a feeder loading fee (US$3.07 Economic, $1.53 Standard when read). — Why: Extra lines and extended parts multiply the cost of small runs. · Sources: jlc-pcba-price, practice · Tool check: PCBA-35
- **PCA-22** [MUST] Check every part in the placement preview and correct rotation offsets in the CPL, including bottom-side parts; silkscreen polarity must agree. — Why: JLCPCB's 0° can differ from yours; a conflict is resolved by the silkscreen. · Sources: jlc-pcba-faq2, jlc-cpl · Not checked by the tool: Rotation offsets are seen in the assembler's placement preview, outside the tool.
- **PCA-23** [SHOULD] Read the fab DFM report and fix or justify each item before paying; it checks geometry, not design intent or footprint correctness. — Why: DFM-clean boards can still be wrong; holds delay the order. · Sources: practice

## Lessons learned

What earlier projects learned in this trade (DynamiteOrbit.ai › Produit › Expérience : the base memory of the platform, the team's, this project's — confirmed by a person ; written in French, as the memory). Take them as house rules ; when one does not apply here, say why.

- **XP-105** (base, already checked by the tool since v0.333.0) Une pièce traversante tient les deux faces de la carte au placement. — *Un composant traversant (une barrette, une embase) placé par l'outil.* Source : Constat sur l'exemple fictif de la plateforme. (own)

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
