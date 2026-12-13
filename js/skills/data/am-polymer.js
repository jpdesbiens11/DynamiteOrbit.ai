/* DynamiteOrbit.ai — skill « am-polymer » : Polymer additive manufacturing: FDM, SLA, SLS / MJF.
   Rules moved on 2026-12-06 from mech-parts (their old ids in catalog.js RULE_MOVES : a project's house rules find them), with the sources they
   were written from in December 2026, each with how it was read (the words of core/methods.js) ; rules paraphrased, never copied. One rule per
   line ; edit here. JP, 6 décembre 2026, par menu : « L'essentiel + vérifications » — each MUST held by a check of the tool or saying why not (nocheck). */
const S = (id, title, by, url, date, how, note) => ({ id, title, by, url, date, how, note });
const R = (id, level, text, why, src, x = {}) => ({ id, level, text, why, src, ...x });
export default {
  when: "When the AI designs, changes or reviews a plastic part printed by FDM, SLA, SLS or MJF: process choice, walls, holes and pins, overhangs and supports, orientation, escape holes, clearances, thick sections.",
  sources: [
    S("practice", "Common industry practice (rule of thumb)", "—", "", "", "usual", "Written from general practice; the fab, vendor or datasheet prevails."),
    S("hubs-am-rules", "Design Rules for 3D Printing (sponsored article)", "3D Hubs, on Core77", "https://www.core77.com/posts/74401/Design-Rules-for-3D-Printing", "March 2018", "read", "Per-process minimum wall, feature, hole, overhang, clearance and layer thickness for FDM, SLA, SLS, jetting, DMLS."),
    S("uzh-fdm", "Design Guideline FDM", "University of Zurich, Additive Manufacturing Facility", "https://www.amf.uzh.ch/dam/jcr:fd1ee024-1a98-488b-89ec-ffd85befa786/Design-Guideline-FDM.pdf", "undated", "read", "Walls 1.0 mm, overhang 45°, holes 2.0 mm, clearance 0.5 mm, pins 3.0 mm, features 2.0 mm, embossed 1.0 mm."),
    S("formlabs-specs", "Design Specs (Form 2, Clear Resin, 100 µm)", "Formlabs", "https://formlabs.com/support/Design-Specs/", "accessed 2026-12", "read", "Walls 0.4 mm, overhang ≥ 19° from level, unsupported overhang ≤ 3 mm, holes ≥ 0.8 mm, clearance 0.5 mm, drain holes ≥ 3.5 mm."),
    S("protolabs-dmls", "Designing for Direct Metal Laser Sintering (design tip)", "Protolabs", "https://www.protolabs.com/en-gb/resources/design-tips/designing-for-direct-metal-laser-sintering/", "accessed 2026-12", "read", "Self-supporting ≥ 45°, overhang > 0.5 mm supported, bridge 2 mm, channels ≤ 8 mm (teardrop), ±0.1–0.2 mm + 0.005 mm/mm, HIP."),
    S("protolabs-nylon-am", "Nylon 3D Printing Design Guide: SLS and MJF", "Protolabs", "https://www.protolabs.com/resources/design-tips/how-to-design-for-nylon-3d-printing/", "accessed 2026-12", "read", "Min wall SLS 0.76 / MJF 0.51 mm, uniform ~3.2 mm, hollowing to 2.5–3.2 mm, gaps ≥ 0.76 mm, warp above 178 mm, drain holes."),
  ],
  sections: [
    { id: "print", title: "Polymer 3D printing", rules: [
      R("AMP-01", "should", "Choose the AM process for the need: FDM for large cheap fixtures, SLA for fine smooth detail, SLS/MJF for functional nylon without supports, LPBF for complex metal.", "A mismatched process gives weak, rough or expensive parts.", ["hubs-am-rules","practice"], { check: "AM-10" }),
      R("AMP-02", "must", "Keep walls above the process minimum: FDM 1.0 mm, SLA 0.4–0.6 mm, SLS 0.76 mm, MJF 0.5 mm (0.9 mm advised), LPBF 0.4 mm (1 mm advised).", "Thinner walls fail to print, warp, or break during depowdering or support removal.", ["uzh-fdm","formlabs-specs","protolabs-nylon-am","hubs-am-rules","practice"], { check: "HSG-01" }),
      R("AMP-03", "should", "Keep holes and pins above the process minimum: FDM holes 2 mm and pins 3 mm, SLA holes 0.8 mm, SLS holes 1.5 mm.", "Small holes close up and thin pins break; ream or drill critical holes afterwards.", ["uzh-fdm","formlabs-specs","hubs-am-rules"], { check: "HSG-08" }),
      R("AMP-04", "should", "Respect overhang limits: FDM ≤ 45° from vertical, SLA ≥ 19° from level and ≤ 3 mm unsupported, LPBF ≥ 45° with bridges ≤ 2 mm and channels ≤ 8 mm (teardrop).", "Unsupported overhangs sag or fail; supports scar surfaces and cost removal time.", ["uzh-fdm","formlabs-specs","protolabs-dmls"], { check: "AM-13" }),
      R("AMP-05", "should", "Set and state the build orientation: main loads in the layer plane (FDM is weakest across layers), critical faces up or horizontal, supports off functional faces.", "Layered parts are anisotropic; a load across layers splits them.", ["protolabs-dmls","practice"]),
      R("AMP-06", "must", "Give enclosed cavities escape holes: SLA drain holes ≥ 3.5 mm, powder processes at least two openings on opposite sides.", "Trapped resin or powder adds mass, cracks the part or contaminates the product.", ["formlabs-specs","protolabs-nylon-am","practice"], { check: "AM-14" }),
      R("AMP-07", "should", "Leave clearance between printed mating parts: FDM 0.5 mm, SLA 0.5 mm, SLS 0.3 mm; keep gaps ≥ 0.76 mm in SLS/MJF so features do not fuse.", "Tighter gaps fuse moving parts together or need fitting by hand.", ["uzh-fdm","formlabs-specs","hubs-am-rules","protolabs-nylon-am"], { check: "HSG-12" }),
      R("AMP-08", "should", "Shell thick nylon sections to about 2.5–3.2 mm uniform walls; expect warp on SLS/MJF parts longer than about 180 mm.", "Thick sections hold heat, distort and cost powder and time.", ["protolabs-nylon-am"], { check: "AM-02" }),
    ] },
  ],
  review: [
    "Process suited to the need (FDM, SLA, SLS / MJF)?",
    "Walls, holes and pins above the process minimum?",
    "Overhangs within limits, orientation stated (loads in the layer plane)?",
    "Escape holes for every enclosed cavity?",
    "Clearances between printed parts; thick sections shelled?",
  ],
  deliverables: [
    "3D model (STL or 3MF from the tool, and STEP)",
    "Process, material, colour and build orientation",
    "Post-processing (support removal, curing, inserts, machining)",
  ],
  gaps: [
    "AM values are machine- and resin-specific (the Formlabs data is for the Form 2; newer printers differ); FDM anisotropy not quantified.",
  ],
};
