/* DynamiteOrbit.ai — skill « sand-casting » : Sand casting.
   Industry best practice gathered on 2026-12-06 from the sources below, each with how it was read (the words of core/methods.js) ;
   rules paraphrased, never copied ; numbers with where they come from. One rule per line ; edit here. House rules belong to the projects (project.skills), not here.
   JP, 6 décembre 2026, par menu : « L'essentiel + vérifications » — each MUST held by a check of the tool (analysis/dfx_rules_casting.js, CST-)
   or saying why it cannot be (nocheck). */
const S = (id, title, by, url, date, how, note) => ({ id, title, by, url, date, how, note });
const R = (id, level, text, why, src, x = {}) => ({ id, level, text, why, src, ...x });
export default {
  when: "When the AI designs, changes or reviews a part made by sand casting (green sand or no-bake; aluminium, iron or steel): walls and junctions, draft, fillets, feeding and risers, cores, pattern allowances, machining stock, tolerances and what the foundry needs.",
  sources: [
    S("practice", "Common industry practice (rule of thumb)", "—", "", "", "usual", "Written from general practice; the foundry's methoding prevails."),
    S("sfsa-redbook", "Feeding & Risering Guidelines for Steel Castings", "Steel Founders' Society of America (copy hosted by the University of Iowa)", "https://beckermann.lab.uiowa.edu/sites/beckermann.lab.uiowa.edu/files/2023-10/redbook.pdf", "2001", "read", "Modulus and Chvorinov (§2), riser zone and end zone (§4), feeding distances (§5), chills (§5.4), multipliers (Table 1), riser sizing (§6)."),
    S("dis-didata-x", "Ductile Iron Data for Design Engineers, Section X: Designing with Ductile Iron", "Ductile Iron Society", "https://assets.noviams.com/novi-file-uploads/dis/Education/Ductile_Iron_Data-49ae2969.pdf", "file dated 2021", "read", "Pages 10-2 to 10-5 only (scanned): hot spots at L, T, X junctions, cored holes, Fig. 10.3 stress factor against fillet radius."),
    S("mit-2008-casting", "Design and Manufacturing II, casting lecture", "MIT 2.008", "https://web.mit.edu/2.008/www/lectures/2.008_13Casting_05S_print.pdf", "Spring 2005", "read", "Pattern shrinkage allowance and machining allowance tables (p. 5), Chvorinov, sand tolerance about 0.7–2 mm."),
    S("atlas-10rules", "Gray Iron Casting Design: 10 Rules for Engineered Quality", "Atlas Foundry Company", "https://www.atlasfdry.com/casting-design.htm", "accessed 2026-12", "read", "Rules 2, 5, 7 on the foundry's site; rules 6, 8, 9, 10 read on a mirror of weaker provenance (atlasfdry.pages.dev)."),
    S("psu-thinwall-steel", "Fillability of Thin-Wall Steel Castings, final report", "R. C. Voigt, Penn State, with SFSA (US DOE DE-FC07-99ID13580)", "https://www.osti.gov/servlets/purl/801749", "July 2002", "read", "Conclusions §6.1: 3 → 4 mm wall doubled the fill distance; superheat helps fill and promotes hot tears."),
    S("castingsource-steel101", "Steel 101", "Modern Casting (American Foundry Society)", "https://www.castingsource.com/node/668", "22 Jan 2019", "read", "Steel: about 1.5° draft, smooth transitions, datums, machine stock and as-cast tolerances agreed with the foundry."),
    S("wiki-pattern", "Pattern (casting)", "Wikipedia", "https://en.wikipedia.org/wiki/Pattern_(casting)", "accessed 2026-12", "read", "Secondary source: draft usually 1–3° outside, 5–8° inside; aluminium contracts about 1.3 %."),
    S("libretexts-dfm", "DFM Guidelines for Specific Manufacturing Processes", "B. Guns, NWTC, LibreTexts (CC BY 4.0)", "https://eng.libretexts.org/Courses/Northeast_Wisconsin_Technical_College/Design_for_Various_Manufacturing_Methods/02:_DFM_Guidelines_for_Specific_Manufacturing_Processes", "accessed 2026-12", "read", "Casting: draft 1–3°, generous radii 3–5 mm."),
    S("iso-8062-3", "ISO 8062-3 Dimensional and geometrical tolerances for moulded parts — General tolerances and machining allowances (DCTG, RMA)", "ISO", "", "", "unread", "Cited by designation only; the SFSA supplement that tabulates it refused access."),
  ],
  sections: [
    { id: "sections", title: "Walls, junctions and fillets", rules: [
      R("SC-01", "must", "Keep walls at or above the alloy's minimum for sand (the tool's alloy data; steel fills twice as far at 4 mm as at 3 mm), and prefer walls as uniform as the function allows.", "A wall under the minimum misruns; a needlessly thick one adds mass and shrinkage.", ["psu-thinwall-steel", "atlas-10rules", "practice"], { at: "PSU §6.1; Atlas rule 5", check: "CST-01" }),
      R("SC-02", "must", "Keep adjoining sections within 2:1, blend a larger change with a wedge tapering no more than 1 in 4, and leave no isolated mass over about 2 × the wall.", "A heavy section freezes last and leaves shrinkage porosity where it is machined.", ["atlas-10rules", "dis-didata-x"], { at: "Atlas rule 8; DIS p. 10-3", check: "CST-07" }),
      R("SC-03", "must", "Fillet every junction: inside radius ≥ 0.5 × the wall, typically about half the joined section (ductile iron: r = 0.5 t gives a stress factor of about 1.40, r = 1.0 t about 1.20); redesign L, T and X junctions to avoid hot spots.", "A sharp junction is a hot spot and a stress raiser: shrinkage and cracks start there.", ["atlas-10rules", "dis-didata-x", "libretexts-dfm"], { at: "Atlas rule 7; DIS Fig. 10.3", check: "CST-03" }),
      R("SC-04", "should", "Make inner walls about 0.9 × the outer wall and ribs about 80 % of the section they join.", "Inner walls cool slower than outer ones; a rib as thick as its wall makes a hot junction.", ["atlas-10rules"], { at: "Rules 6 and 9 (read on the mirror)" }),
    ] },
    { id: "draft", title: "Draft, cores and openings", rules: [
      R("SC-05", "must", "Draft every face perpendicular to the parting line: about 1–3° outside (≈ 1.5° for steel), more inside and on cored surfaces.", "Without draft the pattern tears the mould when it is drawn.", ["wiki-pattern", "libretexts-dfm", "castingsource-steel101"], { at: "Wikipedia 'Draft allowance'; Steel 101", check: "CST-02" }),
      R("SC-06", "should", "Avoid cores where an opening can face the parting line; each side opening or internal passage needs a core (core prints, venting, setting time).", "A core adds a core box, setting labour, gas and dimensional variation.", ["practice", "dis-didata-x"], { check: "CST-08" }),
      R("SC-07", "must", "Give a boss around a tapped hole an outside diameter ≥ 2 × the hole, tie it to a wall or a rib rather than leaving a lump, and core heavy bosses.", "A thin ring splits at tightening; a solid lump is a hot spot.", ["practice", "dis-didata-x"], { at: "DIS p. 10-2 (a core to reduce mass)", check: "CST-04" }),
    ] },
    { id: "feeding", title: "Solidification, feeding and risers", rules: [
      R("SC-08", "must", "Design for directional solidification: walls thicken toward where risers will be, every section lies within a riser's feeding distance, and the riser freezes after the casting (its modulus V/A larger).", "A section beyond feeding distance, or a riser that freezes first, leaves shrinkage porosity.", ["sfsa-redbook", "atlas-10rules"], { at: "Red Book §2; Atlas rules 2 and 5", nocheck: "The tool does not model risers nor solidification; the foundry's methoding or a casting simulation judges it." }),
      R("SC-09", "should", "Size a first riser for steel at H ≥ D with D about 3 × the section (top risers feed further than side risers): a top riser feeds about 5 × T at W/T = 2; pressure-tight parts shorten it by about 25 %.", "An undersized riser starves the casting; an oversized one wastes metal and can pipe.", ["sfsa-redbook"], { at: "§5.3 (FD/T = 5.0), §5.6 Table 1 (× 0.75), §6" }),
      R("SC-10", "tip", "Use a chill of 1/2 to 2/3 of the section thickness to extend feeding (about × 1.19 at the end of a plate).", "A chill speeds local freezing and lengthens the feeding distance.", ["sfsa-redbook"], { at: "§5.4" }),
    ] },
    { id: "allowances", title: "Pattern allowances, machining and tolerances", rules: [
      R("SC-11", "must", "Have the pattern carry the alloy's shrink allowance (aluminium about 13 mm/m, grey iron 8–13 mm/m, carbon steel 16–21 mm/m) — the model stays at the finished size.", "A pattern without the right shrink gives a casting out of tolerance everywhere.", ["mit-2008-casting", "wiki-pattern"], { at: "MIT p. 5 table", nocheck: "The pattern allowance is the pattern maker's; the model the DFx engine reads is the finished part." }),
      R("SC-12", "must", "Add machining stock on every machined face, more on the cope side and on larger castings (non-ferrous up to 76 mm: 1.6 mm; cast iron up to 152 mm: 2.4–4.8 mm; steel up to 152 mm: 3.2–6.4 mm).", "Too little stock leaves black spots of sand skin; the cope side carries the dross.", ["mit-2008-casting"], { at: "p. 5 machining allowance tables", check: "CST-05" }),
      R("SC-13", "should", "Expect sand tolerances of about ±0.7–2 mm, agree as-cast tolerances and datums with the foundry, and machine what must be tighter.", "Sand moulds shift and swell; tight as-cast tolerances mean scrap.", ["mit-2008-casting", "castingsource-steel101", "iso-8062-3"], { at: "MIT 'Quality'; Steel 101" }),
    ] },
    { id: "package", title: "What the foundry needs", rules: [
      R("SC-14", "must", "Give the foundry the finished 3D model with the machined faces and datums, the alloy and grade, the quantity, the soundness level by zone (radiographic level, pressure tightness) and answer its methoding review (parting line, cores, gating, risers) before the pattern is made.", "Risers, gates and cores are the foundry's design; a soundness level not stated is not met where it matters.", ["sfsa-redbook", "castingsource-steel101", "practice"], { at: "Red Book §5.6 (x-ray levels)", nocheck: "A judgement on the package, made by the reviewer and the foundry." }),
    ] },
  ],
  review: [
    "Walls above the alloy's minimum, adjoining sections within 2:1, no isolated mass?",
    "Fillets about half the section, L / T / X junctions redesigned?",
    "Draft on every face perpendicular to the parting line, more inside?",
    "Cores only where needed; bosses tied and cored?",
    "Every section within feeding distance of a riser, solidification directional?",
    "Shrink allowance on the pattern, machining stock on machined faces (more on the cope)?",
    "Tolerances agreed with the foundry; soundness level stated by zone?",
  ],
  deliverables: [
    "3D model (STEP) at finished size, with the machined faces and datums",
    "Casting drawing: alloy, machining stock, as-cast tolerances, soundness level by zone",
    "Foundry methoding review (parting line, cores, gating, risers) answered, or a casting simulation",
  ],
  gaps: [
    "SC-08 feeding and risers: the tool models neither risers nor solidification.",
    "SC-11 the pattern shrink allowance is the pattern maker's; the model is the finished part.",
    "SC-14 the foundry's package: a judgement of the reviewer and the foundry.",
    "No read public source gave a minimum wall per alloy for sand casting: the tool's alloy data is used.",
    "ISO 8062-3 (DCTG, RMA) was not read; the SFSA supplement that tabulates it refused access.",
    "Core prints, chaplets, core venting and the minimum cored hole: no public number read.",
    "Atlas rules 6, 8, 9 and 10 were read on a mirror of weaker provenance; the Red Book is for steel.",
  ],
};
