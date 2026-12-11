/* DynamiteOrbit.ai — skill « pcba-assembly » : PCBA assembly: SMT, THT, inspection, coating.
   Rules moved on 2026-12-06 from pcba-layout (their old ids in catalog.js RULE_MOVES : a project's house rules find them), with the sources they
   were written from in December 2026, each with how it was read (the words of core/methods.js) ; rules paraphrased, never copied. One rule per
   line ; edit here. JP, 6 décembre 2026, par menu : « L'essentiel + vérifications » — each MUST held by a check of the tool or saying why not (nocheck). */
const S = (id, title, by, url, date, how, note) => ({ id, title, by, url, date, how, note });
const R = (id, level, text, why, src, x = {}) => ({ id, level, text, why, src, ...x });
export default {
  when: "When the AI prepares a board for assembly: sides and part spacing, through-hole parts, fiducials, land patterns, pad copper balance, panelization and break lines, polarity marks, BOM and placement file, and the assembler's order and preview.",
  sources: [
    S("practice", "Common industry practice (rule of thumb)", "—", "", "", "usual", "Written from general practice; the fab, vendor or datasheet prevails."),
    S("jlc-pcb-cap", "PCB Manufacturing & Assembly Capabilities (PCB)", "JLCPCB", "https://jlcpcb.com/capabilities/pcb-capabilities", "read 2026-12", "read", "Track/space, vias, annular ring, hole and edge clearances, solder mask, silkscreen, slots, via-in-pad, thickness, copper, impedance rows."),
    S("jlc-pcba-cap", "PCB Assembly Capabilities", "JLCPCB", "https://jlcpcb.com/capabilities/pcb-assembly-capabilities", "read 2026-12", "read", "Economic vs Standard PCBA table: board/panel size, thickness, smallest package, sides, rails, fiducials, V-cut, THT."),
    S("jlc-cpl", "Pick & Place file for PCB assembly", "JLCPCB Help Center", "https://jlcpcb.com/help/article/pick-place-file-for-pcb-assembly", "read 2026-12", "read", "Required CPL columns (Designator, Mid X, Mid Y, Layer, Rotation), mm units, positive rotation counter-clockwise."),
    S("jlc-pcba-faq2", "PCB Assembly FAQs part 2", "JLCPCB Help Center", "https://jlcpcb.com/help/article/39-pcb-assembly-faqs-part-2", "read 2026-12", "read", "Zero orientation = tape orientation, rotation fixes, polarity judged from silkscreen, via-on-pad warning, unconfirmed parts, panel edge 0.3 mm."),
    S("jlc-pcba-price", "What does your PCB assembly price include?", "JLCPCB Help Center", "https://jlcpcb.com/help/article/pcb-assembly-price", "read 2026-12", "read", "Fee table Economic vs Standard: setup, stencil, joints, manual assembly, feeder loading for extended parts."),
    S("jlc-rails-fid", "How to add edge rails/fiducials for PCB assembly order", "JLCPCB Help Center", "https://jlcpcb.com/help/article/how-to-add-edge-rails-fiducials-for-pcb-assembly-order", "read 2026-12", "read", "Edge rail ≥5 mm, fiducial 1 mm copper with 2 mm mask opening, 3–4 per board, ≥3.35 mm from edge incl. keep-out."),
    S("jlc-process-edge", "Specifications for adding process edges and positioning holes", "JLCPCB Help Center", "https://jlcpcb.com/help/article/specifications-for-adding-process-edges-and-positioning-holes", "read 2026-12", "read", "Process edge 5 mm, tooling hole 2 mm, fiducial 1 mm at 3.85 mm from panel edge."),
    S("jlc-panel", "PCB panelization", "JLCPCB Help Center", "https://jlcpcb.com/help/article/pcb-panelization", "read 2026-12", "read", "V-cut rules: panel ≥70×70 mm, zero gap, straight full-length lines, ≥2 mm between parallel lines, not on 0.4 mm, not with Economic PCBA."),
    S("jlc-smd-spacing", "Minimum spacing for SMD components", "JLCPCB Help Center", "https://jlcpcb.com/help/article/minimum-spacing-for-smd-components", "read 2026-12", "read", "Component-to-component spacing matrix for chip 0201–1206, QFN, QFP, SOIC, SOT, BGA."),
    S("ipc-2221b", "IPC-2221B Generic Standard on Printed Board Design", "IPC", "https://www.electronics.org/TOC/IPC-2221B.pdf", "Nov 2012", "excerpt", "Table of contents opened (6.3 Electrical Clearance, 9.1.3 Thermal Relief, 5.6 Panelization, 3.6 Test); Table 6-1 values seen via ema-clearance."),
    S("ipc-pcba-guidance", "IPC Standards Guidance for Printed Board Assemblies", "Global Electronics Association (IPC)", "https://www.electronics.org/sites/default/files/documents/PCBA-Checklist_0.pdf", "2026 revision", "read", "Class 1/2/3 definitions, producibility levels A/B/C, standards checklist (IPC-4101, 4552, SM-840, 6012, J-STD-001, A-610, 7525, 9252)."),
    S("suntron-tomb", "EIA 0402 Tombstone white paper", "Suntron", "https://www.globalspec.com/Suntron/ref/FinalTombstone0402Whitepaper.pdf", "July 2011", "read", "Root cause of tombstoning: pad geometry, copper exposure and copper density imbalance (SMD vs NSMD, plane vs trace, via-in-pad)."),
    S("ipc-7351", "IPC-7351B Generic Requirements for Surface Mount Design and Land Pattern Standard", "IPC", "", "rev. B 2010", "excerpt", "Land pattern equation and density levels seen via suntron-tomb; listed for land patterns in ipc-pcba-guidance."),
  ],
  sections: [
    { id: "placement", title: "Placement for assembly", rules: [
      R("PCA-01", "should", "Orient polarized parts of one type in one direction (two at most) and ICs with pin 1 in the same corner.", "Mixed orientations cause placement and inspection errors.", ["practice","jlc-pcba-faq2"], { check: "PCBA-34" }),
      R("PCA-02", "should", "Put all SMT parts on one side when possible; JLCPCB Economic PCBA places one side only.", "A second SMT side doubles setup, stencil and fixture cost.", ["jlc-pcba-cap","jlc-pcba-price"], { check: "PCBA-31" }),
      R("PCA-03", "should", "Use as few through-hole parts as possible, all on the same side; they are wave or hand soldered at extra cost.", "Each THT side adds a process step and manual joints.", ["jlc-pcba-cap","jlc-pcba-price"], { check: "PCBA-32" }),
      R("PCA-04", "must", "Respect assembler part-to-part spacing, e.g. JLCPCB 0402–0402 0.15 mm, 0603–0603 0.18 mm, chip–SOIC 0.4 mm, chip–QFP 0.5 mm, chip–QFN/BGA 1.0 mm, BGA–BGA 2.0 mm; courtyards never overlap.", "Bridging, nozzle collisions and blocked AOI.", ["jlc-smd-spacing","ipc-7351"], { check: "PCBA-20" }),
      R("PCA-05", "should", "Leave rework access: ≥2 mm free around QFN/BGA for hot-air and nozzles, and no tall part shading a fine-pitch part from inspection.", "Parts that cannot be reworked turn a single defect into a scrapped board.", ["jlc-smd-spacing","practice"]),
      R("PCA-06", "should", "Put tall, heavy and THT parts on top; bottom SMT parts only small, light ones that survive a second reflow, with height checked against the enclosure.", "Heavy bottom parts fall off in reflow; tall parts clash with the case.", ["practice"]),
      R("PCA-07", "should", "Keep MLCCs and other brittle parts away from break lines and orient them with their long axis parallel to the line.", "Depanel bending cracks MLCCs, which then fail short later.", ["practice"]),
    ] },
    { id: "dfa", title: "Fiducials, land patterns and panels", rules: [
      R("PCA-08", "must", "Place three global fiducials per SMT side: 1 mm copper dot, 2 mm mask opening, ≥3.35 mm from the edge, asymmetric so the board cannot load rotated.", "No vision reference; Standard PCBA requires fiducials.", ["jlc-rails-fid","jlc-pcba-cap","practice"], { check: "PCBA-33" }),
      R("PCA-09", "should", "Add two local fiducials at diagonal corners of each ≤0.5 mm pitch QFP/QFN or BGA.", "Global fiducials alone may not place fine pitch accurately.", ["practice","ipc-2221b"]),
      R("PCA-10", "should", "Panelize boards under 70 × 70 mm or for volume: 5 mm rails on two sides carrying fiducials and 2 mm tooling holes.", "Small boards cannot run on the line; no clamp area.", ["jlc-process-edge","jlc-rails-fid","jlc-pcba-cap"]),
      R("PCA-11", "must", "Use V-score only for straight lines across the whole panel (panel ≥70 × 70 mm, parallel lines ≥2 mm apart, not on 0.4 mm); otherwise mouse bites with copper ≥0.2 mm away.", "Panel refused, or copper torn at the break.", ["jlc-panel","jlc-pcb-cap"], { nocheck: "The tool draws no panel; the panel is the fab's or a person's." }),
      R("PCA-12", "must", "Give both pads of a 2-terminal chip the same copper load: same trace width or reliefs to planes, no one pad on a plane and the other on a thin trace.", "Uneven heating lifts one end: tombstones on 0402 and smaller.", ["suntron-tomb"], { nocheck: "The copper balance of the two pads of a chip is not computed by the tool." }),
      R("PCA-13", "should", "Prefer 0402 passives and 0603+ for power or HV; use 0201 only when density forces it (JLCPCB Economic minimum 0402).", "0201 raises defect rate and excludes the economic service.", ["jlc-pcba-cap","practice"]),
      R("PCA-14", "must", "Use IPC-7351 land patterns (nominal density) checked against the actual MPN package drawing, never a look-alike footprint.", "Wrong land pattern gives opens, bridges or tombstones.", ["ipc-7351","suntron-tomb"], { nocheck: "Generated footprints are nominal (pcba/footprint_gen.js); the check against the MPN's package drawing is a person's." }),
      R("PCA-15", "should", "Draw footprints with 0° matching the part's orientation in its tape (pin 1 per EIA-481 / IPC-7351 zero orientation).", "Rotation errors in the CPL and parts placed backwards.", ["jlc-pcba-faq2","ipc-7351"]),
      R("PCA-16", "must", "Mark pin 1 and polarity outside the part body so they stay visible after placement: cathode band or triangle, '+' on polarized capacitors, pin-1 dot on ICs.", "JLCPCB checks polarity from silkscreen, and silkscreen wins over the CPL.", ["jlc-pcba-faq2"], { nocheck: "Polarity marks outside the body are not judged on the silkscreen by the DRC." }),
    ] },
    { id: "order", title: "BOM, placement file and the assembler", rules: [
      R("PCA-17", "must", "BOM: refdes, qty, value, package, manufacturer, MPN, assembler part number (e.g. LCSC Cxxxx), DNP flagged; parts not confirmed are not assembled.", "Wrong or missing parts, or substitutions nobody approved.", ["jlc-pcba-faq2","practice"], { nocheck: "The order refuses a line without MPN or LCSC (orderReady) — a gate of the order, not a DRC rule id." }),
      R("PCA-18", "must", "CPL: Designator, Mid X, Mid Y, Layer (Top/Bottom), Rotation; mm, positive rotation counter-clockwise, origin consistent with the Gerbers.", "Parts placed at the wrong place or angle.", ["jlc-cpl","practice"], { nocheck: "The tool writes the CPL itself (jlcPackage); its rotation offsets are checked in the assembler's preview (PCA-22)." }),
      R("PCA-19", "should", "Provide an assembly drawing (top and bottom) with refdes, polarity, DNP parts, special processes and the assembly class.", "Operator cannot resolve polarity or DNP questions.", ["practice","ipc-pcba-guidance"]),
      R("PCA-20", "must", "Choose Economic or Standard PCBA from the capabilities: Economic = one side, ≥0402, 0.8–1.6 mm, no V-cut; Standard = both sides, 01005, rails and fiducials required.", "Order rejected or repriced after upload.", ["jlc-pcba-cap"], { nocheck: "The service tier is chosen by a person from the board and the assembler's capabilities." }),
      R("PCA-21", "should", "Keep BOM lines few: reuse values and prefer JLCPCB basic parts; each extended part adds a feeder loading fee (US$3.07 Economic, $1.53 Standard when read).", "Extra lines and extended parts multiply the cost of small runs.", ["jlc-pcba-price","practice"], { check: "PCBA-35", ai: "Pick basic-library passives first; flag each extended part in the BOM with its reason." }),
      R("PCA-22", "must", "Check every part in the placement preview and correct rotation offsets in the CPL, including bottom-side parts; silkscreen polarity must agree.", "JLCPCB's 0° can differ from yours; a conflict is resolved by the silkscreen.", ["jlc-pcba-faq2","jlc-cpl"], { nocheck: "Rotation offsets are seen in the assembler's placement preview, outside the tool." }),
      R("PCA-23", "should", "Read the fab DFM report and fix or justify each item before paying; it checks geometry, not design intent or footprint correctness.", "DFM-clean boards can still be wrong; holds delay the order.", ["practice"]),
    ] },
  ],
  review: [
    "All SMT on one side if possible, THT few and on one side, part spacing at the assembler's minimum?",
    "Three global fiducials per SMT side, local ones at fine-pitch parts?",
    "Land patterns nominal and checked against the MPN drawing; chip pads balanced?",
    "Panel and break lines (V-score only straight across), brittle parts away from them?",
    "BOM with MPN and assembler part numbers, CPL in mm, rotations checked in the preview?",
  ],
  deliverables: [
    "BOM (refdes, qty, value, package, manufacturer, MPN, assembler part number)",
    "CPL (designator, X, Y, layer, rotation)",
    "Assembly drawing top and bottom (polarity, DNP)",
    "The assembler's placement preview reviewed and its DFM report answered",
  ],
  gaps: [
    "PCA-11, PCA-12, PCA-14, PCA-16: panel, pad balance, land pattern against the MPN drawing and polarity marks are not judged by the DRC.",
    "PCA-17, PCA-18, PCA-20, PCA-22: held by the order package and the assembler's preview, outside the DRC.",
    "Reflow, wave, AOI, X-ray and conformal coating rules are not written yet: no public assembler process guide was read for this skill.",
  ],
};
