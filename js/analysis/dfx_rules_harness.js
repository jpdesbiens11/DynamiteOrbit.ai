/* DynamiteOrbit.ai — DFx rules : the wire harness (core/harness.js). Each rule is a check of the harness definition — pins, nets, bend radius,
   spans, current — that the studio of the harness, its guide and the DFx screen share ; the nets of the board and the parts the harness crosses
   are read where the project and the assembly are known (the studio, the Assembly) : here, what the part alone says. Sources : NASA-STD-8739.4A
   (read), the AWG page (read), usage (said). IPC/WHMA-A-620 is not read. */

import { rule } from "./dfx_core.js";
import { harnessChecks, isHarness } from "../core/harness.js";

const S = { nasa: "NASA-STD-8739.4A (tableaux 7-1 et 9-1, lus)", awg: "American wire gauge — Wikipedia (page lue)", use: "Usage des fabricants de harnais (non lu dans une norme)", dw: "DynamiteOrbit.ai — langage de pièce" };
const R = {
  h01: rule("HRN-01", "Bouts de fil sur des broches existantes", "Chaque fil va d'une broche à une broche d'un connecteur du harnais (« P1.2 »), dans le nombre de pôles du boîtier", "error", "Un fil qui ne nomme pas une broche ne se sertit nulle part.", S.dw),
  h02: rule("HRN-02", "Une broche, un fil", "Une broche reçoit un seul fil ; deux fils se joignent par une épissure dessinée à part", "error", "Deux fils dans un contact à sertir font un sertissage non conforme et un défaut caché.", S.use),
  h03: rule("HRN-03", "Fil sur le net de la carte", "Le net d'un fil est celui de la broche où il arrive sur la carte (lu des nets de la carte, ou des pôles du boîtier)", "error", "Un fil croisé met une tension là où la carte ne l'attend pas.", S.dw, { manual: true }),
  h04: rule("HRN-04", "Rayon de courbure du toron", "Chaque coude ≥ 3 × le diamètre du toron (6 × avec coaxial ou AWG 8, 10 × avec polyimide) ; 10 × de préférence", "error", "Un coude trop serré écrase l'isolant et fatigue les conducteurs.", S.nasa),
  h05: rule("HRN-05", "Portée sans support", "Pas plus de 150 mm de toron entre deux supports (connecteur, clip, collier fixé) — d'usage", "warn", "Un toron libre vibre, frotte et tire sur ses contacts.", S.use),
  h06: rule("HRN-06", "Section et courant", "Le courant d'un fil ≤ l'intensité admissible de sa section (colonne 60 °C, fil seul à l'air) ; plus de 80 % : à regarder", "error", "Un fil trop fin chauffe ; dans un toron, il chauffe plus encore.", S.awg),
  h07: rule("HRN-07", "Chemin de chaque fil", "Chaque fil a un chemin dans les segments du harnais ; chaque segment porte au moins un fil", "error", "Un fil sans chemin n'a pas de longueur ; un segment vide est un toron de rien.", S.dw),
  h08: rule("HRN-08", "Couleur de chaque fil", "Chaque fil a sa couleur (codes IEC 60757 à deux lettres, une rayure après la barre)", "warn", "Sans couleur, le câbleur ne distingue pas les fils au montage.", S.use),
  h09: rule("HRN-09", "Broches libres dites", "Une broche sans fil est dite ; un boîtier scellé reçoit un bouchon", "info", "Une alvéole vide d'un boîtier étanche laisse entrer l'eau.", S.use),
  h10: rule("HRN-10", "Bouts attachés à leurs connecteurs", "Chaque bout du harnais est attaché à un boîtier de l'assemblage (sa sortie de fils)", "warn", "Un bout tapé à la main ne suit pas le connecteur quand il bouge.", S.dw, { manual: true }),
  h12: rule("HRN-12", "Boîtier de la série et du nombre de pôles du connecteur", "Le boîtier d'un bout est de la série du connecteur où il se branche et en a le nombre de pôles ; un bornier à vis reçoit des embouts", "error", "Un boîtier d'une autre série ou d'un autre nombre de pôles ne s'enfiche pas, ou s'enfiche décalé.", S.dw, { manual: true }),
  h13: rule("HRN-13", "Détrompage et broche 1", "Le boîtier ne s'enfiche que dans un sens, sa broche 1 sur la broche 1 du connecteur ; tenu par construction pour un boîtier fait par l'outil, à vérifier pour tout autre", "warn", "Un boîtier retourné croise tous les fils d'un coup.", S.dw, { manual: true }),
  h14: rule("HRN-14", "Chaque connecteur a son bout, chaque bout son connecteur", "Un connecteur de carte prévu pour un harnais reçoit un bout ; un bout arrive sur un connecteur qui existe et qui reçoit un harnais", "warn", "Un connecteur oublié est une fonction débranchée ; un bout sans connecteur pend.", S.dw, { manual: true }),
  h15: rule("HRN-15", "Accès pour débrancher", "Le boîtier se retire dans l'axe de son connecteur sur sa course plus 5 mm, avec 8 mm autour pour les doigts — d'usage", "warn", "Un connecteur qu'on ne peut pas saisir s'arrache par ses fils.", S.use, { manual: true }),
  h16: rule("HRN-16", "Branché dans l'assemblage", "Le boîtier de chaque bout est accouplé sur son connecteur dans l'assemblage du harnais", "warn", "Un boîtier posé à côté du connecteur ne montre ni l'encombrement ni la sortie réelle des fils.", S.dw, { manual: true }),
  h11: rule("HRN-11", "Le harnais ne traverse aucune pièce", "Aucun volume commun entre le toron et les pièces de l'assemblage", "error", "Un toron qui traverse une pièce ne se monte pas ; il se coince et s'use.", S.dw, { manual: true }),
};
export const BOOK_HARNESS = [{ process: "harness", category: "DFM", steps: ["Les connecteurs d'abord : chaque bout dans un boîtier, ses broches numérotées", "Les fils : de broche à broche, section, couleur, net de la carte",
  "Le chemin : par les clips et les colliers posés dans l'assemblage, un support tous les 150 mm", "Les coudes au rayon du toron, une sortie droite de chaque connecteur", "Le plan à plat, la liste des fils et la nomenclature sortent du même harnais"],
  rules: Object.values(R) }];
const SEV = { error: "error", todo: "warn", warn: "warn", tip: "info" };
/** The checks of the harness alone (no project : the nets of the board, the assembly are read by the studio). */
export function checkHarness(ctx) {
  const def = ctx.spec.harness;
  ctx.run("HRN-01", () => { if (!isHarness(def)) ctx.add("HRN-01", { severity: "error", message: "Pièce de procédé « harness » sans bloc « harness » (ends, segments, wires) : rien à vérifier. Correctif : décrire le harnais dans son studio." }); });
  if (!isHarness(def)) return;
  for (const id of ["HRN-02", "HRN-04", "HRN-05", "HRN-06", "HRN-07", "HRN-08", "HRN-09"]) ctx.run(id, () => {});
  for (const c of harnessChecks(def, null)) if (c.rule && c.rule !== "HRN-03" && c.rule !== "HRN-10") ctx.add(c.rule, { severity: SEV[c.level] || "info", message: c.text, feature: c.id || null });
}
