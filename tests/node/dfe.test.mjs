/* DFE (Design for Environment) — the life cycle assessment of the product (JP, 28 novembre 2026 : « une page DFE après DFX… l'analyse des GES des
   matières premières, de la transformation et des procédés spéciaux, de l'assemblage, de la fin de vie, second use et recyclage ; un tag eco,
   une poubelle, un biohazard ; un tableau synthèse en commençant ; une dernière section de références, citées ; un export vers l'IA, un prompt,
   une fonction pour ramener le résultat » ; puis « un rapport .docx / pdf, un pptx des findings et recommandations, la vue des highlights »).
     node --test tests/node/dfe.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { kernel } from "./kernel_helper.mjs";
import { buildPart } from "../../web/js/cad/build.js";
import { STAGES, TAGS, LCA_TERMS, studyOf, scopeOf, lcaInventory, lcaTotals, lcaSynthesis, massOfBuilt, setSetting, setLine, dropLine, validate } from "../../web/js/core/lca.js";
import { lcaAlternatives, lcaFindings, lcaRecommendations, lcaGuide } from "../../web/js/core/lca_findings.js";
import { lcaFiles, lcaPrompt, readLcaAnswer, lcaPlan, applyLcaAnswer, LCA_FORMAT, ANSWER_EXAMPLE } from "../../web/js/core/lca_ai.js";
import { lcaReport, lcaDocModel, lcaSlides, drawStages, drawHotspots, drawCycle, drawTags, drawAlternatives, drawBanner, figureOf } from "../../web/js/core/lca_doc.js";
import { LCA_ICONS, STAGE_ICON, spriteOf, drawIcon } from "../../web/js/core/lca_icons.js";
import { REFS, refById, refList, cite } from "../../web/js/core/lca_refs.js";
import { EOL, MAT } from "../../web/js/core/lca_data.js";
import { METHOD_HOW, methodProblems, METHODS } from "../../web/js/core/methods.js";
import { snapshotLists, journalChange, revertEntry } from "../../web/js/core/ai_door.js";
import { NEWS } from "../../web/js/core/whats_new.js";
import { NAV, APP_VERSION } from "../../web/js/core/app.js";
import { aiTargetOf, stairOf } from "../../web/js/core/stairs.js";
import { glossary } from "../../web/js/core/terms.js";
import { docx } from "../../web/js/core/docx.js";
import { pdfDoc } from "../../web/js/core/pdfdoc.js";
import { pptx } from "../../web/js/core/pptx.js";
import { unzip } from "../../web/js/core/unzip.js";
import { SvgSheet } from "../../web/js/draw/svg.js";
import { toDwiz, fromDwiz } from "../../web/js/core/dwiz.js";

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
test("DFE : the iconography of the life cycle — a pictogram per stage and per tag, the same numbers on the screen (sprite) and in the documents", () => {
  for (const st of STAGES) assert.ok(LCA_ICONS[STAGE_ICON[st.id]], st.id); assert.ok(LCA_ICONS[STAGE_ICON.B] && LCA_ICONS.second, "use (out of the scope) and second life");
  const py = read("tools/sketch_icons.py"), nums = (t) => (t.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
  for (const k of Object.keys(LCA_ICONS)) {
    const name = spriteOf(k), at = py.indexOf(`"${name}": [`); assert.ok(at > 0, `${name} in tools/sketch_icons.py`);
    const end = py.indexOf("\n    \"", at + 3), text = py.slice(at + name.length + 4, end > 0 ? end : undefined).replace(/#.*$/gm, "");
    assert.deepEqual(nums(text), nums(JSON.stringify(LCA_ICONS[k])), `${name} : the same shape on the screen and in the documents`);
    for (const f of ["icons.svg", "icons-crisp.svg"]) assert.match(read(`web/img/${f}`), new RegExp(`id="i-${name}"`), `${f} ${name}`);
    for (const sh of LCA_ICONS[k]) for (const v of nums(JSON.stringify(sh.slice(1))).filter((v, i, a) => sh[0] !== "arc" || i < 4)) assert.ok(v >= -3 && v <= 21.5 + 1e-9, `${k} stays on its grid`);
  }
  const s = new SvgSheet({ width: 24, height: 24 }); drawIcon(s, "recycle", 0, 0, 24); assert.equal((s.toString().match(/<polyline/g) || []).length, 6, "three arcs and three heads");
});
