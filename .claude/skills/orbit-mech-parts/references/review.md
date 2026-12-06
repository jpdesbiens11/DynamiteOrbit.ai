# Review and deliverables

## The review checklist

- [ ] Are function, loads, environment, life and quantity stated, and does the process fit the quantity?
- [ ] Is every interface named with its partner, and are datums those used in assembly?
- [ ] Is the material called out with grade and temper, and does it suit the process and finish?
- [ ] Is there a general tolerance note, and are tight tolerances only on functional features?
- [ ] Are hole patterns located with position tolerances and fits given with ISO 286 classes?
- [ ] Is a tolerance stack recorded for each functional gap, fit and seal squeeze?
- [ ] Are edges broken, finishes called by spec and thickness, and Ra given only where needed?
- [ ] Milled: inside radii vs tool, pocket depth ≤ 4 × width, walls ≥ 0.8/1.5 mm, ≤ 2 setups?
- [ ] Holes and threads: standard drills, ISO tap drills, depth limits, thread depth 1.5–3 × d?
- [ ] Turned: axisymmetric, L/D ≤ 4 or supported, shoulder radii, thread relief, standard bar?
- [ ] Sheet: one gauge, standard radius on all bends, flange ≥ 4 t, holes ≥ 2.5 t + R from bends?
- [ ] Sheet: reliefs present, nothing critical across bends, clinch hardware suited to sheet hardness?
- [ ] Cut parts: through-profiles only, hole and web minimums, clean DXF, banned plastics excluded?
- [ ] Molded or cast: has the review of its process skill (injection-molding, hpdc…) been done?
- [ ] Extruded: alloy fits use, walls vs CCD, tongue ratio ≤ 3:1, hollows minimised, symmetric?
- [ ] Printed: walls, holes, overhangs, escape holes, clearances, orientation and post-machining?
- [ ] Anodized: thickness given, growth allowed in machine-to dims, radii, masking and rack points?
- [ ] Is the routing ordered with datums first, fixturing defined and finish before hardware?
- [ ] Are inspection points and critical characteristics defined, with FAI on the first lot?
- [ ] Is mass within budget and is cost driven down (stock size, setups, tooling, finishes)?
- [ ] Has the shop's DFM feedback been obtained and each item answered?

## Deliverables

- Part data sheet: function, loads, environment, life, quantities and target cost
- Interface list with keys, partners, fits and datum scheme
- 3D STEP model (AP242, PMI if possible) at nominal geometry
- 2D drawing: views, datums, GD&T, general tolerance, material/temper, finish callouts, revision
- Process-specific data: flat pattern DXF and bend table, draft/parting line, cast vs machined views, build orientation
- Tolerance stack calculations for functional gaps, fits and seals
- Mass estimate against the mass budget
- Routing (numbered operations, machines, fixturing, inspection points)
- Inspection plan: critical characteristics, methods, gauges, FAI requirement
- Finish and treatment specifications with masking and contact-point drawings
- Bill of purchased hardware (MPN) with installation sequence
- DFM report: platform checks resolved or justified, shop DFM feedback and responses
- Open points and accepted deviations list

## What is not verified

- Minimum bend radius by alloy and temper: no primary table read (Aluminum Association data is paid); published values for 6061-T6 range ~1.5–6 t by source.
- Grain-direction rule and hydrogen-embrittlement bake threshold written from practice; no source opened.
- PEM datasheets (hole size, min sheet thickness, centreline-to-edge by size) blocked; only sheet-hardness limits read on the catalog page.
- ISO 2768, ISO 286, ASTM A967, EN 755-9 and AS9102 pages refused access or were not opened; ISO 2768 use seen only via Protolabs/Hubs.
- MIL-A-8625F (1993) read; current MIL-PRF-8625F with Amendment 2 not opened — check for changes before quoting it.
- AM values are machine- and resin-specific (Formlabs data is Form 2; newer printers differ); FDM anisotropy not quantified.
- Laser kerf, HAZ and waterjet taper values not found in the pages read; rules kept qualitative.
- Routing, fixturing, inspection-point and FAI rules from practice; no free primary source on process planning was read.
- Turning slenderness (L/D ≤ 4) and thread relief from practice; Protolabs turning page gives no L/D.

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
