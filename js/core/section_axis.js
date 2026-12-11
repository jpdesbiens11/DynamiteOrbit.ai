/* DynamiteOrbit.ai — bring the section plane ONTO THE AXIS of a cylinder or of a hole (JP, 10 décembre 2026 : « quand on fait une coupe, on peut
   sélectionner les axes des cylindres et trous en passant au-dessus avec la souris et en sélectionnant l'axe qui s'allume, on amène la coupe
   superposée au plan de l'axe ») — the usage of the section views of the mechanical modellers, where a section is placed through a hole to
   look into it. The plane of the view stays one of X, Y, Z : it must contain the axis, so the axis has to lie in it. The plane being shown is
   kept when the axis lies in it ; else the other plane that contains the axis is taken. An oblique axis lies in none : said, nothing moves.
   Pure : no page. */

const TOL = 0.02;      // |cos| under which an axis lies in a plane : about 1° off square

/** The cut that passes through an axis. current : "x" | "y" | "z" (the plane being shown) ; d : the direction of the axis, p : a point on it
    (world). → { axis, coord, kept } — kept : the plane shown was kept — or { why } when no plane of the view contains the axis. */
export function axisCut(current, d, p) {
  const n = Math.hypot(...d) || 1, a = d.map((v) => Math.abs(v / n)), i = "xyz".indexOf(current);
  if (i >= 0 && a[i] < TOL) return { axis: current, coord: p[i], kept: true };
  const others = [0, 1, 2].filter((j) => j !== i && a[j] < TOL).sort((x, y) => a[x] - a[y]);
  if (!others.length) return { why: "Cet axe est oblique : aucune coupe X, Y ou Z ne le contient. La coupe ne bouge pas." };
  const j = others[0]; return { axis: "xyz"[j], coord: p[j], kept: false };
}
