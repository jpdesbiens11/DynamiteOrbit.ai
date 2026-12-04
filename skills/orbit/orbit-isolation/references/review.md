# Review and deliverables

## The review checklist

- [ ] Is there an insulation diagram with every domain and pair, and the insulation type for each pair?
- [ ] Is each pair's working voltage given as RMS and recurring peak at worst-case supply?
- [ ] Are OVC, impulse voltage, pollution degree, material group and altitude stated and justified?
- [ ] Is the governing product standard named, with its edition and tables?
- [ ] Is clearance sized from impulse and peak, one step up for reinforced, with the altitude factor?
- [ ] Is creepage sized from RMS, PD and the lowest material group in the path, doubled for reinforced?
- [ ] Is creepage at least equal to clearance everywhere?
- [ ] Are grooves and slots at least X wide, and not counted as clearance?
- [ ] Is the band under each isolator free of copper on all layers?
- [ ] Are isolated parts grouped on their side, with the barrier drawn on all layers?
- [ ] Is IPC-2221B used only for functional spacing, with the right column for layer and finish?
- [ ] Is solder mask or an unqualified coating being credited anywhere?
- [ ] If coating is credited, is it specified on the drawing and qualified to IEC 60664-3?
- [ ] Are isolating parts certified with VIORM, VIOWM, VIOTM and VISO above the pair's needs?
- [ ] Do footprints keep the component's CLR and CPG, including SOIC tabs?
- [ ] Are screws, standoffs and the board edge kept at chassis distances?
- [ ] Is manufacturing tolerance added to the minimum distances?
- [ ] Are hipot type and production tests defined with voltage, duration and pass criterion?
- [ ] Is insulation resistance measured, and partial discharge addressed for reinforced barriers?
- [ ] For vehicle HV, does the isolation resistance budget meet 100/500 Ω/V with margin?
- [ ] Is the measured-versus-required table complete for every pair?

## Deliverables

- Insulation diagram: domains, pairs and insulation type per pair
- Insulation table per pair: inputs, required and measured clearance and creepage, margin
- Statement of governing standards with edition and table references
- Layout evidence: barrier keep-outs on all layers, slot drawing, distance measurement screenshots
- Fabrication notes: slots in the outline, laminate CTI, coating specification and masking
- Isolating component list with certificates (IEC 60747-17 / VDE, UL 1577) and ratings
- Test plan: hipot type and production levels, insulation resistance, partial discharge where needed
- Test reports with measured withstand, insulation resistance and spacing values
- Vehicle HV boards: isolation resistance budget per board and its share of the vehicle limit
- Silkscreen and assembly drawing marking of the high-voltage area and barrier

## What is not verified

- IEC 60664-1 table numbering changed between editions (creepage F.4 in 2007, F.5 in 2020; altitude A.2 vs F.10); values were seen via TI papers and KiCad, not the standard. Confirm against the edition used.
- IEC 60664-1 rib dimensions and the rules for insulation between internal layers of a multilayer board (IEC 62368-1) were not verified.
- IEC 62368-1 Tables 10, 17 and G.13 and its electric strength test voltages were not opened; test voltages cited come from IEC 60950-1 via Skyworks AN583.
- The voltage above which a partial-discharge test of the assembly is required was not found in a source read.
- ISO 6469-3 text was not opened (iso.org blocked); isolation resistance values come from the UN R100 02 series; later series and amendments may differ.
- UL 840 and IEC 60747-17 were not opened; ADI application note AN-7625 could not be reached (HTTP 503).
- Rules on solder mask credit, manufacturing tolerance (about 0.2 mm), Y-capacitor classes and isolation budget margin are practice, not from a source read.
- IPC-2221C changed the Table 6-1 columns (solder mask B4, new B5); values here are from IPC-2221B.

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
