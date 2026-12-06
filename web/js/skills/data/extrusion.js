/* DynamiteOrbit.ai — skill « extrusion » : Extrusion: aluminium and plastic profiles.
   Rules moved on 2026-12-06 from mech-parts (their old ids in catalog.js RULE_MOVES : a project's house rules find them), with the sources they
   were written from in December 2026, each with how it was read (the words of core/methods.js) ; rules paraphrased, never copied. One rule per
   line ; edit here. JP, 6 décembre 2026, par menu : « L'essentiel + vérifications » — each MUST held by a check of the tool or saying why not (nocheck). */
const S = (id, title, by, url, date, how, note) => ({ id, title, by, url, date, how, note });
const R = (id, level, text, why, src, x = {}) => ({ id, level, text, why, src, ...x });
export default {
  when: "When the AI designs, changes or reviews an extruded profile (aluminium or plastic): alloy, walls against the circumscribing circle, uniformity, tongue ratio of slots, hollows, corners, section size and standard tolerances.",
  sources: [
    S("practice", "Common industry practice (rule of thumb)", "—", "", "", "usual", "Written from general practice; the fab, vendor or datasheet prevails."),
    S("aec-key-design", "Aluminum Extrusion Key Design Considerations", "Aluminum Extruders Council", "https://aec.org/key-design-considerations", "accessed 2026-12", "read", "CCD economics (1–10 in, < 8 in cheaper, ≤ 3 lb/ft), tongue ratio, balanced walls, minimize hollows, symmetry."),
    S("aac-extrusion-manual", "Aluminium Extrusion Manual", "Australian Aluminium Council", "https://aluminium.org.au/wp-content/uploads/2024/01/Aluminium-Extrusion-Manual-Dec23.pdf", "December 2023", "read", "Size/CCD, minimum thickness (Graph 1 notes), slot aspect ratio 3:1, corners, section classes, alloys (Table 2), design tips, anodising."),
    S("en-755-9", "EN 755-9 Aluminium extruded rod/bar, tube and profiles – Part 9: Profiles, tolerances on dimensions and form", "CEN", "", "", "unread", "Cited by designation only (also the platform's EXT-11 reference)."),
  ],
  sections: [
    { id: "profile", title: "Aluminium extrusion", rules: [
      R("XTR-01", "should", "Use 6060/6063 for intricate or decorative sections and 6005A/6061/6082 for structures, multiplying the minimum wall by 1.25 for the structural alloys.", "Harder alloys extrude slower and need thicker walls; a wrong alloy fails strength or finish.", ["aac-extrusion-manual"], { at: "Table 2; Graph 1 notes" }),
      R("XTR-02", "must", "Size walls from the circumscribing circle (typical ≥ 1.2 mm to CCD 100, 1.5 mm to 150, 2.0 mm above); walls below 1.2 mm need special presses.", "Thin walls in large sections tear, distort or are not quoted.", ["aac-extrusion-manual","practice"], { at: "Graph 1 note 3", check: "EXT-01" }),
      R("XTR-03", "must", "Keep walls as uniform as possible (≤ 2:1) and blend thickness changes with radii.", "Thick-thin junctions distort, break dies and leave streaks visible after anodize.", ["aac-extrusion-manual","aec-key-design"], { at: "'Thickness'; design tips", check: "EXT-02" }),
      R("XTR-04", "must", "Keep slot and channel aspect ratio (area / gap²) ≤ 3:1, lower when the gap is below 3 mm.", "The die tongue forming the slot breaks under pressure at higher ratios.", ["aac-extrusion-manual","aec-key-design"], { at: "'Slots', Figure 5", check: "EXT-03" }),
      R("XTR-05", "should", "Keep the CCD small: most economical below about 200 mm (8 in), ideally with mass ≤ 4.5 kg/m (3 lb/ft); very large sections need rare presses.", "Large CCD sections need bigger presses and dies, few suppliers, and cost more per kg.", ["aec-key-design","aac-extrusion-manual"], { at: "AEC 'CCD'", check: "EXT-06" }),
      R("XTR-06", "should", "Radius all corners (≥ 0.5 mm) and avoid knife edges; use a blunt or rounded tip.", "Sharp corners shorten die life and show lines under paint; knife edges come out wavy.", ["aac-extrusion-manual"], { at: "'Corners'; 'Avoid knife edges'", check: "EXT-04" }),
      R("XTR-07", "should", "Minimise hollows: widen openings to make semi-hollows, keep voids symmetric and small.", "Each hollow needs a porthole or bridge die; fragile tongues raise cost and scrap.", ["aac-extrusion-manual","aec-key-design"], { at: "Section classification; design tips", check: "EXT-05" }),
      R("XTR-08", "should", "Apply EN 755-9 (or ANSI H35.2) standard section tolerances, saw-cut length about ±0.5 mm, and machine features that need tighter tolerance.", "Asking extrusion tolerances tighter than the standard means die trials and rejects.", ["en-755-9","practice"], { check: "EXT-11" }),
    ] },
  ],
  review: [
    "Alloy suited to use and finish (6060/6063 decorative, 6005A/6061/6082 structural)?",
    "Walls against the CCD, uniform within 2:1?",
    "Slot tongue ratio ≤ 3:1, hollows minimised and symmetric?",
    "Corners radiused, no knife edge?",
    "Standard section tolerances, tighter features machined?",
  ],
  deliverables: [
    "Section drawing (DXF) with the CCD, walls and tolerances",
    "Alloy, temper, finish and length",
    "Machining after extrusion (holes, cut-outs) as a separate drawing or operation list",
  ],
  gaps: [
    "EN 755-9 (section tolerances) was not opened; cited by designation.",
    "Plastic extrusion uses the same geometric rules; no plastic extrusion design guide was read.",
  ],
};
