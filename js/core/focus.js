/* DynamiteOrbit.ai — the artefact one works on follows from screen to screen (JP, 10 décembre 2026 : « Quand j'ouvre un assemblage ou une pièce,
   les modules si on se promène d'un à l'autre reste sur le projet précédent et ne font pas le switch »). The usage it follows : the active document
   of the mechanical modellers — open a part, go to its drawing, its simulation : it is the same part. A screen of the top bar opened without an
   artefact in its address took its first one ; now the bar names the part, the assembly or the board last opened, on the screens that take one.
   Kept per project, in the page only (a new visit starts on each screen's own choice). Pure. */

/** What an address names : { part?, assembly?, board? } — the screens that take an artefact, and how their address writes it. */
export function focusOf(hash) {
  const [key, a, b] = String(hash || "").replace(/^#\/?/, "").split("/").filter(Boolean).map((x) => { try { return decodeURIComponent(x); } catch (e) { return x; } });
  if (!key || !a) return {};
  if (["parts", "pcb", "busbar", "flex", "harness", "fab", "check", "make"].includes(key)) return { part: a };
  if (["assembly", "render", "labels"].includes(key)) return { assembly: a };
  if (["pcba", "elab"].includes(key)) return { board: a };
  if (key === "drawings") return a === "asm" ? (b ? { assembly: b } : {}) : { part: a };
  if (key === "creepage") return a === "board" ? (b ? { board: b } : {}) : { assembly: a };
  if (key === "buy" || key === "cost") return a.startsWith("asm:") ? { assembly: a.slice(4) } : a.startsWith("part:") ? { part: a.slice(5) } : {};
  if (key === "fea") return { either: a };      // a part or an assembly : read against the project
  return {};
}
/** The focus after an address : what it names replaces what was kept ; `last` is the kind named last. f : the focus kept ; has : { part(id), assembly(id) } */
export function noteFocus(f, hash, has = {}) {
  const n = focusOf(hash), out = { ...(f || {}) };
  if (n.either) { if (has.assembly && has.assembly(n.either)) n.assembly = n.either; else n.part = n.either; }
  for (const k of ["part", "assembly", "board"]) if (n[k]) { out[k] = n[k]; out.last = k; }
  return out;
}
const enc = encodeURIComponent;
/** The address a screen of the bar opens with the focus : `#/key/<id>` when the screen takes what is kept, else `#/key`.
    f : the focus ; has : { part(id), assembly(id), board(id) } → true when it is still in the project. */
export function hashFor(key, f, has = {}) {
  const ok = (k) => f && f[k] && has[k] && has[k](f[k]) ? f[k] : null, part = ok("part"), asm = ok("assembly"), board = ok("board");
  const recent = f && f.last === "assembly" ? (asm ? { asm } : part ? { part } : {}) : part ? { part } : asm ? { asm } : {};
  const base = `#/${key}`;
  switch (key) {
    case "parts": case "fab": case "check": case "make": return part ? `${base}/${enc(part)}` : base;
    case "assembly": case "render": case "labels": return asm ? `${base}/${enc(asm)}` : base;
    case "pcba": case "elab": return board ? `${base}/${enc(board)}` : base;
    case "drawings": return recent.asm ? `${base}/asm/${enc(recent.asm)}` : recent.part ? `${base}/${enc(recent.part)}` : base;
    case "fea": return recent.asm || recent.part ? `${base}/${enc(recent.asm || recent.part)}` : base;
    case "creepage": return f && f.last === "board" && board ? `${base}/board/${enc(board)}` : asm ? `${base}/${enc(asm)}` : board ? `${base}/board/${enc(board)}` : base;
    case "buy": case "cost": return recent.asm ? `${base}/${enc(`asm:${recent.asm}`)}` : recent.part ? `${base}/${enc(`part:${recent.part}`)}` : base;
    default: return base;
  }
}
