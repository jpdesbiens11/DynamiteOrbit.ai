---
name: orbit-sand-casting
description: Sand casting. When the AI designs, changes or reviews a part made by sand casting (green sand or no-bake; aluminium, iron or steel): walls and junctions, draft, fillets, feeding and risers, cores, pattern allowances, machining stock, tolerances and what the foundry needs. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# Sand casting

> DynamiteOrbit.ai skill `sand-casting` — 14 rules applied (9 MUST, 4 SHOULD, 1 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

When the AI designs, changes or reviews a part made by sand casting (green sand or no-bake; aluminium, iron or steel): walls and junctions, draft, fillets, feeding and risers, cores, pattern allowances, machining stock, tolerances and what the foundry needs.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### Walls, junctions and fillets

- **SC-01** [MUST] Keep walls at or above the alloy's minimum for sand (the tool's alloy data; steel fills twice as far at 4 mm as at 3 mm), and prefer walls as uniform as the function allows. — Why: A wall under the minimum misruns; a needlessly thick one adds mass and shrinkage. · Sources: psu-thinwall-steel, atlas-10rules, practice (PSU §6.1; Atlas rule 5) · Tool check: CST-01
- **SC-02** [MUST] Keep adjoining sections within 2:1, blend a larger change with a wedge tapering no more than 1 in 4, and leave no isolated mass over about 2 × the wall. — Why: A heavy section freezes last and leaves shrinkage porosity where it is machined. · Sources: atlas-10rules, dis-didata-x (Atlas rule 8; DIS p. 10-3) · Tool check: CST-07
- **SC-03** [MUST] Fillet every junction: inside radius ≥ 0.5 × the wall, typically about half the joined section (ductile iron: r = 0.5 t gives a stress factor of about 1.40, r = 1.0 t about 1.20); redesign L, T and X junctions to avoid hot spots. — Why: A sharp junction is a hot spot and a stress raiser: shrinkage and cracks start there. · Sources: atlas-10rules, dis-didata-x, libretexts-dfm (Atlas rule 7; DIS Fig. 10.3) · Tool check: CST-03
- **SC-04** [SHOULD] Make inner walls about 0.9 × the outer wall and ribs about 80 % of the section they join. — Why: Inner walls cool slower than outer ones; a rib as thick as its wall makes a hot junction. · Sources: atlas-10rules (Rules 6 and 9 (read on the mirror))

### Draft, cores and openings

- **SC-05** [MUST] Draft every face perpendicular to the parting line: about 1–3° outside (≈ 1.5° for steel), more inside and on cored surfaces. — Why: Without draft the pattern tears the mould when it is drawn. · Sources: wiki-pattern, libretexts-dfm, castingsource-steel101 (Wikipedia 'Draft allowance'; Steel 101) · Tool check: CST-02
- **SC-06** [SHOULD] Avoid cores where an opening can face the parting line; each side opening or internal passage needs a core (core prints, venting, setting time). — Why: A core adds a core box, setting labour, gas and dimensional variation. · Sources: practice, dis-didata-x · Tool check: CST-08
- **SC-07** [MUST] Give a boss around a tapped hole an outside diameter ≥ 2 × the hole, tie it to a wall or a rib rather than leaving a lump, and core heavy bosses. — Why: A thin ring splits at tightening; a solid lump is a hot spot. · Sources: practice, dis-didata-x (DIS p. 10-2 (a core to reduce mass)) · Tool check: CST-04

### Solidification, feeding and risers

- **SC-08** [MUST] Design for directional solidification: walls thicken toward where risers will be, every section lies within a riser's feeding distance, and the riser freezes after the casting (its modulus V/A larger). — Why: A section beyond feeding distance, or a riser that freezes first, leaves shrinkage porosity. · Sources: sfsa-redbook, atlas-10rules (Red Book §2; Atlas rules 2 and 5) · Not checked by the tool: The tool does not model risers nor solidification; the foundry's methoding or a casting simulation judges it.
- **SC-09** [SHOULD] Size a first riser for steel at H ≥ D with D about 3 × the section (top risers feed further than side risers): a top riser feeds about 5 × T at W/T = 2; pressure-tight parts shorten it by about 25 %. — Why: An undersized riser starves the casting; an oversized one wastes metal and can pipe. · Sources: sfsa-redbook (§5.3 (FD/T = 5.0), §5.6 Table 1 (× 0.75), §6)
- **SC-10** [TIP] Use a chill of 1/2 to 2/3 of the section thickness to extend feeding (about × 1.19 at the end of a plate). — Why: A chill speeds local freezing and lengthens the feeding distance. · Sources: sfsa-redbook (§5.4)

### Pattern allowances, machining and tolerances

- **SC-11** [MUST] Have the pattern carry the alloy's shrink allowance (aluminium about 13 mm/m, grey iron 8–13 mm/m, carbon steel 16–21 mm/m) — the model stays at the finished size. — Why: A pattern without the right shrink gives a casting out of tolerance everywhere. · Sources: mit-2008-casting, wiki-pattern (MIT p. 5 table) · Not checked by the tool: The pattern allowance is the pattern maker's; the model the DFx engine reads is the finished part.
- **SC-12** [MUST] Add machining stock on every machined face, more on the cope side and on larger castings (non-ferrous up to 76 mm: 1.6 mm; cast iron up to 152 mm: 2.4–4.8 mm; steel up to 152 mm: 3.2–6.4 mm). — Why: Too little stock leaves black spots of sand skin; the cope side carries the dross. · Sources: mit-2008-casting (p. 5 machining allowance tables) · Tool check: CST-05
- **SC-13** [SHOULD] Expect sand tolerances of about ±0.7–2 mm, agree as-cast tolerances and datums with the foundry, and machine what must be tighter. — Why: Sand moulds shift and swell; tight as-cast tolerances mean scrap. · Sources: mit-2008-casting, castingsource-steel101, iso-8062-3 (MIT 'Quality'; Steel 101)

### What the foundry needs

- **SC-14** [MUST] Give the foundry the finished 3D model with the machined faces and datums, the alloy and grade, the quantity, the soundness level by zone (radiographic level, pressure tightness) and answer its methoding review (parting line, cores, gating, risers) before the pattern is made. — Why: Risers, gates and cores are the foundry's design; a soundness level not stated is not met where it matters. · Sources: sfsa-redbook, castingsource-steel101, practice (Red Book §5.6 (x-ray levels)) · Not checked by the tool: A judgement on the package, made by the reviewer and the foundry.

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
