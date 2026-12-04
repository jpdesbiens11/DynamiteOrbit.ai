# Review and deliverables

## The review checklist

- [ ] Are the question, the decision and the acceptance criteria stated before the results?
- [ ] Is each load case traced to a requirement or life phase, including transport, assembly and test?
- [ ] Are limit loads, factors of safety and test factors shown separately?
- [ ] Is there a hand calculation for each key result, and is every gap to the FEA explained?
- [ ] Is the unit system stated, and are density, E, k and h consistent with it?
- [ ] Do model mass and centre of gravity match the CAD or weighed part?
- [ ] Is symmetry justified by geometry, material, constraints and loads, with antisymmetric modes checked?
- [ ] Do the supports remove only the real rigid-body motions? Does a free-free run give six zero modes?
- [ ] Are loads applied over real areas or couplings, not on single nodes?
- [ ] Do reactions balance the applied loads in every direction?
- [ ] Are elements quadratic, and is the thickness resolved for bending?
- [ ] Is there a convergence study on at least three meshes for the stress used in the margin?
- [ ] Is any reported peak sitting at a singularity (sharp corner, point load, fixed edge)?
- [ ] Are allowables sourced, statistically based (A/B-basis) and taken at temperature?
- [ ] Is the stress measure right for the failure mode (von Mises ductile, principal brittle)?
- [ ] Are factors of safety consistent with the verification approach (prototype, protoflight, no test)?
- [ ] Is buckling checked for every compressed or sheared member?
- [ ] Are bolted joints checked for preload scatter, separation and fitting factor?
- [ ] Are h, emissivity and contact conductance sourced, and does the heat balance close?
- [ ] Is the stress-free temperature stated, with hot and cold cases analysed?
- [ ] Is fatigue addressed for every cyclic load, and random response taken at 3 sigma?
- [ ] Was the solver verified on a benchmark, and the model validated by test or placarded?
- [ ] Are uncertainty, sensitivity and limitations reported?
- [ ] Can another analyst rerun the archived deck and get the same numbers?

## Deliverables

- Analysis plan: question, acceptance criteria, load-case table with sources, environments and test factors
- Hand-calculation sheet with formulas and references
- Model description: idealization, element types, constraint and load figures, unit system, frames
- Material table: property values, temperature, basis (A/B/typical) and source
- Model checks: mass and CG, free-free modes, reaction balance, heat balance, free thermal check
- Mesh convergence table (≥ 3 meshes, size ratio, % change, GCI where possible)
- Result plots with units, legend and location of each peak; deformed and mode shapes
- Margin-of-safety table: part, case, failure mode, limit, FS, allowable, MS
- Buckling, joint (preload, separation) and fatigue assessments where applicable
- Benchmark verification and test correlation, or a placard stating the model is unvalidated
- Sensitivity study, uncertainty statement and credibility factor levels
- Assumptions, limitations and warnings list
- Archived solver deck, mesh, scripts and solver version, with a neutral-format export for cross-checks
- Independent review record with comments and their closure

## What is not verified

- NAFEMS 'how to' guides and benchmark publications are paid; the LE10 target was seen only through the Abaqus Benchmarks Guide.
- ASME V&V 10 and V&V 20 were not opened beyond the scope page and a Sandia abstract; no validation metrics from them are used.
- MMPDS and Roark were not opened; A/B-basis definitions come from 14 CFR 25.613.
- Thresholds marked 'about' (hand calc vs FEA 20 %, reactions 0.1 %, heat balance 1 %, mass 5 %, two quadratic elements through thickness, octave separation, half-thickness nonlinearity) are practice, not from a source read.
- Factors of safety quoted are NASA spaceflight minimums; commercial, automotive or pressure-equipment codes set their own and prevail for those products.
- Code_Aster documentation was not read; element advice comes from CalculiX and Abaqus documents.
- Steinberg's constants were seen through Irvine's paper, not Steinberg's book.
- IEC 60068-2 and MIL-STD-810H test methods were not opened; only their scope and method numbers are cited.
- No source read gives a numeric rule for when to switch on geometric nonlinearity or for contact friction values.

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
