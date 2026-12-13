/* DynamiteOrbit.ai — skill « woodworking » : solid wood and wood panels cut with a saw, drilled and routed (JP, 9 décembre 2026 : « le bois
   d'abord » — the first process of the do-it-yourself front). Written on 2026-12-09 from the Wood Handbook FPL-GTR-282 (2021), its chapters
   READ on the Forest Service research site, and from usage, said as such ; rules paraphrased, never copied. One rule per line ; edit here.
   Each MUST is held by a check of the tool (analysis/dfx_rules_wood.js) or says why not (nocheck). */
const S = (id, title, by, url, date, how, note) => ({ id, title, by, url, date, how, note });
const R = (id, level, text, why, src, x = {}) => ({ id, level, text, why, src, ...x });
export default {
  when: "When the AI designs, changes or reviews a part of solid wood or of a wood panel (plywood, MDF) cut with a saw, drilled or routed by a maker at home, in a school or in a small shop: grain, seasonal movement, screws and their holes, router corners, sold thicknesses, and what this skill does not promise.",
  sources: [
    S("practice", "Common woodworking practice (rule of thumb)", "—", "", "", "usual", "Written from general practice; the timber merchant, the panel maker's sheet and a test piece prevail."),
    S("fpl-ch4", "Wood Handbook (FPL-GTR-282), chap. 4 — Moisture relations and physical properties of wood", "USDA Forest Products Laboratory", "https://research.fs.usda.gov/download/treesearch/62243.pdf", "2021", "read", "Table 4–3 shrinkage green to ovendry (p. 4–9), Eq. 4–9 (p. 4–10), Table 4–7 conductivity, density Table 4–6a."),
    S("fpl-ch5", "Wood Handbook (FPL-GTR-282), chap. 5 — Mechanical properties of wood", "USDA Forest Products Laboratory", "https://research.fs.usda.gov/download/treesearch/62244.pdf", "2021", "read", "Table 5–3a clear wood at 12 % MC (p. 5–4 to 5–8), Table 5–2 Poisson's ratios (p. 5–3); clear, straight-grained specimens."),
    S("fpl-ch8", "Wood Handbook (FPL-GTR-282), chap. 8 — Fastenings", "USDA Forest Products Laboratory", "https://research.fs.usda.gov/download/treesearch/62253.pdf", "2021", "read", "Wood screws: lead holes 70 % / 90 % of root diameter, 7 × d penetration, end and edge distances, end grain 75 % (p. 8–11, 8–12); fibreboard K face / edge (Eq. 8–12)."),
    S("fpl-ch13", "Wood Handbook (FPL-GTR-282), chap. 13 — Drying and control of moisture content and dimensional changes", "USDA Forest Products Laboratory", "https://research.fs.usda.gov/download/treesearch/62261.pdf", "2021", "read", "Table 13–2 recommended MC at installation (p. 13–5), Eq. 13–3 and Table 13–5 dimensional change coefficients (p. 13–16, 13–17)."),
  ],
  sections: [
    { id: "grain", title: "Grain and moisture", rules: [
      R("WOOD-01", "must", "Declare the grain direction of every solid-wood part (and the face grain of a plywood part); size and orient the part along it.", "Across the grain wood is many times weaker and softer, and it moves; a part without its grain cannot be judged.", ["fpl-ch5", "practice"], { check: "WD-01" }),
      R("WOOD-02", "must", "Allow for seasonal movement across the grain: ΔD = D · C · ΔM with the species' coefficient over the indoor range of 6 to 10 % MC; above about 1 mm, never glue or screw rigidly across the grain — use slotted holes, buttons or a panel floating in its groove.", "A wide board held rigidly across its grain splits or tears its joint when the seasons change.", ["fpl-ch13", "practice"], { at: "Eq. 13–3, Table 13–2, Table 13–5", check: "WD-03" }),
      R("WOOD-03", "should", "Run the grain along the long dimension; a part more than 2 times longer across the grain than along it is short grain — take plywood instead.", "Short-grain parts snap along the fibres at the first knock.", ["practice"], { check: "WD-02" }),
      R("WOOD-04", "must", "Build at the moisture content of service: about 8 % indoors (6 to 10 % for single pieces) in most of the United States; let the wood acclimate in the room before cutting to final size.", "Wood cut wet and used dry shrinks, opens its joints and warps.", ["fpl-ch13"], { at: "Table 13–2", nocheck: "The moisture content of a board is measured with a meter in the shop; the tool cannot read it from the design." }),
      R("WOOD-05", "tip", "Strength tables are for clear, straight-grained wood at 12 % MC; a real board with knots, checks or cross grain is weaker — size with margin and prove the part with a test piece.", "The handbook values are averages of clear specimens, not of the board you bought.", ["fpl-ch5"]),
    ] },
    { id: "fastening", title: "Screws and holes", rules: [
      R("WOOD-06", "must", "Drill a lead hole for every wood screw: about 70 % of the root diameter in softwoods, about 90 % in hardwoods; a clearance hole in the part the screw passes through; thread penetration of at least 7 × the shank diameter in the part that holds the point.", "Without a lead hole the wood splits; too large a hole and the screw does not hold.", ["fpl-ch8"], { at: "p. 8–11, 8–12", check: "WD-08" }),
      R("WOOD-07", "must", "Keep a screw at least the thickness of the part it passes through from the end (along the grain), and at least half that thickness from an edge.", "Closer, the wood splits under the screw.", ["fpl-ch8"], { at: "p. 8–11", check: "WD-05" }),
      R("WOOD-08", "should", "Do not count on a screw in end grain (about 75 % of side grain) or in the edge of MDF (about 77 % of its face): add screws, a dowel across the grain, a panel screw or an insert.", "End grain and fibreboard edges hold less and split near a face.", ["fpl-ch8"], { at: "p. 8–11, Eq. 8–12", check: "WD-06" }),
    ] },
    { id: "cutting", title: "Saw, router and panels", rules: [
      R("WOOD-09", "should", "Give inside corners of pockets and closed grooves the radius of the router bit (R3 for a 6 mm bit), or plan to square them with a chisel.", "A round bit leaves its radius in the corner.", ["practice"], { check: "WD-04" }),
      R("WOOD-10", "should", "Take plywood and MDF in a thickness that is sold (birch plywood 3 to 18 mm, MDF 3 to 19 mm); count the saw kerf (about 3 mm) between parts nested on a sheet.", "A thickness that does not exist means planing a thicker panel; a forgotten kerf makes the last part short.", ["practice"], { check: "WD-07" }),
      R("WOOD-11", "should", "Laser-cut plywood and MDF up to about 6 mm on a shop CO2 laser; draw nominal sizes, try a finger joint in scrap for the kerf (about 0.2 mm), sand the charred edge before gluing.", "The kerf decides whether a finger joint is loose or tight; a charred edge glues badly.", ["practice"]),
    ] },
    { id: "joints", title: "Joints", rules: [
      R("WOOD-13", "should", "Join wood parts with the joints the tool knows (wood screw, dowel, finger joint, dado), each an interface with its side A and side B, so the holes, the notches, the mate and the bill of materials come from one definition.", "A joint drawn by hand on each part drifts apart; one definition keeps both sides and the hardware in step.", ["practice"]),
      R("WOOD-14", "should", "Give a finger joint an odd number of fingers so both outer fingers belong to the same board, and a clearance of about 0.1 mm per finger on a laser (one kerf) or for the glue.", "Even fingers leave a weak short finger at one edge; without clearance the joint does not close.", ["practice"]),
      R("WOOD-15", "tip", "Cut a dado one third to one half of the thickness of the grooved board, and a dowel about one third to one half of the thickness it joins, its holes half its length plus 1 mm deep for the glue.", "Deeper weakens the grooved board; a dowel too thick splits the edge it enters.", ["practice"]),
    ] },
    { id: "scope", title: "What this skill does not promise", rules: [
      R("WOOD-12", "must", "Say out of scope, and do not size, a wood part that transmits motion in a mechanism, carries mains power (120 V), or holds a person's safety (a ladder, a seat, a child's toy, a load overhead).", "The tool only checks what it can read from the part; these uses need a qualified design and tests.", ["practice"], { nocheck: "The use of a part is not in its geometry: the brief and the screens say what the tool does not cover." }),
    ] },
  ],
  review: [
    "Grain declared on every solid-wood part, and along the long dimension?",
    "Every joint an interface of the tool (wood screw, dowel, finger joint, dado), side A and side B?",
    "Seasonal movement read for every wide part; nothing rigid across the grain above 1 mm?",
    "Lead holes, clearance holes and penetration for every screw; end and edge distances kept?",
    "Router corners at the bit radius, panel thicknesses that are sold, kerf counted?",
    "Out of scope said: motion, mains power, safety of people?",
  ],
  deliverables: [
    "Cut list: part, quantity, thickness × width × length, grain, material",
    "Drawing or 1:1 template with the grain arrow and the holes",
    "Assembly order with the screws, dowels and glue of each step",
  ],
  gaps: [
    "WOOD-04 the moisture content of the wood: measured in the shop, not read from the design.",
    "WOOD-12 the use of a part: not in its geometry.",
    "Panel values (plywood, MDF) and laser figures are usage, not read: the composite chapter read gives no number.",
  ],
};
