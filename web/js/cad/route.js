/* DynamiteOrbit.ai — the centre line of a routed bundle (a wire harness, a hose) : a polyline through its way points, each corner
   rounded by an arc of the bend radius. The kernel sweeps a disc along it (cad/occ.js pipe) ; the harness reads its length and the
   radius each corner really got from here (core/harness.js). The usage it follows : the routing modules of the mechanical modelers —
   a route is a chain of straight runs and bends of a minimum radius, the radius at a corner limited by the runs on both sides.
   Pure : no kernel, no DOM. */

import { v3 } from "./vec.js";

const EPS = 1e-6;
/** The points with the repeated ones (closer than 1 µm) and the aligned ones dropped : a corner is where the direction changes. */
export function cleanPath(pts) {
  const out = [];
  for (const p of pts || []) if (!out.length || v3.dist(out[out.length - 1], p) > 1e-3) out.push(p.map(Number));
  for (let i = 1; i < out.length - 1;) {
    const a = v3.unit(v3.sub(out[i], out[i - 1])), b = v3.unit(v3.sub(out[i + 1], out[i]));
    if (v3.dot(a, b) > 1 - 1e-9) out.splice(i, 1); else i++;
  }
  return out;
}

/** The centre line with its corners rounded at R. A corner gets R when the runs on both sides leave room (each run is shared
    by the two corners at its ends, half each, the first and last runs whole) ; otherwise the largest radius that fits, and it
    is said. → { segs: [{ t: "L", a, b } | { t: "A", a, m, b, c, r, angle (rad, the turn) }], length, corners: [{ at, want, r, turn (deg) }],
    tooTight (the corners that did not get R) } */
export function filletPath(points, R) {
  const P = cleanPath(points), n = P.length, segs = [], corners = [];
  if (n < 2) return { segs, length: 0, corners, tooTight: [], points: P };
  const runs = []; for (let i = 0; i < n - 1; i++) runs.push(v3.dist(P[i], P[i + 1]));
  const cut = new Array(n).fill(0), rad = new Array(n).fill(0), turn = new Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    const u1 = v3.unit(v3.sub(P[i - 1], P[i])), u2 = v3.unit(v3.sub(P[i + 1], P[i])), th = Math.acos(Math.max(-1, Math.min(1, v3.dot(u1, u2))));      // the angle between the two runs
    turn[i] = Math.PI - th;
    const room = Math.min(i === 1 ? runs[0] : runs[i - 1] / 2, i === n - 2 ? runs[i] : runs[i] / 2), t = Math.min(R > 0 ? R / Math.tan(th / 2) : 0, room);
    cut[i] = t; rad[i] = t * Math.tan(th / 2);
  }
  let start = P[0], length = 0;
  for (let i = 1; i < n; i++) {
    if (i === n - 1) { if (v3.dist(start, P[i]) > EPS) { segs.push({ t: "L", a: start, b: P[i] }); length += v3.dist(start, P[i]); } break; }
    const u1 = v3.unit(v3.sub(P[i - 1], P[i])), u2 = v3.unit(v3.sub(P[i + 1], P[i])), t = cut[i];
    const s = v3.add(P[i], v3.mul(u1, t)), e = v3.add(P[i], v3.mul(u2, t));
    if (v3.dist(start, s) > EPS) { segs.push({ t: "L", a: start, b: s }); length += v3.dist(start, s); }
    if (rad[i] > 1e-4) {
      const bis = v3.unit(v3.add(u1, u2)), th = Math.PI - turn[i], c = v3.add(P[i], v3.mul(bis, rad[i] / Math.sin(th / 2))), m = v3.sub(c, v3.mul(bis, rad[i]));
      segs.push({ t: "A", a: s, m, b: e, c, r: rad[i], angle: turn[i] }); length += rad[i] * turn[i];
    }
    corners.push({ at: P[i], want: R, r: Math.round(rad[i] * 1000) / 1000, turn: Math.round(turn[i] * 180 / Math.PI * 10) / 10 });
    start = rad[i] > 1e-4 ? e : P[i];
  }
  return { segs, length, corners, tooTight: corners.filter((c) => c.r < c.want - 1e-3), points: P };
}
/** The length of a polyline, corners sharp. */
export const polyLength = (pts) => { let L = 0; for (let i = 1; i < (pts || []).length; i++) L += v3.dist(pts[i - 1], pts[i]); return L; };
/** The point at a distance s along a polyline (sharp corners), and the direction there. */
export function along(pts, s) {
  let left = s;
  for (let i = 1; i < pts.length; i++) { const L = v3.dist(pts[i - 1], pts[i]); if (left <= L || i === pts.length - 1) { const d = v3.unit(v3.sub(pts[i], pts[i - 1])); return { p: v3.add(pts[i - 1], v3.mul(d, Math.min(left, L))), dir: d }; } left -= L; }
  return { p: pts[0] || [0, 0, 0], dir: [1, 0, 0] };
}
