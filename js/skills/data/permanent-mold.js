/* DynamiteOrbit.ai — skill « permanent-mold » : Gravity permanent mold casting.
   Industry best practice gathered on 2026-12-06 from the sources below, each with how it was read (the words of core/methods.js) ;
   rules paraphrased, never copied ; numbers with where they come from (inches converted to mm). One rule per line ; edit here. House rules
   belong to the projects (project.skills), not here.
   JP, 6 décembre 2026, par menu : « LPDC et gravité séparés », « L'essentiel + vérifications » — each MUST held by a check of the tool
   (analysis/dfx_rules_casting.js, CST-) or saying why it cannot be (nocheck). */
const S = (id, title, by, url, date, how, note) => ({ id, title, by, url, date, how, note });
const R = (id, level, text, why, src, x = {}) => ({ id, level, text, why, src, ...x });
export default {
  when: "When the AI designs, changes or reviews an aluminium part cast by gravity in a permanent metal mold (static or tilt pour, semi-permanent with sand cores): walls, draft by depth, fillets, cored holes, gating and risers, coatings, tolerances, machining stock and what the foundry needs.",
  sources: [
    S("practice", "Common industry practice (rule of thumb)", "—", "", "", "usual", "Written from general practice; the foundry's DFM prevails."),
    S("bpi-2024-guide", "2024 Design Guide for Aluminum Permanent Mold Casting", "Batesville Products Inc. (foundry)", "https://batesvilleproducts.com/wp-content/uploads/2024/01/Design-Guide-for-permanent-mold-aluminum-casting.pdf", "2024", "read", "Wall (p. 2), fillets and ribs (p. 3), draft by length of draw (p. 4), cored holes (p. 5), ejector pins and parting line (p. 6), tolerances (pp. 7–8), machine stock and finish (p. 9), logos (p. 10). One foundry's values; its older web page differs on a few."),
    S("bpi-howto", "How to design for permanent mold", "Batesville Products Inc.", "https://batesvilleproducts.com/resource/how-to-design-for-permanent-mold/", "older, undated", "read", "Older draft and cored-hole tables, inside and outside separately; differs from the 2024 guide (the 2024 values are used)."),
    S("mc-primer", "A Primer on Permanent Mold Casting", "Modern Casting (American Foundry Society)", "https://www.moderncasting.com/node/6", "undated", "read", "Draft ranges, cored holes ≥ 0.25 in, machining allowance 0.8–1.6 mm to 250 mm, tilt pour, cores, alloys, heavy flanges and hot tears."),
    S("mc-coatings", "Warm Up to the Best Practices of Mold Coatings", "Modern Casting (K. Phelan)", "https://www.moderncasting.com/node/2226", "7 Nov 2022", "read", "Mold preheat, coating remedies for misruns and shrinkage."),
    S("osti-gating", "Gating of Permanent Molds for Aluminum Castings, final report", "Schwam, Wallace, Engle, Chang — Case Western Reserve University for the US DOE", "https://www.osti.gov/servlets/purl/840927", "Jan 2004", "read", "Gating ratio 1:2:5 (§1.2.2), ingate velocity over 20 in/s critical (§3.4), filters in bottom-fed systems, rough insulating coatings feed further (§3.5)."),
    S("md-gupta", "A better way to cast aluminum", "A. Gupta (Gupta Permold), Machine Design", "https://www.machinedesign.com/materials/metals/article/21831766/a-better-way-to-cast-aluminum", "25 Oct 2001", "read", "About 2° draft for most parts, risers and sprues solidify last, alloys 319, 356, A356, 413, 535."),
    S("ol-gravity", "Gravity die casting", "The Open University, OpenLearn (Manupedia)", "https://www.open.edu/openlearn/science-maths-technology/engineering-technology/gravity-die-casting", "1 Nov 2017", "read", "Risers 75–200 mm head, coatings and chills control solidification, Ra 1.6–3.2 µm, tolerance ±0.1–0.2 mm. The page warns it may be out of date."),
  ],
  sections: [
    { id: "geometry", title: "Walls, fillets and ribs", rules: [
      R("PMC-01", "must", "Keep walls at 4.6 mm (0.180 in) or more, in the alloy's range, and avoid isolated thin or thick sections.", "A thinner wall misruns in a metal mold; an isolated section shrinks.", ["bpi-2024-guide"], { at: "p. 2 'Wall thickness'", check: "CST-01" }),
      R("PMC-02", "must", "Never put a heavy flange or boss next to a thin wall without a gradual transition; leave no mass over about 2 × the wall — use ribs and gussets instead.", "Uneven freezing tears the casting hot at the junction and leaves shrinkage in the mass.", ["mc-primer", "md-gupta"], { at: "Primer 'Wall thickness'", check: "CST-07" }),
      R("PMC-03", "must", "Fillet every corner at 0.76 mm (0.030 in) or more, and at ≥ 0.5 × the wall inside; make a sharp 90° edge by machining.", "Sharp corners crack and tear the casting and the mold.", ["bpi-2024-guide", "practice"], { at: "p. 3 'Fillets & radii'", check: "CST-03" }),
      R("PMC-04", "should", "Make ribs thinner than the walls they stiffen but thick enough to fill, in an odd number and offset; let them help feed bosses.", "A rib as thick as its wall is a hot junction; a rib too thin does not fill.", ["bpi-2024-guide"], { at: "p. 3 'Ribs'" }),
    ] },
    { id: "draft", title: "Draft, cores and holes", rules: [
      R("PMC-05", "must", "Draft by depth of draw: up to 3.2 mm 10°, to 12.7 mm 7°, to 25.4 mm 5°, to 127 mm 3°, to 305 mm 2°, away from the parting line, more on holes and windows.", "A shallow feature in a metal mold needs a steep angle to release; holes and windows grip the most.", ["bpi-2024-guide", "mc-primer"], { at: "p. 4 'Draft' table; p. 5", check: "CST-02" }),
      R("PMC-06", "must", "Core holes with metal cores only within the table (Ø6.35 to 6.35 mm deep at 10°, Ø12.7 to 25.4 mm at 7°, Ø25.4 to 50.8 mm at 5°), nothing under Ø6.35; a hole without draft or deeper needs a sand core or drilling.", "A metal core must be pulled: too deep or too small and it seizes or breaks.", ["bpi-2024-guide", "mc-primer"], { at: "p. 5 'Cored holes'; Primer 'Cored holes'", nocheck: "CST-06 holds the HPDC core-pin limits only; the permanent-mold table is not coded yet (work list)." }),
      R("PMC-07", "should", "Open side features to the parting line, or use a sand core (semi-permanent mold) or a slide; each adds cost and tolerance.", "A metal mold opens in one direction; a side feature needs a moving or expendable core.", ["bpi-2024-guide", "mc-primer"], { at: "p. 8 'Linear tolerance: cores'", check: "CST-08" }),
      R("PMC-08", "must", "Give a boss around a tapped hole an outside diameter ≥ 2 × the hole, fed by a rib.", "A thin ring splits at tightening.", ["practice", "bpi-2024-guide"], { check: "CST-04" }),
    ] },
    { id: "pouring", title: "Gating, risers and coatings", rules: [
      R("PMC-09", "must", "Lay out the casting so risers and sprue freeze last: heavy sections next to risers, walls thickening toward them, and the gate feeding without turbulence (ingate under about 0.5 m/s, sprue : runner : ingate about 1:2:5).", "A fast or turbulent ingate traps oxide films; a section cut off from its riser shrinks.", ["md-gupta", "osti-gating", "ol-gravity"], { at: "OSTI §1.2.2, §3.4", nocheck: "The tool does not model gating nor solidification; the foundry's methoding or a simulation judges it." }),
      R("PMC-10", "tip", "Expect the foundry to tune solidification with die coatings and cooling: a rougher, more insulating coat against misruns, a thinner one against internal shrinkage.", "Coatings set how long thin sections stay liquid and where the casting freezes last.", ["mc-coatings", "osti-gating"], { at: "OSTI §3.5" }),
    ] },
    { id: "tolerances", title: "Tolerances, machining and finish", rules: [
      R("PMC-11", "should", "Use the foundry's tolerances: one side of the mold about ±0.38 mm for the first 25 mm plus 0.076 mm per extra 25 mm, more across the parting line or a core; put critical features on one side of the parting line.", "Across the parting line or a sand core the mold adds its own shift.", ["bpi-2024-guide"], { at: "pp. 6–8" }),
      R("PMC-12", "must", "Add machine stock per machined surface by the largest dimension (to 152 mm: 1.14 mm; to 305 mm: 1.52 mm; to 457 mm: 1.91 mm; to 610 mm: 2.29 mm), machining from one fixture.", "Too little stock leaves cast skin on a seat; too much opens porosity.", ["bpi-2024-guide", "mc-primer"], { at: "p. 9 'Machine stock'", check: "CST-05" }),
      R("PMC-13", "should", "Expect an as-cast finish of about Ra 1.6–3.2 µm, raise logos rather than sink them, and allow ejector-pin marks (polished out on a class A face, said on the print).", "A sunken logo costs tooling and wears the mold; unmarked pin marks are found at inspection.", ["ol-gravity", "bpi-2024-guide"], { at: "OpenLearn 'Design'; BPI pp. 6, 10" }),
      R("PMC-14", "should", "Choose an alloy that suits the mold (319, 356, A356, 413, 535 — A356 for heat-treated strength) and state its temper.", "Alloys with a long freezing range hot-tear in a rigid metal mold.", ["md-gupta", "mc-primer"]),
    ] },
    { id: "package", title: "What the foundry needs", rules: [
      R("PMC-15", "must", "Give the foundry the 3D model with the parting line and the cosmetic faces, the alloy and temper, the annual volume, the machined faces and datums, the cored features (metal or sand), and answer its DFM and methoding review.", "Gating, risers and cores are the foundry's design; a part drawn without them forces late changes to the mold.", ["practice", "bpi-2024-guide"], { nocheck: "A judgement on the package, made by the reviewer and the foundry." }),
    ] },
  ],
  review: [
    "Walls ≥ 4.6 mm, no heavy section next to a thin wall?",
    "Fillets ≥ 0.76 mm and ≥ 0.5 × wall; ribs thinner than the walls?",
    "Draft by depth of draw (10° to 2°), more on holes and windows?",
    "Cored holes within the metal-core table, or sand cores / drilling?",
    "Risers and sprue freezing last, gate without turbulence?",
    "Machine stock per surface by size; critical features on one side of the parting line?",
    "Has the foundry's DFM and methoding review been answered?",
  ],
  deliverables: [
    "3D model (STEP) at finished size, with the parting line and cosmetic faces",
    "Casting drawing: alloy and temper, machine stock, tolerances, cored features, finish",
    "Foundry DFM and methoding review answered (gating, risers, cores, coatings)",
  ],
  gaps: [
    "PMC-06 the metal-core table is not coded: CST-06 holds only the HPDC core-pin limits.",
    "PMC-09 gating and solidification: the tool models neither.",
    "PMC-15 the foundry's package: a judgement of the reviewer and the foundry.",
    "The numbers are one foundry's (Batesville, 2024); its older web page differs on draft, per-inch tolerance and machine stock.",
    "The Aluminum Association and ASTM B108 tolerance standards were not read.",
    "CST-02 asks at least 2° outside and 3° inside; the depth table of PMC-05 asks more on shallow features and is not coded.",
  ],
};
