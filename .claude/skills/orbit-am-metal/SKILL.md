---
name: orbit-am-metal
description: Metal additive manufacturing: laser powder bed fusion. When the AI designs, changes or reviews a metal part made by laser powder bed fusion (LPBF / DMLS): self-supporting angles and supports, channels, powder removal, build volume, tolerances and machining stock, stress relief and HIP. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# Metal additive manufacturing: laser powder bed fusion

> DynamiteOrbit.ai skill `am-metal` — 7 rules applied (5 MUST, 2 SHOULD, 0 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

When the AI designs, changes or reviews a metal part made by laser powder bed fusion (LPBF / DMLS): self-supporting angles and supports, channels, powder removal, build volume, tolerances and machining stock, stress relief and HIP.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### Laser powder bed fusion

- **AMM-01** [MUST] For metal LPBF expect ±0.1–0.2 mm + 0.005 mm/mm; add machining stock on fits and seal faces, tap threads after print, and plan stress relief (and HIP for fatigue). — Why: As-built surfaces and holes are rough and inaccurate; residual stress distorts the part off the plate. · Sources: protolabs-dmls · Tool check: AM-16
- **AMM-02** [MUST] Keep walls, holes and threads above the LPBF minimum of the alloy (the tool's process data), and tap or machine threads after printing. — Why: A thinner wall or hole does not build true; a printed thread is rough and out of tolerance. · Sources: protolabs-dmls, practice · Tool check: AM-11
- **AMM-03** [MUST] Make faces self-supporting at ≥ 45° from the build plate, support any overhang over 0.5 mm, and keep bridges under about 2 mm. — Why: An unsupported down-face warps, dross forms under it and the build can fail. · Sources: protolabs-dmls ('Designing for DMLS') · Tool check: AM-13
- **AMM-04** [SHOULD] Keep internal channels at 8 mm Ø or less, or give larger ones a teardrop or diamond section so they support themselves. — Why: A larger round channel collapses at its crown. · Sources: protolabs-dmls ('Designing for DMLS')
- **AMM-05** [MUST] Leave no closed cavity: every hollow has openings to remove the powder, and every support can be reached to be removed. — Why: Trapped powder adds mass and comes loose in service; an unreachable support stays in the part. · Sources: protolabs-dmls, practice · Tool check: AM-14
- **AMM-06** [MUST] Fit the part on the build plate of the machine (the tool's LPBF build volume), oriented as stated. — Why: A part larger than the plate is split or redesigned. · Sources: practice · Tool check: AM-15
- **AMM-07** [SHOULD] Specify stress relief on the plate, then HIP for fatigue-loaded parts and the alloy's heat treatment. — Why: Residual stress warps the part off the plate; porosity limits fatigue life without HIP. · Sources: protolabs-dmls · Tool check: AM-17

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
