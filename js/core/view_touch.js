/* DynamiteOrbit.ai — two fingers on a 3D view (JP, 10 décembre 2026 : « I don't see the assembly in the browser on my mobile phone ») :
   what the usual gesture of a model viewer or a map on a phone does — the fingers spread, the picture comes closer ; the fingers move
   together, the picture follows them. One finger turns the view, as the mouse does (core/viewer.js). Pure : the viewer applies it. */

/** From the two fingers before (a0, b0) to the two fingers now (a1, b1), [x, y] in pixels of the page →
    { scale (> 1 : the fingers spread, the picture grows), dx, dy (how far their middle moved), x, y (their middle now) }. */
export function pinchStep(a0, b0, a1, b1) {
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), d0 = d(a0, b0), d1 = d(a1, b1);
  const m0 = [(a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2], m1 = [(a1[0] + b1[0]) / 2, (a1[1] + b1[1]) / 2];
  const scale = d0 > 1 && d1 > 1 ? Math.max(0.5, Math.min(2, d1 / d0)) : 1;      // a jump between two frames is held to ×2
  return { scale, dx: m1[0] - m0[0], dy: m1[1] - m0[1], x: m1[0], y: m1[1] };
}
