---
name: orbit-lpdc
description: Low pressure die casting (LPDC). When the AI designs, changes or reviews an aluminium part made by low pressure die casting (a permanent metal die filled from below through a riser tube): part orientation and fill, directional solidification, walls, draft, fillets, sand cores and venting, machining, heat treatment, inspection and what the foundry needs. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# Low pressure die casting (LPDC)

> DynamiteOrbit.ai skill `lpdc` — 12 rules applied (8 MUST, 4 SHOULD, 0 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

When the AI designs, changes or reviews an aluminium part made by low pressure die casting (a permanent metal die filled from below through a riser tube): part orientation and fill, directional solidification, walls, draft, fillets, sand cores and venting, machining, heat treatment, inspection and what the foundry needs.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### Orientation, fill and solidification

- **LPDC-01** [MUST] Orient the part so it fills from one inlet at its bottom through the riser tube, the heaviest sections nearest the inlet, and solidification running from the far end back toward it. — Why: The riser tube is the only feeder: a heavy section far from it, or one that freezes after its path closes, keeps shrinkage porosity. · Sources: mc-primer, fictiv-lpdc, ou-lpdc-wheel, he-lpdc-opt (Primer 'Gating'; Fictiv 'Design rules'; He §3.1) · Not checked by the tool: The tool does not place the inlet nor model solidification; the foundry's simulation judges it.
- **LPDC-02** [MUST] Leave no isolated hot spot: walls thicken steadily toward the inlet and no mass is over about 2 × the wall around it; core it or feed it from below. — Why: An isolated mass cut off from the inlet freezes last with nothing to feed it. · Sources: fictiv-lpdc, he-lpdc-opt (Fictiv 'Design rules'; He (spoke-rim junction)) · Tool check: CST-07
- **LPDC-03** [SHOULD] Fill slowly once metal enters the cavity (fill pressure about 0.3–1.5 bar), then raise the pressure to hold until the casting is solid. — Why: A fast front folds oxide films into the casting. · Sources: fictiv-lpdc, ou-lpdc-wheel (Fictiv 'Process'; Ou §3.2.1)

### Walls, draft, fillets and cores

- **LPDC-04** [MUST] Keep walls in the process range (the tool: 3–10 mm; thin fins down to about 1 mm locally) — thicker than HPDC, thinner than sand. — Why: Too thin freezes before the far end fills; too thick lengthens the cycle and the porosity. · Sources: fictiv-lpdc, ol-lpdc (Fictiv 'Design rules'; OpenLearn) · Tool check: CST-01
- **LPDC-05** [MUST] Draft every wall in the die draw, at least 2° outside and 3° on cores and inside walls (the tool's default for metal dies filled by gravity or low pressure). — Why: The casting shrinks onto the steel: without draft it drags and the die wears. · Sources: practice · Tool check: CST-02
- **LPDC-06** [MUST] Fillet every inside corner at ≥ 0.5 × the wall. — Why: A sharp corner is a hot spot and a crack starter in the casting and the die. · Sources: practice · Tool check: CST-03
- **LPDC-07** [SHOULD] Make internal passages with sand cores coated against metal penetration, open side features toward the parting line or a sand core, and keep vents open (coatings must not seal them). — Why: Under pressure, metal penetrates an uncoated core; a sealed vent leaves a misrun. · Sources: ol-lpdc ('Sand cores', 'Venting') · Tool check: CST-08
- **LPDC-08** [MUST] Give a boss around a tapped hole an outside diameter ≥ 2 × the hole. — Why: A thin ring splits at tightening. · Sources: practice · Tool check: CST-04

### Machining, heat treatment and inspection

- **LPDC-09** [MUST] Machine only datums, bores, threads and sealing faces, with stock on them, from one common fixture. — Why: Bores and threads do not come from the die; a seat as cast is neither flat nor tight. · Sources: practice · Tool check: CST-05
- **LPDC-10** [SHOULD] Use the heat treatment LPDC allows: T6 on sound A356 or A357 castings for strength; a stabilising treatment for Cu-bearing alloys that keep ageing. — Why: Unlike HPDC, a sound LPDC casting takes a full T6; a Cu alloy left untreated moves after machining. · Sources: fictiv-lpdc, ol-lpdc
- **LPDC-11** [SHOULD] State the radiographic acceptance by zone (e.g. ASTM E155 grade 1 in a spoke, grade 3 at the rim) and simulate fill and solidification before the die is cut. — Why: Defects gather where sections meet; die temperature is the first factor and is set by the die design. · Sources: he-lpdc-opt, ou-lpdc-wheel (He §4.1, §3.1; Ou §5)

### What the foundry needs

- **LPDC-12** [MUST] Give the foundry the 3D model with its orientation in the die and the inlet zone, the alloy and temper, the annual volume, the radiographic levels by zone, the machined faces and datums, and answer its simulation and DFM review. — Why: Orientation, inlet and die cooling decide where the porosity goes; they are agreed before steel is cut. · Sources: he-lpdc-opt, practice · Not checked by the tool: A judgement on the package, made by the reviewer and the foundry.

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
