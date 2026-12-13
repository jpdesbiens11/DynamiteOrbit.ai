/* DynamiteOrbit.ai — the assembly instructions on the screen and on paper (core/assembly_notice.js) : the steps read in the centre of the
   « Liste d'achat » of an assembly, and the notice in PDF or Word, one picture per step. A picture is taken in a viewer out of sight (as the
   review report does) : the parts already placed in their own look, the new ones in orange, lifted along the way they arrive (the direction
   the solver explodes them) with a dashed line to their place ; every picture framed like the finished product, so that the steps read as
   one page after another. */

import { el, btn, toast, download, icon } from "../core/dom.js";
import { docMeta } from "../core/app.js";
import { Viewer } from "../core/viewer.js";
import { showAssembly } from "../core/asm_scene.js";
import { matMul, matTranslate, bboxTransform } from "../cad/vec.js";
import { noticeOf, noticeDoc } from "../core/assembly_notice.js";
import { pageVeil, underVeil } from "../core/busy.js";
import { pdfDoc } from "../core/pdfdoc.js";
import { docx } from "../core/docx.js";
import { store } from "../core/store.js";
import { finishText } from "../cad/wood_finish.js";
import { comesOf } from "../core/wood_lists.js";

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const FRESH = "#ea580c", W = 960, H = 720;
const centre = (b) => [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2];

/** The pictures : the finished product, then one per step. say(text, done, total). */
async function pictures(ctx, N, say) {
  const host = el("div", { style: { position: "fixed", left: "-4000px", top: "0", width: `${W}px`, height: `${H}px` } });
  document.body.append(host);
  const v = new Viewer(host, {}), out = { cover: null, steps: [] };
  try {
    showAssembly(v, ctx, { skipHidden: false }); v.setExplode(0); v.view("iso"); v.fit(1.35);
    const T = [v.target.x, v.target.y, v.target.z], span = v.span, size = Math.max(ctx.bbox[3] - ctx.bbox[0], ctx.bbox[4] - ctx.bbox[1], ctx.bbox[5] - ctx.bbox[2]);
    out.cover = v.snapshotJpeg(0.88);
    for (const s of N.steps) {
      say(`Image de l'étape ${s.n} / ${N.steps.length}`, s.n - 1, N.steps.length); await new Promise((r) => setTimeout(r));
      const shown = new Set(s.shown), fresh = new Set(s.fresh), lift = s.arrive ? size * 0.35 : 0, placements = { ...ctx.sol.placements };
      const paths = [];
      for (const id of fresh) {
        const d = (ctx.sol.explode || {})[id], P = placements[id], inst = ctx.asm.instances.find((i) => i.id === id);
        if (!lift || !d || !P || !inst || !(d[0] || d[1] || d[2])) continue;
        const n = Math.hypot(d[0], d[1], d[2]), move = [d[0] / n * lift, d[1] / n * lift, d[2] / n * lift];
        placements[id] = matMul(matTranslate(move), P);
        const b = ctx.built[inst.part]; if (b) { const c = centre(bboxTransform(b.bbox, P)); paths.push([[c[0] + move[0], c[1] + move[1], c[2] + move[2]], c]); }
      }
      v.clear(); v.clearOverlays("notice");
      showAssembly(v, { ...ctx, asm: { ...ctx.asm, instances: ctx.asm.instances.filter((i) => shown.has(i.id)) }, sol: { ...ctx.sol, placements } },
        { skipHidden: false, colorOf: (inst) => (fresh.has(inst.id) ? FRESH : null) });
      for (const p of paths) v.addPath(p, FRESH, "notice", 1, true);
      v.setExplode(0); v.view("iso"); v.focus(T, span);
      out.steps.push(v.snapshotJpeg(0.88));
    }
  } finally { v.dispose(); host.remove(); }
  return out;
}

/** The section of the screen : the steps, and the two documents. ctx : buildAssembly's ; asmDoc : the assembly ; nameOf(partId). */
export function noticeSection(ctx, asmDoc, nameOf) {
  const N = noticeOf(ctx.asm, ctx.built, { nameOf, finishOf: (id) => finishText(store.part(id) || {}), comesOf: (id) => { const s = store.part(id); return s && s.library && s.library.mech ? comesOf(s.library.mech, s.library.size) : []; } }), name = asmDoc.id;
  const make = async (kind) => {
    const pics = await underVeil(pageVeil(), "Notice de montage : les images…", (say) => pictures(ctx, N, say), { kernel: false, cancelled: "Notice annulée : rien n'a été écrit." }).catch((e) => { pageVeil().set(""); toast(`Notice : ${e.message || e}`, "error"); return null; });
    if (!pics) return;
    const model = { ...noticeDoc(N, pics, { title: `Notice de montage — ${asmDoc.name || name}`, date: new Date(), reference: name, size: [W, H] }), ...docMeta() };
    try { if (kind === "pdf") download(`${name}_notice_de_montage.pdf`, pdfDoc(model), "application/pdf"); else download(`${name}_notice_de_montage.docx`, docx(model), DOCX); }
    catch (e) { toast(`Notice : ${e.message}`, "error"); }
  };
  return el("section", { "data-assembly-notice": "" },
    el("h2", null, "Notice de montage"),
    el("p", { class: "muted small" }, `${N.steps.length} étape${N.steps.length > 1 ? "s" : ""}, dans l'ordre où l'outil pose les pièces. Le PDF et le Word ont une image par étape : les pièces nouvelles en orange.`),
    el("div", { class: "form-actions", style: { justifyContent: "flex-start" } },
      btn("Notice (PDF)", () => make("pdf"), { small: true, icon: "pdf", primary: true, tip: "La notice de montage en PDF : ce qu'il vous faut, puis une image par étape" }),
      btn("Notice (Word)", () => make("docx"), { small: true, icon: "download", tip: "La même notice en Word (.docx), à compléter" })),
    el("ol", { class: "notice-steps" }, N.steps.map((s) => el("li", { "data-notice-step": String(s.n) }, el("b", null, s.title), el("ul", { class: "small" }, s.how.map((h) => el("li", null, h)))))),
    N.floating.length ? el("p", { class: "small" }, icon("warning"), ` Pas dans la notice : ${N.floating.join(", ")}.`) : null);
}
