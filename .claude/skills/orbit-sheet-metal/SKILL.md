---
name: orbit-sheet-metal
description: Sheet metal: cutting, bending, hardware. When the AI designs, changes or reviews a sheet-metal part cut and bent: gauge, bend radius and relief, flanges, hole-to-bend distance, hems, tolerances across bends, self-clinching hardware and finish order. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# Sheet metal: cutting, bending, hardware

> DynamiteOrbit.ai skill `sheet-metal` — 13 rules applied (7 MUST, 6 SHOULD, 0 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

When the AI designs, changes or reviews a sheet-metal part cut and bent: gauge, bend radius and relief, flanges, hole-to-bend distance, hems, tolerances across bends, self-clinching hardware and finish order.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### Sheet metal (cut and bent)

- **SHT-01** [MUST] Use one sheet thickness from the shop's standard gauge list for the whole part. — Why: A part folded from one blank cannot change thickness; odd gauges add lead time. · Sources: protolabs-sm-7ways, protolabs-sheet-metal · Tool check: MAT-01
- **SHT-02** [MUST] Set the inside bend radius ≥ the material minimum (≈ 1 × t for 5052-H32, mild steel, copper) on a standard tool radius (0.76/1.52/2.29/3.05 mm), the same on every bend. — Why: Below the minimum the outer fibre cracks; mixed or odd radii need tool changes and special tooling. · Sources: protolabs-sheet-metal, protolabs-bend-radii, practice (Protolabs 'Bend radius and bend angle') · Tool check: SM-01
- **SHT-03** [MUST] Make flanges ≥ 4 × t long so the brake die supports them on both sides. — Why: Short flanges slip into the die and bend inaccurately or not at all. · Sources: protolabs-sheet-metal, sendcutsend-bending (Protolabs 'Minimum flange length') · Tool check: SM-02
- **SHT-04** [MUST] Keep holes and slots ≥ 2.5 × t + R from a bend; features within about 4 × t of a bend line are at risk of distortion. — Why: Holes close to a bend stretch into ovals and move out of position. · Sources: protolabs-sheet-metal, practice (Protolabs 'Feature proximity to bends') · Tool check: SM-03
- **SHT-05** [MUST] Add a relief cut where a bend ends at an edge or meets another bend: width ≈ t (≥ 0.8 mm), running just past the bend zone. — Why: Without relief the corner tears and bulges, and flanges interfere. · Sources: protolabs-bend-radii, protolabs-sm-7ways ('Bend relief') · Tool check: SM-07
- **SHT-06** [SHOULD] Keep holes ≥ 2 × t from part edges and ≥ 2 × t apart; at minimum 1.6 mm for t ≤ 0.9 mm and 3.2 mm for thicker sheet. — Why: Narrow webs deform when punched or tear in service. · Sources: protolabs-sheet-metal, practice ('Holes and slots') · Tool check: SM-04
- **SHT-07** [SHOULD] Make punched or cut holes ≥ t in diameter; smaller holes are laser-only or drilled. — Why: Punches smaller than the sheet thickness break; tiny laser holes are tapered and dirty. · Sources: protolabs-sheet-metal · Tool check: SM-06
- **SHT-08** [SHOULD] Make notches ≥ max(t, 1.0 mm) wide and ≤ 5 × their width long; tabs ≥ max(2 t, 3.2 mm) wide and ≤ 5 × their width long. — Why: Narrow notches and tabs deform during cutting and bending. · Sources: protolabs-sheet-metal, protolabs-sm-7ways ('Notches and tabs') · Tool check: SM-08
- **SHT-09** [SHOULD] Unfold with the shop's K-factor (≈ 0.33 air bend for R < t, rising toward 0.5 at large radii) and let the shop own the flat pattern. — Why: A wrong K-factor shifts every bent dimension; shops recompute flats with their tooling. · Sources: protolabs-bend-radii (K-factor paragraph)
- **SHT-10** [SHOULD] Place tight-radius bends across the rolling direction, and note 'bend across grain' on hard tempers. — Why: Bending parallel to the grain cracks hard or thick sheet at the bend. · Sources: practice, xometry-bending
- **SHT-11** [MUST] Keep critical features on one flat face; expect ±1° on bend angles and about ±0.38–0.76 mm across 2–3+ bends (t < 3.3 mm). — Why: Tolerances across bends accumulate; tight dimensions across folds are not achievable. · Sources: protolabs-sheet-metal, sendcutsend-bending (Protolabs 'Tolerances (across bends)') · Not checked by the tool: Tolerances across bends are on the drawing; the DFx engine does not read which features are critical.
- **SHT-12** [MUST] Choose self-clinching hardware harder than the sheet: S/SS for steel or aluminium ≤ HRB 80, SP for stainless ≤ HRB 90; hole and edge per the PEM datasheet. — Why: A clinch nut in a sheet as hard as itself does not flow-lock and spins or pushes out. · Sources: pem-clinch-nuts (Catalog type descriptions) · Not checked by the tool: The hardware's sheet hardness and datasheet hole are not in the part model.
- **SHT-13** [SHOULD] Agree whether press-in hardware goes in before or after plating or powder coat; mask or chase holes and threads that get coated. — Why: Coating clogs threads and changes hole size, so hardware pulls out or screws bind. · Sources: protolabs-sm-7ways, sendcutsend-powder, practice

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
