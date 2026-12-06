/* DynamiteOrbit.ai — skill « pcb-fab » : Bare PCB fabrication: stack-up, finish, impedance, panel.
   Rules moved on 2026-12-06 from pcba-layout (their old ids in catalog.js RULE_MOVES : a project's house rules find them), with the sources they
   were written from in December 2026, each with how it was read (the words of core/methods.js) ; rules paraphrased, never copied. One rule per
   line ; edit here. JP, 6 décembre 2026, par menu : « L'essentiel + vérifications » — each MUST held by a check of the tool or saying why not (nocheck). */
const S = (id, title, by, url, date, how, note) => ({ id, title, by, url, date, how, note });
const R = (id, level, text, why, src, x = {}) => ({ id, level, text, why, src, ...x });
export default {
  when: "When the AI sets the bare board a fab will make: outline and thickness, stack-up and copper, controlled impedance, track, space, vias, annular ring, mask, aspect ratio, surface finish, material, fabrication files and fab notes.",
  sources: [
    S("practice", "Common industry practice (rule of thumb)", "—", "", "", "usual", "Written from general practice; the fab, vendor or datasheet prevails."),
    S("jlc-pcb-cap", "PCB Manufacturing & Assembly Capabilities (PCB)", "JLCPCB", "https://jlcpcb.com/capabilities/pcb-capabilities", "read 2026-12", "read", "Track/space, vias, annular ring, hole and edge clearances, solder mask, silkscreen, slots, via-in-pad, thickness, copper, impedance rows."),
    S("jlc-pcba-cap", "PCB Assembly Capabilities", "JLCPCB", "https://jlcpcb.com/capabilities/pcb-assembly-capabilities", "read 2026-12", "read", "Economic vs Standard PCBA table: board/panel size, thickness, smallest package, sides, rails, fiducials, V-cut, THT."),
    S("jlc-pcba-faq2", "PCB Assembly FAQs part 2", "JLCPCB Help Center", "https://jlcpcb.com/help/article/39-pcb-assembly-faqs-part-2", "read 2026-12", "read", "Zero orientation = tape orientation, rotation fixes, polarity judged from silkscreen, via-on-pad warning, unconfirmed parts, panel edge 0.3 mm."),
    S("pcbway-cap", "PCB Capabilities", "PCBWay", "https://www.pcbway.com/capabilities.html", "read 2026-12", "read", "Standard and advanced tables: trace/space, drill, annular ring, mask bridge, silkscreen, edge clearance, aspect ratio, IPC class levels."),
    S("ec-class", "PCB Design Classification Overview (pattern and drill class)", "Eurocircuits", "https://www.eurocircuits.com/pcb-design-guidelines-classification/", "table 07/05/2024", "read", "Classification table image (pattern classes 3–9, OAR/IAR/IPI, drill classes A–E, base Cu limits, 1:8 aspect) and page text on margins, NPTH ring."),
    S("ipc-2152", "IPC-2152 Standard for Determining Current Carrying Capacity in Printed Board Design", "IPC", "https://www.ipc.org/TOC/IPC-2152.pdf", "2009", "excerpt", "Method seen via sierra-2152 (charts in section 5, modifiers for copper, board thickness, planes, environment)."),
    S("ucamco-gerber", "Gerber Layer Format Specification", "Ucamco", "https://www.ucamco.com/en/gerber/downloads", "Revision 2026.05", "read", "Downloaded PDF: conformance, X2 file attributes (.FileFunction, .FilePolarity…), Standard Gerber RS-274-D revoked (8.5), use metric."),
    S("ucamco-fabdata", "PCB Fabrication Data – Design to Fabrication Data Transfer", "Ucamco (K. Tavernier)", "https://www.ucamco.com/en/gerber/downloads", "V6, Sept 2015", "read", "Synopsis and chapters 4–6: same coordinates, no mirroring, profile contour file, IPC-D-356A netlist, PTH/NPTH separate, X2, viewer checks."),
    S("ti-slla284", "Digital Isolator Design Guide (SLLA284G)", "Texas Instruments", "https://www.ti.com/lit/an/slla284d/slla284d.pdf", "rev. Sept 2023", "read", "Section 4: FR-4, 4-layer stack order, creepage and CTI, groove rule, keep space under isolator free on all layers."),
    S("ti-spraar7", "High-Speed Interface Layout Guidelines (SPRAAR7J)", "Texas Instruments", "https://www.ti.com/lit/an/spraar7j/spraar7j.pdf", "rev. Feb 2023", "read", "Sections 2.3–3.12: length matching, reference planes and splits, stitching vias/caps, 5W spacing, via stubs, stack-ups."),
    S("ipc-pcba-guidance", "IPC Standards Guidance for Printed Board Assemblies", "Global Electronics Association (IPC)", "https://www.electronics.org/sites/default/files/documents/PCBA-Checklist_0.pdf", "2026 revision", "read", "Class 1/2/3 definitions, producibility levels A/B/C, standards checklist (IPC-4101, 4552, SM-840, 6012, J-STD-001, A-610, 7525, 9252)."),
    S("ipc-6012", "IPC-6012 Qualification and Performance Specification for Rigid Printed Boards", "IPC", "", "rev. E/F", "excerpt", "Annular ring per class and barrel plating (Table 3-2) seen via altium-class3."),
    S("altium-class3", "Meeting Standards: IPC 6012 Class 3 Via Sizes and Annular Rings", "Altium Resources", "https://resources.altium.com/p/meeting-standards-ipc-6012-class-3-annular-ring", "read 2026-12", "read", "Annular ring per class table, barrel plating per class, pad size formula, teardrops, Class 3 via-in-pad list (IPC-4761)."),
    S("jjs-ict", "Design guidelines for in-circuit testability", "JJS Manufacturing", "https://www.smtnet.com/library/files/upload/Design_guidelines_for_in-circuit_testability.pdf", "2020", "read", "Whole paper: probe pitch table, test pad size/edge/body distances, tooling holes, one-side probing, summary list, tolerance stack."),
    S("ipc-d-356", "IPC-D-356A Bare Substrate Electrical Test Data Format", "IPC", "", "rev. A", "excerpt", "Role of the netlist in the fabrication data set seen via ucamco-fabdata."),
    S("ipc-4761", "IPC-4761 Design Guide for Protection of Printed Board Via Structures", "IPC", "", "2006", "unread", "Cited by designation for via protection types (tented, plugged, filled, filled and capped)."),
  ],
  sections: [
    { id: "board", title: "Outline, thickness and stack-up", rules: [
      R("PCB-01", "must", "Draw the outline as one closed contour on the profile layer, with cut-outs as separate closed contours; no gaps, overlaps or duplicate segments.", "Open or doubled outlines stop CAM or produce a wrong board shape.", ["ucamco-fabdata"], { at: "ch. 6", ai: "Check outline closure before every export; put the profile in its own Gerber file.", nocheck: "The tool writes the outline layer itself from the board outline, closed by construction; nothing to judge on a drawn file." }),
      R("PCB-02", "must", "Use a standard thickness, 1.6 mm by default (JLCPCB FR-4 0.4–2.0 mm; Economic PCBA only 0.8–1.6 mm; tolerance ±10 % at ≥1.0 mm).", "Non-standard thickness raises cost, lead time and may exclude the assembly service.", ["jlc-pcb-cap","jlc-pcba-cap"], { check: "PCBA-50" }),
      R("PCB-03", "should", "Keep the board as small as the function and enclosure allow; size bands drive prototype price. For Standard PCBA a single board under 70 × 70 mm must be panelized.", "Oversized prototypes cost more; small boards rejected by the standard SMT line.", ["jlc-pcba-cap","practice"], { check: "PCBA-53" }),
      R("PCB-04", "must", "Keep copper ≥0.3 mm from a routed edge (JLCPCB min 0.2 mm, PCBWay 0.25 mm) and ≥0.4 mm from a V-score line.", "Exposed or torn copper at the edge, shorts to the enclosure.", ["jlc-pcb-cap","pcbway-cap"], { check: "PCBA-05" }),
      R("PCB-05", "should", "Use 2 layers only for slow, low-current boards where one side can stay a near-solid GND pour; use 4 layers for switching regulators, MCU clocks, USB/Ethernet or isolators.", "2-layer boards with broken returns fail EMC and need a respin.", ["ti-slla284","practice"], { at: "4.2", ai: "Default to 4 layers unless the board is simple and every fast net has an unbroken GND under it." }),
      R("PCB-06", "must", "On 4 layers stack signal / GND / power (or GND) / signal; add layers as signal–plane pairs and keep the stack-up symmetric.", "Inner signal layers without a plane lose their return path; asymmetric stacks warp.", ["ti-slla284","ti-spraar7"], { at: "SLLA284 4.2", check: "PCBA-51" }),
      R("PCB-07", "should", "Use 1 oz (35 µm) outer copper by default; specify 1 oz inner when planes carry current (JLCPCB inner default 0.5 oz); choose 2 oz only when IPC-2152 needs it.", "Thin inner planes overheat; heavy copper forces wider gaps and costs more.", ["jlc-pcb-cap","ipc-2152"]),
      R("PCB-08", "must", "With copper over 35 µm, widen minimum track and space to ≥0.2 mm (JLCPCB 2 oz: 0.16/0.15 mm; Eurocircuits 70 µm: 0.200 mm).", "Fine features in heavy copper over-etch or short.", ["jlc-pcb-cap","ec-class"], { check: "PCBA-52" }),
      R("PCB-09", "must", "Specify controlled impedance only where needed (USB 90 Ω diff, Ethernet 100 Ω diff, RF 50 Ω): target, outer layer over solid GND, constant width, fab stack-up, ±10 %.", "Unspecified impedance is not controlled; needless impedance control adds cost.", ["jlc-pcb-cap","pcbway-cap","ti-spraar7","practice"], { ai: "Compute width/gap with the fab's stack-up tool; JLCPCB offers it on 4 layers and up.", nocheck: "The tool has no impedance solver; the fab's stack-up calculator or impedance coupons decide." }),
    ] },
    { id: "dfm", title: "DFM with the fab", rules: [
      R("PCB-10", "must", "Design track and space ≥0.15 mm (Eurocircuits class 6); minimums are JLCPCB 0.10 mm (2-layer 1 oz) and 0.09 mm (multilayer), PCBWay 0.10 mm.", "Designs at the limit lose yield or are refused by a second fab.", ["ec-class","jlc-pcb-cap","pcbway-cap"], { check: "PCBA-03" }),
      R("PCB-11", "must", "Use 0.3 mm drill / 0.6 mm pad vias by default; do not go below 0.2 mm drill and drill + 0.15 mm pad (JLCPCB min hole 0.15 mm, preferred 0.2 mm).", "Small vias cost extra and fail with drill wander.", ["jlc-pcb-cap","ec-class"], { check: "PCBA-10" }),
      R("PCB-12", "must", "Keep annular ring ≥0.15 mm (JLCPCB PTH 2-layer 0.25 rec/0.18 min, multilayer 0.20 rec/0.15 min; Eurocircuits class 6 OAR 0.125 mm).", "Drill breakout opens the connection or fails Class 2/3 acceptance.", ["jlc-pcb-cap","ec-class","ipc-6012"], { check: "PCBA-11" }),
      R("PCB-13", "must", "Keep hole walls ≥0.5 mm apart (JLCPCB pad holes 0.45 mm, vias 0.2 mm) and PTH to track ≥0.35 mm (0.28 mm min).", "Cracks between holes and shorts to tracks after drilling.", ["jlc-pcb-cap"], { check: "PCBA-12" }),
      R("PCB-14", "should", "Size component holes at maximum lead diameter + 0.2 to 0.3 mm, allowing the finished tolerance (JLCPCB PTH +0.13/−0.08 mm).", "Leads do not fit or solder fill is poor.", ["jlc-pcb-cap","practice"]),
      R("PCB-15", "must", "Keep a solder mask dam ≥0.1 mm between pads (JLCPCB green 1 oz 0.10 mm, black/white 0.13 mm, 2 oz 0.20 mm); otherwise gang the opening and accept it knowingly.", "No dam means solder bridges on fine pitch.", ["jlc-pcb-cap","pcbway-cap"], { check: "PCBA-30" }),
      R("PCB-16", "should", "Use 1:1 mask openings (or the fab's expansion) and tent vias except those used as test points.", "Open vias near pads wick solder; masked test vias cannot be probed.", ["jlc-pcb-cap","jjs-ict"]),
      R("PCB-17", "should", "On inner layers keep copper ≥0.2 mm from via holes and ≥0.3 mm from PTH holes (Eurocircuits IPI = IAR + 0.075 mm, min 0.2 mm).", "Inner-layer shorts to holes after drill wander.", ["jlc-pcb-cap","ec-class"]),
      R("PCB-18", "should", "Keep the aspect ratio (board thickness / smallest drill) ≤8:1, i.e. ≥0.2 mm drill on 1.6 mm.", "Thin barrels plate poorly and crack.", ["ec-class","pcbway-cap"]),
      R("PCB-19", "must", "Keep open vias out of SMD pads; where via-in-pad is needed (fine BGA, small QFN), specify filled and capped vias (JLCPCB 0.15–0.55 mm; IPC-4761 type VII).", "Open vias in pads steal solder and give weak joints; JLCPCB builds as is.", ["jlc-pcb-cap","jlc-pcba-faq2","ipc-4761","altium-class3"], { check: "PCBA-13" }),
      R("PCB-20", "must", "Silkscreen line ≥0.15 mm, text height ≥1.0 mm (JLCPCB; PCBWay 0.8 mm), ≥0.15 mm from pads, never on pads or exposed copper.", "Unreadable or clipped legend; ink on pads spoils solder joints.", ["jlc-pcb-cap","pcbway-cap"], { nocheck: "Silkscreen widths, heights and clearances are not judged by the DRC; the fab clips silkscreen off pads." }),
    ] },
    { id: "files", title: "Fabrication files and notes", rules: [
      R("PCB-21", "must", "Export Gerber X2 (attributes such as .FileFunction), metric, never RS-274-D; all layers in the same coordinates and precision, none mirrored.", "Layers misread, misaligned or mirrored in CAM.", ["ucamco-gerber","ucamco-fabdata"], { at: "Spec 8.5; guide ch. 5", nocheck: "The tool writes Gerber X2 itself (metric, with attributes); a file from elsewhere is judged by the fab's viewer." }),
      R("PCB-22", "must", "Export drill data as separate PTH and NPTH files (Excellon or Gerber/XNC) with the same origin and units as the Gerbers.", "Plated and non-plated holes swapped or offset.", ["ucamco-fabdata"], { at: "ch. 9", nocheck: "The tool writes separate PTH and NPTH drill files itself; nothing to judge on its own output." }),
      R("PCB-23", "should", "Include an IPC-D-356A netlist so the fab tests the bare board against design intent.", "Bare-board test only compares against the Gerbers.", ["ucamco-fabdata","ipc-d-356","ipc-pcba-guidance"], { at: "ch. 11" }),
      R("PCB-24", "must", "Write fab notes: FR-4 (IPC-4101) with Tg, thickness ±10 %, copper per layer, finish, mask/legend colours (IPC-SM-840), IPC-6012 class, impedance table, via treatment.", "The fab guesses; the board differs from the design.", ["ipc-pcba-guidance","jlc-pcb-cap"], { nocheck: "The fab notes are written with the order package; the material, Tg and finish choices are a person's." }),
      R("PCB-25", "should", "Choose ENIG (IPC-4552) for fine pitch ≤0.5 mm, QFN, BGA or flat pads; lead-free HASL is acceptable for coarse-pitch prototypes.", "HASL unevenness causes opens and bridges on fine pitch.", ["practice","ipc-pcba-guidance","jlc-pcb-cap"]),
      R("PCB-26", "should", "Specify Tg ≥150 °C for multilayer boards going through lead-free reflow, especially on both sides; standard Tg is fine for simple 2-layer boards.", "Low-Tg laminate expands and cracks barrels in lead-free reflow.", ["practice"]),
      R("PCB-27", "should", "Review all outputs in an independent Gerber viewer: closed outline, layer alignment, drills, mask and paste openings, viewer warnings.", "Export errors reach the fab unseen.", ["ucamco-fabdata"], { at: "ch. 20" }),
    ] },
  ],
  review: [
    "Outline closed, standard thickness, copper ≥ 0.3 mm from the edge?",
    "Stack-up stated (signal / GND / power / signal on 4 layers), copper weights, impedance only where needed?",
    "Track, space, vias, annular ring and mask dams at or above the fab's capability?",
    "Aspect ratio ≤ 8:1; via-in-pad filled and capped where used?",
    "Gerber X2, separate PTH / NPTH drill files, IPC-D-356A netlist, fab notes (material, Tg, finish) checked in a viewer?",
  ],
  deliverables: [
    "Gerber X2 of every layer and the outline",
    "PTH and NPTH drill files",
    "IPC-D-356A netlist",
    "Fab notes: material and Tg, thickness, copper, finish, mask and silkscreen colours, impedance if any",
  ],
  gaps: [
    "PCB-01, PCB-21, PCB-22: the tool writes the outline, the Gerbers and the drill files itself; nothing judged on its own output.",
    "PCB-09 controlled impedance: no impedance solver in the tool.",
    "PCB-24 fab notes: the material, Tg and finish are a person's choice.",
  ],
};
