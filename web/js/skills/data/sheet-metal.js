/* DynamiteOrbit.ai — skill « sheet-metal » : Sheet metal: cutting, bending, hardware.
   Rules moved on 2026-12-06 from mech-parts (their old ids in catalog.js RULE_MOVES : a project's house rules find them), with the sources they
   were written from in December 2026, each with how it was read (the words of core/methods.js) ; rules paraphrased, never copied. One rule per
   line ; edit here. JP, 6 décembre 2026, par menu : « L'essentiel + vérifications » — each MUST held by a check of the tool or saying why not (nocheck). */
const S = (id, title, by, url, date, how, note) => ({ id, title, by, url, date, how, note });
const R = (id, level, text, why, src, x = {}) => ({ id, level, text, why, src, ...x });
export default {
  when: "When the AI designs, changes or reviews a sheet-metal part cut and bent: gauge, bend radius and relief, flanges, hole-to-bend distance, hems, tolerances across bends, self-clinching hardware and finish order.",
  sources: [
    S("practice", "Common industry practice (rule of thumb)", "—", "", "", "usual", "Written from general practice; the fab, vendor or datasheet prevails."),
    S("protolabs-sheet-metal", "Design Guidelines for Sheet Metal Fabrication", "Protolabs", "https://www.protolabs.com/services/sheet-metal-fabrication/design-guidelines/", "accessed 2026-12", "read", "Tolerance tables (one surface, across bends), standard bend radii, flange 4 t, hole size and edge distance, hems, notches, tabs."),
    S("protolabs-bend-radii", "Sheet Metal Bend Radius Guidelines (design tip)", "Protolabs", "https://www.protolabs.com/resources/design-tips/the-basics-of-bend-radii-in-sheet-metal/", "accessed 2026-12", "read", "0.76 mm default radius, 6061-T6 exception, K-factor 0.33/0.42 to 0.5, same radius on all flanges, relief width."),
    S("protolabs-sm-7ways", "7 Ways to Improve Sheet Metal Parts (design tip)", "Protolabs", "https://www.protolabs.com/resources/design-tips/7-ways-to-improve-sheet-metal-parts/", "accessed 2026-12", "read", "Uniform thickness, consistent radii, relief size, hole-edge distance, tabs, notches, hems, insert vs finish order."),
    S("xometry-bending", "The Basics of Bending Sheet Metal", "Xometry", "https://www.xometry.com/resources/machining/the-basics-of-bending-sheet-metal/", "accessed 2026-12", "read", "Qualitative only: radius depends on alloy and temper; 3003 bends easily, 6061-T6 poorly; grain direction matters."),
    S("sendcutsend-bending", "Sheet metal bending guidelines", "SendCutSend", "https://sendcutsend.com/guidelines/bending/", "accessed 2026-12", "read", "Bend tolerances (±1° to 610 mm), flange contact, features ≥ ½ die width from bend centreline, bend limits."),
    S("pem-clinch-nuts", "Self-clinching nuts types S, SS, CLS, CLSS, SP – metric (catalog page)", "PennEngineering (PEM)", "https://catalog.pemnet.com/viewitems/nuts-types-s-ss-cls-clss-cla-sp/self-clinching-nuts-types-s-ss-cls-clss-sp-metric", "accessed 2026-12", "read", "Sheet hardness limits per type (S/SS ≤ HRB 80, CLS ≤ HRB 70, SP stainless ≤ HRB 90) and clinch principle. Size tables not visible."),
    S("sendcutsend-powder", "Powder coating guidelines", "SendCutSend", "https://sendcutsend.com/guidelines/powder-coating/", "accessed 2026-12", "read", "0.05–0.13 mm per side, holes ≥ 1.02 mm, hanging hole ≥ 1.6 mm, threads not plugged, micro-joint tabs remain."),
  ],
  sections: [
    { id: "sheet", title: "Sheet metal (cut and bent)", rules: [
      R("SHT-01", "must", "Use one sheet thickness from the shop's standard gauge list for the whole part.", "A part folded from one blank cannot change thickness; odd gauges add lead time.", ["protolabs-sm-7ways","protolabs-sheet-metal"], { check: "MAT-01" }),
      R("SHT-02", "must", "Set the inside bend radius ≥ the material minimum (≈ 1 × t for 5052-H32, mild steel, copper) on a standard tool radius (0.76/1.52/2.29/3.05 mm), the same on every bend.", "Below the minimum the outer fibre cracks; mixed or odd radii need tool changes and special tooling.", ["protolabs-sheet-metal","protolabs-bend-radii","practice"], { at: "Protolabs 'Bend radius and bend angle'", check: "SM-01" }),
      R("SHT-03", "must", "Make flanges ≥ 4 × t long so the brake die supports them on both sides.", "Short flanges slip into the die and bend inaccurately or not at all.", ["protolabs-sheet-metal","sendcutsend-bending"], { at: "Protolabs 'Minimum flange length'", check: "SM-02" }),
      R("SHT-04", "must", "Keep holes and slots ≥ 2.5 × t + R from a bend; features within about 4 × t of a bend line are at risk of distortion.", "Holes close to a bend stretch into ovals and move out of position.", ["protolabs-sheet-metal","practice"], { at: "Protolabs 'Feature proximity to bends'", check: "SM-03" }),
      R("SHT-05", "must", "Add a relief cut where a bend ends at an edge or meets another bend: width ≈ t (≥ 0.8 mm), running just past the bend zone.", "Without relief the corner tears and bulges, and flanges interfere.", ["protolabs-bend-radii","protolabs-sm-7ways"], { at: "'Bend relief'", check: "SM-07" }),
      R("SHT-06", "should", "Keep holes ≥ 2 × t from part edges and ≥ 2 × t apart; at minimum 1.6 mm for t ≤ 0.9 mm and 3.2 mm for thicker sheet.", "Narrow webs deform when punched or tear in service.", ["protolabs-sheet-metal","practice"], { at: "'Holes and slots'", check: "SM-04" }),
      R("SHT-07", "should", "Make punched or cut holes ≥ t in diameter; smaller holes are laser-only or drilled.", "Punches smaller than the sheet thickness break; tiny laser holes are tapered and dirty.", ["protolabs-sheet-metal"], { check: "SM-06" }),
      R("SHT-08", "should", "Make notches ≥ max(t, 1.0 mm) wide and ≤ 5 × their width long; tabs ≥ max(2 t, 3.2 mm) wide and ≤ 5 × their width long.", "Narrow notches and tabs deform during cutting and bending.", ["protolabs-sheet-metal","protolabs-sm-7ways"], { at: "'Notches and tabs'", check: "SM-08" }),
      R("SHT-09", "should", "Unfold with the shop's K-factor (≈ 0.33 air bend for R < t, rising toward 0.5 at large radii) and let the shop own the flat pattern.", "A wrong K-factor shifts every bent dimension; shops recompute flats with their tooling.", ["protolabs-bend-radii"], { at: "K-factor paragraph" }),
      R("SHT-10", "should", "Place tight-radius bends across the rolling direction, and note 'bend across grain' on hard tempers.", "Bending parallel to the grain cracks hard or thick sheet at the bend.", ["practice","xometry-bending"]),
      R("SHT-11", "must", "Keep critical features on one flat face; expect ±1° on bend angles and about ±0.38–0.76 mm across 2–3+ bends (t < 3.3 mm).", "Tolerances across bends accumulate; tight dimensions across folds are not achievable.", ["protolabs-sheet-metal","sendcutsend-bending"], { at: "Protolabs 'Tolerances (across bends)'", nocheck: "Tolerances across bends are on the drawing; the DFx engine does not read which features are critical." }),
      R("SHT-12", "must", "Choose self-clinching hardware harder than the sheet: S/SS for steel or aluminium ≤ HRB 80, SP for stainless ≤ HRB 90; hole and edge per the PEM datasheet.", "A clinch nut in a sheet as hard as itself does not flow-lock and spins or pushes out.", ["pem-clinch-nuts"], { at: "Catalog type descriptions", nocheck: "The hardware's sheet hardness and datasheet hole are not in the part model." }),
      R("SHT-13", "should", "Agree whether press-in hardware goes in before or after plating or powder coat; mask or chase holes and threads that get coated.", "Coating clogs threads and changes hole size, so hardware pulls out or screws bind.", ["protolabs-sm-7ways","sendcutsend-powder","practice"]),
    ] },
  ],
  review: [
    "One gauge, the same standard radius on all bends?",
    "Flange ≥ 4 × t, holes ≥ 2.5 t + R from bends, reliefs present?",
    "Nothing critical across bends; bend tolerances accepted?",
    "Self-clinching hardware suited to the sheet hardness, inserted before or after finish as required?",
    "Flat pattern and bend table agree with the shop's K-factor?",
  ],
  deliverables: [
    "3D model (STEP) and flat pattern DXF",
    "Bend table (angle, radius, direction)",
    "Drawing with the hardware (MPN) and finish",
  ],
  gaps: [
    "MP-43 tolerances across bends and MP-44 hardware: on the drawing or the datasheet, not in the part model.",
    "Minimum bend radius by alloy and temper: no primary table read (Aluminum Association data is paid); published values for 6061-T6 range ~1.5–6 t by source.",
    "PEM datasheets (hole size, minimum sheet, centreline-to-edge by size) blocked; only sheet-hardness limits read on the catalog page.",
    "The grain-direction rule is written from practice; no source opened.",
  ],
};
