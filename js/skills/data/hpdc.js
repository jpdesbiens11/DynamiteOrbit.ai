/* DynamiteOrbit.ai — skill « hpdc » : High pressure die casting (HPDC).
   Industry best practice gathered on 2026-12-06 from the sources below, each with how it was read (the words of core/methods.js) ;
   rules paraphrased, never copied ; numbers with where they come from. One rule per line ; edit here. House rules belong to the projects (project.skills), not here.
   JP, 6 décembre 2026, par menu : « L'essentiel + vérifications » — the MUST and the numbers that count ; each MUST held by a check of the tool
   (analysis/dfx_rules_casting.js, CST-) or saying why it cannot be (nocheck). Rules MP-67 to MP-75 of mech-parts live here now (catalog.js RULE_MOVES). */
const S = (id, title, by, url, date, how, note) => ({ id, title, by, url, date, how, note });
const R = (id, level, text, why, src, x = {}) => ({ id, level, text, why, src, ...x });
export default {
  when: "When the AI designs, changes or reviews a part made by high pressure die casting in aluminium, zinc or magnesium: walls, draft, fillets, ribs, bosses and cored holes, porosity and machining stock, parting line and ejector marks, tolerances, heat treatment and what the die caster needs.",
  sources: [
    S("practice", "Common industry practice (rule of thumb)", "—", "", "", "usual", "Written from general practice; the die caster's DFM review prevails."),
    S("nadca-4a-2021", "NADCA Product Specification Standards for Die Castings, Section 4A Tolerancing", "North American Die Casting Association", "https://industry.plantautomation-technology.com/suppliers/a-b-die-casting-company/catalog/1780046535-Section-04a-Tolerancing.pdf", "2021", "read", "Copy hosted in a die caster's catalog. S-4A-1 linear, S-4A-2 parting line, S-4A-6 shift, S-4A-8 flatness, 4A-21 draft, 4A-25/26 cored holes, S-4A-9 tapped holes, 4A-34 machining stock, 4A-36/37 large castings."),
    S("nadca-6-2021", "NADCA Product Specification Standards for Die Castings, Section 6 Additional Specification Guidelines", "North American Die Casting Association", "https://industry.plantautomation-technology.com/suppliers/a-b-die-casting-company/catalog/1780046677-Section-06-Additional-Specification-Guidelines.pdf", "2021", "read", "G-6-1 pressure tightness, G-6-2 fillets, G-6-3 ribs and corners, G-6-4 ejector pins, G-6-6 finish classes, G-6-7 lettering."),
    S("nadca-3-2021", "NADCA Product Specification Standards for Die Castings, Section 3 Alloy Data", "North American Die Casting Association", "https://industry.plantautomation-technology.com/suppliers/a-b-die-casting-company/catalog/1780046493-Section-03-Alloy-Data.pdf", "2021", "read", "Only the notes on heat treatment (p. 3-9), structural alloys and impregnation (pp. 3-7, 3-8) were read."),
    S("cwm-diecast", "The CWM Die Casting Design and Specification Guide", "Chicago White Metal Casting", "https://www.globalspec.com/ChicagoWhiteMetalCasting/REF/CWMDieCastingDesignandSpecificationGuide.pdf", "2008", "read", "Parting line and cosmetic side (p. 6), dense skin and porosity (Fig. 3, p. 7), precision tolerances (Table 3b), trim allowances (Table 4)."),
    S("zinc-design-rules", "Design Rules (zinc die casting)", "International Zinc Association, Zinc Die Casting site", "https://diecasting.zinc.org/properties/en/design/eng_prop_d_design-rules/", "©2019", "read", "Zinc walls by flow distance and area, section ratio, draft, cored-hole depth, as-cast threads, fillets, ejector pins, lettering."),
    S("dynacast-faq", "Die casting design FAQ", "Dynacast", "https://www.dynacast.com/en-gb/resources/article/die-casting-design-faq", "©2024", "read", "Aluminium wall about 2 mm; die life zinc over a million shots, aluminium about 150,000."),
    S("hu-mg-course", "Magnesium in Metallurgy: Casting (short course slides)", "H. Hu, University of Windsor, hosted by TMS", "https://www.tms.org/Communities/FTAttachments/Mg%20Casting.pdf", "2006", "read", "Cold-chamber magnesium part design (slide 25): sections 1–4 mm, draft 2–5°."),
    S("doglione-t6", "Application of T6 Heat Treatment on the AlSi9Cu3(Fe) Casting Alloy and the Effect of Copper Content", "Doglione, Di Geronimo, Morano — American Journal of Applied Sciences 12(1)", "https://iris.polito.it/bitstream/11583/2938433/1/8.pdf", "2021", "read", "Conventional HPDC blisters in a full T6 solution; a short, cooler solution limits it (pp. 64–66)."),
  ],
  sections: [
    { id: "walls", title: "Walls, sections and corners", rules: [
      R("HPDC-01", "must", "Keep walls thin and in the alloy's range: aluminium about 2 mm typical (≈ 1.5–4.5 mm for A380-type alloys), magnesium 1–4 mm, zinc 0.5–2 mm by flow distance and area.", "A thick wall traps shrink porosity and lengthens the cycle; too thin does not fill.", ["dynacast-faq", "hu-mg-course", "zinc-design-rules", "nadca-4a-2021"], { at: "Dynacast FAQ; Hu slide 25; zinc 'Wall thickness'", check: "CST-01" }),
      R("HPDC-02", "must", "Keep walls uniform: within ±10 % of the typical wall around cored holes and metal savers, the range within 2 × the thinnest wall, no isolated mass thicker than 2 × the wall — core it out.", "A heavy section freezes last and holds the porosity exactly where it is drilled and tapped.", ["nadca-4a-2021", "nadca-6-2021", "zinc-design-rules"], { at: "4A-25 (±10 %); 4A-36 (2 ×); G-6-1", check: "CST-07" }),
      R("HPDC-03", "must", "Fillet every inside corner: equal walls R = 1 to 1.25 × the wall, walls of different thickness R = 2/3 of their sum, never under 0.5 mm on a small part (1.5 mm typical on a large one); external corners sharp only at the parting line.", "A sharp corner hinders flow, cracks the die steel and concentrates stress in the casting.", ["nadca-6-2021", "nadca-4a-2021", "zinc-design-rules"], { at: "G-6-2 (p. 6-4); 4A-36; G-6-3", check: "CST-03" }),
    ] },
    { id: "draft", title: "Draft", rules: [
      R("HPDC-04", "must", "Draft every wall in the die draw: 1–2° by default for aluminium and magnesium (inside walls and cores twice the outside, e.g. 2° inside and 1° outside for features ≥ 25 mm deep), about 0.5° outside and 1° inside for zinc.", "The alloy shrinks onto cores: without draft it drags, solders to the steel and damages the die.", ["nadca-4a-2021", "zinc-design-rules", "cwm-diecast"], { at: "4A-21 and 4A-22 'Draft requirements'; zinc 'Draft'", check: "CST-02" }),
    ] },
    { id: "features", title: "Ribs, bosses and cored holes", rules: [
      R("HPDC-05", "should", "Make a rib no taller than about the wall it stands on unless it is cored out underneath, and use ribs rather than mass to stiffen; give a boss whose height exceeds its diameter a rib, and leave ≥ 6.5 mm between bosses on a large casting.", "A tall solid rib or a lone boss is a hot spot; ribs feed and stiffen without mass.", ["nadca-6-2021", "nadca-4a-2021"], { at: "G-6-3 Figs. 1–2; 4A-36" }),
      R("HPDC-06", "must", "Give a boss around a tapped hole an outside diameter ≥ 2 × the hole.", "A thin ring around a thread splits when the screw is tightened.", ["practice"], { check: "CST-04" }),
      R("HPDC-07", "must", "Core holes parallel to the die draw, Ø ≥ 3 mm, blind depth within the NADCA table (aluminium: Ø3.2 → 7.9 mm, Ø6.35 → 25 mm, Ø12.7 → 51 mm); on a large casting Ø ≥ 6 mm and L/D ≤ 4 below Ø12.5.", "A slender core pin bends, overheats and breaks; a cored hole saves machining and porosity.", ["nadca-4a-2021"], { at: "4A-26 'Hole depths'; 4A-36. The tool flags under Ø3 and beyond 3 × Ø blind, 6 × Ø through", check: "CST-06" }),
      R("HPDC-08", "should", "Core a hole that will be tapped to the NADCA cored-hole size for its thread, tap it without removing the draft, and add a countersink at its mouth; cast a thread only in zinc (≥ M8, pitch ≥ 1).", "A cored then tapped hole keeps the dense skin; a cast aluminium thread does not come out of the die.", ["nadca-4a-2021", "zinc-design-rules"], { at: "S-4A-9 (p. 4A-28); zinc 'Threads'" }),
      R("HPDC-09", "should", "Open every feature you can toward the parting line; each side opening needs a slide (moving die component) that adds cost, wear and its own tolerance.", "A slide adds a moving-component tolerance and die maintenance.", ["nadca-4a-2021"], { at: "MDC pages 4A-11 and 4A-12", check: "CST-08" }),
    ] },
    { id: "porosity", title: "Porosity, machining and pressure tightness", rules: [
      R("HPDC-10", "must", "Machine only datums, bores, threads and sealing faces, with stock ≥ 0.25 mm and as little as possible (≤ 1.5 mm on a large casting), so the cut stays in the dense skin.", "Deep cuts open the porosity of the core of the wall on seal faces and threads.", ["nadca-4a-2021", "cwm-diecast"], { at: "S/P-4A-13 (p. 4A-34); 4A-37; CWM Fig. 3", check: "CST-05" }),
      R("HPDC-11", "must", "Mark the zones where porosity is not acceptable (seal faces, tapped holes, pressure walls) and, for a pressure-tight part, core rather than machine, avoid machining both sides of one wall, and specify vacuum assist or impregnation and the leak test.", "Zero porosity does not exist in HPDC; an unmarked critical zone is found leaking at the test.", ["nadca-6-2021", "cwm-diecast", "nadca-3-2021"], { at: "G-6-1 (p. 6-3); NADCA 3 p. 3-8", nocheck: "Porosity zones and the leak test are on the drawing; the part model does not carry them." }),
    ] },
    { id: "tolerances", title: "Parting line, datums and tolerances", rules: [
      R("HPDC-12", "must", "Put the datums and the features machined from them in the same die half as far as possible, and show both the as-cast and the machined dimension.", "A datum across the parting line adds the parting-line tolerance and the die shift to every machined feature.", ["nadca-4a-2021", "cwm-diecast"], { at: "4A-19; 4A-34", nocheck: "Datums are on the drawing; the DFx engine does not read the datum scheme." }),
      R("HPDC-13", "should", "Use NADCA standard tolerances by default (aluminium, zinc, magnesium: ±0.25 mm up to 25 mm, plus ±0.025 mm per extra 25 mm, in one die half), add the parting-line allowance across it (aluminium +0.14 mm up to 65 cm² projected), and ask precision values only where needed.", "Precision tolerances everywhere raise die cost and shorten die life.", ["nadca-4a-2021"], { at: "Tables S-4A-1 and S-4A-2" }),
      R("HPDC-14", "should", "Allow standard flatness of 0.20 mm up to 75 mm plus 0.08 mm per extra 25 mm, keep standard draft on walls under a flat face and no large boss beneath it.", "A large flat face distorts on ejection and cooling.", ["nadca-4a-2021"], { at: "S-4A-8 (p. 4A-23)" }),
      R("HPDC-15", "should", "Keep the cosmetic face in the cover half, ejector pins and cast lettering in the ejector half, pins on ribs, bosses or near walls, and allow their marks (±0.38 mm, raised preferred) and parting-line flash (≤ 0.38 mm after trim).", "Ejector and trim marks on a cosmetic or functional face are rejected at inspection.", ["cwm-diecast", "nadca-6-2021"], { at: "CWM p. 6 and Table 4; G-6-4" }),
      R("HPDC-16", "tip", "Raise cast lettering, strokes ≥ 0.25 mm wide, no taller than wide, flanks drafted > 10°.", "Fine or sunken lettering does not fill and wears the die.", ["nadca-6-2021"], { at: "G-6-7 (p. 6-10)" }),
    ] },
    { id: "material", title: "Alloy and heat treatment", rules: [
      R("HPDC-17", "must", "Do not ask for a full T6 on a conventional HPDC part: specify as-cast, T5 or a stabilising treatment, or a vacuum or structural process and alloy when T6 strength is needed.", "Gas trapped in the casting expands in the solution treatment and blisters or distorts the part.", ["nadca-3-2021", "doglione-t6"], { at: "NADCA 3 p. 3-9; Doglione pp. 64–65", nocheck: "The heat treatment is a note of the drawing; the DFx engine does not read it." }),
      R("HPDC-18", "should", "Choose the alloy for the job: A380-type aluminium for general housings, zinc for small precise parts and cast threads, magnesium for the lightest thin walls; state the alloy and temper.", "Each alloy fills, wears the die and corrodes differently; die life is about 150 000 shots in aluminium and over a million in zinc.", ["dynacast-faq", "practice"]),
    ] },
    { id: "package", title: "What the die caster needs", rules: [
      R("HPDC-19", "must", "Give the die caster the 3D model with the die draw and the cosmetic side, the alloy, the annual volume, the porosity-critical zones, the as-cast and machined dimensions with their datums, and answer their DFM review (gating, overflows, vents, slides) before the die is cut.", "Gates, overflows and vents are the die caster's design; a part drawn without them forces late changes to the die.", ["cwm-diecast", "practice"], { nocheck: "A judgement on the package, made by the reviewer and the die caster." }),
    ] },
  ],
  review: [
    "Walls in the alloy's range and uniform, no isolated mass over 2 × the wall?",
    "Draft 1–2° (aluminium, magnesium), inside twice outside; zinc 0.5° / 1°?",
    "Fillets R = 1–1.25 × wall, sharp edges only at the parting line?",
    "Cored holes parallel to the draw, Ø ≥ 3 mm, depth within the NADCA table?",
    "Machining stock ≥ 0.25 mm and minimal; porosity-critical zones marked?",
    "Datums and machined features in one die half; standard tolerances by default?",
    "Ejector pins, lettering and trim marks off cosmetic and functional faces?",
    "No full T6 on a conventional die casting?",
    "Has the die caster's DFM review (gating, overflows, vents, slides) been answered?",
  ],
  deliverables: [
    "3D model (STEP) at nominal, drafted, with the die draw, the parting line and the cosmetic side",
    "Alloy, temper and annual volume",
    "Cast drawing and machined drawing (or one drawing with both), datums, porosity zones, finish class",
    "Leak test and impregnation spec for a pressure-tight part",
    "Die caster's DFM review answered",
  ],
  gaps: [
    "HPDC-11 porosity zones and leak test: on the drawing, not in the part model.",
    "HPDC-12 datums in one die half: the DFx engine does not read the datum scheme.",
    "HPDC-17 heat treatment: a note of the drawing, not read by the DFx engine.",
    "HPDC-19 the die caster's package: a judgement of the reviewer and the die caster.",
    "No NADCA minimum wall per alloy was found in the sections read; the A380 range comes from the alloy data of the tool.",
    "The NADCA draft formula of older editions was not read; Section 4A (2021) gives 1–2° and examples.",
    "Overflow, vent and vacuum numbers, and porosity classes (radiography) were not found in a read public source.",
    "NADCA is read from copies hosted in a die caster's catalog; MIL-STD-276A (impregnation) was not read.",
  ],
};
