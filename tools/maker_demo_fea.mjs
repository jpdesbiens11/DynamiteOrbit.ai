/* DynamiteOrbit.ai — the run of the Simulation kept with the bike hook of the Bricoleur (web/js/demo/demo_maker.js HOOK_RUN) : the part built by
   the kernel, meshed and solved by the solver of the platform as the page does it (analysis/fea, the case `hookCase`), the result printed as
   the Simulation keeps it. A test (tests/node/maker_examples.test.mjs) runs it again and finds the same numbers.
     node tools/maker_demo_fea.mjs */
import { buildPart } from "../web/js/cad/build.js";
import { buildModel, solveStructure } from "../web/js/analysis/fea/index.js";
import { settle } from "../web/js/analysis/fea/pieces.js";
import { props } from "../web/js/analysis/physics/props.js";
import { bikeHook, hookCase, HOOK_W } from "../web/js/demo/demo_maker.js";
import { kernel } from "../tests/node/kernel_helper.mjs";

/** The run : { cells, h, sigma, delta, sf } — the regions as the page reads them : the face −X held, the box of the interface IF1 loaded. */
export async function hookRun(K) {
  const spec = bikeHook(), b = buildPart(K, spec), c = hookCase(), p = props(spec.material), mat = { name: p.name, E: p.E * 1000, nu: p.nu, k: p.k, rho: p.rho, Re: p.Re };
  const bodies = b.bodies.map((x) => { const m = K.tessellate(x.shape); return { name: x.name, pos: Float32Array.from(m.pos ?? m.vertices), idx: Uint32Array.from(m.idx ?? m.triangles), material: mat }; });
  const whole = buildModel({ bodies, target: c.cells }), h = whole.grid.h, it = spec.interfaces[0];
  const box = [it.at[0] - it.params.w / 2, it.at[1] - it.params.h / 2, it.level - h, it.at[0] + it.params.w / 2, it.at[1] + it.params.h / 2, it.level + h];      // the footprint of the planar interface, one cube either side (modules/fea.js)
  const load = { fixed: [{ face: "-X" }], loads: [{ region: { box }, force: [0, 0, -c.loads[0].F], tag: "E1" }] };
  const { model } = settle(whole, [], "structure", load), r = solveStructure(model, load);
  return { cells: model.nCells, h: Math.round(h * 1000) / 1000, sigma: r.maxVm.value, delta: r.maxU.value, sf: p.Re / r.maxVm.value, width: HOOK_W };
}

if (import.meta.url === `file://${process.argv[1]}`) { const K = await kernel(); console.log(JSON.stringify(await hookRun(K))); }
