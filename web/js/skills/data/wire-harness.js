/* DynamiteOrbit.ai — skill « wire-harness » : Wire harness: routing, wires, formboard, harness BOM.
   Written on 2026-12-06 (JP : « mettre les harnais entre les connecteurs et les sensors et le PCBA… des pièces à part entière comme mes employés font
   habituellement ») from the sources below, each with how it was read (the words of core/methods.js) ; rules paraphrased, never copied. One rule per
   line ; edit here. Each MUST held by a check of the tool (the HRN- rules of analysis/dfx_rules_harness.js) or saying why not (nocheck). */
const S = (id, title, by, url, date, how, note) => ({ id, title, by, url, date, how, note });
const R = (id, level, text, why, src, x = {}) => ({ id, level, text, why, src, ...x });
export default {
  when: "When the AI designs, routes, changes or reviews a wire harness between connectors, sensors and boards: its ends and pins, its wires (gauge, colour, net), its route through clips and ties, its bend radius, its formboard, wire list and bill of materials.",
  sources: [
    S("practice", "Common industry practice (rule of thumb)", "—", "", "", "usual", "Written from general practice; the harness maker, the wire and the connector data sheets prevail."),
    S("nasa-8739-4", "NASA-STD-8739.4A (Change 4) Workmanship standard for crimping, interconnecting cables, harnesses, and wiring", "NASA", "https://standards.nasa.gov/standard/NASA/NASA-STD-87394", "2022-04-13", "read", "Table 7-1 bend radii of completed harnesses; Table 9-1 maximum distance between ties; 9.6.2 ties on both sides of a breakout; 7.2.20 and 7.2.28 stress relief at connectors; 7.2.37 no splice within two harness diameters of a breakout."),
    S("awg-wiki", "American wire gauge", "Wikipedia", "https://en.wikipedia.org/wiki/American_wire_gauge", "accessed 2026-12", "page", "AWG diameter formula, conductor area, ampacity of copper with plastic insulation at 60 / 75 / 90 °C (enclosed at 30 °C ambient, or single unbundled wire in equipment for 16 AWG and thinner)."),
    S("ipc-whma-a-620", "IPC/WHMA-A-620 Requirements and acceptance for cable and wire harness assemblies", "IPC / WHMA", "", "", "unread", "The industry standard of harness workmanship; paid, not read: cited by designation only."),
  ],
  sections: [
    { id: "wiring", title: "Ends, pins and wires", rules: [
      R("WH-01", "must", "Name every wire end as a contact of a connector of the harness (end.pin), within the number of ways of its housing.", "A wire that names no contact is crimped nowhere; the wire list and the formboard cannot show it.", ["practice"], { check: "HRN-01" }),
      R("WH-02", "must", "Crimp one wire per contact; join wires by a splice drawn as such, never two wires in one crimp barrel.", "Two wires in one crimp barrel make a non-conforming crimp and a hidden fault.", ["practice", "ipc-whma-a-620"], { check: "HRN-02" }),
      R("WH-03", "must", "Give each wire the net of the board pin it lands on, read from the nets of the board; a crossed wire is a design error.", "A crossed wire puts a voltage where the board does not expect it.", ["practice"], { check: "HRN-03" }),
      R("WH-04", "must", "Give every wire a path through the segments of the harness, and every segment at least one wire.", "A wire without a path has no length; an empty segment is a bundle of nothing.", ["practice"], { check: "HRN-07" }),
      R("WH-05", "should", "Give every wire a colour, IEC 60757 two-letter codes, a stripe after the slash; keep one colour per function across the product.", "Colours let the harness maker and the technician tell wires apart.", ["practice"], { check: "HRN-08" }),
      R("WH-06", "must", "Size each wire for its current: at most the ampacity of its gauge (60 °C column, single wire in free air), and look again above 80 % since a bundle runs hotter.", "An undersized wire heats; in a bundle it heats more.", ["awg-wiki"], { check: "HRN-06" }),
      R("WH-07", "should", "Plug the spare ways of a sealed housing.", "An empty way of a sealed housing lets water in.", ["practice"], { check: "HRN-09" }),
    ] },
    { id: "route", title: "Route and support", rules: [
      R("WH-08", "must", "Bend the completed harness at no less than 3 × its outside diameter (6 × with coaxial cable or AWG 8 and larger, 10 × with polyimide insulated wires); prefer 10 ×.", "A tighter bend crushes the insulation and fatigues the conductors.", ["nasa-8739-4"], { at: "Table 7-1", check: "HRN-04" }),
      R("WH-09", "must", "Support the harness on the structure (connector, clip, fixed tie) at least every 150 mm, and close to each connector.", "A free bundle vibrates, chafes and pulls on its contacts.", ["practice", "nasa-8739-4"], { at: "7.2.29", check: "HRN-05" }),
      R("WH-10", "should", "Space the ties along the bundle by its diameter: 19.1 mm up to 6.4 mm, 38.1 mm at 12.7 mm, 50.8 mm at 25.4 mm, 76.2 mm above; one tie on each side of a breakout.", "Ties too far apart let the wires spread and snag.", ["nasa-8739-4"], { at: "Table 9-1; 9.6.2" }),
      R("WH-11", "must", "Leave each connector straight and stress relieved before the first bend.", "A bend right at the housing pulls the contacts out of their cavities.", ["nasa-8739-4"], { at: "7.2.20; 7.2.28", nocheck: "The tool draws a straight lead of 2 × the bundle diameter at each end, but does not check a backshell or a strain relief: a person checks it on the assembly." }),
      R("WH-12", "must", "Route the harness clear of every part, sharp edge and moving part; protect it where it passes an edge.", "A harness that crosses a part cannot be fitted; on an edge it chafes through.", ["nasa-8739-4", "practice"], { at: "7.2.30; 7.2.31", check: "HRN-11" }),
      R("WH-13", "should", "Attach each end to its housing in the assembly so the route follows the connector when it moves.", "An end typed by hand drifts from the connector it should leave.", ["practice"], { check: "HRN-10" }),
      R("WH-17", "must", "Give each end the housing of the series of the header it plugs into, with the same number of ways; on a screw terminal, crimp a ferrule on each wire.", "A housing of another series or another way count does not plug in, or plugs in offset.", ["practice"], { check: "HRN-12" }),
      R("WH-18", "must", "Make the housing plug in one way only, its way 1 on way 1 of the header; check the keying and the pin 1 of any housing the tool did not make.", "A housing turned over crosses every wire at once.", ["practice"], { check: "HRN-13" }),
      R("WH-19", "should", "Give every board connector meant for a harness an end, and every end a connector that exists and takes a harness.", "A forgotten connector is an unplugged function; an end without a connector hangs.", ["practice"], { check: "HRN-14" }),
      R("WH-20", "should", "Leave room to unplug each housing: free along its axis over its stroke and a little more, room around it for two fingers.", "A connector that cannot be gripped is pulled out by its wires.", ["practice"], { check: "HRN-15" }),
      R("WH-21", "should", "Mate the housing of each end on its connector in the assembly, so that its envelope and the true exit of its wires are seen.", "A housing set beside its connector shows neither the room it takes nor where the wires really leave.", ["practice"], { check: "HRN-16" }),
      R("WH-14", "should", "Keep splices out of bends and at least two harness diameters from a breakout, staggered.", "A splice in a bend breaks; splices side by side swell the bundle.", ["nasa-8739-4"], { at: "7.2.35; 7.2.36; 7.2.37" }),
    ] },
    { id: "docs", title: "Formboard, wire list, BOM", rules: [
      R("WH-15", "must", "Issue the formboard with the branch lengths between ends and breakouts, the face of each connector with its ways numbered, the wire list and the harness BOM, from the same definition.", "The harness maker builds on the formboard: a length or a pin that differs between documents is a wrong harness.", ["practice"], { nocheck: "The tool writes the three documents from the same definition; that the sheet is complete is a review item, not a computed check." }),
      R("WH-16", "should", "Add a service loop at each end (about 30 mm) to the cut length of each wire.", "Without slack, a contact cannot be re-crimped and the connector is pulled when unplugged.", ["practice"]),
    ] },
  ],
  review: [
    "Every wire from a contact to a contact, one wire per contact, on the net of the board?",
    "Gauge against current, colours, spare ways plugged?",
    "Bend radius at least 3 × the bundle diameter, 10 × where there is room?",
    "A support at least every 150 mm, straight exits from the connectors?",
    "Clear of every part and edge, protected where it passes one?",
    "Every end in the housing of its header's series, mated in the assembly, room to unplug it?",
    "Formboard, wire list and BOM from the same definition, lengths with service loops?",
  ],
  deliverables: [
    "Formboard drawing: branch lengths, connector faces, labels, wire list and BOM on the sheet",
    "Wire list (from-to) as a CSV, Word or PDF",
    "Harness bill of materials: housings, contacts, wire by gauge and colour, coverings, ties, markers",
    "The harness routed in the assembly, attached to its connectors and clips (STEP)",
  ],
  gaps: [
    "IPC/WHMA-A-620 (workmanship classes, crimp acceptance) was not read; cited by designation.",
    "The bundle diameter uses a fill of 0.75 and a PVC wall of usage; the data sheet of the wire chosen gives its own diameter.",
    "No derating of the ampacity in a bundle or at higher ambient temperature is computed.",
    "The 150 mm span between supports is of usage; a product in vibration may ask for less.",
    "The room to unplug a housing (its stroke plus 5 mm, 8 mm around for the fingers) is of usage and checked on boxes, not on the true shapes.",
  ],
};
