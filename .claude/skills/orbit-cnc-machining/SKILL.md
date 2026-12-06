---
name: orbit-cnc-machining
description: CNC machining: milling and turning. When the AI designs, changes or reviews a part machined on a CNC mill or lathe: inside radii, pocket depth, walls, holes and threads, small features, setups, turned diameters, shoulders and threads. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# CNC machining: milling and turning

> DynamiteOrbit.ai skill `cnc-machining` — 13 rules applied (5 MUST, 8 SHOULD, 0 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

When the AI designs, changes or reviews a part machined on a CNC mill or lathe: inside radii, pocket depth, walls, holes and threads, small features, setups, turned diameters, shoulders and threads.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### CNC milling

- **MCH-01** [MUST] Give vertical inside corners a radius ≥ depth / 6 (tool L/D ≤ 3) and ≥ 0.5 mm; prefer ≥ depth / 3 and slightly above a standard cutter radius. — Why: A sharp inside corner cannot be milled; a radius equal to the tool radius chatters and costs time. · Sources: hubs-cnc-design, protolabs-cnc-milling (Hubs 'Internal edges') · Tool check: CNC-01
- **MCH-02** [MUST] Limit pocket depth to 4 × its smallest width; deeper than 6 × tool diameter is a deep cavity needing long tools. — Why: Long slender cutters deflect and chatter, degrade finish and multiply cycle time. · Sources: hubs-cnc-design (Hubs 'Cavities and pockets') · Tool check: CNC-02
- **MCH-03** [MUST] Keep walls ≥ 0.8 mm in metal (0.5 mm limit) and ≥ 1.5 mm in plastic (1.0 mm limit). — Why: Thin walls vibrate, deflect and warp during cutting, so tolerances and finish are lost. · Sources: hubs-cnc-design, protolabs-cnc-milling (Hubs 'Thin walls') · Tool check: CNC-07
- **MCH-04** [SHOULD] Make hole depth ≤ 4 × Ø where possible and ≤ 10 × Ø as a practical maximum; deeper holes need gun drills. — Why: Deep holes wander, break drills and need peck cycles or special tooling. · Sources: hubs-cnc-design (Hubs 'Holes' (4× recommended, 10× typical)) · Tool check: CNC-03
- **MCH-05** [MUST] Size tap drills to the ISO tap drill diameter of the thread (e.g. M4 → 3.3 mm, M5 → 4.2 mm). — Why: A wrong pilot gives shallow threads or broken taps. · Sources: practice · Tool check: CNC-12
- **MCH-06** [SHOULD] Specify thread depth 1.5 × d to 3 × d; in blind holes drill deeper than the thread (Hubs: + 1.5 × d below M6) for the tap lead. — Why: Thread beyond 3 × d adds no strength; no tap run-out leaves incomplete threads at the bottom. · Sources: hubs-cnc-design (Hubs 'Threads') · Tool check: CNC-05
- **MCH-07** [SHOULD] Do not model thread helices; call threads by designation, class and depth (e.g. M5×0.8-6H, 10 deep) on the drawing. — Why: Modelled threads confuse CAM and inspection; the callout is what the shop executes. · Sources: protolabs-cnc-milling, protolabs-cnc-turning (Protolabs 'Threads')
- **MCH-08** [SHOULD] Align features with the six principal directions and aim for ≤ 2 setups; machine features that relate tightly in the same setup. — Why: Each extra setup adds fixturing time and a re-location error between related features. · Sources: hubs-cnc-design (Hubs 'Machine setups and part orientation') · Tool check: CNC-09
- **MCH-09** [SHOULD] Avoid undercuts; if needed, use standard T-slot or dovetail cutter sizes (45° or 60°) and leave ≥ 4 × the undercut depth to other walls. — Why: Custom undercut cutters cost lead time; tight clearance prevents tool access. · Sources: hubs-cnc-design (Hubs 'Undercuts')

### CNC turning

- **MCH-10** [SHOULD] Keep turned parts axisymmetric; put off-axis holes, flats and slots only where live tooling or a milling operation is planned, parallel or perpendicular to the axis. — Why: Off-axis features force a second machine or 5-axis work; hard metals may not be live-toolable. · Sources: protolabs-cnc-turning ('Live tooling') · Tool check: TRN-02
- **MCH-11** [SHOULD] Keep unsupported length ≤ 4 × diameter; beyond that plan a tailstock, steady rest or a sliding-head lathe. — Why: Slender stock deflects under the tool, giving taper, chatter and out-of-tolerance diameters. · Sources: practice · Tool check: TRN-01
- **MCH-12** [MUST] Give internal shoulders a radius ≥ 0.4 mm (insert nose radius) or a relief groove where a sharp corner must seat a part. — Why: A truly sharp turned inside corner is impossible; mating parts then do not seat. · Sources: practice, protolabs-cnc-turning · Tool check: TRN-03
- **MCH-13** [SHOULD] Add a thread run-out groove or relief at external thread ends and a 45° chamfer at thread starts. — Why: Without run-out the last threads are incomplete; without chamfer the start burrs and cross-threads. · Sources: practice

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
