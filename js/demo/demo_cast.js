/* DynamiteOrbit.ai — the demonstrations of moulding and casting : ONE PROJECT PER PROCESS (JP, 5 décembre 2026 : « sépare les demo de pièce et fais
   un projet pour chaque type, la pièce seulement et les analyses clés FEA / analytique pour commencer sa validation »). Each line : the process,
   the project it opens (make), the screen it opens on, and the words of its card on the home page. A fictive example of the platform each : no
   product of a user. A new process of moulding or casting arrives with its line, its project and its place in tests/node/cast_demos.test.mjs. */

import { imProject } from "./demo_cast_im.js";
import { hpdcProject } from "./demo_cast_hpdc.js";
import { sandProject, lpdcProject, pmProject } from "./demo_cast_gravity.js";

export const CAST_DEMOS = [
  { key: "im", process: "injection_molding", make: imProject, open: "#/parts/EDU-IM-CHASSIS", title: "Injection plastique — châssis porteur",
    text: "Le châssis intérieur d'un enregistreur portatif en PC-ABS : paroi unique, dépouilles, nervures, bossages à inserts, encoches ouvertes au plan de joint, crochets élastiques démoulés par le fond. Sa gamme jouée, son dessin, deux cas de chute et le calcul du crochet." },
  { key: "hpdc", process: "die_casting", make: hpdcProject, open: "#/parts/EDU-HPDC-VOLUTE", title: "Haute pression — la planche",
    text: "Cinq pièces coulées sous pression, chacune d'un produit fictif : un corps de pompe à volute, un carter de moteur à ailettes, un boîtier d'électronique, un moyeu à bride, un capuchon en Zamak. Parois dans la plage de l'alliage, un seul tiroir, reprises d'usinage ; leurs gammes, leurs dessins, quatre cas de la Simulation et quatre calculs." },
  { key: "sand", process: "sand_casting", make: sandProject, open: "#/parts/EDU-SAND-PILLOW", title: "Sable — corps de palier",
    text: "Le palier de l'arbre d'un convoyeur de tri en A356-T6 : parois épaisses et régulières, modèle en deux moitiés au niveau de l'axe, alésage par noyau en sable, masselotte sur la bague, reprises d'usinage. Sa gamme, son dessin, un cas de charge et le calcul de ses vis." },
  { key: "lpdc", process: "lp_die_casting", make: lpdcProject, open: "#/parts/EDU-LPDC-GEARBOX", title: "Basse pression — carter de réducteur",
    text: "Le carter du réducteur de roue d'un robot de livraison en A356-T6 : une cloche remplie par le bas, parois de 6 mm, dépouille de 3°, la trace du gate sous l'alésage usiné. Sa gamme, son dessin, un cas de charge et le calcul de sa bride." },
  { key: "pm", process: "permanent_mold", make: pmProject, open: "#/parts/EDU-PM-BRACKET", title: "Coquille par gravité — console de moteur",
    text: "La console du motoréducteur d'un convoyeur en A356-T6 : semelle et âme de 8 mm, goussets, l'alésage du moteur sur un noyau, masselottes sur l'âme, faces surfacées. Sa gamme, son dessin, un cas de charge et le calcul de son âme." },
];
