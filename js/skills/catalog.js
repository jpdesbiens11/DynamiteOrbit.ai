/* DynamiteOrbit.ai — the catalogue of the Skills (JP, 1er décembre 2026 : « un bouton "Skill" pour chaque module de DynamiteOrbit.ai, pour voir
   et lire les règles que l'IA doit suivre pour bâtir les artéfacts… et même ajouter des règles… pour les bonifier et traduire notre expertise
   dans nos propres designs IA + humain » ; « there needs to be an export/import or EDIT functions to manage the skill content »).
   A skill is the rule book of a trade : what the AI follows when it writes an artefact of a module, and what an expert reads, edits and
   extends. This file says which skills exist, their place (discipline, colour, pictogram) and which screens use them ; the rules themselves
   are in skills/data/<id>.js, loaded when asked (loadSkill). Pure : no page. */

/** The two families of the skills (JP, 6 décembre 2026 : « réorganiser les skills par procédés… impression 3D plastique et métal, PCB, assemblage
    PCBA, etc. et le reste par sujet clé de l'industrie (test HIL, SW design embarqué, écriture des requis, etc.) ») : a PROCESS skill holds what a
    process asks of the design (DFM, tooling, tolerances of the process) ; a TOPIC skill holds a key subject of the industry, whatever the process. */
export const SKILL_FAMILIES = [
  { id: "process", label: "Procédés", icon: "cast", color: "#b45309", tip: "Un skill par procédé de l'outil : ce que le procédé demande à la conception" },
  { id: "topic", label: "Sujets", icon: "report", color: "#475569", tip: "Les sujets clés de l'industrie, quel que soit le procédé" },
];
/** The groups, each in its family : the processes by nature (mechanical, then the board), the topics by discipline as the top bar groups them
    (core/app.js NAV) — the same colours and pictograms. */
export const SKILL_GROUPS = [
  { id: "forming", family: "process", label: "Usinage, tôle, découpe, extrusion", icon: "mill", color: "#2563eb" },
  { id: "casting", family: "process", label: "Moulage et fonderie", icon: "cast", color: "#d97706" },
  { id: "additive", family: "process", label: "Fabrication additive", icon: "print3d", color: "#be185d" },
  { id: "board", family: "process", label: "Carte électronique", icon: "pcb", color: "#15803d" },
  { id: "wiring", family: "process", label: "Câblage et harnais", icon: "link", color: "#0f766e" },
  { id: "wood", family: "process", label: "Bois", icon: "saw", color: "#a16207" },
  { id: "mech", family: "topic", label: "Mécanique", icon: "part", color: "#2563eb" },
  { id: "elec", family: "topic", label: "Électronique", icon: "chip", color: "#16a34a" },
  { id: "soft", family: "topic", label: "Logiciel", icon: "code", color: "#0891b2" },
  { id: "product", family: "topic", label: "Produit", icon: "report", color: "#7c3aed" },
];

const K = (id, group, prefix, icon, title, fr, screens) => ({ id, group, prefix, icon, title, fr, screens, ready: true });
/** The topic skills : id (its file, and « orbit-<id> » as an agent skill), the prefix of its rule ids, its pictogram, its English title (the trade's
    words, like the rules), its French name for the screens, and the screens (keys of the address) that use it — the first skill of a screen
    is the one its button opens. */
