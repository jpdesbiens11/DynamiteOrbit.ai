/* DynamiteOrbit.ai — skill « cnc-machining » : CNC machining: milling and turning.
   Rules moved on 2026-12-06 from mech-parts (their old ids in catalog.js RULE_MOVES : a project's house rules find them), with the sources they
   were written from in December 2026, each with how it was read (the words of core/methods.js) ; rules paraphrased, never copied. One rule per
   line ; edit here. JP, 6 décembre 2026, par menu : « L'essentiel + vérifications » — each MUST held by a check of the tool or saying why not (nocheck). */
const S = (id, title, by, url, date, how, note) => ({ id, title, by, url, date, how, note });
const R = (id, level, text, why, src, x = {}) => ({ id, level, text, why, src, ...x });
export default {
  when: "When the AI designs, changes or reviews a part machined on a CNC mill or lathe: inside radii, pocket depth, walls, holes and threads, small features, setups, turned diameters, shoulders and threads.",
  sources: [
    S("practice", "Common industry practice (rule of thumb)", "—", "", "", "usual", "Written from general practice; the fab, vendor or datasheet prevails."),
    S("protolabs-cnc-milling", "CNC Milling Design Guidelines", "Protolabs", "https://www.protolabs.com/services/cnc-machining/cnc-milling/design-guidelines/", "accessed 2026-12", "read", "Part size limits, setups, wall, tolerances (±0.13 mm; ISO 2768-1 m/f), threads M2–M12, text width and depth."),
    S("hubs-cnc-design", "How to design parts for CNC machining", "Hubs (Protolabs Network)", "https://www.hubs.com/knowledge-base/how-design-parts-cnc-machining/", "accessed 2026-12", "read", "Cavities, internal edges, thin walls, holes, threads, small features, tolerances, text, undercuts, setups."),
    S("protolabs-cnc-turning", "CNC Turning Design Guidelines", "Protolabs", "https://www.protolabs.com/services/cnc-machining/cnc-turning/design-guidelines/", "accessed 2026-12", "read", "Size limits, min wall 0.5 mm, live tooling, threads, hole and groove minimums, edge treatment."),
  ],
  sections: [
    { id: "milling", title: "CNC milling", rules: [
      R("MCH-01", "must", "Give vertical inside corners a radius ≥ depth / 6 (tool L/D ≤ 3) and ≥ 0.5 mm; prefer ≥ depth / 3 and slightly above a standard cutter radius.", "A sharp inside corner cannot be milled; a radius equal to the tool radius chatters and costs time.", ["hubs-cnc-design","protolabs-cnc-milling"], { at: "Hubs 'Internal edges'", check: "CNC-01", ai: "Set corner radius = max(0.5 mm, depth/6), rounded up to next standard cutter radius + ~0.1 mm." }),
      R("MCH-02", "must", "Limit pocket depth to 4 × its smallest width; deeper than 6 × tool diameter is a deep cavity needing long tools.", "Long slender cutters deflect and chatter, degrade finish and multiply cycle time.", ["hubs-cnc-design"], { at: "Hubs 'Cavities and pockets'", check: "CNC-02" }),
      R("MCH-03", "must", "Keep walls ≥ 0.8 mm in metal (0.5 mm limit) and ≥ 1.5 mm in plastic (1.0 mm limit).", "Thin walls vibrate, deflect and warp during cutting, so tolerances and finish are lost.", ["hubs-cnc-design","protolabs-cnc-milling"], { at: "Hubs 'Thin walls'", check: "CNC-07" }),
      R("MCH-04", "should", "Make hole depth ≤ 4 × Ø where possible and ≤ 10 × Ø as a practical maximum; deeper holes need gun drills.", "Deep holes wander, break drills and need peck cycles or special tooling.", ["hubs-cnc-design"], { at: "Hubs 'Holes' (4× recommended, 10× typical)", check: "CNC-03" }),
      R("MCH-05", "must", "Size tap drills to the ISO tap drill diameter of the thread (e.g. M4 → 3.3 mm, M5 → 4.2 mm).", "A wrong pilot gives shallow threads or broken taps.", ["practice"], { check: "CNC-12" }),
      R("MCH-06", "should", "Specify thread depth 1.5 × d to 3 × d; in blind holes drill deeper than the thread (Hubs: + 1.5 × d below M6) for the tap lead.", "Thread beyond 3 × d adds no strength; no tap run-out leaves incomplete threads at the bottom.", ["hubs-cnc-design"], { at: "Hubs 'Threads'", check: "CNC-05" }),
      R("MCH-07", "should", "Do not model thread helices; call threads by designation, class and depth (e.g. M5×0.8-6H, 10 deep) on the drawing.", "Modelled threads confuse CAM and inspection; the callout is what the shop executes.", ["protolabs-cnc-milling","protolabs-cnc-turning"], { at: "Protolabs 'Threads'" }),
      R("MCH-08", "should", "Align features with the six principal directions and aim for ≤ 2 setups; machine features that relate tightly in the same setup.", "Each extra setup adds fixturing time and a re-location error between related features.", ["hubs-cnc-design"], { at: "Hubs 'Machine setups and part orientation'", check: "CNC-09" }),
      R("MCH-09", "should", "Avoid undercuts; if needed, use standard T-slot or dovetail cutter sizes (45° or 60°) and leave ≥ 4 × the undercut depth to other walls.", "Custom undercut cutters cost lead time; tight clearance prevents tool access.", ["hubs-cnc-design"], { at: "Hubs 'Undercuts'" }),
    ] },
    { id: "turning", title: "CNC turning", rules: [
      R("MCH-10", "should", "Keep turned parts axisymmetric; put off-axis holes, flats and slots only where live tooling or a milling operation is planned, parallel or perpendicular to the axis.", "Off-axis features force a second machine or 5-axis work; hard metals may not be live-toolable.", ["protolabs-cnc-turning"], { at: "'Live tooling'", check: "TRN-02" }),
      R("MCH-11", "should", "Keep unsupported length ≤ 4 × diameter; beyond that plan a tailstock, steady rest or a sliding-head lathe.", "Slender stock deflects under the tool, giving taper, chatter and out-of-tolerance diameters.", ["practice"], { check: "TRN-01" }),
      R("MCH-12", "must", "Give internal shoulders a radius ≥ 0.4 mm (insert nose radius) or a relief groove where a sharp corner must seat a part.", "A truly sharp turned inside corner is impossible; mating parts then do not seat.", ["practice","protolabs-cnc-turning"], { check: "TRN-03" }),
      R("MCH-13", "should", "Add a thread run-out groove or relief at external thread ends and a 45° chamfer at thread starts.", "Without run-out the last threads are incomplete; without chamfer the start burrs and cross-threads.", ["practice"]),
    ] },
  ],
  review: [
    "Inside radii vs tool, pocket depth ≤ 4 × width, walls ≥ 0.8 mm (metal) / 1.5 mm (plastic)?",
    "Holes from standard drills, depth limits, thread depth 1.5–3 × d?",
    "Number of setups kept low, features reachable?",
    "Turned: axisymmetric, L/D ≤ 4 or supported, shoulder radii, thread relief, standard bar?",
    "Text, small features and tolerances within the shop's capability?",
  ],
  deliverables: [
    "3D model (STEP) at nominal",
    "Drawing with datums, general tolerance, fits and finish",
    "Setup and stock assumption (bar, plate) for the quote",
  ],
  gaps: [
    "Turning slenderness (L/D ≤ 4) and thread relief from practice; the Protolabs turning page gives no L/D.",
    "ISO 2768 seen only through the Protolabs and Hubs pages.",
  ],
};
