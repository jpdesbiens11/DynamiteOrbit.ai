/* DynamiteOrbit.ai by DynamiteAgile — entry point: registers the tools, wires the global helpers, starts the shell. */

import { app, start, go } from "./core/app.js";
import { store } from "./core/store.js";
import { linkHook } from "./core/links.js";
import { syncTwins, fixMountFrame, refreshTwinComponents } from "./pcba/twin.js";
import { syncModuleConnectors } from "./core/board_mating.js";
import { syncBoardLibraries } from "./pcba/project_library.js";
import { syncBoardBlocks, registerDataBlocks, dataBlocksOf } from "./pcba/data_blocks.js";
import { followVariant } from "./core/variants.js";
import { syncHarnesses } from "./core/harness.js";
import { followAsmVariant } from "./core/asm_live.js";
import { LIBRARY } from "./pcba/library.js";
import { openPalette } from "./core/palette.js";
import { installImport, pickFile } from "./core/importer.js";
import "./modules/home.js";
import "./modules/shop.js";
import "./modules/shop_special.js";
import "./modules/interfaces.js";
import "./modules/parts.js";
import "./modules/fab.js";
import "./modules/maker_screens.js";
import "./modules/wood_buy.js";
import "./modules/cost.js";
import "./modules/extrusion.js";
import "./modules/pcb.js";
import "./modules/pcba.js";
import "./modules/elab.js";
import "./modules/hil_rig.js";
import "./modules/sw.js";
import "./modules/sw_req.js";
import "./modules/sw_verify.js";
import "./modules/sw_refs_ui.js";
import "./modules/reqs_page.js";
import "./modules/sw_io.js";
import "./modules/sw_missions.js";
import "./modules/sw_findings.js";
import "./modules/assembly.js";
import "./modules/physics.js";
import "./modules/media.js";
import "./modules/fea.js";
import "./modules/creepage.js";
import "./modules/dfx.js";
import "./modules/dfe.js";
import "./modules/drawings.js";
import "./modules/review.js";
import "./modules/mvp.js";
import "./modules/library.js";
import "./modules/levels_bar.js";
import "./modules/busbar.js";
import "./modules/harness.js";
import "./modules/flex.js";
import "./modules/labels.js";
import "./modules/render.js";
import "./modules/team.js";
import "./modules/plm.js";
import "./modules/history.js";
import "./modules/memory.js";
import "./modules/experience.js";
import "./modules/eco.js";
import "./modules/icd.js";
import "./modules/program.js";
import "./modules/sources.js";
import "./modules/lots.js";
import "./modules/skills.js";
import "./modules/backup.js";
import "./modules/report.js";
import "./modules/onshape.js";
import "./modules/help.js";
import "./modules/start.js";
import { connect, saveToDrive, openFromDrive } from "./modules/account.js";
import { gate } from "./core/gate.js";
import { installHistoryAuto } from "./core/history_auto.js";
import { session } from "./core/access.js";

store.hooks.push(linkHook);
installHistoryAuto();      // a restore point is posed by itself after every answer of an AI that is applied (core/history_auto.js)
const followAll = (p) => { for (const x of p.parts || []) followVariant(x); for (const a of p.assemblies || []) followAsmVariant(a); };
store.hooks.push(followAll); store.loaders.push(followAll);      // the variant in use of a part or of an assembly is alive : it follows its tree, in the step that changes it (core/variants.js)
store.hooks.push(syncBoardLibraries); store.loaders.push(syncBoardLibraries);
store.hooks.push(syncModuleConnectors); store.loaders.push(syncModuleConnectors);      // a module that declares its connectors : each header drawn by its series, its « Raccordement » (core/board_mating.js)
store.hooks.push(syncHarnesses); store.loaders.push(syncHarnesses);      // a harness part follows its definition, in the step that changes it (core/harness.js)
store.hooks.push(syncBoardBlocks); store.loaders.push(syncBoardBlocks);      // a board carries the blocks written as data that it uses (pcba/data_blocks.js)
const regBlocks = () => registerDataBlocks(dataBlocksOf(store.project)); store.on("project", regBlocks); store.on("change", regBlocks);      // and every screen sees them in the catalogue      // a board keeps a copy of the project components it uses, equal to the project library, in the step that changes either (pcba/project_library.js)
store.hooks.push((p, extra) => { if (extra && extra.board) syncTwins(p, LIBRARY, extra.board); });
store.loaders.push((p) => { for (const part of p.parts || []) if (part.family === "pcb") fixMountFrame(part); });      // a twin written before v0.332.0 drilled the mirror of its board's holes : put back in the frame of its interface when opened      // the mechanical twin of a board follows it, in the step that changes it (pcba/twin.js)
store.loaders.push((p) => { refreshTwinComponents(p, LIBRARY); });      // a twin written before v0.335.0 kept its connectors as boxes : its components given back from its board at the opening (pcba/twin.js)
app.openPalette = openPalette;
app.onImported = (r) => {
  if (!r || r.placed) return;      // placed : the screen that took it (the Assembly) keeps it where it is
  if (r.kind === "part" || r.kind === "step") { const p = store.part(r.id); go(`#/${p && p.family === "pcb" ? "pcb" : p && p.family === "extrusion" ? "extrusion" : p && p.harness ? "harness" : "parts"}/${encodeURIComponent(r.id)}`); }
  else if (r.kind === "assembly") go(`#/assembly/${encodeURIComponent(r.id)}`);
  else if (r.kind === "project") go(r.review ? "#/review" : "#/home");
  else if (r.kind === "profile") { app.pendingProfile = r.profile; go("#/extrusion/new"); }
};
app.pickFile = () => pickFile(app.onImported);
app.connect = connect; app.saveToDrive = saveToDrive; app.openFromDrive = openFromDrive;
app.firstDesign = (seed) => import("./modules/first_design.js").then((m) => m.openFirstDesign(seed));      // a detailed description, an interview led by an AI, a first complete design to review
app.aiLoop = (key, more) => (key && /^dfe:/.test(key) && app.dfeAi ? Promise.resolve(app.dfeAi()) : null) || (key && /^memory:/.test(key) && app.memoryAi ? Promise.resolve(app.memoryAi()) : null) || (key && /^hil:/.test(key) ? import("./modules/hil_rig_ai.js").then((m) => m.openHilAi()) : null) || (key && /^skill:/.test(key) ? Promise.all([import("./modules/skills_io.js"), import("./skills/catalog.js")]).then(([m, c]) => c.loadSkill(key.slice(6)).then((sk) => m.openSkillAi(sk))) : null) || (key && /^sw:/.test(key) ? import("./modules/sw_ai.js").then((m) => m.openSwAi(key)) : null) || import("./modules/ai_loop.js").then((m) => (key ? m.openAiLoopFor(key, more) : m.openCurrentAiLoop()));     // from any screen : the artefact it shows goes to an AI and comes back
installImport(app.onImported);
// On this machine the application opens at once. Hosted: approved Google accounts only, and their own Google Drive is the store.
gate().then((who) => { if (who && !who.local && session.fs) store.useDrive(session.fs); return start(); });
