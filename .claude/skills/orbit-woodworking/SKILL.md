---
name: orbit-woodworking
description: Woodworking: solid wood and panels, saw, drill, router. When the AI designs, changes or reviews a part of solid wood or of a wood panel (plywood, MDF) cut with a saw, drilled or routed by a maker at home, in a school or in a small shop: grain, seasonal movement, screws and their holes, router corners, sold thicknesses, and what this skill does not promise. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# Woodworking: solid wood and panels, saw, drill, router

> DynamiteOrbit.ai skill `woodworking` — 15 rules applied (6 MUST, 7 SHOULD, 2 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

When the AI designs, changes or reviews a part of solid wood or of a wood panel (plywood, MDF) cut with a saw, drilled or routed by a maker at home, in a school or in a small shop: grain, seasonal movement, screws and their holes, router corners, sold thicknesses, and what this skill does not promise.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### Grain and moisture

- **WOOD-01** [MUST] Declare the grain direction of every solid-wood part (and the face grain of a plywood part); size and orient the part along it. — Why: Across the grain wood is many times weaker and softer, and it moves; a part without its grain cannot be judged. · Sources: fpl-ch5, practice · Tool check: WD-01
- **WOOD-02** [MUST] Allow for seasonal movement across the grain: ΔD = D · C · ΔM with the species' coefficient over the indoor range of 6 to 10 % MC; above about 1 mm, never glue or screw rigidly across the grain — use slotted holes, buttons or a panel floating in its groove. — Why: A wide board held rigidly across its grain splits or tears its joint when the seasons change. · Sources: fpl-ch13, practice (Eq. 13–3, Table 13–2, Table 13–5) · Tool check: WD-03
- **WOOD-03** [SHOULD] Run the grain along the long dimension; a part more than 2 times longer across the grain than along it is short grain — take plywood instead. — Why: Short-grain parts snap along the fibres at the first knock. · Sources: practice · Tool check: WD-02
- **WOOD-04** [MUST] Build at the moisture content of service: about 8 % indoors (6 to 10 % for single pieces) in most of the United States; let the wood acclimate in the room before cutting to final size. — Why: Wood cut wet and used dry shrinks, opens its joints and warps. · Sources: fpl-ch13 (Table 13–2) · Not checked by the tool: The moisture content of a board is measured with a meter in the shop; the tool cannot read it from the design.
- **WOOD-05** [TIP] Strength tables are for clear, straight-grained wood at 12 % MC; a real board with knots, checks or cross grain is weaker — size with margin and prove the part with a test piece. — Why: The handbook values are averages of clear specimens, not of the board you bought. · Sources: fpl-ch5

### Screws and holes

- **WOOD-06** [MUST] Drill a lead hole for every wood screw: about 70 % of the root diameter in softwoods, about 90 % in hardwoods; a clearance hole in the part the screw passes through; thread penetration of at least 7 × the shank diameter in the part that holds the point. — Why: Without a lead hole the wood splits; too large a hole and the screw does not hold. · Sources: fpl-ch8 (p. 8–11, 8–12) · Tool check: WD-08
- **WOOD-07** [MUST] Keep a screw at least the thickness of the part it passes through from the end (along the grain), and at least half that thickness from an edge. — Why: Closer, the wood splits under the screw. · Sources: fpl-ch8 (p. 8–11) · Tool check: WD-05
- **WOOD-08** [SHOULD] Do not count on a screw in end grain (about 75 % of side grain) or in the edge of MDF (about 77 % of its face): add screws, a dowel across the grain, a panel screw or an insert. — Why: End grain and fibreboard edges hold less and split near a face. · Sources: fpl-ch8 (p. 8–11, Eq. 8–12) · Tool check: WD-06

### Saw, router and panels

- **WOOD-09** [SHOULD] Give inside corners of pockets and closed grooves the radius of the router bit (R3 for a 6 mm bit), or plan to square them with a chisel. — Why: A round bit leaves its radius in the corner. · Sources: practice · Tool check: WD-04
- **WOOD-10** [SHOULD] Take plywood and MDF in a thickness that is sold (birch plywood 3 to 18 mm, MDF 3 to 19 mm); count the saw kerf (about 3 mm) between parts nested on a sheet. — Why: A thickness that does not exist means planing a thicker panel; a forgotten kerf makes the last part short. · Sources: practice · Tool check: WD-07
- **WOOD-11** [SHOULD] Laser-cut plywood and MDF up to about 6 mm on a shop CO2 laser; draw nominal sizes, try a finger joint in scrap for the kerf (about 0.2 mm), sand the charred edge before gluing. — Why: The kerf decides whether a finger joint is loose or tight; a charred edge glues badly. · Sources: practice

### Joints

- **WOOD-13** [SHOULD] Join wood parts with the joints the tool knows (wood screw, dowel, finger joint, dado), each an interface with its side A and side B, so the holes, the notches, the mate and the bill of materials come from one definition. — Why: A joint drawn by hand on each part drifts apart; one definition keeps both sides and the hardware in step. · Sources: practice
- **WOOD-14** [SHOULD] Give a finger joint an odd number of fingers so both outer fingers belong to the same board, and a clearance of about 0.1 mm per finger on a laser (one kerf) or for the glue. — Why: Even fingers leave a weak short finger at one edge; without clearance the joint does not close. · Sources: practice
- **WOOD-15** [TIP] Cut a dado one third to one half of the thickness of the grooved board, and a dowel about one third to one half of the thickness it joins, its holes half its length plus 1 mm deep for the glue. — Why: Deeper weakens the grooved board; a dowel too thick splits the edge it enters. · Sources: practice

### What this skill does not promise

- **WOOD-12** [MUST] Say out of scope, and do not size, a wood part that transmits motion in a mechanism, carries mains power (120 V), or holds a person's safety (a ladder, a seat, a child's toy, a load overhead). — Why: The tool only checks what it can read from the part; these uses need a qualified design and tests. · Sources: practice · Not checked by the tool: The use of a part is not in its geometry: the brief and the screens say what the tool does not cover.

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
