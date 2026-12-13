/* DynamiteOrbit.ai — skill « injection-molding » : Plastic injection molding.
   Industry best practice gathered on 2026-12-06 from the sources below, each with how it was read (the words of core/methods.js) ;
   rules paraphrased, never copied ; numbers with where they come from. One rule per line ; edit here. House rules belong to the projects (project.skills), not here.
   JP, 6 décembre 2026, par menu : « L'essentiel + vérifications » — the MUST and the numbers that count ; each MUST held by a check of the tool
   (analysis/dfx_rules_plastic.js, MLD-) or saying why it cannot be (nocheck). Rules MP-54 to MP-66 of mech-parts live here now (catalog.js RULE_MOVES). */
const S = (id, title, by, url, date, how, note) => ({ id, title, by, url, date, how, note });
const R = (id, level, text, why, src, x = {}) => ({ id, level, text, why, src, ...x });
export default {
  when: "When the AI designs, changes or reviews a plastic part made by injection molding: walls, draft, ribs, bosses, snap-fits, hinges, undercuts, gates, tolerances, inserts, the resin and what the molder needs.",
  sources: [
    S("practice", "Common industry practice (rule of thumb)", "—", "", "", "usual", "Written from general practice; the molder's DFM report prevails."),
    S("protolabs-im", "Injection Molding Design Guidelines", "Protolabs", "https://www.protolabs.com/services/injection-molding/plastic-injection-molding/design-guidelines/", "accessed 2026-12", "read", "Wall thickness table by resin, draft table, side-core limits, tolerances (±0.08 mm tool, ≥ ±0.002 mm/mm resin), size limits."),
    S("protolabs-wall", "Injection Molding Wall Thickness Guidelines", "Protolabs", "https://www.protolabs.com/resources/design-tips/improving-part-design-with-uniform-wall-thickness/", "accessed 2026-12", "read", "Wall chart by resin (in), adjacent walls 40–60 %, 1° of draft per inch of depth, ribs 40–60 %."),
    S("protolabs-dfm-v1", "Design for Mouldability, Volume 1", "Protolabs UK", "https://www.protolabs.com/en-gb/resources/guides-and-trend-reports/designing-for-mouldability-volume-1/", "accessed 2026-12", "read", "Draft ≥ 1°, 3° light texture, 5° medium; ribs ≤ 60 %; sliding shutoffs 3°; side actions on the parting line; text 0.020 in. Its mm wall table looks misprinted: not used."),
    S("protolabs-boss", "Plastic Boss Design on Molded Parts (design tip)", "Protolabs", "https://www.protolabs.com/resources/design-tips/plastic-boss-design-on-molded-parts/", "accessed 2026-12", "read", "Boss wall 40–60 % of the base wall, draft 0.5–3°, gussets and ribs to walls, coring."),
    S("protolabs-defects", "Cosmetic Defects in Injection Molding and How to Avoid Them", "Protolabs", "https://www.protolabs.com/resources/design-tips/injection-molding-defects-and-how-to-avoid-them/", "accessed 2026-12", "read", "Sink, warp, knit lines, drag marks; flow thick to thin; gate on a non-cosmetic area."),
    S("protolabs-knit", "Knit Lines and How to Avoid Them", "Protolabs", "https://www.protolabs.com/resources/design-tips/knit-lines-and-how-to-avoid-them/", "accessed 2026-12", "read", "Knit lines at holes, cored features and between gates; no numbers."),
    S("protolabs-tol", "Understanding Injection Molding Tolerances", "Protolabs", "https://www.protolabs.com/resources/blog/understanding-injection-molding-tolerances/", "7 Feb 2023", "read", "±0.003 in machining, ≥ ±0.002 in/in resin, shrink ABS 0.003 in/in and PP 0.018 in/in, up to five CTQ features."),
    S("protolabs-gates", "3 Gate Considerations to Improve Mouldability", "Protolabs UK", "https://www.protolabs.com/en-gb/resources/design-tips/gate-considerations-to-improve-mouldability/", "accessed 2026-12", "read", "Tab, hot-tip and pin/tunnel gates: side, vestige size, glass-fill limits."),
    S("protolabs-undercut", "6 Ways to Achieve Undercut Success in Molded Parts", "Protolabs", "https://www.protolabs.com/resources/design-tips/6-ways-to-achieve-undercut-success-in-molded-parts/", "accessed 2026-12", "read", "Side-action size and travel limits of that molder, telescoping shutoffs ≥ 3°, hand-loaded inserts."),
    S("protolabs-hinge", "Living Hinge Basics for Injection Molding", "Protolabs", "https://www.protolabs.com/resources/blog/living-hinge-basics-for-injection-molding/", "24 Jul 2017", "read", "Hinge 0.012 in thick, PP and PE; a gate on both sides puts a knit line in the hinge."),
    S("xometry-ribs", "Plastic Ribs for Injection Molding Design", "Xometry", "https://www.xometry.com/resources/injection-molding/plastic-ribs-for-injection-molding-design/", "accessed 2026-12", "read", "Rib ≤ 60 % of wall (40 % glossy), height ≤ 3 × rib thickness, spacing 2.5–3 × wall, draft 0.5–1.5°, transitions over 3 × step."),
    S("bayer-snapfit", "Snap-Fit Joints for Plastics – A Design Guide", "Bayer Polymers Division (copy hosted by MIT Fab Lab class page)", "https://fab.cba.mit.edu/classes/S62.12/people/vernelle.noel/Plastic_Snap_fit_design.pdf", "undated copy", "read", "Cantilever equations (Table 1), permissible short-term strain (Table 2, p. 12), 60 % for repeated use, tapered arm, root radius ≥ 0.015 in (p. 8)."),
    S("dupont-gdp", "General Design Principles for DuPont Engineering Polymers, Module I", "DuPont (copy hosted by Stellenbosch University)", "https://academic.sun.ac.za/mad/catalogs/dfmguidelines/dupontgeneraldesignprinciples.pdf", "2000", "read", "Ch. 3: uniform walls, gate at the heavier section, Table 3.01 draft, fillets R = ½ t, bosses 2–3 × hole, blind hole ≤ 2 × pin, stripped undercuts, molded-in inserts; Table 9.04 snap-fit strain."),
    S("fictiv-ebook", "Injection Molding Design Guide (ebook)", "Fictiv", "https://www.fictiv.com/wp-content/uploads/2021/07/IM-Design-Guide-ebook.pdf", "2021", "read", "Wall table p. 7, radii p. 12, draft and texture p. 14, ribs p. 17, bosses p. 18, gates p. 25, ejector pins p. 26, DFM review p. 29."),
    S("fathom", "Design Guidelines for Injection Molding", "Fathom", "https://fathommfg.com/app/uploads/2025/12/Design-Guidelines-for-Injection-Molding.pdf", "Rev 1, 2025", "read", "Thickness transitions p. 3, ribs p. 5, bosses pp. 5–6 (OD 2.0–2.4 × screw, away from side walls), draft and texture p. 7."),
    S("spirol-inserts", "How to Design the Proper Hole for Heat/Ultrasonic Inserts", "SPIROL", "https://www.spirol.com/resources/white-papers/how-to-design-the-proper-hole-for-heat-ultrasonic-inserts/", "accessed 2026-12", "read", "Boss 2–3 × insert Ø, hole depth ≥ insert length + 2 pitches, hole enlarged with filler."),
    S("rjc-shrink", "Shrinkage Rates for Common Plastics", "RJC Mold", "https://rjcmold.com/wp-content/uploads/Shrinkage-Rates-for-Common-Plastics.pdf", "accessed 2026-12", "read", "One table of mold shrinkage ranges by resin (%)."),
    S("ul94", "UL 94 Tests for Flammability of Plastic Materials for Parts in Devices and Appliances", "UL", "", "", "unread", "Cited by designation; the rating holds at the thickness it was tested at, per the resin's yellow card."),
  ],
  sections: [
    { id: "walls", title: "Walls and corners", rules: [
      R("IM-01", "must", "Keep the nominal wall inside the resin's range (e.g. ABS 1.14–3.56 mm, PC 1.02–3.81 mm, PA 0.76–2.92 mm, POM 0.76–3.05 mm), usually 2–3 mm for a housing.", "Too thin short-shots; too thick sinks, voids and lengthens the cycle.", ["protolabs-wall", "fictiv-ebook", "protolabs-im"], { at: "Protolabs wall chart; Fictiv p. 7", check: "MLD-01" }),
      R("IM-02", "must", "Keep walls uniform: adjacent walls no thinner than 40–60 % of each other, the whole part within 1.5:1, and taper any change over about 3 × the step.", "Thick spots cool last: sink on the A-surface, voids inside, warp.", ["protolabs-wall", "protolabs-defects", "dupont-gdp", "xometry-ribs"], { at: "Protolabs 'basics'; DuPont p. 11", check: "MLD-08" }),
      R("IM-03", "must", "Radius every inside corner at ≥ 0.5 × the wall (never under 0.5 mm) and make the outside radius = inside radius + wall.", "A sharp inside corner concentrates stress and cracks; unequal radii make a thick corner that sinks.", ["dupont-gdp", "fictiv-ebook"], { at: "DuPont p. 12 'Fillets and radii'; Fictiv p. 12", check: "MLD-04" }),
    ] },
    { id: "draft", title: "Draft and texture", rules: [
      R("IM-04", "must", "Draft every face parallel to the pull: ≥ 0.5° minimum, 1–2° by default, about 1° per 25 mm of depth, ≥ 3° at shut-offs.", "An undrafted face drags, scuffs and sticks on ejection.", ["protolabs-wall", "protolabs-dfm-v1", "protolabs-defects", "protolabs-im"], { at: "Protolabs wall page 'draft'; DfM v1 'Draft'", check: "MLD-02" }),
      R("IM-05", "should", "Add draft for texture: 3° for a light texture, 5° or more for a medium or heavy one, or about 1–1.5° more per 0.025 mm of texture depth.", "Texture is an undercut at grain scale: without the extra draft the face is scraped on ejection.", ["protolabs-dfm-v1", "fictiv-ebook", "fathom", "dupont-gdp"], { at: "Fictiv p. 14; Fathom p. 7; DuPont Table 3.01" }),
      R("IM-06", "should", "Draft holes and cores toward the ejector half so the part stays on the core.", "A part that stays in the cavity half cannot be ejected.", ["fictiv-ebook"], { at: "p. 14 'Mold construction'" }),
    ] },
    { id: "features", title: "Ribs, bosses, holes, snap-fits and hinges", rules: [
      R("IM-07", "should", "Make ribs 40–60 % of the wall they stand on, no taller than about 3 × their thickness, ≥ 2.5 × wall apart, with ≥ 0.5° draft per side and a base fillet of 0.25–0.5 × wall.", "A thick rib sinks on the visible face; a tall thin rib short-shots and sticks.", ["protolabs-wall", "protolabs-dfm-v1", "xometry-ribs", "fictiv-ebook"], { at: "Fictiv p. 17" }),
      R("IM-08", "must", "Give a screw boss an outside diameter of 2–3 × its hole (2.0–2.4 × the screw or insert Ø).", "A thin boss splits when the screw or insert goes in.", ["dupont-gdp", "fathom", "spirol-inserts"], { at: "DuPont p. 13; Fathom pp. 5–6", check: "MLD-03" }),
      R("IM-09", "should", "Core the boss so its wall is 40–60 % of the base wall, tie it to walls with ribs or gussets rather than merging it into a side wall, and draft it 0.5–3°.", "A solid or wall-merged boss is a thick spot that sinks and voids.", ["protolabs-boss", "fathom", "fictiv-ebook"], { at: "Protolabs boss tip; Fathom pp. 5–6", check: "MLD-12" }),
      R("IM-10", "must", "Keep a core pin short: a blind hole ≤ 2–3 × its Ø, a through hole ≤ 6 × Ø (two pins meeting), otherwise drill afterwards.", "A long thin pin bends under injection pressure and breaks.", ["dupont-gdp", "practice"], { at: "DuPont p. 13 (blind ≤ 2 × pin); the tool flags beyond 3 × and 6 × Ø", check: "MLD-10" }),
      R("IM-11", "must", "Keep snap-fit strain within the resin's permissible short-term strain (e.g. PC 4 %, PC/ABS 2.5 %, PC with 20 % glass 2.0 %), and use 60 % of it for a snap that is opened again.", "An over-strained arm whitens, sets or cracks at its root on the first snap.", ["bayer-snapfit", "dupont-gdp"], { at: "Bayer Table 2 (p. 12); DuPont Table 9.04", check: "MLD-11", ai: "ε = 1.5·t·y/L² for a constant cantilever; taper the arm to half its thickness for > 60 % more deflection; root radius ≥ 0.4 mm." }),
      R("IM-12", "should", "Make a living hinge only in PP or PE, about 0.3 mm thick, gated from one side so no knit line crosses it.", "Other resins crack after a few flexes; a knit line across the hinge splits it.", ["protolabs-hinge"], { at: "'Living hinge basics' (0.012 in)" }),
      R("IM-13", "should", "Size a heat-set or ultrasonic insert hole to the insert maker's table: boss 2–3 × the insert Ø, hole depth ≥ insert length + 2 thread pitches.", "A short or tight hole leaves the insert proud or bursts the boss.", ["spirol-inserts"]),
    ] },
    { id: "undercuts", title: "Undercuts, side actions and the parting line", rules: [
      R("IM-14", "must", "Avoid undercuts; when one is needed, open it to the parting line, use a pass-through core with ≥ 3° shut-off draft, or a side action placed on the parting line and perpendicular to the opening.", "Each side action or lifter adds tool cost, cycle time and maintenance; one off the parting line may not be buildable.", ["protolabs-dfm-v1", "protolabs-undercut", "protolabs-im"], { at: "DfM v1; '6 ways' (shutoffs ≥ 3°)", check: "MLD-07" }),
      R("IM-15", "should", "Keep a stripped (bumped-off) undercut small: under about 5 % of the diameter in acetal, 6–10 % in nylon, 1–2 % in glass-filled resins, bevelled.", "A deeper bump tears the part or the tool when stripped.", ["dupont-gdp"], { at: "pp. 15–17 'Undercuts'" }),
    ] },
    { id: "gating", title: "Gates, flow, knit lines and cosmetics", rules: [
      R("IM-16", "must", "Gate into the thickest section so the flow goes thick to thin, away from A-surfaces and load-bearing features; choose the gate type for its vestige (tab on the parting line, hot tip on the A-side, tunnel on the B-side).", "A gate in a thin section starves the thick one (sink, voids); a vestige on a cosmetic face is a rejection.", ["dupont-gdp", "protolabs-defects", "protolabs-gates"], { at: "DuPont p. 11; Protolabs gate tip", nocheck: "The tool does not place gates nor read the flow path; the molder's mold-flow study judges it." }),
      R("IM-17", "must", "Keep the flow length within about 150 × the wall from a gate; add gates or thicken the wall otherwise.", "Beyond that the melt front freezes before the far end fills (short shot).", ["practice"], { check: "MLD-06" }),
      R("IM-18", "should", "Place holes and gates so knit lines fall away from loaded or visible areas; expect weak knit lines in glass-filled resins and visible ones in ABS.", "A knit line is a weak, sometimes visible seam where two flow fronts meet.", ["protolabs-knit", "protolabs-defects"]),
      R("IM-19", "should", "Mark the A-surfaces and where gate vestige, parting line and ejector-pin marks are allowed; put ejector pins on strong, flat, hidden areas.", "Marks on a cosmetic face, or pins on a thin or sloped wall, are found only at the first shots.", ["fictiv-ebook", "dupont-gdp", "practice"], { at: "Fictiv p. 26; DuPont ch. 2" }),
      R("IM-20", "tip", "Raise molded text on faces parallel to the parting plane, strokes ≥ 0.5 mm wide and 0.25–0.4 mm high.", "Raised text on the part is cut into the tool, cheap to make; text on a drafted side drags.", ["protolabs-dfm-v1", "practice"], { at: "'Text' (0.020 in feature, 0.010–0.015 in depth)" }),
    ] },
    { id: "tolerances", title: "Shrinkage, warp and tolerances", rules: [
      R("IM-21", "must", "Tolerance from the resin, not from the machining: allow at least ±0.05 mm per 25 mm (±0.002 mm/mm) plus about ±0.08 mm for the tool, and call no more than a few critical dimensions (up to five), in one tool half.", "Shrink varies with resin, flow and section; tight tolerances everywhere mean tool rework and rejects.", ["protolabs-tol", "protolabs-im"], { at: "'Understanding tolerances'", nocheck: "Tolerances live on the drawing, not in the part model the DFx engine reads." }),
      R("IM-22", "should", "Expect the shrink of the resin family (ABS 0.5–0.7 %, PC 0.8 %, PP 1.0–2.5 %, POM 1.9–2.3 %, PA66-GF 0.5–1.5 %) and warp from fibre orientation in filled resins; stiffen large flat areas with ribs or a dome.", "A semi-crystalline or fibre-filled part shrinks unevenly and bows.", ["rjc-shrink", "protolabs-defects"]),
    ] },
    { id: "material", title: "Resin and flame class", rules: [
      R("IM-23", "should", "Choose the resin family for the function (PC or PC/ABS for impact housings, PA-GF for stiffness, POM for sliding, PP for living hinges) and state its grade, colour and UL94 class.", "A resin chosen by habit fails impact, creep, chemical or flame requirements.", ["practice"]),
      R("IM-24", "must", "Claim a UL94 flame class only at walls ≥ the thickness the grade was rated at.", "A V-0 rating at 1.5 mm does not hold on a 1.0 mm wall; certification fails.", ["ul94", "practice"], { check: "MLD-05" }),
    ] },
    { id: "package", title: "What the molder needs", rules: [
      R("IM-25", "must", "Give the molder the 3D model at nominal, the resin grade, the annual volume, the A-surfaces and the allowed zones for gates, knit lines, parting line and ejector marks, the critical dimensions, and get their DFM report answered before cutting steel.", "Each item missing is a guess by the toolmaker, paid for in tool changes.", ["dupont-gdp", "fictiv-ebook", "practice"], { at: "DuPont ch. 2 checklist; Fictiv p. 29", nocheck: "A judgement on the package, made by the reviewer and the molder." }),
    ] },
  ],
  review: [
    "Is the wall in the resin's range and uniform (≤ 1.5:1, tapered changes)?",
    "Is every face drafted (≥ 0.5°, 1–2° by default), with more for texture and shut-offs?",
    "Are inside radii ≥ 0.5 × wall and outside = inside + wall?",
    "Ribs 40–60 % of the wall, bosses cored and tied by ribs, OD 2–3 × hole?",
    "Core pins short; undercuts avoided or on the parting line?",
    "Snap-fit strain checked against the resin, 60 % for repeated use?",
    "Gate in the thick section, vestige and knit lines off the A-surface and the load paths?",
    "Flow length ≤ 150 × wall; UL94 class valid at the thinnest wall?",
    "Tolerances from the resin and few critical dimensions; shrink and warp expected?",
    "Does the molder have the package and has their DFM report been answered?",
  ],
  deliverables: [
    "3D model (STEP) at nominal, drafted, with the pull direction and parting line",
    "Resin grade, colour, UL94 class and annual volume",
    "Drawing: A-surfaces, allowed gate / knit-line / ejector zones, texture, critical dimensions",
    "Molder's DFM report (and mold-flow when asked) with each item answered",
    "Snap-fit and boss calculations where they apply",
  ],
  gaps: [
    "IM-16 gate location: the tool does not place gates nor read the flow path; the molder's mold-flow study judges it.",
    "IM-21 tolerances: on the drawing, not in the part model the DFx engine reads.",
    "IM-25 the molder's package: a judgement of the reviewer and the molder.",
    "Ribs are not a separate feature of the part model: IM-07 is not checked (MLD-08 sees a rib thicker than the wall as a thick spot).",
    "Lifter angles and travel, overmolding, heat staking: no public number read.",
    "Snap-fit strain read for PC, PC/ABS, POM, PA, PBT-GF and PET-GF only; ABS and PP not found in a read source.",
    "The covestro and SABIC part design guides could not be opened; the Protolabs mm wall table looked misprinted and was not used.",
    "UL 94 itself was not read.",
  ],
};
