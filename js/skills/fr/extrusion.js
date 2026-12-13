/* DynamiteOrbit.ai — skill « extrusion » en français, pour le LIRE (JP, 4 décembre 2026 : « les règles en français avec tous les termes techniques
   et les termes "skill" en anglais pour faciliter la revue ») — the French of the rules moved from mech-parts on 2026-12-06, the technical terms
   kept in English as the trade says them, the same numbers. The AI and the agents receive the English : a rule changed there is changed here. */
export default {
  when: "Quand l'IA conçoit, modifie ou relit un profilé extrudé (aluminium ou plastique) : alliage, walls selon le cercle circonscrit, uniformité, rapport de langue des fentes, creux, coins, taille de la section et tolérances standard.",
  sections: { "profile": "Extrusion d'aluminium" },
  rules: {
    "XTR-01": ["Utiliser le 6060/6063 pour les sections complexes ou décoratives et le 6005A/6061/6082 pour les structures, en multipliant le wall minimal par 1,25 pour ces alliages de structure.", "Un alliage plus dur s'extrude plus lentement et demande des walls plus épais ; un mauvais alliage échoue en résistance ou en fini."],
    "XTR-02": ["Dimensionner les walls d'après le cercle circonscrit (typiquement ≥ 1,2 mm jusqu'à un CCD de 100, 1,5 mm jusqu'à 150, 2,0 mm au-delà) ; sous 1,2 mm, il faut des presses spéciales.", "Un wall mince dans une grande section déchire, se déforme, ou n'est même pas soumissionné."],
    "XTR-03": ["Garder les walls aussi uniformes que possible (≤ 2:1) et adoucir les changements d'épaisseur par des rayons.", "Une jonction épais-mince se déforme, casse les dies et laisse des traînées visibles après anodisation."],
    "XTR-04": ["Garder l'aspect ratio des slots et des canaux (aire / gap²) ≤ 3:1, plus bas quand le gap est sous 3 mm.", "Au-delà, la tongue du die qui forme le slot casse sous la pression."],
    "XTR-05": ["Garder le CCD petit : le plus économique sous environ 200 mm (8 in), idéalement avec une masse ≤ 4,5 kg/m (3 lb/ft) ; une très grande section demande des presses rares.", "Un grand CCD demande de plus grosses presses et de plus gros dies, peu de fournisseurs, et coûte plus cher au kg."],
    "XTR-06": ["Arrondir tous les coins (≥ 0,5 mm) et éviter les knife edges ; finir par un bout émoussé ou arrondi.", "Un coin vif réduit la vie du die et laisse des lignes sous la peinture ; un knife edge sort ondulé."],
    "XTR-07": ["Réduire les hollows au minimum : élargir les ouvertures pour en faire des semi-hollows, garder les vides symétriques et petits.", "Chaque hollow demande un porthole die ou un bridge die ; une tongue fragile fait monter le coût et le scrap."],
    "XTR-08": ["Appliquer les tolérances de section standard EN 755-9 (ou ANSI H35.2), une longueur de coupe à la scie d'environ ±0,5 mm, et usiner les features qui demandent plus serré.", "Demander des tolérances d'extrusion plus serrées que la norme, c'est des essais de die et des rejets."],
  },
  review: [
    "Alliage adapté à l'usage et à la finition (6060/6063 décoratif, 6005A/6061/6082 structural) ?",
    "Walls selon le CCD, uniformes dans 2:1 ?",
    "Rapport de langue des fentes ≤ 3:1, creux réduits et symétriques ?",
    "Coins arrondis, pas d'arête en lame de couteau ?",
    "Tolérances de section standard, features plus serrées usinées ?",
  ],
  deliverables: [
    "Dessin de la section (DXF) avec le CCD, les walls et les tolérances",
    "Alliage, temper, finition et longueur",
    "Usinage après extrusion (trous, découpes) sur un dessin à part ou en liste d'opérations",
  ],
  gaps: [
    "EN 755-9 (tolérances de section) n'a pas été ouverte ; citée par sa désignation.",
    "L'extrusion plastique suit les mêmes règles géométriques ; aucun guide de conception d'extrusion plastique n'a été lu.",
  ],
};
