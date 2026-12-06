---
name: orbit-am-polymer
description: Polymer additive manufacturing: FDM, SLA, SLS / MJF. When the AI designs, changes or reviews a plastic part printed by FDM, SLA, SLS or MJF: process choice, walls, holes and pins, overhangs and supports, orientation, escape holes, clearances, thick sections. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# Polymer additive manufacturing: FDM, SLA, SLS / MJF

> DynamiteOrbit.ai skill `am-polymer` — 8 rules applied (2 MUST, 6 SHOULD, 0 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

When the AI designs, changes or reviews a plastic part printed by FDM, SLA, SLS or MJF: process choice, walls, holes and pins, overhangs and supports, orientation, escape holes, clearances, thick sections.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### Polymer 3D printing

- **AMP-01** [SHOULD] Choose the AM process for the need: FDM for large cheap fixtures, SLA for fine smooth detail, SLS/MJF for functional nylon without supports, LPBF for complex metal. — Why: A mismatched process gives weak, rough or expensive parts. · Sources: hubs-am-rules, practice · Tool check: AM-10
- **AMP-02** [MUST] Keep walls above the process minimum: FDM 1.0 mm, SLA 0.4–0.6 mm, SLS 0.76 mm, MJF 0.5 mm (0.9 mm advised), LPBF 0.4 mm (1 mm advised). — Why: Thinner walls fail to print, warp, or break during depowdering or support removal. · Sources: uzh-fdm, formlabs-specs, protolabs-nylon-am, hubs-am-rules, practice · Tool check: HSG-01
- **AMP-03** [SHOULD] Keep holes and pins above the process minimum: FDM holes 2 mm and pins 3 mm, SLA holes 0.8 mm, SLS holes 1.5 mm. — Why: Small holes close up and thin pins break; ream or drill critical holes afterwards. · Sources: uzh-fdm, formlabs-specs, hubs-am-rules · Tool check: HSG-08
- **AMP-04** [SHOULD] Respect overhang limits: FDM ≤ 45° from vertical, SLA ≥ 19° from level and ≤ 3 mm unsupported, LPBF ≥ 45° with bridges ≤ 2 mm and channels ≤ 8 mm (teardrop). — Why: Unsupported overhangs sag or fail; supports scar surfaces and cost removal time. · Sources: uzh-fdm, formlabs-specs, protolabs-dmls · Tool check: AM-13
- **AMP-05** [SHOULD] Set and state the build orientation: main loads in the layer plane (FDM is weakest across layers), critical faces up or horizontal, supports off functional faces. — Why: Layered parts are anisotropic; a load across layers splits them. · Sources: protolabs-dmls, practice
- **AMP-06** [MUST] Give enclosed cavities escape holes: SLA drain holes ≥ 3.5 mm, powder processes at least two openings on opposite sides. — Why: Trapped resin or powder adds mass, cracks the part or contaminates the product. · Sources: formlabs-specs, protolabs-nylon-am, practice · Tool check: AM-14
- **AMP-07** [SHOULD] Leave clearance between printed mating parts: FDM 0.5 mm, SLA 0.5 mm, SLS 0.3 mm; keep gaps ≥ 0.76 mm in SLS/MJF so features do not fuse. — Why: Tighter gaps fuse moving parts together or need fitting by hand. · Sources: uzh-fdm, formlabs-specs, hubs-am-rules, protolabs-nylon-am · Tool check: HSG-12
- **AMP-08** [SHOULD] Shell thick nylon sections to about 2.5–3.2 mm uniform walls; expect warp on SLS/MJF parts longer than about 180 mm. — Why: Thick sections hold heat, distort and cost powder and time. · Sources: protolabs-nylon-am · Tool check: AM-02

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