const TOPICS = [
  K("mech-parts", "mech", "MP", "part", "Mechanical part design for manufacturing (DFM) and process plan", "Pièces et procédés", ["shop", "parts", "interfaces", "process", "extrusion", "library", "busbar", "flex", "fab", "dfx"]),
  K("assembly", "mech", "ASM", "assembly", "Assembly design: DFA, interfaces, fasteners, tolerance stack-ups", "Assemblage", ["assembly", "labels", "render", "interfaces", "dfx", "harness"]),
  K("drawings", "mech", "DWG", "drawing", "Technical drawings, GD&T and part documentation", "Dessins et GD&T", ["drawings"]),
  K("simulation", "mech", "SIM", "physics", "Engineering analysis: hand calculations and FEA", "Calcul et simulation", ["physics", "fea", "media"]),
  K("pcba-circuit", "elec", "PCC", "chip", "Schematic and circuit design of a PCBA", "Schéma et circuit", ["pcba"], true),
  K("pcba-layout", "elec", "PCL", "pcb", "PCB layout, DFM, DFA, DFT and fabrication package", "Layout, fabrication et commande", ["pcb", "pcba", "dfx"]),
  K("isolation", "elec", "ISO", "creepage", "Electrical isolation: creepage and clearance", "Isolation", ["creepage"]),
  K("lab-bringup", "elec", "LAB", "sensor", "Board bring-up and functional lab tests", "Labo et mise en route", ["elab", "bench"]),
  K("hil", "elec", "HIL", "power", "Hardware-in-the-loop rig and system test bench", "HIL rig et banc système", ["hilrig", "bench"]),
  K("embedded-sw", "soft", "SW", "code", "Embedded software architecture, design and C coding", "Logiciel embarqué", ["swio", "swarch", "sw", "swcode", "swref", "swrel"]),
  K("sw-verification", "soft", "SWV", "check", "Software verification: requirements-based tests, missions, MIL / SIL / HIL", "Vérification du logiciel", ["swmis", "swsim", "swfind", "swtest", "swrel"]),
  K("requirements", "product", "REQ", "report", "Writing and managing product requirements", "Exigences", ["mreq", "ereq", "lreq", "swreq", "icd"]),
  K("design-review", "product", "REV", "flag", "Design reviews, configuration management and revisions", "Revues et révisions", ["review", "report", "plm", "mvp", "program"]),
  K("dfe-lca", "product", "LCA", "leaf", "Design for environment: life-cycle assessment", "DFE · cycle de vie", ["dfe"]),
  K("co-design", "product", "CD", "sparkle", "AI + human co-design with DynamiteOrbit.ai", "Co-conception IA + humain", ["history", "memory", "experience", "eco", "backup", "team", "sources", "lots"]),
];
/** The process skills, one per process of the tool (cad/materials.js PROCESSES ; a board : pcb, then its assembly) — written step by step
    (the programme of 6 December : the frame, then injection and HPDC, then sand, LPDC and gravity, then the others). `ready` : its rule book is
    in skills/data ; a skill not ready yet is shown « à venir » and no artefact follows it. Two neighbouring processes share a skill when their
    rules are nearly all the same (milling and turning, aluminium and plastic extrusion, FDM / MJF / SLA). */
const P = (id, group, prefix, icon, title, fr, processes, ready = false) => ({ id, group, prefix, icon, title, fr, processes, screens: [], ready });
export const PROCESS_PLAN = [
  P("cnc-machining", "forming", "MCH", "mill", "CNC machining: milling and turning", "Usinage CNC", ["cnc_milling", "cnc_turning"], true),
  P("sheet-metal", "forming", "SHT", "bend", "Sheet metal: cutting, bending, hardware", "Tôlerie pliée", ["sheet_metal"], true),
  P("laser-cutting", "forming", "LZR", "laser", "Precision laser and waterjet cutting", "Découpe laser", ["laser_cut"], true),
  P("extrusion", "forming", "XTR", "extrusion", "Extrusion: aluminium and plastic profiles", "Extrusion", ["extrusion_al", "extrusion_plastic"], true),
  P("injection-molding", "casting", "IM", "cast", "Plastic injection molding", "Injection plastique", ["injection_molding"], true),
  P("hpdc", "casting", "HPDC", "cast", "High pressure die casting (HPDC)", "Fonderie sous pression (HPDC)", ["die_casting"], true),
  P("sand-casting", "casting", "SC", "cast", "Sand casting", "Moulage au sable", ["sand_casting"], true),
  P("lpdc", "casting", "LPDC", "cast", "Low pressure die casting (LPDC)", "Fonderie basse pression (LPDC)", ["lp_die_casting"], true),
  P("permanent-mold", "casting", "PMC", "cast", "Gravity permanent mold casting", "Coquille par gravité", ["permanent_mold"], true),
  P("am-polymer", "additive", "AMP", "print3d", "Polymer additive manufacturing: FDM, SLA, SLS / MJF", "Impression 3D polymère", ["fdm", "mjf", "sla"], true),
  P("am-metal", "additive", "AMM", "print3d", "Metal additive manufacturing: laser powder bed fusion", "Impression 3D métal", ["lpbf"], true),
  P("pcb-fab", "board", "PCB", "pcb", "Bare PCB fabrication: stack-up, finish, impedance, panel", "Fabrication du PCB", ["pcb"], true),
  P("pcba-assembly", "board", "PCA", "chip", "PCBA assembly: SMT, THT, inspection, coating", "Assemblage du PCBA", ["pcba"], true),
  P("woodworking", "wood", "WOOD", "saw", "Woodworking: solid wood and panels, saw, drill, router", "Travail du bois", ["woodworking"], true),
  P("wire-harness", "wiring", "WH", "link", "Wire harness: routing, wires, formboard, harness BOM", "Harnais de fils", ["harness"], true),
];
/** Every skill a person can open : the topics, then the process skills whose rule book is written. */
export const SKILLS = [...TOPICS, ...PROCESS_PLAN.filter((s) => s.ready)];
export const skillMeta = (id) => SKILLS.find((s) => s.id === id) || null;
/** A skill of the catalogue, ready or still to come. */
export const plannedMeta = (id) => SKILLS.find((s) => s.id === id) || PROCESS_PLAN.find((s) => s.id === id) || null;
export const groupOf = (id) => { const s = plannedMeta(id); return (s && SKILL_GROUPS.find((g) => g.id === s.group)) || SKILL_GROUPS[SKILL_GROUPS.length - 1]; };
export const familyOf = (id) => SKILL_FAMILIES.find((f) => f.id === groupOf(id).family) || SKILL_FAMILIES[1];
/** The process skill of a process of the tool, ready or not (null : a purchased part, an unknown process). */
export const processSkillOf = (process) => PROCESS_PLAN.find((s) => s.processes.includes(process)) || null;
/** The skills a screen uses, the one its button opens first. key : the first word of the address. → [meta] */
export const skillsFor = (key) => SKILLS.filter((s) => s.screens.includes(key)).sort((a, b) => a.screens.indexOf(key) - b.screens.indexOf(key) || SKILLS.indexOf(a) - SKILLS.indexOf(b));
const ready = (id) => !!skillMeta(id);
/** The process skills an artefact follows : a part, the skill of its process (part.process) ; a board, the bare PCB then its assembly. → [ids] */
export function processSkillsOf(kind, id, project) {
  if (!project) return [];
  if (kind === "part") { const p = (project.parts || []).find((x) => x.id === id), s = p && processSkillOf(p.process); return s && ready(s.id) ? [s.id] : []; }
  if (kind === "board") return ["pcb-fab", "pcba-assembly"].filter(ready);
  return [];
}
/** The skills an artefact handed to an AI follows, from its key in the common loop (modules/ai_loop.js : part:, assembly:, board:, drawing:,
    case:, iso:) — the skill of its process first (when the project is given and the skill is written), then the topics. */
