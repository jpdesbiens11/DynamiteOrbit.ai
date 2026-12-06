/* DynamiteOrbit.ai — skill « laser-cutting » : Precision laser and waterjet cutting.
   Rules moved on 2026-12-06 from mech-parts (their old ids in catalog.js RULE_MOVES : a project's house rules find them), with the sources they
   were written from in December 2026, each with how it was read (the words of core/methods.js) ; rules paraphrased, never copied. One rule per
   line ; edit here. JP, 6 décembre 2026, par menu : « L'essentiel + vérifications » — each MUST held by a check of the tool or saying why not (nocheck). */
const S = (id, title, by, url, date, how, note) => ({ id, title, by, url, date, how, note });
const R = (id, level, text, why, src, x = {}) => ({ id, level, text, why, src, ...x });
export default {
  when: "When the AI designs, changes or reviews a flat part cut by laser or waterjet from sheet or plate: through-profiles, minimum holes and webs, the DXF file, banned materials, edge quality and what needs machining afterwards.",
  sources: [
    S("practice", "Common industry practice (rule of thumb)", "—", "", "", "usual", "Written from general practice; the fab, vendor or datasheet prevails."),
    S("sendcutsend-laser", "Laser cutting design guidelines (file setup)", "SendCutSend", "https://sendcutsend.com/guidelines/laser-cutting/", "accessed 2026-12", "read", "Hole ≥ 50 % of thickness, kerf left to shop, 1:1 DXF, closed contours, single layer, text to outlines, nesting rules."),
    S("sendcutsend-waterjet", "Waterjet cutting guidelines", "SendCutSend", "https://sendcutsend.com/guidelines/waterjet-cutting/", "accessed 2026-12", "read", "Min hole 0.070 in (1.8 mm), min inside corner radius 0.032 in (stream diameter), suited materials (composites, rubber)."),
    S("sendcutsend-powder", "Powder coating guidelines", "SendCutSend", "https://sendcutsend.com/guidelines/powder-coating/", "accessed 2026-12", "read", "0.05–0.13 mm per side, holes ≥ 1.02 mm, hanging hole ≥ 1.6 mm, threads not plugged, micro-joint tabs remain."),
  ],
  sections: [
    { id: "cutting", title: "Laser and waterjet cutting", rules: [
      R("LZR-01", "must", "Design laser or waterjet parts as through-profiles from flat stock; pockets, blind holes and countersinks need a separate machining operation.", "Profile cutters cannot make depth features; the part would be quoted incomplete.", ["practice","sendcutsend-laser"], { check: "LC-01" }),
      R("LZR-02", "should", "Keep laser-cut holes ≥ 0.5 × t in metals (and ≥ the shop minimum), slots ≥ t and ≥ 1 mm; drill or ream holes that need accuracy.", "Small holes in thick plate come out tapered, burnt or incomplete.", ["sendcutsend-laser"], { at: "'Minimum hole/cutout size'", check: "LAS-03" }),
      R("LZR-03", "must", "Supply one part per 1:1 DXF in mm (quantity in the order), closed contours on one layer, text as outlines, floating islands bridged.", "Open contours, scale errors and live text are the top reasons cut files are returned.", ["sendcutsend-laser"], { at: "'File format requirements'", nocheck: "The DXF is written by the tool from the part; its layers and islands are not judged by the DFx engine." }),
      R("LZR-04", "should", "Draw nominal geometry and leave kerf compensation to the shop; for slip fits, state which part carries the clearance.", "Kerf drawn into the file is compensated twice and parts come out undersize.", ["sendcutsend-laser"]),
      R("LZR-05", "tip", "Expect micro-joint tabs (≈ 0.4–0.8 mm wide) to stay on cut edges unless removal is specified; keep them off functional and visible edges.", "Tab stubs left on a locating or cosmetic edge cause fit and appearance rejects.", ["sendcutsend-powder","practice"], { at: "Tabs/micro joints" }),
      R("LZR-06", "must", "Never laser-cut PVC, PTFE or other chlorinated or fluorinated plastics; use waterjet or routing.", "They release toxic, corrosive gases that harm operators and machines; shops refuse them.", ["practice"], { check: "LAS-01" }),
      R("LZR-07", "should", "Allow for the oxidised, heat-affected laser edge on steel (nitrogen cut or edge removal before welding, painting or fatigue loading); use waterjet where no HAZ is allowed.", "Oxide scale spoils paint and welds; a hardened edge cracks under fatigue.", ["practice"], { check: "LAS-06" }),
      R("LZR-08", "should", "For waterjet, keep holes ≥ 1.8 mm and inside corner radii ≥ 0.8 mm (stream diameter), and expect edge taper on thick plate.", "Smaller features are below the stream size; taper spoils fits on thick parts.", ["sendcutsend-waterjet","practice"], { at: "Waterjet minimums" }),
    ] },
  ],
  review: [
    "Through-profiles only, depth features planned as machining?",
    "Holes ≥ 50 % of the thickness, webs and slots at the shop's minimum?",
    "One part per 1:1 DXF in mm, closed contours, text as outlines, islands bridged?",
    "Material allowed on a laser (no PVC, no polycarbonate), or waterjet chosen?",
    "Edges, HAZ and taper acceptable for the function?",
  ],
  deliverables: [
    "DXF 1:1 in mm, one part per file",
    "Material, thickness and quantity",
    "Note of the operations after cutting (tapping, countersinks, bending)",
  ],
  gaps: [
    "MP-48 the DXF: written by the tool, not judged by the DFx engine.",
    "Laser kerf, HAZ and waterjet taper values were not found in the pages read; rules kept qualitative.",
  ],
};
