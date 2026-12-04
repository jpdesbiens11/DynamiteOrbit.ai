---
name: orbit-drawings
description: Technical drawings, GD&T and part documentation. When the AI creates or revises a part or assembly drawing (2D sheet or annotated model) for quoting, manufacturing, inspection or design review. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# Technical drawings, GD&T and part documentation

> DynamiteOrbit.ai skill `drawings` — 64 rules applied (34 MUST, 25 SHOULD, 5 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

When the AI creates or revises a part or assembly drawing (2D sheet or annotated model) for quoting, manufacturing, inspection or design review.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### Sheet and title block

- **DWG-01** [MUST] Give each part or assembly one drawing whose number is the part number base, unique within the owner; the part number never includes the revision. — Why: Duplicate or revision-carrying numbers break the BOM, ordering and change control. · Sources: is-11665, iso-7200, ksc-gp-435, ndia-y14-35 (ISO 7200 5.1.3; KSC 2.4-2.5)
- **DWG-02** [MUST] Fill the mandatory title block fields: owner, identification number, title, date of issue, sheet number, creator, approver and document type; add revision and status. — Why: A drawing missing owner, approval or sheet count cannot be released or quoted. · Sources: is-11665, iso-7200 (ISO 7200 Tables 1-3)
- **DWG-03** [SHOULD] Title the item with a singular noun or noun phrase describing what it is (e.g. MOTOR BRACKET), no abbreviations, consistent with the next assembly's title. — Why: Vague or abbreviated titles make parts hard to find and get confused with similar items. · Sources: ndia-y14-35, is-11665, asme-y14-100 (NDIA slides 21-24; ISO 7200 5.2.2)
- **DWG-04** [MUST] Call out material completely: standard designation, grade, temper or condition and form (e.g. EN AW-6082-T6 plate per EN 485), never just 'aluminium'. — Why: An incomplete material callout is the most common quote query and gives wrong strength or finish. · Sources: ksc-gp-435, uf-shop-checklist (KSC 2.3 l)
- **DWG-05** [MUST] Call out finish and protective treatment completely: process, specification, type or class, colour, thickness, and areas to mask. — Why: An undefined finish is quoted wrong and masking omissions spoil threads, fits and grounding faces. · Sources: ksc-gp-435 (KSC 2.3 m)
- **DWG-06** [MUST] State the units (mm) once on the sheet and keep every dimension in the system the part was designed in. — Why: Mixed or unstated units cause scrap; inch / mm confusion is a known costly error. · Sources: ndia-y14-35, uf-shop-checklist (NDIA slide 21)
- **DWG-07** [MUST] Show the projection symbol (first or third angle) and use one projection method throughout the drawing. — Why: A view read in the wrong projection gives a mirrored feature and a scrapped part. · Sources: iso-5456-2, ksc-gp-435, is-11665 (ISO 5456-2 5.1-5.2; KSC 2.2 q)
- **DWG-08** [SHOULD] Give the sheet scale and the scale under any view drawn at another scale; write NONE for diagrams not to scale. — Why: Without scale, inspectors and quoters misjudge sizes; view scale overrides sheet scale. · Sources: ksc-gp-435, ndia-y14-35 (KSC 2.3 k; NDIA slide 19)
- **DWG-09** [MUST] Put the general tolerance near the title block: 'ISO 2768-m' (ISO) or an ASME 'UNLESS OTHERWISE SPECIFIED' block by number of decimals, plus default edge and surface notes. — Why: Untoleranced dimensions have no acceptance criterion; the shop applies its own default. · Sources: iso-2768-1, is-11665, practice (ISO 2768-1 clause 5)
- **DWG-10** [MUST] State the governing dimensioning standard (ASME Y14.5-2018 or ISO GPS per ISO 8015) and never mix ASME and ISO symbols or defaults on one drawing. — Why: The same callout means different things under ASME and ISO (envelope vs independency). · Sources: ksc-gp-435, keyence-gdt, asme-y14-5, iso-8015 (KSC 2.2 f, 2.3 j)
- **DWG-11** [SHOULD] Enter the part or assembly mass in the title block, rounded to meaningful significant figures (e.g. 0.15-10 kg as X.X). — Why: Mass on the drawing lets receiving inspection and logistics catch wrong material or missing parts. · Sources: ksc-gp-435 (KSC 2.3 v, Table 2)
- **DWG-12** [TIP] Keep lettering legible: drawing number ≥ 6 mm, title ≥ 5 mm, field notes and dimensions ≥ 3 mm on C-size and larger sheets, ≥ 1.5 mm on A/B sizes. — Why: Small text becomes unreadable on prints and scans and causes misreads. · Sources: ksc-gp-435 (KSC Table 1)
- **DWG-13** [SHOULD] Identify the CAD model the drawing comes from (file name and version) and keep model and drawing at the same revision. — Why: When model and drawing differ, the shop does not know which one rules. · Sources: ksc-gp-435 (KSC 2.3 a)

### Views and sections

- **DWG-14** [SHOULD] Choose as principal view the most informative view, shown in the functional, manufacturing or mounting position. — Why: A poorly chosen main view needs more views and hides the features that matter. · Sources: iso-5456-2, mcgill-drawing-review (ISO 5456-2 4.1; slide 9)
- **DWG-15** [MUST] Use the minimum number of views, sections and details needed to define the part without ambiguity; one or two views are enough when notes complete them. — Why: Redundant views add conflicting information; missing views leave features undefined. · Sources: iso-5456-2, ksc-gp-435, mcgill-drawing-review (ISO 5456-2 4.1; KSC 2.3 b)
- **DWG-16** [SHOULD] Show interior features in sections and small features in enlarged details rather than with hidden lines; label each section or detail with a letter used once. — Why: Dimensioning hidden lines is error-prone; reused letters send the reader to the wrong view. · Sources: ksc-gp-435, mcgill-drawing-review (KSC 2.7 f-h; slide 11)
- **DWG-17** [SHOULD] Cross-reference sections and details located on other sheets with sheet and zone. — Why: Readers of multi-sheet drawings lose views that are not cross-referenced. · Sources: ksc-gp-435 (KSC 2.7 f-g)
- **DWG-18** [TIP] Use an isometric view for orientation only; do not dimension in a pictorial view except along its axes. — Why: Dimensions in pictorials are ambiguous and cannot be measured as drawn. · Sources: ksc-gp-435, mcgill-drawing-review (KSC 2.7 b-e)
- **DWG-19** [MUST] Dimension sheet-metal parts in the formed condition; show the flat pattern for reference only. — Why: Flat-pattern dimensions ignore the shop's bend allowance and give wrong formed sizes. · Sources: ksc-gp-435 (KSC 2.3 q)

### Dimensioning

- **DWG-20** [MUST] Dimension functionally from datums, the way the part mates and is inspected; locate features from the datum features, not from convenient edges. — Why: Dimensions from non-functional edges stack tolerances into the function and fail fits that measure good. · Sources: qualitymag-datums, ksc-gp-435, mcgill-drawing-review (KSC 2.3 p; slide 21)
- **DWG-21** [MUST] Dimension each feature once, in the view where it is clearest; any repeated value is marked as reference (in parentheses or REF). — Why: Double dimensions conflict once tolerances apply and the reviewer asks which one rules. · Sources: mcgill-drawing-review, ksc-gp-435 (slide 23)
- **DWG-22** [MUST] Do not close a dimension chain: leave one link undimensioned or as reference, or use baseline/ordinate dimensioning from the datum. — Why: Closed chains over-define the part and accumulate tolerance in an uncontrolled link. · Sources: mcgill-drawing-review, practice (slides 19-21)
- **DWG-23** [MUST] Fully define size, location and orientation of every feature so nothing must be scaled from the print or the model. — Why: An unlocated feature is the first checker comment and stops quoting. · Sources: uf-shop-checklist, mcgill-drawing-review
- **DWG-24** [SHOULD] Add useful reference dimensions (overall sizes, stock size) marked REF so the shop does not calculate; never tolerance them. — Why: Missing overall sizes force calculations and slow quoting; a toleranced REF is a contradiction. · Sources: ksc-gp-435 (KSC 2.3 u)
- **DWG-25** [MUST] Call holes completely: quantity (4X), Ø, depth or THRU, counterbore or countersink symbols and sizes, and standard drill sizes; blind holes keep the drill point. — Why: Incomplete hole notes cause wrong tools, flat-bottom specials or missing counterbores. · Sources: uf-shop-checklist, is-1821, iso-273, practice · Tool check: CNC-04
- **DWG-26** [MUST] Call threads with the standard designation (M6 or M6×0.75 fine, class 6H/6g, or 1/4-20 UNC-2B), thread depth, tap drill and drill depth; do not model threads as geometry. — Why: Ambiguous thread notes give wrong pitch or depth; modelled threads confuse CAM and quotes. · Sources: iso-965-1, protolabs-cnc, uf-shop-checklist, practice (ISO 965-1 clause 4) · Tool check: CNC-12
- **DWG-27** [SHOULD] Dimension chamfers (e.g. 0.5 × 45°) and radii (R2) explicitly where they matter; cover the rest with a general edge note. — Why: Unspecified edges come out sharp or random, causing cuts, poor seal entry and paint failures. · Sources: iso-2768-1, practice (ISO 2768-1 Table 2)
- **DWG-28** [TIP] Place dimensions outside the outline, readable from the bottom, not on hidden lines and without crossing; first line about 10 mm from the part, 6 mm between lines. — Why: Cluttered dimensions are misread on the shop floor. · Sources: mcgill-drawing-review (slides 23-25)
- **DWG-29** [TIP] Prefer round nominal values over arbitrary decimals when function allows. — Why: Odd values cost setup time and invite typing errors. · Sources: uf-shop-checklist

### Datums and GD&T

- **DWG-30** [MUST] Select datums from function: primary = the mounting face that sets orientation, secondary and tertiary = the features that locate against the mating part (pin hole, slot, edge). — Why: Datums chosen for convenience give parts that measure good and do not fit. · Sources: qualitymag-datums
- **DWG-31** [SHOULD] Put datum feature symbols on real, accessible, stable features with enough extent; avoid short datum features paired with distant ones; letters skip I, O and Q. — Why: Datums on small or unstable features make CMM results unrepeatable and reject good parts. · Sources: qualitymag-datums
- **DWG-32** [MUST] Locate features of size, especially hole patterns, with position tolerances to the datums and basic (boxed) dimensions; apply MMC to clearance holes. — Why: ± coordinate tolerances give square zones, no bonus and no link to the datum frame. · Sources: ksc-gp-435, asme-y14-5 (KSC 2.3 p)
- **DWG-33** [MUST] For floating fasteners (clearance holes in both parts) set each part's position tolerance at MMC to T = H − F (M6 in Ø6.6 holes: Ø0.6). — Why: Without the formula, hole patterns are either over-tight and costly or do not assemble. · Sources: gdtp-fasteners, is-1821 (GDTP 9.2) · Tool check: IF-05
- **DWG-34** [MUST] For fixed fasteners (tapped or pressed in one part) split H − F between the two parts and use a projected tolerance zone on the tapped hole equal to the mating part thickness. — Why: Tilt of a tapped hole moves the screw at the mating part; forgetting it causes interference. · Sources: gdtp-fasteners, practice (GDTP 9.2)
- **DWG-35** [SHOULD] Use profile of a surface to control complex shapes and to locate non-size surfaces relative to datums. — Why: Coordinate tolerances on free-form or offset surfaces are ambiguous and cannot be inspected. · Sources: asme-y14-5 (Y14.5-2018 summary (profile emphasis))
- **DWG-36** [SHOULD] Prefer position and runout over concentricity, symmetry and cylindricity unless function needs them. — Why: Concentricity and symmetry need derived median points, are costly to inspect and rarely functional. · Sources: ksc-gp-435 (KSC 2.3 p)
- **DWG-37** [SHOULD] Apply flatness, perpendicularity and parallelism only to functional faces (sealing, mounting, bearing seats) and only when tighter than the general geometric tolerance. — Why: Unneeded form tolerances add inspection cost without improving the product. · Sources: iso-2768-2, uf-shop-checklist (ISO 2768-2 Tables 1-2)
- **DWG-38** [MUST] Set tolerances the process holds: milling and turning about ±0.05 to ±0.13 mm, reaming ±0.013 to ±0.05 mm, grinding ±0.005 to ±0.025 mm; a shop without drawing assumes ±0.13 mm. — Why: Tolerances beyond the process add operations or scrap; looser ones than needed are free. · Sources: uf-tolerances, protolabs-cnc (UF Fig. 15.5)
- **DWG-39** [SHOULD] Make every tolerance as large as function allows; justify each tight one by a fit, seal, stack-up or interface. — Why: Cost grows steeply as tolerances tighten; unexplained tight values draw reviewer comments. · Sources: uf-shop-checklist, uf-tolerances
- **DWG-40** [MUST] Say whether size controls form: ASME applies the envelope (Rule #1) by default; ISO 8015 applies independency, so add Ⓔ to fit features on ISO drawings. — Why: Under ISO a Ø10 h6 shaft may be bent and still conform unless Ⓔ or a form tolerance is given. · Sources: keyence-gdt, iso-8015, iso-2768-2 (ISO 2768-2 5.1.3 note)
- **DWG-41** [MUST] Call fits with ISO 286 tolerance classes on both parts, hole basis preferred (Ø10 H7 and Ø10 g6), limits in parentheses when useful. — Why: Fits given as arbitrary ± values cannot be checked with standard gauges. · Sources: iso-286-1, amesweb-fits

### General tolerances and surface texture

- **DWG-42** [SHOULD] Use ISO 2768-1 class m by default: ±0.1 (0.5-6 mm), ±0.2 (6-30), ±0.3 (30-120), ±0.5 (120-400), ±0.8 (400-1000); class f is half or less for precision parts. — Why: A general class not matched to the process is either unmet by the shop or needlessly costly. · Sources: iso-2768-1, protolabs-cnc (ISO 2768-1 Table 1)
- **DWG-43** [TIP] Know the angular general tolerances of class m: ±1° up to 10 mm short side, ±0°30′ to 50 mm, ±0°20′ to 120 mm; tolerance critical angles individually. — Why: Angles left to the general class may be far looser than the function assumes. · Sources: iso-2768-1 (ISO 2768-1 Table 3)
- **DWG-44** [SHOULD] Note that ISO 2768-2 (H/K/L) is withdrawn and replaced by ISO 22081:2021; for new drawings use an ISO 22081 general specification or state the edition you invoke. — Why: Citing a withdrawn standard without its edition is an audit and contract finding. · Sources: iso-22081, iso-2768-2 (ISO 22081 foreword)
- **DWG-45** [MUST] Tolerance every functional feature individually: a part outside the general tolerance is not automatically rejected if its function is unimpaired. — Why: Relying on general tolerances for fits leaves the acceptance of critical features open to argument. · Sources: iso-2768-1 (ISO 2768-1 clause 6)
- **DWG-46** [SHOULD] Indicate surface texture per ISO 21920-1 (replaces ISO 1302): a general Ra symbol near the title block and individual symbols only on functional surfaces. — Why: Surfaces without texture requirements get any finish; over-specified finishes cost time. · Sources: iso-21920-1
- **DWG-47** [SHOULD] Pick Ra the process gives in normal use: milling 0.8-6.3 µm, turning 0.4-6.3, reaming 0.8-3.2, grinding 0.1-1.6, die casting 0.8-1.6, sand casting 12.5-25; use the coarsest that works. — Why: Finer finish than needed multiplies machining time; finer than the process needs extra operations. · Sources: uf-tolerances (UF Fig. 15.10)
- **DWG-48** [MUST] Specify functional finishes: O-ring static sealing faces Ra ≤ 0.8 µm (gas face seals ≤ 0.4 µm); bolted contact faces Ra ≤ 3.2 µm. — Why: Rough sealing faces leak; rough bolted faces embed and lose preload. · Sources: parker-oring, bossard-surface-pressure (Parker 4.1; Bossard p. 54)

### Notes

- **DWG-49** [MUST] Put notes on sheet 1 under the heading NOTES, numbered; never renumber or reuse a deleted note number; flag specific notes on the field of the drawing. — Why: Renumbered notes invalidate references in procedures and change history. · Sources: ksc-gp-435, ndia-y14-35 (KSC 2.6 a, i-k)
- **DWG-50** [SHOULD] Write notes short, specific and in shop terms; do not repeat what the views show and do not prescribe manufacturing methods unless the method is a requirement. — Why: Duplicated or method-prescribing notes conflict with the views and block cheaper processes. · Sources: ksc-gp-435, mcgill-drawing-review (KSC 2.6 o-t; slide 23)
- **DWG-51** [MUST] Add an edge note: remove burrs and break sharp edges (e.g. 0.2-0.5 mm), or use ISO 13715 edge symbols where edge state matters. — Why: Burrs cut fitters and harnesses, and stop parts from seating. · Sources: uf-shop-checklist, practice
- **DWG-52** [SHOULD] State in the finish note whether dimensions apply before or after coating, and give the coating thickness on fits and threads. — Why: Coating builds up on fits and threads; undefined order of finish and dimensions gives rejects. · Sources: ksc-gp-435, practice (KSC 2.3 m)
- **DWG-53** [SHOULD] Specify part marking: content (part number and revision, serial or lot when traceable), method, size and location. — Why: Unmarked parts cannot be traced or told apart from older revisions. · Sources: ksc-gp-435, practice (KSC 2.2 n, 7)
- **DWG-54** [SHOULD] Identify critical characteristics (fits, seal faces, interface positions) with a symbol or note and say how they are inspected (first article, 100 %, sampling). — Why: Inspection effort goes to the wrong features when critical ones are not flagged. · Sources: practice

### Assembly drawings

- **DWG-55** [MUST] Show the assembly in operating position with a balloon (find number) on every item at least once and a parts list: find number, part number, description, quantity, material or MPN. — Why: Items without balloons or list entries are missed at build and at ordering. · Sources: ksc-gp-435, mcgill-drawing-review, asme-y14-34 (KSC 2.3 d; slides 31-32)
- **DWG-56** [SHOULD] Prepare the parts list per ASME Y14.34 practice (integral or separate list), show reference items in brackets or phantom and keep the list revision with the drawing. — Why: A parts list out of step with the drawing causes wrong builds. · Sources: asme-y14-34, ksc-gp-435 (KSC 2.3 e-g, 2.6 c)
- **DWG-57** [MUST] Give torque notes per joint: value and tolerance in N·m, total or above running torque, lubricant and where applied, head or nut, and tightening sequence. — Why: A joint without a complete torque note cannot be assembled or verified repeatably. · Sources: nasa-std-5020b (TFSR 26 e-g; 4.8.1)
- **DWG-58** [MUST] Give adhesive, thread-locker and sealant notes (product, area, cure) and the type, location and quantity of washers. — Why: Unspecified locking compounds and washers are omitted or mixed at build. · Sources: nasa-std-5020b (TFSR 26 b, d)
- **DWG-59** [SHOULD] Dimension on the assembly drawing only what is set or checked at assembly (critical clearances, interface positions, adjustments) and reference the inspection. — Why: Repeating part dimensions on the assembly creates conflicts at each part revision. · Sources: mcgill-drawing-review, practice (slide 31)

### Revisions and change control

- **DWG-60** [MUST] Use revision letters A, B, C... skipping I, O, Q, S, X and Z, at most two characters, with '-' for the initial release. — Why: Ambiguous letters read as digits and break revision tracking. · Sources: ndia-y14-35, asme-y14-35, is-11665 (NDIA slide 9)
- **DWG-61** [MUST] Record every change after release in the revision history block (letter, description or change order, zone, date, approval) and mark changed areas; keep all sheets at one revision. — Why: Unrecorded changes leave the shop building to an unknown configuration. · Sources: ndia-y14-35, asme-y14-35, ksc-gp-435 (NDIA slides 10-12; KSC 2.2 i)
- **DWG-62** [MUST] Assign a new part number, not just a new revision, when interchangeability (form, fit or function) is lost; change part numbers up to the level where interchangeability returns. — Why: Mixing non-interchangeable parts under one number causes field failures and wrong spares. · Sources: ksc-gp-435 (KSC 6.4-6.5)
- **DWG-63** [SHOULD] Do not advance the revision for a redraw without change, and do not revise by crossing out. — Why: Spurious revisions trigger needless requalification; crossed-out data is unreadable. · Sources: ksc-gp-435, ndia-y14-35 (KSC 2.2 j, 5.3 c)

### Checking and release

- **DWG-64** [MUST] Have an independent checker review the drawing against the model, BOM, stack-ups and process before release, and record the checker and approver. — Why: Self-checked drawings carry errors that the shop finds at first article. · Sources: is-11665, uf-shop-checklist, practice (ISO 7200 5.3.4)

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