export function skillsOfTarget(key, project) {
  const [k, ...rest] = String(key || "").split(":"), id = rest.join(":");
  const topics = ({ part: ["mech-parts"], assembly: ["assembly"], board: ["pcba-circuit", "pcba-layout"], drawing: ["drawings"], case: ["simulation"], iso: ["isolation"], dfe: ["dfe-lca"], sw: ["embedded-sw", "sw-verification"], hil: ["hil"], memory: ["co-design"], project: ["co-design"] })[k] || [];
  const proc = processSkillsOf(k, id, project);
  return k === "board" ? [...topics, ...proc] : [...proc, ...topics];
}
/** The screens whose address names an artefact in its first argument : the button « Skill » of such a screen adds the skill of its process. */
export const ARTEFACT_SCREENS = { parts: "part", fab: "part", process: "part", extrusion: "part", busbar: "part", flex: "part", harness: "part", pcba: "board", pcb: "board", elab: "board" };

/** Where the rules of an industry skill have moved (JP, 6 décembre 2026 : the skills by process ; « les règles qui existent ne se perdent pas :
    elles changent de skill, avec leur id ancien dans la table »). old rule id → [skill, new rule id] ; and a section of the old skill → the
    skill that takes it. Read by core/skills.js : a house rule of a project that bonifies an old id, an old id put Off, a house rule written in a
    section that left — each finds its rule in the new skill. Filled as the process skills are written. */
