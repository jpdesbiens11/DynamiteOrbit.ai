/* DynamiteOrbit.ai — a small XML reader, the same in the browser and in Node (the tests) : elements, attributes, text, CDATA, comments,
   processing instructions and the DOCTYPE skipped ; the five predefined entities and character references decoded ; a namespace prefix
   dropped from the names (« ns0:Layer » → « Layer »). Not validating : a file that is not well formed is refused with its line.
   → { name, attrs, kids, text } — written for the files of the board tools (IPC-2581), several megabytes. Pure : no DOM. */

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
/** The entities of a text decoded. */
export const unescapeXml = (s) => (s.indexOf("&") < 0 ? s : s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => (e[0] === "#" ? String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e] !== undefined ? ENT[e] : m)));
const local = (n) => { const i = n.indexOf(":"); return i < 0 ? n : n.slice(i + 1); };
const ATTR = /([^\s=/>]+)\s*=\s*("([^"]*)"|'([^']*)')/g;

/** The text of an XML document → its root element { name, attrs, kids, text }. */
export function parseXml(text) {
  const s = String(text).replace(/^﻿/, ""), stack = [], root = { name: "#document", attrs: {}, kids: [], text: "" };
  let top = root, i = 0;
  const lineAt = (k) => s.slice(0, k).split("\n").length;
  while (i < s.length) {
    const lt = s.indexOf("<", i);
    if (lt < 0) { top.text += unescapeXml(s.slice(i)); break; }
    if (lt > i) { const t = s.slice(i, lt); if (top !== root) top.text += unescapeXml(t); else if (t.trim()) throw new Error(`XML : texte hors de l'élément racine (ligne ${lineAt(i)}).`); }
    if (s.startsWith("<!--", lt)) { const e = s.indexOf("-->", lt + 4); if (e < 0) throw new Error(`XML : commentaire non fermé (ligne ${lineAt(lt)}).`); i = e + 3; continue; }
    if (s.startsWith("<![CDATA[", lt)) { const e = s.indexOf("]]>", lt + 9); if (e < 0) throw new Error(`XML : CDATA non fermé (ligne ${lineAt(lt)}).`); top.text += s.slice(lt + 9, e); i = e + 3; continue; }
    if (s[lt + 1] === "?") { const e = s.indexOf("?>", lt + 2); if (e < 0) throw new Error(`XML : instruction non fermée (ligne ${lineAt(lt)}).`); i = e + 2; continue; }
    if (s[lt + 1] === "!") { let depth = 0, k = lt + 2; for (; k < s.length; k++) { if (s[k] === "[") depth++; else if (s[k] === "]") depth--; else if (s[k] === ">" && depth <= 0) break; } i = k + 1; continue; }
    const gt = tagEnd(s, lt); if (gt < 0) throw new Error(`XML : balise non fermée (ligne ${lineAt(lt)}).`);
    if (s[lt + 1] === "/") {
      const name = local(s.slice(lt + 2, gt).trim());
      if (!stack.length || top.name !== name) throw new Error(`XML : « </${name}> » ne ferme pas « <${top.name}> » (ligne ${lineAt(lt)}).`);
      top = stack.pop(); i = gt + 1; continue;
    }
    const self = s[gt - 1] === "/", body = s.slice(lt + 1, self ? gt - 1 : gt), m = /^[^\s/>]+/.exec(body);
    if (!m) throw new Error(`XML : balise sans nom (ligne ${lineAt(lt)}).`);
    const el = { name: local(m[0]), attrs: {}, kids: [], text: "" };
    ATTR.lastIndex = m[0].length; let a;
    while ((a = ATTR.exec(body))) { const k = a[1]; if (k === "xmlns" || k.startsWith("xmlns:")) continue; el.attrs[local(k)] = unescapeXml(a[3] !== undefined ? a[3] : a[4]); }
    if (top === root && root.kids.length) throw new Error(`XML : deux éléments racine (ligne ${lineAt(lt)}).`);
    top.kids.push(el);
    if (!self) { stack.push(top); top = el; }
    i = gt + 1;
  }
  if (stack.length) throw new Error(`XML : « <${top.name}> » n'est pas fermé.`);
  if (!root.kids.length) throw new Error("XML : aucun élément.");
  return root.kids[0];
}
/* the « > » that ends a tag, outside the quotes of its attributes */
function tagEnd(s, k) { let q = null; for (let j = k + 1; j < s.length; j++) { const c = s[j]; if (q) { if (c === q) q = null; } else if (c === '"' || c === "'") q = c; else if (c === ">") return j; } return -1; }

/** The first child named so (a path « A/B/C » goes down). */
export function child(el, path) { let e = el; for (const n of String(path).split("/")) { e = e && e.kids.find((k) => k.name === n); if (!e) return null; } return e; }
/** Every child named so (the last step of a path « A/B » gives all). */
export function children(el, path) { const p = String(path).split("/"), last = p.pop(), up = p.length ? child(el, p.join("/")) : el; return up ? up.kids.filter((k) => k.name === last) : []; }
/** Every element named so, at any depth. */
export function descendants(el, name, out = []) { for (const k of el.kids) { if (k.name === name) out.push(k); descendants(k, name, out); } return out; }
