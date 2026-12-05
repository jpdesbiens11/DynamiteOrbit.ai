/* DynamiteOrbit.ai — the catalogue of the Skills (JP, 1er décembre 2026 : « un bouton "Skill" pour chaque module de DynamiteOrbit.ai, pour voir
   et lire les règles que l'IA doit suivre pour bâtir les artéfacts… et même ajouter des règles… pour les bonifier et traduire notre expertise
   dans nos propres designs IA + humain » ; « there needs to be an export/import or EDIT functions to manage the skill content »).
   A skill is the rule book of a trade : what the AI follows when it writes an artefact of a module, and what an expert reads, edits and
   extends. This file says which skills exist, their place (discipline, colour, pictogram) and which screens use them ; the rules themselves
   are in skills/data/<id>.js, loaded when asked (loadSkill). Pure : no page. */

/** The disciplines, as the top bar groups them (core/app.js NAV) : the same colours and pictograms. */
export const SKILL_GROUPS = [
  { id: "mech", label: "Mécanique", icon: "part", color: "#2563eb" },
  { id: "elec", label: "Électronique", icon: "chip", color: "#16a34a" },
  { id: "soft", label: "Logiciel", icon: "code", color: "#0891b2" },
  { id: "product", label: "Produit", icon: "report", color: "#7c3aed" },
];

const K = (id, group, prefix, icon, title, fr, screens) => ({ id, group, prefix, icon, title, fr, screens });
/** Every skill : id (its file, and « orbit-<id> » as an agent skill), the prefix of its rule ids, its pictogram, its English title (the trade's
    words, like the rules), its French name for the screens, and the screens (keys of the address) that use it — the first skill of a screen
    is the one its button opens. */
export const SKILLS = [
  K("mech-parts", "mech", "MP", "part", "Mechanical part design for manufacturing (DFM) and process plan", "Pièces et procédés", ["shop", "parts", "interfaces", "process", "extrusion", "library", "busbar", "flex", "fab", "dfx"]),
  K("assembly", "mech", "ASM", "assembly", "Assembly design: DFA, interfaces, fasteners, tolerance stack-ups", "Assemblage", ["assembly", "labels", "render", "interfaces", "dfx"]),
  K("drawings", "mech", "DWG", "drawing", "Technical drawings, GD&T and part documentation", "Dessins et GD&T", ["drawings"]),
  K("simulation", "mech", "SIM", "physics", "Engineering analysis: hand calculations and FEA", "Calcul et simulation", ["physics", "fea", "media"]),
  K("pcba-circuit", "elec", "PCC", "chip", "Schematic and circuit design of a PCBA", "Schéma et circuit", ["pcba"]),
  K("pcba-layout", "elec", "PCL", "pcb", "PCB layout, DFM, DFA, DFT and fabrication package", "Layout, fabrication et commande", ["pcb", "pcba", "dfx"]),
  K("isolation", "elec", "ISO", "creepage", "Electrical isolation: creepage and clearance", "Isolation", ["creepage"]),
  K("lab-bringup", "elec", "LAB", "sensor", "Board bring-up and functional lab tests", "Labo et mise en route", ["elab", "bench"]),
  K("hil", "elec", "HIL", "power", "Hardware-in-the-loop rig and system test bench", "HIL rig et banc système", ["hilrig", "bench"]),
  K("embedded-sw", "soft", "SW", "code", "Embedded software architecture, design and C coding", "Logiciel embarqué", ["swio", "swarch", "sw", "swcode", "swref", "swrel"]),
  K("sw-verification", "soft", "SWV", "check", "Software verification: requirements-based tests, missions, MIL / SIL / HIL", "Vérification du logiciel", ["swmis", "swsim", "swfind", "swtest", "swrel"]),
  K("requirements", "product", "REQ", "report", "Writing and managing product requirements", "Exigences", ["mreq", "ereq", "lreq", "swreq", "icd"]),
  K("design-review", "product", "REV", "flag", "Design reviews, configuration management and revisions", "Revues et révisions", ["review", "report", "plm", "mvp"]),
  K("dfe-lca", "product", "LCA", "leaf", "Design for environment: life-cycle assessment", "DFE · cycle de vie", ["dfe"]),
  K("co-design", "product", "CD", "sparkle", "AI + human co-design with DynamiteOrbit.ai", "Co-conception IA + humain", ["history", "memory", "eco", "backup", "team"]),
];
export const skillMeta = (id) => SKILLS.find((s) => s.id === id) || null;
export const groupOf = (id) => { const s = skillMeta(id); return (s && SKILL_GROUPS.find((g) => g.id === s.group)) || SKILL_GROUPS[3]; };
/** The skills a screen uses, the one its button opens first. key : the first word of the address. → [meta] */
export const skillsFor = (key) => SKILLS.filter((s) => s.screens.includes(key)).sort((a, b) => a.screens.indexOf(key) - b.screens.indexOf(key) || SKILLS.indexOf(a) - SKILLS.indexOf(b));
/** The skills an artefact handed to an AI follows, from its key in the common loop (modules/ai_loop.js : part:, assembly:, board:, drawing:, case:, iso:). */
export function skillsOfTarget(key) {
  const k = String(key || "").split(":")[0];
  return ({ part: ["mech-parts"], assembly: ["assembly"], board: ["pcba-circuit", "pcba-layout"], drawing: ["drawings"], case: ["simulation"], iso: ["isolation"], dfe: ["dfe-lca"], sw: ["embedded-sw", "sw-verification"], hil: ["hil"], memory: ["co-design"], project: ["co-design"] })[k] || [];
}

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