export const RULE_MOVES = {
  /* v0.319.0 : fabrication and assembly leave pcba-layout for pcb-fab and pcba-assembly (PCL-117 the day after) */
  "PCL-117": ["pcb-fab", "PCB-28"],
  "PCL-05": ["pcb-fab", "PCB-01"],
  "PCL-06": ["pcb-fab", "PCB-02"],
  "PCL-07": ["pcb-fab", "PCB-03"],
  "PCL-10": ["pcb-fab", "PCB-04"],
  "PCL-12": ["pcb-fab", "PCB-05"],
  "PCL-13": ["pcb-fab", "PCB-06"],
  "PCL-14": ["pcb-fab", "PCB-07"],
  "PCL-15": ["pcb-fab", "PCB-08"],
  "PCL-16": ["pcb-fab", "PCB-09"],
  "PCL-63": ["pcb-fab", "PCB-10"],
  "PCL-64": ["pcb-fab", "PCB-11"],
  "PCL-65": ["pcb-fab", "PCB-12"],
  "PCL-66": ["pcb-fab", "PCB-13"],
  "PCL-67": ["pcb-fab", "PCB-14"],
  "PCL-68": ["pcb-fab", "PCB-15"],
  "PCL-69": ["pcb-fab", "PCB-16"],
  "PCL-70": ["pcb-fab", "PCB-17"],
  "PCL-71": ["pcb-fab", "PCB-18"],
  "PCL-56": ["pcb-fab", "PCB-19"],
  "PCL-87": ["pcb-fab", "PCB-20"],
  "PCL-92": ["pcb-fab", "PCB-21"],
  "PCL-93": ["pcb-fab", "PCB-22"],
  "PCL-94": ["pcb-fab", "PCB-23"],
  "PCL-95": ["pcb-fab", "PCB-24"],
  "PCL-96": ["pcb-fab", "PCB-25"],
  "PCL-97": ["pcb-fab", "PCB-26"],
  "PCL-101": ["pcb-fab", "PCB-27"],
  "PCL-22": ["pcba-assembly", "PCA-01"],
  "PCL-23": ["pcba-assembly", "PCA-02"],
  "PCL-24": ["pcba-assembly", "PCA-03"],
  "PCL-25": ["pcba-assembly", "PCA-04"],
  "PCL-26": ["pcba-assembly", "PCA-05"],
  "PCL-80": ["pcba-assembly", "PCA-06"],
  "PCL-76": ["pcba-assembly", "PCA-07"],
  "PCL-72": ["pcba-assembly", "PCA-08"],
  "PCL-73": ["pcba-assembly", "PCA-09"],
  "PCL-74": ["pcba-assembly", "PCA-10"],
  "PCL-75": ["pcba-assembly", "PCA-11"],
  "PCL-77": ["pcba-assembly", "PCA-12"],
  "PCL-78": ["pcba-assembly", "PCA-13"],
  "PCL-79": ["pcba-assembly", "PCA-14"],
  "PCL-81": ["pcba-assembly", "PCA-15"],
  "PCL-89": ["pcba-assembly", "PCA-16"],
  "PCL-98": ["pcba-assembly", "PCA-17"],
  "PCL-99": ["pcba-assembly", "PCA-18"],
  "PCL-100": ["pcba-assembly", "PCA-19"],
  "PCL-103": ["pcba-assembly", "PCA-20"],
  "PCL-104": ["pcba-assembly", "PCA-21"],
  "PCL-105": ["pcba-assembly", "PCA-22"],
  "PCL-106": ["pcba-assembly", "PCA-23"],
  /* v0.318.0 : machining, sheet metal, cutting, extrusion and printing leave mech-parts for their process skill */
  "MP-20": ["cnc-machining", "MCH-01"],
  "MP-21": ["cnc-machining", "MCH-02"],
  "MP-22": ["cnc-machining", "MCH-03"],
  "MP-23": ["cnc-machining", "MCH-04"],
  "MP-24": ["cnc-machining", "MCH-05"],
  "MP-25": ["cnc-machining", "MCH-06"],
  "MP-26": ["cnc-machining", "MCH-07"],
  "MP-27": ["cnc-machining", "MCH-08"],
  "MP-28": ["cnc-machining", "MCH-09"],
  "MP-29": ["cnc-machining", "MCH-10"],
  "MP-30": ["cnc-machining", "MCH-11"],
  "MP-31": ["cnc-machining", "MCH-12"],
  "MP-32": ["cnc-machining", "MCH-13"],
  "MP-33": ["sheet-metal", "SHT-01"],
  "MP-34": ["sheet-metal", "SHT-02"],
  "MP-35": ["sheet-metal", "SHT-03"],
  "MP-36": ["sheet-metal", "SHT-04"],
  "MP-37": ["sheet-metal", "SHT-05"],
  "MP-38": ["sheet-metal", "SHT-06"],
  "MP-39": ["sheet-metal", "SHT-07"],
  "MP-40": ["sheet-metal", "SHT-08"],
  "MP-41": ["sheet-metal", "SHT-09"],
  "MP-42": ["sheet-metal", "SHT-10"],
  "MP-43": ["sheet-metal", "SHT-11"],
  "MP-44": ["sheet-metal", "SHT-12"],
  "MP-45": ["sheet-metal", "SHT-13"],
  "MP-46": ["laser-cutting", "LZR-01"],
  "MP-47": ["laser-cutting", "LZR-02"],
  "MP-48": ["laser-cutting", "LZR-03"],
  "MP-49": ["laser-cutting", "LZR-04"],
  "MP-50": ["laser-cutting", "LZR-05"],
  "MP-51": ["laser-cutting", "LZR-06"],
  "MP-52": ["laser-cutting", "LZR-07"],
  "MP-53": ["laser-cutting", "LZR-08"],
  "MP-76": ["extrusion", "XTR-01"],
  "MP-77": ["extrusion", "XTR-02"],
  "MP-78": ["extrusion", "XTR-03"],
  "MP-79": ["extrusion", "XTR-04"],
  "MP-80": ["extrusion", "XTR-05"],
  "MP-81": ["extrusion", "XTR-06"],
  "MP-82": ["extrusion", "XTR-07"],
  "MP-83": ["extrusion", "XTR-08"],
  "MP-84": ["am-polymer", "AMP-01"],
  "MP-85": ["am-polymer", "AMP-02"],
  "MP-86": ["am-polymer", "AMP-03"],
  "MP-87": ["am-polymer", "AMP-04"],
  "MP-88": ["am-polymer", "AMP-05"],
  "MP-89": ["am-polymer", "AMP-06"],
  "MP-90": ["am-polymer", "AMP-07"],
  "MP-91": ["am-polymer", "AMP-08"],
  "MP-92": ["am-metal", "AMM-01"],
  /* v0.314.0 : injection molding and HPDC leave mech-parts for their process skill */
  "MP-54": ["injection-molding", "IM-01"],
  "MP-55": ["injection-molding", "IM-02"],
  "MP-56": ["injection-molding", "IM-04"],
  "MP-57": ["injection-molding", "IM-07"],
  "MP-58": ["injection-molding", "IM-09"],
  "MP-59": ["injection-molding", "IM-03"],
  "MP-60": ["injection-molding", "IM-14"],
  "MP-61": ["injection-molding", "IM-19"],
  "MP-62": ["injection-molding", "IM-20"],
  "MP-63": ["injection-molding", "IM-21"],
  "MP-64": ["injection-molding", "IM-11"],
  "MP-65": ["injection-molding", "IM-23"],
  "MP-66": ["injection-molding", "IM-24"],
  "MP-67": ["hpdc", "HPDC-01"],
  "MP-68": ["hpdc", "HPDC-04"],
  "MP-69": ["hpdc", "HPDC-03"],
  "MP-70": ["hpdc", "HPDC-10"],
  "MP-71": ["hpdc", "HPDC-12"],
  "MP-72": ["hpdc", "HPDC-11"],
  "MP-73": ["hpdc", "HPDC-15"],
  "MP-74": ["hpdc", "HPDC-13"],
  "MP-75": ["hpdc", "HPDC-07"],
};
export const SECTION_MOVES = { "mech-parts/injection-molding": "injection-molding", "mech-parts/die-casting": "hpdc", "mech-parts/cnc-milling": "cnc-machining", "mech-parts/cnc-turning": "cnc-machining", "mech-parts/sheet-metal": "sheet-metal", "mech-parts/laser-waterjet": "laser-cutting", "mech-parts/extrusion": "extrusion", "mech-parts/additive": "am-polymer", "pcba-layout/stackup": "pcb-fab", "pcba-layout/dfm": "pcb-fab", "pcba-layout/dfa": "pcba-assembly", "pcba-layout/jlc-order": "pcba-assembly" };

const cache = new Map();
/** The whole skill — its sources, sections, rules, review checklist, deliverables and gaps — with its place from the catalogue. → Promise<skill> */
export function loadSkill(id) {
  const meta = skillMeta(id); if (!meta) return Promise.reject(new Error(`Skill inconnu : ${id}`));
  if (!cache.has(id)) cache.set(id, import(`./data/${id}.js`).then((m) => ({ ...m.default, ...meta })));
  return cache.get(id);
}
const frCache = new Map();
/** Its words in French, to read (skills/fr/<id>.js : rules, sections, review, deliverables, gaps) ; null when it has none. → Promise<fr | null> */
export function loadSkillFr(id) {
  if (!skillMeta(id)) return Promise.resolve(null);
  if (!frCache.has(id)) frCache.set(id, import(`./fr/${id}.js`).then((m) => m.default).catch(() => null));
  return frCache.get(id);
}
/** Several skills ; one that cannot be read is left out (the others still go). → Promise<[skill]> */
export const loadSkills = (ids) => Promise.allSettled([...new Set(ids || [])].filter(skillMeta).map(loadSkill)).then((r) => r.filter((x) => x.status === "fulfilled").map((x) => x.value));
