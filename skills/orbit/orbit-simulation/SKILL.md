---
name: orbit-simulation
description: Engineering analysis: hand calculations and FEA. Use when a part, assembly or board needs a strength, stiffness, vibration, thermal or thermo-mechanical prediction by hand calculation or FEA, and when writing or reviewing its report. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# Engineering analysis: hand calculations and FEA

> DynamiteOrbit.ai skill `simulation` — 70 rules applied (39 MUST, 29 SHOULD, 2 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

Use when a part, assembly or board needs a strength, stiffness, vibration, thermal or thermo-mechanical prediction by hand calculation or FEA, and when writing or reviewing its report.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### Plan the analysis

- **SIM-01** [MUST] State the question, the decision it supports and the acceptance criteria (e.g. MS ≥ 0 on yield and ultimate, Tj ≤ limit, first mode ≥ requirement) before building the model. — Why: Without criteria the analysis cannot pass or fail; reviewers reject results that answer no stated question. · Sources: nasa-std-7009b (§4.1.1.1 [M&S 40], §4.1.1.5 [M&S 43])
- **SIM-02** [MUST] Derive load cases from the requirements and the whole life-cycle profile: operation, transport, handling, assembly (preload, press fit), test and fault cases; trace each to its source. — Why: Unlisted life phases (transport, test, assembly) are where failures come from that no analysis covered. · Sources: mil-std-810h, wiki-mil-std-810, gsfc-std-7000b (MIL-STD-810H Part One (tailoring, LCEP); GEVS §2.4)
- **SIM-03** [MUST] Use limit loads (maximum expected in service) as inputs and apply factors of safety separately and visibly; never bury a factor inside a load value. — Why: Hidden factors get applied twice or lost when loads are reused, giving wrong margins. · Sources: nasa-std-5001b (§3.2 Limit Load; §4.2a [FSR 18])
- **SIM-04** [SHOULD] For each environment record the specification used: random ASD and Grms, sine level and sweep rate, shock SRS or pulse, temperature range and cycle count, with its test factor. — Why: A vibration or thermal result without its input levels cannot be reviewed, reproduced or tied to the test. · Sources: gsfc-std-7000b (Table 2.2-2, Table 2.4-3)
- **SIM-05** [MUST] Combine loads that act together (mechanical, thermal, pressure, preload) in one case; when a load relieves the failure mode, use its unfactored minimum with the other loads factored. — Why: Separate cases miss interaction; a factored relieving load overstates the margin. · Sources: nasa-std-5001b, gsfc-std-7000b (5001B §4.2a–b [FSR 18–19]; GEVS §2.2)
- **SIM-06** [SHOULD] Rate the criticality of the analysis (consequence of a wrong answer, weight of the analysis in the decision) and scale rigour—mesh study, V&V, independent check—to it. — Why: Equal effort everywhere wastes time on trivia and under-checks safety-critical results. · Sources: nasa-std-7009b (§4.1.1.2 [M&S 6]; App. Tables 3–4)
- **SIM-07** [TIP] Choose the simplest model that answers the question: hand calculation, then beam or shell model, then 3D solids only where local stress or complex geometry needs it. — Why: Meshing everything in 3D costs time, hides load paths and is harder to check than a frame or plate model. · Sources: practice

### Hand calculations and units

- **SIM-08** [MUST] Do a hand calculation before the FEA (beam, plate, pressure vessel, bolt, σ = E·α·ΔT, Q = h·A·ΔT) and keep it in the report as the expected order of magnitude. — Why: Without an independent estimate, a wrong unit, constraint or load passes unnoticed. · Sources: practice, roark
- **SIM-09** [MUST] Explain any gap larger than about 20 % between hand calculation and FEA before using either; name the modelling error or idealization difference that causes it. — Why: An unexplained discrepancy means one of the two is wrong; a reviewer stops the review there. · Sources: practice
- **SIM-10** [MUST] Use one consistent unit system and state it with coordinate frames and sign conventions (SI m-kg-s-K, or mm-N-s-K with t/mm³ and MPa); the solver has no units. — Why: Mixed units run without warning and give plausible plots with values off by 10³ or more. · Sources: ccx-manual, nasa-std-7009b (ccx §3 Units; 7009B §4.2.1.3 [M&S 46])
- **SIM-11** [MUST] Check unit-prone inputs one by one: steel density 7.8e-9 t/mm³ and E = 210 000 MPa in mm-N-s, specific heat 446e6 mm²/(s²·K), conductivity, film coefficient; use kelvin for radiation. — Why: Density, specific heat or conductivity off by 10³–10⁶ shifts frequencies and transients while the model still solves. · Sources: ccx-manual, lienhard-ahtt (ccx §3 Units (steel example); AHTT §2.3 Eq. 2.28)

### Geometry idealization

- **SIM-12** [MUST] Defeature only what is outside the load path and the area of interest (logos, cosmetic chamfers, small holes); keep fillets, holes and section changes where stress is read. — Why: Removing a fillet where stress is read creates a singularity; keeping cosmetic detail wastes elements. · Sources: nafems-errors, abaqus-gsa (GSA §4.4 (lug corner))
- **SIM-13** [MUST] Use a symmetry plane only when geometry, material, constraints and loads are all symmetric (or loads antisymmetric with matching conditions); otherwise model the full part. — Why: Symmetry on an asymmetric case forces a deformation the part does not have and can hide the critical side. · Sources: comsol-symmetry
- **SIM-14** [MUST] On a symmetric half model, run modal and buckling analyses with both symmetric and antisymmetric conditions, or use the full model, so that no mode is missed. — Why: The first vibration or buckling mode is often antisymmetric and is invisible to a symmetric-only half model. · Sources: comsol-symmetry, nasa-cr-4675 (CR-4675 §4.3 note 4)
- **SIM-15** [SHOULD] Use shell elements when thickness is under about 1/10 of a typical global dimension (span between supports or stiffeners, curvature radius, mode wavelength); use solids otherwise. — Why: Solids in thin walls need many elements through thickness; shells on thick parts miss through-thickness stress. · Sources: abaqus-gsa (Ch. 5 Using shell elements)
- **SIM-16** [SHOULD] With solid elements in bending, put at least two quadratic elements (or four linear) through the thickness and check the through-thickness stress gradient is captured. — Why: One element through the thickness cannot represent bending and under-predicts peak stress and deflection. · Sources: practice
- **SIM-17** [SHOULD] Include the stiffness of the supporting structure, or justify a rigid support; a rigid parent with a sharp attachment corner gives stresses that never converge. — Why: Rigid supports overstiffen the part and create singular stress at the attachment, as in the textbook lug example. · Sources: abaqus-gsa, nafems-errors (GSA §4.4)
- **SIM-18** [SHOULD] Compare model mass and centre of gravity with the CAD or weighed mass (within about 5 %) before any dynamic run; add non-structural mass for unmodelled parts. — Why: Wrong mass shifts frequencies and inertial loads; reviewers ask for the mass check first. · Sources: nasa-cr-4675, practice (CR-4675 §4.3 (grid point weight check))

### Materials and allowables

- **SIM-19** [MUST] Record the source of every property (standard, handbook, datasheet, test) with grade, temper, product form, thickness and temperature. — Why: Properties vary with temper, form and thickness; an unsourced value cannot be accepted by a reviewer. · Sources: nasa-std-7009b, nasa-std-5001b (7009B §4.3.1.3 [M&S 24]; 5001B §4.2c [FSR 20])
- **SIM-20** [MUST] Use allowables with a statistical basis: 99 % probability at 95 % confidence (A-basis) for single load paths, 90 % at 95 % (B-basis) for redundant structure; typical values are not allowables. — Why: Typical (mean) strengths leave about half of the parts below the value used in the margin. · Sources: cfr-25-613, mmpds (§25.613(b))
- **SIM-21** [MUST] Use properties at the governing temperature for each case (yield, E, α and k change with temperature) and run both hot and cold extremes. — Why: Room-temperature strength overstates margins at hot extremes; cold extremes drive CTE-mismatch stress. · Sources: cfr-25-613, nasa-std-5001b, gsfc-std-7000b (§25.613(c); 5001B §4.2d [FSR 21]; GEVS §2.2)
- **SIM-22** [SHOULD] For plastics, composites, adhesives and solder, account for temperature, moisture, creep and anisotropy, back the data by test or supplier data, and do not qualify them by analysis alone. — Why: Linear isotropic room-temperature data misrepresent these materials; standards require test for composite and bonded parts. · Sources: gsfc-std-7000b, nasa-std-5001b (GEVS Table 2.2-2 note 1; 5001B §4.2.3, §4.4)
- **SIM-23** [SHOULD] Classify each material as ductile (strain at fracture ≥ 5 %) or brittle (< 5 %); this sets the failure criterion and whether Kt applies under static load. — Why: Brittle parts judged with von Mises, or ductile parts judged on an elastic peak at a notch, give wrong verdicts. · Sources: iitkgp-failure (slides 9–11)

### Boundary conditions, loads and joints

- **SIM-24** [MUST] Remove exactly the rigid-body motions the real supports remove; a free-free modal run must give six near-zero modes and no more (extra ones mean loose parts or mechanisms). — Why: Extra constraints stiffen the model; missing ones give singular solutions or mechanisms. · Sources: nasa-cr-4675, ccx-manual (CR-4675 §3.2; ccx §4 golden rule 2)
- **SIM-25** [MUST] Avoid over-constraint: do not fix every DOF of whole faces or bolt holes; represent supports by bolt patterns, contact, springs or kinematic constraints matching the real mounting. — Why: Fully fixed faces add stiffness and create false stress peaks at the support edges. · Sources: nafems-errors, practice
- **SIM-26** [MUST] Apply forces as pressure or traction over the real contact area, or through a distributing coupling (RBE3-type); never as a point force on a solid node. — Why: A point force on solids gives infinite local stress and a mesh-dependent result. · Sources: nafems-errors, practice (NAFEMS: point loads and bolt loads)
- **SIM-27** [SHOULD] Model bolted joints to the question: beam or spring with a spider for load distribution; solid bolt with preload and contact when separation, prying or local stress is asked. — Why: Tied or merged joints hide separation and prying; full solid bolts everywhere waste time where only loads are needed. · Sources: nasa-std-5020b, practice (App. A.4 (FEA steps for the load-introduction factor))
- **SIM-28** [SHOULD] When preload matters, analyse minimum and maximum preload: torque control gives ±25 % scatter for lubricated and ±35 % for dry, as-received fasteners unless test data show otherwise. — Why: Nominal preload alone misses separation at minimum and bolt yield at maximum. · Sources: nasa-std-5020b (§4.3.3; App. A (text near Eq. 32))
- **SIM-29** [SHOULD] Apply a fitting factor of at least 1.15 to joint strength and separation margins unless a load test, test-correlated FEA or ductile redundant load paths justify 1.0. — Why: Load sharing between fasteners is uncertain; joints are the most frequent structural review comment. · Sources: nasa-std-5020b (§4.2.2 [TFSR 3])
- **SIM-30** [MUST] Check equilibrium: the sum of reactions equals the applied load resultant in every direction (within about 0.1 %), and a 1 g case reacts the full model weight. — Why: Lost or doubled loads, wrong frames and load leaking into constraints show first in the reactions. · Sources: nasa-cr-4675 (§3.3.1, §3.4.2–3.4.3)

### Mesh and convergence

- **SIM-31** [MUST] Use quadratic elements (C3D10, C3D20R, S8R or equivalents); use linear tetrahedra only as filler away from results and never fully integrated linear bricks in bending. — Why: Linear tetrahedra and bricks lock in bending and under-predict deflection and stress. · Sources: ccx-manual, abaqus-gsa (ccx golden rule 3, Element types; GSA §4.2)
- **SIM-32** [MUST] Run a convergence study with at least three systematically refined meshes (size ratio > 1.3) on the result used in the margin; report its change and, where possible, the GCI. — Why: One mesh gives no evidence that the peak stress belongs to the part rather than to the mesh. · Sources: celik-2008, abaqus-gsa (Celik Steps 1–5, Eq. 7; GSA §4.4)
- **SIM-33** [MUST] Treat a stress that keeps rising with refinement (re-entrant corner, point load, point constraint, edge of a fixed face) as a singularity: never use it as a result or in a margin. — Why: Stress at a singularity is set by element size, not by the design; reviewers reject margins taken there. · Sources: comsol-singularity, abaqus-gsa (GSA §4.4)
- **SIM-34** [SHOULD] At singular spots, model the real fillet and converge it, read stress 2–3 elements away, use a submodel, or use integrated quantities such as forces and strain energy. — Why: These are the accepted ways to get a defensible number near a corner or support. · Sources: comsol-singularity
- **SIM-35** [SHOULD] Refine locally where gradients are high, keep it coarse elsewhere, and check element quality (aspect ratio, Jacobian, distortion) before solving. — Why: Distorted elements and uniform fine meshes cost accuracy or run time for no gain. · Sources: abaqus-gsa, ccx-manual (GSA §4.4; ccx golden rule 1)

### Contact and nonlinearity

- **SIM-36** [SHOULD] Run a linearized version first (no geometric nonlinearity, elastic material, no contact) to check constraints, loads and the expected deformed shape. — Why: If the linear run fails, the nonlinear one will too, and its errors are harder to locate. · Sources: ccx-manual (§4 golden rule 2)
- **SIM-37** [SHOULD] Switch on geometric nonlinearity when deflections are large compared with thickness (rule of thumb: plate deflection above about half the thickness) or when stress stiffening or snap-through matters. — Why: Linear theory over-predicts plate deflection and stress once membrane action builds up, and cannot show snap-through. · Sources: practice
- **SIM-38** [SHOULD] Use contact only where load transfer depends on it (separation, gaps, bearing); report contact status, pressure and penetration, and justify the friction coefficient. — Why: Unneeded contact slows and destabilizes runs; unchecked contact can transmit load through penetration. · Sources: ccx-manual, nasa-std-5020b, practice (ccx golden rule 5)
- **SIM-39** [MUST] Check every member in compression or shear for buckling at ultimate loads, including general, local, panel and crippling modes, with knockdown factors for thin shells. — Why: Stress margins can be positive while the part buckles; thin shells buckle well below ideal predictions. · Sources: nasa-std-5001b (§4.5 [FSR 52–56])
- **SIM-40** [SHOULD] Confirm nonlinear and iterative convergence at every increment and record every solver warning with its explanation. — Why: Unexplained warnings and unconverged increments make results unacceptable for decisions. · Sources: nasa-std-7009b, celik-2008 (7009B §4.3.1.6 [M&S 27])

### Thermal analysis

- **SIM-41** [MUST] Take film coefficients from a correlation for the real geometry, orientation, ΔT and air speed, or from test, and cite it; textbook tables are for sanity checks only. — Why: h spans six orders of magnitude; an assumed value is often the largest error in a thermal model. · Sources: lienhard-ahtt (§1.3, Table 1.1)
- **SIM-42** [MUST] Include radiation when cooling is by natural convection: near 300 K, h_rad = 4σεTm³ ≈ 6 W/m²K for ε = 1, as large as natural convection; state ε for each surface finish. — Why: In still air near room temperature radiation removes about as much heat as convection; omitting it overstates the temperature rise. · Sources: lienhard-ahtt (§2.3 Eq. 2.29–2.31)
- **SIM-43** [SHOULD] Model interface conductance at bolted or pressed joints and thermal pads (e.g. Al/Al 2 200–12 000 W/m²K at moderate pressure, pads per datasheet); a perfect bond overstates cooling. — Why: Contact resistance often dominates the path from a hot part to the heatsink. · Sources: lienhard-ahtt (§2.3 Table 2.1)
- **SIM-44** [MUST] Do not predict junction temperature from datasheet RθJA: it is measured on a JEDEC test board to compare packages; model the board, or use ΨJB/ΨJT with a board or case temperature. — Why: In JEDEC tests 70–95 % of the heat leaves through the test board; a real board differs, so Tj from RθJA can be far off. · Sources: ti-spra953 (§1.1, §3)
- **SIM-45** [SHOULD] Correct air cooling for altitude when the product runs above sea level: a device can run about 20 % hotter at 8 000 ft (2 440 m) than at sea level. — Why: Thinner air removes less heat; sea-level results become unconservative. · Sources: ti-spra953 (§1.5)
- **SIM-46** [MUST] Check the heat balance: heat leaving through all boundaries equals the dissipated power (within about 1 %), and the hottest point is where expected. — Why: A heat balance that does not close reveals missing loads, wrong units or a non-converged solution. · Sources: practice

### Thermo-mechanical analysis

- **SIM-47** [MUST] Set and state the stress-free temperature: assembly temperature, or cure or solder solidification temperature for bonded and soldered joints; analyse hot and cold extremes against it. — Why: Thermal stress depends on the difference from the stress-free state; the solver default is often 0 or 20 °C. · Sources: gsfc-std-7000b, practice (GEVS §2.2 (stressed vs unstressed temperature))
- **SIM-48** [MUST] Hand-check constrained expansion with σ = E·α·ΔT (fully restrained steel, ΔT = 100 K: about 250 MPa) and check the CTE mismatch between joined materials. — Why: Thermal stress is easy to overestimate with rigid constraints or to miss with free supports. · Sources: practice
- **SIM-49** [SHOULD] Map temperatures from the thermal mesh to the structural mesh and compare the mapped field with the thermal result at hot spots and joints. — Why: Interpolation between dissimilar meshes can smear gradients that drive the stress. · Sources: practice
- **SIM-50** [SHOULD] Apply the static factors of safety to thermal stresses; in strength tests raise only the mechanical part by the test factor and test thermal loads at qualification temperature. — Why: Thermal loads cannot be scaled by a test factor; mixing the two gives an untestable or wrong criterion. · Sources: gsfc-std-7000b (§2.2; §2.4.1.3)
- **SIM-51** [TIP] Run a free, uniform-temperature check: an isotropic part with a single α must show near-zero stress; stress means hidden constraints or mismatched materials. — Why: A quick test that exposes over-constraint before the real thermal case is trusted. · Sources: practice

### Results, margins and fatigue

- **SIM-52** [MUST] Inspect the deformed shape and mode shapes (animated, exaggerated) and compare displacements with the hand calculation; investigate anything unexpectedly large or stiff. — Why: Disconnected parts, missing ties and wrong constraints show at once in the deformed shape. · Sources: nasa-cr-4675 (§3.3.1 1-g check)
- **SIM-53** [MUST] Use the stress that matches the failure mode: von Mises (or Tresca) for ductile yield; maximum principal or Coulomb-Mohr for brittle fracture; check bearing, shear-out and buckling separately. — Why: The wrong stress measure gives a margin for a failure that is not the one that happens. · Sources: iitkgp-failure (slides 11, 36–37)
- **SIM-54** [MUST] Compute MS = allowable / (limit load × FS) − 1 for yield and ultimate on every failure mode; MS ≥ 0 passes; report the lowest MS of each part. — Why: Margins expressed otherwise (stress ratios, colours) cannot be compared or reviewed. · Sources: nasa-std-5001b (§3.2 Margin of Safety)
- **SIM-55** [MUST] Use the project's factors of safety; without them use NASA-STD-5001B metallic minimums: ultimate 1.4, yield 1.0 (prototype test) or 1.25 (protoflight); composites per its Table 2. — Why: Factors not tied to a standard or to the test plan are a standard reviewer comment. · Sources: nasa-std-5001b (Table 1, Table 2)
- **SIM-56** [MUST] If the hardware will not be strength-tested, justify the no-test approach and show MS ≥ 0 at 2.0 on yield and 2.6 on ultimate (GEVS); composite, bonded and beryllium parts need test. — Why: Analysis-only qualification needs larger factors because nothing checks the model. · Sources: gsfc-std-7000b, nasa-std-5001b (GEVS Table 2.2-2 note 1, Table 2.2-3 note 3; 5001B §4.1.2.3 [FSR 15–16])
- **SIM-57** [MUST] For random vibration, use the 3-sigma peak response (Miles' equation as first estimate) with random factors, e.g. GEVS metallic 1.6 on yield and 1.8 on ultimate. — Why: RMS stress is exceeded often in random vibration; margins on 1-sigma values are unconservative. · Sources: gsfc-std-7000b, practice (Table 2.2-3 notes 4–5)
- **SIM-58** [SHOULD] Check the first natural frequency against the requirement and the excitation; treat modes with ≥ 5 % effective mass as significant and keep them away from inputs (an octave is typical). — Why: Coupling with the excitation amplifies response and invalidates quasi-static loads. · Sources: gsfc-std-7000b, practice (§2.4.1.2)
- **SIM-59** [SHOULD] For PCBs under random vibration, compare the board's 3-sigma relative displacement with Steinberg's limit for 20 million cycles at the largest or stiffest components. — Why: Solder joint and lead fatigue of large parts on flexing boards is the common vibration failure of electronics. · Sources: irvine-steinberg (Eq. 1, Tables 1–2)
- **SIM-60** [MUST] Flag fatigue for every cyclic load (vibration, thermal cycling, pressure, handling): assess life with S-N data, a cycle count and Miner's rule, with a life factor of 4 on service life. — Why: Static margins say nothing about cyclic damage; fatigue is the leading mechanical failure mode in service. · Sources: nasa-std-5001b, irvine-steinberg (5001B §4.4 [FSR 51])
- **SIM-61** [SHOULD] Ignore Kt for static yield of ductile parts, but use it (or the converged peak stress) for brittle parts and in every fatigue check. — Why: Local yielding redistributes static stress in ductile parts but not cyclic damage or brittle fracture. · Sources: iitkgp-failure (slide 9)

### Verification, validation and credibility

- **SIM-62** [MUST] Verify the solver and element type on a published benchmark close to the problem (e.g. NAFEMS LE10, σyy = 5.38 MPa at point D) and keep the comparison with the deck. — Why: Code verification shows the tool and element choice can reach the right answer for this class of problem. · Sources: nafems-le10, abaqus-bmk-le10, nasa-std-7009b (7009B §4.2.3 [M&S 15–16])
- **SIM-63** [MUST] Validate against test when the result drives safety or a design decision: instrument the article and correlate over the full load range (frequencies within 5 %, cross-orthogonality ≥ 0.9). — Why: Only test shows the model represents the real part; uncorrelated models carry unknown error. · Sources: nasa-std-5001b, gsfc-std-7000b, asme-vv20, sandia-vv20 (5001B §4.1.2.1c–d [FSR 9–10]; GEVS §2.4.1.2)
- **SIM-64** [SHOULD] State the domain of validation; placard any result obtained outside it with the limit exceeded, by how much, and the expected effect. — Why: Results extrapolated past what was validated look as solid as validated ones unless flagged. · Sources: nasa-std-7009b (§4.2.5.2 [M&S 18], §4.3.1.5 [M&S 26])
- **SIM-65** [SHOULD] Assess credibility with the NASA-STD-7009B factors (data pedigree, verification, validation, reviews, input pedigree, uncertainty, robustness) and report the level reached for each. — Why: Decision makers need to know how far to trust the result, not just the number. · Sources: nasa-std-7009b, asme-vv10 (§4.2.1.8 [M&S 48], §4.3.6.1 [M&S 31])
- **SIM-66** [SHOULD] Run a sensitivity study on uncertain inputs (h, contact conductance, preload, joint stiffness, E, damping) and report which ones drive the margin. — Why: A margin that flips sign within input uncertainty is not a pass. · Sources: nasa-std-7009b (§4.3.5 [M&S 30])
- **SIM-67** [SHOULD] Cross-check critical results with a second code or an independent analyst: share the deck in a neutral format and compare mass, reactions, frequencies and peak stress. — Why: Independent checks catch setup errors that the original analyst repeats in every run. · Sources: nasa-cr-4675, nasa-std-7009b (CR-4675 §3.3.3; 7009B Table 6)

### Reporting

- **SIM-68** [MUST] Report question, criteria, inputs with pedigree, assumptions, model and constraint figures, mesh study, checks (mass, reactions, heat balance), results, margin table, limitations and uncertainty. — Why: A reviewer must be able to follow and repeat the reasoning without asking for missing pieces. · Sources: nasa-std-7009b, practice (§4.2.1.4 [M&S 11], §4.3.8 [M&S 32–34])
- **SIM-69** [MUST] Give an uncertainty estimate for key results, quantitative or qualitative, or state that none is available; list unmet criteria and violated assumptions as explicit warnings. — Why: Results without uncertainty read as exact and can differ vastly from reality. · Sources: nasa-std-7009b (§4.3.8.1–4.3.8.2 [M&S 32–33])
- **SIM-70** [SHOULD] Archive the deck, mesh, material cards, solver name and version, and post-processing scripts so the run can be repeated and audited. — Why: Results that cannot be reproduced cannot be re-reviewed after a design change. · Sources: nasa-std-7009b (§4.2.1.2 [M&S 45]; §4.3.2 b, d, f)

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
