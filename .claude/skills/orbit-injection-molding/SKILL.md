---
name: orbit-injection-molding
description: Plastic injection molding. When the AI designs, changes or reviews a plastic part made by injection molding: walls, draft, ribs, bosses, snap-fits, hinges, undercuts, gates, tolerances, inserts, the resin and what the molder needs. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# Plastic injection molding

> DynamiteOrbit.ai skill `injection-molding` — 25 rules applied (13 MUST, 11 SHOULD, 1 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

When the AI designs, changes or reviews a plastic part made by injection molding: walls, draft, ribs, bosses, snap-fits, hinges, undercuts, gates, tolerances, inserts, the resin and what the molder needs.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### Walls and corners

- **IM-01** [MUST] Keep the nominal wall inside the resin's range (e.g. ABS 1.14–3.56 mm, PC 1.02–3.81 mm, PA 0.76–2.92 mm, POM 0.76–3.05 mm), usually 2–3 mm for a housing. — Why: Too thin short-shots; too thick sinks, voids and lengthens the cycle. · Sources: protolabs-wall, fictiv-ebook, protolabs-im (Protolabs wall chart; Fictiv p. 7) · Tool check: MLD-01
- **IM-02** [MUST] Keep walls uniform: adjacent walls no thinner than 40–60 % of each other, the whole part within 1.5:1, and taper any change over about 3 × the step. — Why: Thick spots cool last: sink on the A-surface, voids inside, warp. · Sources: protolabs-wall, protolabs-defects, dupont-gdp, xometry-ribs (Protolabs 'basics'; DuPont p. 11) · Tool check: MLD-08
- **IM-03** [MUST] Radius every inside corner at ≥ 0.5 × the wall (never under 0.5 mm) and make the outside radius = inside radius + wall. — Why: A sharp inside corner concentrates stress and cracks; unequal radii make a thick corner that sinks. · Sources: dupont-gdp, fictiv-ebook (DuPont p. 12 'Fillets and radii'; Fictiv p. 12) · Tool check: MLD-04

### Draft and texture

- **IM-04** [MUST] Draft every face parallel to the pull: ≥ 0.5° minimum, 1–2° by default, about 1° per 25 mm of depth, ≥ 3° at shut-offs. — Why: An undrafted face drags, scuffs and sticks on ejection. · Sources: protolabs-wall, protolabs-dfm-v1, protolabs-defects, protolabs-im (Protolabs wall page 'draft'; DfM v1 'Draft') · Tool check: MLD-02
- **IM-05** [SHOULD] Add draft for texture: 3° for a light texture, 5° or more for a medium or heavy one, or about 1–1.5° more per 0.025 mm of texture depth. — Why: Texture is an undercut at grain scale: without the extra draft the face is scraped on ejection. · Sources: protolabs-dfm-v1, fictiv-ebook, fathom, dupont-gdp (Fictiv p. 14; Fathom p. 7; DuPont Table 3.01)
- **IM-06** [SHOULD] Draft holes and cores toward the ejector half so the part stays on the core. — Why: A part that stays in the cavity half cannot be ejected. · Sources: fictiv-ebook (p. 14 'Mold construction')

### Ribs, bosses, holes, snap-fits and hinges

- **IM-07** [SHOULD] Make ribs 40–60 % of the wall they stand on, no taller than about 3 × their thickness, ≥ 2.5 × wall apart, with ≥ 0.5° draft per side and a base fillet of 0.25–0.5 × wall. — Why: A thick rib sinks on the visible face; a tall thin rib short-shots and sticks. · Sources: protolabs-wall, protolabs-dfm-v1, xometry-ribs, fictiv-ebook (Fictiv p. 17)
- **IM-08** [MUST] Give a screw boss an outside diameter of 2–3 × its hole (2.0–2.4 × the screw or insert Ø). — Why: A thin boss splits when the screw or insert goes in. · Sources: dupont-gdp, fathom, spirol-inserts (DuPont p. 13; Fathom pp. 5–6) · Tool check: MLD-03
- **IM-09** [SHOULD] Core the boss so its wall is 40–60 % of the base wall, tie it to walls with ribs or gussets rather than merging it into a side wall, and draft it 0.5–3°. — Why: A solid or wall-merged boss is a thick spot that sinks and voids. · Sources: protolabs-boss, fathom, fictiv-ebook (Protolabs boss tip; Fathom pp. 5–6) · Tool check: MLD-12
- **IM-10** [MUST] Keep a core pin short: a blind hole ≤ 2–3 × its Ø, a through hole ≤ 6 × Ø (two pins meeting), otherwise drill afterwards. — Why: A long thin pin bends under injection pressure and breaks. · Sources: dupont-gdp, practice (DuPont p. 13 (blind ≤ 2 × pin); the tool flags beyond 3 × and 6 × Ø) · Tool check: MLD-10
- **IM-11** [MUST] Keep snap-fit strain within the resin's permissible short-term strain (e.g. PC 4 %, PC/ABS 2.5 %, PC with 20 % glass 2.0 %), and use 60 % of it for a snap that is opened again. — Why: An over-strained arm whitens, sets or cracks at its root on the first snap. · Sources: bayer-snapfit, dupont-gdp (Bayer Table 2 (p. 12); DuPont Table 9.04) · Tool check: MLD-11
- **IM-12** [SHOULD] Make a living hinge only in PP or PE, about 0.3 mm thick, gated from one side so no knit line crosses it. — Why: Other resins crack after a few flexes; a knit line across the hinge splits it. · Sources: protolabs-hinge ('Living hinge basics' (0.012 in))
- **IM-13** [SHOULD] Size a heat-set or ultrasonic insert hole to the insert maker's table: boss 2–3 × the insert Ø, hole depth ≥ insert length + 2 thread pitches. — Why: A short or tight hole leaves the insert proud or bursts the boss. · Sources: spirol-inserts

### Undercuts, side actions and the parting line

- **IM-14** [MUST] Avoid undercuts; when one is needed, open it to the parting line, use a pass-through core with ≥ 3° shut-off draft, or a side action placed on the parting line and perpendicular to the opening. — Why: Each side action or lifter adds tool cost, cycle time and maintenance; one off the parting line may not be buildable. · Sources: protolabs-dfm-v1, protolabs-undercut, protolabs-im (DfM v1; '6 ways' (shutoffs ≥ 3°)) · Tool check: MLD-07
- **IM-15** [SHOULD] Keep a stripped (bumped-off) undercut small: under about 5 % of the diameter in acetal, 6–10 % in nylon, 1–2 % in glass-filled resins, bevelled. — Why: A deeper bump tears the part or the tool when stripped. · Sources: dupont-gdp (pp. 15–17 'Undercuts')

### Gates, flow, knit lines and cosmetics

- **IM-16** [MUST] Gate into the thickest section so the flow goes thick to thin, away from A-surfaces and load-bearing features; choose the gate type for its vestige (tab on the parting line, hot tip on the A-side, tunnel on the B-side). — Why: A gate in a thin section starves the thick one (sink, voids); a vestige on a cosmetic face is a rejection. · Sources: dupont-gdp, protolabs-defects, protolabs-gates (DuPont p. 11; Protolabs gate tip) · Not checked by the tool: The tool does not place gates nor read the flow path; the molder's mold-flow study judges it.
- **IM-17** [MUST] Keep the flow length within about 150 × the wall from a gate; add gates or thicken the wall otherwise. — Why: Beyond that the melt front freezes before the far end fills (short shot). · Sources: practice · Tool check: MLD-06
- **IM-18** [SHOULD] Place holes and gates so knit lines fall away from loaded or visible areas; expect weak knit lines in glass-filled resins and visible ones in ABS. — Why: A knit line is a weak, sometimes visible seam where two flow fronts meet. · Sources: protolabs-knit, protolabs-defects
- **IM-19** [SHOULD] Mark the A-surfaces and where gate vestige, parting line and ejector-pin marks are allowed; put ejector pins on strong, flat, hidden areas. — Why: Marks on a cosmetic face, or pins on a thin or sloped wall, are found only at the first shots. · Sources: fictiv-ebook, dupont-gdp, practice (Fictiv p. 26; DuPont ch. 2)
- **IM-20** [TIP] Raise molded text on faces parallel to the parting plane, strokes ≥ 0.5 mm wide and 0.25–0.4 mm high. — Why: Raised text on the part is cut into the tool, cheap to make; text on a drafted side drags. · Sources: protolabs-dfm-v1, practice ('Text' (0.020 in feature, 0.010–0.015 in depth))

### Shrinkage, warp and tolerances

- **IM-21** [MUST] Tolerance from the resin, not from the machining: allow at least ±0.05 mm per 25 mm (±0.002 mm/mm) plus about ±0.08 mm for the tool, and call no more than a few critical dimensions (up to five), in one tool half. — Why: Shrink varies with resin, flow and section; tight tolerances everywhere mean tool rework and rejects. · Sources: protolabs-tol, protolabs-im ('Understanding tolerances') · Not checked by the tool: Tolerances live on the drawing, not in the part model the DFx engine reads.
- **IM-22** [SHOULD] Expect the shrink of the resin family (ABS 0.5–0.7 %, PC 0.8 %, PP 1.0–2.5 %, POM 1.9–2.3 %, PA66-GF 0.5–1.5 %) and warp from fibre orientation in filled resins; stiffen large flat areas with ribs or a dome. — Why: A semi-crystalline or fibre-filled part shrinks unevenly and bows. · Sources: rjc-shrink, protolabs-defects

### Resin and flame class

- **IM-23** [SHOULD] Choose the resin family for the function (PC or PC/ABS for impact housings, PA-GF for stiffness, POM for sliding, PP for living hinges) and state its grade, colour and UL94 class. — Why: A resin chosen by habit fails impact, creep, chemical or flame requirements. · Sources: practice
- **IM-24** [MUST] Claim a UL94 flame class only at walls ≥ the thickness the grade was rated at. — Why: A V-0 rating at 1.5 mm does not hold on a 1.0 mm wall; certification fails. · Sources: ul94, practice · Tool check: MLD-05

### What the molder needs

- **IM-25** [MUST] Give the molder the 3D model at nominal, the resin grade, the annual volume, the A-surfaces and the allowed zones for gates, knit lines, parting line and ejector marks, the critical dimensions, and get their DFM report answered before cutting steel. — Why: Each item missing is a guess by the toolmaker, paid for in tool changes. · Sources: dupont-gdp, fictiv-ebook, practice (DuPont ch. 2 checklist; Fictiv p. 29) · Not checked by the tool: A judgement on the package, made by the reviewer and the molder.

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
