/* DynamiteOrbit.ai — one click, the whole version of a product (v0.287.0 — JP, 30 novembre 2026, par menu : « Variante, rien de perdu »).
   A variant of an assembly says which of its parts are on (core/asm_live.js) ; it may also say which VARIANT of a part it wants
   (`parts : { partId : name }`) and which variant of each of its sub-assemblies (`asms : { asmId : name }`). Brought, the assembly, its
   sub-assemblies and the parts they name take those variants in the same step — « Plateau v2 — RVR-PCBA » brings the plate v2 and the
   enclosure v2 ; « Origine » brings every one of them back, exactly as it was. Pure : the project given is changed (inside a commit). */

import { applyAsmVariant, asmPartVariants } from "./asm_live.js";
import { useVariant } from "./variants.js";

/** Brings the assembly `asmId` to its variant `name`, with the variants of the parts and of the sub-assemblies it names.
    → { asms: [ids brought], parts: [ids brought] } (empty when the variant is not found) */
export function bringAsmVariant(project, asmId, name, seen = new Set()) {
  const out = { asms: [], parts: [] }, asm = ((project && project.assemblies) || []).find((a) => a.id === asmId), v = asm && (asm.variants || []).find((x) => x.name === name);
  if (!v || seen.has(asmId)) return out; seen.add(asmId);
  applyAsmVariant(asm, v); asm.variantOn = v.name; out.asms.push(asmId);
  for (const [pid, pn] of asmPartVariants(v)) { const s = (project.parts || []).find((y) => y.id === pid), pv = s && (s.variants || []).find((y) => y.name === pn); if (!pv) continue;
    const r = useVariant(s, pv); s.features = r.features; s.params = r.params; if (r.interfaces) s.interfaces = r.interfaces; s.variantOn = r.variantOn; out.parts.push(pid); }
  for (const [aid, an] of Object.entries(v.asms || {})) { const r = bringAsmVariant(project, aid, an, seen); out.asms.push(...r.asms); out.parts.push(...r.parts); }
  return out;
}
