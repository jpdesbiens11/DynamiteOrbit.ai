---
name: orbit-laser-cutting
description: Precision laser and waterjet cutting. When the AI designs, changes or reviews a flat part cut by laser or waterjet from sheet or plate: through-profiles, minimum holes and webs, the DXF file, banned materials, edge quality and what needs machining afterwards. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# Precision laser and waterjet cutting

> DynamiteOrbit.ai skill `laser-cutting` — 8 rules applied (3 MUST, 4 SHOULD, 1 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

When the AI designs, changes or reviews a flat part cut by laser or waterjet from sheet or plate: through-profiles, minimum holes and webs, the DXF file, banned materials, edge quality and what needs machining afterwards.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### Laser and waterjet cutting

- **LZR-01** [MUST] Design laser or waterjet parts as through-profiles from flat stock; pockets, blind holes and countersinks need a separate machining operation. — Why: Profile cutters cannot make depth features; the part would be quoted incomplete. · Sources: practice, sendcutsend-laser · Tool check: LC-01
- **LZR-02** [SHOULD] Keep laser-cut holes ≥ 0.5 × t in metals (and ≥ the shop minimum), slots ≥ t and ≥ 1 mm; drill or ream holes that need accuracy. — Why: Small holes in thick plate come out tapered, burnt or incomplete. · Sources: sendcutsend-laser ('Minimum hole/cutout size') · Tool check: LAS-03
- **LZR-03** [MUST] Supply one part per 1:1 DXF in mm (quantity in the order), closed contours on one layer, text as outlines, floating islands bridged. — Why: Open contours, scale errors and live text are the top reasons cut files are returned. · Sources: sendcutsend-laser ('File format requirements') · Not checked by the tool: The DXF is written by the tool from the part; its layers and islands are not judged by the DFx engine.
- **LZR-04** [SHOULD] Draw nominal geometry and leave kerf compensation to the shop; for slip fits, state which part carries the clearance. — Why: Kerf drawn into the file is compensated twice and parts come out undersize. · Sources: sendcutsend-laser
- **LZR-05** [TIP] Expect micro-joint tabs (≈ 0.4–0.8 mm wide) to stay on cut edges unless removal is specified; keep them off functional and visible edges. — Why: Tab stubs left on a locating or cosmetic edge cause fit and appearance rejects. · Sources: sendcutsend-powder, practice (Tabs/micro joints)
- **LZR-06** [MUST] Never laser-cut PVC, PTFE or other chlorinated or fluorinated plastics; use waterjet or routing. — Why: They release toxic, corrosive gases that harm operators and machines; shops refuse them. · Sources: practice · Tool check: LAS-01
- **LZR-07** [SHOULD] Allow for the oxidised, heat-affected laser edge on steel (nitrogen cut or edge removal before welding, painting or fatigue loading); use waterjet where no HAZ is allowed. — Why: Oxide scale spoils paint and welds; a hardened edge cracks under fatigue. · Sources: practice · Tool check: LAS-06
- **LZR-08** [SHOULD] For waterjet, keep holes ≥ 1.8 mm and inside corner radii ≥ 0.8 mm (stream diameter), and expect edge taper on thick plate. — Why: Smaller features are below the stream size; taper spoils fits on thick parts. · Sources: sendcutsend-waterjet, practice (Waterjet minimums)

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
