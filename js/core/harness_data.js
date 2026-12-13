/* DynamiteOrbit.ai — what a wire harness is made of, and where each number comes from (JP, 6 décembre 2026 : « mettre les harnais entre
   les connecteurs et les sensors et le PCBA… ils seront des pièces à part entière comme mes employés font habituellement »).
   Every number here says how it was read : the AWG table and its ampacity from a public page opened and read, the bend radii and the
   spacing of ties from the public NASA workmanship standard (its PDF opened and read), the rest of usage — said so, to check on the
   data sheet of the wire, the tie, the clip. IPC/WHMA-A-620 (the industry standard of cable and harness assemblies) is paid and not
   read : nothing here comes from it. Pure. */

/** The sources this file read, by id (their lines in core/methods.js : harness-awg, harness-nasa, harness-usage). */
export const HARNESS_SOURCES = {
  awg: { title: "American wire gauge — Wikipedia", url: "https://en.wikipedia.org/wiki/American_wire_gauge", how: "page",
    says: "La formule d = 0,127 mm × 92^((36 − n)/39), le diamètre et la section du conducteur de AWG 10 à 28 ; l'intensité admissible d'un conducteur de cuivre isolé, à 60 / 75 / 90 °C, « for enclosed wire at 30 °C ambient… or for single unbundled wires in equipment for 16 AWG and thinner »." },
  nasa: { title: "NASA-STD-8739.4A (Change 4, 2022) — Workmanship standard for crimping, interconnecting cables, harnesses, and wiring", url: "https://standards.nasa.gov/standard/NASA/NASA-STD-87394", how: "read",
    says: "Tableau 7-1 : rayon de courbure d'un harnais terminé — optimal 10 × OD, minimal 3 × OD (AWG 10 et plus fins, sans câble coaxial), 6 × OD (avec coaxial ou AWG 8 et plus gros), 10 × OD (fils isolés au polyimide). Tableau 9-1 : distance maximale entre deux attaches du toron selon son diamètre (19,1 mm jusqu'à 6,4 mm ; 38,1 mm à 12,7 ; 50,8 mm à 25,4 ; 76,2 mm au-delà) ; 9.6.2 : une attache de chaque côté d'un embranchement ; 7.2.20 et 7.2.28 : les fils qui sortent d'un connecteur sont soulagés." },
  usage: { title: "Usage des fabricants de harnais", url: null, how: "usual",
    says: "L'épaisseur d'isolant d'un fil de câblage PVC, le taux de remplissage d'un toron, la longueur de réserve (service loop), la portée entre deux supports fixés à la structure : valeurs d'usage, non lues dans une norme — la fiche du fil, du collier, du clip fait foi." },
};

/** The diameter of a copper conductor of gauge n, mm — the defining formula of the AWG (read : Wikipedia, « American wire gauge »). */
export const awgDiameter = (n) => 0.127 * Math.pow(92, (36 - n) / 39);
/** Its section, mm². */
export const awgArea = (n) => Math.PI / 4 * awgDiameter(n) ** 2;
/** The gauges the tool offers, from the heaviest. */
export const AWGS = [10, 12, 14, 16, 18, 20, 22, 24, 26, 28];
/** The current a copper conductor with plastic insulation carries, A — the 60 °C column of the page read (the most prudent : PVC hook-up
    wire is often rated 80 °C or 105 °C, its own column would give more). The page says : enclosed wire at 30 °C ambient, or one wire alone
    in equipment for 16 AWG and thinner. A bundle heats more : no derating is applied here, and it is said. */
export const AMPACITY_60C = { 10: 30, 12: 20, 14: 15, 16: 12, 18: 10, 20: 5, 22: 3, 24: 2.1, 26: 1.3, 28: 0.83 };
/** The 75 °C column of the same table, for a wire rated hotter. */
export const AMPACITY_75C = { 10: 35, 12: 25, 14: 20, 16: 16, 18: 14, 20: 11, 22: 7, 24: 3.5, 26: 2.2, 28: 1.4 };
/** The wall of a PVC hook-up wire, mm — of usage (not read) : the data sheet of the wire chosen gives its own outside diameter (`od` on the wire). */
export const WALL = { 10: 0.8, 12: 0.8, 14: 0.8, 16: 0.4, 18: 0.4, 20: 0.4, 22: 0.4, 24: 0.4, 26: 0.4, 28: 0.4 };
/** A stranded conductor is a little wider than a solid one of the same section : × 1.15, of usage. */
const STRAND = 1.15;
/** The outside diameter of an insulated wire, mm : the one typed on the wire, else the conductor, stranded, and its wall. */
export const wireOD = (w) => (Number(w && w.od) > 0 ? Number(w.od) : Math.round((awgDiameter(Number((w && w.awg) || 22)) * STRAND + 2 * (WALL[(w && w.awg) || 22] ?? 0.4)) * 100) / 100);

/** How full a bundle is : the share of its round section the wires fill. 0.9069 is the densest packing of equal circles (a fact of
    geometry) ; a real bundle, wires of several sizes laid by hand, is looser — 0.75 is of usage, said. The bundle diameter :
    D = √(Σ dᵢ² / fill), the round section that holds the sections of the wires at that fill. */
export const FILL = 0.75;
export const bundleDiameter = (ods, fill = FILL) => { const s = (ods || []).reduce((a, d) => a + d * d, 0); return s > 0 ? Math.round(Math.sqrt(s / fill) * 100) / 100 : 0; };

