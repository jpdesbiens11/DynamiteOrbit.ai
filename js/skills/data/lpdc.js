/* DynamiteOrbit.ai — skill « lpdc » : Low pressure die casting (LPDC).
   Industry best practice gathered on 2026-12-06 from the sources below, each with how it was read (the words of core/methods.js) ;
   rules paraphrased, never copied ; numbers with where they come from. One rule per line ; edit here. House rules belong to the projects (project.skills), not here.
   JP, 6 décembre 2026, par menu : « LPDC et gravité séparés », « L'essentiel + vérifications » — each MUST held by a check of the tool
   (analysis/dfx_rules_casting.js, CST-) or saying why it cannot be (nocheck). */
const S = (id, title, by, url, date, how, note) => ({ id, title, by, url, date, how, note });
const R = (id, level, text, why, src, x = {}) => ({ id, level, text, why, src, ...x });
export default {
  when: "When the AI designs, changes or reviews an aluminium part made by low pressure die casting (a permanent metal die filled from below through a riser tube): part orientation and fill, directional solidification, walls, draft, fillets, sand cores and venting, machining, heat treatment, inspection and what the foundry needs.",
  sources: [
    S("practice", "Common industry practice (rule of thumb)", "—", "", "", "usual", "Written from general practice; the foundry's process simulation and DFM prevail."),
    S("fictiv-lpdc", "Low-Pressure Die Casting (LPDC): Process, Benefits, and Design Guide", "Fictiv (D. Willson)", "https://www.fictiv.com/articles/lpdc-low-pressure-die-casting", "18 Jun 2026", "read", "Fill pressure 0.3–1.5 bar, melt and die temperatures, bottom-up solidification, no isolated hot spots, walls thicker than HPDC, T5/T6, A356, A357, AlSi10Mg."),
    S("ol-lpdc", "Low pressure die casting (counter-pressure casting)", "The Open University, OpenLearn (Manupedia)", "https://www.open.edu/openlearn/science-maths-technology/engineering-technology/low-pressure-die-casting-counter-pressure-casting", "2 Nov 2017", "read", "Yield 80–90 % (no feeders), walls and fins to about 1 mm, venting, sand cores with a refractory coating, stabilising heat treatment for Cu alloys. The page warns it may be out of date."),
    S("ou-lpdc-wheel", "Advanced Process Simulation of Low Pressure Die Cast A356 Aluminum Automotive Wheels — Part I", "Ou, Wei, Cockcroft, Maijer et al., Metals 10, 563 (CC BY 4.0)", "https://mdpi-res.com/d_attachment/metals/metals-10-00563/article_deploy/metals-10-00563.pdf", "2020", "read", "Five-stage pressure curve (§3.2.1), fill slowed as metal enters the cavity, directional solidification controlled by die cooling (§5)."),
    S("he-lpdc-opt", "Multi-Objective Optimization of the Low-Pressure Casting of Large-Size Aluminum Alloy Wheels", "He et al., Materials 16(18):6223", "https://pmc.ncbi.nlm.nih.gov/articles/PMC10532954", "2023", "read", "Mould temperature the largest factor, solidification order toward the fill, defects at the spoke-rim junction, X-ray to ASTM E155 grades by zone (§4.1)."),
    S("mc-primer", "A Primer on Permanent Mold Casting", "Modern Casting (American Foundry Society)", "https://www.moderncasting.com/node/6", "undated", "read", "Low pressure: the fill tube acts as the riser and feeds the casting; low-pressure moulds run cooler."),
  ],
  sections: [
    { id: "fill", title: "Orientation, fill and solidification", rules: [
      R("LPDC-01", "must", "Orient the part so it fills from one inlet at its bottom through the riser tube, the heaviest sections nearest the inlet, and solidification running from the far end back toward it.", "The riser tube is the only feeder: a heavy section far from it, or one that freezes after its path closes, keeps shrinkage porosity.", ["mc-primer", "fictiv-lpdc", "ou-lpdc-wheel", "he-lpdc-opt"], { at: "Primer 'Gating'; Fictiv 'Design rules'; He §3.1", nocheck: "The tool does not place the inlet nor model solidification; the foundry's simulation judges it." }),
      R("LPDC-02", "must", "Leave no isolated hot spot: walls thicken steadily toward the inlet and no mass is over about 2 × the wall around it; core it or feed it from below.", "An isolated mass cut off from the inlet freezes last with nothing to feed it.", ["fictiv-lpdc", "he-lpdc-opt"], { at: "Fictiv 'Design rules'; He (spoke-rim junction)", check: "CST-07" }),
      R("LPDC-03", "should", "Fill slowly once metal enters the cavity (fill pressure about 0.3–1.5 bar), then raise the pressure to hold until the casting is solid.", "A fast front folds oxide films into the casting.", ["fictiv-lpdc", "ou-lpdc-wheel"], { at: "Fictiv 'Process'; Ou §3.2.1" }),
    ] },
    { id: "geometry", title: "Walls, draft, fillets and cores", rules: [
      R("LPDC-04", "must", "Keep walls in the process range (the tool: 3–10 mm; thin fins down to about 1 mm locally) — thicker than HPDC, thinner than sand.", "Too thin freezes before the far end fills; too thick lengthens the cycle and the porosity.", ["fictiv-lpdc", "ol-lpdc"], { at: "Fictiv 'Design rules'; OpenLearn", check: "CST-01" }),
      R("LPDC-05", "must", "Draft every wall in the die draw, at least 2° outside and 3° on cores and inside walls (the tool's default for metal dies filled by gravity or low pressure).", "The casting shrinks onto the steel: without draft it drags and the die wears.", ["practice"], { check: "CST-02" }),
      R("LPDC-06", "must", "Fillet every inside corner at ≥ 0.5 × the wall.", "A sharp corner is a hot spot and a crack starter in the casting and the die.", ["practice"], { check: "CST-03" }),
      R("LPDC-07", "should", "Make internal passages with sand cores coated against metal penetration, open side features toward the parting line or a sand core, and keep vents open (coatings must not seal them).", "Under pressure, metal penetrates an uncoated core; a sealed vent leaves a misrun.", ["ol-lpdc"], { at: "'Sand cores', 'Venting'", check: "CST-08" }),
      R("LPDC-08", "must", "Give a boss around a tapped hole an outside diameter ≥ 2 × the hole.", "A thin ring splits at tightening.", ["practice"], { check: "CST-04" }),
    ] },
    { id: "after", title: "Machining, heat treatment and inspection", rules: [
      R("LPDC-09", "must", "Machine only datums, bores, threads and sealing faces, with stock on them, from one common fixture.", "Bores and threads do not come from the die; a seat as cast is neither flat nor tight.", ["practice"], { check: "CST-05" }),
      R("LPDC-10", "should", "Use the heat treatment LPDC allows: T6 on sound A356 or A357 castings for strength; a stabilising treatment for Cu-bearing alloys that keep ageing.", "Unlike HPDC, a sound LPDC casting takes a full T6; a Cu alloy left untreated moves after machining.", ["fictiv-lpdc", "ol-lpdc"]),
      R("LPDC-11", "should", "State the radiographic acceptance by zone (e.g. ASTM E155 grade 1 in a spoke, grade 3 at the rim) and simulate fill and solidification before the die is cut.", "Defects gather where sections meet; die temperature is the first factor and is set by the die design.", ["he-lpdc-opt", "ou-lpdc-wheel"], { at: "He §4.1, §3.1; Ou §5" }),
    ] },
    { id: "package", title: "What the foundry needs", rules: [
      R("LPDC-12", "must", "Give the foundry the 3D model with its orientation in the die and the inlet zone, the alloy and temper, the annual volume, the radiographic levels by zone, the machined faces and datums, and answer its simulation and DFM review.", "Orientation, inlet and die cooling decide where the porosity goes; they are agreed before steel is cut.", ["he-lpdc-opt", "practice"], { nocheck: "A judgement on the package, made by the reviewer and the foundry." }),
    ] },
  ],
  review: [
    "Is the part oriented to fill from its bottom, heavy sections near the inlet?",
    "No isolated hot spot; walls thickening toward the inlet?",
    "Walls in the LPDC range, draft ≥ 2° outside and 3° inside, fillets ≥ 0.5 × wall?",
    "Sand cores coated, vents left open?",
    "Machining stock on machined faces; heat treatment suited to the alloy?",
    "Radiographic levels by zone; fill and solidification simulated?",
  ],
  deliverables: [
    "3D model (STEP) at finished size, its orientation in the die and the inlet zone",
    "Casting drawing: alloy and temper, machining stock, radiographic levels by zone",
    "Foundry process simulation (fill, solidification, die cooling) and DFM review answered",
  ],
  gaps: [
    "LPDC-01 orientation and solidification: the tool places no inlet and models no solidification.",
    "LPDC-12 the foundry's package: a judgement of the reviewer and the foundry.",
    "No read public source gave LPDC draft, fillet, tolerance or machining-allowance numbers: LPDC-05 and LPDC-06 use the tool's defaults, said as practice.",
    "The 3–10 mm wall range is the tool's (core/shop_mold.js); the sources read only say thicker than HPDC, fins to about 1 mm.",
    "Several sources study wheels; part families other than wheels were not found in a read source.",
  ],
};
