---
name: orbit-hpdc
description: High pressure die casting (HPDC). When the AI designs, changes or reviews a part made by high pressure die casting in aluminium, zinc or magnesium: walls, draft, fillets, ribs, bosses and cored holes, porosity and machining stock, parting line and ejector marks, tolerances, heat treatment and what the die caster needs. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# High pressure die casting (HPDC)

> DynamiteOrbit.ai skill `hpdc` — 19 rules applied (11 MUST, 7 SHOULD, 1 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

When the AI designs, changes or reviews a part made by high pressure die casting in aluminium, zinc or magnesium: walls, draft, fillets, ribs, bosses and cored holes, porosity and machining stock, parting line and ejector marks, tolerances, heat treatment and what the die caster needs.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### Walls, sections and corners

- **HPDC-01** [MUST] Keep walls thin and in the alloy's range: aluminium about 2 mm typical (≈ 1.5–4.5 mm for A380-type alloys), magnesium 1–4 mm, zinc 0.5–2 mm by flow distance and area. — Why: A thick wall traps shrink porosity and lengthens the cycle; too thin does not fill. · Sources: dynacast-faq, hu-mg-course, zinc-design-rules, nadca-4a-2021 (Dynacast FAQ; Hu slide 25; zinc 'Wall thickness') · Tool check: CST-01
- **HPDC-02** [MUST] Keep walls uniform: within ±10 % of the typical wall around cored holes and metal savers, the range within 2 × the thinnest wall, no isolated mass thicker than 2 × the wall — core it out. — Why: A heavy section freezes last and holds the porosity exactly where it is drilled and tapped. · Sources: nadca-4a-2021, nadca-6-2021, zinc-design-rules (4A-25 (±10 %); 4A-36 (2 ×); G-6-1) · Tool check: CST-07
- **HPDC-03** [MUST] Fillet every inside corner: equal walls R = 1 to 1.25 × the wall, walls of different thickness R = 2/3 of their sum, never under 0.5 mm on a small part (1.5 mm typical on a large one); external corners sharp only at the parting line. — Why: A sharp corner hinders flow, cracks the die steel and concentrates stress in the casting. · Sources: nadca-6-2021, nadca-4a-2021, zinc-design-rules (G-6-2 (p. 6-4); 4A-36; G-6-3) · Tool check: CST-03

### Draft

- **HPDC-04** [MUST] Draft every wall in the die draw: 1–2° by default for aluminium and magnesium (inside walls and cores twice the outside, e.g. 2° inside and 1° outside for features ≥ 25 mm deep), about 0.5° outside and 1° inside for zinc. — Why: The alloy shrinks onto cores: without draft it drags, solders to the steel and damages the die. · Sources: nadca-4a-2021, zinc-design-rules, cwm-diecast (4A-21 and 4A-22 'Draft requirements'; zinc 'Draft') · Tool check: CST-02

### Ribs, bosses and cored holes

- **HPDC-05** [SHOULD] Make a rib no taller than about the wall it stands on unless it is cored out underneath, and use ribs rather than mass to stiffen; give a boss whose height exceeds its diameter a rib, and leave ≥ 6.5 mm between bosses on a large casting. — Why: A tall solid rib or a lone boss is a hot spot; ribs feed and stiffen without mass. · Sources: nadca-6-2021, nadca-4a-2021 (G-6-3 Figs. 1–2; 4A-36)
- **HPDC-06** [MUST] Give a boss around a tapped hole an outside diameter ≥ 2 × the hole. — Why: A thin ring around a thread splits when the screw is tightened. · Sources: practice · Tool check: CST-04
- **HPDC-07** [MUST] Core holes parallel to the die draw, Ø ≥ 3 mm, blind depth within the NADCA table (aluminium: Ø3.2 → 7.9 mm, Ø6.35 → 25 mm, Ø12.7 → 51 mm); on a large casting Ø ≥ 6 mm and L/D ≤ 4 below Ø12.5. — Why: A slender core pin bends, overheats and breaks; a cored hole saves machining and porosity. · Sources: nadca-4a-2021 (4A-26 'Hole depths'; 4A-36. The tool flags under Ø3 and beyond 3 × Ø blind, 6 × Ø through) · Tool check: CST-06
- **HPDC-08** [SHOULD] Core a hole that will be tapped to the NADCA cored-hole size for its thread, tap it without removing the draft, and add a countersink at its mouth; cast a thread only in zinc (≥ M8, pitch ≥ 1). — Why: A cored then tapped hole keeps the dense skin; a cast aluminium thread does not come out of the die. · Sources: nadca-4a-2021, zinc-design-rules (S-4A-9 (p. 4A-28); zinc 'Threads')
- **HPDC-09** [SHOULD] Open every feature you can toward the parting line; each side opening needs a slide (moving die component) that adds cost, wear and its own tolerance. — Why: A slide adds a moving-component tolerance and die maintenance. · Sources: nadca-4a-2021 (MDC pages 4A-11 and 4A-12) · Tool check: CST-08

### Porosity, machining and pressure tightness

- **HPDC-10** [MUST] Machine only datums, bores, threads and sealing faces, with stock ≥ 0.25 mm and as little as possible (≤ 1.5 mm on a large casting), so the cut stays in the dense skin. — Why: Deep cuts open the porosity of the core of the wall on seal faces and threads. · Sources: nadca-4a-2021, cwm-diecast (S/P-4A-13 (p. 4A-34); 4A-37; CWM Fig. 3) · Tool check: CST-05
- **HPDC-11** [MUST] Mark the zones where porosity is not acceptable (seal faces, tapped holes, pressure walls) and, for a pressure-tight part, core rather than machine, avoid machining both sides of one wall, and specify vacuum assist or impregnation and the leak test. — Why: Zero porosity does not exist in HPDC; an unmarked critical zone is found leaking at the test. · Sources: nadca-6-2021, cwm-diecast, nadca-3-2021 (G-6-1 (p. 6-3); NADCA 3 p. 3-8) · Not checked by the tool: Porosity zones and the leak test are on the drawing; the part model does not carry them.

### Parting line, datums and tolerances

- **HPDC-12** [MUST] Put the datums and the features machined from them in the same die half as far as possible, and show both the as-cast and the machined dimension. — Why: A datum across the parting line adds the parting-line tolerance and the die shift to every machined feature. · Sources: nadca-4a-2021, cwm-diecast (4A-19; 4A-34) · Not checked by the tool: Datums are on the drawing; the DFx engine does not read the datum scheme.
- **HPDC-13** [SHOULD] Use NADCA standard tolerances by default (aluminium, zinc, magnesium: ±0.25 mm up to 25 mm, plus ±0.025 mm per extra 25 mm, in one die half), add the parting-line allowance across it (aluminium +0.14 mm up to 65 cm² projected), and ask precision values only where needed. — Why: Precision tolerances everywhere raise die cost and shorten die life. · Sources: nadca-4a-2021 (Tables S-4A-1 and S-4A-2)
- **HPDC-14** [SHOULD] Allow standard flatness of 0.20 mm up to 75 mm plus 0.08 mm per extra 25 mm, keep standard draft on walls under a flat face and no large boss beneath it. — Why: A large flat face distorts on ejection and cooling. · Sources: nadca-4a-2021 (S-4A-8 (p. 4A-23))
- **HPDC-15** [SHOULD] Keep the cosmetic face in the cover half, ejector pins and cast lettering in the ejector half, pins on ribs, bosses or near walls, and allow their marks (±0.38 mm, raised preferred) and parting-line flash (≤ 0.38 mm after trim). — Why: Ejector and trim marks on a cosmetic or functional face are rejected at inspection. · Sources: cwm-diecast, nadca-6-2021 (CWM p. 6 and Table 4; G-6-4)
- **HPDC-16** [TIP] Raise cast lettering, strokes ≥ 0.25 mm wide, no taller than wide, flanks drafted > 10°. — Why: Fine or sunken lettering does not fill and wears the die. · Sources: nadca-6-2021 (G-6-7 (p. 6-10))

### Alloy and heat treatment

- **HPDC-17** [MUST] Do not ask for a full T6 on a conventional HPDC part: specify as-cast, T5 or a stabilising treatment, or a vacuum or structural process and alloy when T6 strength is needed. — Why: Gas trapped in the casting expands in the solution treatment and blisters or distorts the part. · Sources: nadca-3-2021, doglione-t6 (NADCA 3 p. 3-9; Doglione pp. 64–65) · Not checked by the tool: The heat treatment is a note of the drawing; the DFx engine does not read it.
- **HPDC-18** [SHOULD] Choose the alloy for the job: A380-type aluminium for general housings, zinc for small precise parts and cast threads, magnesium for the lightest thin walls; state the alloy and temper. — Why: Each alloy fills, wears the die and corrodes differently; die life is about 150 000 shots in aluminium and over a million in zinc. · Sources: dynacast-faq, practice

### What the die caster needs

- **HPDC-19** [MUST] Give the die caster the 3D model with the die draw and the cosmetic side, the alloy, the annual volume, the porosity-critical zones, the as-cast and machined dimensions with their datums, and answer their DFM review (gating, overflows, vents, slides) before the die is cut. — Why: Gates, overflows and vents are the die caster's design; a part drawn without them forces late changes to the die. · Sources: cwm-diecast, practice · Not checked by the tool: A judgement on the package, made by the reviewer and the die caster.

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