/** The minimum bend radius of a completed harness, × its outside diameter (NASA-STD-8739.4A, Table 7-1, read). The tool takes the
    MINIMUM column as the rule and says the optimum (10 × OD). */
export const BEND = { plain: { min: 3, best: 10, fr: "Harnais de fils AWG 10 et plus fins, sans câble coaxial" }, heavy: { min: 6, best: 10, fr: "Harnais avec câble coaxial ou fils AWG 8 et plus gros" }, polyimide: { min: 10, best: 15, fr: "Harnais avec fils isolés au polyimide" } };
/** The kind of a harness for its bend radius, from its wires. */
export const bendKind = (wires) => ((wires || []).some((w) => w.insulation === "polyimide") ? "polyimide" : (wires || []).some((w) => w.coax || Number(w.awg) <= 8) ? "heavy" : "plain");
/** The largest distance between two ties of the bundle, mm, by its diameter (NASA-STD-8739.4A, Table 9-1, read). Between the rows of the
    table, the next one up (the closer spacing) is kept. */
export const TIE_SPACING = [[6.4, 19.1], [12.7, 38.1], [25.4, 50.8], [Infinity, 76.2]];
export const tieSpacing = (D) => TIE_SPACING.find(([d]) => D <= d + 1e-9)[1];
/** The longest run of the harness between two supports fixed to the structure (a clip, a tie mount, a connector), mm — of usage, not
    read in a standard : the drawing of the product may ask for less (vibration). */
export const SPAN = 150;
/** The slack left at each end (service loop), mm — of usage : enough to unplug the connector and crimp a contact again. */
export const SERVICE = 30;
/** The straight run out of a connector before the first bend, × bundle diameter : the wires leave the housing in its axis, stress relieved
    (NASA-STD-8739.4A 7.2.20, read ; the length is a choice of the tool, said). */
export const LEAD = 2;

/** The colours of wire insulation, two-letter codes as IEC 60757 writes them — the letters read on the Wikipedia page « Electronic color code »
    (where they are those of IEC 60062) ; IEC 60757 itself is not read. */
export const COLORS = {
  BK: { label: "Black", fr: "Noir", hex: "#1f2328" }, BN: { label: "Brown", fr: "Brun", hex: "#7a4a24" }, RD: { label: "Red", fr: "Rouge", hex: "#d6332f" },
  OG: { label: "Orange", fr: "Orange", hex: "#ee8a32" }, YE: { label: "Yellow", fr: "Jaune", hex: "#f2c81b" }, GN: { label: "Green", fr: "Vert", hex: "#2f9e5b" },
  BU: { label: "Blue", fr: "Bleu", hex: "#2f6fd6" }, VT: { label: "Violet", fr: "Violet", hex: "#8a4fd6" }, GY: { label: "Grey", fr: "Gris", hex: "#8d939b" },
  WH: { label: "White", fr: "Blanc", hex: "#f4f4f2" }, PK: { label: "Pink", fr: "Rose", hex: "#ef8fb4" },
};
/** A colour of a wire : one code, or two for a stripe (« WH/RD » : white, red stripe). */
export const colorOf = (code) => { const [a, b] = String(code || "").toUpperCase().split("/"); return { main: COLORS[a] || null, stripe: b ? COLORS[b] || null : null }; };

/** The coverings of a bundle : a trade name, its French gloss, what it is for. Of usage. */
export const COVERINGS = {
  sleeve: { label: "Braided sleeve", fr: "Gaine tressée", text: "Protège de l'abrasion, laisse le toron souple", color: "#5b7fa6", extra: 0.6 },
  conduit: { label: "Corrugated conduit", fr: "Gaine annelée", text: "Protège des chocs et des arêtes, le toron y glisse", color: "#3e4a56", extra: 2.4 },
  tape: { label: "Harness tape", fr: "Ruban de harnais", text: "Tient le toron et le protège peu ; le plus léger", color: "#2b2f35", extra: 0.3 },
  heatshrink: { label: "Heat-shrink tubing", fr: "Gaine thermorétractable", text: "Rétractée sur un bout : une sortie de connecteur, un embranchement, une épissure", color: "#2b2f35", extra: 0.5 },
};
/** What else a harness takes, line by line in its bill of materials (of usage) : one contact per wire end, one marker per end. */
export const SUNDRIES = { contact: { label: "Crimp contact", fr: "Contact à sertir" }, ferrule: { label: "Insulated wire ferrule", fr: "Embout de câblage isolé" }, marker: { label: "Wire marker sleeve", fr: "Manchon de repérage" }, tie: { label: "Cable tie", fr: "Collier de serrage" } };

/** The ferrule a wire takes on a screw terminal, of usage (no ferrule standard was read — DIN 46228-4 not read) : one insulated ferrule per wire,
    sized to its section, its metal sleeve as long as the stripped length — 8 mm up to 1,5 mm² (AWG 16), 10 mm above ; the sheet of the terminal
    block and of the ferrule have the say. */
export const FERRULE = { strip: (area) => (area <= 1.5 ? 8 : 10), basis: "D'usage : un embout isolé par fil, à la section du fil ; longueur dénudée = longueur du tube, 8 mm jusqu'à 1,5 mm², 10 mm au-delà. DIN 46228-4 n'est pas lue ; la fiche du bornier et celle de l'embout font foi." };
