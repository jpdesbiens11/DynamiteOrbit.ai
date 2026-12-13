/* DynamiteOrbit.ai — skill « am-metal » : Metal additive manufacturing: laser powder bed fusion.
   Rules moved on 2026-12-06 from mech-parts (their old ids in catalog.js RULE_MOVES : a project's house rules find them), with the sources they
   were written from in December 2026, each with how it was read (the words of core/methods.js) ; rules paraphrased, never copied. One rule per
   line ; edit here. JP, 6 décembre 2026, par menu : « L'essentiel + vérifications » — each MUST held by a check of the tool or saying why not (nocheck). */
const S = (id, title, by, url, date, how, note) => ({ id, title, by, url, date, how, note });
const R = (id, level, text, why, src, x = {}) => ({ id, level, text, why, src, ...x });
export default {
  when: "When the AI designs, changes or reviews a metal part made by laser powder bed fusion (LPBF / DMLS): self-supporting angles and supports, channels, powder removal, build volume, tolerances and machining stock, stress relief and HIP.",
  sources: [
    S("practice", "Common industry practice (rule of thumb)", "—", "", "", "usual", "Written from general practice; the fab, vendor or datasheet prevails."),
    S("protolabs-dmls", "Designing for Direct Metal Laser Sintering (design tip)", "Protolabs", "https://www.protolabs.com/en-gb/resources/design-tips/designing-for-direct-metal-laser-sintering/", "accessed 2026-12", "read", "Self-supporting ≥ 45°, overhang > 0.5 mm supported, bridge 2 mm, channels ≤ 8 mm (teardrop), ±0.1–0.2 mm + 0.005 mm/mm, HIP."),
  ],
  sections: [
    { id: "lpbf", title: "Laser powder bed fusion", rules: [
      R("AMM-01", "must", "For metal LPBF expect ±0.1–0.2 mm + 0.005 mm/mm; add machining stock on fits and seal faces, tap threads after print, and plan stress relief (and HIP for fatigue).", "As-built surfaces and holes are rough and inaccurate; residual stress distorts the part off the plate.", ["protolabs-dmls"], { check: "AM-16" }),
      R("AMM-02", "must", "Keep walls, holes and threads above the LPBF minimum of the alloy (the tool's process data), and tap or machine threads after printing.", "A thinner wall or hole does not build true; a printed thread is rough and out of tolerance.", ["protolabs-dmls", "practice"], { check: "AM-11" }),
      R("AMM-03", "must", "Make faces self-supporting at ≥ 45° from the build plate, support any overhang over 0.5 mm, and keep bridges under about 2 mm.", "An unsupported down-face warps, dross forms under it and the build can fail.", ["protolabs-dmls"], { at: "'Designing for DMLS'", check: "AM-13" }),
      R("AMM-04", "should", "Keep internal channels at 8 mm Ø or less, or give larger ones a teardrop or diamond section so they support themselves.", "A larger round channel collapses at its crown.", ["protolabs-dmls"], { at: "'Designing for DMLS'" }),
      R("AMM-05", "must", "Leave no closed cavity: every hollow has openings to remove the powder, and every support can be reached to be removed.", "Trapped powder adds mass and comes loose in service; an unreachable support stays in the part.", ["protolabs-dmls", "practice"], { check: "AM-14" }),
      R("AMM-06", "must", "Fit the part on the build plate of the machine (the tool's LPBF build volume), oriented as stated.", "A part larger than the plate is split or redesigned.", ["practice"], { check: "AM-15" }),
      R("AMM-07", "should", "Specify stress relief on the plate, then HIP for fatigue-loaded parts and the alloy's heat treatment.", "Residual stress warps the part off the plate; porosity limits fatigue life without HIP.", ["protolabs-dmls"], { check: "AM-17" }),
    ] },
  ],
  review: [
    "Faces self-supporting at ≥ 45°, supports reachable, bridges short?",
    "Walls, holes and threads above the LPBF minimum, threads machined after?",
    "No closed cavity, powder removable?",
    "Fits and seal faces with machining stock, tolerances ±0.1–0.2 mm + 0.005 mm/mm accepted?",
    "Stress relief, HIP and heat treatment stated?",
  ],
  deliverables: [
    "3D model (STEP) at nominal, and the build orientation",
    "Alloy, heat treatment, HIP",
    "Machining drawing of the functional faces after printing",
  ],
  gaps: [
    "The minimum wall and hole for each alloy come from the tool's process data; no alloy-specific public table was read.",
    "Support strategy and build parameters are the service bureau's; the tool does not plan supports.",
  ],
};
