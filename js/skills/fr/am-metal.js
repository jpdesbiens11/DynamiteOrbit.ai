/* DynamiteOrbit.ai — skill « am-metal » en français, pour le LIRE (JP, 4 décembre 2026 : « les règles en français avec tous les termes techniques
   et les termes "skill" en anglais pour faciliter la revue ») — the French of the rules moved from mech-parts on 2026-12-06, the technical terms
   kept in English as the trade says them, the same numbers. The AI and the agents receive the English : a rule changed there is changed here. */
export default {
  when: "Quand l'IA conçoit, modifie ou relit une pièce métallique faite par fusion laser sur lit de poudre (LPBF / DMLS) : angles autoportants et supports, canaux, retrait de la poudre, volume de fabrication, tolérances et surépaisseur d'usinage, détente et HIP.",
  sections: { "lpbf": "Fusion laser sur lit de poudre (LPBF)" },
  rules: {
    "AMM-01": ["En LPBF métal, compter ±0,1 à 0,2 mm + 0,005 mm/mm ; ajouter de la surépaisseur d'usinage sur les fits et les faces d'étanchéité, tarauder après l'impression, et prévoir un stress relief (et un HIP pour la fatigue).", "Les surfaces et les trous as-built sont rugueux et imprécis ; les contraintes résiduelles déforment la pièce une fois détachée du plateau."],
    "AMM-02": ["Garder walls, trous et filets au-dessus du minimum LPBF de l'alliage (les données de procédé de l'outil), et tarauder ou usiner les filets après l'impression.", "Un wall ou un trou plus mince ne se construit pas juste ; un filet imprimé est rugueux et hors tolérance."],
    "AMM-03": ["Rendre les faces autoportantes à ≥ 45° du plateau, supporter tout surplomb de plus de 0,5 mm, et garder les ponts sous environ 2 mm.", "Une face vers le bas non supportée se déforme, des scories se forment dessous et la construction peut échouer."],
    "AMM-04": ["Garder les canaux internes à 8 mm de Ø ou moins, ou donner aux plus grands une section en goutte ou en losange pour qu'ils se supportent.", "Un canal rond plus grand s'effondre à sa voûte."],
    "AMM-05": ["Ne laisser aucune cavité fermée : chaque creux a des ouvertures pour retirer la poudre, et chaque support peut être atteint pour être enlevé.", "La poudre emprisonnée ajoute de la masse et se détache en service ; un support inaccessible reste dans la pièce."],
    "AMM-06": ["Faire tenir la pièce sur le plateau de la machine (le volume de fabrication LPBF de l'outil), dans l'orientation dite.", "Une pièce plus grande que le plateau est coupée ou redessinée."],
    "AMM-07": ["Spécifier la détente sur le plateau, puis la compaction isostatique à chaud (HIP) pour une pièce en fatigue et le traitement thermique de l'alliage.", "Les contraintes résiduelles déforment la pièce au retrait du plateau ; sans HIP, la porosité limite la tenue en fatigue."],
  },
  review: [
    "Faces autoportantes à ≥ 45°, supports accessibles, ponts courts ?",
    "Walls, trous et filets au-dessus du minimum LPBF, filets usinés après ?",
    "Aucune cavité fermée, poudre récupérable ?",
    "Ajustements et faces d'étanchéité avec surépaisseur, tolérances ±0,1 à 0,2 mm + 0,005 mm/mm acceptées ?",
    "Détente, HIP et traitement thermique dits ?",
  ],
  deliverables: [
    "Modèle 3D (STEP) au nominal, et l'orientation de fabrication",
    "Alliage, traitement thermique, HIP",
    "Dessin d'usinage des faces fonctionnelles après impression",
  ],
  gaps: [
    "Le wall et le trou minimaux de chaque alliage viennent des données de procédé de l'outil ; aucune table publique par alliage n'a été lue.",
    "La stratégie de supports et les paramètres de fabrication sont ceux du prestataire ; l'outil ne planifie pas les supports.",
  ],
};
