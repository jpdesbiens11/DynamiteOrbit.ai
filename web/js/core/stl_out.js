/* DynamiteOrbit.ai — the STL of a part or of an assembly, meshed for printing (cad/stl.js STL_MESH) : one maker for the artefact of a part
   (core/artifacts.js — the button beside the STEP of the Part studio, the Drive tree, the files of a frozen revision) and for the button beside
   the STEP of the Assembly. The kernel meshes again, finer than the screen, the shapes it holds ; what the screen shows does not change. */

import { kernel } from "../cad/client.js";
import { meshesToStl, placedMeshes, STL_MESH, STL_MESH_ASM } from "../cad/stl.js";

/** The STL of a part, built under `key` (its id, or the key of a variant built beside it : core/artifacts.js). → Uint8Array */
export async function partStl(spec, key = spec.id) {
  await kernel.build(spec, undefined, key);
  return meshesToStl((await kernel.mesh(key, STL_MESH)).bodies, { name: spec.id });
}

/** The STL of an assembly, one file, its parts where they are : `items` from core/asm_scene.js stepItems (the parts already built, as for
    the STEP — what is Off is not there). Meshed as a whole product (STL_MESH_ASM) ; each part once, then placed as many times as the
    assembly places it. → Uint8Array */
export async function asmStl(items, name) {
  const meshes = new Map();
  for (const key of new Set(leafKeys(items))) meshes.set(key, (await kernel.mesh(key, STL_MESH_ASM)).bodies);
  return meshesToStl(placedMeshes(items, (key) => meshes.get(key)), { name });
}
const leafKeys = (items) => items.flatMap((it) => (it.children ? leafKeys(it.children) : [it.key]));
