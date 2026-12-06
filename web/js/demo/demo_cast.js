/* DynamiteOrbit.ai — the demonstrations of moulding and casting : ONE PROJECT PER PROCESS (JP, 5 décembre 2026 : « sépare les demo de pièce et fais
   un projet pour chaque type, la pièce seulement et les analyses clés FEA / analytique pour commencer sa validation »). Each line : the process,
   the project it opens (make), the screen it opens on, and the words of its card on the home page. A fictive example of the platform each : no
   product of a user. A new process of moulding or casting arrives with its line, its project and its place in tests/node/cast_demos.test.mjs. */

import { imProject } from "./demo_cast_im.js";

export const CAST_DEMOS = [
  { key: "im", process: "injection_molding", make: imProject, open: "#/parts/EDU-IM-CHASSIS", title: "Injection plastique — châssis porteur",
    text: "Le châssis intérieur d'un enregistreur portatif en PC-ABS : paroi unique, dépouilles, nervures, bossages à inserts, encoches ouvertes au plan de joint, crochets élastiques démoulés par le fond. Sa gamme jouée, son dessin, deux cas de chute et le calcul du crochet." },
];
