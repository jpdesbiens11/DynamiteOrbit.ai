---
name: orbit-permanent-mold
description: Gravity permanent mold casting. When the AI designs, changes or reviews an aluminium part cast by gravity in a permanent metal mold (static or tilt pour, semi-permanent with sand cores): walls, draft by depth, fillets, cored holes, gating and risers, coatings, tolerances, machining stock and what the foundry needs. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# Gravity permanent mold casting

> DynamiteOrbit.ai skill `permanent-mold` — 15 rules applied (9 MUST, 5 SHOULD, 1 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

When the AI designs, changes or reviews an aluminium part cast by gravity in a permanent metal mold (static or tilt pour, semi-permanent with sand cores): walls, draft by depth, fillets, cored holes, gating and risers, coatings, tolerances, machining stock and what the foundry needs.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### Walls, fillets and ribs

- **PMC-01** [MUST] Keep walls at 4.6 mm (0.180 in) or more, in the alloy's range, and avoid isolated thin or thick sections. — Why: A thinner wall misruns in a metal mold; an isolated section shrinks. · Sources: bpi-2024-guide (p. 2 'Wall thickness') · Tool check: CST-01
- **PMC-02** [MUST] Never put a heavy flange or boss next to a thin wall without a gradual transition; leave no mass over about 2 × the wall — use ribs and gussets instead. — Why: Uneven freezing tears the casting hot at the junction and leaves shrinkage in the mass. · Sources: mc-primer, md-gupta (Primer 'Wall thickness') · Tool check: CST-07
- **PMC-03** [MUST] Fillet every corner at 0.76 mm (0.030 in) or more, and at ≥ 0.5 × the wall inside; make a sharp 90° edge by machining. — Why: Sharp corners crack and tear the casting and the mold. · Sources: bpi-2024-guide, practice (p. 3 'Fillets & radii') · Tool check: CST-03
- **PMC-04** [SHOULD] Make ribs thinner than the walls they stiffen but thick enough to fill, in an odd number and offset; let them help feed bosses. — Why: A rib as thick as its wall is a hot junction; a rib too thin does not fill. · Sources: bpi-2024-guide (p. 3 'Ribs')

### Draft, cores and holes

- **PMC-05** [MUST] Draft by depth of draw: up to 3.2 mm 10°, to 12.7 mm 7°, to 25.4 mm 5°, to 127 mm 3°, to 305 mm 2°, away from the parting line, more on holes and windows. — Why: A shallow feature in a metal mold needs a steep angle to release; holes and windows grip the most. · Sources: bpi-2024-guide, mc-primer (p. 4 'Draft' table; p. 5) · Tool check: CST-02
- **PMC-06** [MUST] Core holes with metal cores only within the table (Ø6.35 to 6.35 mm deep at 10°, Ø12.7 to 25.4 mm at 7°, Ø25.4 to 50.8 mm at 5°), nothing under Ø6.35; a hole without draft or deeper needs a sand core or drilling. — Why: A metal core must be pulled: too deep or too small and it seizes or breaks. · Sources: bpi-2024-guide, mc-primer (p. 5 'Cored holes'; Primer 'Cored holes') · Not checked by the tool: CST-06 holds the HPDC core-pin limits only; the permanent-mold table is not coded yet (work list).
- **PMC-07** [SHOULD] Open side features to the parting line, or use a sand core (semi-permanent mold) or a slide; each adds cost and tolerance. — Why: A metal mold opens in one direction; a side feature needs a moving or expendable core. · Sources: bpi-2024-guide, mc-primer (p. 8 'Linear tolerance: cores') · Tool check: CST-08
- **PMC-08** [MUST] Give a boss around a tapped hole an outside diameter ≥ 2 × the hole, fed by a rib. — Why: A thin ring splits at tightening. · Sources: practice, bpi-2024-guide · Tool check: CST-04

### Gating, risers and coatings

- **PMC-09** [MUST] Lay out the casting so risers and sprue freeze last: heavy sections next to risers, walls thickening toward them, and the gate feeding without turbulence (ingate under about 0.5 m/s, sprue : runner : ingate about 1:2:5). — Why: A fast or turbulent ingate traps oxide films; a section cut off from its riser shrinks. · Sources: md-gupta, osti-gating, ol-gravity (OSTI §1.2.2, §3.4) · Not checked by the tool: The tool does not model gating nor solidification; the foundry's methoding or a simulation judges it.
- **PMC-10** [TIP] Expect the foundry to tune solidification with die coatings and cooling: a rougher, more insulating coat against misruns, a thinner one against internal shrinkage. — Why: Coatings set how long thin sections stay liquid and where the casting freezes last. · Sources: mc-coatings, osti-gating (OSTI §3.5)

### Tolerances, machining and finish

- **PMC-11** [SHOULD] Use the foundry's tolerances: one side of the mold about ±0.38 mm for the first 25 mm plus 0.076 mm per extra 25 mm, more across the parting line or a core; put critical features on one side of the parting line. — Why: Across the parting line or a sand core the mold adds its own shift. · Sources: bpi-2024-guide (pp. 6–8)
- **PMC-12** [MUST] Add machine stock per machined surface by the largest dimension (to 152 mm: 1.14 mm; to 305 mm: 1.52 mm; to 457 mm: 1.91 mm; to 610 mm: 2.29 mm), machining from one fixture. — Why: Too little stock leaves cast skin on a seat; too much opens porosity. · Sources: bpi-2024-guide, mc-primer (p. 9 'Machine stock') · Tool check: CST-05
- **PMC-13** [SHOULD] Expect an as-cast finish of about Ra 1.6–3.2 µm, raise logos rather than sink them, and allow ejector-pin marks (polished out on a class A face, said on the print). — Why: A sunken logo costs tooling and wears the mold; unmarked pin marks are found at inspection. · Sources: ol-gravity, bpi-2024-guide (OpenLearn 'Design'; BPI pp. 6, 10)
- **PMC-14** [SHOULD] Choose an alloy that suits the mold (319, 356, A356, 413, 535 — A356 for heat-treated strength) and state its temper. — Why: Alloys with a long freezing range hot-tear in a rigid metal mold. · Sources: md-gupta, mc-primer

### What the foundry needs

- **PMC-15** [MUST] Give the foundry the 3D model with the parting line and the cosmetic faces, the alloy and temper, the annual volume, the machined faces and datums, the cored features (metal or sand), and answer its DFM and methoding review. — Why: Gating, risers and cores are the foundry's design; a part drawn without them forces late changes to the mold. · Sources: practice, bpi-2024-guide · Not checked by the tool: A judgement on the package, made by the reviewer and the foundry.

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
