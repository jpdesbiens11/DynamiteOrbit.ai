---
name: orbit-extrusion
description: Extrusion: aluminium and plastic profiles. When the AI designs, changes or reviews an extruded profile (aluminium or plastic): alloy, walls against the circumscribing circle, uniformity, tongue ratio of slots, hollows, corners, section size and standard tolerances. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# Extrusion: aluminium and plastic profiles

> DynamiteOrbit.ai skill `extrusion` — 8 rules applied (3 MUST, 5 SHOULD, 0 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

When the AI designs, changes or reviews an extruded profile (aluminium or plastic): alloy, walls against the circumscribing circle, uniformity, tongue ratio of slots, hollows, corners, section size and standard tolerances.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### Aluminium extrusion

- **XTR-01** [SHOULD] Use 6060/6063 for intricate or decorative sections and 6005A/6061/6082 for structures, multiplying the minimum wall by 1.25 for the structural alloys. — Why: Harder alloys extrude slower and need thicker walls; a wrong alloy fails strength or finish. · Sources: aac-extrusion-manual (Table 2; Graph 1 notes)
- **XTR-02** [MUST] Size walls from the circumscribing circle (typical ≥ 1.2 mm to CCD 100, 1.5 mm to 150, 2.0 mm above); walls below 1.2 mm need special presses. — Why: Thin walls in large sections tear, distort or are not quoted. · Sources: aac-extrusion-manual, practice (Graph 1 note 3) · Tool check: EXT-01
- **XTR-03** [MUST] Keep walls as uniform as possible (≤ 2:1) and blend thickness changes with radii. — Why: Thick-thin junctions distort, break dies and leave streaks visible after anodize. · Sources: aac-extrusion-manual, aec-key-design ('Thickness'; design tips) · Tool check: EXT-02
- **XTR-04** [MUST] Keep slot and channel aspect ratio (area / gap²) ≤ 3:1, lower when the gap is below 3 mm. — Why: The die tongue forming the slot breaks under pressure at higher ratios. · Sources: aac-extrusion-manual, aec-key-design ('Slots', Figure 5) · Tool check: EXT-03
- **XTR-05** [SHOULD] Keep the CCD small: most economical below about 200 mm (8 in), ideally with mass ≤ 4.5 kg/m (3 lb/ft); very large sections need rare presses. — Why: Large CCD sections need bigger presses and dies, few suppliers, and cost more per kg. · Sources: aec-key-design, aac-extrusion-manual (AEC 'CCD') · Tool check: EXT-06
- **XTR-06** [SHOULD] Radius all corners (≥ 0.5 mm) and avoid knife edges; use a blunt or rounded tip. — Why: Sharp corners shorten die life and show lines under paint; knife edges come out wavy. · Sources: aac-extrusion-manual ('Corners'; 'Avoid knife edges') · Tool check: EXT-04
- **XTR-07** [SHOULD] Minimise hollows: widen openings to make semi-hollows, keep voids symmetric and small. — Why: Each hollow needs a porthole or bridge die; fragile tongues raise cost and scrap. · Sources: aac-extrusion-manual, aec-key-design (Section classification; design tips) · Tool check: EXT-05
- **XTR-08** [SHOULD] Apply EN 755-9 (or ANSI H35.2) standard section tolerances, saw-cut length about ±0.5 mm, and machine features that need tighter tolerance. — Why: Asking extrusion tolerances tighter than the standard means die trials and rejects. · Sources: en-755-9, practice · Tool check: EXT-11

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
